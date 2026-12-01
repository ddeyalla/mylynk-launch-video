// CMU motion capture (BVH, cgspeed conversion; CMU: free to use) as an additive layer on top of staged poses.
// Each clip is pre-sampled at 30 fps into per-bone rotation deltas from the clip's mean pose, expressed in the
// mocap character's hips frame. human.js applies them to Rocketbox bones in character space, so a shot keeps
// its staging (sitting, leaning) and gains real weight shifts, breathing and talking gestures.
import * as THREE from 'three';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';

// Rocketbox key (human.js J) -> CMU joint
export const MAP = { hips: 'Hips', spine: 'LowerBack', spine1: 'Spine', spine2: 'Spine1', neck: 'Neck', head: 'Head', lSh: 'LeftArm', rSh: 'RightArm', lEl: 'LeftForeArm', rEl: 'RightForeArm' };
export const CLIPS = {};
const FPS = 30;

export async function loadClips(defs) {
  await Promise.all(Object.entries(defs).map(async ([name, d]) => { CLIPS[name] = bake(await new BVHLoader().loadAsync(d.url), d.start || 0, d.end); }));
}

function bake({ skeleton, clip }, start, end) {
  const holder = new THREE.Object3D(); holder.add(skeleton.bones[0]); holder.skeleton = skeleton;
  const mixer = new THREE.AnimationMixer(holder); mixer.clipAction(clip).play();
  const bones = skeleton.bones, by = Object.fromEntries(bones.map((b) => [b.name, b]));
  const n = Math.floor(((end ?? clip.duration) - start) * FPS);
  const all = bones.map(() => []);
  for (let i = 0; i < n; i++) { mixer.setTime(start + i / FPS); bones.forEach((b, j) => all[j].push(b.quaternion.clone())); }
  // mean pose (sign-aligned quaternion average)
  const mean = all.map((qs) => { const m = new THREE.Vector4(); const r = qs[0]; for (const q of qs) { const s = q.dot(r) < 0 ? -1 : 1; m.x += q.x * s; m.y += q.y * s; m.z += q.z * s; m.w += q.w * s; } return new THREE.Quaternion(m.x, m.y, m.z, m.w).normalize(); });
  bones.forEach((b, j) => b.quaternion.copy(mean[j])); holder.updateMatrixWorld(true);
  const Wh = new THREE.Quaternion(); by.Hips.getWorldQuaternion(Wh); const WhI = Wh.clone().invert();
  const d = {};
  for (const [k, cmu] of Object.entries(MAP)) {
    const j = bones.indexOf(by[cmu]); if (j < 0) continue;
    const Wb = new THREE.Quaternion(); by[cmu].getWorldQuaternion(Wb);
    const Wrel = k === 'hips' ? new THREE.Quaternion() : WhI.clone().multiply(Wb), WrelI = Wrel.clone().invert(), mI = mean[j].clone().invert();
    d[k] = all[j].map((q) => Wrel.clone().multiply(mI.clone().multiply(q)).multiply(WrelI));
  }
  return { n, d };
}

const tmp = new THREE.Quaternion();
// character-space delta for bone k of clip at time t (looping), or null
export function delta(name, k, t, out) {
  const c = CLIPS[name]; if (!c || !c.d[k]) return null;
  const x = (((t * FPS) % c.n) + c.n) % c.n, i = Math.floor(x), f = x - i;
  return out.copy(c.d[k][i]).slerp(tmp.copy(c.d[k][(i + 1) % c.n]), f);
}
