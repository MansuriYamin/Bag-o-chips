// Builds the food QR: dark squares are fillings, light squares are creamy sauce.
import * as THREE from 'three';
import qrcode from '../vendor/qrcode.mjs';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { food, rng } from './food.js';
import { Bag, BAG_H } from './bag.js';

const $ = (id) => document.getElementById(id);
const W = 2480, H = 3508;                       // A4 at 300 dpi; the 3D scene uses 1 unit = 100 px
const MODES = {
  // slab: sauce size, y: its centre above the middle, drip: drip length (all in 3D units)
  poster: { w: W, h: H, slab: 15.6, y: -1.2, drip: 0.75, bag: 7.1, label: { logoY: 0.4, logoScale: 0.76, chips: false } },
  sticker: { w: 2400, h: 2400, slab: 15, y: 1, drip: 0.35, bag: 7.4, label: { logoY: 0.3, logoScale: 0.42, chips: false } },
};
// how each filling is used as a dark square: [tint, size in squares]
const DARK = [['olive', 1, 3.2], ['chicken', 0.5, 3.3], ['jalapeno', 0.4, 2.95], ['capsicum', 0.55, 3.9], ['chicken', 0.42, 3.3], ['olive', 1, 3.2]];

function rounded(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// sauce puddle with drips running down over the packet
function puddle(size, drip) {
  const h = size / 2, r = 1.1, s = new THREE.Shape(), R = rng(8);
  s.moveTo(-h, h - r); s.quadraticCurveTo(-h, h, -h + r, h);
  s.bezierCurveTo(-h * 0.4, h + 0.22, h * 0.3, h - 0.08, h - r, h); s.quadraticCurveTo(h, h, h, h - r);
  s.bezierCurveTo(h + 0.18, h * 0.3, h - 0.06, -h * 0.4, h, -h + r);
  s.quadraticCurveTo(h, -h, h - r, -h);
  const n = 7, span = size - 2 * r, step = span / n;
  for (let i = 0; i < n; i++) {
    const x0 = h - r - i * step, d = 0.35 + drip * [0.9, 1.9, 0.5, 1.2, 0.7, 2.2, 1.0][i], w = step * 0.56, x1 = x0 - w;
    s.lineTo(x0 - 0.02, -h - d + w / 2);
    s.absarc((x0 + x1) / 2, -h - d + w / 2, w / 2 - 0.02, 0, Math.PI, true);
    s.lineTo(x1, -h - 0.25);
    s.quadraticCurveTo(x1 - (step - w) / 2, -h + 0.12 * R(), x0 - step, -h - 0.25);
  }
  s.quadraticCurveTo(-h, -h, -h, -h + r); s.closePath();
  return s;
}

function build3D(qr, mode) {
  const { w, h, slab, y: qy, drip, bag: bs, label } = MODES[mode], n = qr.getModuleCount();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const cam = new THREE.OrthographicCamera(-w / 200, w / 200, h / 200, -h / 200, 0.1, 80); cam.position.z = 40;
  const sun = new THREE.DirectionalLight('#fff6e6', 1.9); sun.position.set(-7, 11, 22);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 20, bottom: -20, near: 1, far: 60 });
  scene.add(sun);
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const R = rng(31);
  const cell = slab / (n + 8);                  // 4 squares of clear sauce on every side

  // packet
  const bag = new Bag($logo, 2048); bag.setColor('#5b1fa6', label); bag.setOpen(1); bag.strip.visible = false;
  bag.group.scale.set(bs, bs * 0.92, bs * 0.5); bag.group.position.set(0, qy - slab / 2 - BAG_H * bs * 0.92 + 1.9, -4);
  bag.group.rotation.x = 0.05; scene.add(bag.group);

  // chips fanned out behind the sauce
  const chip = food('chip');
  const fan = (x, y, s, z) => { const m = add(new THREE.Mesh(chip.geo, chip.mat)); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.set((R() - 0.5) * 0.9, (R() - 0.5) * 0.9, R() * 6.3); };
  const e = slab / 2;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    fan(-e - 0.15 + (R() - 0.5) * 0.7, qy - e + 0.3 + t * (slab - 0.2), 5.6 + R() * 1.6, -1.8 - R());
    fan(e + 0.15 + (R() - 0.5) * 0.7, qy - e + 0.3 + t * (slab - 0.2), 5.6 + R() * 1.6, -1.8 - R());
    fan(-e + t * slab, qy + e + 0.15 + (R() - 0.5) * 0.6, 5.6 + R() * 1.6, -1.8 - R());
  }
  const leaf = food('coriander'), jal = food('jalapeno');
  for (const [k, x, y, s] of [[leaf, -e + 0.5, qy + e + 0.35, 7], [leaf, e + 0.35, qy - e + 1.6, 7], [jal, e - 0.7, qy + e + 0.45, 6], [jal, -e - 0.45, qy - e + 1.3, 6]]) {
    const soft = (o) => { const t = o.clone(); t.roughness = 0.8; t.envMapIntensity = 0.5; t.color.multiplyScalar(0.75); return t; };
    const m = add(new THREE.Mesh(k.geo, k === jal ? k.mat.map(soft) : k.mat)); m.scale.setScalar(s); m.position.set(x, y, -0.4); if (k === jal) m.rotation.set(1.3, R() * 6, 0); else m.rotation.set(-0.2, 0.2, R() * 6);
  }

  // sauce
  const sauce = add(new THREE.Mesh(
    new THREE.ExtrudeGeometry(puddle(slab, drip), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.16, bevelSegments: 8, curveSegments: 20 }),
    new THREE.MeshStandardMaterial({ color: '#fff4d6', roughness: 0.3 })));
  const top = 0.33; sauce.position.set(0, qy, 0);

  // dark squares
  const at = (r, c) => [(c - (n - 1) / 2) * cell, qy + ((n - 1) / 2 - r) * cell];
  const eye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const char = new THREE.MeshStandardMaterial({ color: '#2b1008', roughness: 0.7 });
  const plate = new THREE.ShapeGeometry(rounded(cell * 1.0, cell * 1.0, cell * 0.16), 4);
  const spots = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c) && !eye(r, c)) spots.push([r, c]);
  const plates = new THREE.InstancedMesh(plate, char, spots.length), M = new THREE.Matrix4();
  const used = {}, insts = DARK.map(([k, tint, size]) => {
    const f = food(k);
    // matte copies: glare on a dark square would make it look light to a scanner
    const matte = (x) => { const y = x.clone(); y.roughness = 0.75; y.envMapIntensity = 0.5; return y; };
    const m = new THREE.InstancedMesh(f.geo, Array.isArray(f.mat) ? f.mat.map(matte) : matte(f.mat), spots.length); m.count = 0; m.userData = { tint, size, k }; return add(m);
  });
  const d = new THREE.Object3D(), col = new THREE.Color();
  spots.forEach(([r, c], i) => {
    const [x, y] = at(r, c); plates.setMatrixAt(i, M.makeTranslation(x, y, top + 0.012));
    const ban = [used[(r - 1) + ',' + c], used[r + ',' + (c - 1)]]; let pick;
    do pick = (R() * DARK.length) | 0; while (ban.includes(DARK[pick][0]));
    used[r + ',' + c] = DARK[pick][0];
    const m = insts[pick], { tint, size, k } = m.userData;
    d.position.set(x, y, top + 0.12); d.scale.setScalar(cell * size);
    if (k === 'olive' || k === 'jalapeno') d.rotation.set(Math.PI / 2 + (R() - 0.5) * 0.25, R() * 6, (R() - 0.5) * 0.25, 'XZY');
    else d.rotation.set((R() - 0.5) * 0.5, (R() - 0.5) * 0.5, ((R() * 4) | 0) * 1.5708 + (R() - 0.5) * 0.4);
    d.updateMatrix(); m.setMatrixAt(m.count, d.matrix); m.setColorAt(m.count, col.setScalar(tint * (0.85 + R() * 0.3))); m.count++;
  });
  plates.receiveShadow = true; scene.add(plates);

  // the three corner eyes: purple packet foil around a grilled chicken block
  const foil = new THREE.MeshStandardMaterial({ color: '#340b7c', roughness: 0.6, envMapIntensity: 0.45 });
  const ring = rounded(cell * 7, cell * 7, cell * 1.5); ring.holes.push(new THREE.Path(rounded(cell * 5, cell * 5, cell * 0.9).getPoints(8).reverse()));
  const ringGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 4, curveSegments: 14 });
  const core = new THREE.ExtrudeGeometry(rounded(cell * 3, cell * 3, cell * 0.8), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 4 });
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) {
    const [x, y] = at(r, c);
    add(new THREE.Mesh(ringGeo, foil)).position.set(x, y, top);
    add(new THREE.Mesh(core, foil)).position.set(x, y, top);
  }
  renderer.render(scene, cam);
  const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(renderer.domElement, 0, 0);
  renderer.dispose(); renderer.forceContextLoss();
  return out;
}

