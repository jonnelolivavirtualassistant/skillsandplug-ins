"""Write the scene list + audio length into film.json. Cuts sit in the sentence pauses of src/timing/vo-words.json;
the scene durations add up to voice end + ~2.8s (the held end card). storyboard-local.py prints the list for you.
Cues (SFX) are set separately by src/set-cues.py. Edit the values below per film - they hold the worked example (REA).
usage (film root): <py> src/set-film.py"""
import json
from pathlib import Path

SCENES = [
    ["s01-hook", 4.78], ["s02-who", 8.89], ["s03-plate", 10.84], ["s04-n8n", 6.77], ["s05-sheets", 7.23],
    ["s06-agents", 8.35], ["s07-process", 5.8], ["s08-close", 7.34],
]
VOICE = 56.738  # ffprobe length of assets/audio/vo.mp3

p = Path("film.json")
f = json.loads(p.read_text(encoding="utf-8"))
f["scenes"] = SCENES
f["audio"][0]["dur"] = VOICE
f["ground"] = "#F5F5F7"
p.write_text(json.dumps(f, indent=2), encoding="utf-8")
t, starts = 0.0, []
for s, d in f["scenes"]:
    starts.append(f"{s} {t:.2f}"); t += d
print("total", round(t, 2), f"(voice {VOICE} + {t - VOICE:.2f}s end hold)")
print(" | ".join(starts))
