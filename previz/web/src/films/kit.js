// v7 kit: premium type, the mylynk product UI and the 3D call tiles, shared by films/hero.js and films/cut30.js.
// Every component is a pure function of local shot time (lt, seconds) that appends to F.html (and draws GL tiles).
import { clamp, lerp, smooth, easeOut, easeInOut, backOut, range, blinkAt } from '../lib.js';
import { CAST as CAST6 } from '../shots.js';

export { clamp, lerp, smooth, easeOut, easeInOut, backOut, range, blinkAt };

/* ---------------- palette + type ---------------- */
export const P = { bg: '#0b0b0c', card: '#151517', line: 'rgba(255,255,255,.08)', ink: '#f4f2ec', mute: '#8a8780', lynk: '#8b9bff', lynkD: '#5b6cf0', green: '#4ade80', red: '#ff5a4e', wall: '#c9d3de' };

const CSS = `
.kt{position:absolute;font-family:Inter,system-ui,sans-serif;font-weight:600;font-variation-settings:"opsz" 32;letter-spacing:-.035em;line-height:1.0;color:${P.ink};white-space:nowrap}
.kt .w{display:inline-block;overflow:hidden;vertical-align:top;padding:.06em .02em .1em;margin:-.06em -.02em -.1em}
.kt .w>span{display:inline-block;will-change:transform}
.kt em{font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.01em;color:${P.lynk};font-size:1.08em}
.v7{position:absolute;font-family:Inter,system-ui,sans-serif;font-variation-settings:"opsz" 14;color:${P.ink}}
.v7card{position:absolute;background:${P.card};border:1px solid ${P.line};border-radius:18px;box-shadow:0 40px 120px rgba(0,0,0,.55);box-sizing:border-box;font-family:Inter,system-ui,sans-serif;color:${P.ink}}
.v7lbl{font:500 12px/1 Inter;letter-spacing:.08em;text-transform:uppercase;color:${P.mute}}
.v7pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font:500 15px/1 Inter;border:1px solid ${P.line};background:rgba(255,255,255,.04);color:${P.ink}}
.v7mask{position:absolute;border-radius:18px;box-shadow:0 0 0 24px ${P.bg};pointer-events:none}
.v7tab{font-variant-numeric:tabular-nums}
`;
if (!document.getElementById('v7css')) { const s = document.createElement('style'); s.id = 'v7css'; s.textContent = CSS; document.head.appendChild(s); }

/* Kinetic super: words mask-reveal upward on cue. "*word*" = serif italic accent, "/" = line break.
   a/b: in/out times (s). Exits are faster than entrances. */
export function kt(text, lt, { a = 0, b = 99, y = 300, size = 72, x = null, w = 1280, align = 'center', stagger = 0.045, dur = 0.42, color = null, extra = '' } = {}) {
  if (lt < a || lt > b) return '';
  const out = 1 - range(lt, b - 0.16, b);
  let acc = false, i = 0, html = '';
  for (const tok of text.split(' ')) {
    if (tok === '/') { html += '<br>'; continue; }
    let t = tok; const open = t.startsWith('*'), close = t.endsWith('*');
    t = t.replace(/^\*|\*$/g, ''); if (open) acc = true;
    const p = easeOut(range(lt, a + i * stagger, a + i * stagger + dur));
    const word = `<span class="w"><span style="transform:translateY(${(1 - p) * 108}%)">${t}</span></span>`;
    html += (acc ? `<em>${word}</em>` : word) + ' ';
    if (close) acc = false; i++;
  }
  const pos = x == null ? `left:0;width:${w}px;text-align:${align}` : `left:${x}px;text-align:${align}`;
  return `<div class="kt" style="${pos};top:${y}px;font-size:${size}px;opacity:${out};transform:translateY(${(1 - out) * -10}px);${color ? `color:${color};` : ''}${extra}">${html.trim()}</div>`;
}

/* small helpers */
export const typed = (s, lt, a, b) => s.slice(0, Math.round(s.length * range(lt, a, b)));
export const caret = (lt) => (Math.floor(lt * 2.4) % 2 ? '' : `<span style="display:inline-block;width:2px;height:1em;background:${P.lynk};vertical-align:-.12em;margin-left:2px"></span>`);
export const bg = (F, c = P.bg) => { F.clear = c; };  // stage background sits under the GL canvas
const pop = (lt, a, d = 0.35) => backOut(range(lt, a, a + d));
const fade = (lt, a, d = 0.25) => smooth(range(lt, a, a + d));

