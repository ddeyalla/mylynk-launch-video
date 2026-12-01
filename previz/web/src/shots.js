import * as THREE from 'three';
import { POSES, mixPose, clamp, lerp, smooth, easeOut, easeInOut, backOut, range, blinkAt } from './lib.js';

/* ---------------- cast for Zoom tiles ---------------- */
export const CAST = {
  investor: { id: 'investor', label: 'Priya · Investor', wall: '#d9cbb5', props: ['frame', 'plant', 'window'], person: { avatar: 'investor' } },
  board: { id: 'board', label: 'R. Mehta · Board', wall: '#5d6670', props: ['shelf'], person: { avatar: 'board' } },
  c10x: { id: 'c10x', label: 'Rohan', wall: '#7d8a96', props: ['neon'], person: { avatar: 'c10x' } },
  cNotice: { id: 'cNotice', label: 'Ananya', wall: '#e8e1d4', props: ['kitchen'], person: { avatar: 'cNotice' } },
  cCounter: { id: 'cCounter', label: 'Kabir', wall: '#cdb8a5', props: ['bag', 'window'], person: { avatar: 'cCounter' } },
  founder: { id: 'founder', label: 'You', wall: '#d8d0c2', props: ['shelf'], person: { avatar: 'founder' } },
  lynk: { id: 'lynk', label: 'Lynk', wall: '#1b1d2a', props: [], lynk: true },
  lynkStudio: { id: 'lynkStudio', label: 'Lynk', wall: '#f3f2ee', props: [], lynk: true, studio: true },
};

/* ---------------- shot durations (single source of timing) ---------------- */
// Story-time durations at 1x. Playback runs SPEED times faster: shot fns still see story time.
export const SPEED = 1.2;
export const DUR = {
  S01: 2.6, S02: 1.4, S03: 2.5, S04: 1.7, S05: 2.4, S06: 2.7, S07: 4.1,
  S08: 2.4, S09: 2.0, S10: 3.6, S11: 2.0, S12: 1.5,
  S13: 1.7, S14: 3.5,
  S15: 2.8, S16: 1.8, S17: 1.9, S18: 1.8, S19: 2.1,
  S20: 4.3, S21: 2.3, S22: 4.1, S23: 3.2, S24: 3.4, S25: 2.7,
};

/* ---------------- helpers ---------------- */
const fadeIO = (lt, a, b, f = 0.22) => smooth((lt - a) / f) * smooth((b - lt) / f);
function sup(text, lt, { a = 0, b = 99, y = 300, size = 54, f = 0.22, extra = '' } = {}) {
  const o = fadeIO(lt, a, b, f); if (o <= 0) return '';
  const rise = (1 - easeOut((lt - a) / 0.4)) * 14;
  return `<div class="sup" style="top:${y}px;font-size:${size}px;opacity:${o};transform:translateY(${rise}px);${extra}">${text}</div>`;
}
const strike = (s, p) => `<span class="strike" style="--s:${clamp(p)}">${s}</span>`;
export function cssLynk(size, { blink = 0, x = 0, y = 0, extra = '' } = {}) {
  const ey = Math.max(0.1, 1 - blink);
  return `<div class="abs" style="left:${x}px;top:${y}px;width:${size}px;height:${size * 0.92}px;border-radius:50%;background:radial-gradient(circle at 34% 28%, #d7deff 0%, #8a9bfa 30%, #5d70ee 70%, #3a49c9 100%);box-shadow:0 ${size * .12}px ${size * .35}px rgba(70,90,240,.45);${extra}">
    <i class="abs" style="left:${size * .3}px;top:${size * .3}px;width:${size * .11}px;height:${size * .2 * ey}px;margin-top:${size * .1 * (1 - ey)}px;background:#0b0b12;border-radius:50%"></i>
    <i class="abs" style="left:${size * .56}px;top:${size * .3}px;width:${size * .11}px;height:${size * .2 * ey}px;margin-top:${size * .1 * (1 - ey)}px;background:#0b0b12;border-radius:50%"></i></div>`;
}

