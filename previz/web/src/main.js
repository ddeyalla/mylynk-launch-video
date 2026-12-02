import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { buildOffice, buildTileSet, buildVoid } from './sets.js';
import { POSES, mixPose } from './lib.js';
import { preloadHumans, AVATARS, IDLE } from './human.js';
import { loadClips } from './mocap.js';
// ?film=hero|cut30 loads a film from src/films/; no param plays the v6 animatic
const FILM = new URLSearchParams(location.search).get('film');
const { SHOTS, TOTAL, CUES, SFX, SPEED } = await import(FILM ? `./films/${FILM}.js` : './shots.js');

const W = 1280, H = 720;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.1;
RectAreaLightUniformsLib.init();
renderer.outputColorSpace = THREE.SRGBColorSpace;

// CC0 HDRIs from Poly Haven: image-based ambient + reflections
const pmrem = new THREE.PMREMGenerator(renderer);
const hdr = async (f) => { const t = await new RGBELoader().loadAsync(`./assets/hdri/${f}.hdr`); t.mapping = THREE.EquirectangularReflectionMapping; const e = pmrem.fromEquirectangular(t).texture; t.dispose(); return e; };
const [envRoom, envStudio] = await Promise.all([hdr('lythwood_lounge'), hdr('brown_photostudio_02')]);
await preloadHumans([...new Set(Object.values(AVATARS).map((a) => a.url))]);
const LIP = await (await fetch(`./assets/lipsync${FILM ? '_v7' : ''}.json`)).json();
// CMU mocap: standing idle (40_10 wait for bus), seated idle (13_04), talking gestures (18_08 conversation)
await loadClips({ idle: { url: './assets/mocap/40_10.bvh', start: 2, end: 50 }, sitIdle: { url: './assets/mocap/13_04.bvh', start: 3, end: 38 }, talk: { url: './assets/mocap/18_08.bvh', start: 1, end: 17 } });
const O = buildOffice(), T = buildTileSet(), V = buildVoid();
// cue speaker -> cast key (VO is off-screen: no lips)
const WHO = { PRIYA: 'investor', 'MR MEHTA': 'board', ROHAN: 'c10x', ANANYA: 'cNotice', KABIR: 'cCounter', FOUNDER: 'founder', LYNK: 'lynk' };
function talkWeight(k, t) {
  let w = 0;
  for (const c of CUES) { if (WHO[c.who] !== k) continue; const e = c.start + (LIP.lines[c.id] ? LIP.lines[c.id].frames.length / 24 : 1.5); w = Math.max(w, Math.min(1, (t - c.start + 0.25) / 0.35, (e + 0.35 - t) / 0.45)); }
  return Math.max(0, w);
}
function speaking(t) {
  const s = {};
  for (const c of CUES) {
    const k = WHO[c.who], tr = LIP.lines[c.id]; if (!k || !tr) continue;
    const f = Math.floor((t - c.start) * tr.fps);
    if (f >= 0 && f < tr.frames.length) s[k] = { frame: tr.frames[f], env: tr.env[f] };
  }
  return s;
}
// natural blinks, de-synced per character
const BL = { founder: 0.3, investor: 1.1, board: 2.0, c10x: 0.7, cNotice: 1.6, cCounter: 2.4 };
const blinkOf = (k, t) => { const x = ((t + (BL[k] || 0)) % 3.3) / 0.16; return x > 1 ? 0 : Math.sin(x * Math.PI); };
// resting expression per character (ARKit-style AK_ shapes in the Rocketbox facial rig)
const EXPR = {
  founder: { AK_03_BrowInnerUp: 0.12, AK_36_MouthPressLeft: 0.1, AK_37_MouthPressRight: 0.1 },
  investor: { AK_44_MouthSmileLeft: 0.55, AK_45_MouthSmileRight: 0.55, AK_07_CheekSquintLeft: 0.3, AK_08_CheekSquintRight: 0.3, AK_04_BrowOuterUpLeft: 0.25, AK_05_BrowOuterUpRight: 0.25 },
  board: { AK_01_BrowDownLeft: 0.35, AK_02_BrowDownRight: 0.35, AK_30_MouthFrownLeft: 0.2, AK_31_MouthFrownRight: 0.2 },
  c10x: { AK_44_MouthSmileLeft: 0.45, AK_45_MouthSmileRight: 0.12, AK_04_BrowOuterUpLeft: 0.2, AK_19_EyeSquintLeft: 0.2 },
  cNotice: { AK_03_BrowInnerUp: 0.2, AK_42_MouthShrugLower: 0.15, AK_44_MouthSmileLeft: 0.15, AK_45_MouthSmileRight: 0.15 },
  cCounter: { AK_03_BrowInnerUp: 0.45, AK_30_MouthFrownLeft: 0.15, AK_31_MouthFrownRight: 0.15, AK_11_EyeLookDownLeft: 0.25, AK_12_EyeLookDownRight: 0.25 },
};
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let shotExpr = {};
function exprOf(k, t, sp) {
  const e = { ...(EXPR[k] || {}), ...(shotExpr[k] || {}) };
  // brows lift on stressed syllables while talking
  if (sp[k]) { const a = sp[k].env || 0; e.AK_03_BrowInnerUp = (e.AK_03_BrowInnerUp || 0) + a * 0.35; e.AK_04_BrowOuterUpLeft = (e.AK_04_BrowOuterUpLeft || 0) + a * 0.2; e.AK_05_BrowOuterUpRight = (e.AK_05_BrowOuterUpRight || 0) + a * 0.2; }
  // eye darts: a small saccade every 0.9 s, both eyes together
  const seg = Math.floor((t + (BL[k] || 0) * 3) / 0.9), h = hash(seg + k.length * 13) - 0.5, v = hash(seg * 3.1 + 7);
  const add = (n, w) => { e[n] = (e[n] || 0) + w; }, m = Math.abs(h) * 0.35;
  if (h > 0) { add('AK_15_EyeLookOutLeft', m); add('AK_14_EyeLookInRight', m); } else { add('AK_13_EyeLookInLeft', m); add('AK_16_EyeLookOutRight', m); }
  if (v > 0.75) { add('AK_17_EyeLookUpLeft', 0.15); add('AK_18_EyeLookUpRight', 0.15); }
  return e;
}
const face = (p, k, t, sp) => p && p.setFace && p.setFace(sp[k] ? sp[k].frame : null, LIP.visemes, blinkOf(k, t), exprOf(k, t, sp));
O.scene.environment = envRoom; O.scene.environmentIntensity = 0.45;
V.scene.environment = envRoom; V.scene.environmentIntensity = 0.12;
T.scene.environment = envStudio; T.scene.environmentIntensity = 0.5;
const SCN = { office: O.scene, tile: T.scene, void: V.scene };
const cam = new THREE.PerspectiveCamera(40, W / H, 0.02, 60);
// full-frame 3D shots go through a post chain: MSAA -> ground-contact AO -> lens depth of field -> tone map
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
const rpass = new RenderPass(O.scene, cam); composer.addPass(rpass);
const gtao = new GTAOPass(O.scene, cam, W, H); gtao.updateGtaoMaterial({ radius: 0.35, distanceFallOff: 1, thickness: 1, scale: 1 }); gtao.blendIntensity = 0.85; composer.addPass(gtao);
const bokeh = new BokehPass(O.scene, cam, { focus: 1.5, aperture: 0.0075, maxblur: 0.012 }); composer.addPass(bokeh);
composer.addPass(new OutputPass());
let focusDist = 1.5;
let lastRect = [0, 0, W, H];