/* Lynk as a CSS blob for UI corners */
export function blob(size, { x = 0, y = 0, blink = 0, extra = '' } = {}) {
  const ey = Math.max(0.1, 1 - blink);
  return `<div class="abs" style="left:${x}px;top:${y}px;width:${size}px;height:${size * 0.92}px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#dfe4ff 0%,#93a2ff 30%,#5d70ee 70%,#3a49c9 100%);box-shadow:0 ${size * .1}px ${size * .3}px rgba(70,90,240,.45);${extra}">
   <i class="abs" style="left:${size * .3}px;top:${size * .3 + size * .1 * (1 - ey)}px;width:${size * .11}px;height:${size * .2 * ey}px;background:#0b0b12;border-radius:50%"></i>
   <i class="abs" style="left:${size * .56}px;top:${size * .3 + size * .1 * (1 - ey)}px;width:${size * .11}px;height:${size * .2 * ey}px;background:#0b0b12;border-radius:50%"></i></div>`;
}

/* "camera" punch-ins on flat UI: wrap HTML in a transform that cuts between framings */
export const frame = (html, { s = 1, x = 0, y = 0 } = {}) => `<div class="abs" style="inset:0;transform-origin:640px 360px;transform:translate(${x}px,${y}px) scale(${s})">${html}</div>`;

/* ---------------- cast (3D) ---------------- */
export const CAST = {
  ...CAST6,
  presenter: { ...CAST6.founder, wall: P.wall, props: [] },
  lynkDark: { ...CAST6.lynk, wall: P.bg },
  lynkVoid: { ...CAST6.lynk, wall: '#000000', void: true },  // floats on the page: tone mapping lifts any wall colour, so pure black
  c10xCall: { ...CAST6.c10x },
  cNoticeCall: { ...CAST6.cNotice, wall: '#d9d2c6' },
  cCounterCall: { ...CAST6.cCounter, wall: '#c6b9ab', props: ['window'] },
};

/* rounded GL tile: draw the tile, then mask its corners with the page background */
export function tile(F, rect, cfg, opts = {}) {
  F.tile(rect, cfg, opts.tt ?? F.t, opts);
  const [x, y, w, h] = rect, r = opts.radius ?? 18;
  F.html += `<div class="v7mask" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px;box-shadow:0 0 0 ${r + 6}px ${opts.maskColor || P.bg}"></div>`;
}

/* ---------------- product UI ---------------- */

// iOS-style notifications dropping in on black
export function notifs(lt, items) {
  let h = '';
  items.forEach((n, i) => {
    if (lt < n.a) return;
    const p = easeOut(range(lt, n.a, n.a + 0.4)), y = 250 + i * 104 - (1 - p) * 40;
    h += `<div class="v7" style="left:400px;top:${y}px;width:480px;padding:16px 18px;border-radius:22px;background:rgba(48,48,52,.86);backdrop-filter:blur(14px);opacity:${p};transform:scale(${lerp(0.96, 1, p)});display:flex;gap:14px;align-items:center">
      <div style="width:42px;height:42px;border-radius:11px;background:${n.color};flex:none;display:grid;place-items:center;font:700 20px Inter;color:#fff">${n.icon}</div>
      <div style="min-width:0;flex:1"><div style="display:flex;justify-content:space-between;font:600 15px Inter;color:#fff">${n.title}<span style="font:400 13px Inter;color:#9a9aa0">now</span></div>
      <div style="font:400 16px/1.3 Inter;color:#e6e6ea;margin-top:3px">${n.body}</div></div></div>`;
  });
  return h;
}

// job post goes live
export function jobPost(lt, { liveAt = 0.65 } = {}) {
  const live = lt > liveAt, pr = pop(lt, liveAt, 0.3);
  return `<div class="v7card" style="left:300px;top:150px;width:680px;padding:36px 40px;transform:scale(${lerp(0.97, 1, easeOut(range(lt, 0, 0.5)))})">
    <div class="v7lbl">Ledgerbox · Careers</div>
    <div style="font:600 40px/1.1 Inter;font-variation-settings:'opsz' 32;letter-spacing:-.03em;margin:14px 0 10px">Senior Backend Engineer</div>
    <div style="font:400 18px Inter;color:${P.mute}">Payments · Bengaluru or remote · Full-time</div>
    <div style="display:flex;gap:10px;margin:28px 0 30px">${['Go', 'Postgres', 'Kafka', 'On-call'].map((t) => `<span class="v7pill">${t}</span>`).join('')}</div>
    <div style="display:flex;align-items:center;gap:16px">
     <span style="padding:14px 26px;border-radius:12px;font:600 18px Inter;background:${live ? 'rgba(74,222,128,.14)' : P.lynkD};color:${live ? P.green : '#fff'};transform:scale(${live ? lerp(0.92, 1, pr) : 1 - 0.05 * range(lt, liveAt - 0.12, liveAt)})">${live ? '● Live' : 'Publish role'}</span>
     <span style="font:400 16px Inter;color:${P.mute};opacity:${fade(lt, liveAt + 0.1)}">Posted to 6 job boards</span></div></div>`;
}