/* Zoom layouts */
const GAL = (() => { const w = 400, h = 225, g = 12, x0 = 28, y0 = 117; const r = []; for (let i = 0; i < 6; i++) r.push([x0 + (i % 3) * (w + g), y0 + Math.floor(i / 3) * (h + g), w, h]); return r; })();
const GAL_ORDER = ['investor', 'board', 'c10x', 'cNotice', 'cCounter', 'founder'];
const SPK = [90, 44, 1100, 612];
const SELF = [1086, 560, 176, 99];
const scaleRect = ([x, y, w, h], s) => [x + w * (1 - s) / 2, y + h * (1 - s) / 2, w * s, h * s];
const lerpRect = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function zoomChrome(F, tiles, { title = 'Zoom Meeting', note = '' } = {}) {
  let h = `<div class="zbar"><span class="rec">● REC</span>${title}</div>`;
  for (const t of tiles) {
    const [x, y, w, hh] = t.rect;
    h += `<div class="tframe" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px"></div>`;
    if (t.active) h += `<div class="tborder" style="left:${x - 2}px;top:${y - 2}px;width:${w + 4}px;height:${hh + 4}px"></div>`;
    if (t.label && w > 120) h += `<div class="tlabel" style="left:${x + 8}px;top:${y + hh - 30}px">${t.muted ? '🔇 ' : ''}${t.label}</div>`;
  }
  h += `<div class="ztools"><span><i></i>Mute</span><span><i></i>Video</span><span><i></i>Participants</span><span><i></i>Share</span><span><i></i>Record</span><span class="end">End</span></div>`;
  if (note) h += note;
  return h;
}

/* speaker view: one big talking tile + Lynk self-view */
function speaker(F, lt, key, { talk = true, frozen = false, label, extraHTML = '' } = {}) {
  F.clear = '#111';
  F.tile(SPK, CAST[key], frozen ? 0.4 : F.t, { talk: talk && !frozen });
  F.tile(SELF, CAST.lynk, F.t, { blink: blinkAt(lt, 0.5) });
  F.html += zoomChrome(F, [{ rect: SPK, label: label || CAST[key].label, active: talk && !frozen }, { rect: SELF, label: 'Lynk' }]);
  F.html += extraHTML;
}

/* office camera presets */
const C = {
  wide: [[0, 1.45, 2.7], [0, 1.1, -1.8], 40],
  mcu: [[0.05, 1.33, -0.5], [0, 1.24, -1.78], 34],
  board: [[0.25, 1.62, -0.85], [0.25, 1.62, -2.95], 34],
};

/* ---------------- shots (script v6) ---------------- */
const SH = [];
const add = (id, meta, fn) => SH.push({ id, ...meta, fn });
const lynkTalk = (F) => (F.speak.lynk ? F.speak.lynk.env * 0.13 : 0);
const BA = 'A · Cold open', BB = 'B · The turn', BC = 'C · Escalation', BD = 'D · What’s mylynk?', BE = 'E · Lynk explains', BF = 'F · Signature montage', BG = 'G · Callback', BH = 'H · The rise', BI = 'I · End + stinger';

