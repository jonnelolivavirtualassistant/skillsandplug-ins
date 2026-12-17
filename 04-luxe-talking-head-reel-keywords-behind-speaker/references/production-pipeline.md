# Production pipeline (proven on a real 6-clip, 51 s format-B reel)

The end-to-end path that worked, with every fix found along the way. Use it whenever the input is
several phone clips of one speaker. Scripts live in `../scripts`, the generator template in `../templates`.

## 0. One-time setup (Windows notes included)

| Need | Command / fact |
|---|---|
| HyperFrames CLI | `node <SKILLS>/hyperframes/scripts/plugin-cli.mjs <cmd>` (= `npx hyperframes <cmd>`) |
| Transcription | `npx hyperframes models install parakeet` (ask first); then `transcribe <file> --engine parakeet --json`. Whisper may report `whisper_unavailable` on Windows |
| Cut-out model | first `remove-background` downloads `u2net_human_seg.onnx` (~168 MB) + onnxruntime-node — **ask before the first run**. CPU speed ≈ 2.5 fps at 1080x1920 (51 s took ~10 min) |
| Music (free) | HyperFrames sign-in **and** the `heygen` CLI. `npx hyperframes auth login` opens a browser OAuth (run it in a terminal tab the person can see). Then the CLI: `curl -fsSL https://static.heygen.ai/cli/install.sh \| bash` works on macOS/Linux only — on Windows download `https://static.heygen.ai/cli/releases/<tag>/heygen_<tag>_windows_amd64.zip` (tag from `https://static.heygen.ai/cli/stable`), verify its sha256 against `checksums.txt` in the same folder, put `heygen.exe` in `%USERPROFILE%\.local\bin` (on PATH), check `heygen --version`. `heygen auth login` is **not** needed for HyperFrames music (it bills the HyperFrames sign-in) |
| ffmpeg ≥ 7 | `-filter_complex_script` is gone: use `-/filter_complex <file>` |

## 1. Selects → one assembled edit

1. Transcribe every clip (Parakeet), run `score-takes.mjs`, get the approval of `selects.md` (take-selection.md).
2. Write `edit.json` (`../templates/edit.example.json`): per clip `in`/`out` (speech ± handles) and hand `cut`s.
3. Place stumble cuts on the **energy envelope**, not on word timestamps:
   `node ../scripts/env.mjs "<clip>.mp4" <from> <to>` prints 20 ms dB values; cut in a dip (≤ -35 dB if possible).
   A repeated word often hides a half word ("simple work— … workflows"): cut from the end of the word before.
4. `node ../scripts/assemble-edit.mjs --config edit.json --out work/edit` → `edit.mov` (1080x1920, CFR 30, GOP 30,
   PCM) + `edl.json`. It autorotates phone files, forces CFR (phone files are VFR), shrinks every pause > 0.45 s to
   0.32 s and puts 12 ms audio fades on every edit.
5. **Re-transcribe the assembled voice** (`ffmpeg -i edit.mov -vn -ac 1 -ar 48000 voice_raw.wav`, then Parakeet).
   This is the check that catches what the per-clip transcripts missed: leftover false starts, and words the
   first pass misheard. On the reference job it showed "So the man, the behind the scenes" was really
   "So let me handle the behind the scenes … while you focus" — a "stumble" cut would have removed real speech.
   Fix, re-assemble, re-transcribe until clean. Captions come from this final transcript, never from the script.

## 2. Voice

```bash
CH="highpass=f=80,afftdn=nf=-30:nr=8,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=2"
# two-pass loudnorm to -13.5 / TP -1.5 (linear), then +1.8 dB into alimiter=limit=0.82 → about -14 LUFS, peak -1.1
```
Phone audio arrives at -24…-29 LUFS. Master target stays -12.5 LUFS (B) once bed + SFX are in.

**Mono voice reads +3 dB louder in the stereo render.** A mono `voice.wav` measured at -14 LUFS plays on both
channels of the render and measures about -11 LUFS there. Measured on the reference job: first render
-11.1 LUFS with voice `data-volume="1"` and bed lane base 0.24. Fix that landed it: voice `data-volume="0.81"`
(-1.8 dB) and bed lane ×1.125 (base 0.27). To check the balance in a render, split it:
mid `pan=mono|c0=0.5*c0+0.5*c1` ≈ voice, side `pan=mono|c0=0.5*c0-0.5*c1` = bed only (compare with the
bed file's own side level to get the bed's real gain).

## 3. One matte for the whole edit

Matte `edit.mp4` once (`remove-background … -o subject.webm --background-output plate.webm --quality best`)
instead of per-shot trims: one plate, one subject, frame-locked from t = 0 (`data-media-start="0"` on both).
Shots then become **camera states**, not separate videos.

