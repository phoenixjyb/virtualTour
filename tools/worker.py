"""Check an existing worker without installing anything. Takes a local or SSH probe."""
import argparse
import importlib.metadata as metadata
import json
import platform
import re
import shlex
import shutil
import subprocess
import sys
from pathlib import Path


def probe():
    system = dict(platform=platform.system(), python=platform.python_version(),
                  freeGiB=round(shutil.disk_usage(Path.cwd()).free/2**30, 2))
    executables = ["ffmpeg", "ffprobe", "colmap", "ns-process-data", "ns-train", "ns-export", "ns-eval"]
    system["commands"] = {key: bool(shutil.which(key)) for key in executables}
    system["packages"] = {}
    for package in ["torch", "torchvision", "gsplat", "nerfstudio", "numpy", "opencv-python-headless", "opencv-python"]:
        try:
            system["packages"][package] = metadata.version(package)
        except metadata.PackageNotFoundError:
            pass
    for name, cmd in {"gpu": ["nvidia-smi", "--query-gpu=name,driver_version,memory.total,memory.free,utilization.gpu", "--format=csv"],
                      "ffmpeg": ["ffmpeg","-version"], "colmap": ["colmap","-h"], "nvcc": ["nvcc","--version"]}.items():
        try:
            p = subprocess.run(cmd, text=True, capture_output=True, timeout=30, check=True)
            lines = (p.stdout or p.stderr).splitlines()
            system[name] = lines[:8] if name=="gpu" else lines[-1 if name=="nvcc" else 0]
        except (OSError, subprocess.SubprocessError, IndexError):
            system[name] = None
    ok = False
    try:
        import torch
        import cv2
        import gsplat
        system["opencv"] = cv2.__version__
        system["cuda"] = torch.version.cuda
        system["cuda_available"] = torch.cuda.is_available()
        if system["cuda_available"]:
            system["device"] = torch.cuda.get_device_name(0)
            system["capability"] = list(torch.cuda.get_device_capability())
            ok = all(system["commands"].values()) and "nerfstudio" in system["packages"]
    except Exception as err:
        system["diagnostic"] = str(err)
    system["prerequisites"] = ok
    print(json.dumps(system, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", help="Existing SSH host alias")
    parser.add_argument("--python", default="python3", help="Absolute remote environment Python path")
    args = parser.parse_args()
    if not args.host:
        raise SystemExit(probe())
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]*", args.host):
        parser.error("Use a configured SSH alias")
    if args.python != "python3" and not Path(args.python).is_absolute():
        parser.error("Supply the absolute path of the environment interpreter")
    prefix = shlex.quote(str(Path(args.python).parent))
    env = "" if args.python == "python3" else f'PATH={prefix}:"$PATH" '
    command = env + "PYTHONDONTWRITEBYTECODE=1 " + shlex.quote(args.python) + " -"
    result = subprocess.run(["ssh","-T","-o","BatchMode=yes","-o","ConnectTimeout=8",
                             "-o","StrictHostKeyChecking=yes","-o","ClearAllForwardings=yes",
                             args.host,command], input=Path(__file__).read_bytes(), timeout=100)
    sys.exit(result.returncode)
