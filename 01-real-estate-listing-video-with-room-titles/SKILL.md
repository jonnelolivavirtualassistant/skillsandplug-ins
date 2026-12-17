---
name: real-estate-listing-video-with-room-titles
description: Builds a 30 s real estate listing reel from walkthrough clips of one property: title opener, a lower-third room title on each shot, soft crossfades, a light warm grade, music and an end card, rendered as 16:9 (1920x1080) and a 9:16 vertical cut (1080x1920) from one shot list. Use when asked for a listing video, property tour, house walkthrough with room names, or a horizontal plus vertical real estate cut.
compatibility: Requires Python 3.9+ with Pillow, and ffmpeg/ffprobe on PATH. No network needed.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Real estate listing video with room titles

A calm, informative tour: one clip per room, each labelled, in the order a buyer walks the house.
`scripts/build.py` is the working build (ffmpeg plus Pillow, no editor needed).

## Before you start

**Needs:**
- Python 3.9+ with Pillow (`pip install pillow`)
- ffmpeg and ffprobe on PATH
- A variable font with a weight axis (default `fonts/Geist-SemiBold.ttf`, or set `VE_FONT`)

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The clips (8-12, one property) and the order a buyer walks the house
- Room titles and one real feature per room
- The music track and its license
- Both formats, or only one (default: both)

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Inputs

- 8 to 12 clips of one property (exterior, kitchen, living, dining, stairs, bedroom, outdoor).
  2.5K or 4K sources let the vertical cut crop in without going soft.
- One music track. Note its source and license in the docstring (the sample used Pexels footage and Pixabay music).
- A variable font for titles (the sample used Geist SemiBold).

## Steps

1. **Shot list.** Fill `SHOTS` with `(file, source start, length, title, subtitle, vertical crop centre 0..1)`.
   - Open and close on the exterior.
   - Give each room a short title and a subtitle that names one real feature: "Wet bar / Second island for hosting".
   - Leave title empty (`None`) on breather shots.
2. **Pace.** Each shot is about 3.3 to 3.6 s. Clips play at `SPEED = 1.1` so the walk feels brisk.
   Shots join with 0.35 s crossfades (`XF`). 30 fps.
3. **Grade** (ffmpeg): `eq=contrast=1.07:saturation=1.12:gamma=0.97`, a warm colorbalance (+red, -blue), and a light unsharp.
4. **Type.** The opener title card, a lower third per titled room and an end card are drawn as PNGs with Pillow and overlaid. The amber accent is `(230,159,0)`.
5. **Vertical cut.** `python build.py v` crops each shot around its crop centre. Pick a centre that keeps the room's hero feature in frame.
6. **Render both:**
   ```
   python build.py h
   python build.py v
   ```
   Then check the duration with ffprobe and make a contact sheet (one frame every 1.5 s) to confirm every title is readable and on the right room.

## Rules

- Footage and music must be licensed for this use. Credit them in the delivery notes.
- Never claim stock footage is client work. Label it a sample.
- Titles stay inside the safe area: above 1330 px on vertical, so Instagram UI doesn't cover them.

## Done when

- [ ] Both renders exist and `ffprobe` shows the expected size and ~30 s
- [ ] A contact sheet (one frame every 1.5 s) shows every title readable and on the right room
- [ ] Vertical titles sit above 1330 px
- [ ] Footage and music credits are in the delivery notes

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
