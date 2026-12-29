# 开发与 GPU 环境

网页为原生静态文件。参考工具链为 Node 22、Python 3.11、NumPy 2.2.6、OpenCV headless 4.11.0.86、FFmpeg 和 FFprobe。用 `python3 -m venv .venv` 和 `source .venv/bin/activate` 隔离依赖。开发机也已用 Python 3.13 和 OpenCV 4.12 跑过筛帧与打包测试。

1. 在训练机现有环境运行 `python -B tools/worker.py`，或从开发机运行 `python3 -B tools/worker.py --host "$WORKER" --python "$WORKER_PYTHON"`。后者采用现有 SSH 别名和远程绝对解释器路径，不改远程文件。检查显卡、剩余显存、驱动、工具链、包版本、当前目录可用空间和已有任务。
2. 先复用已通过验证的环境。优先选择有充足空闲显存的 24 GB 卡，先跑单个区段。若仅有 16 GB，减少分辨率与点数，分时运行。不要结束其他进程。Windows 上使用 WSL 的宿主驱动。
3. 如需新环境，Linux 或 WSL 预装 CUDA Toolkit 12.8、Python 3.11、COLMAP、FFmpeg 和编译器后可运行 `bash tools/setup_gpu.sh "$HOME/venvs/jingyuan"`。脚本仅接受新路径，固定候选包版本并保存实际安装清单。该组合尚未在目标 GPU 上验证，尤其要实测 gsplat 内核编译和显卡架构支持。
4. 运行 `python tools/reconstruct.py doctor`。诊断通过后用短段试训，记录 `nvidia-smi` 采样周期、并发负载、训练和导出耗时。不要把整卡占用直接当单任务峰值。

[PyTorch 版本](https://pytorch.org/get-started/previous-versions/) · [Nerfstudio 依赖](https://github.com/nerfstudio-project/nerfstudio/blob/main/pyproject.toml) · [Splatfacto](https://docs.nerf.studio/nerfology/methods/splat.html)
