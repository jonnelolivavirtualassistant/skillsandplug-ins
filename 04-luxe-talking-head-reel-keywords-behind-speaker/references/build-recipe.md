# Build recipe

Preferred engine: **HyperFrames**. Before writing any HTML, read the `hyperframes` skill
(its contract rules are binding), then `hyperframes/references/types/vertical.md`,
`hyperframes/references/captions.md`, `hyperframes/references/overlays.md` and
`hyperframes/references/format.md` (one sub-composition per shot, register `window.__timelines`).
Use `hyperframes-cli` for the loop, `media-use` for transcription / cutouts / grade / audio, and
check `hyperframes-registry` before hand-building any block.
Fallback: **Remotion** (see the end).

## 1. Project setup

```bash
npx hyperframes init luxe-reel --skip-skills --resolution portrait   # 1080x1920; set data-fps="30" on the root
```

Folder layout inside the project:

```
assets/footage/      raw takes (A) or the single seated take (B)
assets/trims/        per-beat trims (with handles) - what actually gets matted
assets/cutouts/      <shot>.subject.webm + <shot>.plate.webm
assets/proof/        photos, screenshots, logos, map cards
assets/audio/        voice.wav, bed.wav, sfx/
assets/fonts/        @font-face files for any non-bundled font
beats.json           the beat sheet (below)
```

Fonts: Inter, Playfair Display, Montserrat and Poppins are bundled (format.md). Cormorant,
Canela, Helvetica Now or SF Pro need files in `assets/fonts/` plus `@font-face`.

## 2. Voice, transcript, pause cuts

```bash
ffmpeg -i assets/footage/take.mp4 -vn -ac 1 -ar 48000 assets/audio/voice.wav   # matted WebMs are muted - voice lives in its own <audio>
npx hyperframes transcribe assets/audio/voice.wav --model small.en             # always pass --model
```

Format B: remove pauses / retakes with `node <media-use>/scripts/transcript-cut.mjs` (see the
media-use docs for flags) before choosing framings. Fix names and numbers in the transcript by hand.

## 3. Beat sheet

Write `beats.json`:

```json
[
  { "start": 0.10, "end": 2.90, "shot": "porch_walk_01", "framing": "wide",
    "words": [["last",0.10],["year",0.35],["I",0.70],["started",0.85]],
    "keyword": { "text": "LAST YEAR", "family": "sans", "color": "#B79AE8", "connectors": [] },
    "card": null },
  { "start": 2.90, "end": 6.30, "shot": "porch_walk_02", "framing": "wide",
    "words": [["quarterly",2.95],["recap",3.40],["and",4.10],["featured",4.30]],
    "keyword": { "text": "recap", "family": "sans", "color": "#6B4C9A", "connectors": ["quarterly"] },
    "card": { "type": "photo-card", "count": 2, "src": ["proof/press1.jpg","proof/press2.jpg"], "bw": true } }
]
```

Card `type` must be one of the proof-graphics types in style-spec.md (`photo-card`, `fan`,
`collage-2x2`, `map-card`, `notification`, `pill`, `particles`, `accent-bar`).
Rules: one keyword max per beat, one graphic group max per beat, adjacent keywords never share a
color. Show the beat sheet to the user before building edits longer than ~20 beats.

## 4. Trim, then matte (text-behind-subject)

Matting is slow (model download ~168 MB, ~2 fps at 1080p on CPU), so **trim first**: cut each take
to its beat with ~0.5 s handles, and only matte shots that carry a behind-text keyword or card.

```bash
ffmpeg -ss 12.4 -to 16.1 -i assets/footage/porch_walk_01.mp4 -c:v libx264 -crf 14 -an assets/trims/porch_walk_01.mp4
npx hyperframes remove-background assets/trims/porch_walk_01.mp4 \
  -o assets/cutouts/porch_walk_01.subject.webm \
  --background-output assets/cutouts/porch_walk_01.plate.webm \
  --quality best
```

`data-media-start` is now relative to the trimmed file, not the original take.

Layer order per shot (3-layer template, `media-use/audio/references/remove-background.md`):

```html
<div class="shot-cam">                                  <!-- the ONLY thing you scale/move for punch-ins -->
  <video class="clip" src="assets/cutouts/porch_walk_01.plate.webm"
         data-start="0" data-duration="3.7" data-media-start="0.5" data-track-index="0" muted playsinline></video>
  <div class="behind">  <!-- keyword + cards that sit behind the speaker --></div>
  <div class="cutout-wrap" data-layout-allow-occlusion>   <!-- animate this wrapper, never the video -->
    <video class="clip" src="assets/cutouts/porch_walk_01.subject.webm"
           data-start="0" data-duration="3.7" data-media-start="0.5" data-track-index="1" muted playsinline></video>
  </div>
</div>
<div class="captions"><!-- small white words, always above the speaker, outside .shot-cam --></div>
<div class="front-ui"><!-- notification cards / pills that float in front --></div>
```

