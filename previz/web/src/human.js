/* Rigged-human adapter: drives a skinned glTF character with the same POSES the mannequin used.
 *
 * POSES are Euler angles per joint in a canonical frame: character faces +z, its left is +x,
 * arms and legs hang along -y, spine points +y. Each skinned bone is first "calibrated" so its
 * limb points the canonical way (T-pose / A-pose arms rotated down), then every pose delta R is
 * applied as  local = Lc * Qc^-1 * R * Qc,  which reproduces the mannequin's parent-relative
 * rotations exactly, whatever the rig's own bone axes are.
 */
import * as THREE from 'three';
import { delta as moDelta, CLIPS as MO } from './mocap.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { POSES } from './lib.js';

// joint -> bone name patterns (Mixamo, Rocketbox/Biped, Blender/Rigify-ish)
const PATTERNS = {
  hips: [/hips$/i, /pelvis$/i, /bip01$/i],
  spine: [/(^|[:_ ])spine$/i, /spine_?0?1?$/i, /bip01 spine$/i],
  spine1: [/spine_?1$/i, /spine1$/i, /spine_?02$/i, /bip01 spine1$/i],
  spine2: [/spine_?2$/i, /spine2$/i, /spine_?03$/i, /chest$/i, /bip01 spine2$/i],
  neck: [/neck$/i, /neck_?01$/i, /bip01 neck$/i],
  head: [/head$/i, /bip01 head$/i],
  lSh: [/leftarm$/i, /upperarm_?l$/i, /l[_ ]upperarm$/i, /upper_arm\.l$/i, /left_?upper_?arm$/i],
  rSh: [/rightarm$/i, /upperarm_?r$/i, /r[_ ]upperarm$/i, /upper_arm\.r$/i, /right_?upper_?arm$/i],
  lEl: [/leftforearm$/i, /lowerarm_?l$/i, /l[_ ]forearm$/i, /forearm\.l$/i, /left_?lower_?arm$/i],
  rEl: [/rightforearm$/i, /lowerarm_?r$/i, /r[_ ]forearm$/i, /forearm\.r$/i, /right_?lower_?arm$/i],
  lHand: [/lefthand$/i, /hand_?l$/i, /l[_ ]hand$/i, /hand\.l$/i],
  rHand: [/righthand$/i, /hand_?r$/i, /r[_ ]hand$/i, /hand\.r$/i],
  lHip: [/leftupleg$/i, /thigh_?l$/i, /l[_ ]thigh$/i, /thigh\.l$/i, /left_?upper_?leg$/i],
  rHip: [/rightupleg$/i, /thigh_?r$/i, /r[_ ]thigh$/i, /thigh\.r$/i, /right_?upper_?leg$/i],
  lKn: [/leftleg$/i, /calf_?l$/i, /l[_ ]calf$/i, /shin\.l$/i, /left_?lower_?leg$/i],
  rKn: [/rightleg$/i, /calf_?r$/i, /r[_ ]calf$/i, /shin\.r$/i, /right_?lower_?leg$/i],
  lFoot: [/leftfoot$/i, /foot_?l$/i, /l[_ ]foot$/i, /foot\.l$/i],
  rFoot: [/rightfoot$/i, /foot_?r$/i, /r[_ ]foot$/i, /foot\.r$/i],
  jaw: [/jaw$/i],
};

function findBones(root) {
  const bones = []; root.traverse((o) => { if (o.isBone) bones.push(o); });
  const strip = (n) => n.replace(/^mixamorig\d*[:_]?/i, '');
  const J = {};
  for (const [k, pats] of Object.entries(PATTERNS)) {
    for (const p of pats) { const b = bones.find((b) => p.test(strip(b.name)) && !Object.values(J).includes(b)); if (b) { J[k] = b; break; } }
  }
  return J;
}

const cache = new Map();
const loader = new GLTFLoader();
export async function preloadHumans(urls) {
  await Promise.all(urls.map(async (u) => { if (!cache.has(u)) cache.set(u, await loader.loadAsync(u)); }));
}

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const E = new THREE.Euler();
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);

