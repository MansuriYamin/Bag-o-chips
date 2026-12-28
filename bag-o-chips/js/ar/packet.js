// The packet as a character: the shop's own bag with a face, arms and legs. Rough test model.
import * as THREE from 'three';
import { Bag, BAG_H, halfWidth, halfDepth } from '../bag.js';

const LEG = 0.55, INK = '#15101c';
const MOODS = ['smirk', 'grin', 'sad', 'wail', 'flat', 'o', 'talk1', 'talk2'];
const LABEL = { logoY: 0.72, logoScale: 0.86, chips: false };
const damp = (dt, k) => 1 - Math.exp(-dt * k);
const REST = { mood: 'smirk', armL: [0.35, 0.3], armR: [0.35, 0.3], legL: 0, legR: 0, rx: 0, ry: 0, rz: 0, sy: 1, hop: 0, lift: 0, dx: 0, brow: 0, eyes: 1, tears: false, point: false };

function surface(x, y) {                         // how far the front of the sealed bag sticks out at x, y
  const v = Math.min(1, Math.max(0, y / BAG_H)), c = Math.min(1, Math.abs(x) / halfWidth(v, 0)) ** (1 / 0.85);
  return Math.sqrt(1 - c * c) ** 0.8 * halfDepth(v, 0);
}

function mouthSheet() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  const open = (w, h, y = 0, tongue = true) => {
    g.fillStyle = INK; g.beginPath(); g.ellipse(0, y, w, h, 0, 0, 7); g.fill();
    if (tongue) { g.save(); g.clip(); g.fillStyle = '#e2405c'; g.beginPath(); g.ellipse(0, y + h * 0.75, w * 0.65, h * 0.6, 0, 0, 7); g.fill(); g.restore(); }
  };
  const line = (fn) => { g.lineWidth = 15; g.lineCap = 'round'; g.strokeStyle = INK; g.beginPath(); fn(); g.stroke(); };
  const draw = {
    smirk: () => line(() => { g.moveTo(-58, 6); g.quadraticCurveTo(20, 34, 66, -26); }),
    grin: () => { g.fillStyle = INK; g.beginPath(); g.moveTo(-84, -26); g.quadraticCurveTo(0, -6, 84, -26); g.quadraticCurveTo(62, 54, 0, 54); g.quadraticCurveTo(-62, 54, -84, -26); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-90, -40, 180, 36); g.fillStyle = '#e2405c'; g.beginPath(); g.ellipse(0, 56, 44, 24, 0, 0, 7); g.fill(); g.restore(); },
    sad: () => line(() => { g.moveTo(-54, 24); g.quadraticCurveTo(0, -36, 54, 24); }),
    wail: () => { open(66, 48, 4); },
    flat: () => line(() => { g.moveTo(-46, 4); g.lineTo(46, 8); }),
    o: () => open(26, 30, 0, false),
    talk1: () => open(48, 22), talk2: () => open(56, 42, 4),
  };
  MOODS.forEach((m, i) => { g.save(); g.translate((i % 4) * 256 + 128, (i >> 2) * 128 + 64); draw[m](); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.25, 0.5); return t;
}

