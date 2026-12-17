// TEMPLATE (from the NEL reel, references/production-pipeline.md). Copy into the HyperFrames project as build.mjs.
// Inputs: ../work/edit/edl.json (assemble-edit.mjs), assets/audio/transcript.json (Parakeet on the cut voice),
// assets/cutouts/heads.json (measure-heads.mjs), optional assets/audio/bed.wav + bed-lane.json.
// Edit per job: DUR, HEAD (fallback head geometry per clip), the word fixes, KW / PILLS / VIDEO_CARD / DM / BOOM.
// Generates index.html + compositions/{keywords,cards,captions}.html.
// Re-run after changing beats below:  node build.mjs
// Readability rules baked in: keywords at hair top + 40 px (shot-aware p10 head), floor 336/252, shrink to >=130,
// front-layer fallback (cards layer) when no room; captions = white on dark box at top 1176; brand-logo pills.
// Generates index.html + compositions/{keywords,cards,captions}.html for the NEL reel.
// Re-run after changing beats below:  node build.mjs
import fs from 'fs';

const DUR = 51.133;                       // = edit.mp4 length (1534 frames @ 30 fps)
const edl = JSON.parse(fs.readFileSync('../work/edit/edl.json', 'utf8'));
const HAS_MATTE = fs.existsSync('assets/cutouts/subject.webm') && fs.existsSync('assets/cutouts/plate.webm');

// ---- measured head geometry per source clip (1080x1920 frame) ----
const HEAD = { // hair-top y, face-centre x
  'portfolio 1': { top: 474, x: 615 }, 'portfolio 2': { top: 495, x: 495 }, 'portfolio 3': { top: 450, x: 585 },
  'portfolio 5': { top: 534, x: 630 }, 'last port': { top: 555, x: 555 }, 'portfolio 6': { top: 564, x: 495 },
};
const CHIN = 1040;                        // punch-ins pivot on the chin so captions stay put
const SCALE = { wide: 1.0, medium: 1.15, tight: 1.3 };   // 1080p source: keep <= 1.3

// ---- words (Parakeet on the cut voice, hand-fixed names/words) ----
const raw = JSON.parse(fs.readFileSync('assets/audio/transcript.json', 'utf8'));
let words = (raw.words || raw).map(w => ({ text: w.text, start: w.start, end: w.end }));
const fix = { 'Nell.': 'NEL.', 'overwhelm?': 'overwhelmed?', 'Organize': 'organize', 'Zero': 'Xero,', 'time,': 'time?', 'less': 'Less' };
words = words.map(w => ({ ...w, text: fix[w.text] ?? w.text }));
// "I'll" is spoken but quiet; Parakeet dropped it
words.splice(words.findIndex(w => w.text === 'organize'), 0, { text: "I'll", start: 9.56, end: 9.84 });
// "Let's also make" -> "Let's automate"
{ const i = words.findIndex(w => w.text === 'also' && w.start > 17); words.splice(i, 2, { text: 'automate', start: words[i].start, end: words[i + 1].end }); }
// "follow ups," -> "follow-ups,"; "High Level." -> "HighLevel."
{ const i = words.findIndex(w => w.text === 'follow'); words.splice(i, 2, { text: 'follow-ups,', start: words[i].start, end: words[i + 1].end }); }
{ const i = words.findIndex(w => w.text === 'High'); words.splice(i, 2, { text: 'HighLevel.', start: words[i].start, end: words[i + 1].end }); }
fs.writeFileSync('assets/audio/words.json', JSON.stringify(words, null, 1));