const GRADES = {
  none: 'transparent',
  teal: 'rgba(40,150,160,.32)',
  night: 'rgba(30,70,140,.45)',
  cool: 'rgba(90,120,200,.22)',
  warm: 'rgba(255,170,90,.28)',
};

let boardKey = '', phoneKey = '';
function setBoard(st) { const k = JSON.stringify(st); if (k !== boardKey) { boardKey = k; O.board.redraw(st); } }
function setPhone(st) { const k = JSON.stringify(st); if (k !== phoneKey) { phoneKey = k; O.phoneScreen.redraw(st); } }

function resetOffice() {
  O.setLight('day');
  const f = O.founder; f.root.visible = true; f.root.position.set(0, 0, -1.78); f.root.rotation.set(0, 0, 0); f.pose(POSES.sit);
  O.guest.root.visible = false;
  O.lynk.group.visible = false; O.lynk.group.rotation.set(0, 0, 0); O.lynk.body.rotation.set(0, 0, 0); O.lynk.set();
  O.chair.visible = true; O.laptop.visible = true; O.pile.visible = true; O.phone.rotation.y = -0.35; O.hinge.rotation.x = 0.28;
  setBoard({ droop: 0, crossed: 1 }); setPhone({ on: 0 });
}

function viewport(rect) {
  const [x, y, w, h] = rect.map(Math.round);
  renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h); renderer.setScissorTest(true);
  return w / h;
}

