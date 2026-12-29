"""Build a private geographic manifest from individually calibrated preview pairs.

Optional <stem>.local.json holds sourceIds, bbox [west,south,east,north], alignment,
id and metrics. The web server deliberately excludes this evidence.
"""
import argparse
import json
import math
import re
from pathlib import Path

from serve import ROOT, index


def build(library):
    raw, models = index(library)
    rows = json.loads(raw)["sections"]
    rows.sort(key=lambda r: tuple(r["camera"][k] for k in ("route","view","startKm")))
    groups, result, seen = {}, [], set()
    for row in rows:
        camera = row["camera"]
        path = models[row["id"]]
        route, view = camera["route"], camera["view"]
        a, b = camera["startKm"], camera["endKm"]
        if route not in ("road","rail") or view not in ("ride","fly") or not 0<=a<b<=(511 if route=="road" else 418.578):
            raise ValueError("Invalid route interval")
        local = path.with_suffix(".local.json")
        info = json.loads(local.read_text()) if local.exists() else {}
        uid = info.get("id", f"{route}-{view}-{round(a*1000)}-{round(b*1000)}")
        if not re.fullmatch(r"[a-zA-Z0-9_-]+",uid) or uid in seen:
            raise ValueError("Duplicate or invalid section ID")
        seen.add(uid)
        bbox = info.get("bbox")
        if bbox is not None and (len(bbox)!=4 or not all(math.isfinite(n) for n in bbox)
                                 or not -180<=bbox[0]<bbox[2]<=180 or not -90<=bbox[1]<bbox[3]<=90):
            raise ValueError("Invalid WGS84 bounds")
        refs = info.get("sourceIds", [])
        verified = bool(bbox and refs and info.get("alignment") and info.get("authorized") is True)
        levels = [dict(file=str(models[l["id"]].relative_to(library)), count=l["count"],
                       bytes=l["bytes"], estimatedBytes=l["count"]*142+262144) for l in row["levels"]]
        entry = dict(id=uid, route=route, view=view, startKm=a, endKm=b, bbox=bbox,
                     camera=str(path.with_suffix(".json").relative_to(library)), seconds=camera["seconds"],
                     method="3dgs", levels=levels, sourceIds=refs, alignment=info.get("alignment"),
                     metrics=info.get("metrics",{}), status="ready" if verified else "preview",
                     previous=None, next=None)
        group=groups.setdefault((route,view),[])
        if group:
            prev=group[-1]
            if (prev["startKm"]==a or prev["endKm"]>=b or len(group)>1 and group[-2]["endKm"]>a):
                raise ValueError("Nested or ambiguous overlap")
            prev["next"]=uid
            entry["previous"]=prev["id"]
        group.append(entry)
        result.append(entry)
    return dict(version=1,sections=result)


if __name__ == "__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("library",type=Path)
    ap.add_argument("output",type=Path)
    args=ap.parse_args()
    dest=args.output.resolve()
    if ROOT in dest.parents:
        ap.error("Keep private manifests outside the checkout")
    report=build(args.library.resolve())
    with dest.open("x",encoding="utf8") as f:
        json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False)