// giant rolling counter
export function bigCount(lt, { to = 412, a = 0, d = 0.8, label = 'applications', y = 170 } = {}) {
  const v = Math.round(to * easeOut(range(lt, a, a + d)));
  const s = lerp(1.08, 1, easeOut(range(lt, a, a + 0.6)));
  return `<div class="kt v7tab" style="left:0;width:1280px;text-align:center;top:${y}px;font-size:280px;letter-spacing:-.06em;transform:scale(${s})">${v}</div>
   <div class="v7lbl" style="position:absolute;left:0;width:1280px;text-align:center;top:${y + 310}px;font-size:16px">${label}</div>`;
}

// wall of resumes; mode 'senior' highlights the same title everywhere, mode 'tenx' swaps in the buzzwords + gag chips
const NAMES = ['Aarav M.', 'Ishita R.', 'Kunal S.', 'Neha P.', 'Vikram T.', 'Sana K.', 'Rahul D.', 'Pooja N.', 'Arjun B.', 'Divya G.', 'Karan J.', 'Meera L.', 'Rohit V.', 'Tanvi A.', 'Siddharth C.', 'Ananya H.', 'Nikhil O.', 'Riya F.', 'Aditya W.', 'Zoya E.', 'Varun Y.', 'Priya Q.', 'Manav U.', 'Kavya I.'];
const BUZZ = ['10x engineer', 'Rockstar developer', 'Ninja coder', 'Basically a 10x', 'Visionary architect', '10x engineer'];
export function resumeWall(lt, { mode = 'senior', d = 1.2 } = {}) {
  const cols = 6, rows = 4, cw = 186, ch = 142, g = 18, x0 = (1280 - cols * cw - (cols - 1) * g) / 2, y0 = (720 - rows * ch - (rows - 1) * g) / 2;
  const s = lerp(1.0, 1.07, lt / d);
  let h = '';
  for (let i = 0; i < cols * rows; i++) {
    const x = x0 + (i % cols) * (cw + g), y = y0 + Math.floor(i / cols) * (ch + g);
    const hp = easeOut(range(lt, 0.05 + (i % 7) * 0.035, 0.3 + (i % 7) * 0.035));
    const txt = mode === 'senior' ? 'Senior Software Engineer' : BUZZ[i % BUZZ.length];
    h += `<div class="abs" style="left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;background:#f4f2ec;border-radius:8px;padding:16px;box-sizing:border-box;color:#222">
      <div style="font:600 13px Inter">${NAMES[i]}</div>
      <div style="position:relative;display:inline-block;margin:8px 0 12px;font:600 11.5px Inter;color:#333;padding:2px 3px">
        <span class="abs" style="left:0;top:0;bottom:0;width:${hp * 100}%;background:#ffe066;border-radius:3px"></span><span style="position:relative">${txt}</span></div>
      ${[78, 62, 70, 50].map((w) => `<div style="height:6px;width:${w}%;background:#dcd8ce;border-radius:3px;margin:7px 0"></div>`).join('')}</div>`;
  }
  let gags = '';
  if (mode === 'tenx') {
    [['Proficient in ChatGPT', 250, 120, 0.25, -3], ['Notice period: 90 days', 760, 250, 0.45, 2], ['“Basically a 10x”', 430, 480, 0.65, -2]].forEach(([t, x, y, a, r]) => {
      const p = pop(lt, a, 0.3); if (p <= 0) return;
      gags += `<div class="abs" style="left:${x}px;top:${y}px;padding:14px 22px;border-radius:14px;background:${P.ink};color:#111;font:600 28px Inter;letter-spacing:-.02em;box-shadow:0 20px 60px rgba(0,0,0,.5);transform:rotate(${r}deg) scale(${p})">${t}</div>`;
    });
  }
  return `<div class="abs" style="inset:0;transform-origin:640px 360px;transform:scale(${s});filter:${mode === 'tenx' ? 'brightness(.7)' : 'none'}">${h}</div>${gags}`;
}

