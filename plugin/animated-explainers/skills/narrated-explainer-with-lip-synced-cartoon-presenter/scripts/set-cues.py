"""SFX cue sheet - written in GLOBAL seconds on the storyboard's cue words, converted to scene-local here (scene
starts from film.json, so run src/set-film.py first). Apple restraint: quiet (0.1-0.3), only on causal moments -
pop on arrivals, whoosh on push-ins, ping on counters/checks, click on UI presses, impact on the red moments.
Sound names = keys of film.json "sfx". usage (film root): <py> src/set-cues.py"""
import json
from pathlib import Path

G = {
    "s01-hook": [(0.15, "pop", 0.16), (3.2, "whoosh", 0.08), (3.95, "ping", 0.18)],
    "s02-who": [(5.72, "pop", 0.16), (8.18, "pop", 0.14), (10.48, "whoosh", 0.08), (10.88, "ping", 0.16)],
    "s03-plate": [(15.34, "pop", 0.14), (16.88, "whoosh", 0.1), (17.6, "pop", 0.12), (19.36, "pop", 0.12),
                  (20.5, "pop", 0.12), (22.58, "pop", 0.12), (23.87, "ping", 0.16)],
    "s04-n8n": [(25.9, "pop", 0.16), (27.66, "pop", 0.14), (28.82, "click", 0.12), (29.78, "click", 0.12), (30.66, "ping", 0.2)],
    "s05-sheets": [(31.97, "pop", 0.16), (33.91, "ping", 0.14), (35.33, "pop", 0.14), (37.27, "ping", 0.16)],
    "s06-agents": [(39.92, "pop", 0.14), (41.12, "click", 0.1), (42.14, "click", 0.1), (42.82, "click", 0.1),
                   (44.8, "whoosh", 0.08), (45.96, "click", 0.2), (46.06, "ping", 0.18)],
    "s07-process": [(48.27, "pop", 0.12), (48.93, "pop", 0.12), (49.71, "pop", 0.12), (50.45, "pop", 0.12), (51.89, "ping", 0.2)],
    "s08-close": [(54.07, "pop", 0.16), (54.65, "ping", 0.16), (56.19, "click", 0.14), (56.9, "whoosh", 0.08), (57.8, "ping", 0.14)],
}

p = Path("film.json")
f = json.loads(p.read_text(encoding="utf-8"))
start, t = {}, 0.0
for s, d in f["scenes"]:
    start[s] = t; t += d
assert set(G) <= set(start), f"scenes not in film.json: {set(G) - set(start)}"
cues = []
for s, cs in G.items():
    for g, sfx, vol in cs:
        loc = round(g - start[s], 2)
        assert 0 <= loc <= dict(f["scenes"])[s], f"{s}: cue at global {g} falls outside the scene"
        cues.append([s, loc, sfx, vol])
f["cues"] = cues
p.write_text(json.dumps(f, indent=2), encoding="utf-8")
missing = [v[0] for v in f.get("sfx", {}).values()
           if not Path("assets/audio/sfx", v[0]).exists() and not Path("assets/audio", v[0]).exists()]
print(len(cues), "cues; missing sfx files:", missing)