export class Packet {
  constructor(logo, color) {
    this.color = color; this.gold = false;
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.body = new THREE.Group();
    this.root.add(this.tilt); this.tilt.add(this.body); this.body.position.y = LEG;
    this.bag = new Bag(logo, 512); this.bag.setColor(color, LABEL); this.bag.inner.visible = false;
    this.body.add(this.bag.group);
    const ink = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.55 }), white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    this.lidMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });

    this.eyes = [-1, 1].map((s) => {
      const g = new THREE.Group(), x = s * 0.34, y = 1.86;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), white), pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), ink);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      pupil.scale.z = 0.4; pupil.position.z = 0.26; glint.position.set(0.045, 0.05, 0.1); pupil.add(glint);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.365, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.lidMat), eye = new THREE.Group(); eye.scale.z = 0.6; eye.add(ball, pupil, lid);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.36, 4, 10), ink); brow.position.set(0, 0.4, 0.14);
      g.add(eye, brow); g.position.set(x, y, surface(x, y) + 0.08); this.body.add(g);
      return { side: s, lid, pupil, brow };
    });

    this.sheet = mouthSheet();
    const mg = new THREE.PlaneGeometry(1.15, 0.575, 14, 8), p = mg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, surface(p.getX(i), p.getY(i) + 1.32) + 0.035);
    mg.computeVertexNormals();
    this.mouth = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: this.sheet, transparent: true, depthWrite: false })); this.mouth.position.y = 1.32; this.body.add(this.mouth);

    const tube = (r, l) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), ink); m.position.y = -l / 2; return m; };
    this.arms = [-1, 1].map((s) => {
      const up = new THREE.Group(), low = new THREE.Group(), hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), white);
      up.position.set(s * 1.02, 1.25, 0.05); up.add(tube(0.06, 0.55), low); low.position.y = -0.55; low.add(tube(0.06, 0.5), hand); hand.position.y = -0.58;
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.1, 4, 8), white), finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 4, 8), white);
      thumb.position.set(-s * 0.13, 0.03, 0.05); thumb.rotation.z = s * 0.9; finger.position.y = -0.2; finger.visible = false; hand.add(thumb, finger);
      this.body.add(up); return { side: s, up, low, finger };
    });
    this.legs = [-1, 1].map((s) => {
      const leg = new THREE.Group(), shoe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), white);
      leg.position.set(s * 0.42, LEG + 0.08, 0); shoe.scale.set(0.85, 0.5, 1.25); shoe.position.set(0, -LEG + 0.02, 0.1); leg.add(tube(0.07, LEG - 0.08), shoe);
      this.tilt.add(leg); return leg;
    });
    this.tears = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: '#5cc4ff', roughness: 0.1 })); m.scale.y = 1.4; m.visible = false; m.userData.k = i / 8; this.body.add(m); return m;
    });
    this.wardrobe(); this.now = structuredClone(REST); this.target = REST; this.t = 0; this.talking = false; this.squash = 0; this.squashV = 0; this.blink = 2;
    this.root.traverse((o) => { o.userData.packet = true; });
  }
  wardrobe() {
    const gold = new THREE.MeshStandardMaterial({ color: '#ffc21a', metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide }), red = new THREE.MeshStandardMaterial({ color: '#c5161d', roughness: 0.4 });
    this.crown = new THREE.Group(); const n = 60, pts = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, saw = Math.abs(((i / n) * 5) % 1 - 0.5) * 2, top = 0.24 + saw * 0.38; for (const [y, r] of [[0, 0.56], [top, 0.56 + top * 0.22]]) pts.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.62); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); this.crown.add(new THREE.Mesh(g, gold));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), gold), j = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), red); b.position.set(Math.sin(a) * 0.7, 0.66, Math.cos(a) * 0.44); j.position.set(Math.sin(a + 0.63) * 0.58, 0.14, Math.cos(a + 0.63) * 0.36); this.crown.add(b, j); }
    this.crown.position.set(0, BAG_H + 0.09, 0); this.crown.rotation.z = -0.1;
    const cloth = new THREE.PlaneGeometry(1, 1, 16, 12), p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, d = 0.5 - p.getY(i); p.setXYZ(i, x * (1.0 + d * 0.65), 2.05 - d * 2.35, -0.3 - d * 0.35 - Math.cos(x * 9) * 0.05 * d); }
    cloth.computeVertexNormals(); this.cape = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: '#c5161d', roughness: 0.75, side: THREE.DoubleSide }));
    this.body.add(this.crown, this.cape); this.wear();
  }
  wear({ crown = false, cape = false, gold = false } = {}) {
    this.crown.visible = crown; this.cape.visible = cape; if (gold === this.gold) return; this.gold = gold;
    const c = gold ? '#e8a800' : this.color; this.bag.setColor(c, LABEL); this.lidMat.color.set(c);
    for (const m of [this.bag.mat, this.bag.strip.material, this.lidMat]) { m.metalness = gold ? 0.8 : m === this.lidMat ? 0 : m === this.bag.mat ? 0.25 : 0.35; m.roughness = gold ? 0.24 : 0.35; }
  }
  pose(p) { this.target = { ...REST, ...p }; }
  poke(v = 2.2) { this.squashV -= v; }           // bounce like a full bag of air
  update(dt, eye) {
    this.t += dt; const n = this.now, g = this.target, k = damp(dt, 11), mix = (a, b) => a + (b - a) * k;
    if (Math.abs(n.ry - g.ry) > Math.PI) n.ry += Math.sign(g.ry - n.ry) * Math.PI * 2;   // after a full spin, do not unwind
    for (const key of ['legL', 'legR', 'rx', 'ry', 'rz', 'sy', 'hop', 'lift', 'dx', 'brow', 'eyes']) n[key] = mix(n[key], g[key]);
    for (const key of ['armL', 'armR']) n[key] = [mix(n[key][0], g[key][0]), mix(n[key][1], g[key][1])];
    this.squashV += (-this.squash * 190 - this.squashV * 11) * dt; this.squash = Math.max(-0.45, Math.min(0.35, this.squash + this.squashV * dt));

    this.tilt.position.set(n.dx, n.hop + n.lift, 0); this.tilt.rotation.set(n.rx, n.ry, n.rz);
    const sy = n.sy * (1 + this.squash) * (1 + Math.sin(this.t * 2.4) * 0.008), sx = 1 / Math.sqrt(sy);
    this.body.scale.set(sx, sy, sx);
    this.arms.forEach((a, i) => { const [r, e] = i ? n.armR : n.armL; a.up.rotation.z = a.side * r; a.low.rotation.z = a.side * e; a.up.rotation.x = -0.25; a.finger.visible = i === 1 && g.point; });
    this.legs[0].rotation.x = -n.legL; this.legs[1].rotation.x = -n.legR;

    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.6 + Math.random() * 3;
    const open = this.blink < 0 ? 0.06 : n.eyes, look = this.body.worldToLocal(eye.clone()).sub(new THREE.Vector3(0, 1.86, 0.4)).normalize();
    for (const e of this.eyes) {
      e.lid.rotation.x = 1.5 - 2.6 * open; e.pupil.visible = open > 0.12; e.pupil.position.x = Math.max(-0.12, Math.min(0.12, look.x * 0.16)); e.pupil.position.y = Math.max(-0.1, Math.min(0.12, look.y * 0.16));
      e.brow.rotation.z = Math.PI / 2 + e.side * n.brow; e.brow.position.y = 0.3 + 0.12 * Math.min(1, open);
    }
    const mood = this.talking ? (['talk1', 'talk2', g.mood, 'talk2'])[Math.floor(this.t * 9) % 4] : g.mood, m = MOODS.indexOf(mood);
    this.sheet.offset.set((m % 4) * 0.25, m < 4 ? 0.5 : 0);
    for (const d of this.tears) {
      d.visible = g.tears; if (!g.tears) continue;
      const q = (this.t * 1.1 + d.userData.k) % 1, s = d.userData.k * 8 % 2 < 1 ? -1 : 1; d.position.set(s * (0.45 + q * 0.5), 1.72 + q * 0.5 - q * q * 1.9, 0.75 + q * 0.3); d.scale.setScalar(1 - q * 0.4);
    }
  }
}
