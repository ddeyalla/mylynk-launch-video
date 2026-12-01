import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildOffice, buildTileSet, buildVoid } from './sets.js';
import { POSES, mixPose } from './lib.js';
import { SHOTS, TOTAL, CUES, SFX } from './shots.js';

const W = 1280, H = 720;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const O = buildOffice(), T = buildTileSet(), V = buildVoid();
for (const s of [O, T, V]) { s.scene.environment = env; s.scene.environmentIntensity = 0.35; }
const SCN = { office: O.scene, tile: T.scene, void: V.scene };
const cam = new THREE.PerspectiveCamera(40, W / H, 0.02, 60);
let lastRect = [0, 0, W, H];

const GRADES = {
  none: 'transparent',
  teal: 'rgba(40,150,160,.55)',
  night: 'rgba(30,70,140,.55)',
  cool: 'rgba(90,120,200,.35)',
  warm: 'rgba(255,165,80,.55)',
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
  const F = { t, html: '', grade: 'none', clear: '#000', O, T, V };
  F.cam = (pos, look, fov = 40, up = [0, 1, 0]) => { cam.up.set(...up); cam.position.set(...pos); cam.fov = fov; cam.lookAt(...look); };
  F.render = (key, rect = [0, 0, W, H]) => { cam.aspect = viewport(rect); cam.updateProjectionMatrix(); renderer.render(SCN[key], cam); lastRect = rect; };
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
        pose.rSh = [-0.35 - Math.sin(tt * 3.1) * 0.12, 0, -0.45]; pose.rEl = -1.5 - Math.sin(tt * 4.2) * 0.25;
      }
      p.pose(pose);
      T.cam.position.set(0, 1.7, 1.55); T.cam.lookAt(0, 1.52, 0);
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
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  renderer.setClearColor(0x000000, 0); renderer.clear();
  shot.fn(lt, shot.dur, F);
  // clear color for regions not drawn: fill via DOM background
  document.getElementById('stage').style.background = F.clear;
  ui.innerHTML = F.html;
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