function lines(g, arr, x, y, lh) { arr.forEach((t, i) => g.fillText(t, x, y + i * lh)); }

function compose(mode, qr) {
  const { w, h } = MODES[mode], art = build3D(qr, mode), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (mode === 'sticker') { g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.clip(); }
  g.fillStyle = '#ffcc0a'; g.fillRect(0, 0, w, h);
  if (mode === 'poster') {
    const lw = 780, lh = lw * ($logo.height / $logo.width);
    g.drawImage($logo, 90, 80, lw, lh);
    g.fillStyle = '#000'; g.font = '252px Lilita'; g.textAlign = 'left';
    const head = ['Scan it, load it,', 'shake it, eat it!'];
    g.font = '200px Lilita'; g.font = `${Math.floor(200 * 1420 / Math.max(...head.map((t) => g.measureText(t).width)))}px Lilita`;
    lines(g, head, 950, 290, 205);
    g.font = '700 80px Kalam'; g.fillText('Build your own bag on your phone', 954, 615);
  }
  g.drawImage(art, 0, 0);
  if (mode === 'poster') {
    g.fillStyle = '#000'; g.font = '700 60px Kalam';
    g.textAlign = 'left'; lines(g, ['Al Burooj Road,', 'Makarba,', 'Ahmedabad'], 70, 3230, 78);
    g.textAlign = 'right'; lines(g, ['Saturday', 'and Sunday', '7 PM to 12 AM'], w - 70, 3230, 78);
  } else {
    g.lineWidth = 60; g.strokeStyle = '#000'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 30, 0, 7); g.stroke();
  }
  return c;
}

const $logo = new Image(); $logo.src = 'assets/logo.png';
const out = {};
async function make() {
  const url = $('url').value.trim();
  $('msg').textContent = 'Making the poster';
  await new Promise((r) => setTimeout(r, 30));
  const qr = qrcode(0, 'Q'); qr.addData(url); qr.make();
  for (const m of Object.keys(MODES)) out[m] = compose(m, qr);
  const v = $('view'); v.width = W; v.height = H; v.getContext('2d').drawImage(out.poster, 0, 0);
  $('msg').textContent = qr.getModuleCount() > 33 ? 'Done, but this link is long, so the squares are small. A shorter link scans more easily.' : 'Done. Scan it with your phone before you print it.';
  window.__poster = out;
}
const save = (m) => out[m]?.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `bag-o-chips-${m}.png`; a.click(); });
$('dl-poster').onclick = () => save('poster'); $('dl-sticker').onclick = () => save('sticker');
$('f').onsubmit = (e) => { e.preventDefault(); make(); };
$('url').value = new URLSearchParams(location.search).get('url') || new URL('./', location.href).href;
await $logo.decode();
await Promise.all(['100px Lilita', '700 60px Kalam'].map((f) => document.fonts.load(f)));
await make();
