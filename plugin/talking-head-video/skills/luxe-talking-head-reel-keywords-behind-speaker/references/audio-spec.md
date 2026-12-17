# Audio spec (measured, not guessed)

Measured from the two reference reels' original audio tracks (HE-AAC, stereo, 48 kHz), decoded
offline and analysed in 100 ms windows: K-weighted loudness, mid (L+R) vs side (L−R) channels,
band energy (<120 Hz, 300 Hz-3 kHz voice band, >7 kHz), transient detection and onset-autocorrelation
tempo. The voice is mono/centred, so the **side channel is effectively the music bed alone**, which
is how bed level and ducking were separated from the voice.

## Numbers

| | Reel A (walk-and-talk, 37.0 s) | Reel B (seated, 35.3 s) |
|---|---|---|
| Integrated loudness | **-14.2 LUFS** | **-12.5 LUFS** |
| Short-term (3 s) range | -18.7 … -11.2 LUFS | -16.7 … -6.8 LUFS (peak = bass hit) |
| True-ish peak | -0.7 dBFS | -0.7 dBFS |
| Voice level (median RMS while talking) | -15.6 dBFS | -15.0 dBFS |
| Bed level (total mix during speech gaps) | -27 dBFS → **bed ≈ 11-12 dB under voice** | -24.6 dBFS → **bed ≈ 10 dB under voice** |
| Ducking (music level talking vs gaps) | ~2 dB → **effectively none, constant bed** | ~1 dB → **none, constant bed** |
| Speech gaps left in | 9 gaps ≥ 0.2 s, mean 0.26 s, **max 0.4 s** | 12 gaps, mean 0.33 s, **max 0.7 s** |
| Music low end | **no bass for the hook (0-6.3 s); bass/kick enters on the first location cut at 6.4 s** | bass-forward bed from the first frame |
| Tempo | no steady kick strong enough to lock (soft, airy bed) | **~88 BPM** (autocorrelation peak 176 = double-time of 88) |
| Ending | music fades out over the last ~0.6 s with the voice | music fades over the last ~0.3-0.5 s |

## Sound effects that are really there

**Low "boom / whoosh-impact" on the big location cuts (reel A)**: stereo low-end bursts
+13 to +29 dB above the local bed, 0.1-0.3 s long, at **6.3 s, 16.8-16.9 s, 21.5-21.7 s**, each one landing
on or 1-3 frames *before* a hard cut to a new location (cuts at 6.4, 17.0, 21.7 s). A second hit
follows the drop at 7.2-7.4 s. Use: sub-boom / cinematic impact, starting ~2 frames before the cut.

**Sustained sub-bass hit (reel B)**: 7.0-8.6 s, the <120 Hz band jumps ~15-20 dB to -6…-10 dBFS
while the voice continues; this is the loudest moment of the reel (short-term -6.8 LUFS) and sits
under the red progress-bar / notification-card beat. Use: one 808/sub "boom" with a 1.5 s tail on
the most important point of the explainer — only once per reel.

**Music swells / section changes (reel B)**: the bed rises 8-10 dB at 2.2-3.6 s (under the
"here's some things you need to know" headline), drops almost to silence at 4.2-5.4 s (under the
blur-whip macro insert of the countdown laptop), surges again at 10.7-14 s (cut to the tight shot)
and at 19-21.5 s ("you need another agent"). So: the bed is not ducked under the voice, but it
**is ridden by hand by section** — up for headline moments, near-mute for the insert.

**High-frequency "pop / tick / swish" transients**: +10 to +17 dB spikes in the >7 kHz band, aligned
with keyword and card entrances — reel A at 1.9 (first photo card), 5.8 (riser into the bass drop),
12.1-12.4 ("grateful"), 18.3-18.7 ("biggest"), 20.9 (money / "$10 MILLION"), 25.4, 30.0, 31.9 s;
reel B at 2.1-2.2 (headline stack), 5.7-5.8 (notification card), 21.4 and 28.6 (glowing pills),
25.2-25.4 (serif phrase), 33-35 s. Some of these may include sibilant "s" sounds from the voice, but
the timing match with graphics is consistent. Use: very short UI pops/ticks for cards and pills, soft
swish for keyword type, quiet (they sit just audible, not on top of the voice).

## How to reproduce it

1. **Voice**: clean, close-mic, normalise so voice RMS sits around -15 dBFS; master to
   **-14 LUFS (format A) / -12.5 LUFS (format B)**, ceiling -1 dBTP
   (`npx hyperframes normalize-audio --lufs=-14 --write`, or `--lufs=-12.5`).
2. **Pauses**: cut every gap to ≤ 0.4 s (A) / ≤ 0.7 s (B).
3. **Bed**: wide stereo instrumental, **no vocals**, set ~10-12 dB under the voice and **not
   side-chain ducked**. Instead write a manual `volume` lane by section:
   - Format A: soft, airy intro with no bass under the hook → bass/kick enters exactly on the first
     location cut (~6 s); otherwise flat; fade out over the last 0.6 s.
   - Format B: ~88 BPM bass-forward beat from frame 1; +8 dB swell under the headline (≈ 2-3.5 s);
     dip to near-silence for the macro insert (≈ 4-5.4 s); lift again on the punch-in to the tight shot
     and on the "turn" line; fade over the last 0.4 s.
4. **SFX**:
   - A: sub-boom/impact 2 frames before each *major* location change (3 per reel, not every cut),
     riser/swish into the bass entrance.
   - B: one 808/sub boom (1.5 s tail) on the key point; ~8-10 small pops for pills/cards.
   - Both: tick/pop on card and pill entrances, soft swish on keyword type; keep them roughly
     12-20 dB under the voice so they're felt, not heard.
5. **Check** your render with the same method: integrated LUFS, bed level in gaps vs voice, longest
   gap. If the user supplies their own reference reel, re-measure it the same way rather than reusing
   these numbers.