add('S01', { key: 0.9, title: 'Cold open: gallery builds', framing: 'Zoom gallery, screen', action: 'Six tiles pop in, Lynk self-view blinks, title super', method: 'UI + COMP', beat: BA }, (lt, d, F) => {
  F.clear = '#111';
  GAL_ORDER.forEach((k, i) => { const s = backOut(range(lt, i * 0.1, i * 0.1 + 0.35)); if (s > 0.01) F.tile(scaleRect(GAL[i], s), CAST[k], F.t, { talk: true }); });
  const ls = backOut(range(lt, 0.7, 1.0)); if (ls > 0.01) F.tile(scaleRect(SELF, ls), CAST.lynk, F.t, { blink: blinkAt(lt, 1.15) });
  F.html += zoomChrome(F, GAL_ORDER.map((k, i) => ({ rect: GAL[i], label: lt > i * 0.1 + 0.3 ? CAST[k].label : '' })));
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,${0.45 * fadeIO(lt, 0.1, d + 1)})"></div>`;
  F.html += sup('There’s a lot you hear <span class="acc">after you raise.</span>', lt, { a: 0.2, y: 318, size: 60 });
});
add('S02', { title: '“Congrats on the round!”', framing: 'Zoom speaker view', action: 'Investor beams', method: 'GEN (webcam)', beat: BA }, (lt, d, F) => speaker(F, lt, 'investor'));
add('S03', { title: '“We need ten engineers by March.”', framing: 'Zoom speaker view', action: 'Board member, unsmiling, suit', method: 'GEN (webcam)', beat: BA }, (lt, d, F) => speaker(F, lt, 'board'));
add('S04', { title: '“I’m basically a 10x.”', framing: 'Zoom speaker view', action: 'Cocky candidate under neon, gaming chair', method: 'GEN (webcam)', beat: BA }, (lt, d, F) => speaker(F, lt, 'c10x'));
add('S05', { title: '“Ninety days notice.”', framing: 'Zoom speaker view', action: 'Candidate in a home kitchen', method: 'GEN (webcam)', beat: BA }, (lt, d, F) => speaker(F, lt, 'cNotice'));
add('S06', { title: '“…my counter-offer.”', framing: 'Zoom speaker view', action: 'Candidate with a packed bag', method: 'GEN (webcam)', beat: BA }, (lt, d, F) => speaker(F, lt, 'cCounter'));
add('S07', { key: 0.85, title: 'Collapse to the founder', framing: 'Zoom gallery → founder tile', action: 'Gallery collapses to the founder; line to the lens', method: 'GEN (webcam)', beat: BB }, (lt, d, F) => {
  F.clear = '#111';
  const k = easeInOut(range(lt, 0.5, 1.2));
  if (k < 1) GAL_ORDER.forEach((key, i) => { if (key !== 'founder') { const s = 1 - easeInOut(range(lt, 0.3, 0.7)); if (s > 0.02) F.tile(scaleRect(GAL[i], s), CAST[key], 0.4, { talk: false }); } });
  const r = lerpRect(GAL[5], SPK, k);
  F.tile(r, CAST.founder, F.t, { talk: lt > 2.4, still: lt < 2.4 });
  F.html += zoomChrome(F, [{ rect: r, label: 'You', active: lt > 2.4 }]);
  F.html += sup('“I just need the right people.”', lt, { a: 2.45, y: 560, size: 44 });
});
add('S08', { key: 0.9, title: '“Some founders drown in resumes.”', framing: 'W, black void, slow push', action: 'Founder buried by falling resumes', method: 'GEN / COMP', beat: BC }, (lt, d, F) => {
  const V = F.V; V.founder.root.position.set(0, 0, 0); V.founder.pose(mixPose(POSES.stand, POSES.shrug, smooth(range(lt, 0.3, 0.9)))); V.update(lt * 1.15);
  V.spot.target.position.set(0, 0.8, 0);
  F.cam([0, 1.5, lerp(3.6, 3.0, lt / d)], [0, 1.0, 0], 38); F.render('void');
  F.grade = 'teal';
});
add('S09', { key: 0.9, title: '“Some take forty calls a week.”', framing: 'Zoom grid, screen', action: 'Founder tile shrinks as the grid splits 4 → 16 → 64', method: 'UI + COMP', beat: BC }, (lt, d, F) => {
  F.clear = '#111';
  const lvl = lt < 0.6 ? 2 : lt < 1.25 ? 4 : 8;
  const W0 = 1240, H0 = 640, x0 = 20, y0 = 40, g = 4, tw = (W0 - g * (lvl - 1)) / lvl, th = (H0 - g * (lvl - 1)) / lvl;
  const pool = ['investor', 'board', 'c10x', 'cNotice', 'cCounter'];
  const tiles = [];
  for (let i = 0; i < lvl * lvl; i++) {
    const r = [x0 + (i % lvl) * (tw + g), y0 + Math.floor(i / lvl) * (th + g), tw, th];
    const key = i === 0 ? 'founder' : pool[(i * 7) % pool.length];
    F.tile(r, CAST[key], F.t + i * 0.37, { talk: key !== 'founder' && lvl < 8, still: lvl === 8 && i % 3 });
    tiles.push({ rect: r, label: lvl < 8 ? CAST[key].label : '', active: i === 0 });
  }
  F.html += zoomChrome(F, tiles, { title: `Zoom Meeting · ${lvl * lvl} participants` });
});
add('S10', { title: '“Everyone raises for ten. Then stalls at one.”', framing: 'CU whiteboard, slow push', action: 'ARR line toward $10M droops under sticky-note hires, flattens at $1M', method: 'COMP / 2D anim', beat: BC }, (lt, d, F) => {
  const O = F.O; O.founder.root.visible = false; O.chair.visible = false; O.laptop.visible = false;
  F.board({ droop: smooth(range(lt, 1.3, 3.2)), crossed: 0 });
  const p = lt / d; F.cam([0.25, 1.62, lerp(-0.75, -1.05, p)], [0.25, 1.6, -2.95], 34); F.render('office');
  F.grade = 'teal';
});
add('S11', { key: 0.85, title: 'Thesis', framing: 'Hold on the flat line', action: 'Silence. The thesis super.', method: 'COMP', beat: BC }, (lt, d, F) => {
  const O = F.O; O.founder.root.visible = false; O.chair.visible = false; O.laptop.visible = false; F.board({ droop: 1, crossed: 0 });
  F.cam([0.25, 1.62, -1.05], [0.25, 1.6, -2.95], 34); F.render('office'); F.grade = 'teal';
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,.55)"></div>`;
  F.html += sup('You fall to the level<br>of <span class="acc">your team.</span>', lt, { a: 0.15, y: 250, size: 62 });
});
add('S12', { title: '“Okay. Enough of this.”', framing: 'MCU frontal', action: 'Founder sits up, shuts the laptop lid halfway', method: 'GEN', beat: BC }, (lt, d, F) => {
  const O = F.O; O.founder.pose(mixPose(POSES.headInHands, POSES.sit, easeOut(range(lt, 0, 0.5))));
  O.hinge.rotation.x = lerp(0.28, 1.0, easeInOut(range(lt, 0.7, 1.1)));
  F.cam(...C.mcu); F.render('office');
});
add('S13', { key: 0.75, title: 'Lynk drops in', framing: 'CU, desk level', action: 'Lynk drops onto the desk, squashes, blinks up at the founder', method: '3D + plate', beat: BD }, (lt, d, F) => {
  const O = F.O; O.founder.pose({ ...POSES.sit, headRx: 0.35, neckRx: 0.1 });
  const L = O.lynk; L.group.visible = true;
  const fall = range(lt, 0, 0.45); const y = 0.765 + (1 - fall * fall) * 0.9;
  const bounce = lt > 0.45 ? Math.abs(Math.sin(range(lt, 0.45, 0.9) * Math.PI)) * 0.06 * (1 - range(lt, 0.45, 0.9)) : 0;
  L.group.position.set(0.24, y + bounce, -1.12);
  const sq = lt > 0.42 && lt < 0.75 ? Math.sin(range(lt, 0.42, 0.75) * Math.PI) * 0.7 : 0;
  L.set({ squash: sq, blink: blinkAt(lt, 1.0) + blinkAt(lt, 1.3), look: lt > 0.9 ? [0, 1] : [0, 0] });
  F.cam([0.15, 0.92, -0.45], [0.15, 0.88, -1.2], 36); F.render('office');
});
add('S14', { title: '“What’s mylynk? I’ll let Lynk answer.”', framing: 'OTS from behind Lynk, on founder', action: 'Founder squints at the blob', method: 'GEN', beat: BD }, (lt, d, F) => {
  const O = F.O; O.founder.pose(POSES.squint); const L = O.lynk; L.group.visible = true; L.group.position.set(0.24, 0.765, -1.12); L.group.rotation.y = Math.PI;
  L.set({ blink: blinkAt(lt, 1.6) + blinkAt(lt, 3.6) });
  F.cam([0.5, 1.02, lerp(-0.62, -0.75, lt / d)], [0.05, 1.12, -1.78], 42); F.render('office');
});
add('S15', { key: 0.6, title: 'Lynk, the presenter', framing: 'White studio, MS', action: 'Lynk centred in a white cyc, talking to camera', method: '3D', beat: BE }, (lt, d, F) => {
  F.clear = '#f3f2ee';
  F.tile([0, 0, 1280, 720], CAST.lynkStudio, F.t, { blink: blinkAt(lt, 1.9), squash: lynkTalk(F) });
  F.html += `<div class="abs" style="left:64px;top:600px;font:600 20px Inter;color:#1b1d2a">Lynk</div><div class="abs" style="left:64px;top:628px;font:500 15px Inter;color:#6b6a66">AI recruiter · mylynk.ai</div>`;
  F.html += sup('“Tell me who you need.<br>I’ll call every candidate.”', lt, { a: 0.15, y: 70, size: 40, extra: 'color:#1b1d2a;text-shadow:none' });
});
add('S16', { key: 0.5, title: 'Lynk calls the 10x', framing: 'Split screen: Lynk | candidate', action: 'Lynk asks about the outage on his resume', method: 'UI + GEN', beat: BE }, (lt, d, F) => {
  F.clear = '#0d0d10';
  F.tile([0, 0, 640, 720], CAST.lynk, F.t, { blink: blinkAt(lt, 1.4), squash: lynkTalk(F) });
  F.tile([644, 0, 636, 720], CAST.c10x, F.t, { still: true });
  let h = `<div class="abs" style="left:638px;top:0;width:6px;height:720px;background:#0d0d10"></div>`;
  for (let i = 0; i < 28; i++) { const a = lt < 1.6 ? Math.abs(Math.sin(lt * 11 + i * 0.7)) * 50 + 6 : 6; h += `<div class="abs" style="left:${180 + i * 10}px;top:${560 - a / 2}px;width:5px;height:${a}px;border-radius:3px;background:#6E9BFF"></div>`; }
  h += `<div class="tlabel" style="left:20px;top:672px">Lynk · interviewing</div><div class="tlabel" style="left:664px;top:672px">${CAST.c10x.label}</div>`;
  h += `<div class="bubble bub-l" style="left:80px;top:90px;opacity:${range(lt, 0.15, 0.35)}">“Walk me through the outage you fixed.”</div>`;
  F.html += h;
});
add('S17', { key: 0.7, title: '“The… which outage?”', framing: 'Zoom speaker view', action: 'The 10x freezes; tiny sweat, no answer', method: 'GEN (webcam)', beat: BE }, (lt, d, F) => speaker(F, lt, 'c10x', {
  talk: lt > 1.0, extraHTML: sup('“The… <i>which</i> outage?”', lt, { a: 0.1, y: 575, size: 40 }) }));
