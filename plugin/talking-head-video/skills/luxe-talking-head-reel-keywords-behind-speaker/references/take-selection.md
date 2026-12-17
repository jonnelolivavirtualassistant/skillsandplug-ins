# Take selection: from a folder of raw clips to an approved select list

Use this whenever the input is **more than one raw clip** (multiple takes, multiple locations,
false starts, phone dumps). It runs before any cutting in HyperFrames. Output: an approved
`selects.json` that the build reads instead of the raw folder.

## 0. Intake

1. List the folder (`footage/` by default; proof images in `footage/proof/`). Ignore non-video files.
2. If the user has a script, save it as `footage/script.txt`, **one sentence per line**, in reel order.
   No script? Skip it: the scorer then ranks whole clips, and you build the line order from the best
   transcripts (step 4).
3. Note the format (A walk-and-talk / B seated). Ask if unclear.

## 1. Transcribe every clip (word level)

```bash
mkdir -p footage/transcripts
# per clip; always pass --model (see media-use transcribe.md)
npx hyperframes transcribe footage/<clip>.mp4 --model small.en
# save/rename the resulting word JSON to footage/transcripts/<clip-basename>.json
```

Use `medium.en` if there is wind/traffic or music on set. Fix names and numbers in the JSON by hand
before scoring — matching depends on the words.

## 2. Score

```bash
node <this-skill>/scripts/score-takes.mjs \
  --clips footage --script footage/script.txt --transcripts footage/transcripts \
  --out footage/selects --format A --thumbs
```

What it measures per clip (ffmpeg/ffprobe only, no network):

| Area | Metric | Flags when |
|---|---|---|
| Source | resolution, fps, orientation (rotation-aware) | landscape (will crop), < 1080p, B not 4K |
| Focus | `blurdetect` mean / p90 (lower = sharper) | > 5.5 slightly soft, > 8 soft |
| Exposure | `signalstats` luma mean, p90 highs | mean < 60 under, > 190 over, highs ≥ 250 clipped |
| Stability | `scdet` score p90 | A > 12 shaky walk, B > 6 camera moved |
| Audio | EBU R128 LUFS, true peak, silences | no audio, peak > -0.3 dBFS clipping, < -35 LUFS too quiet |
| Delivery | fillers, word repeats/restarts, longest gap, wpm | per clip |

Per script line, every clip's transcript is searched for the best-matching window (token LCS,
F-score). Line score = 45 × recall + 15 × match − 12 × restarts − 6 × fillers inside the line
− 10 if the last word runs into the next + 0.4 × technical score. Lines with no take ≥ 50 % recall
are **MISSING – reshoot**; best take under 85 % recall or score 60 is **WEAK – review**.
Trim points get handles: 0.15 s before the first word, 0.20 s after the last.

Outputs in `footage/selects/`: `takes.json` (all metrics), `selects.json` (pick + 2 alternates per
line with trimIn/trimOut), `selects.md` (approval table), `thumbs/` (start/middle/end frame per clip).

## 3. Visual check (things the numbers can't see)

Open the thumbnails for the **pick and alternates** of each line and check:
- eyes to lens (not reading off-camera), natural expression, no blink on the middle frame;
- whole head + hands in frame, enough headroom for behind-the-head keyword type (≥ 12 % of frame above the head);
- Format A: walking toward camera, location different from the neighbouring lines;
- Format B: same framing/wardrobe/lighting across takes (they will be intercut).

Swap the pick for an alternate when it fails, and note why. Duplicate locations back-to-back in
format A: swap to an alternate from another location, or reorder lines if the script allows.

## 4. Approval gate (always)

Show the user the `selects.md` table (line, chosen clip, in–out, score, flags, alternates) plus
any MISSING/WEAK lines and visual swaps. **Do not cut until they approve or edit it.** Accept edits
like "line 4 use take 2", "drop line 7", "move line 3 after 5" and update `selects.json`.

No script: present the clips ranked by score with their transcripts, propose a line order
(hook → proof → big number → warm close, see style-spec.md), and get approval the same way.

## 5. Hand-off to the build

- Several clips, one speaker (each line once): write `edit.json` and run `scripts/assemble-edit.mjs` to get one
  edit + `edl.json`, then re-transcribe the joined voice before any caption work (production-pipeline.md §1).

- Trim each approved pick with its handles into `assets/trims/` (build-recipe.md §4), named
  `L<line>_<clip>.mp4`, so line order is the file order.
- Concatenate the per-line word timings (shifted to the timeline) into the reel transcript used for
  captions and keywords — no second transcription needed.
- Format B single long take: you can still run the scorer on it (one clip, script lines) to find each
  line's cleanest occurrence when you repeated lines; then use `transcript-cut.mjs` for the remaining
  pause removal.
- Keep `selects.json` in the project: changing a pick later = re-trim that one line and re-render.
