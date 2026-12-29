"""One private capture at a time. Run 'doctor' first, then 'prepare', 'train' and 'package'."""
import argparse
import json
import math
import re
import shlex
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMMANDS = ["ffmpeg", "colmap", "ns-process-data", "ns-train", "ns-export"]


def run(*argv, plan=False):
    print("$", shlex.join(map(str, argv)), flush=True)
    if not plan:
        subprocess.run(list(map(str, argv)), check=True)


def doctor():
    ok = True
    for name in COMMANDS + ["nvidia-smi", "node"]:
        path = shutil.which(name)
        print(name, path or "missing")
        if name in COMMANDS and not path:
            ok = False
    if shutil.which("nvidia-smi"):
        run("nvidia-smi", "--query-gpu=name,memory.total,memory.free", "--format=csv")
    try:
        import numpy
        import torch
        print("NumPy", numpy.__version__, "PyTorch", torch.__version__, "CUDA", torch.version.cuda)
        gpu = torch.cuda.is_available()
        print("Training device", torch.cuda.get_device_name(0) if gpu else "CUDA unavailable")
        ok = ok and gpu
    except ImportError as e:
        print(str(e))
        ok = False
    if not ok:
        raise SystemExit("Set up the Nerfstudio environment on the GPU machine before training.")


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def registered_path(data, export, seconds, reverse=False):
    """Match optimized training-space poses to processed optical intrinsics, never to raw world poses."""
    import numpy as np

    def key(path):
        return Path(str(path).replace(chr(92), "/")).name

    meta = read(data / "transforms.json")
    intrinsics = {key(row["file_path"]): row for row in meta["frames"]}
    if len(intrinsics) != len(meta["frames"]):
        raise ValueError("Overlapping filenames. Use a single camera capture or a manually planned path.")
    poses = {}
    for split in ("train", "eval"):
        path = export / ("transforms_" + split + ".json")
        if split == "eval" and not path.exists():
            continue
        for row in read(path):
            name = key(row["file_path"])
            if name not in intrinsics:
                raise ValueError("Cannot match exported camera to input frame " + name)
            poses.setdefault(name, row["transform"])
    if len(poses) < 2:
        raise ValueError("Too few registered camera poses")
    names = sorted(poses, key=lambda n: [int(x) if x.isdigit() else x.lower()
                                        for x in re.split(r"(\d+)", n)], reverse=reverse)
    raw = []
    for name in names:
        params = {**meta, **intrinsics[name]}
        if params.get("camera_model", "OPENCV") not in ("PERSPECTIVE", "OPENCV", "PINHOLE", "SIMPLE_PINHOLE"):
            raise ValueError("Use a rectified perspective capture or export a manual perspective path")
        fy = params.get("fl_y", params.get("fl_x"))
        if not fy or not params.get("h"):
            raise ValueError("Missing focal length or image height. Use a manual camera path.")
        fov = math.degrees(2 * math.atan(.5 * float(params["h"]) / float(fy)))
        matrix = np.eye(4)
        pose = np.asarray(poses[name], dtype=float)
        if pose.shape == (4, 4):
            pose = pose[:3]
        matrix[:3] = pose.reshape(3, 4)
        if (not np.isfinite(matrix).all() or np.linalg.det(matrix[:3, :3]) < .99 or
                not np.allclose(matrix[:3,:3].T @ matrix[:3,:3], np.eye(3), atol=.01)):
            raise ValueError("Invalid camera matrix")
        raw.append((matrix, fov))
    # Consecutive frame names must be in capture order. Reparameterize by path length
    # so dropped frames or brief stops do not cause large speed changes.
    steps = np.linalg.norm(np.diff(np.stack([m[:3, 3] for m, _ in raw]), axis=0), axis=1)
    distance = np.r_[0., np.cumsum(steps)]
    if not np.isfinite(distance[-1]) or distance[-1] < 1e-7:
        raise ValueError("No usable camera translation")
    if np.max(steps) > 6 * np.median(steps[steps > 0]):
        print("Warning: large pose gap. Check camera order and tracking before using this path.")
    frames = []
    for d in np.linspace(0, distance[-1], min(36000, max(len(raw), round(seconds * 24)))):
        j = min(len(raw) - 1, np.searchsorted(distance, d, side="right"))
        u = (d - distance[j-1]) / max(steps[j-1], 1e-10)
        (a, va), (b, vb) = raw[j-1], raw[j]
        m = a + u * (b - a)
        left, _, right = np.linalg.svd(m[:3, :3])
        m[:3, :3] = left @ right
        frames.append(dict(camera_to_world=m.flatten().tolist(), fov=va + u * (vb - va)))
    print(len(raw), "registered poses in filename order:", names[0], "to", names[-1])
    return dict(camera_type="perspective", camera_path=frames, seconds=seconds)