- Plate and subject share `data-start` and `data-media-start` so they stay frame-locked.
- `check` treats the WebM as opaque and will report `text_occluded` for every keyword behind it;
  `data-layout-allow-occlusion` on the wrapper silences that — then judge coverage from `snapshot`:
  aim for the keyword **30-55 % covered** by head/hair, re-lay it out if it goes over ~65 %
  (captions.md). Heads move, so check across the keyword's whole time window.

## 5. Punch-ins (Format B) and camera moves

Never transform the timed `<video>` elements. Tween `scale` / `x` / `y` on the `.shot-cam`
wrapper with GSAP (motion.md). Captions and front UI live outside it so they don't scale.
Framing presets: wide = scale 1, medium = 1.3, tight = 1.85, with `y` offset so the face sits at
≈ y 620-700.

## 6. Motion presets (GSAP)

```js
// keyword in: soft pop (blur on TEXT is fine; never blur footage with CSS filter)
tl.fromTo(kw, {scale:.85, opacity:0, filter:"blur(8px)"},
              {scale:1, opacity:1, filter:"blur(0px)", duration:.25, ease:"back.out(1.6)"}, t);
// caption word in
tl.fromTo(word, {y:8, opacity:0}, {y:0, opacity:1, duration:.1, ease:"power2.out"}, wordStart);
// card pop in / reverse pop out (5 frames)
tl.fromTo(card, {scale:.6, opacity:0}, {scale:1, opacity:1, duration:.27, ease:"back.out(2)"}, t);
tl.to(card, {scale:.6, opacity:0, duration:.17, ease:"power2.in"}, sentenceEnd - .17);
// format B whip into the insert: fast scale on the camera wrapper + motion blur
tl.to(".shot-cam.out", {scale:1.12, duration:.12, ease:"power2.in"}, cut - .12);
tl.fromTo(".shot-cam.in", {scale:1.12}, {scale:1, duration:.15, ease:"power2.out"}, cut);
// and set data-motion-blur="on" on the root composition (motion.md), or use a registry whip/zoom-blur transition
```

## 7. Countdown prop (Format B)

Use a locked-off shot so the laptop/phone screen corners are fixed, and place a ring-timer
element in that quad with `transform: matrix3d(...)` (inside `.shot-cam` so it follows punch-ins).
It shows 00:30 on the first frame, counts down one per real second, and holds 00:00 to the end.
85 % opacity so the real screen's reflection shows through.

## 8. Grade

Apply the grade with `npx hyperframes media-treatment` (media-use/references/grading.md — pick a
bright, warm, clean treatment), not CSS filters on footage. Target: lifted shadows, soft contrast,
slight warmth, clean whites.

## 9. Audio

Follow `audio-spec.md` (measured from the references). In HyperFrames terms:

- Voice: `<audio id="voice">` from `voice.wav`; `npx hyperframes normalize-audio --lufs=-14 --write`
  (format A) or `--lufs=-12.5` (format B).
- Getting the bed: `npx hyperframes media-use resolve --type bgm --intent "..." --project .` (needs the
  HyperFrames sign-in and the `heygen` CLI — Windows install in production-pipeline.md §0), then
  `scripts/loop-bed.mjs` to extend a 30 s catalog track to the reel length on a bar downbeat.
- Bed: instrumental, wide stereo, ~10-12 dB under the voice. **Do not duck it under speech** (the
  references don't); write a `volume` automation lane per section instead — A: bass-less intro, full
  bed from the first location cut (~6 s); B: swell under the headline, near-mute under the macro
  insert, lift on the tight-shot punch-in and the "turn" line. Fade out over the last 0.4-0.6 s.
  A light `carve.mjs` pass (media-use/references/mixing.md) is fine for clarity.
- SFX: A — sub-boom/impact starting ~2 frames before each of the 3 major location cuts, plus a
  riser/swish into the bass entrance; B — one 808/sub boom (1.5 s tail) on the key point. Both — tiny
  pops/ticks on card/pill entrances and soft swishes on keyword type, 12-20 dB under the voice.

## 10. QA loop, then render

Follow the hyperframes-cli loop:

```bash
npx hyperframes lint
npx hyperframes check --json
npx hyperframes snapshot          # look at keyword coverage + safe area on the frames
npx hyperframes preview
npx hyperframes render --quality delivery -o out/reel.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 out/reel.mp4   # must match root data-duration
ffmpeg -i out/reel.mp4 -vf "fps=2,scale=180:-1,tile=8x5" -frames:v 1 out/contact.png
```

Open `out/contact.png` and run the self-check list in SKILL.md before handing the video over.

## Remotion fallback (short)

Use `<Video>` from `@remotion/media` (remotion-markup). For text-behind-subject use
`@remotion/video-matting` `separateVideoLayers()` (remotion-markup/video-matting.md): its base layer
still contains the subject, so stack **base video → keyword/cards → foreground (subject) video**
with identical size/position/timing props. Captions: build from word timestamps with the
`@remotion/captions` approach in `remotion-captions/display-captions.md`, paging 1-3 words
(e.g. `createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: 400})`).
ProRes 4444 is for handing to editors only; use WebM with alpha inside compositions.
