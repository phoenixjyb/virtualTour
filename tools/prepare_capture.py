"""Select frames from a private, licensed clip; resume at the last complete sample."""
import argparse
import json
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def select(src, work, fps=6., sharpness=35., difference=2., start=0., seconds=30., masks=None):
    if ROOT in (work, *work.parents, src, *src.parents) or not src.is_file():
        raise ValueError("Keep footage and outputs outside the repository")
    if not all(math.isfinite(v) and v >= 0 for v in (fps, sharpness, difference, start, seconds)) or not fps or not seconds:
        raise ValueError("Invalid selection parameters")
    metadata = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=width,height,avg_frame_rate,codec_name:format=duration", "-of", "json", str(src)]))
    config = dict(source=str(src), size=src.stat().st_size, modified=src.stat().st_mtime_ns,
                  video=metadata, fps=fps, sharpness=sharpness, difference=difference,
                  start=start, seconds=seconds, masks=str(masks) if masks else None)
    checkpoint = work/"selection.json"
    if work.exists():
        state = json.loads(checkpoint.read_text())
        if state["config"] != config:
            raise ValueError("Source or settings changed. Use another output directory.")
        if state.get("complete"):
            return state
    else:
        work.mkdir(mode=0o700, parents=True)
        (work/"images").mkdir()
        if masks:
            (work/"masks").mkdir()
        state = dict(config=config, samples=[], kept=0)
    def save():
        temp = work/"selection.tmp"
        temp.write_text(json.dumps(state, allow_nan=False))
        temp.replace(checkpoint)
    save()
    video = cv2.VideoCapture(str(src))
    try:
        rate = video.get(cv2.CAP_PROP_FPS)
        if not video.isOpened() or not math.isfinite(rate) or rate <= 0:
            raise ValueError("Cannot read frame rate")
        first = round(start*rate)
        previous = None
        last = state["samples"][-1]["frame"] if state["samples"] else first-1
        kept = [s for s in state["samples"] if s.get("file")]
        if kept:
            previous = cv2.imread(str(work/"images"/kept[-1]["file"]), cv2.IMREAD_GRAYSCALE)
            previous = cv2.resize(previous, (320, 180), interpolation=cv2.INTER_AREA)
        if not video.set(cv2.CAP_PROP_POS_FRAMES, last+1):
            raise ValueError("Cannot seek to the selected frame")
        for frame in range(last+1, round((start+seconds)*rate)):
            if not video.grab():
                break
            if frame != first and int((frame-first)*fps/rate) == int((frame-first-1)*fps/rate):
                continue
            ok, image = video.retrieve()
            if not ok:
                raise ValueError("Decode error at frame "+str(frame))
            stamp = video.get(cv2.CAP_PROP_POS_MSEC)/1000
            small = cv2.resize(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), (320,180), interpolation=cv2.INTER_AREA)
            focus = float(cv2.Laplacian(small, cv2.CV_32F).var())
            delta = None if previous is None else float(cv2.absdiff(small, previous).mean())
            row = dict(frame=frame, timestamp=stamp, sharpness=focus, difference=delta)
            if focus < sharpness:
                row["excluded"] = "blur"
            elif delta is not None and delta < difference:
                row["excluded"] = "duplicate"
            else:
                name = f"frame_{frame:09d}.png"
                if masks:
                    mask = cv2.imread(str(masks/name), cv2.IMREAD_GRAYSCALE)
                    if mask is None or mask.shape != image.shape[:2]:
                        raise ValueError("Missing or incorrectly sized mask: "+name)
                    if not cv2.imwrite(str(work/"masks"/name), mask):
                        raise OSError("Mask write failed")
                if not cv2.imwrite(str(work/"images"/name), image):
                    raise OSError("Image write failed")
                previous = small
                row["file"] = name
                state["kept"] += 1
            state["samples"].append(row)
            save()
        if state["kept"] < 3:
            raise ValueError("Fewer than three usable frames. Inspect the clip.")
        state["complete"] = True
        save()
        return state
    finally:
        video.release()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("capture", type=Path)
    ap.add_argument("work", type=Path)
    ap.add_argument("--fps", type=float, default=6.)
    ap.add_argument("--sharpness", type=float, default=35.)
    ap.add_argument("--difference", type=float, default=2.)
    ap.add_argument("--start", type=float, default=0.)
    ap.add_argument("--seconds", type=float, default=30.)
    ap.add_argument("--masks", type=Path, help="Aligned frame_NNNNNNNNN.png, white=keep")
    opt = ap.parse_args()
    result = select(opt.capture.resolve(), opt.work.resolve(), opt.fps, opt.sharpness,
                    opt.difference, opt.start, opt.seconds, opt.masks.resolve() if opt.masks else None)
    print(result["kept"], "of", len(result["samples"]), "samples retained")
