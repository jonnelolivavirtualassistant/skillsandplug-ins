---
name: luxe-talking-head-reel-keywords-behind-speaker
description: Edits raw talking-head clips into 9:16 Reels, Shorts or TikToks in a polished "luxury agent" style: best takes picked and trimmed, one or two caption words at a time, big coloured keywords placed behind the speaker, floating photo and UI cards, glowing pills, an optional 3D card ring and background blur, as a walk-and-talk montage or a seated punch-in explainer. Use when asked to edit footage in this style, put text behind the person, keyword behind me, word-by-word captions for a Reel, a quarterly recap reel, or an explain-X-in-30-seconds reel. Builds in HyperFrames, Remotion, or the bundled Python pipeline.
compatibility: Requires Node 22+, ffmpeg, Chrome, and HyperFrames (npx hyperframes) or Python 3.10+ with faster-whisper, OpenCV and Pillow. Matting downloads a 168 MB model on first run.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Luxe Talking-Head Reels

A house style reverse-engineered from two reference reels (a 37 s walk-and-talk "quarterly recap"
and a 35 s seated "everything you need to know in under 30 seconds" explainer). Same creator,
same visual language. This skill copies the **editing grammar** — never the original creator's
footage, music, logos or wording.

Read `references/style-spec.md` for exact measurements (timing, type, color, layout) and
`references/build-recipe.md` for the HyperFrames/Remotion implementation before building.
For several phone clips of one speaker, follow `references/production-pipeline.md` end to end — the proven
path (assemble → re-transcribe → one matte → camera states → keywords placed from the matte → music loop),
with its scripts `scripts/assemble-edit.mjs`, `env.mjs`, `measure-heads.mjs`, `loop-bed.mjs` and the
generator template `templates/build-reel.mjs`.

## Before you start

**Needs:**
- Node 22+ and `npx hyperframes` (preferred engine), or Python 3.10+ for `python-pipeline/`
- ffmpeg and ffprobe on PATH, and Chrome
- Transcription: `npx hyperframes transcribe` or faster-whisper
- Fonts in `fonts/` (Playfair, Inter) or set `VE_FONT`

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The clips, and a script if there is one (`footage/script.txt`)
- Format A (walk-and-talk, many locations) or B (seated explainer); default: pick by footage
- Brand colours and any logos or proof images
- Whether matting (slow, model download) is OK

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Python pipeline (two-camera interview)

For a seated two-camera interview, or when HyperFrames isn't installed, follow
`references/python-pipeline.md` with the scripts in `python-pipeline/`. That file also records the
reference timings measured frame by frame: caption build-up, the keyword settle and double blink, card flash-in
and wash-out exits, and the 3D card ring that orbits the speaker. It also covers the matte-colour and glow rule
and the masked background blur. Those notes override older numbers in `style-spec.md` where they differ.

## Pick the format

| Format | Use when | Source footage | Length |
|---|---|---|---|
| **A. Walk-and-talk montage** | recaps, wins, milestones, "my year/quarter", stories | many short takes of the speaker walking toward camera in 5-9 locations | 30-40 s |
| **B. Seated explainer** | tips, how-to, "X things you need to know", FAQs | one long seated take, 4K so it can be punched in | 30-36 s |

If the user doesn't say, ask which one, or pick by footage: many locations → A, one sitting take → B.

## The non-negotiables (both formats)

1. **9:16, 1080x1920, 30 fps.** Bright, warm, clean grade (lifted shadows, soft contrast, slight warm skin).
   Punch-ins ≤ 1.3x on 1080p sources (1.85x needs 4K).
2. **Captions = 1-3 words per beat**, word-timed to the voice, centered on the chest/neck just under the
   chin (≈ 40-48 % from the top, or under the measured chin when the face sits lower). Small white bold sans.
   On bright/white shirts and walls use white text on a dark rounded box (production-pipeline.md §6) — never
   charcoal or plain white there; readability beats the reference look. No karaoke color.
3. **Keyword moments every 2-4 s.** One word per sentence (the emotional or numeric word) becomes
   big display type sitting **behind the speaker's head/hair** (person cutout on top), above or
   behind the head, with the small connector words stacked around it at caption size.
   Each keyword gets its own deep, saturated color. It must stay **readable**: hair covers at most the lowest
   strip; when a tight shot leaves no room behind the head, the word moves in front (production-pipeline.md §5).
4. **Proof graphics pop in beside the speaker** at hand/shoulder height while they're named:
   photo cards, phone screenshots, map cards, notification/DM cards, glowing pills.
   They scale-pop in (≈ 8 frames, slight overshoot) and pop out in reverse (5 frames) when the
   sentence ends. One graphic group at a time (a group = one card pair, one fan, one 2x2 collage,
   or up to 4 pills).
5. **No transitions between talking shots** — straight cuts on the sentence boundary. The only
   transition style is a fast **blur/zoom whip** into an insert (format B).
6. **Hook**: Format A shows big keyword type by frame 3 ("LAST YEAR"); Format B has the headline
   phrase up by 1.5 s ("here's some things you need to know").
7. **End on a calm medium shot** with a one-line thank-you / CTA in captions only.

## Workflow

0. **Read first**: the `hyperframes` skill if your agent has it installed (its contract rules are binding); if not, run `npx hyperframes --help` and read the HyperFrames docs. Then its
   types/vertical.md, captions.md, overlays.md and format.md references, then
   `references/build-recipe.md` here. Init with `--resolution portrait`.
