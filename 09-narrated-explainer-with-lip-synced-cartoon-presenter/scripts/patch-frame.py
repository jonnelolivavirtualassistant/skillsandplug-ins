import sys
import os
_cands = [os.environ.get("SPATIAL_FILM", "")] + [os.path.expanduser(f"~/{d}/skills/spatial-film") for d in
          (".claude", ".agents", ".codex", ".cursor", ".gemini", ".copilot")]
_engine = next((c for c in _cands if c and os.path.isfile(os.path.join(c, "scripts", "patch_exact.py"))), None)
if not _engine:
    raise SystemExit("spatial-film skill not found. Install talking-explainer, or set SPATIAL_FILM to its folder.")
sys.path.insert(0, os.path.join(_engine, "scripts"))
from patch_exact import patch
patch("assets/kit.css", [("--wh: #0071E3; --wh-hi: #2997FF; --wh-lo: #0058B0; --wh-ink: #0066CC;",
                          "--wh: #0072B2; --wh-hi: #2E95D3; --wh-lo: #005685; --wh-ink: #005E94;")])
patch("frame.md", [
 ("""<!-- FILM-SPECIFIC parts are marked [FILM]. They still hold the worked example's values (REA - "Reverse Engineer
     Anything", 129.0s). Rewrite every [FILM] part for this film (SKILL.md phase 4) before any worker starts. -->""",
  "<!-- [FILM] parts below are written for THIS film (Nel - Intro, 60.0s). -->"),
 ("[FILM] 129.0s (126.2s voice + 2.8s held end card),", "[FILM] EXACTLY 60.0s (56.74s voice + 3.26s held end card),"),
 ("[FILM] 12 scenes + two full-film overlays", "[FILM] 8 scenes + two full-film overlays"),
 ("""- **UI/UX animation** - [FILM] s06-s08: the agent terminal types (one `tl.set` per character or per word), a cursor
  on arcs (keyframe arrays, power2.inOut), presses (scale 0.96 -> 1), a search field filtering a list.""",
  """- **UI/UX animation** - [FILM] s03 service tiles, s04 the n8n flow (a dot travelling connectors, nodes lighting),
  s05 a sheet whose rows type in and get status pills, s06 agent cards + a CRM draft + the Approve press (scale
  0.96 -> 1), s08 the /plan stepper. Cursor moves on arcs (keyframe arrays, power2.inOut)."""),
 ("""- **The spine = THE LENS** (`.ap-lens` blue round badge with a magnifier glyph, and `.ap-ring` - the big
  inspection ring it becomes when it hovers over a thing). It means "look inside / find out how it works".
  [FILM] Born in s04, it is the topic's mark in s01, inspects the app in s06, is step 2 in s07, closes the film in
  s12. Same look everywhere""",
  """- **The spine = THE LENS** (`.ap-lens` blue round badge, and `.ap-ring` - the glow ring it becomes on a thing).
  [FILM] In THIS film its glyph is Solar `arrow-right` (from `references/icons-film.html`) instead of the magnifier:
  it means "Nel moves things forward". Born beside "forward." in s01; the check badge on the s03 tiles; the dot
  that runs the s04 flow; the cursor onto Approve in s06; the progress head on the s07 rail; a quiet accent by the
  s08 CTA. Same look everywhere"""),
 ("| [FILM] ORANGE = THEIRS (`--api` / `--api-ink`, kit class `.api`) | `#F56300` / `#B64400` - the famous cafe + its latte, the original app, someone else's software |",
  "| [FILM] ORANGE = NEEDS ATTENTION (`--api` / `--api-ink`, kit class `.api`) | `#F56300` / `#B64400` - ONLY the overdue invoices in s05 (orange TEXT uses `--api-ink`) |"),
 ("| [FILM] BLUE = the topic + your AI agent + evidence (`--wh` / `--wh-ink`, kit class `.wh`) | `#0071E3` / `#0066CC` - the lens, the agent, findings, evidence |",
  "| [FILM] BLUE = NEL + work that is moving (`--wh` / `--wh-ink`, kit class `.wh`) - the brand blue | `#0072B2` / `#005E94` - the lens, Nel's profile, services, nodes running, the CTA |"),
 ("| [FILM] GREEN = YOURS / allowed (`--ok` / `--ok-ink`, class `.ok`) | `#34C759` / `#1E8A3C` - learning, your own version, permission |",
  "| [FILM] GREEN = DONE / automated / approved / free (`--ok` / `--ok-ink`, class `.ok`) | `#34C759` / `#1E8A3C` - checks, \"Active\", \"Approved\", \"FREE\", done steps |"),
 ("| [FILM] GREY = hidden / unknown (`--reply`, class `.reply`) | `#86868B` / `#6E6E73` - the secret recipe, closed source code |",
  "| [FILM] GREY = the old manual pile / waiting (`--reply`, class `.reply`) | `#86868B` / `#6E6E73` - the task slips on the plate, \"assist.\", open invoices, unselected options |"),
 ("""[FILM] Data is fictional except the real subject: (list the exact real strings here).""",
  """[FILM] Real strings (the user's own facts): "Jonnel \\"Nel\\" Oliva", "Virtual Assistant", "AI Specialist",
"Philippines", "GMT+8", "Operations Manager", "2 years", "beside the CEO", the six services, "n8n", "Google
Sheets", "Plan your project", "Needs / Goal / Timing / Contact", "Plan your project with me". Fictional and
marked so: INV-1041..1045, "Client A".."Client E", "Sample Co." - never real client names. RED is unused in this
film."""),
 ("""[FILM] The NARRATION language:
(the profile's language) - the screen carries the short English key words on the narration's cue words.""",
  """[FILM] The NARRATION language:
English - the screen carries the short key words on the narration's cue words."""),
 ("(`m-brand`, [FILM] 8.1s-122.75s - from build-brand.py)", "(`m-brand`, [FILM] 4.98s-55.36s - from build-brand.py)"),
 ("""| `mascot/fx/steam.png`, `sparkle-burst.png` | optional accents (steam on a cup) |""",
  """| `mascot/fx/sparkle-burst.png` | optional accent |
| `logos/n8n.svg`, `logos/google-sheets.svg`, `logos/gmail.svg`, `logos/google-calendar.svg` | [FILM] REAL logos, allowed in this film only (s03 tiles, s04 window bar, s05 window bar) - own colours, never recoloured or stretched |"""),
 ("""| film start | 0.0 | canon floor |
| s01-hook -> s02-trending | 7.9 | canon floor |
| s02-trending -> s03-cafe | 18.3 | canon floor |
| s03-cafe -> s04-taste | 28.25 | STAGE POSE "LATTE" (defined once in s03, identical values in s04 - same worker) |
| s04-taste -> s05-short | 38.55 | canon floor |
| ... | ... | canon floor |
| s11-yours -> s12-close | 120.05 | canon floor |
| film end | 129.0 | the held end card (not a loop) |""",
  """| film start | 0.0 | canon floor |
| s01-hook -> s02-who | 4.78 | canon floor |
| s02-who -> s03-plate | 13.67 | canon floor |
| s03-plate -> s04-n8n | 24.51 | canon floor |
| s04-n8n -> s05-sheets | 31.28 | canon floor |
| s05-sheets -> s06-agents | 38.51 | canon floor |
| s06-agents -> s07-process | 46.86 | canon floor |
| s07-process -> s08-close | 52.66 | canon floor |
| film end | 60.0 | the held end card (not a loop) |"""),
])
print("frame.md + kit.css patched")
