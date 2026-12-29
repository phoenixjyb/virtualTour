"""CPU sanity check on registered outdoor images. Fixed centers, isotropic Gaussians.

No densification or view-dependent color. Only fit color, opacity and scale.
The test split is withheld from fitting but participates in SfM initialization.
"""
import argparse
import json
import math
import time
from pathlib import Path

import numpy as np
import pycolmap
import torch
from PIL import Image
from skimage.metrics import structural_similarity

from pack_splats import pack, read_points

RADIUS = 5


def project(model, im, images, xyz, width):
    camera = model.cameras[im.camera_id]
    height = round(width * camera.height / camera.width)
    with Image.open(images / im.name) as image:
        target = np.asarray(image.resize((width, height), Image.Resampling.LANCZOS), dtype=np.float32)/255
    rt = im.cam_from_world().matrix()
    coords = xyz @ rt[:, :3].T + rt[:, 3]
    z = coords[:, 2]
    ids = np.flatnonzero(z > 0)
    ids = ids[np.argsort(z[ids])]
    xy = camera.img_from_cam(coords[ids]) * [width/camera.width, height/camera.height] - .5
    keep = np.all(np.isfinite(xy) & (xy >= -RADIUS) & (xy < [width+RADIUS, height+RADIUS]), axis=1)
    ids, xy = ids[keep], xy[keep]
    offsets = np.arange(-RADIUS, RADIUS+1)
    grid = np.stack(np.meshgrid(offsets, offsets), axis=-1).reshape(-1, 2)
    samples = np.rint(xy).astype(int)[:, None, :] + grid
    valid = np.all((samples >= 0) & (samples < [width, height]), axis=-1)
    point = ids[np.nonzero(valid)[0]]
    dist2 = ((samples-xy[:, None, :])**2).sum(axis=-1)[valid]
    x, y = samples[valid].T
    pix = y*width+x
    # Stable sort preserves front-to-back order within each pixel.
    order = np.argsort(pix, kind="stable")
    px = pix[order]
    unique, starts, sizes = np.unique(px, return_index=True, return_counts=True)
    focal = camera.calibration_matrix()[0, 0] * width / camera.width
    to_tensor = torch.from_numpy
    return (to_tensor(point[order]), to_tensor(px), to_tensor(np.repeat(starts, sizes)),
            to_tensor(dist2[order].astype("f")), to_tensor((focal/z[point[order]]).astype("f")),
            to_tensor(target))


def render(params, frame):
    index, pixel, first, d2, inv, target = frame
    sigma = torch.exp(params[:, 4])[index] * inv
    alpha = torch.sigmoid(params[:, 3])[index] * torch.exp(-.5*d2/(sigma.square()+.30))
    # Prefix log-transmission, subtract each pixel's starting prefix.
    prefix = torch.nn.functional.pad(torch.cumsum(torch.log1p(-alpha.clamp(max=.9999)), 0,
                                                  dtype=torch.float64), (1, 0))[:-1]
    weight = alpha * torch.exp(prefix-prefix[first]).float()
    colors = torch.sigmoid(params[:, :3])[index]
    out = torch.zeros_like(target).view(-1, 3)
    out.index_add_(0, pixel, weight[:, None]*(colors-.16))
    return out.reshape_as(target)+.16


@torch.no_grad()
def evaluate(params, frames):
    scores = []
    for f in frames:
        predicted = render(params, f).numpy()
        reference = f[-1].numpy()
        scores.append([-10*math.log10(max(np.mean((reference-predicted)**2), 1e-10)),
                       structural_similarity(reference, predicted, data_range=1., channel_axis=2)])
    psnr, ssim = np.mean(scores, axis=0)
    return dict(psnr_db=round(float(psnr), 3), ssim=round(float(ssim), 5))


def export(path, xyz, params):
    fields = "x y z red green blue opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3".split()
    rgb = 255*torch.sigmoid(params[:, :3]).numpy()
    rotation = np.tile([1, 0, 0, 0], (len(params), 1))
    rows = np.column_stack([xyz, rgb, params[:, 3].numpy(),
                            np.repeat(params[:, 4:5].numpy(), 3, axis=1), rotation])
    header = f"ply\nformat binary_little_endian 1.0\nelement vertex {len(rows)}\n"
    with path.open("xb") as stream:
        stream.write((header+"".join(f"property float {k}\n" for k in fields)+"end_header\n").encode())
        stream.write(rows.astype("<f4").tobytes())
    return pack(read_points(path), 60000)


def run(work, steps):
    root = Path(__file__).resolve().parents[1]
    if root in (work, *work.parents) or steps < 1:
        raise ValueError("Use a private SfM directory and positive step count")
    torch.set_num_threads(2)
    data = json.loads((work / "metrics.json").read_text())
    model = pycolmap.Reconstruction(work / "sparse" / str(data["component"]))
    points = list(model.points3D.values())
    images = sorted(model.images.values(), key=lambda im: im.name)
    if not 6 <= len(images) <= 32 or not 100 <= len(points) <= 25000:
        raise ValueError("This small CPU test requires 6–32 views and 100–25000 points")
    xyz = np.stack([p.xyz for p in points])
    rgb = np.stack([p.color for p in points]).astype("f")/255.
    width = 192
    frames = [project(model, im, work/"images", xyz, width) for im in images]
    train = [f for i, f in enumerate(frames) if i % 7 != 3]
    test = [f for i, f in enumerate(frames) if i % 7 == 3]
    log_size = -torch.median(frames[len(frames)//2][4]).log()
    params = torch.nn.Parameter(torch.column_stack([
        torch.logit(torch.from_numpy(rgb).clamp(.02,.98)), torch.zeros(len(points)),
        log_size.expand(len(points))]))
    optimizer = torch.optim.Adam([params], lr=.06)
    initial = evaluate(params, test)
    begin = time.monotonic()
    for i in range(steps):
        frame = train[i % len(train)]
        loss = (render(params, frame)-frame[-1]).abs().mean()
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        with torch.no_grad():
            params[:, 4].clamp_(log_size-2, log_size+.55)
    seconds = time.monotonic()-begin
    final = evaluate(params, test)
    records = export(work/"technical.ply", xyz, params.detach())
    with (work/"technical.splat").open("xb") as stream:
        stream.write(records.tobytes())
    # Renderer-only poses for benchmarking. Never attach a route or kilometre.
    cameras = []
    for im in images:
        c = model.cameras[im.camera_id]
        fov = math.degrees(2*math.atan(.5*c.height/c.calibration_matrix()[1, 1]))
        matrix = im.cam_from_world().inverse().matrix().copy()
        matrix[:, 1:3] *= -1
        cameras.append(matrix.flatten().tolist()+[fov])
    (work/"technical.camera.json").write_text(json.dumps(dict(frames=cameras),allow_nan=False))
    result = dict(method="CPU fixed-center isotropic", torch=str(torch.__version__),
                  width=width, height=frames[0][-1].shape[0], train=len(train), evaluation=len(test),
                  steps=steps, seconds=round(seconds, 2), initial=initial, final=final,
                  splats=len(records), bytes=records.nbytes)
    print("FIT_METRICS", json.dumps(result, allow_nan=False))
    (work/"fit.json").write_text(json.dumps(result, indent=2, allow_nan=False))
    if final["psnr_db"] <= initial["psnr_db"]:
        raise SystemExit("No PSNR improvement on the evaluation split")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("work", type=Path)
    ap.add_argument("--steps", type=int, default=108)
    opt = ap.parse_args()
    run(opt.work.resolve(), opt.steps)
