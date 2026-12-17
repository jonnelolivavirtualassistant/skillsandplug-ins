# n8n workflow showcase: design and storyboard

Three standalone LinkedIn videos, 1920x1080, 30 fps, 19.2 s each, no voice. One template (`index.html`) builds all three (`assets/build-variants.mjs`).
Audience: small-business owners and people hiring for automation work.

## Source of truth
n8n instance, read-only, published version of each workflow. `assets/workflow-data.js` holds the sanitized structure.
- Lead Capture: 9 working nodes, webhook trigger. Google Sheets, Gmail.
- Discovery Call Booking: 16 working nodes, 2 webhook triggers. Google Calendar, Google Meet, Google Sheets, Gmail.
- Follow-ups and Offer: 5 working nodes, schedule trigger at 9am, 12pm, 3pm, 6pm Philippine time. Google Sheets, Gmail.

## Sample data, per the user's notes
Every form, name, email, subject and sheet cell is filled with made-up data on example.com. No template tokens or blank fields.
Email subjects are the real templates with the sample names filled in.

## Never shown
Real lead data, the owner's email address, sheet IDs, webhook paths, the instance address, credentials, package prices.

## Identity
From guidelines.n8n.design: one signature pink (#FF91AC) on neutrals. Official "Pink + White" lockup, unmodified, with clear space of one symbol height.
Type: Atkinson Hyperlegible, per my-rules.md. Dot grid from n8n's canvas. Node icons are n8n's own, in canvas colors. Graphs build node by node as data arrives.

## Structure of each video
| Time | Beat |
| --- | --- |
| 0-1.6 | Hook, on screen from the first frame, with the connected apps |
| 1.6-16.8 | The workflow runs: real nodes and connections, camera follows the data |
| 16.8-19.2 | Closing frame: n8n logo, workflow name, node count, name, website |

## Hooks
- Lead Capture: "New lead? Handled." / "Saved to Sheets. Booking link sent."
- Discovery Call Booking: "From free slot to booked call." / "No back-and-forth."
- Follow-ups and Offer: "Four times a day." / "Every lead checked. The right email sent."

## Sound
Synthesized in `assets/audio/make-audio.mjs`, no samples. 100 BPM. Each video has its own key and chord start. Effects are exported from the timeline, so they match the animation.

## Mock-ups, not screen recordings
The form, calendar, inbox and sheet cards are original animated illustrations of what each node does. Busy blocks on the calendar are decorative.
