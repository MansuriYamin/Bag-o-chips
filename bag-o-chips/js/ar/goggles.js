// The packet's goggles, all made in code. It has no eyes: these are its whole look.
// Which act wears which pair is set in encounters.js.
import * as THREE from 'three';
import { food, rng } from '../food.js';

const N = 120, SIZE = 0.82;                      // points round an outline; size of a pair on the packet
const deep = (m) => { m.color.multiplyScalar(0.48); return m; };   // the packet is lit brightly, which washes out plain colours
const M = (o) => deep(new THREE.MeshStandardMaterial({ roughness: 0.35, side: THREE.DoubleSide, ...o }));
const V = (x, y) => new THREE.Vector2(x, y);

// ---------- outlines ----------
function poly(corners, r) {                      // polygon with rounded corners
  const s = new THREE.Shape(), n = corners.length;
  corners.forEach((q, i) => {
    const b = V(...q), u = V(...corners[(i + n - 1) % n]).sub(b), v = V(...corners[(i + 1) % n]).sub(b), k = Math.min(r, u.length() / 2, v.length() / 2);
    u.setLength(k).add(b); v.setLength(k).add(b); s[i ? 'lineTo' : 'moveTo'](u.x, u.y); s.quadraticCurveTo(b.x, b.y, v.x, v.y);
  });
  s.closePath(); return even(s);
}
function even(shape) { const p = shape.getSpacedPoints(N).slice(0, N); return THREE.ShapeUtils.area(p) < 0 ? p.reverse() : p; }
const circle = (r) => Array.from({ length: N }, (_, i) => V(Math.cos((i / N) * 2 * Math.PI) * r, Math.sin((i / N) * 2 * Math.PI) * r));
const mirror = (p) => p.map((v) => V(-v.x, v.y)).reverse();
const shrink = (p, k) => p.map((v) => V(v.x * k, v.y * k));

// ---------- parts ----------
function build(P, U, I) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
const none = () => 0;
function frame(o, w, d, mat, wave = none) {      // a rim: w wide, d deep, wave bends it like a chip
  const P = [], U = [], I = [], K = 14;
  for (let i = 0; i <= N; i++) {
    const b = o[i % N], t = o[(i + 1) % N].clone().sub(o[(i + N - 1) % N]).normalize();
    for (let j = 0; j <= K; j++) {
      const q = (j / K) * 2 * Math.PI, c = Math.cos(q), s = Math.sin(q), e = Math.sign(c) * Math.abs(c) ** 0.7 * w, x = b.x + t.y * e, y = b.y - t.x * e;
      P.push(x, y, Math.sign(s) * Math.abs(s) ** 0.7 * d + wave(x, y)); U.push(x * 0.75 + 0.5, y * 0.75 + 0.5);
      if (i < N && j < K) { const k = i * (K + 1) + j; I.push(k, k + K + 1, k + 1, k + 1, k + K + 1, k + K + 2); }
    }
  }
  return new THREE.Mesh(build(P, U, I), mat);
}
function lens(o, mat, dome = 0.05, wave = none) {
  const box = new THREE.Box2().setFromPoints(o), c = o.reduce((a, b) => a.add(b), V(0, 0)).divideScalar(N), size = box.getSize(V(0, 0)), P = [], U = [], I = [], R = 10;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) {
    const k = j / R, x = c.x + (o[i % N].x - c.x) * k, y = c.y + (o[i % N].y - c.y) * k;
    P.push(x, y, dome * (1 - k * k) + wave(x, y)); U.push((x - box.min.x) / size.x, (y - box.min.y) / size.y);
    if (i < N && j < R) { const q = i * (R + 1) + j; I.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1); }
  }
  const g = build(P, U, I), n = g.attributes.normal; for (let i = 0; i <= N; i++) n.setXYZ(i * (R + 1), 0, 0, 1);   // the middle points share one normal
  return new THREE.Mesh(g, mat);
}
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const grad = (...s) => tex(8, 128, (g) => { const f = g.createLinearGradient(0, 0, 0, 128); s.forEach((c, i) => f.addColorStop(i / (s.length - 1), c)); g.fillStyle = f; g.fillRect(0, 0, 8, 128); });
const crumbs = (base, cols, n) => tex(512, 512, (g) => { const r = rng(3); g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); g.fill(); } });
const rod = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 10), mat);
const dark = () => M({ color: '#17121d', roughness: 0.08, metalness: 0.35 });
function pair(o, x, make) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.x = s * x; make(h, s < 0 ? mirror(o) : o, s); g.add(h); }
  return g;
}

