# Python pipeline: two-camera seated interview → luxe reel

This path builds the reel with numpy, OpenCV and Pillow, with ffmpeg doing decode and encode. Use it when HyperFrames isn't available, or the source is a two-camera interview.
Scripts live in `python-pipeline/`. Run them in this order, from one working folder:

| Step | Script | What it does |
|---|---|---|
| 1 | `transcribe.py` | faster-whisper `small.en`, word timestamps, int8 on CPU, audio decoded with the ffmpeg CLI |
| 2 | `th_pieces.py` | cuts each shot from either camera, crops and grades it to 1080x1920 at 30 fps, writes `meta.json` |
| 3 | `th_matte.py` | rembg `u2net_human_seg` matte per piece at 540x960 with EMA smoothing (0.6/0.4), about 3 fps on CPU |
| 4 | `th_compose.py` | every frame: grade, background blur, keywords behind, cutout, carousel, pills, captions, end card, then the audio mix |
| - | `th_props.py` | the phone-screen cards and the 3D spin helper |

Snapshot mode, for quick checks of single frames:

```
python -I th_compose.py --snap 1.4,6.6,22.6
```

It writes `th/snap.jpg`. Always check snapshots before a full render. A full render is about 10 minutes.

## Two cameras

- Sync the cameras by cross-correlating their audio. The sample offset was: wide time = close time − 36.2514 s.
- Use the cleaner camera's audio as the voice for the whole reel (close cam: −14 LUFS vs −20).
- A phone or side camera shot sideways needs `transpose=2`.
- Log footage needs its LUT.
- Camera states for a seated explainer:
  - W1 = wide crop
  - W2 = tight crop of wide
  - C = close camera
  - C2 = punch-in on close
  - Never use the same state twice in a row.
- Cut out false starts ("should you choose which is ..."). Find the gap with the audio envelope, move the cut there, then re-transcribe to confirm.

## Look (what the client asked for and approved)

1. **Speaker blends into the room: one grade for every pixel.**
   - Never grade the plate and the cutout separately. That leaves a visible seam.
   - Key the wall by colour over the whole frame, using HSV saturation and value. Skin never gets as saturated as an orange wall.
   - Guard only the inside of the body with a heavily eroded matte.
   - Orange wall → deep cognac: H 12, S → .2s + .8·160, V → .25v + .75·122.
2. **Level the grade across shots.**
   - Measure the speaker's Lab mean and std (matte > 0.92, a few frames per piece).
   - Match every piece to the average of the close-camera pieces: shift L, a and b, and scale L contrast within 0.88 to 1.12.
3. **Background blur, as in the reference.**
   - Use a masked (normalised) blur: `blur(img·(1−a)) / blur(1−a)`. The speaker's colour never bleeds into the background, so there's no halo.
   - The speaker comes from the sharp frame over the blurred plate.
   - Sigma about 7 for a soft look. Use **30** (at 1080 wide) when a sign or logo must become unreadable. That was "just enough" for a wall sign, and it's the approved setting.
4. Gentle push-in of 1.035 over each shot. Light grain and vignette.

## Pop-up words (timings measured frame by frame from the reference at 30 fps)

- **Captions.** Bare white bold sans with a soft dark shadow, no box.
  - Words cut on hard as they are spoken and build the phrase ("cannot" → "cannot express"). The layout is fixed to the full phrase, so earlier words don't move.
  - Exit after the last phrase of a shot: 4 frames of blur, fade and an 12 px drift down.
  - 1 to 3 words, at most 13 characters per group.
  - A word belongs to the shot holding its midpoint. That prevents duplicate words at cuts.
- **Keyword stack** (lead word, KEYWORD, tail word):
  - The lead word (small, white) fades in over 3 frames, **3 frames before** the keyword. It overlaps the keyword's top left.
  - The keyword enters pale, blurred (10 px), 12% oversized and 28 px high, then settles over **6 frames**.
  - It then **blinks off for one frame twice** (frames 7 and 9).
  - The tail word (small, white) hard-cuts on at that moment, tucked into the keyword's lower right.
  - The keyword holds about 1 to 1.5 s, while it's being said.
  - Exit is **4 frames**: blur 8, fade, drift down 12 px.
  - The keyword sits **behind** the speaker's head. On tight shots (W2, C2) it moves in front.
  - Small words always go in front.