1. **Gather**: footage folder (default `footage/`, proof images in `footage/proof/`), the script
   (optional, `footage/script.txt`, one sentence per line), brand colors (optional), fonts if non-bundled.
2. **Select takes (multiple raw clips)**: follow `references/take-selection.md` — transcribe every
   clip, run `scripts/score-takes.mjs` (matches clips to script lines; scores fluency, focus, exposure,
   stability, audio; proposes the best take + alternates with trim points), check the thumbnails for eye
   contact/framing, and **get the user's approval of `selects.md` before cutting**. Flag MISSING lines
   for reshoot.
   After approval: `scripts/assemble-edit.mjs` joins the picks into one edit with pauses tightened (stumble
   cuts placed with `scripts/env.mjs`), then **re-transcribe the joined voice** and fix until it reads clean —
   captions use that transcript, not the script (production-pipeline.md §1).
   Single take only: extract `voice.wav` (cutout WebMs are muted) and
   `npx hyperframes transcribe voice.wav --model small.en`; Format B: remove pauses/retakes with
   media-use's `transcript-cut.mjs`. Fix names/numbers by hand either way.
3. **Mark beats**: for every sentence choose (a) the keyword, (b) an optional proof graphic,
   (c) which take/shot it lives on. Write this as a beat sheet table first and show it to the user
   before building if the edit is longer than ~20 beats.
4. **Cut**:
   - Format A: one sentence ≈ one location take, 2.5-5 s each; drop the first/last 6 frames of every
     take so the walk is already in motion; keep the speaker walking toward camera. One standing/seated
     "heart" beat of up to ~10 s is allowed mid-reel (the gratitude moment), with a punch-in.
   - Format B: cut out pauses/retakes, then alternate framing every 1.5-4 s:
     wide (full body) → medium (knees up, 1.25-1.4x) → tight (waist up, 1.7-2x) — never two of the same in a row.
     One macro insert of the prop (e.g. laptop timer) at ≈ 4 s, entered with a blur whip.
5. **Cutout**: with an assembled edit, matte the whole edit once (one plate + one subject, frame-locked)
   and treat shots as camera states; otherwise trim each take first and matte only keyword/card shots
   (`npx hyperframes remove-background ... --background-output ... --quality best`). Matting is slow
   (~2.5 fps on CPU) and its first run downloads a 168 MB model: ask before it. Then run
   `scripts/measure-heads.mjs` so keywords are placed from the real hairline (word bottom ≈ hair top + 40 px, shot-aware 10th-percentile head, front fallback).
6. **Build** one sub-composition per shot (format.md), layers per build-recipe §4; punch-ins only by
   tweening the `.shot-cam` wrapper. **Grade** with `npx hyperframes media-treatment`.
7. **Typography pass** following the spec, then **graphics pass**, then **audio** exactly as
   measured in `references/audio-spec.md`: master to -14 LUFS (A) / -12.5 LUFS (B); instrumental bed
   ~10-12 dB under the voice with **no side-chain ducking** but a hand-ridden volume lane per section
   (A: no bass until the first location cut ≈ 6 s; B: ~88 BPM bass-forward, swell under the headline,
   near-mute under the macro insert). Music: HyperFrames sign-in + `heygen` CLI (Windows install in
   production-pipeline.md §0), `media-use resolve --type bgm`, then `scripts/loop-bed.mjs` to stretch a 30 s
   catalog track on a bar line. Sub-boom impacts on the 3 major location cuts (A) or one 808 hit on
   the key point (B); small pops/ticks on card and pill entrances; gaps cut to ≤ 0.4 s (A) / ≤ 0.7 s (B).
8. **QA loop**: `lint` → `check --json` → `snapshot` → `preview` → `render --quality delivery -o out/reel.mp4`,
   then a contact sheet, then the self-check below.

## Self-check before delivering

- [ ] Every frame has either a caption or a keyword (no dead text gaps > 0.6 s while talking).
- [ ] Keywords are actually behind hair/head (cutout aligned, no halo, no doubled edges).
- [ ] Every keyword is readable at a glance in `snapshot` (hair covers ≤ ~25 %; front fallback on tight shots).
- [ ] Captions readable on the actual wardrobe/wall (dark box on bright scenes), off the chin and beard.
- [ ] Named brands use their real logos and colours (`media-use resolve --type logo --entity`).
- [ ] No more than one keyword + one graphic group on screen at a time.
- [ ] All words sit inside y 220-1330 and x ≤ 940 (IG UI); below 1330 only decoration.
- [ ] Format B: framing never repeats twice in a row; Format A: location changes every sentence (except the one heart beat).
- [ ] No tight punch-in while a pill/card group is beside the face; cards never touch the face or the caption.
- [ ] Captions were checked against a fresh transcript of the final cut voice (no leftover false starts, real wording).
- [ ] Closing line/card held ≥ 2 s; no Instagram safe-area warnings in `check`.
- [ ] Rendered duration (ffprobe) matches the root `data-duration`.
- [ ] Integrated loudness -14 LUFS (A) / -12.5 LUFS (B), peaks ≤ -1 dBTP; bed 10-12 dB under voice; longest speech gap ≤ 0.4 s (A) / 0.7 s (B).

## Source of the numbers

Visual numbers come from frame scans of the two reference reels; audio numbers come from decoding
their original soundtracks and measuring them (`references/audio-spec.md`) — loudness, bed level,
ducking, tempo and SFX timings are measured, not assumed. The exact music tracks are not identified
(both reels use original audio), so pick a bed that matches the measured character.

## Done when

- [ ] Every item in the self-check above is ticked
- [ ] Captions match a fresh transcript of the final voice

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
