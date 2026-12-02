// Script 1, "So you want to hire ten?": the 30 s cut-down in the AlgoExpert structure.
// Deadpan presenter hook, one cut per verb, two red calls in identical framing, the turn on his face, green payoff, loop close.
import { P, kt, bg, browser, companyCards, roleInput, candidates, callScreen, reportCard, endCard, presenter, tile, frame, CAST, timeline, lerp, smooth, easeOut, backOut, range, blinkAt } from './kit.js';

export const SPEED = 1;
const TEXT = {
  C01: ['FOUNDER', 'So you want to hire ten engineers by March?'],
  C02: ['FOUNDER', 'Go to mylynk. Paste your website.'],
  C03: ['FOUNDER', 'Lynk learns your company.'], C04: ['FOUNDER', 'Name the role.'], C05: ['FOUNDER', 'It reads every candidate.'],
  C06: ['FOUNDER', 'Ranks them.'], C07: ['FOUNDER', 'Picks the few.'], C08: ['FOUNDER', 'Calls each one.'],
  C09: ['FOUNDER', 'Says they’re a ten x?'], C10: ['FOUNDER', 'Lynk asks how.'],
  C11: ['FOUNDER', 'Says they scaled payments?'], C12: ['FOUNDER', 'Lynk asks to what.'], C13: ['KABIR', 'Uh… a lot?'],
  C14: ['FOUNDER', 'Can’t defend it? Doesn’t reach you.'],
  C15: ['FOUNDER', 'Can? You get them, with a note on every claim that held up.'],
  C16: ['FOUNDER', 'mylynk. The AI-native recruitment agency.'],
  C17: ['FOUNDER', 'So. Still want to hire ten by March? Tell Lynk.'],
};
const VO = 'FOUNDER_VO';  // founder voice, off camera: no lip sync on UI shots
const SH = [];
const add = (id, meta, spec, fn) => SH.push({ id, ...meta, ...spec, fn });
const B1 = 'Hook', B2 = 'Verb chain', B3 = 'Calls', B4 = 'Turn + payoff', B5 = 'Loop close';

