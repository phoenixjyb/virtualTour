#!/usr/bin/env bash
# Optional independent GPU environment. Reuse a validated worker before installing.
set -euo pipefail
target=${1:?Pass a NEW absolute virtualenv path outside this repository}
root="$(cd "$(dirname "$0")/.." && pwd)"
[[ "$target" = /* && ! -e "$target" && ! -L "$target" ]] || { echo "Expected a new absolute path"; exit 2; }
target="$(realpath -m "$target")"
[[ "$target/" != "$root/"* ]] || { echo "Keep environments outside the source tree"; exit 2; }
for cmd in ffmpeg ffprobe colmap nvidia-smi nvcc python3.11; do command -v "$cmd"; done
nvcc --version | grep -F 'release 12.8'
python3.11 -m venv "$target"
source "$target/bin/activate"
python -m pip install 'pip>=24' ninja
python -m pip install torch==2.7.1 torchvision==0.22.1 --index-url https://download.pytorch.org/whl/cu128
python -m pip install nerfstudio==1.1.5 gsplat==1.4.0 numpy==1.26.4 opencv-python-headless==4.10.0.84
python -m pip check
python -m pip freeze > "$target/installed.txt"
python -B "$root/tools/worker.py"
