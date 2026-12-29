"""Prepare an exported Nerfstudio splat and a perspective camera path for the tour.

Requires NumPy. The input camera path must be in the exported model's frame.
Opacity is in logits, scales are log radii, and rotations are scalar-first.
"""
import argparse
import json
import math
import re
from pathlib import Path

import numpy as np


def read_points(path):
    """Read binary little-endian PLY from ns-export gaussian-splat."""
    types = {"float": "<f4", "float32": "<f4", "uchar": "u1", "uint8": "u1"}
    fields, count = [], 0
    with path.open("rb") as stream:
        if stream.readline().strip() != b"ply":
            raise ValueError("Expected PLY")
        for _ in range(512):
            tokens = stream.readline(1024).decode("ascii").strip().split()
            if not tokens:
                raise ValueError("Incomplete PLY header")
            if tokens[0] == "format" and tokens[1:] != ["binary_little_endian", "1.0"]:
                raise ValueError("Use the binary little-endian Nerfstudio PLY export")
            if tokens[0] == "element":
                if tokens[1] != "vertex" or count:
                    raise ValueError("Use a Gaussian export without mesh elements")
                count = int(tokens[2])
            if tokens[0] == "property":
                if len(tokens) != 3 or tokens[1] not in types:
                    raise ValueError("Unsupported vertex type")
                fields.append((tokens[2], types[tokens[1]]))
            if tokens[0] == "end_header":
                break
        else:
            raise ValueError("Missing PLY end_header")
        offset = stream.tell()
    dtype = np.dtype(fields)
    if not count or count < 0 or not dtype.itemsize or path.stat().st_size != offset + count * dtype.itemsize:
        raise ValueError("Invalid record size or truncated model")
    return np.memmap(path, dtype=dtype, mode="r", offset=offset, shape=(count,))


def pack(points, limit):
    def xyz(names):
        return np.stack([points[k] for k in names], axis=1).astype(np.float32)

    pos = xyz("xyz")
    scale = np.exp(xyz(["scale_0", "scale_1", "scale_2"]))
    rot = xyz(["rot_0", "rot_1", "rot_2", "rot_3"])
    if "f_dc_0" in points.dtype.names:
        rgb = 255 * (.5 + .28209479177387814 * xyz(["f_dc_0", "f_dc_1", "f_dc_2"]))
    else:
        rgb = xyz(["red", "green", "blue"])
    alpha = 1 / (1 + np.exp(-np.clip(points["opacity"], -50, 50)))
    norm = np.linalg.norm(rot, axis=1)
    ok = ((norm > 1e-7) & (alpha > 1 / 255) & np.isfinite(norm)
          & np.all(np.abs(pos) < 1e6, axis=1) & np.all(np.isfinite(rgb), axis=1)
          & np.all((scale > 0) & (scale < 1e6), axis=1))
    ids = np.flatnonzero(ok)
    if not len(ids):
        raise ValueError("No usable Gaussians")
    if len(ids) > limit:
        # Prefer visible footprints. Use a smaller geographic section for high detail.
        importance = alpha[ids] * np.prod(np.sort(scale[ids], axis=1)[:, 1:], axis=1)
        ids = ids[np.argpartition(importance, -limit)[-limit:]]
    out = np.zeros((len(ids), 32), dtype=np.uint8)
    out[:, :12] = pos[ids].astype("<f4").view(np.uint8)
    out[:, 12:24] = scale[ids].astype("<f4").view(np.uint8)
    out[:, 24:27] = np.rint(rgb[ids]).clip(0, 255)
    out[:, 27] = np.rint(255 * alpha[ids])
    out[:, 28:] = np.rint(128 + 128 * rot[ids] / norm[ids, None]).clip(0, 255)
    return out


def trajectory(meta):
    if meta.get("camera_type", "perspective").lower() != "perspective":
        raise ValueError("Export a perspective path in the same scene coordinates as the PLY")
    frames = []
    for frame in meta["camera_path"]:
        matrix = np.asarray(frame["camera_to_world"], dtype=float).reshape(4, 4)
        rotation = matrix[:3, :3]
        fov = float(frame["fov"])
        if not (np.isfinite(matrix).all() and 8 < fov < 155 and
                np.allclose(rotation.T @ rotation, np.eye(3), atol=.009)
                and np.linalg.det(rotation) > .99):
            raise ValueError("Invalid camera pose or field of view")
        frames.append(matrix[:3].flatten().tolist() + [fov])
    if not 2 <= len(frames) <= 36000:
        raise ValueError("Expected 2 to 36,000 frames in forward travel order")
    return frames


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--ply", type=Path, required=True)
    ap.add_argument("--cameras", type=Path, required=True)
    ap.add_argument("--route", choices=("rail", "road"), required=True)
    ap.add_argument("--view", choices=("ride", "fly"), default="ride")
    ap.add_argument("--start-km", type=float, required=True)
    ap.add_argument("--end-km", type=float, required=True)
    ap.add_argument("--limit", type=int, default=350000)
    ap.add_argument("--seconds", type=float)
    ap.add_argument("--out", type=Path, required=True, help="New filename stem outside the published directory")
    opt = ap.parse_args()
    stem = opt.out.resolve()
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", stem.name) or "dist" in stem.parts:
        ap.error("Use an ASCII output stem without an extension, outside dist")
    if not 0 <= opt.start_km < opt.end_km <= (418.578 if opt.route == "rail" else 511):
        ap.error("Set increasing kilometre marks on the chosen route")
    if not 1 <= opt.limit <= 1500000:
        ap.error("The web viewer accepts 1 to 1,500,000 points")
    camera = json.loads(opt.cameras.read_text(encoding="utf8"))
    frames = trajectory(camera)
    seconds = opt.seconds if opt.seconds is not None else float(camera.get("seconds", len(frames) / float(camera.get("fps", 30))))
    if not math.isfinite(seconds) or not 1 <= seconds <= 3600:
        ap.error("Supply a path between 1 and 3600 seconds or set --seconds")
    model = stem.with_suffix(".splat")
    config = stem.with_suffix(".json")
    if model.exists() or config.exists():
        ap.error("Use a fresh output name to preserve the existing pair")
    records = pack(read_points(opt.ply), opt.limit)
    result = dict(version=1, route=opt.route, view=opt.view, startKm=opt.start_km,
                  endKm=opt.end_km, seconds=seconds, count=len(records), file=model.name, frames=frames)
    body = json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    if len(body.encode()) > 12000000:
        ap.error("Shorten the path or reduce camera frame rate")
    stem.parent.mkdir(parents=True, exist_ok=True)
    with model.open("xb") as f:
        f.write(records.tobytes())
    with config.open("x", encoding="utf8") as f:
        f.write(body)
    print(f"{len(records):,} Gaussians, {len(frames)} poses, {seconds:g}s. Select both {model.name} and {config.name} in the viewer.")


if __name__ == "__main__":
    main()
