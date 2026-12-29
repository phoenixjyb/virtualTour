"""Round-trip a wholly synthetic 3DGS scene. No real photos or GPU required."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

BASE = Path(__file__).resolve().parents[1]


def fixture(root):
    fields = ["x", "y", "z", "f_dc_0", "f_dc_1", "f_dc_2", "opacity",
              "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"]
    ply = root / "points.ply"
    rows = []
    for z in (-3., -2.):
        for x in (-1., 0., 1.):
            color = [1.76, -1.7, -1.7] if z == -2 else [-1.7, -1.7, 1.76]
            rows.append([x, 0., z] + color + [8., -2.5, -1.65, -3., 1., 0., 0., 0.])
    with ply.open("wb") as f:
        header = f"ply\nformat binary_little_endian 1.0\nelement vertex {len(rows)}\n"
        f.write((header + "".join(f"property float {k}\n" for k in fields) + "end_header\n").encode())
        f.write(np.asarray(rows, dtype="<f4").tobytes())
    poses = []
    for x in (0., .25, .5):
        m = np.eye(4)
        m[0, 3] = x
        poses.append(dict(camera_to_world=m.flatten().tolist(), fov=60))
    path = root / "camera.json"
    path.write_text(json.dumps(dict(camera_type="perspective", seconds=8, camera_path=poses)))
    return ply, path


def run():
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        ply, cameras = fixture(root)
        for route, view in [("rail", "ride"), ("road", "fly")]:
            stem = root / route
            args = [sys.executable, str(BASE / "tools/pack_splats.py"), "--ply", str(ply),
                    "--cameras", str(cameras), "--route", route, "--view", view,
                    "--start-km", "73.4", "--end-km", "73.6", "--out", str(stem)]
            subprocess.run(args, check=True)
            subprocess.run(["node", "tools/test_splats.cjs", str(stem)], cwd=BASE, check=True)
            assert subprocess.run(args, stderr=subprocess.PIPE).returncode != 0, "overwrote existing files"

        # Simulate the two camera partitions from ns-export, including the implicit
        # numeric order of frame_2 vs frame_10. Pose coordinates differ from raw input.
        data, export = root / "data", root / "export"
        data.mkdir()
        export.mkdir()
        ply.rename(export / "splat.ply")
        rows = []
        for no, x in [(10, .5), (1, 0.), (2, .25)]:
            mat = np.eye(4)[:3]
            mat[0, 3] = x
            rows.append(dict(file_path=f"images_2/frame_{no}.png", transform=mat.tolist()))
        inputs = [dict(file_path=f"images/frame_{no}.png") for no in [10, 1, 2]]
        (data / "transforms.json").write_text(json.dumps(dict(h=720, fl_y=360 * np.sqrt(3), frames=inputs)))
        for split, items in [("train", rows[:2]), ("eval", rows[2:])]:
            (export / f"transforms_{split}.json").write_text(json.dumps(items))
        command = [sys.executable, str(BASE / "tools/reconstruct.py")]
        options = ["--work", str(root), "--route", "rail", "--start-km", "73.4", "--end-km", "73.6",
                   "--seconds", "8"]
        subprocess.run(command + ["plan", "--capture", str(root / "movie.mp4")] + options,
                       check=True, stdout=subprocess.PIPE)
        subprocess.run(command + ["package"] + options, check=True)
        stem = root / "view" / "rail_60000"
        result = json.loads(stem.with_suffix(".json").read_text())
        assert len(result["frames"]) == 192 and result["frames"][0][3] == 0 and result["frames"][-1][3] == .5
        assert result["frames"][80][3] < result["frames"][81][3]
        assert abs(result["frames"][0][12] - 60) < .00001
        assert "images_2" not in json.dumps(result)
        assert subprocess.run(command + ["package"] + options, stderr=subprocess.PIPE).returncode != 0
        print("Training-space camera path and private packaging checks passed")


if __name__ == "__main__":
    run()
