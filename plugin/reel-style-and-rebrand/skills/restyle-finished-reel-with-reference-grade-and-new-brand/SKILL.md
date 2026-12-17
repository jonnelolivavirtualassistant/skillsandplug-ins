---
name: restyle-finished-reel-with-reference-grade-and-new-brand
description: Gives a finished 9:16 reel a reference reel's look plus a new brand: breaks down why the reference works, copies only its grade and camera feel (warm airy grade, soft bloom, slow push-in per shot, fine grain), generates a brand kit (palette, logo mark, lockups, corner bug), recolours the reel's UI boxes to the brand and adds a branded end card. Use when asked to make my video look like this reel, rebrand this video, apply this style and my new logo, or break down a viral reel and copy it.
compatibility: Requires Python 3.9+ with numpy and Pillow, and ffmpeg. Fonts are found automatically or set with BRAND_FONT_BOLD and BRAND_FONT_LIGHT.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Restyle a finished reel with a reference grade and a new brand

Copy a reference reel's feel and put a new brand on a finished video. Delivered in one pass.

For the strategy breakdown, follow the example in `references/reference-reel-breakdown.md`.

## Before you start

**Needs:**
- Python 3.9+ with numpy and Pillow, ffmpeg
- Fonts: found automatically (Segoe UI, Inter or DejaVu), or set `BRAND_FONT_BOLD` / `BRAND_FONT_LIGHT`
- The reference reel (link or file) for the breakdown

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The finished reel and the reference
- Brand name, tagline and CTA
- Whether to add captions (default: no, if the reel already has them)

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## 1. Break down the reference (strategy, not pixels)

Write a table of levers: hook (0-1 s), location as proof, cut every 2-4 s, word captions, floating media cards, gestures, grade, caption depth, hashtags. Then a sampled shot map, a repeatable template, and an **original** script and caption in the same structure. Never reuse their audio, footage or caption text.

## 2. Make the brand kit

`python scripts/make_brand.py <out_dir>` draws a palette (`palette.json`), a mark (planet + orbit ring + satellite), mono mark, light and dark lockups, a corner bug and a brand sheet.

| Token | Hex | Use |
|---|---|---|
| Orbit Amber (primary) | #FF8A3D | planet, end-card tagline, emphasized words |
| Nebula Violet (secondary) | #7C6CF2 | orbit ring, card borders, end-card glow |
| Moon Cream (light) | #F7F2EA | wordmark, regular caption words |
| Deep Space (dark) | #0D1228 | caption boxes, panels, end-card background |

## 3. Restyle

`python scripts/render.py <ffmpeg> <src.mp4> <brand_dir> <out.mp4> [--preview START DUR]`. Always preview a few seconds first.

- **Grade (ffmpeg):** `eq=contrast=0.94:saturation=1.05:gamma=1.04`, warm colorbalance (+red, −blue), curves lifting blacks to 0.04, then a soft bloom: `gblur=sigma=22` screened back at 10%. Light temporal grain `noise=alls=3:allf=t` so the grade doesn't band.
- **Recolour the source's teal UI to Deep Space:** per-pixel teal mask by hue and saturation, weighted blend. Logos (Xero, QuickBooks, Gmail) stay untouched.
- **Gimbal-style push-in:** 100% → 104.5% eased over each shot, resetting at every cut. Cuts come from scene detection (14 found). Anchor slightly above centre so the face stays.
- **Corner bug:** the mark, top right, 104 px at 88% opacity, the whole time.
- **End card (2.2 s):** fade to Deep Space, violet glow, lockup scales 0.92 → 1, "MORE TIME. LESS STRESS." in amber, "Message me to get started" in cream.
- Encode H.264 CRF 17, bt709 tags, AAC 192k, faststart.

## Rules

- The script's per-pixel numpy work is slow on long videos. For speed, move the recolour to an OpenCV LUT or a C loop.
- Segoe UI ships with Windows only. For commercial use elsewhere, swap to an open-licensed font.
- Only real numbers go in captions. The format's credibility depends on it.

## History (paths are on Nel's PC, not needed to run)

Session 2026-12-12. Two outputs in `D:\outbox`:
- `reel-analysis-2026-12-12/reel-breakdown-and-copy.md`: the breakdown of a realtor "Q1 recap" reel, an original script and caption in the same format, and the Orbit Scene brand tokens. Copy in `references/reference-reel-breakdown.md`.
- `orbit-scene-video-2026-12-12/orbit-scene-reel-2026-12-12.mp4`: the portfolio reel (`Video.mp4`, made with the `captioned-talking-head-portfolio-reel-with-motion-graphics` skill) restyled. 1080x1920, 30 fps, 47.5 s source + 2.2 s end card.

**How it went:** delivered in one pass. Word-by-word captions were deliberately **not** added, because the source already had keyword captions and graphics and a second layer would clutter it. The frame-by-frame timing study of the same reel is the `copy-a-reference-reels-editing-style` skill.

## Done when

- [ ] A `--preview` of a few seconds was checked before the full render
- [ ] The source's logos are untouched and only its UI boxes changed colour
- [ ] The end card is readable and the logo is crisp
- [ ] The breakdown's script and caption are original, not copied

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