add('S18', { title: '“Wait. You called them?”', framing: 'MCU frontal, Lynk in foreground', action: 'Founder leans in; Lynk blinks', method: 'GEN', beat: BE }, (lt, d, F) => {
  const O = F.O; O.founder.pose(mixPose(POSES.sit, POSES.leanIn, easeOut(range(lt, 0, 0.5))));
  const L = O.lynk; L.group.visible = true; L.group.position.set(0.24, 0.765, -1.12); L.group.rotation.y = Math.PI * 0.85; L.set({ blink: blinkAt(lt, 1.0) });
  F.cam([0.2, 1.2, -0.6], [0.02, 1.15, -1.7], 36); F.render('office');
});
add('S19', { key: 0.97, title: 'The report writes itself', framing: 'Screen, report card', action: 'Claim → What held up (red) → Still open', method: 'UI', beat: BE }, (lt, d, F) => {
  const typed = (s, a, b) => s.slice(0, Math.round(s.length * range(lt, a, b)));
  F.html += `<div class="app"></div>
  <div class="card" style="left:210px;top:90px;width:860px;height:540px;padding:34px 40px;box-sizing:border-box">
   ${cssLynk(46, { x: 770, y: 26, blink: blinkAt(lt, 1.7) })}
   <div class="label">INTERVIEW REPORT</div><div style="font:600 30px 'Source Serif 4';margin:8px 0 22px">Rohan · Backend Engineer</div>
   <div class="row"><b>Claim</b><span>${typed('“I’m basically a 10x.” Led the payments outage fix.', 0.05, 0.55)}</span></div>
   <div class="row"><b>What held up</b><span class="no">${lt > 0.65 ? '✗ ' : ''}${typed('No. Couldn’t name the outage on his own resume.', 0.65, 1.4)}</span></div>
   <div class="row"><b>Still open</b><span style="color:#e9c46a">${typed('Nothing worth a second call.', 1.5, 1.9)}</span></div>
  </div>`;
});
const STAMPS = [
  ['resume', 'Resume', '“Ex-unicorn. Scaled to 10M users.”', 0],
  ['wa', 'WhatsApp · Referral', 'Bhai, my cousin is a rockstar dev. Hire him.', 0],
  ['li', 'LinkedIn', 'Owned on-call for UPI payments, 3 yrs', 1],
  ['mail', 'Intro email', '“The best engineer I’ve ever worked with.”', 0],
  ['zoom', 'Zoom · Final round', 'Shipped billing 0 → 1, solo', 1],
  ['resume', 'Resume', '“Built payments infra at 2 startups.”', 1],
];
const stampTimes = (() => { let t0 = 0.05, iv = 0.85; return STAMPS.map(() => { const r = t0; t0 += iv; iv = Math.max(0.42, iv * 0.82); return r; }); })();
function stampCard(kind, title, body) {
  const head = { resume: '#f6f4ee', wa: '#e7ffdb', li: '#ffffff', mail: '#ffffff', zoom: '#1f2026' }[kind];
  const ink = kind === 'zoom' ? '#eee' : '#222';
  const badge = { resume: '📄', wa: '💬', li: 'in', mail: '✉︎', zoom: '◉' }[kind];
  return `<div style="font:700 13px Inter;letter-spacing:.06em;text-transform:uppercase;color:${kind === 'zoom' ? '#8d8a82' : '#777'};margin-bottom:18px">${badge} ${title}</div>
    <div style="font:600 30px/1.3 Inter;color:${ink}">${body}</div>
    <div class="ln" style="width:72%;margin-top:40px"></div><div class="ln" style="width:55%"></div><div class="ln" style="width:64%"></div>`
    .replace(/^/, `<!--${head}-->`);
}
add('S20', { key: 0.55, title: 'Signature montage: the stamp', framing: 'Screen, cards slide past', action: 'Held up ✓ / ✗ stamps land on a resume, a referral, LinkedIn, an intro email, a Zoom tile; accelerating', method: 'UI', beat: BF }, (lt, d, F) => {
  let h = `<div class="app" style="background:#131311"></div>`;
  STAMPS.forEach(([kind, title, body, ok], i) => {
    const a = stampTimes[i], nxt = stampTimes[i + 1] ?? 99;
    if (lt < a || lt > nxt + 0.5) return;
    const inP = easeOut(range(lt, a, a + 0.14)); const out = i < STAMPS.length - 1 ? easeInOut(range(lt, nxt, nxt + 0.2)) : 0;
    const x = 360 + (1 - inP) * 760 - out * 60; const rot = (i % 2 ? 2 : -2) - out * 4;
    const bg = { resume: '#f6f4ee', wa: '#e7ffdb', li: '#ffffff', mail: '#ffffff', zoom: '#1f2026' }[kind];
    h += `<div class="resume" style="left:${x}px;top:130px;width:560px;height:460px;background:${bg};transform:rotate(${rot}deg) scale(${1 - out * 0.06});opacity:${1 - out * 0.6};z-index:${i}">${stampCard(kind, title, body)}`;
    const sp = range(lt, a + 0.14, a + 0.26);
    if (sp > 0) { const s = lerp(2.4, 1, backOut(sp)); const col = ok ? '#22a35a' : '#e03b3b';
      h += `<div class="stamp" style="left:150px;top:300px;color:${col};border-color:${col};transform:rotate(-12deg) scale(${s});opacity:${clamp(sp * 3)};background:rgba(255,255,255,.7)">${ok ? '✓ Held up' : '✗ Didn’t hold up'}</div>`; }
    h += `</div>`;
  });
  F.html += h;
});
add('S21', { title: 'Callback: “Ten engineers by March?”', framing: 'Zoom speaker view (same tile as S03)', action: 'The board member is back, same frown, same question', method: 'GEN (webcam)', beat: BG }, (lt, d, F) => {
  F.expr = { board: { AK_01_BrowDownLeft: 0.45, AK_02_BrowDownRight: 0.45, AK_36_MouthPressLeft: 0.3, AK_37_MouthPressRight: 0.3 } };
  speaker(F, lt, 'board');
});
add('S22', { key: 0.85, title: '“Eight. In February. Two still on calls.”', framing: 'Zoom speaker view, founder', action: 'Founder, relaxed, half-smile; the answer is honest down to what is still open', method: 'GEN (webcam)', beat: BG }, (lt, d, F) => {
  F.expr = { founder: { AK_44_MouthSmileLeft: 0.35, AK_45_MouthSmileRight: 0.28, AK_07_CheekSquintLeft: 0.2, AK_08_CheekSquintRight: 0.15 } };
  speaker(F, lt, 'founder', { label: 'You', extraHTML: sup('“Eight. In February.<br><span class="acc">Two still on calls.</span>”', lt, { a: 0.15, y: 540, size: 40 }) });
});
add('S23', { key: 0.9, title: 'The line rises', framing: 'CU whiteboard, slow pull-out', action: 'The ARR line lifts off $1M and climbs to $10M; the sticky-note hires hold; the team list fills in', method: 'COMP / 2D anim', beat: BH }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); O.founder.root.visible = false; O.chair.visible = false; O.laptop.visible = false;
  F.board({ droop: 1, recover: easeInOut(range(lt, 0.15, 1.9)), crossed: range(lt, 1.2, 1.6), listHires: lt > 1.7 });
  const p = lt / d; F.cam([0.25, 1.62, lerp(-1.05, -0.7, easeOut(p))], [0.25, 1.6, -2.95], 34); F.render('office'); F.grade = 'warm';
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,${0.45 * smooth(range(lt, 1.9, 2.3))})"></div>`;
  F.html += sup('Now you rise to the level<br>of <span class="acc">yours.</span>', lt, { a: 2.0, y: 250, size: 62 });
});
function endCard(lt, d, F) {
  const O = F.O; O.setLight('warm'); F.board({ droop: 0, crossed: 1, listHires: true }); O.founder.pose(POSES.type);
  const L = O.lynk; L.group.visible = true; L.group.position.set(0.3, 0.765, -1.0); L.group.rotation.y = 0; L.set({ blink: blinkAt(lt, 2.2) });
  F.cam([0, 1.45, lerp(2.7, 2.45, Math.min(1, lt / 6))], [0, 1.1, -1.8], 40); F.render('office'); F.grade = 'warm';
  const o = smooth(range(lt, 0.2, 0.8));
  F.html += `<div class="abs" style="inset:0;background:linear-gradient(180deg,rgba(19,19,17,${0.82 * o}) 0%,rgba(19,19,17,${0.55 * o}) 60%,rgba(19,19,17,${0.2 * o}) 100%)"></div>
   <img src="./assets/Logo_mylynkai.png" class="abs" style="left:440px;top:${150 + (1 - o) * 10}px;width:400px;opacity:${o}">
   <div class="sup" style="top:320px;font-size:54px;opacity:${smooth(range(lt, 0.6, 1.1))}">Hire what <span class="acc">holds up.</span></div>
   <div class="abs" style="left:0;width:1280px;top:410px;text-align:center;font:500 22px Inter;color:#cfcbc2;opacity:${smooth(range(lt, 0.9, 1.3))}">Tell Lynk who you need.</div>
   <div class="abs" style="left:560px;top:458px;width:160px;text-align:center;padding:8px 0;border-radius:999px;background:#2563EB;font:600 18px Inter;opacity:${smooth(range(lt, 1.1, 1.5))}">mylynk.ai</div>`;
}
add('S24', { key: 0.9, title: 'End card', framing: 'W, slow push', action: 'Founder at work under the risen line; wordmark, tagline, call to action', method: 'GEN + COMP', beat: BI }, (lt, d, F) => endCard(lt, d, F));
add('S25', { key: 0.75, title: 'Stinger: “Hey… can I redo that call?”', framing: 'End card + Zoom tile pops in', action: 'The 10x pops up over the end card asking for a retake; Lynk blinks; cut to black', method: 'GEN (webcam) + COMP', beat: BI }, (lt, d, F) => {
  endCard(lt + DUR.S24, d, F);
  const s = backOut(range(lt, 0.0, 0.3)); const R = [880, 486, 360, 203];
  F.expr = { c10x: { AK_03_BrowInnerUp: 0.55, AK_44_MouthSmileLeft: 0.25, AK_45_MouthSmileRight: 0.1 } };
  if (s > 0.01) F.tile(scaleRect(R, s), CAST.c10x, F.t, { talk: lt > 0.15 && lt < 2.2, dist: 0.85 });
  if (s > 0.6) F.html += `<div class="tframe" style="left:${R[0]}px;top:${R[1]}px;width:${R[2]}px;height:${R[3]}px"></div><div class="tlabel" style="left:${R[0] + 8}px;top:${R[1] + R[3] - 30}px">${CAST.c10x.label}</div>`;
  F.html += sup('“Hey… can I <span class="acc">redo</span> that call?”', lt, { a: 0.2, y: 600, size: 34 });
  F.html += `<div class="abs" style="inset:0;background:#000;opacity:${smooth(range(lt, d - 0.25, d))}"></div>`;
});