// a week of calendar filling with calls
export function calendarWeek(lt, { d = 1.6 } = {}) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], x0 = 170, y0 = 150, cw = 196, rh = 46, n = 40;
  let h = `<div class="v7card" style="left:120px;top:80px;width:1040px;height:580px"></div>`;
  days.forEach((dn, i) => { h += `<div class="v7lbl" style="position:absolute;left:${x0 + i * cw + 12}px;top:112px">${dn}</div>`; });
  for (let r = 0; r < 10; r++) h += `<div class="abs" style="left:${x0}px;top:${y0 + r * rh}px;width:${cw * 5}px;height:1px;background:${P.line}"></div><div class="abs v7tab" style="left:132px;top:${y0 + r * rh - 7}px;font:400 12px Inter;color:${P.mute}">${9 + r}:00</div>`;
  const shown = Math.floor(n * easeInOut(range(lt, 0.05, d * 0.85)));
  for (let k = 0; k < shown; k++) {
    const day = k % 5, slot = Math.floor(k / 5), x = x0 + day * cw + 6, y = y0 + slot * rh * 1.22 + 3;
    h += `<div class="abs" style="left:${x}px;top:${y}px;width:${cw - 12}px;height:${rh}px;border-radius:8px;background:rgba(91,108,240,.22);border-left:3px solid ${P.lynk};font:500 12px Inter;color:#cdd3ff;padding:6px 9px;box-sizing:border-box">Candidate call</div>`;
  }
  h += `<div class="kt v7tab" style="left:880px;top:96px;font-size:30px;letter-spacing:-.02em">${shown} <span style="font-weight:400;color:${P.mute}">calls</span></div>`;
  return h;
}

// a minimal video-call frame around one big candidate tile (the founder's own call)
export function meetCall(F, lt, key, { label } = {}) {
  bg(F, '#111214');
  tile(F, [64, 40, 1152, 600], CAST[key], { talk: true, maskColor: '#111214' });
  F.html += `<div class="v7" style="left:84px;top:596px;font:500 15px Inter;padding:5px 10px;border-radius:8px;background:rgba(0,0,0,.5)">${label || CAST[key].label}</div>
   <div class="abs" style="left:590px;top:660px;width:100px;height:40px;border-radius:20px;background:#e5484d"></div>`;
}

// Lynk's screening call: Lynk tile | candidate tile, claim chip, Lynk's question, verdict
export function callScreen(F, lt, { cand, claim, ask, askAt = 0.2, verdict, vAt = 1.2, name, timecode = '04:12' }) {
  bg(F);
  const L = [56, 118, 572, 430], R = [652, 118, 572, 430];
  const asking = lt > askAt && lt < askAt + 0.9;
  tile(F, L, CAST.lynkDark, { blink: blinkAt(lt, 0.9), squash: asking ? Math.abs(Math.sin(lt * 18)) * 0.08 : 0 });
  tile(F, R, CAST[cand], { talk: true });
  let h = `<div class="v7" style="left:56px;top:58px;display:flex;gap:12px;align-items:center;font:500 16px Inter;color:${P.mute}"><span style="width:9px;height:9px;border-radius:50%;background:${P.red}"></span>Lynk · screening call<span class="v7tab" style="color:#5f5d58">${timecode}</span></div>
   <div class="v7" style="left:76px;top:506px;font:500 15px Inter;padding:5px 10px;border-radius:8px;background:rgba(0,0,0,.45)">Lynk</div>
   <div class="v7" style="left:672px;top:506px;font:500 15px Inter;padding:5px 10px;border-radius:8px;background:rgba(0,0,0,.45)">${name}</div>
   <div class="v7" style="left:672px;top:138px;padding:9px 14px;border-radius:10px;background:rgba(11,11,12,.72);backdrop-filter:blur(8px);font:500 15px Inter;opacity:${fade(lt, 0)}"><span style="color:${P.mute}">On resume</span>&nbsp; ${claim}</div>`;
  // waveform while Lynk asks
  for (let i = 0; i < 26; i++) { const a = asking ? Math.abs(Math.sin(lt * 13 + i * 0.8)) * 30 + 4 : 4; h += `<div class="abs" style="left:${220 + i * 9}px;top:${590 - a / 2}px;width:4px;height:${a}px;border-radius:2px;background:${P.lynk};opacity:.9"></div>`; }
  const q = pop(lt, askAt, 0.3);
  if (q > 0) h += `<div class="v7" style="left:470px;top:578px;padding:14px 22px;border-radius:18px 18px 18px 4px;background:${P.lynkD};font:600 26px Inter;letter-spacing:-.02em;transform:scale(${q});transform-origin:0 100%">${ask}</div>`;
  const v = pop(lt, vAt, 0.32);
  if (v > 0) { const ok = verdict === 'ok';
    h += `<div class="v7" style="left:${ok ? 1000 : 960}px;top:440px;padding:12px 20px;border-radius:12px;font:600 22px Inter;letter-spacing:-.01em;background:${ok ? 'rgba(20,60,36,.92)' : 'rgba(70,18,16,.92)'};color:${ok ? P.green : P.red};border:1px solid ${ok ? 'rgba(74,222,128,.45)' : 'rgba(255,90,78,.45)'};transform:scale(${v})">${ok ? '✓ Held up' : '✗ Didn’t hold up'}</div>`; }
  F.html += h;
}