/* o: { url, height, tint: {matchName: color}, hide: [meshName regex], skin } */
export function makeHuman(o) {
  const gltf = cache.get(o.url); if (!gltf) throw new Error('not preloaded: ' + o.url);
  const model = SkeletonUtils.clone(gltf.scene);
  const root = new THREE.Group(); root.add(model);
  model.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
    for (const mat of [].concat(m.material)) {
      for (const [re, col] of Object.entries(o.tint || {})) if (new RegExp(re, 'i').test(mat.name) || new RegExp(re, 'i').test(m.name)) mat.color = new THREE.Color(col);
      if (mat.map) mat.map.anisotropy = 8;
      mat.metalness = 0; mat.envMapIntensity = 0.6;
      if (/opacity/i.test(mat.name)) { mat.transparent = false; mat.alphaTest = 0.5; mat.depthWrite = true; }
      if (/_head$/i.test(mat.name)) { mat.roughness = 0.68; mat.metalness = 0; }
    }
    if (o.hide && o.hide.some((re) => new RegExp(re, 'i').test(m.name))) m.visible = false;
  });

  // face +z, feet on y=0, normalise height
  model.updateMatrixWorld(true);
  const J = findBones(model);
  const box = new THREE.Box3().setFromObject(model);
  const s = (o.height || 1.74) / (box.max.y - box.min.y);
  model.scale.multiplyScalar(s);
  model.updateMatrixWorld(true);
  box.setFromObject(model); model.position.y -= box.min.y;
  if (o.rotY) model.rotation.y = o.rotY;
  model.updateMatrixWorld(true);

  // calibrate limbs to hang down (parents first)
  const childOf = { lSh: 'lEl', rSh: 'rEl', lEl: 'lHand', rEl: 'rHand', lHip: 'lKn', rHip: 'rKn', lKn: 'lFoot', rKn: 'rFoot' };
  for (const k of ['lSh', 'rSh', 'lEl', 'rEl', 'lHip', 'rHip', 'lKn', 'rKn']) {
    const b = J[k], c = J[childOf[k]]; if (!b || !c) continue;
    b.getWorldPosition(V); c.getWorldPosition(V2); V2.sub(V).normalize();
    const target = DOWN.clone();
    if (k === 'lEl' || k === 'rEl') target.set(0, -1, 0.0);
    Q.setFromUnitVectors(V2, target);                       // world delta
    b.getWorldQuaternion(Q2); const parentQ = new THREE.Quaternion(); b.parent.getWorldQuaternion(parentQ);
    b.quaternion.copy(parentQ.invert().multiply(Q.multiply(Q2)));
    b.updateMatrixWorld(true);
  }
  const rest = {};
  for (const [k, b] of Object.entries(J)) {
    const qc = new THREE.Quaternion(); b.getWorldQuaternion(qc);
    const rootQ = new THREE.Quaternion(); root.getWorldQuaternion(rootQ);
    rest[k] = { L: b.quaternion.clone(), Qc: rootQ.invert().multiply(qc), P: b.position.clone() };
  }
  const hipsH = (() => { J.hips.getWorldPosition(V); return V.y; })();

  const setJ = (k, rx, ry, rz, frac = 1) => {
    const b = J[k]; if (!b) return; const r = rest[k];
    E.set(rx * frac, ry * frac, rz * frac, 'XYZ'); Q.setFromEuler(E);
    // local = L * Qc^-1 * R * Qc
    Q2.copy(r.Qc).invert().multiply(Q).multiply(r.Qc);
    b.quaternion.copy(r.L).multiply(Q2);
  };

  const person = { root, J, model, kind: 'human', mats: {}, extras: {} };
  const ph = (o.url || '').length * 1.37 + (o.height || 1) * 5.1;  // per-character phase
  // additive mocap: idle clip blended with a talking-gesture clip by person.talk (0..1, set by main.js)
  const seated = (p) => p.hipsY < 0.8;
  const MQ = new THREE.Quaternion(), MQ2 = new THREE.Quaternion(), MI = new THREE.Quaternion(), MA = new THREE.Quaternion();
  const applyMocap = (p) => {
    const t = (p.moT ?? IDLE.t) + ph * 7, talk = p.moTalk ?? person.talk ?? 0, sit = seated(p);
    const idle = sit ? 'sitIdle' : 'idle';
    for (const k of ['hips', 'spine', 'spine1', 'spine2', 'neck', 'head', 'lSh', 'rSh', 'lEl', 'rEl']) {
      const b = J[k]; if (!b) continue;
      const arm = k[1] === 'S' || k[1] === 'E';
      let w = k === 'hips' ? (sit ? 0 : 0.5) : arm ? (sit ? 0.08 : 0.45) : sit ? 0.45 : 0.9;
      if (!moDelta(idle, k, t, MQ)) continue;
      if (talk > 0 && moDelta('talk', k, t * 0.9 + 3, MQ2)) { MQ.slerp(MQ2, talk); if (arm) w = lerpW(w, sit ? 0.35 : 0.8, talk); }
      if (arm) w *= p.moArmW ?? 1;
      MA.identity().slerp(MQ, w * (p.moW ?? 1));
      const Qc = rest[k].Qc; MI.copy(Qc).invert();
      b.quaternion.multiply(MI.multiply(MA).multiply(Qc));
    }
  };
  const lerpW = (a, b, t) => a + (b - a) * t;
  person.pose = (p) => {
    const Z0 = POSES.stand; p = { ...Z0, ...p };
    if (!p.noIdle && !Object.keys(MO).length) {  // fallback living layer when no mocap is loaded
      const t = IDLE.t + ph, br = Math.sin(t * 2 * Math.PI / 3.6);
      p.spineRx += br * 0.014; p.neckRx -= br * 0.006;
      p.headRy += Math.sin(t * 0.57 + 2) * 0.035; p.headRx += Math.sin(t * 0.73 + 0.5) * 0.02;
    }
    // hips height: move hips bone by the world-space delta
    const dy = (p.hipsY - 0.95) * (hipsH / 0.95);
    J.hips.position.copy(rest.hips.P);
    if (J.hips.parent) {
      const inv = new THREE.Matrix4().copy(J.hips.parent.matrixWorld).invert();
      const a = new THREE.Vector3(0, 0, 0).applyMatrix4(J.hips.parent.matrixWorld);
      const b = new THREE.Vector3(0, dy, 0).add(a);
      J.hips.position.add(b.applyMatrix4(inv).sub(a.applyMatrix4(inv)));
    }
    setJ('hips', p.hipsRx, 0, 0);
    const nSp = ['spine', 'spine1', 'spine2'].filter((k) => J[k]).length || 1;
    for (const k of ['spine', 'spine1', 'spine2']) setJ(k, p.spineRx, p.spineRy, p.spineRz, 1 / nSp);
    setJ('neck', p.neckRx, 0, 0);
    setJ('head', p.headRx, p.headRy, p.headRz);
    setJ('lSh', ...p.lSh); setJ('rSh', ...p.rSh);
    setJ('lEl', p.lEl, 0, p.lElZ); setJ('rEl', p.rEl, 0, p.rElZ);
    setJ('lHip', p.lHip, 0, p.lHipZ); setJ('rHip', p.rHip, 0, p.rHipZ);
    setJ('lKn', p.lKn, 0, 0); setJ('rKn', p.rKn, 0, 0);
    if (J.jaw && rest.jaw) setJ('jaw', p.jaw || 0, 0, 0);
    if (!p.noIdle && Object.keys(MO).length) applyMocap(p);
    root.updateMatrixWorld(true);
  };
  // face: viseme + jaw + blink morph targets (Rocketbox *_facial rigs)
  const faces = []; model.traverse((m) => { if (m.isMesh && m.morphTargetDictionary && 'AA_VI_10_aa' in m.morphTargetDictionary) faces.push(m); });
  person.setFace = (frame, vis, blink = 0, expr = null) => {
    for (const m of faces) {
      const d = m.morphTargetDictionary, inf = m.morphTargetInfluences;
      inf.fill(0);
      if (expr) for (const k in expr) { const i = d[k]; if (i !== undefined) inf[i] = Math.min(1, expr[k]); }
      if (frame) {
        const jaw = frame[frame.length - 1];
        for (const [j, w] of frame.slice(0, -1)) { const k = d[vis[j]]; if (k !== undefined) inf[k] = w; }
        if (d.AK_25_JawOpen !== undefined) inf[d.AK_25_JawOpen] = jaw * 0.55;
      }
      if (blink && d.AK_09_EyeBlinkLeft !== undefined) { inf[d.AK_09_EyeBlinkLeft] = Math.max(inf[d.AK_09_EyeBlinkLeft], blink); inf[d.AK_10_EyeBlinkRight] = Math.max(inf[d.AK_10_EyeBlinkRight], blink); }
    }
  };
  person.pose(POSES.stand);
  return person;
}

/* global clock for the idle layer (story time), set per frame by main.js */
export const IDLE = { t: 0 };

/* cast -> converted Rocketbox avatar (MIT, github.com/microsoft/Microsoft-Rocketbox) */
const A = (name, height, extra = {}) => ({ url: `./assets/humans/${name}.glb`, height, ...extra });
export const AVATARS = {
  founder: A('Male_Adult_07', 1.76, { tint: { '_head$': '#b8927e' } }),
  investor: A('Business_Female_01', 1.66),
  board: A('Business_Male_05', 1.78),
  c10x: A('Male_Adult_10', 1.77, { tint: { '_head$': '#b5907c' } }),
  cNotice: A('Female_Adult_11', 1.64),
  cCounter: A('Male_Adult_17', 1.75),
};