def masked_prepare(src, masks, data, plan):
    # Preserve frame names for exact one-to-one masks in COLMAP and Nerfstudio.
    images = data/"images"
    sparse = data/"colmap"/"sparse"
    database = data/"colmap"/"database.db"
    if not plan:
        files = sorted(src.glob("frame_*.png"))
        if len(files) < 3:
            raise ValueError("Use the ordered PNG frames from prepare_capture.py")
        sparse.mkdir(parents=True)
        images.mkdir()
        (data/"masks").mkdir()
        (data/"sfm_masks").mkdir()
        for frame in files:
            mask = masks/frame.name
            shutil.copyfile(frame, images/frame.name)
            shutil.copyfile(mask, data/"masks"/frame.name)
            # COLMAP appends .png to the full original filename.
            shutil.copyfile(mask, data/"sfm_masks"/(frame.name+".png"))
    run("colmap","feature_extractor","--image_path",images,"--database_path", database,
        "--ImageReader.single_camera","1","--ImageReader.mask_path",data/"sfm_masks",plan=plan)
    run("colmap","sequential_matcher","--database_path",database,plan=plan)
    run("colmap","mapper","--image_path",images,"--database_path",database,"--output_path",sparse,plan=plan)
    run("ns-process-data","images","--data",images,"--output-dir",data,
        "--skip-colmap","--skip-image-processing",plan=plan)
    if not plan:
        path = data/"transforms.json"
        meta = read(path)
        for row in meta["frames"]:
            name = Path(row["file_path"]).name
            if not (data/"masks"/name).is_file():
                raise ValueError("No mask matched the registered frame")
            row["mask_path"] = "masks/"+name
        path.write_text(json.dumps(meta, allow_nan=False))


