# Video editing skills

Nine video-editing skills in the open [Agent Skills](https://agentskills.io/specification) format.
Each folder holds a `SKILL.md` (when to use it, what it needs, steps, exact numbers, a "Done when"
checklist and shared rules) plus its scripts and references. The same files work in Claude Code,
OpenAI Codex, Cursor, Gemini CLI, GitHub Copilot, Antigravity, OpenCode and other agents.

| # | Skill | What it makes |
|---|---|---|
| 01 | real-estate-listing-video-with-room-titles | 30 s property tour, a room title on each shot, 16:9 and 9:16 |
| 02 | cinematic-property-film-cut-on-the-beat | slow, floating ~50 s property film with beat cuts, dissolves and one grid transition |
| 03 | fast-cut-real-estate-film-from-log-footage | 1-minute fast cut from a raw S-Log3 + drone shoot, cuts on every beat, drop on the first hard cut |
| 04 | luxe-talking-head-reel-keywords-behind-speaker | 9:16 talking-head reel: keywords behind the speaker, word captions, proof pills, 3D card ring, background blur |
| 05 | copy-a-reference-reels-editing-style | frame-by-frame analysis of a reference reel (enter, stay, exit timings) to copy its style |
| 06 | captioned-talking-head-portfolio-reel-with-motion-graphics | ~50 s 9:16 "hire me" reel from phone clips: pauses cut, hook on frame 1, boxed captions, a graphic per sentence, real logos |
| 07 | n8n-workflow-showcase-videos-animated-from-real-workflows | 19.2 s voiceless 16:9 LinkedIn videos of real n8n workflows, sample data, music scored from code |
| 08 | restyle-finished-reel-with-reference-grade-and-new-brand | a reference reel's breakdown + its warm airy grade, bloom and push-ins on a finished reel, plus a new brand kit and end card |
| 09 | narrated-explainer-with-lip-synced-cartoon-presenter | 60 s Apple-style explainer with your cartoon presenter and voice clone, 16:9 then a 9:16 port |

## Install any plug-in with one prompt

Works in any AI app that can run commands on your computer: Claude, ChatGPT Codex, Gemini CLI, Cursor,
GitHub Copilot, Antigravity, OpenCode and others. Copy this prompt, change the plug-in name, and paste it into your AI app:

```
Install the <plug-in name> plug-in from https://github.com/jonnelolivavirtualassistant/skillsandplug-ins. Download the repository (git clone, or the ZIP), then run this in its folder: node install.mjs --plugin <plug-in name> (install Node.js 18 or newer first if it is missing). When it is done, tell me to restart this app.
```

| Plug-in name | What it does |
|---|---|
| `real-estate-video` | listing tours with room titles, cinematic property films, fast beat-cut films |
| `talking-head-video` | talking-head Reels and Shorts with captions, keywords and motion graphics |
| `reel-style-and-rebrand` | copy a reference reel's style and restyle a video with your brand |
| `animated-explainers` | n8n workflow showcase videos and explainers with a talking cartoon presenter |

It installs the plug-in in every AI app it finds on your computer. Restart the app, then ask for the video in plain words.


## Install (one command)

**Windows:** double-click `install.cmd`.
**Mac or Linux:** `sh install.sh`.
**Any computer, from a terminal in this folder:** `node install.mjs`.

That one command:
- installs the four Claude plugins through the `claude` command (real-estate-video, talking-head-video, reel-style-and-rebrand, animated-explainers);
- copies the nine skills into every other AI app it finds: Codex, Cursor, Gemini CLI, GitHub Copilot, Antigravity, OpenCode and the shared `~/.agents/skills`;
- removes any older copied skills from Claude, so nothing shows up twice.

If the `claude` command isn't installed, Claude gets the skills copied instead. Restart your AI apps afterwards.
Run it again any time to update. You need Node.js 18 or newer.

Options: `--dry-run` (show what would happen), `--uninstall` (remove everything again), `--agent claude,codex`
(only these apps), `--all` (every app in the list, found or not), `--no-plugins` (skills instead of plugins in Claude),
`--project <folder>` (one project only), `--only 04,06` (just some skills), `--plugin <name>` (one plugin only).

## Plugins (Claude desktop app and Claude Code)

The skills are also packaged as four plugins, one per kind of edit:

| Plugin | Skills |
|---|---|
| `real-estate-video` | 01 listing tour, 02 cinematic film, 03 fast cut |
| `talking-head-video` | 04 luxe keyword reel, 06 portfolio reel with motion graphics |
| `reel-style-and-rebrand` | 05 copy a reference reel, 08 restyle with a new brand |
| `animated-explainers` | 07 n8n workflow videos, 09 cartoon-presenter explainer |

- **Claude desktop app:** open the `.plugin` file you want and press install.
- **Claude Code:** `/plugin marketplace add "D:\claude skills\Video editing"`, then for example `/plugin install talking-head-video@nel-video-skills`.
- **After editing a skill:** run `node build-plugin.mjs` (add a version like `2.1.0` to bump it). It validates the skills, rebuilds every plugin folder and `.plugin` file, and updates `.claude-plugin/marketplace.json`. Then update the plugin in Claude.
- **New skill or new category:** add the numbered folder, then list its number under a plugin in `plugin-meta.json` (or add a new plugin entry there). The build stops if a skill is in no plugin or in two.

The plugins are for Claude. For Codex, Cursor, Gemini CLI and Copilot, keep using `node install.mjs`.

## Check after editing

```
node validate.mjs
```

It checks every skill against the Agent Skills rules (name format and match, description length,
compatibility length, file size) and the portability rules here (no machine-specific paths or
agent-specific wording in the instructions, referenced files exist). It must show 0 errors.

## Settings the scripts read

| Variable | Used by | What |
|---|---|---|
| `VE_FONT` | 01-04 | path to the title font (a variable .ttf with a weight axis) |
| `BRAND_FONT_BOLD`, `BRAND_FONT_LIGHT` | 08 | brand fonts; otherwise Segoe UI, Inter or DejaVu is found automatically |
| `CHROME_PATH` | 07 | Chrome or Chromium, if not found automatically |
| `GROQ_API_KEY` | 06 | free transcription (or use local faster-whisper) |
| `SPATIAL_FILM` | 09 | the spatial-film skill folder, if not found automatically |
| `EL` | 09 | ElevenLabs key (paid) |

Keys stay in environment variables or a local `.env`. Never put them in these files.

## Where each skill came from

Skills 01-05 were written for Daybreak Edit samples. 06-09 come from the free247editor, outbox and
Talking Explainer sessions. Paths inside the scripts are relative to the folder they were run from,
so point them at your own footage folders before running.

| # | Session folder on Nel's PC | Outcome |
|---|---|---|
| 04 | Desktop\Video Editor\luxe-reel, D:\outbox\sample-1-edited v1-v3 (2026-12-12) | delivered; v3 is the latest |
| 05 | D:\outbox\reel-analysis-2026-12-12 | measurements used by 04 and 08 |
| 06 | Desktop\free247editor\kit\video-projects\portfolio-video and portfolio-reel (2026-11-04) | portfolio-reel final approved after one note (spell it Nel) |
| 07 | D:\outbox\n8n-showcase-2026-11-05 | v2 after two notes (sample data, real node icons) |
| 08 | D:\outbox\orbit-scene-video-2026-12-12 | delivered in one pass |
| 09 | D:\Talking Explainer\films\nel-intro and nel-intro-9x16 | both rendered at 60 fps |

## Changes in version 2.0 (2026-12-17)

- Skill 04's `name` now matches its folder (it was `luxe-talking-head-reels`, which strict agents reject).
- Every skill has `compatibility` and `metadata` fields, a "Before you start" section (tools to check,
  what to ask the user, defaults), a "Done when" checklist and the shared rules.
- Agent-specific wording and machine-specific paths were removed from the instructions. Session
  history moved to a "History" section at the end.
- Scripts find Chrome, fonts and the spatial-film engine on Windows, macOS and Linux, with
  environment variables to override.
- Added `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `install.mjs` and `validate.mjs`.
- Added four category plugins (real estate, talking head, reel style and rebrand, animated explainers), built by `build-plugin.mjs` from the numbered folders.
