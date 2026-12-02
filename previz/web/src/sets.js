import * as THREE from 'three';
import { std, canvasTex, makePerson, makeLynk, rng, lerp, clamp } from './lib.js';
import { makeHuman, AVATARS } from './human.js';

/* spec.avatar -> realistic rigged human; otherwise the old capsule mannequin */
export const mkPerson = (spec) => spec.avatar ? makeHuman(AVATARS[spec.avatar]) : makePerson(spec);

const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};

function plant(scale = 1, seed = 1) {
  const g = new THREE.Group(); const R = rng(seed);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20), std('#d9cfc2', 0.8)); pot.position.y = 0.15; pot.castShadow = true; g.add(pot);
  const leaf = std('#3f6b3a', 0.7);
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 + R() * 0.08, 14, 10), leaf);
    s.position.set((R() - .5) * 0.35, 0.45 + R() * 0.55, (R() - .5) * 0.35); s.scale.y = 1.3; s.castShadow = true; g.add(s);
  }
  g.scale.setScalar(scale); return g;
}

/* ---------- whiteboard drawing ---------- */
function drawBoard(ctx, w, h, st = {}) {
  const { droop = 0, recover = 0, listHires = false, crossed = 1, ten = 1 } = st;
  ctx.fillStyle = '#f7f6f2'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d8d6cf'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.fillStyle = '#1d2b4f'; ctx.font = '600 46px Caveat, cursive'; ctx.fillText('Road to ARR', 40, 70);
  // axes
  const ox = 90, oy = h - 70, ax = w - 330, top = 120;
  ctx.strokeStyle = '#333'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ox, top); ctx.lineTo(ox, oy); ctx.lineTo(ax, oy); ctx.stroke();
  // targets
  const y10 = top + 20, y1 = oy - 110;
  ctx.setLineDash([10, 10]); ctx.lineWidth = 2; ctx.strokeStyle = '#999';
  ctx.beginPath(); ctx.moveTo(ox, y10); ctx.lineTo(ax, y10); ctx.moveTo(ox, y1); ctx.lineTo(ax, y1); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '700 44px Caveat, cursive';
  ctx.fillStyle = '#2563eb'; if (ten > 0) { ctx.globalAlpha = ten; ctx.fillText('$10M', ax + 12, y10 + 14); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#444'; ctx.fillText('$1M', ax + 12, y1 + 14);
  if (crossed > 0) { ctx.strokeStyle = '#d33'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ax + 8, y1 + 4); ctx.lineTo(ax + 8 + 70 * crossed, y1 - 10 + 0); ctx.stroke(); }
  // the line: planned curve vs drooping reality
  const N = 60, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = lerp(ox, ax - 10, u);
    const planned = lerp(oy - 10, y10, Math.pow(u, 1.6));
    const stalled = lerp(oy - 10, y1, 1 - Math.pow(1 - Math.min(1, u * 1.6), 2.2));
    let y = lerp(planned, stalled, droop);
    y = lerp(y, planned, recover);
    pts.push([x, y]);
  }
  ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  // sticky-note hires hanging off the line
  const notes = [[0.25, '#ffd65a', 'Hire #4'], [0.45, '#ff9fb0', 'Hire #7'], [0.65, '#8fe3b0', 'Hire #11'], [0.82, '#ffd65a', 'Hire #12']];
  ctx.font = '600 26px Caveat, cursive';
  for (const [u, col, lab] of notes) {
    const p = pts[Math.round(u * N)];
    const sag = droop * (1 - recover);
    ctx.save(); ctx.translate(p[0], p[1] + 18 + sag * 18); ctx.rotate((u - 0.5) * 0.3 * sag);
    ctx.fillStyle = col; ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 6; ctx.fillRect(-44, 0, 88, 70);
    ctx.shadowBlur = 0; ctx.fillStyle = '#333'; ctx.fillText(lab, -36, 42); ctx.restore();
  }
  // hires list for the final bookend
  if (listHires) {
    ctx.fillStyle = '#1d2b4f'; ctx.font = '700 34px Caveat, cursive'; ctx.fillText('Team', w - 250, 230);
    ctx.font = '600 30px Caveat, cursive';
    ['Arjun - Payments ✓', 'Meera - Platform ✓', 'Kabir - GTM ✓'].forEach((s, i) => ctx.fillText(s, w - 260, 280 + i * 44));
  }
}