/* ---------------- timeline ---------------- */
let cur = 0;
export const SHOTS = SH.map((s) => { const d = DUR[s.id] / SPEED; const o = { ...s, start: cur, end: cur + d, dur: d }; cur += d; return o; });
export const TOTAL = cur;
const at = (id, off) => SHOTS.find((s) => s.id === id).start + off / SPEED;  // off in story seconds

/* voice cues: [lineId, shot, offset, speaker, text] */
export const CUES = [
  ['L01', 'S01', 0.2, 'VO', 'There’s a lot you hear after you raise.'],
  ['L02', 'S02', 0.05, 'PRIYA', 'Congrats on the round!'],
  ['L03', 'S03', 0.05, 'MR MEHTA', 'We need ten engineers by March.'],
  ['L04', 'S04', 0.05, 'ROHAN', 'I’m basically a 10x.'],
  ['L05', 'S05', 0.05, 'ANANYA', 'Ninety days notice. Buyout’s on you?'],
  ['L06', 'S06', 0.05, 'KABIR', 'Let me check with my counter-offer.'],
  ['L07', 'S07', 0.1, 'VO', 'But there’s one thing every founder says.'],
  ['L08', 'S07', 2.4, 'FOUNDER', 'I just need the right people.'],
  ['L09', 'S08', 0.1, 'VO', 'Some founders drown in resumes.'],
  ['L10', 'S09', 0.1, 'VO', 'Some take forty calls a week.'],
  ['L11', 'S10', 0.15, 'VO', 'Everyone raises for ten. Then stalls at one.'],
  ['L12', 'S12', 0.1, 'FOUNDER', 'Okay. Enough of this.'],
  ['L13', 'S13', 0.15, 'VO', 'That’s why there’s mylynk.'],
  ['L14', 'S14', 0.1, 'VO', 'Now you might ask, what’s mylynk? I’ll let Lynk answer.'],
  ['L15', 'S15', 0.1, 'LYNK', 'Tell me who you need. I’ll call every candidate.'],
  ['L16', 'S16', 0.1, 'LYNK', 'Walk me through the outage you fixed.'],
  ['L17', 'S17', 0.05, 'ROHAN', 'The… which outage?'],
  ['L18', 'S18', 0.05, 'FOUNDER', 'Wait. You called them?'],
  ['L19', 'S19', 0.5, 'LYNK', 'Then I write down what held up.'],
  ['L20', 'S20', 0.2, 'VO', 'Resumes. Referrals. Intros. Checked.'],
  ['L24', 'S21', 0.1, 'MR MEHTA', 'Ten engineers by March?'],
  ['L25', 'S22', 0.1, 'FOUNDER', 'Eight. In February. Two still on calls.'],
  ['L23', 'S24', 0.6, 'VO', 'mylynk. Hire what holds up.'],
  ['L26', 'S25', 0.2, 'ROHAN', 'Hey… can I redo that call?'],
].map(([id, shot, off, who, text]) => ({ id, shot, start: at(shot, off), who, text }));

/* SFX cues */
export const SFX = [
  { sfx: 'blip', start: at('S01', 1.15) }, { sfx: 'blip', start: at('S13', 1.0) }, { sfx: 'blip', start: at('S18', 1.0) },
  { sfx: 'blip', start: at('S24', 2.2) }, { sfx: 'blip', start: at('S25', 0.05) },
  ...stampTimes.map((r) => ({ sfx: 'stamp', start: at('S20', r + 0.14) })),
];
