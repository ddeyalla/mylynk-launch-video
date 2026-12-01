import * as THREE from 'three';
import { POSES, mixPose, clamp, lerp, smooth, easeOut, easeInOut, backOut, range, blinkAt } from './lib.js';

/* ---------------- cast for Zoom tiles ---------------- */
export const CAST = {
  investor: { id: 'investor', label: 'Priya · Investor', wall: '#d9cbb5', props: ['frame', 'plant', 'window'], person: { shirt: '#c0563f', skin: '#a7765a', hair: '#1a120d', hairStyle: 'long', longSleeve: true } },
  c10x: { id: 'c10x', label: 'Rohan', wall: '#7d8a96', props: ['shelf'], person: { shirt: '#222222', skin: '#8f5f45', hair: '#120d0a', sunglasses: true } },
  cNotice: { id: 'cNotice', label: 'Ananya', wall: '#e8e1d4', props: ['kitchen'], person: { shirt: '#e3b04b', skin: '#9c6a4b', hair: '#1c140f', hairStyle: 'bun' } },
  cLead: { id: 'cLead', label: 'Dev', wall: '#b9c4b0', props: ['plant', 'frame'], person: { shirt: '#e9e6df', skin: '#7e5338', hair: '#151010', glasses: true, beard: true } },
  cCounter: { id: 'cCounter', label: 'Kabir', wall: '#cdb8a5', props: ['bag', 'window'], person: { shirt: '#3c6e71', skin: '#a06d50', hair: '#1a1410' } },
  founder: { id: 'founder', label: 'You', wall: '#d8d0c2', props: ['shelf'], person: { shirt: '#5c7396', skin: '#9b6a4c', hair: '#15100c' } },
  meera: { id: 'meera', label: 'Meera · Senior Platform Engineer', wall: '#d7d2c8', props: ['plant', 'window'], person: { shirt: '#335c81', skin: '#94613f', hair: '#17110d', hairStyle: 'long', glasses: true } },
  lynk: { id: 'lynk', label: 'Lynk', wall: '#1b1d2a', props: [], lynk: true },
};

/* ---------------- shot durations (single source of timing) ---------------- */
export const DUR = {
  S01: 1.5, S02: 1.5, S03: 1.6, S04: 1.6, S05: 2.8, S06: 2.0, S07: 2.25, S08: 4.1,
  S09: 1.6, S10: 2.15, S11: 1.7, S12: 1.7, S13: 1.8, S14: 4.9, S15: 3.1, S16: 2.8,
  S17: 2.9, S18: 2.8, S19: 2.0, S20: 1.9, S21: 2.9, S22: 2.0, S23: 1.45, S24: 2.8,
  S25: 3.4, S26: 1.1, S27: 2.2, S28: 1.7, S29: 1.5, S30: 2.9, S31: 1.9, S32: 3.3,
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
const GAL_ORDER = ['investor', 'c10x', 'cNotice', 'cLead', 'cCounter', 'founder'];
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

/* ---------------- shots ---------------- */
const SH = [];
const add = (id, meta, fn) => SH.push({ id, ...meta, fn });

add('S01', { key: 0.92, title: 'Cold open: gallery builds', framing: 'Zoom gallery, screen', action: 'Six tiles pop in, Lynk self-view blinks, title super', method: 'UI + COMP', beat: '1 · Cold open' }, (lt, d, F) => {
  F.clear = '#111';
  GAL_ORDER.forEach((k, i) => { const s = backOut(range(lt, i * 0.1, i * 0.1 + 0.35)); if (s > 0.01) F.tile(scaleRect(GAL[i], s), CAST[k], F.t, { talk: true }); });
  const ls = backOut(range(lt, 0.7, 1.0)); if (ls > 0.01) F.tile(scaleRect(SELF, ls), CAST.lynk, F.t, { blink: blinkAt(lt, 1.15) });
  F.html += zoomChrome(F, GAL_ORDER.map((k, i) => ({ rect: GAL[i], label: lt > i * 0.1 + 0.3 ? CAST[k].label : '' })));
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,${0.45 * fadeIO(lt, 0.1, d + 1)})"></div>`;
  F.html += sup('Things you hear <span class="acc">after you raise.</span>', lt, { a: 0.15, y: 318, size: 62 });
});
add('S02', { title: 'Investor: congrats', framing: 'Zoom speaker view', action: 'Investor beams', method: 'GEN (webcam)', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'investor'));
add('S03', { key: 0.8, title: 'Investor: the hiring plan', framing: 'Zoom speaker view', action: 'Same investor, smile freezes mid-sentence', method: 'GEN (webcam)', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'investor', { frozen: lt > 0.9, extraHTML: lt > 0.9 ? `<div class="tlabel" style="left:520px;top:60px;background:#e5484d">Your connection is unstable</div>` : '' }));
add('S04', { title: '“I’m basically a 10x.”', framing: 'Zoom speaker view', action: 'Cocky candidate, sunglasses on head', method: 'GEN (webcam)', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'c10x'));
add('S05', { title: '“Can I join in 90 days?”', framing: 'Zoom speaker view', action: 'Candidate in a home kitchen', method: 'GEN (webcam)', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'cNotice'));
add('S06', { key: 0.75, title: '“I was leading the team.”', framing: 'Zoom speaker view', action: 'Calm candidate; super strikes “leading” → interned', method: 'GEN + COMP', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'cLead', {
  extraHTML: sup(`“I was ${strike('leading', range(lt, 0.7, 0.95))} the team.”<span class="small" style="opacity:${range(lt, 0.9, 1.1)}">(interned)</span>`, lt, { a: 0.1, y: 520, size: 40 }) }));
