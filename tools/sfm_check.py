"""Test one outdoor or private dataset offline, without a training GPU."""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import pycolmap
from PIL import Image, ImageOps


def measure(images, work, sequential=False, width=1400):
    root = Path(__file__).resolve().parents[1]
    if root in (work, *work.parents) or work == images or images in work.parents:
        raise ValueError("Use a fresh working directory outside the checkout and image source")
    paths = sorted(p for p in images.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    if len(paths) < 3:
        raise ValueError("Need at least three views")
    work.mkdir(mode=0o700, parents=True, exist_ok=False)
    small, db, sparse = work / "images", work / "database.db", work / "sparse"
    small.mkdir()
    sparse.mkdir()
    start = time.monotonic()
    for i, path in enumerate(paths):
        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im)
            im.thumbnail((width, width))
            im.convert("RGB").save(small / f"{i:06d}.jpg", quality=95)
    pycolmap.set_random_seed(0)
    pycolmap.extract_features(db, small, camera_mode=pycolmap.CameraMode.SINGLE,
                              device=pycolmap.Device.cpu)
    match = pycolmap.match_sequential if sequential else pycolmap.match_exhaustive
    match(db, device=pycolmap.Device.cpu)
    models = pycolmap.incremental_mapping(db, small, sparse)
    if not models:
        raise ValueError("No registered component")
    largest = max(models, key=lambda i: models[i].num_reg_images())
    model = models[largest]
    ids = sorted(int(Path(im.name).stem) for im in model.images.values())
    centers = {int(Path(im.name).stem): im.projection_center() for im in model.images.values()}
    steps = np.linalg.norm(np.diff([centers[i] for i in ids], axis=0), axis=1)
    stats = dict(pycolmap=pycolmap.__version__, input_views=len(paths), registered=len(ids),
                 fraction=round(len(ids)/len(paths), 5), points=model.num_points3D(),
                 component=largest, components=len(models), first=ids[0], last=ids[-1],
                 max_skipped=int(max(np.diff(ids)) - 1), max_step_ratio=round(float(
                     max(steps) / max(np.median(steps), 1e-10)), 3),
                 reprojection_px=round(model.compute_mean_reprojection_error(), 4),
                 seconds=round(time.monotonic()-start, 2), sequential=sequential)
    (work / "metrics.json").write_text(json.dumps(stats, indent=2, allow_nan=False))
    print("SFM_METRICS", json.dumps(stats), flush=True)
    return stats


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("images", type=Path)
    ap.add_argument("work", type=Path)
    ap.add_argument("--sequential", action="store_true", help="Only for ordered, zero-padded captures")
    opt = ap.parse_args()
    result = measure(opt.images.resolve(), opt.work.resolve(), opt.sequential)
    if result["fraction"] < .8:
        raise SystemExit("Registration below 80%, inspect the trajectory before training")
