# Style spec (measured from the reference reels)

Measurements come from frame scans at 0.1 s steps and contact sheets at 0.5 s steps of both
reference reels (1080x1920 sources). Positions are given for a 1080x1920 canvas.

## Timing

| | Format A (walk-and-talk, 37 s) | Format B (seated, 35 s) |
|---|---|---|
| Shot changes | ~8 location changes (one ~10 s standing "gratitude" shot mid-reel with a punch-in, every other sentence a new location); cuts at ≈ 0.2, 3.1, 6.4, 17.0, 21.7, 23.3, 26.5, 32.0 s | framing changes at ≈ 1.0, 4.0 (insert), 5.2, 9.5, 10.9, 12.2, 13.0, 18.7, 20.7, 22.1, 27.1, 31.2, 32.9 s |
| Average shot | 3-5 s (one long 10 s sit-down shot in the middle for the "grateful" beat) | 1.5-4 s |
| Caption beat | 1-3 words, ~0.3-0.6 s each | same |
| Keyword frequency | every 2-4 s | every 2-4 s |
| Card on-screen time | the length of the sentence that names it (1.5-4 s) | same; DM/comment card can persist 3-5 s |
| Hook | keyword type visible by frame 3 | headline phrase by 1.5 s, macro insert by 4.0 s |

Structure that both follow:
1. **Hook (0-3 s)** - big keyword + context words ("LAST YEAR … I started", "here's some things you need to know").
2. **Proof / steps (3-28 s)** - each sentence = one keyword + optional proof graphic.
3. **Big number / climax (~ 20 s)** - the biggest stat gets the loudest treatment (metallic or
   saturated type + particle overlay, e.g. falling bills / confetti).
4. **Warm close (last 4-6 s)** - calm medium/close shot, captions only, thank-you or CTA.

## Captions (the small words)

- Font: clean geometric/grotesk sans, bold-ish (Inter SemiBold/Bold, SF Pro Display Semibold, Montserrat SemiBold).
- Size: ~44-56 px cap height on 1080 wide (≈ 4-5 % of width). Lowercase as spoken.
- Color: #FFFFFF, shadow `0 2px 8px rgba(0,0,0,.45)`. No stroke, no box.
- Position: centered horizontally, vertical center ≈ y 800-920 (chest/neck). Moves up with the
  speaker in tight shots so it never covers the mouth.
- In: 3-frame fade + 8 px rise. Out: hard cut when next word arrives.

## Keyword type (the big words)

Two families — Format A leans sans, Format B leans serif; mixing both inside one reel is fine.

| Family | Font suggestion | Look |
|---|---|---|
| Display sans | Inter Black / Helvetica Now Display Black / Poppins ExtraBold | tight tracking (-2 %), lowercase or ALL CAPS |
| Editorial serif italic | Playfair Display Italic / Cormorant Garamond Bold Italic / Canela | big, elegant, often lowercase |

- Size: 150-260 px cap height (14-24 % of width). Single word, max ~80 % of frame width.
- Placement: centered, baseline ≈ y 520-760 — over the head/shoulders, so hair and head
  **occlude part of the letters** (cutout layer on top). In wide walking shots it can sit
  mid-torso behind the arms.
- Connector words around it at caption size, staggered left/right on separate lines, e.g.

  ```
     I am
  grateful
          and
  ```
  ```
  and
       here's
   some
  THINGS          ← keyword (serif, color)
      you need
  to KNOW         ← second keyword allowed in the hook only
  ```
- Animation: scale 0.85→1.0 with slight blur→sharp over 6-8 frames (easeOutBack), opacity 0→1;
  holds for the sentence; exits with 4-frame fade or hard cut on the shot change.
- Optional 2-3 px outline in a darker shade of the fill for light skies.

### Palette (rotate; one color per keyword)

> **Bright/white walls:** the reference pastels wash out. Use the deep versions (#7B4FD6, #B07A1E, #2F6FA3,
> #1E7FD8, #E03C3C, #E0761A, #8E2A3A, #1F6E9E, #9A6326, #5B3A92) with the soft drop shadow in
> production-pipeline.md §5 — the person judged the pastel pass "barely readable".


| Role | Hex | Seen on |
|---|---|---|
| Lavender | #B79AE8 | opening headline ("LAST YEAR") |
| Deep plum | #6B4C9A | "grateful", "things", "ready" |
| Smoke gray | #8A8F98 | soft words ("truly") |
| Teal / steel blue | #5E8FB0 / #7DB8E8 | "biggest", "know", "agent" |
| Coral-red gradient | #F05A5A → #FF8A65 | "closed", "list" |
| Gold metallic | #C9A25A → #F3D9A0 (gradient + subtle bevel) | money numbers ("$10 MILLION") |
| Amber / orange | #E8892B | "story" |
| Wine red | #8E2A3A | "questions" |
| Bronze | #A8743E | "another" |

Use the user's brand colors instead when they give them, but keep the rule "one color per keyword,
neighbours differ".

## Proof graphics

| Type | Look | Placement |
|---|---|---|
| **Photo card** | photo with 10-14 px white border, 4-6° tilt, soft drop shadow; B&W allowed for "press/past" items | one each side of the head at shoulder height, or "held" just above an open palm |
| **Fanned stack** | 4-6 photo cards fanned horizontally | across the chest, as if held in both hands |
| **2x2 collage** | four rounded-corner (24 px) photos around the speaker, one may carry a keyword label | corners of an imaginary box around the torso |
| **Map / app card** | phone-screenshot style card (rounded 36 px, dark UI) with a place name | upper third, above head, slightly off-center |
| **Notification / DM card** | iOS-notification style: translucent dark glass (rgba(30,30,30,.55) + blur 20 px), avatar circle, 2 lines of text | top-center at y ≈ 360-420, slides down 12 px on entry |
| **Glowing pill** | black pill, white semibold label 28-34 px, 3 px magenta outline + outer glow (#FF3EA5, blur 12 px) | next to the hands/shoulders; up to 4 at once for a checklist, popping in one by one |
| **Countdown prop** | ring timer: 00:30 on frame 1, counts down in real seconds, holds 00:00 to the end (screen replacement) | on the prop in-frame for the whole reel (format B) |
| **Particle overlay** | falling bills / confetti / sparkles, semi-transparent, behind the speaker | full frame, only on the big-number beat |
| **Accent bar** | thin vertical red progress bar (12 px wide) that fills while a list is read | beside the speaker |

All cards: pop in with scale 0.6→1.05→1.0 over 8 frames + 4-frame fade, pop out in reverse
(scale →0.6, fade) over 5 frames. One graphic group on screen at a time — a group is one card or
card pair, one fan, one 2x2 collage, or up to 4 pills.

## Camera & grade

- **A**: gimbal walking backward in front of the speaker, full body, speaker walks toward lens.
  Bright daylight, shaded porches, water/greenery/modern architecture backgrounds.
- **B**: locked-off 4K tripod, speaker seated on a light couch, window behind; digital punch-ins
  for medium/tight. Tight shots can add a slow 3 % push-in.
- Grade (apply via `hyperframes media-treatment`, not CSS): exposure +0.2, contrast -5,
  highlights -15, shadows +10, warmth +5, saturation +5, gentle sharpening. Keep whites clean.
- Safe area (1080x1920): all words inside y 220-1330, x ≤ 940; below 1330 only decoration.