add('S07', { title: '“…after the counter-offer.”', framing: 'Zoom speaker view', action: 'Candidate packing a bag mid-call', method: 'GEN (webcam)', beat: '1 · Cold open' }, (lt, d, F) => speaker(F, lt, 'cCounter'));
add('S08', { key: 0.85, title: 'Collapse to the founder', framing: 'Zoom gallery → founder tile', action: 'Gallery collapses to founder; he says it to the lens', method: 'GEN (webcam)', beat: '2 · The turn' }, (lt, d, F) => {
  F.clear = '#111';
  const k = easeInOut(range(lt, 0.5, 1.2));
  if (k < 1) GAL_ORDER.forEach((key, i) => { if (key !== 'founder') { const s = 1 - easeInOut(range(lt, 0.3, 0.7)); if (s > 0.02) F.tile(scaleRect(GAL[i], s), CAST[key], 0.4, { talk: false }); } });
  const r = lerpRect(GAL[5], SPK, k);
  F.tile(r, CAST.founder, F.t, { talk: lt > 2.35, still: lt < 2.35 });
  F.html += zoomChrome(F, [{ rect: r, label: 'You', active: lt > 2.35 }]);
  F.html += sup('“I just need the right people.”', lt, { a: 2.4, y: 560, size: 44 });
});
add('S09', { title: 'Hundreds of profiles', framing: 'Laptop screen', action: 'Applicant notifications cascade, counter rolls to 400+', method: 'UI', beat: '3 · Pile-up' }, (lt, d, F) => {
  let h = `<div class="abs" style="inset:0;background:linear-gradient(135deg,#2b3a67,#6b4f8a 50%,#d98c6a)"></div>`;
  const names = ['Senior Backend Engineer · 48 new', 'Platform Engineer · 112 new', 'Payments Lead · 73 new', 'Staff Engineer · 96 new', 'Backend (SDE-3) · 141 new', 'DevOps · 58 new'];
  names.forEach((n, i) => { const p = easeOut(range(lt, i * 0.16, i * 0.16 + 0.3)); if (p > 0) h += `<div class="notif" style="right:${30}px;top:${40 + i * 74 - (1 - p) * 30}px;opacity:${p}"><b>Jobs · now</b>New applications: ${n}</div>`; });
  const n = Math.round(lerp(12, 400, easeInOut(range(lt, 0, 1.2))));
  h += `<div class="abs" style="left:110px;top:250px;font:700 120px Inter;color:#fff;text-shadow:0 8px 40px rgba(0,0,0,.4)">${n}${lt > 1.2 ? '+' : ''}</div><div class="abs" style="left:116px;top:390px;font:500 26px Inter;color:#fff;opacity:.85">applications this week</div>`;
  F.html += h;
});
add('S10', { key: 0.9, title: 'Resume avalanche', framing: 'W, black void, slow push', action: 'Founder buried by falling resumes', method: 'GEN / COMP', beat: '3 · Pile-up' }, (lt, d, F) => {
  const V = F.V; V.founder.root.position.set(0, 0, 0); V.founder.pose(mixPose(POSES.stand, POSES.shrug, smooth(range(lt, 0.3, 0.9)))); V.update(lt);
  V.spot.target.position.set(0, 0.8, 0);
  F.cam([0, 1.5, lerp(3.6, 3.0, lt / d)], [0, 1.0, 0], 38); F.render('void');
  F.grade = 'teal';
});
function resumePOV(lt, d, F, claim, note, name, role) {
  const O = F.O; O.setLight('day');
  F.cam([0, 1.3, -1.6], [0, 0.6, -0.9], 50); O.founder.root.visible = false; F.render('office');
  const shake = Math.sin(lt * 9) * 2;
  F.html += `<div class="abs" style="inset:0;background:rgba(20,30,35,.25)"></div>
  <div class="resume" style="left:400px;top:${150 + shake}px;width:480px;height:600px;transform:perspective(900px) rotateX(14deg) rotate(${-2 + shake * 0.3}deg)">
    <h3>${name}</h3><p>${role}</p><div class="ln" style="width:80%"></div><div class="ln" style="width:65%"></div>
    <div class="claim" style="background:rgba(255,214,90,${0.7 * range(lt, 0.3, 0.6)});display:inline-block;padding:2px 6px">• ${claim}</div>
    <div class="ln" style="width:72%"></div><div class="ln" style="width:50%"></div><div class="ln" style="width:68%"></div>
    <div class="abs" style="left:250px;top:150px;font:700 30px Caveat;color:#d33;transform:rotate(-6deg);opacity:${range(lt, 0.9, 1.1)}">${note}</div></div>`;
  F.html += sup(`“${strike(claim, range(lt, 0.8, 1.05))}”<span class="small" style="opacity:${range(lt, 0.95, 1.15)}">(${note})</span>`, lt, { a: 0.1, y: 40, size: 46 });
  F.grade = 'teal';
}
add('S11', { key: 0.85, title: 'Gag: “Led the payments migration”', framing: 'POV over desk, resume in hand', action: 'Claim highlighted, struck: attended the standup', method: 'GEN + COMP', beat: '3 · Pile-up' }, (lt, d, F) => resumePOV(lt, d, F, 'Led the payments migration', 'attended the standup', 'Varun S.', 'Senior Backend Engineer'));
add('S12', { key: 0.85, title: 'Gag: “Ex-unicorn”', framing: 'POV over desk, resume in hand', action: 'Claim struck: 4-month internship', method: 'GEN + COMP', beat: '3 · Pile-up' }, (lt, d, F) => resumePOV(lt, d, F, 'Ex-unicorn', '4-month internship', 'Tanvi R.', 'Product Engineer'));
add('S13', { key: 0.85, title: 'Gag: “Prompt engineer, 8 yrs.”', framing: 'Zoom speaker view', action: 'The 10x candidate again; super deflates claim', method: 'GEN + COMP', beat: '3 · Pile-up' }, (lt, d, F) => speaker(F, lt, 'c10x', {
  extraHTML: sup(`“${strike('Prompt engineer, 8 yrs.', range(lt, 0.7, 0.95))}”<span class="small" style="opacity:${range(lt, 0.9, 1.1)}">(ChatGPT launched in 2022)</span>`, lt, { a: 0.1, y: 470, size: 42 }) }));
