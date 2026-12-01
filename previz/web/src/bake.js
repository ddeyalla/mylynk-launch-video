// Bake a shot from the live previz into animated glTF for Blender (driven by tools/bake.py).
// Full-frame office shots -> one GLB of the office scene + camera. Zoom tiles -> one "webcam feed" GLB per
// character in the shot, sampled inside F.tile (the tile set is re-posed for every tile).
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { SHOTS, CAST } from './shots.js';

const FPS = 24;
const I = window.PREVIZ_INTERNAL;
const { O, T, cam, SCN, HOOK } = I;

// unique, binding-safe node names (glTF animation binds by name; every avatar has Bip01_* bones)
const clean = (s) => (s || 'n').replace(/[^A-Za-z0-9_]/g, '_');
function prefixTree(root, pre) { root.traverse((o) => { if (!o.name.startsWith(pre + '__')) o.name = `${pre}__${clean(o.name || o.type)}`; }); }
function uniquify(scene) { const seen = new Map(); scene.traverse((o) => { const b = clean(o.name || o.type); const n = seen.get(b) || 0; seen.set(b, n + 1); o.name = n ? `${b}_${n}` : b; }); }
let named = false;
function nameAll() {
  if (named) return; named = true;
  for (const k in CAST) if (CAST[k].person) T.configure(CAST[k]);
  for (const k in T.people) prefixTree(T.people[k].root, k);
  prefixTree(T.lynk.group, 'lynk'); prefixTree(O.founder.root, 'founder'); prefixTree(O.lynk.group, 'lynk');
  uniquify(O.scene); uniquify(T.scene);
}

const bakeCam = (scene) => { let c = scene.getObjectByName('ShotCam'); if (!c) { c = new THREE.PerspectiveCamera(40, 16 / 9, 0.02, 60); c.name = 'ShotCam'; scene.add(c); } return c; };

function snap(root) {
  const m = new Map();
  root.traverse((o) => {
    const v = [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()];
    m.set(o.name, { v, w: o.morphTargetInfluences ? [...o.morphTargetInfluences] : null });
  });
  return m;
}
function apply(root, s) {
  root.traverse((o) => { const r = s.get(o.name); if (!r) return; o.position.fromArray(r.v, 0); o.quaternion.fromArray(r.v, 3); o.scale.fromArray(r.v, 7); if (r.w && o.morphTargetInfluences) r.w.forEach((x, i) => { o.morphTargetInfluences[i] = x; }); });
}
// one track per node/property that actually moves
function clip(name, snaps) {
  const times = snaps.map((_, k) => k / FPS), tracks = [];
  const names = [...snaps[0].keys()];
  const varies = (get) => snaps.some((s) => { const a = get(s), b = get(snaps[0]); return a && b && a.some((x, i) => Math.abs(x - b[i]) > 1e-5); });
  for (const n of names) {
    const P = (s) => s.get(n) && s.get(n).v.slice(0, 3), Q = (s) => s.get(n) && s.get(n).v.slice(3, 7), S = (s) => s.get(n) && s.get(n).v.slice(7, 10), M = (s) => s.get(n) && s.get(n).w;
    const flat = (g) => snaps.flatMap((s) => g(s) || g(snaps[0]));
    if (varies(P)) tracks.push(new THREE.VectorKeyframeTrack(`${n}.position`, times, flat(P)));
    if (varies(Q)) tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, flat(Q)));
    if (varies(S)) tracks.push(new THREE.VectorKeyframeTrack(`${n}.scale`, times, flat(S)));
    if (snaps[0].get(n).w && varies(M)) tracks.push(new THREE.NumberKeyframeTrack(`${n}.morphTargetInfluences`, times, flat(M)));
  }
  return new THREE.AnimationClip(name, -1, tracks);
}
async function exportGLB(scene, anim) {
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, animations: [anim] });
  let bin = ''; const u = new Uint8Array(glb); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function bakeShot(id) {
  nameAll();
  const shot = SHOTS.find((s) => s.id === id);
  // the frames renderAt actually assigns to this shot
  const inShot = (f) => { const t = f / FPS; return (SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS.at(-1)).id === id; };
  let f0 = Math.floor(shot.start * FPS) - 1; while (!inShot(f0)) f0++; let f1 = f0; while (inShot(f1 + 1) && (f1 + 1) / FPS < shot.end + 1) f1++;
  const full = { frames: [], snaps: [], fov: [], focus: [], board: [], key: null, light: null, aperture: null };
  const feeds = {};
  let lastBoard = null;
  for (let f = f0; f <= f1; f++) {
    const seenTile = new Set();
    HOOK.render = (key, c, F) => {
      if (full.frames.at(-1) === f) return;
      const sc = SCN[key], bc = bakeCam(sc); bc.position.copy(c.position); bc.quaternion.copy(c.quaternion); bc.updateMatrixWorld();
      full.key = key; full.light = O.lightMode; full.aperture = F.aperture ?? null;
      full.frames.push(f); full.fov.push(c.fov); full.focus.push(F.focus ?? I.getFocus()); full.snaps.push(snap(sc));
      if (key === 'office') { const d = O.board.canvas.toDataURL('image/jpeg', 0.92); full.board.push(d === lastBoard ? null : d); lastBoard = d; }
    };
    HOOK.tile = (cfg, p, F) => {
      if (seenTile.has(cfg.id)) return; seenTile.add(cfg.id);
      const bc = bakeCam(T.scene); bc.position.copy(T.cam.position); bc.quaternion.copy(T.cam.quaternion); bc.updateMatrixWorld();
      const fd = feeds[cfg.id] || (feeds[cfg.id] = { frames: [], snaps: [], fov: [], cfg });
      fd.frames.push(f); fd.fov.push(T.cam.fov); fd.snaps.push(snap(T.scene));
    };
    I.renderAt(f / FPS);
  }
  HOOK.render = HOOK.tile = null;
  const out = [];
  if (full.frames.length && full.key === 'office') {
    I.renderAt(full.frames[0] / FPS); const sc = SCN.office; bakeCam(sc); apply(sc, full.snaps[0]);
    const glb = await exportGLB(sc, clip(id, full.snaps));
    out.push({ name: id, glb, meta: { kind: 'full', shot: id, key: 'office', light: full.light, aperture: full.aperture, frames: full.frames, fov: full.fov, focus: full.focus }, board: full.board });
  }
  for (const k in feeds) {
    const fd = feeds[k]; const cfg = fd.cfg;
    T.configure(cfg); if (cfg.lynk) T.lynk.group.visible = true;
    bakeCam(T.scene); apply(T.scene, fd.snaps[0]);
    const glb = await exportGLB(T.scene, clip(`${k}_${id}`, fd.snaps));
    const head = T.people[k] && (T.people[k].J.head || T.people[k].root); const hp = new THREE.Vector3(); if (head) head.getWorldPosition(hp);
    out.push({ name: `feed_${k}_${id}`, glb, meta: { kind: 'feed', shot: id, char: k, frames: fd.frames, fov: fd.fov, wall: cfg.wall || '#222', studio: !!cfg.studio, lynk: !!cfg.lynk, neon: (cfg.props || []).includes('neon'), head: hp.toArray() } });
  }
  return out;
}
