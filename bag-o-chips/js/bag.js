// The packet: a foil pillow bag that can be sealed (open = 0) or torn open (open = 1).
import * as THREE from 'three';
import { rng } from './food.js';

export const BAG_H = 2.3;
const COLS = 64, ROWS = 36;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export function halfWidth(v, open) { return mix(1.06, 0.97, smooth(0, 0.4, v)) + mix(0.07 * smooth(0.7, 1, v), 0.03 * smooth(0.6, 1, v), open); }
export function halfDepth(v, open) {
  const base = mix(0.2, 0.56, smooth(0, 0.38, v));
  return mix(base * (1 - smooth(0.5, 0.96, v)) + 0.015, base + 0.03 * smooth(0.7, 1, v), open);
}

// logoY, logoScale and chips let the poster place the artwork where it stays visible
export function drawLabel(canvas, color, logo, { logoY = 0.55, logoScale = 1, chips = true } = {}) {
  const g = canvas.getContext('2d'), W = canvas.width / 2, H = canvas.height;
  const base = new THREE.Color(color), r = rng(21);
  const shade = (k) => '#' + base.clone().multiplyScalar(k).getHexString();
  g.fillStyle = color; g.fillRect(0, 0, W * 2, H);
  // printed facets
  const n = 14, m = 8, pt = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) pt.push([(i + (r() - 0.5) * 0.7) * (2 * W / n), (j + (r() - 0.5) * 0.7) * (H / m)]);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = pt[j * (n + 1) + i], b = pt[j * (n + 1) + i + 1], c = pt[(j + 1) * (n + 1) + i], d = pt[(j + 1) * (n + 1) + i + 1];
    for (const t of [[a, b, c], [b, d, c]]) {
      g.fillStyle = shade(0.68 + r() * 0.62);
      g.beginPath(); g.moveTo(...t[0]); g.lineTo(...t[1]); g.lineTo(...t[2]); g.fill();
    }
  }
  for (const side of [0, 1]) {
    g.save(); g.translate(side * W, 0);
    const k = W / 1024;
    for (const [x, y, s, a] of chips ? [[150, 260, 105, -0.4], [880, 250, 95, 0.5], [170, 850, 115, 0.5], [860, 845, 120, -0.5]] : []) {
      g.save(); g.translate(x * k, y * k); g.rotate(a); g.scale(s * k, s * k * 0.85);
      g.beginPath();
      for (let i = 0; i <= 40; i++) { const t = (i / 40) * 6.2832, c = Math.cos(t), q = Math.sin(t); g.lineTo(Math.sign(c) * Math.abs(c) ** 0.7, Math.sign(q) * Math.abs(q) ** 0.7); }
      g.fillStyle = '#f7ab1d'; g.fill(); g.save(); g.clip();
      for (let i = -5; i < 6; i++) { g.fillStyle = i % 2 ? '#ffc94a' : '#dd800f'; g.fillRect(i * 0.2, -1.1, 0.1, 2.2); }
      for (let i = 0; i < 34; i++) { g.fillStyle = '#7d2c08'; g.beginPath(); g.arc(r() * 2 - 1, r() * 2 - 1, 0.02 + r() * 0.025, 0, 7); g.fill(); }
      g.restore(); g.lineWidth = 0.07; g.strokeStyle = '#000'; g.stroke(); g.restore();
    }
    if (logo) {
      const lw = 800 * k * logoScale, lh = lw * (logo.height / logo.width) * (2.0 / BAG_H);
      g.drawImage(logo, (W - lw) / 2, H * logoY - lh / 2, lw, lh);
    }
    g.restore();
  }
  // crimped foil at the bottom
  for (let x = 0; x < W * 2; x += 12) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, H * 0.955, 5, H); }
}

export class Bag {
  constructor(logo, texSize = 1024) {
    this.logo = logo;
    this.canvas = document.createElement('canvas');
    this.canvas.width = texSize * 2; this.canvas.height = texSize;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.group = new THREE.Group();
    const verts = 2 * (COLS + 1) * (ROWS + 1);
    const geo = this.geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    const uv = new Float32Array(verts * 2), idx = [];
    for (let s = 0; s < 2; s++) for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const q = this.vi(s, i, j), a = (i / COLS) * Math.PI;
      const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85;
      uv[q * 2] = s ? 0.75 + x / 4 : 0.25 - -x / 4;
      uv[q * 2 + 1] = j / ROWS;
      if (i < COLS && j < ROWS) {
        const A = q, B = this.vi(s, i + 1, j), C = this.vi(s, i, j + 1), D = this.vi(s, i + 1, j + 1);
        idx.push(A, C, B, B, C, D);
      }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, metalness: 0.25, roughness: 0.34 });
    this.outer = new THREE.Mesh(geo, this.mat);
    this.inner = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b9b4c4', metalness: 0.7, roughness: 0.4, side: THREE.BackSide }));
    this.outer.castShadow = this.outer.receiveShadow = this.inner.receiveShadow = true;
    this.group.add(this.outer, this.inner);

    // the strip you tear off
    const sg = new THREE.PlaneGeometry(2.26, 0.2, 120, 2);
    const p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const col = i % 121;
      p.setZ(i, (col % 2 ? 0.012 : -0.012));
      if (Math.abs(p.getY(i)) > 0.05) p.setY(i, p.getY(i) + (col % 4 < 2 ? 0.014 : -0.014));
    }
    sg.computeVertexNormals();
    this.strip = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.35, side: THREE.DoubleSide }));
    this.strip.castShadow = true;
    this.group.add(this.strip);
    this.setOpen(0);
  }
  vi(s, i, j) { return s * (COLS + 1) * (ROWS + 1) + j * (COLS + 1) + i; }
  setColor(color, label) {
    drawLabel(this.canvas, color, this.logo, label);
    this.tex.needsUpdate = true;
    this.strip.material.color.set(color);
  }
  setOpen(o) {
    this.open = o;
    const p = this.geo.attributes.position;
    for (let s = 0; s < 2; s++) for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      // front panel (s = 0) faces +z; both panels wind the same way seen from outside
      const v = j / ROWS, a = (i / COLS) * Math.PI, c = Math.cos(a), q = Math.sin(a) ** 0.8;
      const nx = Math.sign(c) * Math.abs(c) ** 0.85, dir = s ? -1 : 1;
      const w = halfWidth(v, o), d = halfDepth(v, o);
      const fold = 0.02 * Math.sin(nx * 13 + s * 2 + v * 3) * (1 - smooth(0, 0.35, v))
        + 0.022 * Math.sin(nx * 10 - v * 4 + s) * smooth(0.62, 1, v)
        + 0.012 * Math.sin(nx * 5 + v * 11 + s * 4);
      const jag = j === ROWS ? (i % 2 ? 0.028 : -0.012) + 0.03 * o * Math.sin(nx * 7 + s * 3) : 0;
      p.setXYZ(this.vi(s, i, j), nx * w * dir, v * BAG_H + jag, dir * (q * d + fold * q));
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
    if (o === 0) { this.strip.visible = true; this.strip.position.set(0, BAG_H + 0.07, 0); this.strip.rotation.set(0, 0, 0); }
  }
}
