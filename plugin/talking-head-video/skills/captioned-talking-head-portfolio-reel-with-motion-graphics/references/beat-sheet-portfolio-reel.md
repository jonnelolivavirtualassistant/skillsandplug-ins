# Portfolio reel: design

Sources: six clips from `Desktop\Portfolio`, all upright 9:16 once rotation is applied (three report 1920x1080 with a rotation flag).
Story order, not attachment order: portfolio 1, 2, 5, 3, last port, 6. The raw total is 88.2 s and the edit runs 47.53 s.
Audience: small-business owners who might hire Nel for admin, CRM, automation and video work.

## Brief
Cut pauses and hmms. Fast pace, lots of motion graphics. Original brand colors. Gmail for email, Calendly for schedules.
Simple n8n workflow b-roll. Adobe-referenced b-roll for the editing part. Clear vocal. Font readable by elderly and visually impaired viewers.

## Type and contrast
Atkinson Hyperlegible Bold (Braille Institute, SIL OFL). Every caption word is 76 px, so the "small filler words" line in my-style.md is
overridden for this video. No on-screen label is under 44 px. Captions are white or dark on a solid dark or greige box, never bare on footage.

## Cut
`assets/edit-decisions.json`, built by `assets/build-cut.mjs` with exact frame numbers in one pass. Each clip is gain-matched to -18 LUFS first.
Removed: lead-ins and tails, a 6.7 s pause in last port, 2.1 s and 1.5 s pauses, quiet hmm or breath sounds, and a false start before "to significantly".
"workflows. Workflows that..." is kept: it reads as a deliberate repeat and sits across a clean pause.

## Beats
| Time | Line | Layout | Graphic |
| --- | --- | --- | --- |
| 0-6.3 | intro, hook | full | MORE TIME / LESS STRESS, flip on the words, details handled |
| 6.3-9.1 | your day | split | jittering task chips fly off on "clear", check lands |
| 9.1-12 | email, invoices, schedules | split | Gmail inbox rows, PAID stamp, Calendly day picked |
| 12-14.2 | what matters | full | spotlight and label |
| 14.2-18.1 | on track | split | rail, Clients and Finances ride to the check, reminder bell crossed out |
| 18.1-22.4 | CRM | split | pipeline cards move, then QuickBooks, Xero, HighLevel each get a shot |
| 22.4-25.4 | I can help, same task | full | logo row, spinning loop with days |
| 25.4-32.6 | automation | split | n8n canvas: outlines first, zooms to each node as named, green run |
| 32.6-34.3 | reduce workload | split | stack loses its red bars |
| 34.3-36.5 | notice your business | full | people react to the sign |
| 36.5-38.6 | edit videos | split | Premiere-style timeline, real footage in the monitor, razor cut |
| 38.6-40.2 | attract | split | After Effects-style motion path and keyframes |
| 40.2-42.1 | convert, results | split | funnel to customers, bars rise (no invented numbers) |
| 42.1-45.8 | behind the scenes, growth | full then split | curtain opens on "behind the scenes" onto the tools, growth line |
| 45.8-47.5 | message me | full | message card, MORE TIME and LESS STRESS checked off, plane leaves |

## Illustrative, not real
The n8n canvas, Adobe panels, inbox, invoice, CRM board and Calendly week are animated mock-ups, not screen recordings. No results or figures are shown.

## Sound
No music, because my-sounds/ is empty. 85 short synthesized cues follow visible actions (`assets/mix.mjs`).
Voice: high-pass, light noise reduction, less 250 Hz, a little 3 kHz, gentle compression, normalized.

## Logo sources
Node icons come from the n8n repository, `packages/nodes-base/nodes/` on master: Gmail, Calendly, QuickBooks, Xero, HighLevel, Slack, ClickUp, Webhook.
n8n: `assets/n8n-logo.png` in the same repository. Premiere Pro and After Effects: Wikimedia Commons SVGs.
Not fetched from each brand's own media kit. All used unaltered; none implies endorsement.
