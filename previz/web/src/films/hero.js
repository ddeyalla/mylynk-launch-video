// Script 3, "The level of your team": the hero film (~50 s). Shot lengths come from the VO (kit.timeline).
import { POSES, mixPose } from '../lib.js';
import { P, kt, bg, notifs, jobPost, bigCount, resumeWall, calendarWeek, meetCall, callScreen, browser, companyCards, roleInput, candidates, shortlist, endCard, tile, CAST, timeline, lerp, smooth, easeOut, easeInOut, backOut, range, blinkAt } from './kit.js';

export const SPEED = 1;
const TEXT = {
  H01: ['NARR', 'You raised. Now you need ten engineers. By March.'],
  H02: ['NARR', 'So you post the role.'], H03: ['NARR', 'Four hundred applications.'], H04: ['NARR', 'Every one says senior.'], H05: ['NARR', 'Every one says ten x.'],
  H06: ['NARR', 'You take forty calls a week.'],
  H07: ['NARR', 'And the one you finally hire can’t explain the system on their own resume.'],
  H08: ['NARR', 'You don’t rise to your plan.'], H09: ['NARR', 'You fall to the level of your team.'],
  H10: ['NARR', 'Unless someone checks first.'],
  H11: ['NARR', 'Send mylynk your website.'], H12: ['NARR', 'Lynk learns what you build.'], H13: ['NARR', 'Tell it the role, in plain words.'],
  H14: ['NARR', 'It reads every candidate, ranks them, picks the few,'], H15: ['NARR', 'and calls each one.'],
  H16: ['NARR', 'Claims ten x? Lynk asks how.'], H17: ['NARR', 'Led the migration? Lynk asks what broke.'],
  H18: ['NARR', 'Only the ones who can defend their resume reach you.'],
  H19: ['NARR', 'mylynk. The AI-native recruitment agency.'], H20: ['NARR', 'Bring us one open role.'],
  H21: ['ROHAN', 'The… which outage?'], H22: ['ROHAN', 'Hey… can I redo that call?'],
};
const BH = 'Hook', BP = 'Problem', BA = 'Agitate', BT = 'Turn', BS = 'Solution', BC = 'Pitch + CTA';
const SH = [];
const add = (id, meta, spec, fn) => SH.push({ id, ...meta, ...spec, fn });

