"""Write the poses + fx of src/presenter-track.json. GLOBAL seconds = the cue word's start minus ~0.1s.
Keeps scale/home/enter/bob/blink/mouth from the scaffolded track. Only use poses the mascot has
(assets/mascot/manifest.json). Talking poses = the ones in assets/mascot/mouth-fit.json (the demo: idle, point,
present, thumbs-up, wave, celebrate, sit). think/walk have NO mouths - never while the voice talks (use fx/question
for a thinking beat instead). Change pose every ~2-4s on a word that earns it: point/present when something on the
stage is named, thumbs-up on a win, wave on hello/goodbye, idle between.
usage (film root): <py> src/set-presenter.py"""
import json
from pathlib import Path

P = [(0.0, "wave"), (1.6, "present"), (3.16, "point"), (5.24, "present"), (8.9, "idle"), (10.38, "point"),
     (12.6, "idle"), (14.04, "present"), (16.3, "idle"), (17.5, "point"), (20.4, "present"), (22.48, "point"),
     (23.9, "idle"), (24.88, "present"), (27.56, "point"), (30.56, "thumbs-up"), (31.63, "present"),
     (33.81, "point"), (35.23, "present"), (36.91, "point"), (38.2, "idle"), (38.96, "present"), (41.02, "point"),
     (44.86, "present"), (45.86, "thumbs-up"), (47.23, "present"), (49.61, "point"), (51.79, "thumbs-up"),
     (53.07, "idle"), (53.97, "present"), (56.09, "celebrate"), (57.6, "wave")]
FX = [{"sprite": "fx/sparkle-burst", "at": 3.95, "out": 4.7, "dx": 200, "dy": -620, "scale": 0.17},
      {"sprite": "fx/question", "at": 53.2, "out": 54.0, "dx": 170, "dy": -650, "scale": 0.16},
      {"sprite": "fx/confetti", "at": 56.2, "out": 57.6, "dx": 200, "dy": -640, "scale": 0.22}]

p = Path("src/presenter-track.json")
tr = json.loads(p.read_text(encoding="utf-8"))
have = {k.split("/", 1)[1] for k in json.loads(Path("assets/mascot/manifest.json").read_text(encoding="utf-8")) if k.startswith("poses/")}
talk = set(json.loads(Path("assets/mascot/mouth-fit.json").read_text(encoding="utf-8"))) if Path("assets/mascot/mouth-fit.json").exists() else set()
assert all(a[0] < b[0] for a, b in zip(P, P[1:])), "poses out of order"
assert {n for _, n in P} <= have, f"unknown poses: {sorted({n for _, n in P} - have)}"
silent = sorted({n for _, n in P} - talk) if talk else []
if silent: print("note: no mouths on", silent, "- keep them off spoken lines")
tr["_doc"] = ("Presenter track for compositions/m-presenter.html (spatial-film/scripts/build-presenter.py). Written by "
              "src/set-presenter.py - edit there. GLOBAL seconds = cue word minus ~0.1s.")
tr["poses"] = [[t, n] for t, n in P]
tr["fx"] = FX
p.write_text(json.dumps(tr, indent=2), encoding="utf-8")
print(len(P), "poses,", len(FX), "fx")