function drawBricks(ctx, w, h) {
  ctx.fillStyle = '#8a4f3a'; ctx.fillRect(0, 0, w, h);
  const R = rng(7), bw = 64, bh = 24;
  for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) {
    const v = 120 + R() * 50; ctx.fillStyle = `rgb(${v + 40},${v * 0.55},${v * 0.42})`; ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
  }
}
function drawFloor(ctx, w, h) {
  const R = rng(3);
  for (let x = 0; x < w; x += 40) { const v = 150 + R() * 30; ctx.fillStyle = `rgb(${v},${v * 0.74},${v * 0.52})`; ctx.fillRect(x, 0, 40, h); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x, 0, 2, h); }
}
export function drawPhone(ctx, w, h, st = {}) {
  const { on = 0, notif = 0, text = 'Arjun accepted the offer 🎉', sub = 'mylynk.ai' } = st;
  ctx.fillStyle = '#05050a'; ctx.fillRect(0, 0, w, h);
  if (on <= 0) return;
  ctx.globalAlpha = on;
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a2f6b'); g.addColorStop(1, '#120f2c'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '300 120px Inter, sans-serif'; ctx.fillText('9:41', w / 2, 230);
  ctx.font = '500 30px Inter, sans-serif'; ctx.fillText('Tuesday, 2 December', w / 2, 110);
  if (notif > 0) {
    ctx.globalAlpha = on * notif;
    ctx.fillStyle = 'rgba(255,255,255,.88)'; roundRect(ctx, 30, 300 + (1 - notif) * 30, w - 60, 130, 26); ctx.fill();
    ctx.fillStyle = '#7d8ff7'; ctx.beginPath(); ctx.arc(85, 365 + (1 - notif) * 30, 26, 0, 7); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#111'; ctx.font = '700 30px Inter, sans-serif'; ctx.fillText(text, 125, 355 + (1 - notif) * 30);
    ctx.fillStyle = '#555'; ctx.font = '400 24px Inter, sans-serif'; ctx.fillText(sub, 125, 392 + (1 - notif) * 30);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
export function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawLaptopScreen(ctx, w, h) {
  ctx.fillStyle = '#131311'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#6e9bff'; ctx.font = '600 22px Inter'; ctx.fillText('mylynk.ai', 24, 40);
  ctx.fillStyle = '#2a2a27'; for (let i = 0; i < 5; i++) { roundRect(ctx, 24, 70 + i * 52, w - 48, 40, 8); ctx.fill(); }
}

/* ---------- OFFICE ---------- */
export function buildOffice() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfc8bc');
  const S = { scene };
  const floorT = canvasTex(1024, 1024, drawFloor); floorT.tex.wrapS = floorT.tex.wrapT = THREE.RepeatWrapping; floorT.tex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorT.tex, roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const brickT = canvasTex(1024, 512, drawBricks); brickT.tex.wrapS = brickT.tex.wrapT = THREE.RepeatWrapping; brickT.tex.repeat.set(3, 2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), new THREE.MeshStandardMaterial({ map: brickT.tex, roughness: 0.95 }));
  back.position.set(0, 1.7, -3); back.receiveShadow = true; scene.add(back);
  const wallM = std('#e6dfd3', 0.95);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.4), wallM); left.position.set(-4.5, 1.7, 0); left.rotation.y = Math.PI / 2; left.receiveShadow = true; scene.add(left);
  // right wall with window
  const rw = new THREE.Group(); rw.position.set(4.5, 0, 0); rw.rotation.y = -Math.PI / 2; scene.add(rw);
  rw.add(box(10, 0.8, 0.1, wallM, 0, 0.4, 0)); rw.add(box(10, 0.5, 0.1, wallM, 0, 3.15, 0));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshBasicMaterial({ color: '#dfeaf3' })); sky.position.set(0, 1.9, -0.06); rw.add(sky); S.sky = sky;
  const mull = std('#2b2b2b', 0.5, 0.4); for (let x = -4; x <= 4; x += 1.4) rw.add(box(0.06, 2.3, 0.08, mull, x, 1.9, 0));
  // ceiling
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), std('#efebe4')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.4; scene.add(ceil);

  // whiteboard
  const board = canvasTex(1400, 800, drawBoard); S.board = board;
  const bframe = box(2.24, 1.32, 0.04, std('#b9bcc2', 0.4, 0.6), 0.25, 1.62, -2.97); scene.add(bframe);
  const bsurf = new THREE.Mesh(new THREE.PlaneGeometry(2.16, 1.24), new THREE.MeshStandardMaterial({ map: board.tex, roughness: 0.35 })); bsurf.position.set(0.25, 1.62, -2.945); bsurf.name = 'Whiteboard'; bsurf.material.name = 'WhiteboardMat'; scene.add(bsurf); S.boardMesh = bsurf;

  // shelf + books
  const R = rng(11); const shelf = new THREE.Group(); shelf.position.set(-2.6, 0, -2.75); scene.add(shelf);
  const wood = std('#6d4a30', 0.7);
  for (let i = 0; i < 4; i++) shelf.add(box(1.3, 0.04, 0.35, wood, 0, 0.35 + i * 0.5, 0));
  shelf.add(box(0.04, 2, 0.35, wood, -0.65, 1, 0)); shelf.add(box(0.04, 2, 0.35, wood, 0.65, 1, 0));
  for (let i = 0; i < 4; i++) for (let x = -0.55; x < 0.5; x += 0.08 + R() * 0.03) {
    const hh = 0.22 + R() * 0.15; shelf.add(box(0.06, hh, 0.22, std(['#c44', '#335', '#d9a441', '#2f6a5f', '#ddd'][Math.floor(R() * 5)]), x, 0.37 + i * 0.5 + hh / 2, 0));
  }
  const p1 = plant(1.4, 5); p1.position.set(-3.7, 0, -2.4); scene.add(p1);
  const p2 = plant(1.1, 9); p2.position.set(2.9, 0, -2.5); scene.add(p2);
  // pendant lamps
  for (const x of [-1, 1.3]) {
    const cord = box(0.01, 1.2, 0.01, std('#111'), x, 2.8, -1.2); scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.25, 24, 1, true), std('#2d2d2d', 0.4, 0.5)); shade.position.set(x, 2.15, -1.2); scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#ffe2b0' })); bulb.position.set(x, 2.05, -1.2); scene.add(bulb);
  }

  // desk
  const desk = new THREE.Group(); desk.position.set(0, 0, -1.25); scene.add(desk); S.desk = desk;
  desk.add(box(1.7, 0.05, 0.85, std('#c09163', 0.55), 0, 0.74, 0));
  const steel = std('#1d1d1d', 0.4, 0.7);
  for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) desk.add(box(0.04, 0.72, 0.04, steel, x, 0.36, z));
  // chair
  const chair = new THREE.Group(); chair.position.set(0, 0, -1.85); scene.add(chair); S.chair = chair;
  const chm = std('#2e2f33', 0.8);
  chair.add(box(0.5, 0.07, 0.48, chm, 0, 0.47, 0)); chair.add(box(0.48, 0.42, 0.06, chm, 0, 0.74, -0.24));
  chair.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42), steel)).position.y = 0.22;
  // laptop (screen faces the founder, -z)
  const lap = new THREE.Group(); lap.position.set(0, 0.765, -1.42); scene.add(lap); S.laptop = lap;
  const alu = std('#9a9ca1', 0.35, 0.8);
  lap.add(box(0.34, 0.016, 0.24, alu, 0, 0.008, 0));
  const hinge = new THREE.Group(); hinge.position.set(0, 0.016, 0.12); lap.add(hinge);
  const lid = box(0.34, 0.23, 0.01, alu, 0, 0.115, 0); hinge.add(lid);
  const scrT = canvasTex(680, 440, drawLaptopScreen); S.laptopScreen = scrT;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.205), new THREE.MeshBasicMaterial({ map: scrT.tex })); scr.position.set(0, 0.115, -0.006); scr.rotation.y = Math.PI; hinge.add(scr);
  hinge.rotation.x = 0.28; S.hinge = hinge; S.laptopGlow = scr;
  // phone
  const phone = new THREE.Group(); phone.position.set(0.5, 0.766, -1.02); phone.rotation.y = -0.35; scene.add(phone); S.phone = phone;
  phone.add(box(0.075, 0.009, 0.155, std('#18181c', 0.3, 0.6)));
  const phT = canvasTex(500, 1000, drawPhone); S.phoneScreen = phT;
  const phS = new THREE.Mesh(new THREE.PlaneGeometry(0.069, 0.148), new THREE.MeshBasicMaterial({ map: phT.tex })); phS.rotation.x = -Math.PI / 2; phS.position.y = 0.005; phone.add(phS);
  // steel tumbler
  const tum = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.033, 0.12, 24), std('#d6d8db', 0.15, 1)); tum.position.set(-0.55, 0.825, -1.1); tum.castShadow = true; scene.add(tum); S.tumbler = tum;
  // resume pile
  const pile = new THREE.Group(); pile.position.set(-0.35, 0.765, -1.3); scene.add(pile); S.pile = pile;
  const paper = std('#f4f2ec', 0.9); const RP = rng(21);
  for (let i = 0; i < 26; i++) { const p = box(0.21, 0.004, 0.297, paper, (RP() - .5) * 0.05, i * 0.005, (RP() - .5) * 0.05); p.rotation.y = (RP() - .5) * 0.4; pile.add(p); }

  // people
  S.founder = mkPerson({ avatar: 'founder' });
  S.founder.root.position.set(0, 0, -1.78); scene.add(S.founder.root);
  S.guest = makePerson({ shirt: '#d9d4c7', pants: '#3b3f4a', skin: '#8a5a3f', hair: '#1a1410', hairStyle: 'long', glasses: true });
  scene.add(S.guest.root); S.guest.root.visible = false;

  S.lynk = makeLynk(0.085); scene.add(S.lynk.group);

  // lights
  S.hemi = new THREE.HemisphereLight('#fff6e8', '#7a6a58', 0.55); scene.add(S.hemi);
  S.sun = new THREE.DirectionalLight('#fff1dc', 2.4); S.sun.position.set(4, 4.5, 1.5); S.sun.castShadow = true;
  S.sun.shadow.mapSize.set(2048, 2048); Object.assign(S.sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, near: 0.5, far: 15 }); S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.02; scene.add(S.sun);
  S.lampA = new THREE.PointLight('#ffcf8f', 1.2, 6, 1.6); S.lampA.position.set(-1, 2.0, -1.2); scene.add(S.lampA);
  S.lampB = new THREE.PointLight('#ffcf8f', 1.2, 6, 1.6); S.lampB.position.set(1.3, 2.0, -1.2); scene.add(S.lampB);
  S.screenLight = new THREE.PointLight('#9fb4ff', 0, 1.6, 2); S.screenLight.position.set(0, 1.0, -1.5); scene.add(S.screenLight);
  // soft front fill (big window-like area light from camera side) + cool rim to separate the founder from the wall
  S.fill = new THREE.RectAreaLight('#ffe9d6', 2.2, 2.2, 1.4); S.fill.position.set(0.9, 1.6, 0.6); S.fill.lookAt(0, 1.2, -1.78); scene.add(S.fill);
  S.rim = new THREE.DirectionalLight('#c9dbff', 1.6); S.rim.position.set(-2.2, 2.6, -3.6); S.rim.target.position.set(0, 1.2, -1.78); scene.add(S.rim); scene.add(S.rim.target);
  S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.radius = 4;

  S.setLight = (mode) => {
    S.lightMode = mode; const day = mode === 'day', eve = mode === 'evening', warm = mode === 'warm';
    S.sun.intensity = day ? 2.4 : warm ? 2.8 : 0.15;
    S.sun.color.set(warm ? '#ffd9a8' : '#eef3ff');
    S.hemi.intensity = eve ? 0.06 : 0.22;
    S.fill.intensity = eve ? 0.5 : warm ? 2.6 : 2.2; S.fill.color.set(warm ? '#ffd8b5' : '#ffefe2');
    S.rim.intensity = eve ? 2.2 : 1.6;
    S.sky.material.color.set(eve ? '#1b2440' : warm ? '#ffe7c4' : '#dfeaf3');
    S.lampA.intensity = S.lampB.intensity = eve ? 0.6 : 0.5;
    S.screenLight.intensity = eve ? 2.2 : 0.4;
    scene.background.set(eve ? '#121722' : '#cfc8bc');
  };
  return S;
}

