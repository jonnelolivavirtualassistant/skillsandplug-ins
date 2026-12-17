---
name: fast-cut-real-estate-film-from-log-footage
description: Turns a raw real estate shoot (Sony S-Log3 clips plus DJI drone, often shared as Google Drive folders) into a 1-minute fast 16:9 film with about 67 shots cut on every beat and half-beat, the music's bass drop on the first hard cut, the shooter's LUT applied, a bright airy grade and an end card. Use when asked for a fast-paced real estate video, a 1 minute house film, to cut it to the music, or when the footage is log and comes with a .cube LUT.
compatibility: Requires Python 3.9+ with Pillow and ffmpeg (with lut3d). Network access to download public Google Drive folders.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Fast-cut real estate film from log footage

The 60-second high-energy cut. `scripts/build.py` is the build (ffmpeg per shot, then a concat, then the music).

## Before you start

**Needs:**
- Python 3.9+ with Pillow
- ffmpeg with the `lut3d` filter
- Network access if the footage is on Google Drive
- Disk space: raw 4K log footage is many GB

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- Where the footage is (folder or public Drive link) and whether it is the client's own
- The song and its license
- The LUT file, if the camera shot log

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## 1. Get the footage

- **Public Google Drive folders.** List the folder with `https://drive.google.com/embeddedfolderview?id=FOLDER#list`
  and parse `flip-entry-title` plus the `file/d/ID` links. Download each file with
  `https://drive.usercontent.google.com/download?id=ID&export=download&confirm=t`.
  - Skip macOS `._*` files.
  - Strip any trailing `_` the download adds to file names.
- Sort into `src/int`, `src/ext`, `src/drone`, `src/song`, `src/lut`.
- Log footage looks flat and grey. Find the shooter's LUT (for example `slog3.cube`) and use it.
  Drone footage is usually already Rec.709: no LUT.

## 2. Fit the beat and the drop

- Detect bass onsets in the song, then fit a constant beat period and the drop time to them.
  The sample got `BEAT = 0.96` s and `DROP = 31.19` s.
  If the fit hits the edge of the search range, widen the range and fit again.
- Start the song at `DROP - INTRO_BEATS * BEAT` so the drop lands exactly on the first cut after a short intro (6 beats).

## 3. Shot list (`SHOTS = (clip, beats)`)

- **Build-up:** drone, then quick exterior beats.
- **Drop:** hard cuts on every beat.
- **Interiors:** a mix of 1-beat and 0.5-beat shots. Walk the house in order and never put two near-identical angles together.
- **Close:** a 2-beat interior hero, a drone pull-back, then a 6-beat drone end card.
- Lengths must sum to the music length. 63 beats is about 60.5 s.
- Speed is 1.0 for interiors (real time) and 0.8 for drone.
- Each clip's in-point comes from a fraction into the clip, so the move is already happening.
- 25 fps for 50p sources.

## 4. Grade

```
lut3d=slog3.cube,
curves=master='0/0 0.06/0.045 0.25/0.24 0.55/0.6 0.85/0.9 1/0.98',
colorbalance=rs=0.02:bs=-0.03:rm=0.03:bm=-0.03:rh=0.01:bh=-0.01,
eq=saturation=1.12:brightness=0.035
```

Interiors get the brightness lift so rooms read light and airy. Drone gets no LUT and no lift.

## 5. Finish and check

- End card: wordmark plus a small "SAMPLE PROPERTY FILM" line over the last drone shot.
- Master at about −13 to −14 LUFS with true peak at or below −1.
- Make a web copy (crf 23, under 30 MB) for phones and web.
- Make a contact sheet and drop weak shots (a cabinet corner, a blank wall).
- Delete the downloaded footage once the user signs off. It is many GB.

## Rules

- Ask whether the footage is the client's own before calling it that. Credit line used: "Original drone and camera footage, not stock."
- Visible business signs or logos need the client's permission before the film goes public.
- Keep camera and LUT details out of public captions unless the user wants them.

## Done when

- [ ] The drop lands on the first hard cut after the intro
- [ ] Shot lengths sum to the music length (63 beats ≈ 60.5 s)
- [ ] Master at -13 to -14 LUFS, true peak ≤ -1 dBTP
- [ ] A web copy under 30 MB exists
- [ ] Weak shots were removed after a contact sheet

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
