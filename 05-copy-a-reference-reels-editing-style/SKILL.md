---
name: copy-a-reference-reels-editing-style
description: Studies a reference video (an Instagram Reel, TikTok or YouTube Short) frame by frame and writes down its editing grammar: how text and graphics enter, how long they stay, how they leave, word overlaps, colours, background blur and any 3D or spinning elements, then applies those numbers to the user's own footage. Use when the user says copy this style, like the reference video, analyse how the words pop up, match the timing, or links a reel to imitate.
compatibility: Requires Python 3.9+ with Pillow and ffmpeg. Needs a browser or network access to fetch the reference, or a screen recording from the user.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Copy a reference reel's editing style

Copy the **editing grammar** (timing, motion, layout, colour logic), never the creator's footage, music,
logos, wording or likeness. Measure. Don't guess. The user will compare side by side.

## Before you start

**Needs:**
- Python 3.9+ with Pillow, ffmpeg and ffprobe
- A way to get the reference: a browser tool, network access (curl), or a screen recording from the user

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The reference link or file
- The user's own footage to apply it to
- Which of the user's own rules override the reference

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## 1. Get the reference for study

- For an Instagram reel, open `https://www.instagram.com/reel/<ID>/embed/captioned/` in a browser tool if you have one.
  Read `document.querySelector('video').currentSrc`, then download that URL with curl to a scratch folder.
  Keep it private and delete it when done.
- `ffprobe` it for the size, fps and duration.
- If it can't be fetched, ask the user for a screen recording.

## 2. Overview, then frame counts

```
python -I scripts/frame_sheets.py ref.mp4 sheets
python -I scripts/frame_sheets.py ref.mp4 sheets --strip 12.1:1.0:0,200,720,700
```

1. **Overview sheets (5 fps).** Find each kind of moment: keyword hits, captions, cards, carousels, cuts, transitions.
2. **30 fps strips of each moment.** Count frames for:
   - **Enter:** how many frames, and what changes. Opacity, blur, scale, position, colour, white flash, blinks.
   - **Hold:** how long it stays, and what it waits for (the spoken word, the sentence end).
   - **Exit:** how many frames, and what changes.
   - **Overlap:** which elements share the screen, and where the small words sit relative to the big one (top left, lower right). Which layer is in front of the person and which is behind.
   - **Background:** blurred all the time? How strong? Is the subject sharp?
   - **3D or spinning elements:** shape (ring or cylinder, card fan), centre, radius relative to the body, speed, which half passes behind the subject, and how it arrives and leaves.
3. Write the findings as a table (element, enters, stays, leaves) and show it to the user before building.

## 3. Findings from the luxury-agent reels (already measured)

| Element | Enters | Stays | Leaves |
|---|---|---|---|
| Caption words | hard cut, no fade; words build the phrase one by one | for the phrase | 4 frames blur + fade, drift down |
| Keyword | lead word 3 frames early, then keyword pale, blurred, 10-12% big, settles in 6 frames, blinks twice, tail word lands on the blink | about 1-1.5 s | 4 frames blur + fade |
| Photo cards | 1 white silhouette frame, image fades in from white in 3 frames; second card 4 frames later | about 2.2 s | 7 frames blur, wash to white, fade, slide toward centre |
| Card ring around speaker | flies in from the sides about 12 frames | about 2.8 s | flies outward and away about 15 frames |
| Background | soft blur the whole time, subject sharp | | |

Implementation of all of these: the `luxe-talking-head-reel-keywords-behind-speaker` skill (in the talking-head-video plugin): its python-pipeline reference. If that skill isn't installed, build from the table above.

## 4. Apply, then prove it

- Snapshot frames at the measured moments, mid-entrance and settled. Compare them side by side with the reference strips.
- Keep the user's own rules where they conflict with the reference, and say so in one line. For example: matte colours instead of glossy, every keyword a different colour, a stronger caption shadow on light shirts.
- When the user's latest instruction changes an earlier one (for example "copy the reference" replaces "use wipe reveals"), follow the latest and tell them what was dropped.

## Done when

- [ ] A findings table (element, enters, stays, leaves) was shown before building
- [ ] Stills of the result sit side by side with the reference strips
- [ ] The downloaded reference is deleted

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