function makeF(t) {
  const F = { t: t * SPEED, html: '', grade: 'none', clear: '#000', O, T, V, speak: speaking(t), expr: {} };
  F.cam = (pos, look, fov = 40, up = [0, 1, 0]) => { cam.up.set(...up); cam.position.set(...pos); cam.fov = fov; cam.lookAt(...look); focusDist = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]); F.focus = focusDist; };
  F.render = (key, rect = [0, 0, W, H]) => {
    cam.aspect = viewport(rect); cam.updateProjectionMatrix(); lastRect = rect;
    const full = rect[0] === 0 && rect[1] === 0 && rect[2] === W && rect[3] === H;
    if (key === 'office') face(O.founder, 'founder', F.t, F.speak); else if (key === 'void') face(V.founder, 'founder', F.t, F.speak);
    if (full) { HOOK.render && HOOK.render(key, cam, F); if (COMP && key !== 'void') { COMP.bg = key; return; } }
    if (!full) { renderer.render(SCN[key], cam); return; }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
    rpass.scene = gtao.scene = bokeh.scene = SCN[key];
    gtao.enabled = key !== 'void';
    bokeh.uniforms.focus.value = F.focus ?? focusDist; bokeh.uniforms.aperture.value = F.aperture ?? (key === 'office' ? 0.0075 : 0.004);
    composer.render();
  };
  F.project = (p) => { const v = new THREE.Vector3(...p).project(cam); const [x, y, w, h] = lastRect; return [x + (v.x + 1) / 2 * w, y + (1 - v.y) / 2 * h]; };
  F.board = setBoard; F.phone = setPhone;
  F.tile = (rect, cfg, tt, opts = {}) => {
    const p = T.configure(cfg);
    if (p) {
      p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
      const talk = opts.talk ? 1 : 0, still = opts.still || !opts.talk;
      const pose = { ...POSES.stand, lSh: [-0.2, 0, 0.12], rSh: [-0.2, 0, -0.12], ...(opts.pose || {}) };
      // motion comes from the mocap layer: idle, blended to talking gestures while this character speaks
      pose.moT = tt; pose.moTalk = still ? 0 : talkWeight(cfg.id, F.t / SPEED + (tt - F.t) / SPEED); pose.moW = still && opts.frozen ? 0 : 1;
      pose.rEl = opts.pose?.rEl ?? -0.35; pose.moArmW = opts.armW;
      p.pose(pose); face(p, cfg.id, F.t + (opts.tOff || 0), opts.frozen ? {} : F.speak);
      const hp = new THREE.Vector3(); (p.J.head || p.root).getWorldPosition(hp);
      const dist = opts.dist || 0.95;
      T.cam.position.set(hp.x + 0.04, hp.y + 0.07, hp.z + dist); T.cam.lookAt(hp.x, hp.y - 0.03, hp.z);
    } else if (cfg.lynk) {
      T.lynk.set({ blink: opts.blink || 0, squash: opts.squash || 0 });
      T.cam.position.set(0, 1.6, 0.9); T.cam.lookAt(0, 1.55, 0);
    }
    T.scene.background = new THREE.Color(cfg.wall || '#222');
    T.cam.aspect = 16 / 9; T.cam.updateProjectionMatrix();
    HOOK.tile && HOOK.tile(cfg, p, F);
    if (COMP) { COMP.tiles.push({ rect, id: cfg.id, off: Math.round((tt - F.t) / SPEED * 24) }); lastRect = rect; return; }
    T.cam.aspect = viewport(rect); T.cam.updateProjectionMatrix();
    renderer.render(T.scene, T.cam); lastRect = rect;
  };
  return F;
}