/* ---------- ZOOM TILE "home" set (rendered once per tile) ---------- */
export function buildTileSet() {
  const scene = new THREE.Scene();
  const T = { scene };
  T.wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), std('#cbb89d', 0.95)); T.wall.position.set(0, 1.5, -0.9); T.wall.receiveShadow = true; scene.add(T.wall);
  const props = {};
  props.shelf = new THREE.Group(); const wood = std('#6b4a30');
  for (let i = 0; i < 2; i++) props.shelf.add(box(0.8, 0.03, 0.2, wood, 0.55, 1.45 + i * 0.35, -0.8));
  const R = rng(4); for (let i = 0; i < 2; i++) for (let x = 0.22; x < 0.9; x += 0.07) props.shelf.add(box(0.05, 0.18 + R() * 0.1, 0.15, std(['#c44', '#357', '#d9a441', '#eee'][Math.floor(R() * 4)]), x, 1.56 + i * 0.35, -0.8));
  props.plant = plant(0.9, 3); props.plant.position.set(-0.75, 0.6, -0.7);
  props.frame = new THREE.Group(); props.frame.add(box(0.5, 0.38, 0.03, std('#222'), -0.55, 1.85, -0.87)); props.frame.add(box(0.44, 0.32, 0.01, std('#c97b4a'), -0.55, 1.85, -0.85));
  props.kitchen = new THREE.Group(); props.kitchen.add(box(2.6, 0.5, 0.4, std('#3f6b5a'), 0, 1.95, -0.75)); props.kitchen.add(box(2.6, 0.04, 0.5, std('#ddd'), 0, 0.95, -0.6));
  for (let x = -0.9; x < 1; x += 0.3) props.kitchen.add(box(0.12, 0.16, 0.12, std(['#c55', '#e9c46a', '#ddd'][Math.floor(R() * 3)]), x, 1.05, -0.65));
  props.neon = new THREE.Group(); const nm = new THREE.MeshBasicMaterial({ color: '#ff3fd0' });
  props.neon.add(box(0.9, 0.025, 0.02, nm, 0.4, 1.95, -0.85)); props.neon.add(box(0.025, 0.6, 0.02, new THREE.MeshBasicMaterial({ color: '#ffd23f' }), -0.6, 1.7, -0.85));
  props.bag = box(0.45, 0.3, 0.2, std('#5a3d2b'), 0.45, 1.2, 0.15);
  props.window = new THREE.Group(); props.window.add(box(0.9, 1.0, 0.02, new THREE.MeshBasicMaterial({ color: '#e7f0f7' }), -0.6, 1.7, -0.88)); props.window.add(box(0.03, 1.0, 0.03, std('#fff'), -0.6, 1.7, -0.86));
  for (const k in props) { scene.add(props[k]); props[k].visible = false; }
  T.props = props;
  // webcam look: soft monitor glow from the front, a window key from one side, a warm practical rim behind
  T.key = new THREE.RectAreaLight('#fff1e2', 6, 1.2, 1.0); T.key.position.set(0.9, 1.9, 1.2); T.key.lookAt(0, 1.5, 0); scene.add(T.key);
  T.screen = new THREE.RectAreaLight('#dfe8ff', 2.5, 0.6, 0.35); T.screen.position.set(0, 1.45, 0.7); T.screen.lookAt(0, 1.55, 0); scene.add(T.screen);
  T.shadowKey = new THREE.DirectionalLight('#fff4e6', 0.8); T.shadowKey.position.set(1.2, 2.5, 2); T.shadowKey.castShadow = true; T.shadowKey.shadow.mapSize.set(2048, 2048); T.shadowKey.shadow.normalBias = 0.02; scene.add(T.shadowKey);
  T.rimL = new THREE.DirectionalLight('#ffd9b0', 1.4); T.rimL.position.set(-1.2, 2.2, -1.5); scene.add(T.rimL);
  T.fill = new THREE.HemisphereLight('#ffffff', '#55463a', 0.25); scene.add(T.fill);
  T.neonL = new THREE.PointLight('#ff3fd0', 0, 3); T.neonL.position.set(0.8, 1.9, 0.3); scene.add(T.neonL);
  T.neonL2 = new THREE.PointLight('#3f7bff', 0, 3); T.neonL2.position.set(-0.8, 1.6, 0.4); scene.add(T.neonL2);
  T.people = {};
  T.lynk = makeLynk(0.16); T.lynk.group.position.set(0, 1.42, 0); scene.add(T.lynk.group);
  T.cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 20);
  T.configure = (cfg) => {
    T.wall.material.color.set(cfg.wall || '#cbb89d');
    T.wall.visible = !cfg.void;  // void: no wall, Lynk floats on scene.background
    for (const k in props) props[k].visible = (cfg.props || []).includes(k);
    const neon = (cfg.props || []).includes('neon');
    T.neonL.intensity = neon ? 3 : 0; T.neonL2.intensity = neon ? 2 : 0;
    T.key.intensity = cfg.dim ? 2 : cfg.studio ? 3 : 6; T.fill.intensity = cfg.dim ? 0.1 : cfg.studio ? 0.6 : 0.25;
    for (const id in T.people) T.people[id].root.visible = false;
    T.lynk.group.visible = !!cfg.lynk;
    if (cfg.person) {
      if (!T.people[cfg.id]) { const p = mkPerson(cfg.person); T.people[cfg.id] = p; scene.add(p.root); }
      T.people[cfg.id].root.visible = true;
      return T.people[cfg.id];
    }
    return null;
  };
  return T;
}