add('S14', { title: 'Still no one', framing: 'MCU, slightly high, slow push, evening', action: 'Founder head in hands, paper everywhere', method: 'GEN', beat: '3 · Pile-up' }, (lt, d, F) => {
  const O = F.O; O.setLight('evening'); O.founder.pose(POSES.headInHands); O.hinge.rotation.x = 0.35;
  const p = lt / d; F.cam([lerp(0.55, 0.4, p), lerp(1.5, 1.42, p), lerp(0.0, -0.35, p)], [0, 1.0, -1.72], 36); F.render('office');
  F.grade = 'night';
});
add('S15', { title: 'The line sags', framing: 'CU whiteboard, slow push', action: 'ARR line toward $10M droops under sticky-note hires, flattens at $1M', method: 'COMP / 2D anim', beat: '4 · Thesis' }, (lt, d, F) => {
  const O = F.O; O.founder.root.visible = false; O.chair.visible = false; O.laptop.visible = false; O.setLight('day');
  F.board({ droop: smooth(range(lt, 0.4, 2.6)), crossed: 0 });
  const p = lt / d; F.cam([0.25, 1.62, lerp(-0.75, -1.05, p)], [0.25, 1.6, -2.95], 34); F.render('office');
  F.grade = 'teal';
});
add('S16', { key: 0.85, title: 'Thesis', framing: 'Hold on the flat line', action: 'Silence. Two supers.', method: 'COMP', beat: '4 · Thesis' }, (lt, d, F) => {
  const O = F.O; O.founder.root.visible = false; O.chair.visible = false; O.laptop.visible = false; O.setLight('day'); F.board({ droop: 1, crossed: 0 });
  F.cam([0.25, 1.62, -1.05], [0.25, 1.6, -2.95], 34); F.render('office'); F.grade = 'teal';
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,.55)"></div>`;
  F.html += sup('You don’t rise to your vision.', lt, { a: 0.2, y: 270, size: 56 });
  F.html += sup('You fall to the level of <span class="acc">your team.</span>', lt, { a: 1.2, y: 345, size: 56 });
});
add('S17', { key: 0.85, title: 'Lynk arrives', framing: 'CU, desk level', action: 'Lynk rolls along the desk to the laptop, bounces, blinks up at founder', method: '3D + plate', beat: '5 · What’s mylynk?' }, (lt, d, F) => {
  const O = F.O; O.setLight('day'); O.founder.pose({ ...POSES.sit, headRx: 0.35, neckRx: 0.1 });
  const L = O.lynk; L.group.visible = true;
  const k = easeOut(range(lt, 0, 1.5)); const x = lerp(-0.85, 0.24, k);
  L.group.position.set(x, 0.765, -1.12); L.body.rotation.z = -(x + 0.85) / L.r * 0.9;
  if (lt > 1.5) L.body.rotation.z = -(1.09) / L.r * 0.9;
  const sq = lt > 1.45 && lt < 1.9 ? Math.sin(range(lt, 1.45, 1.9) * Math.PI) * 0.6 : 0;
  L.set({ squash: sq, blink: blinkAt(lt, 2.2) + blinkAt(lt, 2.5), look: lt > 1.9 ? [0, 1] : [0.6, 0] });
  F.cam([0.15, 0.92, -0.45], [0.05, 0.85, -1.2], 36); F.render('office');
});
add('S18', { title: '“…What’s a mylynk?”', framing: 'OTS from behind Lynk, on founder', action: 'Founder squints at the blob', method: 'GEN', beat: '5 · What’s mylynk?' }, (lt, d, F) => {
  const O = F.O; O.founder.pose(POSES.squint); const L = O.lynk; L.group.visible = true; L.group.position.set(0.24, 0.765, -1.12); L.body.rotation.z = 0; L.group.rotation.y = Math.PI;
  L.set({ blink: blinkAt(lt, 1.6) });
  F.cam([0.5, 1.02, -0.62], [0.05, 1.12, -1.78], 42); F.render('office');
});
add('S19', { key: 0.95, title: 'Give Lynk the brief', framing: 'Screen, mylynk app', action: 'Brief pasted; phrases highlight and fly out as chips', method: 'UI', beat: '6 · Demo' }, (lt, d, F) => {
  const hl = range(lt, 0.4, 0.7);
  const H = (s) => `<span class="hl" style="background:rgba(110,155,255,${0.25 * hl})">${s}</span>`;
  let h = `<div class="app"></div>${cssLynk(54, { x: 60, y: 40, blink: blinkAt(lt, 1.4) })}<div class="abs" style="left:130px;top:52px;font:600 24px Inter;color:#6E9BFF">mylynk.ai</div>
  <div class="card" style="left:200px;top:130px;width:880px;height:${lerp(240, 470, smooth(range(lt, 0.8, 1.1)))}px;padding:30px;box-sizing:border-box;overflow:hidden">
   <div class="label">THE BRIEF</div>
   <div style="font:400 25px/1.5 Inter;margin-top:14px;opacity:${range(lt, 0.05, 0.2)}">We're hiring a ${H('senior')} engineer to own our ${H('payments')} infra. ${H('5–8 years')}. Has ${H('owned on-call')}. ${H('Bengaluru or remote')}.</div>
   <div style="border-top:1px solid #2c2c29;margin-top:26px;padding-top:20px"><div class="label" style="color:#8d8a82;margin-bottom:14px">WHAT LYNK PULLED OUT</div>`;
  ['Senior', 'Payments', '5–8 yrs', 'Owned on-call', 'Bengaluru / Remote'].forEach((c, i) => { const p = backOut(range(lt, 0.9 + i * 0.14, 1.2 + i * 0.14)); h += `<span class="chip" style="opacity:${clamp(p)};transform:translateY(${(1 - p) * -60}px) scale(${0.6 + 0.4 * p})">${c}</span>`; });
  F.html += h + '</div></div>';
});
add('S20', { title: 'Lynk asks a follow-up', framing: 'Screen, chat', action: 'Lynk: “Must they have run on-call themselves?” Founder: “Yes.”', method: 'UI', beat: '6 · Demo' }, (lt, d, F) => {
  let h = `<div class="app"></div>`;
  h += cssLynk(48, { x: 250, y: 220, blink: blinkAt(lt, 0.9) });
  const typing = lt < 0.5; const txt = 'Got it. Must they have run on-call themselves?';
  h += `<div class="bubble bub-l" style="left:315px;top:222px">${typing ? '• • •' : txt}</div>`;
  if (lt > 1.1) { const n = Math.round(range(lt, 1.1, 1.3) * 4); h += `<div class="bubble bub-r" style="right:250px;top:330px">${'Yes.'.slice(0, n)}</div>`; }
  F.html += h;
});
add('S21', { title: 'Lynk reads every profile', framing: 'MCU founder behind a glass HUD', action: 'Profiles stream past the founder’s face; counter ticks', method: 'COMP', beat: '6 · Demo' }, (lt, d, F) => {
  const O = F.O; O.setLight('day'); O.founder.pose(POSES.type); O.screenLight.intensity = 0.6;
  F.cam([0.05, 1.33, -0.55], [0, 1.22, -1.78], 34); F.render('office'); F.grade = 'cool';
  let h = '';
  const names = ['Aarav M.', 'Ishita K.', 'Rahul D.', 'Neha P.', 'Karthik S.', 'Zoya A.', 'Vikram R.', 'Sneha G.', 'Arjun B.', 'Meera K.', 'Siddharth N.', 'Pooja T.'];
  names.forEach((n, i) => {
    const x = 1400 - ((lt * 520 + i * 260) % 1900); const row = i % 3;
    h += `<div class="glass" style="left:${x}px;top:${120 + row * 150}px;width:230px;height:110px;padding:14px;box-sizing:border-box;transform:perspective(800px) rotateY(-18deg);opacity:.9">
      <div style="font:600 17px Inter">${n}</div><div style="font:400 13px Inter;opacity:.7;margin-top:4px">Backend · ${3 + (i * 7) % 9} yrs</div>
      <div style="margin-top:12px;height:6px;border-radius:3px;background:linear-gradient(90deg,#6E9BFF ${30 + (i * 23) % 70}%,rgba(255,255,255,.15) 0)"></div></div>`;
  });
  const n = Math.round(lerp(0, 2418, easeOut(range(lt, 0, d)))).toLocaleString('en-IN');
  h += `<div class="glass" style="left:470px;top:560px;width:340px;padding:14px 20px;text-align:center"><div style="font:700 40px Inter">${n}</div><div style="font:500 14px Inter;opacity:.8">profiles read · against your brief</div></div>`;
  F.html += h;
});
add('S22', { key: 0.5, title: 'Lynk interviews on a call', framing: 'Split screen: Lynk | candidate', action: 'Lynk asks; candidate answers', method: 'UI + GEN', beat: '6 · Demo' }, (lt, d, F) => {
  F.clear = '#0d0d10';
  F.tile([0, 0, 640, 720], CAST.lynk, F.t, { blink: blinkAt(lt, 1.2), squash: Math.max(0, Math.sin(lt * 14)) * 0.08 * (lt < 1 ? 1 : 0) });
  F.tile([644, 0, 636, 720], CAST.meera, F.t, { talk: lt > 1.0, still: lt <= 1.0 });
  let h = `<div class="abs" style="left:638px;top:0;width:6px;height:720px;background:#0d0d10"></div>`;
  for (let i = 0; i < 28; i++) { const a = lt < 1 ? Math.abs(Math.sin(lt * 11 + i * 0.7)) * 50 + 6 : 6; h += `<div class="abs" style="left:${180 + i * 10}px;top:${560 - a / 2}px;width:5px;height:${a}px;border-radius:3px;background:#6E9BFF"></div>`; }
  h += `<div class="tlabel" style="left:20px;top:672px">Lynk · interviewing</div><div class="tlabel" style="left:664px;top:672px">${CAST.meera.label}</div>`;
  h += `<div class="bubble bub-l" style="left:120px;top:90px;opacity:${range(lt, 0.15, 0.35)}">“Walk me through the outage.”</div>`;
  F.html += h;
});
add('S23', { title: '“Wait. You called them?”', framing: 'MCU frontal, Lynk in foreground', action: 'Founder leans in; Lynk blinks', method: 'GEN', beat: '6 · Demo' }, (lt, d, F) => {
  const O = F.O; O.founder.pose(mixPose(POSES.sit, POSES.leanIn, easeOut(range(lt, 0, 0.5))));
  const L = O.lynk; L.group.visible = true; L.group.position.set(0.24, 0.765, -1.12); L.group.rotation.y = Math.PI * 0.85; L.set({ blink: blinkAt(lt, 1.1) });
  F.cam([0.2, 1.2, -0.6], [0.02, 1.15, -1.7], 36); F.render('office');
});
add('S24', { key: 0.97, title: 'The report writes itself', framing: 'Screen, report card', action: 'Claim → What held up (green) → Still open', method: 'UI', beat: '6 · Demo' }, (lt, d, F) => {
  const typed = (s, a, b) => s.slice(0, Math.round(s.length * range(lt, a, b)));
  F.html += `<div class="app"></div>
  <div class="card" style="left:210px;top:90px;width:860px;height:540px;padding:34px 40px;box-sizing:border-box">
   ${cssLynk(46, { x: 770, y: 26, blink: blinkAt(lt, 2.3) })}
   <div class="label">INTERVIEW REPORT</div><div style="font:600 30px 'Source Serif 4';margin:8px 0 22px">Meera K. · Senior Platform Engineer</div>
   <div class="row"><b>Claim</b><span>${typed('Scaled payments infra from 0 to 1.', 0.1, 0.7)}</span></div>
   <div class="row"><b>What held up</b><span class="ok">${lt > 0.9 ? '✓ ' : ''}${typed('Yes. Walked us through the outage, minute by minute.', 0.9, 1.9)}</span></div>
   <div class="row"><b>Still open</b><span style="color:#e9c46a">${typed('Wants to see your roadmap.', 2.0, 2.5)}</span></div>
  </div>`;
});
const STAMPS = [['10x engineer', 0], ['Ex-unicorn', 0], ['Scaled to 10M users', 0], ['Owned on-call', 1], ['Rust expert', 0], ['Shipped 0→1', 1], ['Led a team of 8', 1], ['Growth hacker', 0], ['Built payments infra', 1]];
add('S25', { key: 0.5, title: 'Signature montage: the stamp', framing: 'Screen, resumes slide past', action: 'Held up ✓ / Didn’t hold up ✗ stamps, accelerating', method: 'UI', beat: '7 · Stamp montage' }, (lt, d, F) => {
  let h = `<div class="app" style="background:#131311"></div>`;
  let t0 = 0, iv = 0.55; const times = STAMPS.map(() => { const r = t0; t0 += iv; iv = Math.max(0.26, iv * 0.84); return r; });
  STAMPS.forEach(([claim, ok], i) => {
    const a = times[i], nxt = times[i + 1] ?? 99;
    if (lt < a) return;
    const inP = easeOut(range(lt, a, a + 0.14)); const out = i < STAMPS.length - 1 ? easeInOut(range(lt, nxt, nxt + 0.2)) : 0;
    const x = 400 + (1 - inP) * 700 - out * 60; const rot = (i % 2 ? 2 : -2) - out * 4; const op = 1 - out * 0.6;
    if (lt > nxt + 0.6) return;
    h += `<div class="resume" style="left:${x}px;top:100px;width:480px;height:540px;transform:rotate(${rot}deg) scale(${1 - out * 0.06});opacity:${op};z-index:${i}">
      <h3>Candidate ${String(i + 1).padStart(2, '0')}</h3><p>Resume</p><div class="ln" style="width:70%"></div><div class="ln" style="width:55%"></div>
      <div class="claim" style="font-size:24px;margin:26px 0">“${claim}”</div><div class="ln" style="width:75%"></div><div class="ln" style="width:60%"></div><div class="ln" style="width:66%"></div>`;
    const sp = range(lt, a + 0.12, a + 0.24);
    if (sp > 0) { const s = lerp(2.4, 1, backOut(sp)); const col = ok ? '#22a35a' : '#e03b3b';
      h += `<div class="stamp" style="left:90px;top:300px;color:${col};border-color:${col};transform:rotate(-12deg) scale(${s});opacity:${clamp(sp * 3)};background:rgba(255,255,255,.6)">${ok ? '✓ Held up' : '✗ Didn’t hold up'}</div>`; }
    h += `</div>`;
  });
  F.html += h;
});
add('S26', { key: 0.9, title: '3 ready', framing: 'Screen', action: 'Three ✓ cards fan out as the shortlist', method: 'UI', beat: '7 · Stamp montage' }, (lt, d, F) => {
  let h = `<div class="app"></div>${cssLynk(50, { x: 615, y: 70, blink: blinkAt(lt, 0.7) })}<div class="abs" style="left:0;right:0;top:140px;text-align:center;font:600 italic 54px 'Source Serif 4'">3 ready.</div>`;
  [['Meera K.', 'Senior Platform Engineer', 'High match'], ['Arjun B.', 'Payments Engineer', 'High match'], ['Kavya S.', 'Backend Engineer', 'Worth a call']].forEach(([n, r, m], i) => {
    const p = backOut(range(lt, 0.05 + i * 0.1, 0.4 + i * 0.1)); const rot = (i - 1) * 7 * p; const x = 640 - 150 + (i - 1) * 260 * p;
    h += `<div class="card" style="left:${x}px;top:260px;width:300px;height:220px;padding:24px;box-sizing:border-box;transform:rotate(${rot}deg);opacity:${clamp(p)}">
      <div style="font:600 22px Inter">${n}</div><div style="font:400 15px Inter;color:#aaa;margin-top:4px">${r}</div>
      <div style="margin-top:20px;display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(95,211,141,.15);color:#5fd38d;font:600 14px Inter">✓ Held up · ${m}</div></div>`;
  });
  F.html += h;
});
add('S27', { key: 0.6, title: 'Meet the ones who hold up', framing: 'M, warm grade, two-shot', action: 'Founder shakes a finalist’s hand; chips float', method: 'GEN + COMP', beat: '8 · Payoff' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); O.chair.visible = true;
  const f = O.founder; f.root.position.set(-0.42, 0, 0.35); f.root.rotation.y = Math.PI / 2; f.pose(mixPose(POSES.stand, POSES.handshake, easeOut(range(lt, 0.2, 0.8))));
  const g = O.guest; g.root.visible = true; g.root.position.set(0.42, 0, 0.35); g.root.rotation.y = -Math.PI / 2; g.pose(mixPose(POSES.stand, POSES.handshake, easeOut(range(lt, 0.2, 0.8))));
  F.cam([0.2, 1.45, 3.3], [0, 1.3, 0.35], 32); F.render('office'); F.grade = 'warm';
  const hp = F.project([0.42, 1.95, 0.35]);
  [['Owned on-call', -40, 0.3], ['Ex-founder', 30, 0.55], ['Shipped 0→1', -10, 0.8]].forEach(([c, dx, a], i) => {
    const p = easeOut(range(lt, a, a + 0.3)); if (p <= 0) return;
    F.html += `<div class="chipfloat" style="left:${hp[0] + 90 + dx}px;top:${hp[1] + 40 + i * 56 - (1 - p) * 20}px;opacity:${p}">✓ ${c}</div>`;
  });
});
add('S28', { key: 0.8, title: 'Offer accepted', framing: 'Top-down insert, phone on desk', action: 'Phone wakes: “Arjun accepted the offer 🎉”', method: 'UI (screen) + plate', beat: '8 · Payoff' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); O.founder.root.visible = false;
  O.phone.rotation.y = 0; F.phone({ on: range(lt, 0.15, 0.35), notif: easeOut(range(lt, 0.5, 0.9)) });
  F.cam([0.5, 1.28, -1.0], [0.5, 0.766, -1.02], 28, [0, 0, -1]); F.render('office'); F.grade = 'warm';
});
add('S29', { title: '“But can I trust it?”', framing: 'MCU frontal', action: 'Founder, deadpan, to Lynk', method: 'GEN', beat: '9 · Meta button' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); O.founder.pose({ ...POSES.sit, headRx: 0.18, headRy: 0.25, headRz: -0.06 });
  F.cam(...C.mcu); F.render('office'); F.grade = 'warm';
});
add('S30', { key: 0.85, title: 'Every claim held up', framing: 'CU Lynk on desk', action: 'Lynk blinks; meta super slams in', method: '3D + COMP', beat: '9 · Meta button' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); const L = O.lynk; L.group.visible = true; L.group.position.set(0.24, 0.765, -1.12); L.group.rotation.y = 0.37;
  L.set({ blink: blinkAt(lt, 0.25), happy: smooth(range(lt, 1.6, 1.9)) });
  F.cam([0.46, 0.93, -0.55], [0.24, 0.85, -1.12], 30); F.render('office'); F.grade = 'warm';
  F.html += `<div class="abs" style="inset:0;background:rgba(0,0,0,${0.35 * range(lt, 0.3, 0.5)})"></div>`;
  F.html += sup('“Every claim in this ad <span class="acc">held up.</span>”', lt, { a: 0.4, y: 90, size: 54 });
  F.html += sup('We checked.', lt, { a: 1.4, y: 165, size: 40 });
});
add('S31', { key: 0.4, title: 'Subverted bookend', framing: 'W, matching the office wide', action: 'Feet start to go up… he sees $10M, feet down, back to work', method: 'GEN', beat: '9 · Meta button' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); F.board({ droop: 0, crossed: 1, listHires: true });
  const up = smooth(range(lt, 0, 0.7)) * (1 - smooth(range(lt, 1.15, 1.6)));
  const base = lt > 1.4 ? mixPose(POSES.sit, POSES.type, smooth(range(lt, 1.4, 1.9))) : POSES.sit;
  const p = mixPose(base, POSES.feetUp, up); p.headRy = smooth(range(lt, 0.7, 0.9)) * (1 - smooth(range(lt, 1.1, 1.3))) * 2.4; p.headRx = (p.headRx || 0) - 0.15 * smooth(range(lt, 0.7, 0.9));
  O.founder.pose(p);
  F.cam(...C.wide); F.render('office'); F.grade = 'warm';
});
add('S32', { key: 0.85, title: 'End card', framing: 'W hold', action: 'Wordmark + tagline resolve; Lynk blinks once', method: 'GEN + COMP', beat: '9 · End' }, (lt, d, F) => {
  const O = F.O; O.setLight('warm'); F.board({ droop: 0, crossed: 1, listHires: true }); O.founder.pose(POSES.type);
  const L = O.lynk; L.group.visible = true; L.group.position.set(0.3, 0.765, -1.0); L.group.rotation.y = 0; L.set({ blink: blinkAt(lt, 1.6) });
  F.cam([0, 1.45, lerp(2.7, 2.5, lt / d)], [0, 1.1, -1.8], 40); F.render('office'); F.grade = 'warm';
  const o = smooth(range(lt, 0.2, 0.8));
  F.html += `<div class="abs" style="inset:0;background:linear-gradient(180deg,rgba(19,19,17,${0.82 * o}) 0%,rgba(19,19,17,${0.55 * o}) 60%,rgba(19,19,17,${0.2 * o}) 100%)"></div>
   <img src="./assets/Logo_mylynkai.png" class="abs" style="left:440px;top:${170 + (1 - o) * 10}px;width:400px;opacity:${o}">
   <div class="sup" style="top:345px;font-size:54px;opacity:${smooth(range(lt, 0.6, 1.1))}">Hire what <span class="acc">holds up.</span></div>
   <div class="abs" style="left:560px;top:450px;width:160px;text-align:center;padding:8px 0;border-radius:999px;background:#2563EB;font:600 18px Inter;opacity:${smooth(range(lt, 1.0, 1.4))}">mylynk.ai</div>`;
});