// ---------- the pairs ----------
// arm: where the side arms start (x, y), how thick, and what they are made of
const PAIRS = {
  nacho(shine) {
    const m = M({ map: crumbs('#f0ac2c', ['#c9761a', '#ffd061', '#a94e12', '#d8381c', '#3f6a1a'], 700), roughness: 0.75 }), wave = (x, y) => 0.05 * Math.sin(x * 3 + y * 2);
    const g = pair(poly([[-0.5, 0.36], [0.52, 0.4], [0.06, -0.5]], 0.2), 0.62, (h, o) => h.add(frame(o, 0.095, 0.055, m, wave), lens(o, dark(), 0.05, wave), shine(o, 0.05, wave)));
    g.add(rod([[-0.2, 0.27, 0.02], [0, 0.32, 0.06], [0.2, 0.27, 0.02]], 0.055, m)); return { g, arm: [1.12, 0.33, 0.045, m] };
  },
  chip(shine) {
    const m = deep(food('chip').mat.clone()), wave = (x) => 0.022 * Math.sin(x * 30); m.map = m.map.clone(); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.needsUpdate = true;
    const glass = M({ map: grad('#7a1d00', '#ff6a00', '#ffc21a'), roughness: 0.08, metalness: 0.4 });
    const g = pair(circle(0.4), 0.56, (h, o) => h.add(frame(o, 0.12, 0.06, m, wave), lens(shrink(o, 0.85), glass), shine(shrink(o, 0.85), 0.05)));
    g.add(rod([[-0.1, 0.08, 0], [0, 0.14, 0.05], [0.1, 0.08, 0]], 0.05, m)); return { g, arm: [1.03, 0.05, 0.045, m] };
  },
  onion() {
    const m = M({ map: crumbs('#d98a2b', ['#f3b04a', '#b5651a', '#ffd07a', '#8f4710'], 1300), roughness: 0.9 });
    const g = pair(circle(0.4), 0.55, (h, o, s) => {
      const f = frame(o, 0.13, 0.12, m), p = f.geometry.attributes.position; h.add(f);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.022 * Math.sin(x * 13 + s) * Math.sin(y * 11 + 1) + 0.01 * Math.sin(z * 40 + x * 37) * Math.sin(y * 41); p.setXYZ(i, x * k, y * k, z * k); }
      f.geometry.computeVertexNormals();
    });
    return { g, arm: [1.05, 0.05, 0.05, m] };
  },
  jalapeno() {
    const f = food('jalapeno'), slice = f.mat.map((x) => deep(x.clone())), m = M({ color: '#2f6b14', roughness: 0.2 });
    const g = pair(circle(0.42), 0.54, (h, o) => { const s = new THREE.Mesh(f.geo, slice); s.rotation.x = Math.PI / 2; s.scale.setScalar(2.45); h.add(s, frame(o, 0.06, 0.09, m)); });
    g.add(rod([[-0.1, 0.08, 0], [0, 0.15, 0.05], [0.1, 0.08, 0]], 0.045, m)); return { g, arm: [1, 0.05, 0.04, m] };
  },
  cheese(shine) {
    const c = M({ color: '#ffb000', roughness: 0.12 }), k = M({ color: '#17121d', roughness: 0.25 }), ball = new THREE.SphereGeometry(0.062, 16, 12);
    const g = pair(poly([[-0.46, 0.32], [0.52, 0.36], [0.44, -0.3], [-0.36, -0.32]], 0.16), 0.56, (h, o, s) => {
      h.add(frame(o, 0.075, 0.06, k), lens(o, dark()), shine(o, 0.05));
      h.add(rod(o.filter((v) => v.y > 0.2).sort((a, b) => a.x - b.x).filter((_, i) => i % 4 === 0).map((v) => [v.x, v.y + 0.03, 0.03]), 0.105, c));
      for (const [at, l] of [[-0.38, 0.3], [-0.2, 0.14], [-0.02, 0.38], [0.17, 0.2], [0.38, 0.46]]) { const x = at * s, b = new THREE.Mesh(ball, c); b.scale.y = 1.3; b.position.set(x, 0.33 - l, 0.11); h.add(b, rod([[x, 0.33, 0.08], [x, 0.33 - l * 0.5, 0.12], [x, 0.33 - l, 0.11]], 0.042, c)); }
    });
    g.add(rod([[-0.16, 0.33, 0.03], [0, 0.31, 0.05], [0.16, 0.33, 0.03]], 0.09, c)); return { g, arm: [1.08, 0.26, 0.045, k] };
  },
  boss() {
    const u = 0.105, box = new THREE.BoxGeometry(u, u, 0.12), at = new THREE.Matrix4(), g = new THREE.Group(), black = M({ color: '#0d0b10', roughness: 0.8 }), spots = { '#': [], o: [] };
    ['#####################', '.#########.#########.', '.#o#o#####.#o#o#####.', '..#o#o###...#o#o###..', '...#####.....#####...'].forEach((row, j) => [...row].forEach((c, i) => spots[c]?.push([(i - 10) * u, (2 - j) * u])));
    for (const [c, mat] of [['#', black], ['o', M({ color: '#ffffff', roughness: 0.4 })]]) { const m = new THREE.InstancedMesh(box, mat, spots[c].length); spots[c].forEach(([x, y], i) => m.setMatrixAt(i, at.makeTranslation(x, y, 0))); g.add(m); }
    return { g, arm: [10 * u, 2 * u, 0.05, black] };
  },
  aviator(shine) {
    const m = M({ color: '#ffc53a', metalness: 1, roughness: 0.18 }), glass = M({ map: grad('#35106e', '#a02bd6', '#ff7ab0'), roughness: 0.08, metalness: 0.5 });
    const g = pair(poly([[-0.36, 0.34], [0.5, 0.36], [0.5, -0.12], [0.16, -0.48], [-0.26, -0.34], [-0.44, 0.08]], 0.3), 0.56, (h, o) => h.add(frame(o, 0.028, 0.035, m), lens(o, glass, 0.1), shine(o, 0.1)));
    g.add(rod([[-0.2, 0.33, 0], [0, 0.35, 0.03], [0.2, 0.33, 0]], 0.026, m), rod([[-0.14, 0.12, 0], [0, 0.18, 0.05], [0.14, 0.12, 0]], 0.026, m)); return { g, arm: [1.05, 0.22, 0.026, m] };
  },
  shutter() {
    const m = M({ color: '#e00020', roughness: 0.2 });
    const g = pair(poly([[-0.46, 0.34], [0.5, 0.36], [0.42, -0.34], [-0.36, -0.36]], 0.24), 0.56, (h, o) => {
      h.add(frame(o, 0.06, 0.06, m));
      for (const y of [-0.2, -0.065, 0.07, 0.205]) { const x = o.filter((v) => Math.abs(v.y - y) < 0.03).map((v) => v.x), a = Math.min(...x), b = Math.max(...x), s = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.06, 0.07), m); s.position.set((a + b) / 2, y, 0); s.rotation.x = 0.35; h.add(s); }
    });
    g.add(rod([[-0.15, 0.16, 0], [0, 0.21, 0.04], [0.15, 0.16, 0]], 0.05, m)); return { g, arm: [1.05, 0.22, 0.045, m] };
  },
  mask() {                                       // for sleeping, held by a band instead of arms
    const s = new THREE.Shape(); s.moveTo(-1, 0.12); s.bezierCurveTo(-1, 0.55, -0.35, 0.46, 0, 0.42); s.bezierCurveTo(0.35, 0.46, 1, 0.55, 1, 0.12); s.bezierCurveTo(1, -0.5, 0.3, -0.55, 0.17, -0.24); s.quadraticCurveTo(0, -0.02, -0.17, -0.24); s.bezierCurveTo(-0.3, -0.55, -1, -0.5, -1, 0.12);
    const cloth = tex(1024, 512, (g) => {
      g.fillStyle = '#4a2bb0'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#ffd84a';
      for (const [x, y, r] of [[90, 190, 9], [180, 350, 7], [420, 110, 7], [610, 120, 9], [930, 180, 8], [840, 370, 7], [330, 390, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; for (const [x, y, z] of [[190, 300, 150], [290, 240, 105], [365, 185, 70], [660, 300, 150], [760, 240, 105], [835, 185, 70]]) { g.font = `${z}px Lilita`; g.fillText('Z', x, y); }
    });
    const o = even(s), g = new THREE.Group(); g.add(lens(o, M({ map: cloth, roughness: 0.45 }), 0.12), frame(o, 0.045, 0.06, M({ color: '#ffcc0a', roughness: 0.5 }))); return { g, band: '#2a1766' };
  },
};
export const GOGGLES = Object.keys(PAIRS);

// y: height on the bag. halfW(y), depth(x, y): the shape of the bag, so the pair sits on it.
export function makeGoggles(y, halfW, depth) {
  const group = new THREE.Group(), pairs = {}; group.position.y = y;
  const glint = tex(256, 256, (g) => { g.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, w] of [[95, 34], [145, 11]]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 60, 256); g.lineTo(x - 60, 256); g.fill(); } });
  const gloss = new THREE.MeshBasicMaterial({ map: glint, transparent: true, depthWrite: false });
  const shine = (o, dome, wave) => { const m = lens(o, gloss, dome, wave); m.position.z = 0.012; return m; };
  const lean = Math.atan((depth(0, y - 0.35) - depth(0, y + 0.2)) / 0.55), front = depth(0, y) + 0.13;   // the bag bulges below, so lean out over it

  for (const name of GOGGLES) {
    const { g, arm, band } = PAIRS[name](shine), all = new THREE.Group(); g.scale.setScalar(SIZE); g.rotation.x = -lean; g.position.z = front; all.add(g);
    if (arm) {
      const [ax, ay, r, mat] = arm, x = ax * SIZE, h = ay * SIZE, z = front + h * Math.sin(lean), out = halfW(y + h) + r * SIZE + 0.015;
      for (const s of [-1, 1]) all.add(rod([[s * x, h, z], [s * (out - 0.02), h, z - 0.08], [s * out, h, 0.02], [s * out, h - 0.02, -0.16], [s * out, h - 0.14, -0.26]], r * SIZE, mat));
    } else {
      const P = [], U = [], I = [];
      for (let i = 0; i <= N; i++) for (const j of [0, 1]) { const a = (i / N) * Math.PI * 2, c = Math.cos(a), v = j ? 0.09 : -0.09, x = Math.sign(c) * Math.abs(c) ** 0.85 * halfW(y + v); P.push(x + c * 0.03, v, Math.sign(Math.sin(a)) * depth(x, y + v) + Math.sin(a) * 0.03); U.push(0, 0); if (i < N && !j) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      all.add(new THREE.Mesh(build(P, U, I), M({ color: band, roughness: 0.7 })));
    }
    all.visible = false; group.add(all); pairs[name] = all;
  }
  return { group, glint, show(name) { for (const n of GOGGLES) pairs[n].visible = n === name; } };
}