// ---- shots: framing alternates every cut; long shots get one mid reframe on a word ----
const PATTERN = ['wide', 'tight', 'medium', 'wide', 'medium', 'tight'];
const shots = [];
edl.forEach((s, i) => {
  const parts = [s.start];
  if (s.dur > 3.4) {
    const mid = s.start + s.dur / 2;
    const w = words.filter(w => w.start > s.start + 1.2 && w.start < s.start + s.dur - 1.2)
      .sort((a, b) => Math.abs(a.start - mid) - Math.abs(b.start - mid))[0];
    if (w) parts.push(Math.round(w.start * 30) / 30 - 1 / 30);
  }
  parts.forEach(t => shots.push({ t: +t.toFixed(3), clip: s.clip }));
});
shots.forEach((s, i) => { s.framing = PATTERN[i % PATTERN.length]; });
shots[shots.length - 1].framing = 'medium';                 // calm medium close
if (shots[shots.length - 2].framing === 'medium') shots[shots.length - 2].framing = 'wide';
// no tight punch-in while a pill/card group sits beside the face
const BUSY = [[10.40,12.94],[20.00,23.24],[32.40,36.40],[40.20,42.66]];
shots.forEach((s,i)=>{ const e = shots[i+1]?shots[i+1].t:DUR; const busy = BUSY.some(([a,b])=>s.t<b && e>a); const prev = shots[i-1]?.framing; const allowed = busy ? ['wide','medium'] : ['wide','tight','medium']; let f = PATTERN[i % PATTERN.length]; if (!allowed.includes(f) || f===prev) f = (f==='tight' && prev!=='medium') ? 'medium' : allowed.find(x=>x!==prev && x!==f) || allowed.find(x=>x!==prev); s.framing = f; });
if (shots.at(-1).framing!=='medium') { shots.at(-1).framing='medium'; } if (shots.at(-2).framing==='medium') shots.at(-2).framing='tight';
const shotAt = t => shots.filter(s => s.t <= t + 1e-6).at(-1);
// measured from the matte when available (median over the keyword window), else per-clip estimate
const HEADS = fs.existsSync('assets/cutouts/heads.json') ? JSON.parse(fs.readFileSync('assets/cutouts/heads.json','utf8')) : null;
const med = a => { const b = a.filter(v => v != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const p10 = a => { const b = a.filter(v => v != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length * 0.1)] : null; };
// keyword clears the HIGHEST the head gets in its window (10th percentile of hair-top y), not the median
// highest on-screen hair line over the keyword window, per sample with that moment's framing (a punch-in can land mid-word)
const headTopAt = (t, end = t + 0.3) => { const vals = []; for (let x = t; x <= end + 1e-6; x += 0.1) { const sh = shotAt(x); const h = HEADS && HEADS.find(v => Math.abs(v.t - x) < 0.051); const src = h && h.top != null ? h.top : HEAD[sh.clip].top; vals.push(CHIN - (CHIN - src) * SCALE[sh.framing]); } vals.sort((p, q) => p - q); return vals[Math.floor(vals.length * 0.1)]; };
const headXAt = (t, end = t + 0.3) => { const s = shotAt(t); const m = HEADS && med(HEADS.filter(h => h.t >= t && h.t <= end).map(h => h.x)); const ox = HEAD[s.clip].x; return ox + ((m ?? ox) - ox) * SCALE[s.framing]; };

// ---- beats: keyword behind the head (one per sentence) ----
// fam: 'sans' = Inter Black caps, 'serif' = Playfair Display italic
const KW = [
  { t: 1.22, end: 1.98, text: 'NEL', fam: 'sans', color: '#7B4FD6', conn: "my name's" },
  { t: 3.40, end: 4.14, text: 'time', fam: 'serif', color: '#B07A1E', conn: 'more' },
  { t: 4.40, end: 5.32, text: 'stress', fam: 'serif', color: '#2F6FA3', conn: 'less' },
  { t: 6.08, end: 6.80, text: 'DETAILS', fam: 'sans', color: '#3C4250', conn: 'the' },
  { t: 7.78, end: 9.50, text: 'CLEAR', fam: 'sans', color: '#1E7FD8', conn: 'start your day' },
  { t: 9.78, end: 10.44, text: 'organize', fam: 'serif', color: '#5B3A92', conn: '' },
  { t: 14.44, end: 15.28, text: 'matters', fam: 'serif', color: '#E03C3C', conn: 'what' },
  { t: 16.56, end: 17.18, text: 'EVERY DAY', fam: 'sans', color: '#3C4250', conn: '' },
  { t: 17.40, end: 18.98, text: 'AUTOMATE', fam: 'sans', color: '#E0761A', conn: '' },
  { t: 24.34, end: 26.10, text: 'workload', fam: 'serif', color: '#8E2A3A', conn: 'reduce your' },
  { t: 28.50, end: 30.26, text: 'ON TRACK', fam: 'sans', color: '#1F6E9E', conn: 'stay' },
  { t: 31.06, end: 31.90, text: 'CRM', fam: 'sans', color: '#7B4FD6', conn: 'handle the' },
  { t: 37.62, end: 38.76, text: 'notice', fam: 'serif', color: '#B07A1E', conn: 'to' },
  { t: 40.26, end: 42.66, text: 'VIDEOS', fam: 'sans', color: '#F0603A', conn: 'edit' },
  { t: 44.18, end: 45.04, text: 'results', fam: 'serif', color: '#9A6326', conn: 'into' },
  { t: 46.26, end: 47.80, text: 'SCENES', fam: 'sans', color: '#5B3A92', conn: 'behind the' },
  { t: 48.66, end: 49.24, text: 'growth', fam: 'serif', color: '#1F6E9E', conn: 'on' },
];
// proof graphics (one group at a time)
const PILLS = [
  { t: 10.40, end: 12.94, items: [['Email', 10.48], ['Invoices', 11.04], ['Schedules', 12.16]] },
  { t: 20.00, end: 23.24, items: [['Follow-ups', 20.08], ['Alerts', 21.12], ['Teamwork', 22.40]] },
  { t: 32.40, end: 36.40, items: [['QuickBooks', 32.48, { logo: 'assets/logos/quickbooks.svg', color: '#2CA01C' }],
                                   ['Xero', 33.68, { logo: 'assets/logos/xero.svg', color: '#13B5EA' }],
                                   ['HighLevel', 34.56, { logo: 'assets/logos/highlevel.svg', color: '#2896FB', wordmark: true }]] },
];
const VIDEO_CARD = { t: 40.20, end: 42.66 };
const DM = { t: 49.10, end: DUR - 0.01 };
const BOOM = 24.36;                                        // the one 808 hit: "significantly reduce"

// ---------- helpers ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');
const f3 = n => (+n).toFixed(3);
const norm = s => s.toLowerCase().replace(/[^a-z0-9']/g, '');

// ---------- keywords composition ----------
const kwHtml = [], kwJs = [], frontHtml = [], frontJs = [];
// hold every keyword >= 1.0 s when the next one leaves room
KW.forEach((k, i) => { const nx = KW[i + 1]; if (k.end - k.t < 1.0) k.end = +Math.min(k.t + 1.0, nx ? nx.t - 0.05 : DUR).toFixed(2); });
KW.forEach((k, i) => {
  const id = `kw${i}`;
  const chars = k.text.length;
  let fs_ = Math.round(Math.min(k.fam === 'sans' ? 240 : 260, k.fam === 'sans' ? 760 / (chars * 0.68) : 760 / (chars * 0.55)));
  const bottom = headTopAt(k.t, k.end) + 40;    // head covers only the lower ~20 % so the word stays readable
  const cx = Math.min(560, Math.max(440, headXAt(k.t, k.end)));   // lean toward the head, stay in the safe band                       // word base sits across hair/forehead
  const floor = k.conn ? 336 : 252;                              // big-word top; with a connector its line sits 64 px above (>= y 230, inside IG's 220 line)
  // no room behind the head (tight shot): the keyword moves IN FRONT of the speaker, high on the hair
  const front = (bottom - floor) / 0.82 < 130;
  if (front) fs_ = Math.min(fs_, 170);
  else if (bottom - fs_ * 0.82 < floor) fs_ = Math.max(130, Math.round((bottom - floor) / 0.82));   // shrink rather than let the head eat the word
  const top = Math.max(floor, Math.round(bottom - fs_ * 0.82));
  k.box = { top, fs: fs_ };
  (front ? frontHtml : kwHtml).push(`    <div id="${id}" class="clip kw" data-start="${f3(k.t)}" data-duration="${f3(k.end - k.t)}" data-track-index="0" style="top:${top - (k.conn ? 64 : 0)}px; left:${Math.round(cx - 390)}px">
      <div class="kw-in" id="${id}-in">${k.conn ? `<div class="conn">${esc(k.conn)}</div>` : ''}<div class="big ${k.fam}" style="font-size:${fs_}px;color:${k.color}">${esc(k.text)}</div></div>
    </div>`);
  (front ? frontJs : kwJs).push(`  tl.fromTo("#${id}-in", {scale:.86, opacity:0, filter:"blur(10px)"}, {scale:1, opacity:1, filter:"blur(0px)", duration:.26, ease:"back.out(1.6)"}, ${f3(k.t)});
  tl.to("#${id}-in", {scale:.96, opacity:0, duration:.14, ease:"power2.in"}, ${f3(k.end - 0.15)});`);
});
const KW_CSS = `
    .kw { position:absolute; left:110px; width:780px; text-align:center; }
    .kw-in { transform-origin:50% 80%; }
    .conn { font-family:'Inter'; font-weight:800; font-size:52px; color:#111; letter-spacing:-.01em; line-height:64px; text-shadow:0 0 12px rgba(255,255,255,.9), 0 0 3px rgba(255,255,255,.9); }
    .big { line-height:.86; white-space:nowrap; text-shadow:0 3px 0 rgba(0,0,0,.10), 0 10px 28px rgba(0,0,0,.28); }
    .big.sans { font-family:'Inter'; font-weight:900; letter-spacing:-.035em; }
    .big.serif { font-family:'Playfair Display'; font-style:italic; font-weight:900; letter-spacing:-.02em; }
`;
const keywordsComp = `<template>
  <style>
    #root { position:absolute; inset:0; }
${KW_CSS}  </style>
  <div id="root" data-composition-id="keywords" data-width="1080" data-height="1920" data-layout-allow-overlap>
${kwHtml.join('\n')}
  </div>
  <script>
  const tl = gsap.timeline({ paused: true });
${kwJs.join('\n')}
  window.__timelines["keywords"] = tl;
  </script>
</template>
`;

// ---------- cards composition ----------
const cHtml = [], cJs = [];
PILLS.forEach((g, gi) => {
  const id = `pills${gi}`;
  cHtml.push(`    <div id="${id}" class="clip pills" data-start="${f3(g.t)}" data-duration="${f3(g.end - g.t)}" data-track-index="0">
${g.items.map(([label, , b], j) => b
  ? `      <div class="pill brand" id="${id}-p${j}" style="border-color:${b.color}; box-shadow:0 0 18px ${b.color}bf, 0 0 46px ${b.color}59">${b.wordmark ? `<img class="wordmark" src="${b.logo}" alt="${esc(label)}">` : `<img class="mark" src="${b.logo}" alt=""><span>${esc(label)}</span>`}</div>`
  : `      <div class="pill" id="${id}-p${j}">${esc(label)}</div>`).join('\n')}
    </div>`);
  g.items.forEach(([, t], j) => cJs.push(`  tl.fromTo("#${id}-p${j}", {scale:.6, opacity:0}, {scale:1, opacity:1, duration:.27, ease:"back.out(2)"}, ${f3(t - 0.04)});`));
  g.items.forEach((_, j) => cJs.push(`  tl.to("#${id}-p${j}", {scale:.6, opacity:0, duration:.17, ease:"power2.in"}, ${f3(g.end - 0.17)});`));
});
cHtml.push(`    <div id="vcard" class="clip vcard-wrap" data-start="${f3(VIDEO_CARD.t)}" data-duration="${f3(VIDEO_CARD.end - VIDEO_CARD.t)}" data-track-index="1">
      <div class="vcard" id="vcard-in">
        <div class="vthumb"><div class="play"></div><div class="vtime">0:15</div></div>
        <div class="vbar"><div class="vfill" id="vfill"></div></div>
        <div class="vlabel">Reel edit <span>· ready</span></div>
      </div>
    </div>`);
cJs.push(`  tl.fromTo("#vcard-in", {scale:.6, opacity:0, rotation:-9}, {scale:1, opacity:1, rotation:-4, duration:.27, ease:"back.out(2)"}, ${f3(VIDEO_CARD.t)});
  tl.fromTo("#vfill", {scaleX:.05}, {scaleX:1, duration:${f3(VIDEO_CARD.end - VIDEO_CARD.t - 0.3)}, ease:"none"}, ${f3(VIDEO_CARD.t + 0.1)});
  tl.to("#vcard-in", {scale:.6, opacity:0, duration:.17, ease:"power2.in"}, ${f3(VIDEO_CARD.end - 0.17)});`);
cHtml.push(`    <div id="dm" class="clip dm-wrap" data-start="${f3(DM.t)}" data-duration="${f3(DM.end - DM.t)}" data-track-index="1">
      <div class="dm" id="dm-in">
        <div class="av">N</div>
        <div class="dm-txt"><div class="dm-top"><b>NEL</b><span>now</span></div><div class="dm-msg">Let's get started.</div></div>
      </div>
    </div>`);
cJs.push(`  tl.fromTo("#dm-in", {y:-40, scale:.9, opacity:0}, {y:0, scale:1, opacity:1, duration:.3, ease:"back.out(1.8)"}, ${f3(DM.t)});
  `);
const cardsComp = `<template>
  <style>
    #root { position:absolute; inset:0; }
${KW_CSS}    .pills { position:absolute; left:84px; top:820px; width:380px; display:flex; flex-direction:column; align-items:flex-start; gap:22px; }
    .pill { font-family:'Inter'; font-weight:700; font-size:36px; color:#fff; background:#0b0b0d; border:3px solid #FF3EA5;
            border-radius:999px; padding:14px 30px; box-shadow:0 0 18px rgba(255,62,165,.75), 0 0 46px rgba(255,62,165,.35); }
    .pill.brand { display:flex; align-items:center; gap:16px; padding:12px 30px 12px 16px; }
    .pill.brand .mark { width:52px; height:52px; }
    .pill.brand .wordmark { height:46px; width:auto; margin-left:14px; }
    .vcard-wrap { position:absolute; left:120px; top:640px; width:270px; }
    .vcard { background:#fff; border-radius:36px; padding:16px; box-shadow:0 18px 50px rgba(0,0,0,.28); }
    .vthumb { position:relative; height:290px; border-radius:24px; background:linear-gradient(160deg,#2a2140,#6B4C9A 55%,#FF8A65); }
    .play { position:absolute; left:50%; top:50%; width:0; height:0; margin:-34px 0 0 -22px; border-left:60px solid #fff; border-top:34px solid transparent; border-bottom:34px solid transparent; }
    .vtime { position:absolute; right:16px; bottom:14px; font:700 28px 'Inter'; color:#fff; background:rgba(0,0,0,.45); padding:4px 12px; border-radius:10px; }
    .vbar { height:8px; margin:16px 6px 10px; background:#eee; border-radius:8px; overflow:hidden; }
    .vfill { height:100%; background:linear-gradient(90deg,#F05A5A,#FF8A65); transform-origin:0 50%; }
    .vlabel { font:700 28px 'Inter'; color:#141414; padding:0 6px 4px; } .vlabel span { font-weight:400; color:#777; }
    .dm-wrap { position:absolute; left:110px; top:340px; width:780px; }
    .dm { display:flex; align-items:center; gap:22px; padding:24px 30px; border-radius:34px; background:rgba(30,30,30,.62);
          backdrop-filter:blur(20px); box-shadow:0 14px 40px rgba(0,0,0,.25); }
    .av { width:82px; height:82px; border-radius:50%; background:linear-gradient(135deg,#B79AE8,#6B4C9A); color:#fff; font:900 40px 'Inter'; display:flex; align-items:center; justify-content:center; flex:none; }
    .dm-top { font:400 30px 'Inter'; color:rgba(255,255,255,.7); display:flex; gap:16px; align-items:baseline; } .dm-top b { color:#fff; font-weight:700; font-size:34px; }
    .dm-msg { font:400 36px 'Inter'; color:#fff; margin-top:4px; }
  </style>
  <div id="root" data-composition-id="cards" data-width="1080" data-height="1920" data-layout-allow-overlap>
${cHtml.join('\n')}
${frontHtml.join('\n')}
  </div>
  <script>
  const tl = gsap.timeline({ paused: true });
${cJs.join('\n')}
${frontJs.join('\n')}
  window.__timelines["cards"] = tl;
  </script>
</template>
`;

// ---------- captions composition ----------
// drop words that the keyword stack already shows on screen
const shownByKw = w => KW.some(k => w.start >= k.t - 1.0 && w.start < k.end &&
  [k.text, ...k.conn.split(' ')].map(norm).includes(norm(w.text)));
const groups = [];
let cur = [];
const flush = () => { if (cur.length) groups.push(cur); cur = []; };
words.forEach((w, i) => {
  if (shownByKw(w)) { flush(); return; }
  cur.push(w);
  const next = words[i + 1];
  const endsSentence = /[.,?!]$/.test(w.text);
  if (cur.length >= 3 || endsSentence || !next || next.start - w.end >= 0.15 || (w.end - cur[0].start) > 1.1) flush();
});
flush();
const gHtml = [], gJs = [];
groups.forEach((g, i) => {
  const start = Math.max(0.12, g[0].start - 0.04);
  const nextStart = groups[i + 1] ? Math.max(0.12, groups[i + 1][0].start - 0.04) : DUR;
  const end = Math.min(nextStart, g.at(-1).end + 0.35, DUR - 0.02);
  const id = `c${i}`;
  gHtml.push(`    <div id="${id}" class="clip cap" data-start="${f3(start)}" data-duration="${f3(end - start)}" data-track-index="0"><span class="box">${g.map((w, j) => `<span class="w" id="${id}w${j}">${esc(w.text)}</span>`).join(' ')}</span></div>`);
  g.forEach((w, j) => gJs.push(`  tl.fromTo("#${id}w${j}", {y:6, opacity:0}, {y:0, opacity:1, duration:.08, ease:"power2.out"}, ${f3(start)});`));
});
const captionsComp = `<template>
  <style>
    #root { position:absolute; inset:0; }
    .cap { position:absolute; left:40px; width:900px; top:1176px; text-align:center; font-family:'Inter'; font-weight:800;
           font-size:60px; letter-spacing:-.015em; line-height:1.15; color:#fff; }
    .cap .box { display:inline-block; background:rgba(12,12,14,.82); border-radius:22px; padding:8px 26px 12px; box-shadow:0 6px 20px rgba(0,0,0,.25); }
    .cap .w { display:inline-block; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
${gHtml.join('\n')}
  </div>
  <script>
  const tl = gsap.timeline({ paused: true });
${gJs.join('\n')}
  window.__timelines["captions"] = tl;
  </script>
</template>
`;

// ---------- root ----------
const camJs = shots.map(s => `      tl.set(cams, {scale:${SCALE[s.framing]}, transformOrigin:"${HEAD[s.clip].x}px ${CHIN}px"}, ${f3(s.t)});`).join('\n');
const sfx = [];
KW.forEach((k, i) => sfx.push({ id: `sx-kw${i}`, src: 'whoosh-short.mp3', t: k.t - 0.05, vol: 0.16 }));
PILLS.forEach((g, gi) => g.items.forEach(([, t], j) => sfx.push({ id: `sx-p${gi}${j}`, src: 'pop.mp3', t: t - 0.04, vol: 0.30 })));
sfx.push({ id: 'sx-vcard', src: 'pop.mp3', t: VIDEO_CARD.t, vol: 0.30 });
sfx.push({ id: 'sx-boom', src: 'impact-bass-1.mp3', t: BOOM, vol: 0.55 });
sfx.push({ id: 'sx-dm', src: 'notification.mp3', t: DM.t, vol: 0.30 });
const SFXLEN = { 'whoosh-short.mp3': 0.6, 'pop.mp3': 0.72, 'impact-bass-1.mp3': 2.12, 'notification.mp3': 2.46 };
// lanes: lay sfx out so overlapping ones get the next lane
const laneEnds = [];
const sfxHtml = sfx.sort((a, b) => a.t - b.t).map(s => {
  const len = Math.min(SFXLEN[s.src], DUR - s.t);
  let lane = laneEnds.findIndex(e => e <= s.t); if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
  laneEnds[lane] = s.t + len;
  return `      <audio id="${s.id}" class="clip" src="assets/sfx/${s.src}" data-start="${f3(s.t)}" data-duration="${f3(len)}" data-track-index="${20 + lane}" data-volume="${s.vol}"></audio>`;
}).join('\n');
const MUSIC = fs.existsSync('assets/audio/bed.wav');
const musicHtml = MUSIC ? `      <audio id="music" class="clip" src="assets/audio/bed.wav" data-start="0" data-duration="${DUR}" data-track-index="11" data-volume="1" data-fade-out="0.45"
        data-automation='${fs.readFileSync('assets/audio/bed-lane.json', 'utf8').trim()}'></audio>` : '';

const plateSrc = HAS_MATTE ? 'assets/cutouts/plate.webm' : 'assets/footage/edit.mp4';
const index = `<!doctype html>
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; }
      html, body { margin:0; width:1080px; height:1920px; overflow:hidden; background:#f2f0ec; }
      #root { position:relative; width:100%; height:100%; overflow:hidden; }
      .cam { position:absolute; inset:0; }
      .cam video { position:absolute; left:0; top:0; width:1080px; height:1920px; object-fit:cover; }
      #fill { position:absolute; inset:0; background:#f2f0ec; z-index:0; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920" data-fps="30">
      ${HAS_MATTE ? `<div id="cam-fill" class="cam" style="z-index:0"><video id="base" class="clip" src="assets/footage/edit.mp4" data-start="0" data-duration="${DUR}" data-media-start="0" data-track-index="0" muted playsinline></video></div>` : ''}
      <div id="cam-plate" class="cam" style="z-index:1">
        <video id="plate" class="clip" src="${plateSrc}" data-start="0" data-duration="${DUR}" data-media-start="0" data-track-index="${HAS_MATTE ? 1 : 0}" muted playsinline></video>
      </div>
      <div id="keywords" data-composition-id="keywords" data-composition-src="compositions/keywords.html" data-start="0" data-duration="${DUR}"
           data-track-index="3" data-track-kind="graphics" data-width="1080" data-height="1920" style="position:absolute; inset:0; z-index:2"></div>
${HAS_MATTE ? `      <div id="cam-subj" class="cam" style="z-index:3" data-layout-allow-occlusion>
        <video id="subject" class="clip" src="assets/cutouts/subject.webm" data-start="0" data-duration="${DUR}" data-media-start="0" data-track-index="2" muted playsinline></video>
      </div>` : ''}
      <div id="cards" data-composition-id="cards" data-composition-src="compositions/cards.html" data-start="0" data-duration="${DUR}"
           data-track-index="4" data-track-kind="graphics" data-width="1080" data-height="1920" style="position:absolute; inset:0; z-index:4"></div>
      <div id="captions" data-layout-allow-safe-zone data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${DUR}"
           data-track-index="5" data-track-kind="captions" data-width="1080" data-height="1920" style="position:absolute; inset:0; z-index:5"></div>
      <audio id="voice" class="clip" src="assets/audio/voice.wav" data-start="0" data-duration="${DUR}" data-track-index="10" data-volume="0.81"></audio>
${musicHtml}
${sfxHtml}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      const cams = ["#cam-plate"${HAS_MATTE ? ', "#cam-subj", "#cam-fill"' : ''}];
${camJs}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
// The base mp4 under a hole-cut plate fills the subject hole so a matte gap never shows the page colour.

fs.writeFileSync('index.html', index);
fs.writeFileSync('compositions/keywords.html', keywordsComp);
fs.writeFileSync('compositions/cards.html', cardsComp);
fs.writeFileSync('compositions/captions.html', captionsComp);
fs.writeFileSync('beats.json', JSON.stringify({ shots, keywords: KW, pills: PILLS, videoCard: VIDEO_CARD, dm: DM, boom: BOOM, captions: groups.map(g => g.map(w => w.text).join(' ')) }, null, 1));
console.log(`matte:${HAS_MATTE} music:${MUSIC} shots:${shots.length} keywords:${KW.length} captionGroups:${groups.length} sfx:${sfx.length}`);
console.log(shots.map(s => `${s.t}:${s.framing[0]}`).join(' '));
