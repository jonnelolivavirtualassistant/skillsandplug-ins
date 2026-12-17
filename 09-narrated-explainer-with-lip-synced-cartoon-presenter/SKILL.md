---
name: narrated-explainer-with-lip-synced-cartoon-presenter
description: Makes a 60 s narrated motion-design explainer (16:9, then a 9:16 port for TikTok, Reels and Shorts) with the user's own lip-synced cartoon presenter, a voice-clone voiceover, an Apple-style 3D look and 8 scenes built in HyperFrames, using the talking-explainer and spatial-film skills. Use when asked for an intro video, an explainer with my cartoon, a talking explainer, an animated self-introduction, or a vertical version of an existing explainer film.
compatibility: Requires the talking-explainer and spatial-film skills (github.com/brewed-ops/talking-explainer), Node 22+, Python 3.12, ffmpeg and HyperFrames. ElevenLabs key in the EL environment variable.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Narrated explainer with a lip-synced cartoon presenter

A 60 s narrated explainer with a lip-synced cartoon presenter, built scene by scene, then ported to vertical. Both versions rendered at 60 fps.

Read `references/example-script-nel-intro.md`, `references/frame-design-truth.md` and the scene-worker brief for your format before building.

## Before you start

**Needs:**
- The talking-explainer skills installed (`node repo/install.mjs`); set `SPATIAL_FILM` to the spatial-film folder if it isn't found
- Node 22+, Python 3.12 (`$PY`), ffmpeg, HyperFrames
- An ElevenLabs voice clone, key in the `EL` environment variable (paid: ask first)
- A built presenter profile (`~/.talking-explainer/profile/`)

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The script, word for word, and the exact length
- Facts to show, from the user's own material only
- Brand wordmark, accent colour and CTA
- 16:9 first, 9:16 port, or both

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Steps

1. **Script** (`references/example-script-nel-intro.md`): the user's words, voiced verbatim. 140 words ≈ 52-56 s. Every fact comes from the user's own material. Length is fixed at 60.0 s: the end card pads the rest, so the take must end by about 57.2 s.
2. **Voice:** ElevenLabs Multilingual v2, speed 1.0 (1.05 if over 57 s), stability 0.50, similarity 0.80, style 0.15, speaker boost on. The key lives only in the `EL` environment variable.
3. **Scene map:** one paragraph = one scene. Cuts sit in sentence pauses of the word timings. `scripts/storyboard-local.py` converts global cue times to scene-local and prints the scene list. `scripts/set-film.py` writes scenes and voice length to film.json (scenes sum to voice end + ~3 s end card).
4. **Design truth** (`references/frame-design-truth.md`, patched for this film by `scripts/patch-frame.py`): Apple look, Geist type, glass cards, critically damped springs (no `back.out`), one idea per frame, ZOOM and EMPH moments in every scene, a colour code per meaning (brand blue `#0072B2` = Nel and moving work, orange = only overdue invoices), and one recurring "spine" object (the lens with an arrow-right glyph).
5. **Scene workers** build `compositions/<scene>.html` in parallel from `references/scene-worker-brief-16x9.md`, testing only through `test-scene.mjs` until lint has 0 errors (cap 8 iterations). Seams are authored inside the scenes.
6. **Presenter track:** `scripts/set-presenter.py`. A pose change every 2-4 s on a word that earns it (wave on hello, point/present when something is named, thumbs-up on a win). Never a mouthless pose (think, walk) while the voice talks. Sparkle, question and confetti FX on three beats.
7. **SFX:** `scripts/set-cues.py`. Quiet (0.08-0.2), only on causal moments: pop on arrivals, whoosh on push-ins, ping on checks, click on presses.
8. **Render:** `node "$SPATIAL_FILM/scripts/render-final.mjs" nel-intro-1080p60` from the film folder.
9. **Vertical port:** copy the film, set 1080x1920 in `set-film.py`, and brief workers with `references/scene-worker-brief-9x16-port.md`. Keep every copy, beat, cue and colour, and re-author only the layout and camera.

## Lint traps that bit

- A label hidden under an overlay still trips `content_overlap`. Fade the label too.
- Deliberate stacked text needs `data-layout-allow-overlap` on the text element itself.
- A from-only `fromTo` property shows in the harness but is invisible in the render. Run `fromto-scan.py`.
- Parallel workers once overwrote each other's `gen.py` in the shared scratchpad. Keep scratch in `.hyperframes/work/<scene>/`.

## Rules

- On-screen data (invoices INV-1041 to 1045, Client A to E, Sample Co.) is made up. Never invent numbers or relations beyond the storyboard.
- Icons: Solar by 480 Design (CC BY 4.0). Credit them.

## History (paths are on Nel's PC, not needed to run)

Sessions in `D:\Talking Explainer` (working copy of brewed-ops/talking-explainer, MIT). Film: **"Nel - Intro"**.

| Film | Format | Output | How it went |
|---|---|---|---|
| `films/nel-intro` | 1920x1080, 60 fps, exactly 60.0 s | `renders/nel-intro-1080p60.mp4` | Built first: 8 scenes, presenter in the LEFT third, logo top right. |
| `films/nel-intro-9x16` | 1080x1920, 60 fps | `renders/nel-intro-1080x1920p60.mp4` | A **port**, not a rebuild: each shipped 16:9 scene copied and re-laid-out, same copy, cues, colours and seams. Presenter bottom left, logo top centre, clear of the platform UI. |

The custom presenter (glasses, red headset, white tee) lives in `my-presenter/` and `~/.talking-explainer/profile/mascot-talking/`. Two repo fixes were needed: `setup-check.mjs` accepts the current `hyperframes` skill, and `blink-fit.py` gained `--scales`.

## Done when

- [ ] Voice ends by about 57.2 s for a 60.0 s film
- [ ] Every scene lints with 0 errors and its contact sheet reads as the storyboard says
- [ ] The presenter never uses a mouthless pose while talking
- [ ] The final render length matches film.json

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
