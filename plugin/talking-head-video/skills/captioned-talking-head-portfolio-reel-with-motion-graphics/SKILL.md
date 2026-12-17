---
name: captioned-talking-head-portfolio-reel-with-motion-graphics
description: Edits one or several raw phone talking-head clips into a fast 9:16 hire-me or portfolio reel (about 50 s): pauses, hmms and retakes cut on real silence, a hook on frame 1, large readable captions in solid boxes, a motion-graphic beat for every sentence (inbox, invoice, CRM board, n8n canvas, editor timeline, real brand logos), synthesized sound effects and a cleaned voice. Use when asked to edit a talking video, make a VA or freelancer portfolio reel, cut pauses and add motion graphics, or when working in a free247editor folder.
compatibility: Requires Node 22+, ffmpeg, Chrome and HyperFrames (Herk Edit Kit via free247editor). Transcription uses a free Groq key (GROQ_API_KEY) or local faster-whisper.
metadata:
  author: Nel
  version: "2.0"
  collection: video-editing
---

# Captioned talking-head portfolio reel with motion graphics

A fast, readable 9:16 talking-head reel where every sentence gets its own motion graphic. Proven on two sessions; the second was approved after one note.

Read `references/beat-sheet-portfolio-reel.md` (the approved beat sheet) and `references/my-rules-learned.md` (rules from the user's notes) before building.

## Before you start

**Needs:**
- Node 22+, ffmpeg, Chrome
- HyperFrames + GSAP (the free247editor `kit/`, or `npx hyperframes`)
- Transcription: `GROQ_API_KEY` in `.env`, or faster-whisper
- The scripts expect to sit in `kit/video-projects/<name>/assets/` (they read `../../../../.env`)

Check the tools first (`ffmpeg -version`, `node -v`, `python --version` or `python3 --version`). If something is missing, say what and offer to install it.

**Ask the user for (use the default when they don't say):**
- The clips and the story order
- Brand colours and name spelling (check names Whisper gets wrong)
- Music in `my-sounds/`, or effects only (default)

Script paths below are relative to this skill's folder. Run them with the project or footage folder as the working directory, unless a step says otherwise.

## Pipeline

1. **Order the clips by story, not by file name.** Phone clips that report 1920x1080 with a rotation flag are really 9:16 once rotated.
2. **Find speech islands.** `scripts/islands.mjs` builds a 10 ms RMS envelope (it catches quiet "hmm"s that silencedetect and Whisper miss). Then it re-transcribes each island with a prompt that keeps fillers (Groq Whisper, key from `.env` `GROQ_API_KEY`).
3. **Cut.** `scripts/build-cut.mjs` writes `edit-decisions.json` and renders the cut in one pass with exact frame numbers:
   - Gain-match every clip to −18 LUFS first.
   - Every cut sits in real silence (−45 dB), padded 0.05 s before and 0.09 s after. Never cut inside a phrase.
   - Remove lead-ins, tails, long pauses (one was 6.7 s), hmms, breaths and false starts. Keep the first clean take of a repeated line.
   - Keep a deliberate repeat ("workflows. Workflows that...") when it sits across a clean pause.
4. **Re-transcribe the cut** and time captions from that transcript, not the script. Fix names by hand (Whisper writes "Nell" or "Neil").
5. **Beat sheet.** One graphic action per sentence, named on the word. Split layout (graphic on top, speaker below) for proof beats, full frame for emotional beats. Show the table before building.
6. **Hook.** The headline is on frame 1 (MORE TIME.), and the second line lands at 0.3 s (LESS STRESS.). Open loop: the CTA returns with both lines checked off.
7. **Sound.** `scripts/mix.mjs`: voice high-pass, light noise reduction, less 250 Hz, a little 3 kHz, gentle compression, normalized. 85 short synthesized cues (taps, clicks, pops, soft whooshes) at least ~10 dB under the voice. No music unless `my-sounds/` has some.
8. **Render and verify.** `scripts/verify.mjs <video>` checks loudness (landed −14.8 LUFS, −1.5 dBFS peak), black frames and word order against a fresh transcript (all 154 scripted words heard in order). `scripts/sheet.mjs` tiles frames at exact times for review.

## Type and readability (from the user's notes)

- Atkinson Hyperlegible Bold. Every caption word is 76 px. No label under 44 px. This overrides "small filler words" in my-style.md.
- Captions sit on a solid dark or greige box, never bare on footage.
- Brand logos in their own colours. Email = Gmail logo. Schedules = Calendly logo. Icons came from the n8n repo (`packages/nodes-base/nodes/`), Premiere Pro and After Effects from Wikimedia Commons, all unaltered.

## Pitfalls hit and fixed

- Hook lines wrapped and overlapped, and the first frame had no headline (portfolio-video v1).
- Gmail rows missing, a near-empty n8n canvas, wrong zoom targets, a blank curtain, a hard spotlight edge, off-centre labels, LESS STRESS jumping at 0.3 s, frame drift in the cut (portfolio-reel v1 review).
- HyperFrames preflight flags root `data-start` while lint requires it. Keep it. The render validates.

## Rules

- Graphics are animated mock-ups, not screen recordings. Never show invented results or figures ("bars rise", no numbers).
- Nothing covers the mouth in the first second.
- Say what wasn't checked. These sessions had no real-time listening pass, only meters and transcripts.

## History (paths are on Nel's PC, not needed to run)

Two sessions on 2026-11-04 in `Desktop\free247editor` built this.

| Session | Source | Result | How it went |
|---|---|---|---|
| `portfolio-video-2026-11-04` | one 107.5 s take | 50.4 s, drafts v1, v1b, v1c | First try. Plain text pills, no logos, greige/teal captions. The name was misspelled "Nell" and logos weren't used. Those notes became rules. |
| `portfolio-reel-2026-11-04` | six clips, 88.2 s raw | 47.53 s, v1 → v2 → **final (approved)** | The redo with the rules applied. One note on v1 (spell it **Nel**), v2 fixed it, final rendered at high quality. Saved as `D:\outbox\Video.mp4`. |

The full beat sheet of the approved reel is in `references/beat-sheet-portfolio-reel.md`. The rules learned from the notes are in `references/my-rules-learned.md`. Apply them from the start.

## Done when

- [ ] `scripts/verify.mjs` shows about -14.8 LUFS, peak ≤ -1.5 dBFS and no black frames
- [ ] A fresh transcript of the render has every scripted word in order
- [ ] Frame 1 shows the hook and nothing covers the mouth in the first second
- [ ] Lasting notes from the user are saved as rules

## Shared rules (all video skills)

- Measure, don't guess: check durations with `ffprobe`, loudness with ffmpeg `ebur128`, and look at stills (`ffmpeg -ss <t> -i <video> -frames:v 1 still.png`) before saying something is right.
- Check edits on a few stills first, then encode once. Don't render the full video to test a small change.
- Footage, music, fonts and logos must be licensed for the use. Credit them in the delivery notes. Never present stock as client work.
- Never invent numbers, results, names or quotes. Fill forms and screens with made-up sample data (`example.com` emails).
- Keep the voice clear above music and effects.
- Ask before anything slow, paid or large: model downloads, matting, paid APIs (ElevenLabs, HeyGen and similar), multi-GB downloads.
- Keys come from environment variables or a local `.env`. Never write a key into a file you deliver.
- When you finish, say what you checked and what you did not (for example "no real-time listening pass").