// browser window. page: 'start' (mylynk.ai with website field) or 'blank'
export function browser(lt, { url = 'mylynk.ai', urlA = -1, urlB = -1, site = 'ledgerbox.in', siteA = 0.2, siteB = 0.8, paste = false, submitAt = 99 } = {}) {
  const u = urlA < 0 ? url : typed(url, lt, urlA, urlB), pageOn = urlA < 0 || lt > urlB + 0.1;
  const v = paste ? (lt > siteA ? site : '') : typed(site, lt, siteA, siteB);
  const flash = paste ? 1 - range(lt, siteA, siteA + 0.35) : 0;
  const sub = lt > submitAt, sp = pop(lt, submitAt, 0.25);
  return `<div class="v7card" style="left:110px;top:70px;width:1060px;height:600px;overflow:hidden;background:#0f0f11">
   <div style="height:52px;display:flex;align-items:center;gap:8px;padding:0 18px;border-bottom:1px solid ${P.line};background:#18181b">
    ${['#ff5f57', '#febc2e', '#28c840'].map((c) => `<i style="width:12px;height:12px;border-radius:50%;background:${c};display:block"></i>`).join('')}
    <div style="margin-left:24px;flex:1;height:32px;border-radius:9px;background:#0f0f11;display:flex;align-items:center;padding:0 14px;font:400 15px Inter;color:#cfcfd4">${u}${urlA >= 0 && lt < urlB + 0.1 ? caret(lt) : ''}</div></div>
   ${pageOn ? `<div style="padding:90px 0 0;text-align:center;opacity:${urlA < 0 ? 1 : fade(lt, urlB + 0.1, 0.2)}">
     <img src="./assets/Logo_mylynkai.png" style="width:190px">
     <div style="font:600 52px/1.05 Inter;font-variation-settings:'opsz' 32;letter-spacing:-.04em;margin:26px 0 14px">Bring us one open role.</div>
     <div style="font:400 19px Inter;color:${P.mute}">Start with your company’s website.</div>
     <div style="margin:40px auto 0;width:560px;display:flex;gap:10px">
      <div style="flex:1;height:58px;border-radius:14px;border:1px solid ${v ? 'rgba(139,155,255,.6)' : P.line};background:rgba(139,155,255,${0.06 + flash * 0.25});display:flex;align-items:center;padding:0 20px;font:500 20px Inter;color:${v ? P.ink : '#55545a'};text-align:left">${v || 'yourcompany.com'}${!paste && lt > siteA && lt < siteB + 0.3 ? caret(lt) : ''}</div>
      <div style="height:58px;padding:0 24px;border-radius:14px;background:${sub ? P.green : P.lynkD};display:flex;align-items:center;font:600 18px Inter;color:${sub ? '#06210f' : '#fff'};transform:scale(${sub ? lerp(0.9, 1, sp) : 1})">${sub ? '✓ Reading' : 'Start'}</div></div></div>` : ''}
  </div>`;
}

