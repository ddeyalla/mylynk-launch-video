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
import { preloadHumans, AVATARS } from './human.js';
import { SHOTS, TOTAL, CUES, SFX } from './shots.js';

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
const LIP = await (await fetch('./assets/lipsync.json')).json();
const O = buildOffice(), T = buildTileSet(), V = buildVoid();
// cue speaker -> cast key (VO is off-screen: no lips)
const WHO = { PRIYA: 'investor', 'MR MEHTA': 'board', ROHAN: 'c10x', ANANYA: 'cNotice', KABIR: 'cCounter', FOUNDER: 'founder', LYNK: 'lynk' };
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
const face = (p, k, t, sp) => p && p.setFace && p.setFace(sp[k] ? sp[k].frame : null, LIP.visemes, blinkOf(k, t));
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
  const F = { t, html: '', grade: 'none', clear: '#000', O, T, V, speak: speaking(t) };
  F.cam = (pos, look, fov = 40, up = [0, 1, 0]) => { cam.up.set(...up); cam.position.set(...pos); cam.fov = fov; cam.lookAt(...look); focusDist = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]); F.focus = focusDist; };
  F.render = (key, rect = [0, 0, W, H]) => {
    cam.aspect = viewport(rect); cam.updateProjectionMatrix(); lastRect = rect;
    const full = rect[0] === 0 && rect[1] === 0 && rect[2] === W && rect[3] === H;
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
      const pose = { ...POSES.stand, lSh: [-0.2, 0, 0.12], rSh: [-0.2, 0, -0.12] };
      if (!still) {
        pose.headRx = Math.sin(tt * 7.3) * 0.05 * talk; pose.headRy = Math.sin(tt * 1.7) * 0.12; pose.headRz = Math.sin(tt * 2.3) * 0.04;
        pose.spineRy = Math.sin(tt * 1.1) * 0.05;
        pose.rSh = [-0.25 - Math.sin(tt * 3.1) * 0.08, 0, -0.12]; pose.rEl = -1.2 - Math.sin(tt * 4.2) * 0.2;
      }
      p.pose(pose); face(p, cfg.id, F.t + (opts.tOff || 0), opts.frozen ? {} : F.speak);
      const hp = new THREE.Vector3(); (p.J.head || p.root).getWorldPosition(hp);
      const dist = opts.dist || 0.95;
      T.cam.position.set(hp.x + 0.04, hp.y + 0.07, hp.z + dist); T.cam.lookAt(hp.x, hp.y - 0.03, hp.z);
    } else if (cfg.lynk) {
      T.lynk.set({ blink: opts.blink || 0, squash: opts.squash || 0 });
      T.cam.position.set(0, 1.6, 0.9); T.cam.lookAt(0, 1.55, 0);
    }
    T.scene.background = new THREE.Color(cfg.wall || '#222');
    T.cam.aspect = viewport(rect); T.cam.updateProjectionMatrix();
    renderer.render(T.scene, T.cam); lastRect = rect;
  };
  return F;
}

const ui = document.getElementById('ui'), grade = document.getElementById('grade'), burn = document.getElementById('burn'), sub = document.getElementById('sub');
let BURN = new URLSearchParams(location.search).has('burnin');

export function renderAt(t) {
  t = Math.max(0, Math.min(TOTAL - 1e-4, t));
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const lt = t - shot.start;
  resetOffice();
  const F = makeF(t);
  face(O.founder, 'founder', t, F.speak); face(V.founder, 'founder', t, F.speak);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.setClearColor(0x000000, 0); renderer.clear();
  shot.fn(lt, shot.dur, F);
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

window.PREVIZ = {
  renderAt, TOTAL, CUES, SFX,
  setBurn: (b) => { BURN = b; },
  setCueDur: (m) => CUES.forEach((c) => { if (m[c.id]) c.dur = m[c.id]; }),
  shots: SHOTS.map(({ fn, ...s }) => s),
};
await document.fonts.ready;
await Promise.all(['600 40px Caveat', '700 40px Caveat', '400 20px Inter', '700 20px Inter'].map((f) => document.fonts.load(f)));
boardKey = ''; phoneKey = ''; resetOffice();
renderAt(Number(new URLSearchParams(location.search).get('t') || 0));
window.PREVIZ_READY = true;