add('A01', { title: 'Hook: the round, the deadline', beat: BH, key: 0.8 }, { lines: [['H01', 0.15]], tail: 0.25 }, (lt, d, F, s) => {
  bg(F, '#000'); const L = s.L.H01, m = 0.15 + L * 0.72;
  const dim = 1 - 0.75 * smooth(range(lt, m - 0.05, m + 0.15));
  F.html += `<div class="abs" style="inset:0;opacity:${dim};filter:blur(${(1 - dim) * 6}px)">${notifs(lt, [
    { a: 0.05, icon: '₹', color: '#16a34a', title: 'Seed Fund · Priya', body: 'Congrats on the round! 🎉' },
    { a: 0.15 + L * 0.3, icon: 'B', color: '#475569', title: 'Board · R. Mehta', body: 'We need 10 engineers by March.' }])}</div>`;
  F.html += kt('By *March.*', lt, { a: m, y: 290, size: 120 });
});
add('A02', { title: '“So you post the role.”', beat: BP }, { lines: [['H02', 0.05]], tail: 0.12 }, (lt, d, F, s) => { bg(F); F.html += jobPost(lt, { liveAt: s.L.H02 * 0.75 }); });
add('A03', { title: '“Four hundred applications.”', beat: BP }, { lines: [['H03', 0]], tail: 0.15 }, (lt, d, F, s) => { bg(F); F.html += bigCount(lt, { to: 412, d: s.L.H03 }); });
add('A04', { title: '“Every one says senior.”', beat: BP }, { lines: [['H04', 0]], tail: 0.08 }, (lt, d, F) => { bg(F); F.html += resumeWall(lt, { mode: 'senior', d }); });
add('A05', { title: '“Every one says ten x.”', beat: BP, key: 0.85 }, { lines: [['H05', 0]], tail: 0.35 }, (lt, d, F) => { bg(F); F.html += resumeWall(lt, { mode: 'tenx', d }); });
add('A06', { title: '“You take forty calls a week.”', beat: BP, key: 0.9 }, { lines: [['H06', 0]], tail: 0.2 }, (lt, d, F, s) => { bg(F); F.html += calendarWeek(lt, { d: s.L.H06 }); });
add('A07', { title: '“The… which outage?”', beat: BA }, { lines: [['H21', 0.12]], tail: 0.3 }, (lt, d, F) => {
  F.expr = { c10x: { AK_03_BrowInnerUp: 0.5, AK_36_MouthPressLeft: 0.3, AK_37_MouthPressRight: 0.3 } };
  meetCall(F, lt, 'c10x', { label: 'Rohan · Final round' });
});
add('A08', { title: '“…can’t explain the system on their own resume.”', beat: BA, key: 0.6 }, { lines: [['H07', 0.2]], tail: 0.2 }, (lt, d, F) => {
  const O = F.O; O.setLight('evening'); O.founder.pose(POSES.headInHands); O.hinge.rotation.x = 0.28;
  const p = easeInOut(range(lt, 0, d));
  F.cam([lerp(0.05, 0.35, p), lerp(1.3, 1.5, p), lerp(-0.55, 1.9, p)], [0, lerp(1.15, 1.05, p), -1.78], lerp(34, 40, p)); F.render('office'); F.grade = 'night';
});
add('A09', { title: 'Thesis', beat: BA, key: 0.85 }, { lines: [['H08', 0.1], ['H09', (L) => 0.1 + L.H08 + 0.1]], tail: 0.45 }, (lt, d, F, s) => {
  bg(F, '#000'); const b = s.at.H09 - 0.05;
  F.html += kt('You don’t rise to your plan.', lt, { a: 0.1, b, y: 312, size: 70 });
  F.html += kt('You fall to the level / of *your team.*', lt, { a: b + 0.05, y: 262, size: 76 });
});
add('A10', { title: 'Turn: Lynk drops in', beat: BT, key: 0.8 }, { lines: [['H10', 0.75]], tail: 0.35 }, (lt, d, F) => {
  const O = F.O; O.setLight('evening'); O.founder.pose({ ...POSES.sit, headRx: 0.35, neckRx: 0.1 });
  const L = O.lynk; L.group.visible = true;
  const t = lt - 0.35, fall = range(t, 0, 0.45), y = 0.765 + (1 - fall * fall) * 0.9;
  const bounce = t > 0.45 ? Math.abs(Math.sin(range(t, 0.45, 0.9) * Math.PI)) * 0.06 * (1 - range(t, 0.45, 0.9)) : 0;
  L.group.position.set(0.24, t < 0 ? 3 : y + bounce, -1.12);
  const sq = t > 0.42 && t < 0.75 ? Math.sin(range(t, 0.42, 0.75) * Math.PI) * 0.7 : 0;
  L.set({ squash: sq, blink: blinkAt(lt, 1.6) + blinkAt(lt, 1.9), look: t > 0.9 ? [0, 1] : [0, 0] });
  F.cam([0.15, 0.92, -0.45], [0.15, 0.88, -1.2], 36); F.render('office'); F.grade = 'cool';
});
add('A11', { title: '“Send mylynk your website.”', beat: BS }, { lines: [['H11', 0.05]], tail: 0.25 }, (lt, d, F, s) => {
  bg(F); const L = s.L.H11; F.html += browser(lt, { siteA: 0.1, siteB: 0.1 + L * 0.8, submitAt: 0.15 + L });
});
add('A12', { title: '“Lynk learns what you build.”', beat: BS, key: 0.95 }, { lines: [['H12', 0]], tail: 0.4 }, (lt, d, F, s) => { bg(F); F.html += companyCards(lt, { a: 0.05, step: (s.L.H12 + 0.2) / 6 }); });
add('A13', { title: '“Tell it the role, in plain words.”', beat: BS, key: 0.97 }, { lines: [['H13', 0]], tail: 0.5 }, (lt, d, F, s) => { bg(F); F.html += roleInput(lt, { a: 0.05, d: s.L.H13 * 0.85 }); });
add('A14', { title: '“It reads every candidate, ranks them, picks the few, and calls each one.”', beat: BS, key: 0.92 }, { lines: [['H14', 0], ['H15', (L) => L.H14 + 0.05]], tail: 0.4 }, (lt, d, F, s) => {
  bg(F); const L = s.L.H14;
  F.html += candidates(lt, { read: [0, L * 0.38], rank: L * 0.42, pick: L * 0.72, call: s.at.H15 + 0.1 });
});
add('A15', { title: '“Claims ten x? Lynk asks how.”', beat: BS, key: 0.92 }, { lines: [['H16', 0]], tail: 0.35 }, (lt, d, F, s) => {
  const L = s.L.H16;
  F.expr = { c10x: lt > L * 0.6 ? { AK_03_BrowInnerUp: 0.6, AK_36_MouthPressLeft: 0.35, AK_37_MouthPressRight: 0.35 } : { AK_44_MouthSmileLeft: 0.4 } };
  callScreen(F, lt, { cand: 'c10xCall', name: 'Rohan', claim: '“10x engineer”', ask: 'How, exactly?', askAt: L * 0.55, verdict: 'no', vAt: L + 0.05 });
});
add('A16', { title: '“Led the migration? Lynk asks what broke.”', beat: BS, key: 0.92 }, { lines: [['H17', 0]], tail: 0.4 }, (lt, d, F, s) => {
  const L = s.L.H17;
  F.expr = { cNotice: { AK_44_MouthSmileLeft: 0.25, AK_45_MouthSmileRight: 0.25 } };
  callScreen(F, lt, { cand: 'cNoticeCall', name: 'Ananya', claim: 'Led the payments migration', ask: 'What broke?', askAt: L * 0.55, verdict: 'ok', vAt: L + 0.05, timecode: '11:38' });
});
add('A17', { title: '“Only the ones who can defend their resume reach you.”', beat: BC, key: 0.95 }, { lines: [['H18', 0.05]], tail: 0.45 }, (lt, d, F, s) => { bg(F); F.html += shortlist(lt, { a: 0.05, step: Math.min(0.4, s.L.H18 / 4) }); });
function heroEnd(F, lt, s, extra = 0) {
  const a20 = s.at?.H20 ?? 99;
  endCard(F, lt, { line: 'The AI-native *recruitment agency.*', lineA: 0.35 + s.L.H19 * 0.3, subA: a20, sub: 'Bring us one open role' });
}
add('A18', { title: 'End card', beat: BC, key: 0.92 }, { lines: [['H19', 0.35], ['H20', (L) => 0.35 + L.H19 + 0.2]], tail: 0.7 }, (lt, d, F, s) => heroEnd(F, lt, s));
add('A19', { title: 'Stinger: “Hey… can I redo that call?”', beat: BC, key: 0.6 }, { lines: [['H22', 0.2]], tail: 0.45 }, (lt, d, F, s) => {
  endCard(F, lt + 10, { line: 'The AI-native *recruitment agency.*', subA: 0, sub: 'Bring us one open role' });
  const sc = backOut(range(lt, 0, 0.3)), R = [890, 470, 330, 186];
  F.expr = { c10x: { AK_03_BrowInnerUp: 0.55, AK_44_MouthSmileLeft: 0.25, AK_45_MouthSmileRight: 0.1 } };
  if (sc > 0.01) { const w = R[2] * sc, h = R[3] * sc; tile(F, [R[0] + (R[2] - w) / 2, R[1] + (R[3] - h) / 2, w, h], CAST.c10x, { talk: true, dist: 0.85, radius: 14 }); }
  F.html += `<div class="abs" style="inset:0;background:#000;opacity:${smooth(range(lt, d - 0.22, d))}"></div>`;
});

export const { SHOTS, TOTAL, CUES } = timeline(SH, TEXT);
const at = (id, off = 0) => SHOTS.find((s) => s.id === id).start + off;
export const SFX = [
  { sfx: 'whoosh', start: at('A02') }, { sfx: 'tick', start: at('A02', SHOTS[1].L.H02 * 0.75) },
  { sfx: 'blip', start: at('A10', 0.35 + 0.45) },
  { sfx: 'click', start: at('A11', 0.15 + SHOTS.find((s) => s.id === 'A11').L.H11) },
  { sfx: 'stamp', start: at('A15', SHOTS.find((s) => s.id === 'A15').L.H16 + 0.05) },
  { sfx: 'chime', start: at('A16', SHOTS.find((s) => s.id === 'A16').L.H17 + 0.05) },
  { sfx: 'blip', start: at('A18', 0.05) }, { sfx: 'blip', start: at('A19', 0.02) },
];
// music hit points for build_audio_v7.py
export const MUSIC = { cutAt: at('A09'), dropAt: at('A10'), inAt: at('A10', 0.7), endFade: at('A19') };
