import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const range = (t, a, b) => clamp((t - a) / (b - a));
export const backOut = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

export function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const std = (color, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

function cap(r, len, mat) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function ball(r, mat, seg = 20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat);
  m.castShadow = true; return m;
}

/* ---------- Mannequin person ---------- */
export function makePerson(o = {}) {
  const mats = {
    shirt: std(o.shirt || '#5b6f8f', 0.85),
    pants: std(o.pants || '#2b2f38', 0.9),
    skin: std(o.skin || '#9a6b4f', 0.6),
    hair: std(o.hair || '#1b1512', 0.9),
    shoe: std('#1a1a1a', 0.6),
    eye: std('#0c0c0c', 0.3),
  };
  const root = new THREE.Group();
  const hips = new THREE.Group(); root.add(hips);
  const pelvis = cap(0.13, 0.12, mats.pants); pelvis.rotation.z = Math.PI / 2; pelvis.scale.set(1, 1, 0.75); hips.add(pelvis);
  const spine = new THREE.Group(); hips.add(spine);
  const torso = cap(0.155, 0.3, mats.shirt); torso.position.y = 0.3; torso.scale.set(1.12, 1, 0.72); spine.add(torso);
  const neck = new THREE.Group(); neck.position.y = 0.6; spine.add(neck);
  const neckM = cap(0.05, 0.06, mats.skin); neckM.position.y = 0.03; neck.add(neckM);
  const head = new THREE.Group(); head.position.y = 0.09; neck.add(head);
  const skull = ball(0.112, mats.skin, 28); skull.position.y = 0.1; skull.scale.set(0.9, 1.1, 0.98); head.add(skull);
  const hairStyle = o.hairStyle || 'short';
  const hairGeo = new THREE.SphereGeometry(0.118, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const hair = new THREE.Mesh(hairGeo, mats.hair); hair.position.set(0, 0.128, -0.01); hair.rotation.x = -0.22; hair.scale.set(0.95, 1.05, 1.03); hair.castShadow = true; head.add(hair);
  if (hairStyle === 'long') {
    const back = cap(0.105, 0.22, mats.hair); back.position.set(0, 0.0, -0.065); back.scale.set(1.08, 1, 0.55); head.add(back);
  }
  if (hairStyle === 'bun') { const b = ball(0.055, mats.hair); b.position.set(0, 0.24, -0.06); head.add(b); }
  for (const s of [-1, 1]) {
    const e = ball(0.014, mats.eye, 10); e.position.set(0.038 * s, 0.115, 0.1); head.add(e);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 8), mats.skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.085, 0.112); head.add(nose);
  const extras = {};
  if (o.glasses) {
    const gm = std('#111', 0.3, 0.5);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 20), gm); r.position.set(0.04 * s, 0.115, 0.112); head.add(r);
    }
  }
  if (o.sunglasses) {
    const sg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.06), std('#0a0a0a', 0.15, 0.6)); sg.position.set(0, 0.2, 0.06); sg.rotation.x = -0.3; head.add(sg); extras.sunglasses = sg;
  }
  if (o.beard) { const bd = ball(0.08, mats.hair); bd.position.set(0, 0.04, 0.05); bd.scale.set(1.05, 0.7, 0.8); head.add(bd); }

  const J = { root, hips, spine, neck, head };
  for (const s of [['l', 1], ['r', -1]]) {
    const [n, sx] = s;
    const sh = new THREE.Group(); sh.position.set(0.2 * sx, 0.5, 0); spine.add(sh);
    const ua = cap(0.052, 0.2, mats.shirt); ua.position.y = -0.14; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    const fa = cap(0.044, 0.19, o.longSleeve ? mats.shirt : mats.skin); fa.position.y = -0.13; el.add(fa);
    const hand = ball(0.048, mats.skin); hand.position.y = -0.28; hand.scale.set(0.85, 1.1, 0.6); el.add(hand);
    const hp = new THREE.Group(); hp.position.set(0.1 * sx, -0.02, 0); hips.add(hp);
    const th = cap(0.078, 0.3, mats.pants); th.position.y = -0.22; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.45; hp.add(kn);
    const shn = cap(0.062, 0.32, mats.pants); shn.position.y = -0.22; kn.add(shn);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.25), mats.shoe); ft.position.set(0, -0.44, 0.06); ft.castShadow = true; kn.add(ft);
    J[n + 'Sh'] = sh; J[n + 'El'] = el; J[n + 'Hip'] = hp; J[n + 'Kn'] = kn;
  }
  const person = { root, J, mats, extras };
  person.pose = (p) => applyPose(person, p);
  person.pose(POSES.stand);
  return person;
}

const Z = { hipsY: 0.95, hipsRx: 0, spineRx: 0, spineRy: 0, spineRz: 0, neckRx: 0, headRx: 0, headRy: 0, headRz: 0,
  lSh: [0, 0, 0.08], rSh: [0, 0, -0.08], lEl: 0, rEl: 0, lElZ: 0, rElZ: 0, lHip: 0, rHip: 0, lKn: 0, rKn: 0, lHipZ: 0, rHipZ: 0 };

