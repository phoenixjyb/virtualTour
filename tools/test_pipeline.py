"""Offline guardrail, video and registration tests with disposable fixtures."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

import sync
from prepare_capture import select
from reconstruct import registration_report


def fails(fn):
    try:
        fn()
    except (SystemExit, ValueError):
        return
    raise AssertionError("Expected rejection")


def repository(root):
    sync.ROOT = root
    def git(*args):
        return sync.git(*args, cwd=root)
    git("init", "-b", "main")
    git("config","user.name","test")
    git("config","user.email","test@example.invalid")
    git("commit","--allow-empty","-m","initial")
    base=git("rev-parse","HEAD")
    (root/"README.md").write_text("For a private preview only: hasPhotos=true")
    git("add","README.md")
    git("commit","-m","text")
    sync.check(base)
    git("remote","add","github","https://github.com/phoenixjyb/virtualTour.git")
    assert sync.endpoint("github")[1] == sync.PUBLIC
    git("remote","set-url","--push","github","https://github.com/example/elsewhere.git")
    fails(lambda:sync.endpoint("github",True))
    (root/"clip.splat").write_bytes(b"fixture")
    git("add","clip.splat")
    git("commit","-m","unwanted")
    git("rm","clip.splat")
    git("commit","-m","deleted")
    fails(lambda:sync.check(base))
    previous=git("rev-parse","HEAD")
    (root/"README.md").write_text("gh"+"p_"+"x"*30)
    git("commit","-am","test")
    fails(lambda:sync.check(previous))
    previous=git("rev-parse","HEAD")
    (root/"dist").mkdir()
    (root/"dist"/"data.js").write_text("const hasPhotos=true;")
    git("add","dist/data.js")
    git("commit","-m","photo mode")
    fails(lambda:sync.check(previous))


def video(root):
    target = root/"test.avi"
    writer = cv2.VideoWriter(str(target), cv2.VideoWriter_fourcc(*"MJPG"), 12, (320,180))
    rng = np.random.default_rng(10)
    for i in range(12):
        image = rng.integers(0,255,(180,320,3),dtype=np.uint8) if i else np.zeros((180,320,3),dtype=np.uint8)
        writer.write(image)
        writer.write(image)
    writer.release()
    result = select(target, root/"frames", fps=12, difference=6)
    assert result["kept"] == 11 and len(result["samples"])==24, result
    assert select(target, root/"frames", fps=12, difference=6)==result
    fails(lambda:select(target, root/"frames", fps=1))
    data=root/"frames"
    files=sorted((data/"images").glob("*.png"))
    poses=[]
    for i, f in enumerate(files):
        if i==5:
            continue
        m=np.eye(4)
        m[0,3]=i
        poses.append(dict(file_path="images/"+f.name,transform_matrix=m.tolist()))
    (data/"transforms.json").write_text(json.dumps(dict(frames=poses)))
    stats=registration_report(data)
    assert stats["max_skipped"]==1 and stats["step_ratio"]==2 and stats["registered"]==10
    print("CAPTURE_METRICS",json.dumps(stats))
    for route in ("rail", "road"):
        p=subprocess.run([sys.executable, "tools/reconstruct.py", "plan", "--capture", data/"images",
                          "--work",root/route,"--route",route,"--start-km","1","--end-km","1.2",
                          "--seconds","10","--masks",data/"masks"],text=True,capture_output=True,check=True)
        assert "sequential_matcher" in p.stdout and "ns-eval" in p.stdout and not (root/route).exists()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        video(root)
        (root/"repo").mkdir()
        repository(root/"repo")
        print("Capture, masked plan, registration gap and publication guard tests passed")