/* ---------- VOID set (resume avalanche) ---------- */
export function buildVoid() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050506');
  const V = { scene };
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), std('#0b0b0c', 0.9)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  V.spot = new THREE.SpotLight('#fff4e0', 60, 12, 0.55, 0.6, 1.5); V.spot.position.set(0.5, 6, 2); V.spot.castShadow = true; V.spot.shadow.mapSize.set(2048, 2048); scene.add(V.spot); scene.add(V.spot.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#000000', 0.15));
  const vr = new THREE.DirectionalLight('#9fc0ff', 1.4); vr.position.set(-2, 3, -3); scene.add(vr);
  V.founder = mkPerson({ avatar: 'founder' });
  scene.add(V.founder.root);
  // instanced papers
  const N = 520; const geo = new THREE.BoxGeometry(0.21, 0.003, 0.297);
  const tex = canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '700 22px Inter'; c.fillText('RESUME', 20, 40); c.fillStyle = '#bbb'; for (let i = 0; i < 12; i++) c.fillRect(20, 70 + i * 22, 140 + (i * 37 % 80), 8); });
  V.papers = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.85 }), N); V.papers.castShadow = true; V.papers.receiveShadow = true; scene.add(V.papers);
  const R = rng(99); V.pp = [];
  for (let i = 0; i < N; i++) {
    const ang = R() * Math.PI * 2, rad = Math.pow(R(), 0.7) * 1.1;
    V.pp.push({ t0: R() * 1.6, x: Math.cos(ang) * rad, z: Math.sin(ang) * rad * 0.8, y0: 3.2 + R() * 2.5, rx: R() * 6, rz: R() * 6, spin: (R() - .5) * 9, fx: (R() - .5) * 0.8, fz: (R() - .5) * 0.8 });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  V.update = (t) => {
    V.pp.forEach((o, i) => {
      const lt = Math.max(0, t - o.t0);
      const rest = Math.max(0, 1.25 - Math.hypot(o.x, o.z)) * 0.9 + 0.003 * (i % 40);
      const y = Math.max(rest, o.y0 - 4.9 * lt * lt * 0.55);
      const landed = y <= rest + 1e-4;
      p.set(o.x + o.fx * Math.min(lt, 1) * 0.4, t < o.t0 ? 99 : y, o.z + o.fz * Math.min(lt, 1) * 0.4);
      e.set(landed ? (o.rx % 0.6) - 0.3 : o.rx + o.spin * lt, o.rz, landed ? (o.rz % 0.6) - 0.3 : o.rz + o.spin * lt * 0.7);
      q.setFromEuler(e); m.compose(p, q, s); V.papers.setMatrixAt(i, m);
    });
    V.papers.instanceMatrix.needsUpdate = true;
  };
  return V;
}
