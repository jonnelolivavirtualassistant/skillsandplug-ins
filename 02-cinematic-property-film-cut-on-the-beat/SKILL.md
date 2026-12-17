---
name: cinematic-property-film-cut-on-the-beat
description: Builds a slow, cinematic 16:9 property film (about 50 s) where every cut lands on the music's beat: slightly slowed clips, gentle push-ins, dissolves through the opening aerials, one 3x3 grid transition, a filmic numpy grade with vignette, and a wordmark title and end card. Use when asked for a cinematic property film, luxury home film, slow dreamy house video, or a real estate edit that should feel floating rather than fast.
compatibility: Requires Python 3.9+ with numpy, OpenCV and Pillow, and ffmpeg on PATH.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Cinematic property film, cut on the beat

The calm counterpart to the fast cut (the `fast-cut-real-estate-film-from-log-footage` skill). `scripts/build.py` grades every frame in numpy and pipes it to ffmpeg.

## Before you start

**Needs:**
- Python 3.9+ with numpy, opencv-python and Pillow
- ffmpeg and ffprobe on PATH
- A variable font (set `VE_FONT`, default Geist SemiBold)

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The clips (aerials, rooms, details, pool, closing aerial)
- A slow track with a steady pulse, and its license
- The wordmark text

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Inputs

- Clips of one house: aerials, rooms, details (pendant light, pillows, stair detail), pool, closing aerial.
- A slow track with a steady pulse. The sample used 66 BPM, so `BEAT = 0.9056` s.

## Steps

1. **Find the beat.** Measure the track's BPM (onset autocorrelation, or tap it out), then set `BEAT = 60 / BPM`.
   Every shot length is a whole number of beats.
2. **Shot list.** `SHOTS = (clip, source start, beats on screen, push-in amount)`:
   - Open on sky or dusk with the title, 6 beats.
   - Aerials at 4 beats.
   - Alternate wide rooms (4 beats, push 0.03) with details (2 beats, push 0.02).
   - Close on an aerial for 6 beats with the wordmark.
   - Let the music's build land on the first interior.
3. **Motion.** All clips play at `SPEED = 0.8` for a floating feel. Each shot gets a slow push-in (scale 1 → 1 + push over the shot).
4. **Transitions.**
   - 0.6 s dissolves into the first aerial shots (`DISSOLVE_INTO`).
   - Hard cuts on the beat everywhere else.
   - One feature transition: a 3x3 grid of tiles flips from one shot to the next (`GRID_INTO`), used once, into the pool.
5. **Grade** (numpy):
   - A per-channel curve LUT: red ×1.035, blue ×0.955 plus a small lift, for warm highlights.
   - A soft vignette (down to 0.55 at the corners).
6. **Type.** "daybreak edit" wordmark centred on the opener and end card, Geist SemiBold, wide tracking, fading in.
7. Render, then check duration, loudness and a contact sheet.

## Rules

- Use one transition trick per film. More than that reads as a template.
- Credit footage and music. Label stock work as a sample.

## Done when

- [ ] Every cut lands on a whole beat (check cut times against `BEAT`)
- [ ] Only one feature transition is used
- [ ] Duration, loudness (about -14 LUFS) and a contact sheet are checked

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