add('B01', { title: '“So you want to hire ten engineers by March?”', beat: B1, key: 0.6 }, { lines: [['C01', 0.1]], tail: 0.15 }, (lt, d, F) => {
  F.expr = { founder: { AK_01_BrowDownLeft: 0.15, AK_02_BrowDownRight: 0.15 } }; presenter(F, lt);
});
add('B02', { title: '“Go to mylynk. Paste your website.”', beat: B2 }, { lines: [['C02', 0, VO]], tail: 0.12 }, (lt, d, F, s) => {
  bg(F); const L = s.L.C02; F.html += browser(lt, { urlA: 0, urlB: L * 0.32, paste: true, siteA: L * 0.72, submitAt: L + 0.02 });
});
add('B03', { title: '“Lynk learns your company.”', beat: B2, key: 0.95 }, { lines: [['C03', 0, VO]], tail: 0.08 }, (lt, d, F, s) => { bg(F); F.html += companyCards(lt, { a: 0, step: s.L.C03 / 7 }); });
add('B04', { title: '“Name the role.”', beat: B2, key: 0.95 }, { lines: [['C04', 0, VO]], tail: 0.12 }, (lt, d, F, s) => { bg(F); F.html += roleInput(lt, { a: 0, d: s.L.C04 * 0.7 }); });
add('B05', { title: '“It reads every candidate.”', beat: B2, key: 0.9 }, { lines: [['C05', 0, VO]], tail: 0.05 }, (lt, d, F, s) => { bg(F); F.html += candidates(lt, { read: [0, s.L.C05], rank: 99, pick: 99, call: 99 }); });
add('B06', { title: '“Ranks them.”', beat: B2, key: 0.9 }, { lines: [['C06', 0, VO]], tail: 0.05 }, (lt, d, F, s) => { bg(F); F.html += frame(candidates(lt, { read: [-3, -2], rank: 0, pick: 99, call: 99 }), { s: 1.12, y: 30 }); });
add('B07', { title: '“Picks the few.”', beat: B2, key: 0.9 }, { lines: [['C07', 0, VO]], tail: 0.05 }, (lt, d, F, s) => { bg(F); F.html += frame(candidates(lt, { read: [-3, -2], rank: -1, pick: 0, call: 99 }), { s: 1.22, x: 40, y: 110 }); });
add('B08', { title: '“Calls each one.”', beat: B2, key: 0.95 }, { lines: [['C08', 0, VO]], tail: 0.15 }, (lt, d, F, s) => { bg(F); F.html += frame(candidates(lt, { read: [-3, -2], rank: -1, pick: -1, call: 0 }), { s: 1.35, x: -150, y: 150 }); });
add('B09', { title: '“Says they’re a ten x? Lynk asks how.”', beat: B3, key: 0.95 }, { lines: [['C09', 0, VO], ['C10', (L) => L.C09 + 0.05, VO]], tail: 0.35 }, (lt, d, F, s) => {
  const a10 = s.at.C10;
  F.expr = { c10x: lt > a10 + 0.4 ? { AK_03_BrowInnerUp: 0.6, AK_36_MouthPressLeft: 0.35, AK_37_MouthPressRight: 0.35 } : { AK_44_MouthSmileLeft: 0.4 } };
  callScreen(F, lt, { cand: 'c10xCall', name: 'Rohan', claim: '“10x engineer”', ask: 'How?', askAt: a10 + s.L.C10 * 0.5, verdict: 'no', vAt: a10 + s.L.C10 + 0.05 });
});
add('B10', { title: '“Says they scaled payments? Lynk asks to what.” “Uh… a lot?”', beat: B3, key: 0.95 }, { lines: [['C11', 0, VO], ['C12', (L) => L.C11 + 0.05, VO], ['C13', (L) => L.C11 + L.C12 + 0.25]], tail: 0.3 }, (lt, d, F, s) => {
  F.expr = { cCounter: lt > s.at.C13 ? { AK_03_BrowInnerUp: 0.55, AK_42_MouthShrugLower: 0.3 } : {} };
  callScreen(F, lt, { cand: 'cCounterCall', name: 'Kabir', claim: 'Scaled payments', ask: 'To what?', askAt: s.at.C12 + s.L.C12 * 0.5, verdict: 'no', vAt: s.at.C13 + s.L.C13 + 0.02, timecode: '07:51' });
});
add('B11', { title: '“Can’t defend it? Doesn’t reach you.”', beat: B4, key: 0.6 }, { lines: [['C14', 0.05]], tail: 0.15 }, (lt, d, F) => {
  F.expr = { founder: { AK_01_BrowDownLeft: 0.2, AK_02_BrowDownRight: 0.2, AK_36_MouthPressLeft: 0.2, AK_37_MouthPressRight: 0.2 } }; presenter(F, lt, { dist: 0.95 });
});
add('B12', { title: '“Can? You get them, with a note on every claim that held up.”', beat: B4, key: 0.92 }, { lines: [['C15', 0, VO]], tail: 0.4 }, (lt, d, F, s) => {
  bg(F, '#000');
  // Lynk nods on "Can?", then the report card arrives
  const n = range(lt, 0.0, 0.55), out = range(lt, 0.55, 0.8);
  if (out < 1) { const sc = backOut(range(lt, 0, 0.25)) * (1 - out), w = 520 * sc, h = 390 * sc;
    if (sc > 0.02) tile(F, [640 - w / 2, 165 + (390 - h) / 2, w, h], CAST.lynkVoid, { maskColor: '#000', squash: Math.sin(n * Math.PI * 2) * 0.18, blink: blinkAt(lt, 0.35), radius: 0 }); }
  F.html += reportCard(lt, { a: 0.65, x: 300, y: 130 });
});
add('B13', { title: '“mylynk. The AI-native recruitment agency.”', beat: B4, key: 0.9 }, { lines: [['C16', 0.25, VO]], tail: 0.35 }, (lt, d, F, s) => {
  endCard(F, lt, { line: 'The AI-native *recruitment agency.*', lineA: 0.25 + s.L.C16 * 0.3, sub: '' });
});
add('B14', { title: '“So. Still want to hire ten by March? Tell Lynk.”', beat: B5, key: 0.5 }, { lines: [['C17', 0.1]], tail: 0.55 }, (lt, d, F, s) => {
  F.expr = { founder: { AK_44_MouthSmileLeft: 0.18, AK_45_MouthSmileRight: 0.12 } }; presenter(F, lt);
  const o = smooth(range(lt, s.at.C17 + s.L.C17 * 0.75, s.at.C17 + s.L.C17 + 0.1));
  F.html += `<div class="v7" style="left:1010px;top:640px;opacity:${o};display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:rgba(11,11,12,.82)"><img src="./assets/Logo_mylynkai.png" style="width:120px"></div>`;
  F.html += `<div class="abs" style="inset:0;background:#000;opacity:${smooth(range(lt, d - 0.2, d))}"></div>`;
});

export const { SHOTS, TOTAL, CUES } = timeline(SH, TEXT);
const at = (id, off = 0) => SHOTS.find((s) => s.id === id).start + off;
const S = (id) => SHOTS.find((s) => s.id === id);
export const SFX = [
  ...['B03', 'B04', 'B05', 'B06', 'B07', 'B08'].map((id) => ({ sfx: 'tick', start: at(id) })),
  { sfx: 'click', start: at('B02', S('B02').L.C02 + 0.02) },
  { sfx: 'stamp', start: at('B09', S('B09').at.C10 + S('B09').L.C10 + 0.05) },
  { sfx: 'stamp', start: at('B10', S('B10').at.C13 + S('B10').L.C13 + 0.02) },
  { sfx: 'blip', start: at('B12', 0.05) }, { sfx: 'chime', start: at('B12', 0.65) },
];
export const MUSIC = { inAt: 0, endFade: at('B14') };