// bake hooks (tools/bake.py) and comp mode (?comp=v7: draw Blender renders from web/blender/ under the same overlays)
const HOOK = {};
const COMP_DIR = new URLSearchParams(location.search).get('comp');
let COMP = null, MANIFEST = null;
if (COMP_DIR) { MANIFEST = await (await fetch(`./blender/manifest.json`)).json(); canvas.style.visibility = 'hidden'; }
const feedFrame = (name, f) => { const r = MANIFEST[name]; if (!r) return null; const n = r[1] - r[0]; return r[0] + ((((f - r[0]) % n) + n) % n); };
function compDraw(shot, f) {
  const pad = (n) => String(n).padStart(5, '0'); let h = '';
  if (COMP.bg) h += `<img class="cbg" src="./blender/${shot.id}/f_${pad(f)}.png">`;
  for (const t of COMP.tiles) {
    const name = `feed_${t.id}_${shot.id}`, ff = feedFrame(name, f + t.off); if (ff == null) continue;
    const [x, y, w, hh] = t.rect.map(Math.round);
    h += `<img class="ctile" src="./blender/${name}/f_${pad(ff)}.png" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px">`;
  }
  document.getElementById('comp').innerHTML = h;
}
const ui = document.getElementById('ui'), grade = document.getElementById('grade'), burn = document.getElementById('burn'), sub = document.getElementById('sub');
let BURN = new URLSearchParams(location.search).has('burnin');

export function renderAt(t) {
  t = Math.max(0, Math.min(TOTAL - 1e-4, t));
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const lt = t - shot.start;
  resetOffice();
  IDLE.t = t * SPEED; shotExpr = {};
  const F = makeF(t);
  // shots set F.expr before drawing; tiles read it live, office faces are applied after the shot code
  Object.defineProperty(F, 'expr', { get: () => shotExpr, set: (v) => { shotExpr = v; } });
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.setClearColor(0x000000, 0); renderer.clear();
  O.founder.talk = V.founder.talk = talkWeight('founder', t);
  if (COMP_DIR) COMP = { bg: null, tiles: [] };
  shot.fn(lt * SPEED, shot.dur * SPEED, F);
  if (COMP) { compDraw(shot, Math.round(t * 24)); canvas.style.visibility = shot.id === 'S08' ? 'visible' : 'hidden'; }
  // clear color for regions not drawn: fill via DOM background
  document.getElementById('stage').style.background = F.clear;
  ui.innerHTML = F.html;
  const fr = Math.round(t * 24); document.getElementById('grain').style.transform = `translate(${(fr * 37) % 64 - 32}px, ${(fr * 53) % 64 - 32}px)`;
  grade.style.background = GRADES[F.grade] || 'transparent';
  burn.style.display = BURN ? 'block' : 'none';
  burn.textContent = `${shot.id} · ${shot.title}   ${fmt(t)}`;
  const cue = CUES.find((c) => t >= c.start && t < c.start + (c.dur || 2.2));
  sub.style.display = BURN && cue ? 'block' : 'none'; if (cue) sub.textContent = `${cue.who}: ${cue.text}`;
  return shot.id;
}
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

window.PREVIZ_INTERNAL = { O, T, V, cam, SCN, HOOK, getFocus: () => focusDist, renderAt: (t) => renderAt(t) };
window.PREVIZ = {
  renderAt, TOTAL, CUES, SFX,
  setBurn: (b) => { BURN = b; },
  setCueDur: (m) => CUES.forEach((c) => { if (m[c.id]) c.dur = m[c.id]; }),
  shots: SHOTS.map(({ fn, ...s }) => s),
  // export the office scene exactly as posed at time t (bones, morphs, camera) for a Blender look-dev render
  exportOffice: async (t) => {
    renderAt(t);
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const c = cam.clone(); c.name = 'ShotCam'; O.scene.add(c);
    const glb = await new GLTFExporter().parseAsync(O.scene, { binary: true, onlyVisible: true });
    O.scene.remove(c);
    let bin = ''; const u = new Uint8Array(glb); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
    return { glb: btoa(bin), cam: { pos: cam.position.toArray(), quat: cam.quaternion.toArray(), fov: cam.fov, focus: focusDist } };
  },
};
await document.fonts.ready;
await Promise.all(['600 40px Caveat', '700 40px Caveat', '400 20px Inter', '700 20px Inter', '600 40px Inter', 'italic 400 40px "Instrument Serif"', '400 40px "Instrument Serif"'].map((f) => document.fonts.load(f)));
boardKey = ''; phoneKey = ''; resetOffice();
renderAt(Number(new URLSearchParams(location.search).get('t') || 0));
window.PREVIZ_READY = true;