/* ---------------- timeline ---------------- */
let cur = 0;
export const SHOTS = SH.map((s) => { const d = DUR[s.id]; const o = { ...s, start: cur, end: cur + d, dur: d }; cur += d; return o; });
export const TOTAL = cur;
const at = (id, off) => SHOTS.find((s) => s.id === id).start + off;

/* voice cues: [lineId, shot, offset, speaker, text] */
export const CUES = [
  ['L01', 'S02', 0.05, 'INVESTOR', 'Congrats on the round!'],
  ['L02', 'S03', 0.05, 'INVESTOR', 'So… what’s the hiring plan?'],
  ['L03', 'S04', 0.05, 'ROHAN', 'I’m basically a 10x.'],
  ['L04', 'S05', 0.05, 'ANANYA', 'Can I join in 90 days? Buyout’s on you, na?'],
  ['L05', 'S06', 0.05, 'DEV', 'I was leading the team.'],
  ['L06', 'S07', 0.05, 'KABIR', 'Let me get back after the counter-offer.'],
  ['L07', 'S08', 0.1, 'VO', 'But there’s one thing every founder says.'],
  ['L08', 'S08', 2.4, 'FOUNDER', 'I just need the right people.'],
  ['L09', 'S09', 0.1, 'VO', 'Hundreds of profiles.'],
  ['L10', 'S10', 0.15, 'VO', 'Every one of them “scaled” something.'],
  ['L11', 'S13', 0.15, 'VO', 'You read everything. Take every call. Still… no one who can build it.'],
  ['L12', 'S15', 0.2, 'VO', 'Everyone raises for ten. Most stall at one.'],
  ['L13', 'S17', 0.1, 'VO', 'Enough of this. That’s why there’s mylynk.ai.'],
  ['L14', 'S18', 0.1, 'FOUNDER', '…What’s a mylynk?'],
  ['L15', 'S18', 1.35, 'VO', 'I’ll let Lynk answer.'],
  ['L16', 'S21', 0.1, 'VO', 'Lynk reads every profile against your brief.'],
  ['L17', 'S22', 0.05, 'VO', 'Interviews the best on a call…'],
  ['L18', 'S23', 0.05, 'FOUNDER', 'Wait. You called them?'],
  ['L19', 'S24', 0.2, 'VO', '…and writes down what held up.'],
  ['L20', 'S27', 0.1, 'VO', 'You only meet the ones who hold up.'],
  ['L21', 'S29', 0.05, 'FOUNDER', 'But can I trust it?'],
  ['L22', 'S30', 0.35, 'VO', 'Every claim in this ad held up. We checked.'],
  ['L23', 'S32', 0.3, 'VO', 'mylynk.ai. Now go build ten.'],
].map(([id, shot, off, who, text]) => ({ id, shot, start: at(shot, off), who, text }));

/* SFX cues */
export const SFX = [
  ...[1.15].map((o) => ({ sfx: 'blip', start: at('S01', o) })),
  { sfx: 'blip', start: at('S17', 1.5) }, { sfx: 'blip', start: at('S23', 1.1) }, { sfx: 'blip', start: at('S30', 0.25) }, { sfx: 'blip', start: at('S32', 1.6) },
  ...(() => { let t0 = 0, iv = 0.55; return STAMPS.map(() => { const r = t0; t0 += iv; iv = Math.max(0.26, iv * 0.84); return { sfx: 'stamp', start: at('S25', r + 0.14) }; }); })(),
];