export const POSES = {
  stand: { ...Z },
  sit: { ...Z, hipsY: 0.52, lHip: -1.55, rHip: -1.55, lKn: 1.5, rKn: 1.5, lSh: [-0.55, 0, 0.12], rSh: [-0.55, 0, -0.12], lEl: -1.0, rEl: -1.0 },
  type: { ...Z, hipsY: 0.52, spineRx: 0.12, lHip: -1.55, rHip: -1.55, lKn: 1.5, rKn: 1.5, lSh: [-0.75, 0, 0.18], rSh: [-0.75, 0, -0.18], lEl: -0.95, rEl: -0.95, lElZ: -0.25, rElZ: 0.25, headRx: 0.15 },
  headInHands: { ...Z, hipsY: 0.52, spineRx: 0.42, neckRx: 0.25, headRx: 0.3, lHip: -1.55, rHip: -1.55, lKn: 1.5, rKn: 1.5, lSh: [-1.15, 0, 0.35], rSh: [-1.15, 0, -0.35], lEl: -2.35, rEl: -2.35, lElZ: -0.35, rElZ: 0.35 },
  leanBack: { ...Z, hipsY: 0.52, spineRx: -0.28, headRx: -0.12, lHip: -1.55, rHip: -1.55, lKn: 1.45, rKn: 1.45, lSh: [-0.4, 0, 2.6], rSh: [-0.4, 0, -2.6], lEl: -2.1, rEl: -2.1 },
  feetUp: { ...Z, hipsY: 0.55, spineRx: -0.35, headRx: -0.1, lHip: -1.95, rHip: -1.95, lKn: 0.25, rKn: 0.25, lSh: [-0.4, 0, 2.6], rSh: [-0.4, 0, -2.6], lEl: -2.1, rEl: -2.1 },
  leanIn: { ...Z, hipsY: 0.52, spineRx: 0.38, neckRx: -0.1, headRx: -0.15, lHip: -1.55, rHip: -1.55, lKn: 1.5, rKn: 1.5, lSh: [-0.9, 0, 0.2], rSh: [-0.9, 0, -0.2], lEl: -0.9, rEl: -0.9 },
  squint: { ...Z, hipsY: 0.52, spineRx: 0.05, headRx: 0.1, headRz: 0.12, headRy: -0.15, lHip: -1.55, rHip: -1.55, lKn: 1.5, rKn: 1.5, lSh: [-0.55, 0, 0.12], rSh: [-0.55, 0, -0.12], lEl: -1.0, rEl: -1.0 },
  handshake: { ...Z, rSh: [-1.05, 0, -0.12], rEl: -0.35, lSh: [0, 0, 0.1] },
  talk: { ...Z, lSh: [-0.5, 0, 0.25], rSh: [-0.6, 0, -0.3], lEl: -1.3, rEl: -1.2 },
  shrug: { ...Z, lSh: [-0.3, 0, 0.6], rSh: [-0.3, 0, -0.6], lEl: -1.6, rEl: -1.6, headRz: 0.1 },
};

export function mixPose(a, b, t) {
  const out = {};
  for (const k in Z) {
    const va = a[k] ?? Z[k], vb = b[k] ?? Z[k];
    out[k] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], t)) : lerp(va, vb, t);
  }
  return out;
}

function applyPose(p, s) {
  s = { ...Z, ...s };
  const J = p.J;
  J.hips.position.y = s.hipsY; J.hips.rotation.x = s.hipsRx;
  J.spine.rotation.set(s.spineRx, s.spineRy, s.spineRz);
  J.neck.rotation.x = s.neckRx;
  J.head.rotation.set(s.headRx, s.headRy, s.headRz);
  J.lSh.rotation.set(...s.lSh); J.rSh.rotation.set(...s.rSh);
  J.lEl.rotation.set(s.lEl, 0, s.lElZ); J.rEl.rotation.set(s.rEl, 0, s.rElZ);
  J.lHip.rotation.set(s.lHip, 0, s.lHipZ); J.rHip.rotation.set(s.rHip, 0, s.rHipZ);
  J.lKn.rotation.x = s.lKn; J.rKn.rotation.x = s.rKn;
}

/* ---------- Lynk: the glossy blue blob ---------- */
export function makeLynk(r = 0.1) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#7d8ff7', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4, sheenColor: new THREE.Color('#c9d2ff'), emissive: '#2a3aa8', emissiveIntensity: 0.12 }); mat.name = 'LynkBody';
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 36), mat); m.castShadow = true; m.scale.set(1.08, 0.94, 1); body.add(m);
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#0b0b12', roughness: 0.1, clearcoat: 1 }); eyeMat.name = 'LynkEye';
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 20, 16), eyeMat);
    e.scale.set(0.78, 1.3, 0.45); e.position.set(s * r * 0.3, r * 0.12, r * 0.93); body.add(e); eyes.push(e);
  }
  const lynk = { group: g, body, eyes, r };
  lynk.set = ({ blink = 0, squash = 0, look = [0, 0], happy = 0 } = {}) => {
    body.scale.set(1 + squash * 0.18, 1 - squash * 0.22, 1 + squash * 0.18);
    body.position.y = r * (1 - squash * 0.22);
    eyes.forEach((e, i) => {
      e.scale.y = 1.3 * Math.max(0.08, 1 - blink) * (1 - happy * 0.55);
      e.position.x = (i ? 1 : -1) * r * 0.3 + look[0] * r * 0.12;
      e.position.y = r * 0.12 + look[1] * r * 0.12;
    });
  };
  lynk.set();
  return lynk;
}

/* blink curve: returns 0..1 around time tb */
export const blinkAt = (t, tb, d = 0.16) => { const x = (t - tb) / d; return x < 0 || x > 1 ? 0 : Math.sin(x * Math.PI); };

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const api = { canvas: c, ctx, tex, redraw: (...a) => { draw(ctx, w, h, ...a); tex.needsUpdate = true; } };
  api.redraw();
  return api;
}
export { std };