// Lynk reads the company: context cards build around the URL
const FACTS = [['Product', 'Payments infra for Indian SMBs'], ['Stage', 'Series A'], ['Stack', 'Go · Postgres · Kafka'], ['Team', '14 engineers'], ['Customers', '2,300 merchants'], ['Hiring', '10 engineers by March']];
export function companyCards(lt, { a = 0.15, step = 0.22 } = {}) {
  let h = `<div class="v7" style="left:0;width:1280px;top:96px;text-align:center"><span class="v7pill" style="font-size:17px">🌐 ledgerbox.in</span></div>`;
  h += blob(64, { x: 608, y: 150, blink: blinkAt(lt, 1.1) });
  const pages = Math.round(42 * easeOut(range(lt, a, a + step * 6)));
  h += `<div class="v7lbl v7tab" style="position:absolute;left:0;width:1280px;text-align:center;top:228px">Lynk read ${pages} pages</div>`;
  FACTS.forEach(([k, v], i) => {
    const p = easeOut(range(lt, a + i * step, a + i * step + 0.35)); if (p <= 0) return;
    const x = 190 + (i % 3) * 306, y = 290 + Math.floor(i / 3) * 150;
    const hi = i === 5;
    h += `<div class="v7card" style="left:${x}px;top:${y + (1 - p) * 18}px;width:286px;height:126px;padding:22px 24px;opacity:${p};${hi ? `border-color:rgba(139,155,255,.55);background:#181a2a` : ''}">
      <div class="v7lbl">${k}</div><div style="font:600 21px/1.3 Inter;letter-spacing:-.015em;margin-top:12px;color:${hi ? '#dfe3ff' : P.ink}">${v}</div></div>`;
  });
  return h;
}

// the role, in plain words, turns into criteria chips
export function roleInput(lt, { a = 0.05, d = 0.9 } = {}) {
  const s = 'A senior backend engineer who’s owned payments on-call.';
  const chips = ['Senior', 'Backend', 'Payments', 'Owned on-call', '5–8 years'];
  let c = '';
  chips.forEach((t, i) => { const p = pop(lt, a + d + 0.05 + i * 0.07, 0.28); if (p > 0) c += `<span class="v7pill" style="transform:scale(${p});border-color:rgba(139,155,255,.5);background:rgba(139,155,255,.12);color:#dfe3ff;font-size:17px">${t}</span>`; });
  return `<div class="v7card" style="left:200px;top:190px;width:880px;padding:36px 40px">
    <div class="v7lbl">Who do you need?</div>
    <div style="font:500 32px/1.3 Inter;letter-spacing:-.02em;margin:16px 0 26px;min-height:42px">${typed(s, lt, a, a + d)}${lt < a + d + 0.2 ? caret(lt) : ''}</div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;min-height:40px">${c}</div></div>`;
}

// candidates: read (stream + counter) → rank (sort) → pick (top 5) → call (phones ring)
const CANDS = [
  ['Meera Krishnan', 'Platform Engineer · Fintech', 94], ['Rahul Desai', 'Backend Engineer', 61], ['Arjun Rao', 'Senior Backend · Payments', 91],
  ['Sneha Iyer', 'SDE II', 55], ['Priya Sharma', 'Senior Platform Engineer', 96], ['Kabir Malhotra', 'Full-stack Developer', 48],
  ['Farhan Ali', 'Backend Engineer · UPI', 88], ['Tanvi Joshi', 'Software Engineer', 52], ['Rohan Mehra', '“10x engineer”', 83], ['Ishaan Gupta', 'Data Engineer', 40],
];
export function candidates(lt, { read = [0, 1], rank = 1.1, pick = 1.6, call = 2.1, total = 3214 } = {}) {
  const order = CANDS.map((c, i) => i);
  const sorted = [...order].sort((a, b) => CANDS[b][2] - CANDS[a][2]);
  const rk = easeInOut(range(lt, rank, rank + 0.45));
  const scroll = (1 - easeOut(range(lt, read[0], read[1]))) * 900;
  const count = Math.round(total * easeOut(range(lt, read[0], read[1] + 0.2)));
  let h = `<div class="v7card" style="left:200px;top:70px;width:880px;height:600px;overflow:hidden">
    <div style="display:flex;justify-content:space-between;align-items:center;padding:26px 32px 18px;border-bottom:1px solid ${P.line}">
     <div style="font:600 22px Inter;letter-spacing:-.02em">Senior Backend Engineer</div>
     <div class="v7tab" style="font:500 16px Inter;color:${P.mute}"><b style="color:${P.ink};font-weight:600">${count.toLocaleString('en-IN')}</b> candidates read</div></div>`;
  CANDS.forEach((c, i) => {
    const y0 = 90 + i * 52 + scroll, y1 = 90 + sorted.indexOf(i) * 52;
    const y = lerp(y0, y1, rk);
    const top = sorted.indexOf(i) < 5, dim = top ? 1 : 1 - 0.75 * smooth(range(lt, pick, pick + 0.3));
    const glow = top ? smooth(range(lt, pick, pick + 0.3)) : 0;
    const ci = sorted.indexOf(i), ringA = call + ci * 0.12, ring = top && lt > ringA;
    const st = !ring ? '' : lt < ringA + 0.45 ? `<span style="color:${P.lynk}">● Calling…</span>` : `<span style="color:${P.green}">● On call</span>`;
    h += `<div class="abs" style="left:24px;right:24px;top:${y}px;height:46px;display:flex;align-items:center;gap:14px;padding:0 12px;border-radius:12px;opacity:${dim};background:rgba(139,155,255,${0.1 * glow});box-shadow:inset 0 0 0 1px rgba(139,155,255,${0.35 * glow})">
      <span style="width:30px;height:30px;border-radius:50%;background:#2a2b31;display:grid;place-items:center;font:600 12px Inter;color:#cfcfd4">${c[0].split(' ').map((s) => s[0]).join('')}</span>
      <span style="width:220px;font:600 16px Inter">${c[0]}</span><span style="flex:1;font:400 15px Inter;color:${P.mute}">${c[1]}</span>
      <span style="width:150px;font:500 14px Inter;text-align:right">${st}</span>
      <span style="width:120px;height:6px;border-radius:3px;background:#26272c;position:relative;overflow:hidden"><i style="position:absolute;left:0;top:0;bottom:0;width:${c[2] * rk + 30 * (1 - rk)}%;background:${top && rk > 0.5 ? P.lynk : '#4a4b52'};border-radius:3px"></i></span>
      <span class="v7tab" style="width:36px;text-align:right;font:600 15px Inter;color:${rk > 0.5 ? P.ink : P.mute}">${rk > 0.5 ? c[2] : '··'}</span></div>`;
  });
  return h + '</div>';
}

// interview report card
export function reportCard(lt, { x = 300, y = 120, w = 680, a = 0, name = 'Meera Krishnan', role = 'Platform Engineer · Fintech', green = true } = {}) {
  const rows = [['Claims made', 'Led a payments migration for 4M users'], ['Held up', 'Explained the cutover failure and the idempotency fix'], ['Still open', 'Hasn’t managed a team yet']];
  const p = easeOut(range(lt, a, a + 0.4));
  let r = '';
  rows.forEach(([k, v], i) => { const q = fade(lt, a + 0.25 + i * 0.18, 0.25); const col = i === 1 ? P.green : i === 2 ? '#e9c46a' : P.ink;
    r += `<div style="display:flex;gap:20px;padding:18px 0;border-top:1px solid ${P.line};opacity:${q}"><span class="v7lbl" style="width:130px;flex:none;padding-top:4px">${k}</span><span style="font:500 20px/1.35 Inter;letter-spacing:-.01em;color:${col}">${i === 1 ? '✓ ' : ''}${v}</span></div>`; });
  return `<div class="v7card" style="left:${x}px;top:${y + (1 - p) * 20}px;width:${w}px;padding:30px 36px 14px;opacity:${p};${green ? 'box-shadow:0 40px 120px rgba(0,0,0,.55),0 0 0 1px rgba(74,222,128,.25)' : ''}">
   <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px"><div><div class="v7lbl">Interview report</div><div style="font:600 28px Inter;letter-spacing:-.025em;margin-top:10px">${name}</div><div style="font:400 16px Inter;color:${P.mute};margin-top:4px">${role}</div></div>
   <span class="v7pill" style="color:${P.green};border-color:rgba(74,222,128,.4);background:rgba(74,222,128,.08)">High match</span></div>${r}</div>`;
}

// the shortlist lands on the founder's screen
const SHORT = [['Priya Sharma', 'Senior Platform Engineer', 'High match', 'Payments migration, 4M users', 'Owned on-call for 2 years'],
  ['Arjun Rao', 'Senior Backend · Payments', 'High match', 'Cut p99 from 380 to 90 ms', 'Walked through the Kafka redesign'],
  ['Meera Krishnan', 'Platform Engineer · Fintech', 'Worth a call', 'Owns billing infra today', 'Explained the cutover fix']];
export function shortlist(lt, { a = 0.1, step = 0.32 } = {}) {
  let h = `<div class="v7" style="left:110px;top:92px"><div class="v7lbl">Your shortlist · Senior Backend Engineer</div><div class="kt" style="position:relative;font-size:44px;margin-top:12px">3 ready to meet</div></div>`;
  SHORT.forEach(([n, r, b, c1, c2], i) => {
    const p = easeOut(range(lt, a + i * step, a + i * step + 0.4)); if (p <= 0) return;
    const hm = b === 'High match';
    h += `<div class="v7card" style="left:${110 + i * 360}px;top:${250 + (1 - p) * 40}px;width:340px;height:330px;padding:26px 26px;opacity:${p}">
     <span class="v7pill" style="font-size:13px;padding:6px 11px;color:${hm ? P.green : '#e9c46a'};border-color:${hm ? 'rgba(74,222,128,.4)' : 'rgba(233,196,106,.4)'}">${b}</span>
     <div style="font:600 24px Inter;letter-spacing:-.02em;margin-top:18px">${n}</div><div style="font:400 15px Inter;color:${P.mute};margin-top:4px">${r}</div>
     <div style="margin-top:26px;display:grid;gap:12px">${[c1, c2].map((t) => `<div style="display:flex;gap:10px;font:500 15.5px/1.35 Inter"><span style="color:${P.green}">✓</span><span>${t}</span></div>`).join('')}</div>
     <div class="v7lbl" style="position:absolute;left:26px;bottom:24px;color:${P.lynk}">Held up on the call</div></div>`;
  });
  return h;
}

// end card: Lynk, wordmark, line, CTA
export function endCard(F, lt, { line = 'Hire what *holds up.*', sub = 'Bring us one open role', a = 0, lineA = null, subA = null } = {}) {
  bg(F, '#000');
  const s = backOut(range(lt, a, a + 0.45));
  if (s > 0.02) { const w = 300 * s, h = 220 * s; tile(F, [640 - w / 2, 70 + (220 - h) / 2, w, h], CAST.lynkVoid, { blink: blinkAt(lt, a + 1.4), radius: 0, maskColor: '#000' }); }
  const o = fade(lt, a + 0.25, 0.35);
  F.html += `<img src="./assets/Logo_mylynkai.png" class="abs" style="left:530px;top:${300 + (1 - o) * 8}px;width:220px;opacity:${o}">`;
  F.html += kt(line, lt, { a: lineA ?? a + 0.45, y: 410, size: 60 });
  if (!sub) return;
  const c = fade(lt, subA ?? a + 0.95, 0.3);
  F.html += `<div class="v7" style="left:0;width:1280px;top:510px;text-align:center;opacity:${c}"><span style="font:500 19px Inter;color:${P.mute}">${sub}</span>&nbsp;&nbsp;<span class="v7pill" style="background:${P.lynkD};border-color:${P.lynkD};font-weight:600">mylynk.ai</span></div>`;
}

// the founder as presenter, pale wall, AlgoExpert framing
export function presenter(F, lt, { talk = true, dist = 1.15 } = {}) {
  F.clear = P.wall;
  F.tile([0, 0, 1280, 720], CAST.presenter, F.t, { talk, dist, armW: 0 });
}

/* ---------------- timeline: shots sized to their VO lines ----------------
   spec.lines = [[lineId, offset | (L) => offset, who?]] ; L = {lineId: seconds}. Shot length = last line end + tail (>= min). */
let LD = {};
try { LD = Object.fromEntries((await (await fetch('./assets/lines_v7.json')).json()).map((l) => [l.id, l])); } catch (e) { /* VO not generated yet */ }
const EST = { H: 0.3, C: 0.3 };
export const lineLen = (id, text) => (LD[id] ? LD[id].duration : (text || '').split(' ').length * EST[id[0]] + 0.2);
const WHO = { NARR: 'NARR', FOUNDER: 'FOUNDER', CAND1: 'ROHAN' };
export function timeline(SH, TEXT) {
  const L = {}; for (const id in TEXT) L[id] = lineLen(id, TEXT[id][1]);
  let cur = 0; const cues = [], shots = [];
  for (const s of SH) {
    const at = {}; let end = 0;
    for (const [id, off, who] of s.lines || []) { const o = typeof off === 'function' ? off(L) : off; at[id] = o; end = Math.max(end, o + L[id]); cues.push({ id, shot: s.id, start: cur + o, who: who || WHO[LD[id]?.character || TEXT[id][0]] || TEXT[id][0], text: TEXT[id][1], dur: L[id] }); }
    const dur = Math.max(s.min || 0.6, end + (s.tail ?? 0.2));
    const o = { ...s, start: cur, end: cur + dur, dur, at, L };
    const raw = s.fn; o.fn = (lt, d, F) => raw(lt, d, F, o);
    shots.push(o); cur += dur;
  }
  return { SHOTS: shots, TOTAL: cur, CUES: cues, L };
}