- **Colours: readable for low-vision viewers, easy on the eyes** (the final, approved rule).
  - Light **matte** tints, never metallic or glossy. **No two keywords share a colour.**
    Palette: cream, light orchid, butter yellow, soft orange, light teal, sky blue, periwinkle, peach, light grey.
  - Colour-blind safe: never rely on red against green. Use blue, orange, yellow and teal families.
  - Each word sits on a **soft dark halo** (blur 20 + 5, max alpha 0.62) with a faint glow of its own colour on top (blur 10, alpha 0.3).
    It reads on bright signs and dark walls alike. Small white words get the same halo.
  - **Bold sans for every keyword** (Inter 800, tracking −2). No thin or italic serifs.
  - Captions and small words at 68 px, weight 700.
  - **Small words never overlap the keyword** (this overrides the reference overlap, for legibility).
    The lead word sits 10 px above the keyword's solid text, left-aligned. The tail word sits to its right on the baseline, or under its right end if there's no room.
- **Proof pills and cards.**
  - Enter by flashing white for 1 frame, then fading from white to the image over 3 frames. Stagger them 4 frames apart.
  - Exit over 7 frames: blur, wash to white, fade, slide toward the centre.

## Never cover the face (hard rule)

- Measure a face box for every shot from the matte across the **full frame width**:
  - crown = top of the topmost blob
  - head width = the blob's width about 90 px below the crown
  - face height ≈ 1.45 × head width, plus margins
- Keywords are always **behind** the speaker. Their bottom may reach at most 25 px into the hair, never the face.
  - Shrink a keyword (to 0.7× at most) to fit above the head.
  - If there's still no room, move it into the open space **beside** the head and scale it to that column.
- Pills and cards go on the side away from the face, at one shared size. Fit them by the pill's **visible** width (alpha > 0.5), not its glow canvas, or they shrink to unreadable.
- The 3D ring stays at hand height. While it's up, captions move below it (y 1320).

## Spinning cards around the speaker (the reference's ring)

- A cylinder of 8 cards facing outward, centred on the speaker's torso (matte column centroid, rows 900 to 1150) at hand height.
  - R about 340, focal 1500, card height about 330.
  - Project the corners with perspective and warp with `cv2.warpPerspective`.
- Back-facing cards show the card back and are shaded darker (0.5 to 1.0 by angle).
- **Cards with z < 0 are drawn before the speaker cutout. Cards with z ≥ 0 go after it**, so they pass behind and in front of him.
- **Enter:** fly in from the sides over 12 frames, radius 1.8R → R, scale 0.45 → 1, with a spin-up.
  **Orbit:** about 1.35 rad/s.
  **Exit:** fly out over 15 frames, radius growing to 2.4R and scale shrinking.
- While the ring is up, captions move up to the chest (y 800) so nothing overlaps.
- Card content should match the topic. For lending: phone screens showing loan products (Conventional 3%, FHA 3.5%, USDA 0%, VA 0%) with real listing photos. Draw them in code: no stock art.

## Audio

- **Voice chain:** highpass 80, afftdn, −2 dB at 250 Hz, +2 dB at 3.5 kHz, compressor 3:1, loudnorm −16.
- **Bed:** loudnorm **−33** (approved: the music clearly under the voice; −27 was too loud), with a hand-ridden lane (swell under the hook, a small lift under the carousel, lift on the end card, fade out). No sidechain ducking.
- **SFX:** synthesized boom on the key point, a pop per pill or carousel entrance, shimmer on sparkles.
- **Master:** loudnorm I −12.5, TP −1.2. Check with `ebur128=peak=true`.

## Pitfalls hit in this project

- OpenCV frames are **BGR**. Colours made with PIL must be swapped (`[..., [2,1,0,3]]`), or gold renders blue.
- The PyAV DLL can be blocked by Windows app control. Stub it with `sys.modules['av'] = types.ModuleType('av')` and decode audio with the ffmpeg CLI.
- `cv2.getPerspectiveTransform` needs float32 points. Subtracting a Python list turns them into float64 and crashes.
- Files over 30 MB can't be sent to a phone. Make a crf-23 web copy.
- A visible client sign or logo needs permission, or blur it out (sigma 30).