Layer stack (root, by z-index):
1. `#cam-fill` → `edit.mp4` (fills the plate's subject hole so a matte gap never shows the page colour)
2. `#cam-plate` → `plate.webm`
3. keywords sub-composition (between the layers, **not** inside a camera wrapper, so type never scales)
4. `#cam-subj[data-layout-allow-occlusion]` → `subject.webm`
5. cards, then captions

Punch-ins: `tl.set(["#cam-plate","#cam-subj","#cam-fill"], {scale, transformOrigin:"<faceX>px <chinY>px"}, cutTime)`.
Pivot on the **chin** so the caption band under the chin never moves; the head grows upward into the keyword.

## 4. Framing rules learned

- 1080p source: wide 1.0 / medium 1.15 / tight 1.3 max (4K allows the spec's 1.85).
- Change framing on every cut (intra-clip jump cuts read as deliberate punch-ins). Shots > 3.4 s get one
  extra reframe on the word nearest the middle.
- **No tight framing while a pill/card group is up** — at 1.3x the face widens into the card column. Re-assign
  framings greedily so no two neighbours repeat and busy windows only get wide/medium. End on medium.

## 5. Keyword placement from the matte (readability first)

`node ../scripts/measure-heads.mjs` (in the project) reads the subject alpha at 10 fps and writes
`assets/cutouts/heads.json` (hair-top y and head-centre x per 0.1 s).

**Sample the head shot-aware.** For every 0.1 s inside the keyword window take the hair top under the framing
that is live at that moment (`chin - (chin - hairTop) * scale`, scale around the chin pivot), then use the
**10th percentile** (the highest the head gets), not the median: a punch-in in the middle of a keyword
otherwise lets the head swallow the word. Head x = median, clamped to 440–560.

Rules that passed review on the reference job (the first pass at +75/+150 px was "barely readable"):
- `word bottom = hair top + 40 px`: the hair covers only the lowest strip of the letters.
- Floor (big-word top): **336 px with a connector line** (connector 64 px above → 272), **252 px without**.
  Lower floors (294/230) trip the Instagram top-edge warning in `check`.
- Too little room → shrink: if `bottom - size*0.82 < floor`, size = `max(130, (bottom-floor)/0.82)`.
- **Still no room (tight shot, hair near the top line) → put the keyword IN FRONT of the speaker**: render it
  in the cards layer (above the subject) at ≤ 170 px, top = floor. On the reference job: NEL, time, stress,
  DETAILS, matters, workload. Never leave a word mostly hidden behind the head.
- Deep, saturated colours on bright walls (no pastels): e.g. #7B4FD6, #B07A1E, #2F6FA3, #1E7FD8, #E03C3C,
  #E0761A, #8E2A3A, #1F6E9E, #9A6326, #5B3A92. Big word shadow
  `0 3px 0 rgba(0,0,0,.10), 0 10px 28px rgba(0,0,0,.28)`; connector Inter 800 52 px #111 with a white halo.
- Hold each keyword ≥ 1.0 s when the next one allows it.
- Keyword block x 110–890 (`left: cx-390; width: 780`). Font size: sans caps `760/(chars·0.68)` capped 240;
  serif italic `760/(chars·0.55)` capped 260.
- Drop caption words already shown in the keyword stack (window: keyword start − 1.0 s … end).

## 6. Captions: dark box, under the face

Plain white or charcoal text failed on a white shirt + white wall + beard ("can't read most of the subtitle").
What fixed it:
- Inter 800 60 px **white** on a box `rgba(12,12,14,.82)`, radius 22 px, padding `8px 26px 12px`.
- Band at **top 1176 px** (chin ≈ 1040): on the chest, never on chin/beard/collar.
- Reveal the **whole group** at its start (`{y:6,opacity:0}→{y:0,opacity:1,duration:.08}`) instead of word
  by word, so no half-faded words.
- `check` puts its Instagram bottom line near y 1190 (stricter than the real IG UI, ~1440). Mark the
  captions host `data-layout-allow-safe-zone` instead of pushing captions back onto the face.

## 7. Proof graphics and brand logos

- **Use the real logos in brand colours** for named tools. `npx hyperframes media-use resolve --type logo
  --entity "<Brand>" --project .` (without `--entity` it fails). If it only finds a low-res favicon, take
  the official SVG from the brand's own site and ingest it with `--from <url>`. Reference job: QuickBooks
  #2CA01C, Xero #13B5EA, HighLevel white wordmark.
- Brand pill: `display:flex; gap:16px; padding:12px 30px 12px 16px`, 52 px logo mark + label (or a 46 px
  tall wordmark alone), border and glow in the brand colour. Left column x 84, top 820, 36 px Inter 700.
- A designed video/app card for "edit videos", a glass DM card for the CTA. Hold the closing card ≥ 2 s to
  the end (`check` flags shorter).
- No laptop/prop in the footage → skip the countdown prop and the blur-whip insert (say so in the hand-off).

## 8. Music bed

1. `npx hyperframes media-use resolve --type bgm --intent "smooth confident lofi hip hop instrumental, ~88 bpm, warm deep bass and soft kick, modern luxury, no vocals" --project .`
   Catalog tracks are often 30 s.
2. `node ../scripts/loop-bed.mjs --in .media/audio/bgm/bgm_001.wav --dur <reel s> --out assets/audio/bed.wav`
   (tempo + strongest bar downbeat between 55–85 % of the track, jump back to the first downbeat, 80 ms crossfade).
3. Level: bed integrated LUFS − 12.5 dB ≈ voice − 10…12 dB → for a -11.5 LUFS track a lane base of **0.24**.
   Lane (no ducking, ridden by section): hook swell 0.48 at 1.6–2.6 s, lifts 0.31–0.34 on the turn lines and
   under the 808 hit, back to 0.24, `data-fade-out="0.45"`. Write the lane to `assets/audio/bed-lane.json`.

## 9. Generator, check, render

`../templates/build-reel.mjs` regenerates `index.html` + `compositions/{keywords,cards,captions}.html` from
`edl.json`, `words.json`, `heads.json` and the beat tables at its top (KW, PILLS, VIDEO_CARD, DM, BOOM). Copy
it into the project, edit the beat tables and word fixes, `node build.mjs`, then:
`check --json` (fix errors; Instagram safe-area warnings matter, Shorts-only ones are optional;
`timeline_track_too_dense` and `text_over_face` are expected here) → `snapshot --at …` → look →
`render --quality delivery -o out/reel.mp4` → ffprobe duration, ebur128 loudness, contact sheet.
