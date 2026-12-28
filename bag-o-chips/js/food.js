// 3D food pieces, all generated in code. Shared by the bag builder and the QR poster.
import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function speckle(g, w, h, n, colors, r0, r1, rand) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rand() * colors.length) | 0];
    g.beginPath();
    g.ellipse(rand() * w, rand() * h, r0 + rand() * r1, r0 + rand() * r1 * 0.6, rand() * 3, 0, 7);
    g.fill();
  }
}

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });

function lumpyBox(sx, sy, sz, amp, seed) {
  const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const round = v.clone().normalize().multiplyScalar(0.62);
    v.lerp(round, 0.38);
    const n = Math.sin(v.x * 9 + seed) * Math.sin(v.y * 8 + seed * 2) * Math.sin(v.z * 10 + seed * 3);
    v.multiplyScalar(1 + n * amp);
    p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
  }
  g.computeVertexNormals();
  return g;
}

const BUILD = {
  chip() {
    const g = new THREE.PlaneGeometry(2, 2, 44, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), k = 0.62;
      const x = a * (1 - k + k * Math.sqrt(1 - (b * b) / 2));
      const y = b * (1 - k + k * Math.sqrt(1 - (a * a) / 2));
      p.setXYZ(i, x * 0.32, y * 0.32, Math.sin(a * Math.PI * 5.5) * 0.017 + 0.1 * x * x - 0.07 * y * y);
    }
    g.computeVertexNormals();
    const map = canvasTex(256, 256, (c, w, h) => {
      const r = rng(4);
      c.fillStyle = '#f0a008'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 11; i++) { c.fillStyle = i % 2 ? 'rgba(200,105,0,.55)' : 'rgba(255,190,20,.6)'; c.fillRect((i * w) / 11, 0, w / 11, h); }
      const e = c.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.72);
      e.addColorStop(0, 'rgba(190,90,0,0)'); e.addColorStop(1, 'rgba(170,75,0,.75)');
      c.fillStyle = e; c.fillRect(0, 0, w, h);
      speckle(c, w, h, 130, ['#8a2f08', '#5a2608', '#b9420c', '#3f5a14'], 0.8, 2.4, r);
    });
    return { geo: g, mat: std({ map, side: THREE.DoubleSide, roughness: 0.55 }), r: 0.165 };
  },
  jalapeno() {
    const g = new THREE.CylinderGeometry(0.17, 0.17, 0.055, 28, 1);
    const face = canvasTex(256, 256, (c, w) => {
      const m = w / 2;
      c.fillStyle = '#2f5d12'; c.fillRect(0, 0, w, w);
      const disc = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill(); };
      disc(112, '#6f9c2b'); disc(84, '#a9c25a');
      for (let i = 0; i < 4; i++) {
        c.save(); c.translate(m, m); c.rotate((i * Math.PI) / 2 + 0.3);
        c.fillStyle = '#4c6d1c'; c.beginPath(); c.ellipse(46, 0, 27, 24, 0, 0, 7); c.fill();
        c.fillStyle = '#efe3a2';
        for (const [x, y] of [[38, -9], [54, 3], [40, 11]]) { c.beginPath(); c.ellipse(x, y, 8, 6, 1, 0, 7); c.fill(); }
        c.restore();
      }
    });
    const f = std({ map: face, roughness: 0.35 });
    return { geo: g, mat: [std({ color: '#2f5d12', roughness: 0.3 }), f, f], r: 0.12 };
  },
  capsicum() { return { geo: lumpyBox(0.2, 0.13, 0.17, 0.35, 1), mat: std({ color: '#d2141b', roughness: 0.22 }), r: 0.1 }; },
  onion() {
    const g = new THREE.TorusGeometry(0.17, 0.034, 10, 26, Math.PI * 1.25);
    g.scale(1, 1, 1.5);
    return { geo: g, mat: std({ color: '#c06ab0', roughness: 0.3 }), r: 0.11 };
  },
  corn() {
    const g = new THREE.SphereGeometry(0.078, 12, 9);
    g.scale(1, 1.2, 0.8);
    return { geo: g, mat: std({ color: '#ffd21a', roughness: 0.3 }), r: 0.075 };
  },
  olive() {
    const g = new THREE.TorusGeometry(0.1, 0.05, 12, 24);
    g.rotateX(Math.PI / 2);
    return { geo: g, mat: std({ color: '#241a22', roughness: 0.22 }), r: 0.1 };
  },
  coriander() {
    const s = new THREE.Shape();
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = 0.2 * (0.42 + 0.5 * Math.abs(Math.cos(a * 1.5)) + 0.12 * Math.cos(a * 15));
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ShapeGeometry(s, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.9 * (p.getX(i) ** 2 + p.getY(i) ** 2));
    g.computeVertexNormals();
    return { geo: g, mat: std({ color: '#3c9426', side: THREE.DoubleSide }), r: 0.085 };
  },
  chicken() {
    const map = canvasTex(256, 256, (c, w, h) => {
      const r = rng(9);
      c.fillStyle = '#b8661f'; c.fillRect(0, 0, w, h);
      speckle(c, w, h, 60, ['#cf8232', '#9a4c14', '#d9954a'], 8, 20, r);
      c.fillStyle = 'rgba(60,22,6,.75)';
      for (let i = 0; i < 3; i++) c.fillRect(0, 34 + i * 82, w, 20);
      speckle(c, w, h, 120, ['#4a1a06', '#7c2f0a', '#35500f'], 1, 3, r);
    });
    return { geo: lumpyBox(0.25, 0.17, 0.2, 0.5, 5), mat: std({ map, roughness: 0.5 }), r: 0.12 };
  },
  paneer() {
    const map = canvasTex(256, 256, (c, w, h) => {
      const r = rng(12);
      c.fillStyle = '#fff3d4'; c.fillRect(0, 0, w, h);
      speckle(c, w, h, 16, ['rgba(206,130,40,.55)', 'rgba(170,90,20,.45)'], 12, 34, r);
      speckle(c, w, h, 50, ['#b9420c', '#4c6d1c'], 1, 3, r);
    });
    return { geo: lumpyBox(0.22, 0.18, 0.22, 0.14, 3), mat: std({ map }), r: 0.12 };
  },
};

const cache = {};
export function food(kind) { return (cache[kind] ||= BUILD[kind]()); }

// A squiggle of sauce, used for menu thumbnails.
export function sauceSquiggle(color) {
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pts.push(new THREE.Vector3((t - 0.5) * 0.62, 0, Math.sin(t * Math.PI * 5) * 0.2));
  }
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.05, 10),
    std({ color, roughness: 0.18 }));
}