def registration_report(data):
    import numpy as np
    frames = read(data/"transforms.json")["frames"]
    images = sorted(p.name for p in (data/"images").iterdir() if p.suffix.lower() in (".jpg",".jpeg",".png"))
    poses = {Path(f["file_path"]).name: f["transform_matrix"] for f in frames}
    ids = [i for i, name in enumerate(images) if name in poses]
    if len(ids) != len(frames) or len(ids)<2:
        raise ValueError("Cannot establish a unique chronological sequence")
    centers = np.array([poses[images[i]] for i in ids])[:, :3, 3]
    steps = np.linalg.norm(np.diff(centers, axis=0), axis=1)
    if not np.isfinite(steps).all() or not steps.max()>1e-7:
        raise ValueError("No finite camera motion")
    stats = dict(extracted=len(images), registered=len(ids), fraction=len(ids)/len(images),
                 skipped_start=ids[0], skipped_end=len(images)-1-ids[-1],
                 max_skipped=int(max(np.diff(ids))-1),
                 step_ratio=float(steps.max()/np.median(steps[steps>0])))
    (data.parent/"registration.json").write_text(json.dumps(stats, indent=2, allow_nan=False))
    return stats


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["doctor", "plan", "prepare", "train", "export", "evaluate", "package"])
    parser.add_argument("--work", type=Path, help="Private per-capture directory outside this repository")
    parser.add_argument("--capture", type=Path, help="One sequential video or a directory of ordered photos")
    parser.add_argument("--masks", type=Path, help="Aligned PNG masks from prepare_capture.py")
    parser.add_argument("--iterations", type=int, default=30000)
    parser.add_argument("--route", choices=["rail", "road"])
    parser.add_argument("--start-km", type=float)
    parser.add_argument("--end-km", type=float)
    parser.add_argument("--seconds", type=float)
    parser.add_argument("--reverse", action="store_true", help="Reverse the pose order, preserving camera facing")
    parser.add_argument("--limit", type=int, default=60000)
    opt = parser.parse_args()
    if opt.step == "doctor":
        return doctor()
    if not opt.work:
        parser.error("--work is required")
    if (opt.step == "plan" or opt.step == "package") and (
            None in (opt.route,opt.start_km,opt.end_km,opt.seconds) or
            not 1 <= opt.seconds <= 3600 or not 1 <= opt.limit <= 1500000 or
            not 0 <= opt.start_km < opt.end_km <= (511 if opt.route=="road" else 418.578)):
        parser.error("Check route, captured interval, point budget and duration")
    folder = opt.work.expanduser().resolve()
    if any(p == ROOT or (p / ".git").exists() for p in (folder, *folder.parents)):
        parser.error("Keep captures, models and logs outside the repository")
    data, output, export = folder / "data", folder / "output", folder / "export"
    plan = opt.step == "plan"
    if plan or opt.step == "prepare":
        if not opt.capture:
            parser.error("Specify one --capture")
        src = opt.capture.expanduser().resolve()
        if ROOT in (src, *src.parents):
            parser.error("Keep source media outside the checkout")
        if not plan and not src.exists():
            parser.error("Capture not found")
        if not plan and (folder.exists() or folder == src or src in folder.parents):
            parser.error("Use a new working directory separate from the capture")
        if not plan:
            folder.mkdir(parents=True, mode=0o700)
        if opt.masks:
            masked_prepare(src, opt.masks.expanduser().resolve(), data, plan)
        else:
            run("ns-process-data", "images" if src.is_dir() else "video", "--data", src,
                "--output-dir", data, "--matching-method", "sequential", plan=plan)
        if not plan:
            print("Check pose continuity and end points before training:", registration_report(data))
    if plan or opt.step == "train":
        if not plan and (output.exists() or export.exists() or not (data / "transforms.json").exists()):
            parser.error("Use a prepared capture with no existing output or export")
        if opt.iterations <= 0:
            parser.error("--iterations must be positive")
        start = time.monotonic()
        extra = ["nerfstudio-data","--downscale-factor","1"] if opt.masks or (data/"sfm_masks").exists() else []
        run("ns-train", "splatfacto", "--data", data, "--output-dir", output,
            "--vis", "tensorboard", "--max-num-iterations", opt.iterations, *extra, plan=plan)
        if not plan:
            (folder/"training.json").write_text(json.dumps(dict(
                iterations=opt.iterations, seconds=round(time.monotonic()-start, 2))))
    if plan or opt.step in ("train","export","evaluate"):
        configs = [output / "MODEL" / "config.yml"] if plan else list(output.rglob("config.yml"))
        if len(configs) != 1:
            raise ValueError("Expected exactly one training config")
        if opt.step != "evaluate":
            for kind, expected in [("gaussian-splat","splat.ply"),("cameras","transforms_train.json")]:
                if not (export/expected).exists():
                    run("ns-export", kind, "--load-config", configs[0], "--output-dir", export, plan=plan)
        if plan or opt.step == "evaluate":
            metrics=folder/"evaluation.json"
            if not plan and metrics.exists():
                parser.error("Evaluation already exists")
            run("ns-eval","--load-config",configs[0],"--output-path",metrics,plan=plan)
    if plan or opt.step == "package":
        stem = folder / "view" / (opt.route + "_" + str(opt.limit))
        path = stem.with_suffix(".camera.json")
        if not plan:
            if any(stem.with_suffix(s).exists() for s in [".splat", ".json", ".camera.json"]):
                parser.error("Package already exists. Use a new point budget or pack_splats.py with a fresh name.")
            trajectory = registered_path(data, export, opt.seconds, opt.reverse)
            stem.parent.mkdir(mode=0o700, exist_ok=True)
            with path.open("x", encoding="utf8") as f:
                json.dump(trajectory, f, allow_nan=False)
        run(sys.executable, ROOT / "tools/pack_splats.py", "--ply", export / "splat.ply", "--cameras", path,
            "--route", opt.route, "--view", "ride", "--start-km", opt.start_km, "--end-km", opt.end_km,
            "--limit", opt.limit, "--out", stem, plan=plan)


if __name__ == "__main__":
    main()
