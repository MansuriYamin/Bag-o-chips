// Live 3D packet: chips and fillings are simulated as spheres that pile up in the bag.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { food, sauceSquiggle, rng } from './food.js';
import { Bag, BAG_H } from './bag.js';

const FLOOR = 1.3, RX = 0.93, RZ = 0.5;       // inside of the bag, in bag units
const TOP_LAYER = 2.05;                       // fillings rest above this height
const SUB = 2, GRAV = 13;
const N_SAUCE = 110, RING = 8;
const COUNTS = { chip: 34, jalapeno: 9, capsicum: 11, onion: 8, corn: 18, olive: 9, coriander: 9, chicken: 11, paneer: 10 };
// Hide any bit of food that would poke out through the packet wall below the rim.
function insideBag(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vBag;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvBag = (instanceMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vBag;
void main() {
  if (vBag.y < ${(BAG_H - 0.02).toFixed(3)} && pow(abs(vBag.x) / 0.93, 2.35) + pow(abs(vBag.z) / 0.52, 2.5) > 1.0) discard;`);
  };
  return mat;
}
const ease = (t) => 1 - (1 - t) ** 3;

export class BagScene {
  constructor(canvas, logo, { calm = false } = {}) {
    this.calm = calm;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    const sun = new THREE.DirectionalLight('#fff3dc', 2.1);
    sun.position.set(-2.6, 6.5, 4.5); sun.target.position.set(0, 1.4, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.6, bottom: -2.4, near: 1, far: 14 });
    this.scene.add(sun, sun.target);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.28 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    this.scene.add(ground);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.bag = new Bag(logo, 1024);
    this.root.add(this.bag.group);

    this.parts = [];
    this.meshes = {};
    for (const [kind, n] of Object.entries(COUNTS)) {
      const f = food(kind), m = new THREE.InstancedMesh(f.geo, Array.isArray(f.mat) ? f.mat.map((x) => insideBag(x.clone())) : insideBag(f.mat.clone()), n);
      m.customDepthMaterial = insideBag(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }));
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
      this.meshes[kind] = m; this.root.add(m);
    }
    this.sauces = [];
    this.rand = rng(77);
    this.tweens = [];
    this.yaw = 0; this.yawTarget = 0; this.off = new THREE.Vector2(); this.offV = new THREE.Vector2(); this.push = new THREE.Vector2();
    this.mixed = 0; this.quiet = 0; this.time = 0; this.last = 0;
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  resize() {
    const c = this.renderer.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const dist = Math.max(4.0 / 2 / Math.tan((15 * Math.PI) / 180), 2.95 / 2 / Math.tan((15 * Math.PI) / 180) / this.camera.aspect);
    this.camera.position.set(0, 1.55 + dist * 0.4, dist * 0.92);
    this.camera.lookAt(0, 1.5, 0);
    this.camera.updateProjectionMatrix();
  }

  tween(ms, fn, done) { this.tweens.push({ t: 0, ms: this.calm ? 1 : ms, fn, done }); }
  setPack(color, hop = true) {
    this.bag.setColor(color);
    if (hop && !this.calm) this.tween(420, (k) => { this.bag.group.scale.set(1 + 0.07 * Math.sin(k * Math.PI), 1 - 0.09 * Math.sin(k * Math.PI), 1); });
  }

  tear() {
    const s = this.bag.strip;
    this.tween(700, (k) => {
      const e = ease(k);
      s.position.set(1.9 * e, BAG_H + 0.07 + 1.4 * Math.sin(k * 2.2), 0.8 * e);
      s.rotation.set(k * 3, k * 2, -k * 2.4);
      s.scale.setScalar(1 - 0.5 * k);
    }, () => { s.visible = false; });
    this.tween(520, (k) => this.bag.setOpen(ease(k)));
    for (let i = 0; i < COUNTS.chip; i++) {
      this.spawn('chip', {
        x: (this.rand() - 0.5) * 1.2, y: FLOOR + 0.2 + this.rand() * 0.6, z: (this.rand() - 0.5) * 0.5,
        vy: 2.4 + this.rand() * 2.8, delay: 0.12 + this.rand() * 0.25,
      });
    }
  }

  spawn(kind, { x, y, z, vy = 0, delay = 0 }) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.rand() * 6, this.rand() * 6, this.rand() * 6));
    const v = 0.82 + this.rand() * 0.3;
    this.parts.push({
      kind, r: food(kind).r, x, y, z, px: x, py: y, pz: z, vx: (this.rand() - 0.5) * 0.6, vy, vz: (this.rand() - 0.5) * 0.4,
      q, ax: this.rand() - 0.5, ay: this.rand() - 0.5, az: this.rand() - 0.5, spin: 6, delay, scale: 1, tint: v, out: false,
    });
    this.quiet = 0;
  }
  add(kind) {
    for (let i = 0; i < COUNTS[kind]; i++) {
      const a = this.rand() * 6.28, d = Math.sqrt(this.rand());
      this.spawn(kind, { x: Math.cos(a) * d * 0.62, y: 4.1 + this.rand() * 0.5, z: Math.sin(a) * d * 0.3, vy: -1, delay: i * 0.035 });
    }
  }
  remove(kind) {
    for (const p of this.parts) if (p.kind === kind && !p.out) { p.out = true; p.vy = 5 + this.rand() * 2; p.vx = (p.x >= 0 ? 1 : -1) * (1.5 + this.rand() * 2); p.spin = 8; }
    this.quiet = 0;
  }

  addSauce(id, color) {
    const n = this.sauces.length, geo = new THREE.BufferGeometry(), idx = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_SAUCE * RING * 3), 3));
    for (let i = 0; i < N_SAUCE - 1; i++) for (let k = 0; k < RING; k++) {
      const a = i * RING + k, b = i * RING + ((k + 1) % RING);
      idx.push(a, a + RING, b, b, a + RING, b + RING);
    }
    geo.setIndex(idx);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.16, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 1, 10), mat);
    this.root.add(mesh, stream);
    const ang = [0.25, -0.5, 1.15, -1.2][n % 4], path = [];
    for (let i = 0; i < N_SAUCE; i++) {
      const t = i / (N_SAUCE - 1), u = (t - 0.5) * 1.75, w = Math.sin(t * Math.PI * 7 + n) * 0.8;
      const s = Math.min(1, 0.95 / Math.hypot(u, w));
      const X = u * s, Z = w * s;
      path.push([(X * Math.cos(ang) - Z * Math.sin(ang)) * 0.7, (X * Math.sin(ang) + Z * Math.cos(ang)) * 0.37]);
    }
    const s = { id, color: new THREE.Color(color), mesh, stream, path, p: 0, h: new Float32Array(N_SAUCE), phase: n * 1.7 };
    this.sauces.push(s);
    this.tween(1100, (k) => { s.p = k; this.quiet = 0; }, () => { s.p = 1; stream.visible = false; });
  }
  removeSauce(id) {
    const i = this.sauces.findIndex((s) => s.id === id);
    if (i < 0) return;
    const [s] = this.sauces.splice(i, 1);
    this.root.remove(s.mesh, s.stream);
    s.mesh.geometry.dispose(); s.mesh.material.dispose();
  }

  drawSauce(s) {
    const N = N_SAUCE, h = s.h;
    for (let i = 0; i < N; i++) {
      const [x, z] = s.path[i];
      let y = FLOOR;
      for (const p of this.parts) {
        if (p.out || p.delay > 0 || p.vy < -2.5 || p.y > 3.4) continue;
        const R = p.r * 1.25, d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < R * R) y = Math.max(y, p.y + Math.sqrt(R * R - d) * 0.92);
      }
      h[i] = y;
    }
    for (let k = 0; k < 9; k++) for (let i = 1; i < N - 1; i++) h[i] = Math.max((h[i - 1] + h[i] * 2 + h[i + 1]) / 4, h[i] - 0.012);
    const pos = s.mesh.geometry.attributes.position, end = s.p * (N - 1);
    for (let i = 0; i < N; i++) {
      const j = Math.min(i, Math.floor(end)), [x, z] = s.path[j], a = s.path[Math.max(0, j - 1)], b = s.path[Math.min(N - 1, j + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
      const blob = Math.max(0, Math.sin(i * 0.62 + s.phase)) * 1.25;
      let r = 0.05 * (1 + 0.18 * Math.sin(i * 0.9)) * (1 - this.mixed + this.mixed * blob);
      if (i >= end || i === 0 || i === N - 1) r = 0.0001;
      for (let k = 0; k < RING; k++) {
        const t = (k / RING) * 6.2832, c = Math.cos(t) * r, y = Math.sin(t) * r * 0.75;
        pos.setXYZ(i * RING + k, x - tz * c, h[j] + 0.02 + y, z + tx * c);
      }
    }
    pos.needsUpdate = true; s.mesh.geometry.computeVertexNormals();
    if (s.stream.visible) {
      const j = Math.floor(end), top = 5;
      s.stream.position.set(s.path[j][0], (top + h[j]) / 2, s.path[j][1]);
      s.stream.scale.y = Math.max(0.01, top - h[j]);
    }
  }

  // dx, dy: a shove in roughly -1..1
  shake(dx, dy) {
    this.push.x += dx; this.push.y += dy; this.quiet = 0;
    for (const p of this.parts) {
      if (p.out) continue;
      p.vx -= dx * (1.5 + this.rand() * 2.2); p.vy += Math.abs(dx) * this.rand() * 2.2 + Math.max(0, dy) * this.rand() * 2.5;
      p.vy = Math.min(p.vy, 2.2); p.vz += (this.rand() - 0.5) * 3 * (Math.abs(dx) + Math.abs(dy)); p.spin = Math.min(8, p.spin + 4 * Math.abs(dx));
    }
  }
  setMixed(k) { this.mixed = k; this.quiet = 0; }
  clear() {
    this.parts = []; [...this.sauces].forEach((s) => this.removeSauce(s.id));
    this.tweens = []; this.mixed = 0; this.quiet = 0;
    this.bag.group.scale.set(1, 1, 1); this.bag.strip.scale.setScalar(1); this.bag.setOpen(0);
  }

  physics(dt) {
    const P = this.parts, n = P.length, lift = 0.1 - 0.05 * this.mixed, filled = P.some((p) => p.kind !== 'chip' && !p.out);
    for (const p of P) {
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.vy -= GRAV * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < n; i++) {
        const a = P[i]; if (a.out || a.delay > 0) continue;
        for (let j = i + 1; j < n; j++) {
          const b = P[j]; if (b.out || b.delay > 0) continue;
          // keep fillings riding on top of the chips until the bag is shaken
          const R = (a.kind === 'chip') !== (b.kind === 'chip') ? a.r + b.r + lift : a.r + b.r, dy = b.y - a.y; if (dy > R || dy < -R) continue;
          const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= R * R || d2 < 1e-9) continue;
          const d = Math.sqrt(d2), k = ((R - d) / d) * 0.48;
          a.x -= dx * k; a.y -= dy * k; a.z -= dz * k; b.x += dx * k; b.y += dy * k; b.z += dz * k;
        }
      }
      for (const p of P) {
        if (p.out || p.delay > 0) continue;
        const chip = p.kind === 'chip', low = chip ? FLOOR : TOP_LAYER - 0.15 * this.mixed;
        if (p.y < low + p.r) p.y = low + p.r;
        const lim = 2.12 + 0.3 * this.mixed;       // chips sink back under the fillings
        if (chip && filled && p.y > lim) p.y -= Math.min(p.y - lim, 0.012);
        // the invisible wall leans in above the rim so food domes up instead of spilling
        const over = Math.max(0, p.y - BAG_H + 0.05), k = Math.max(0.3, 1 - over * 0.5);
        const ex = RX * k - p.r * 0.8, ez = RZ * k - p.r * 0.55, m = Math.hypot(p.x / ex, p.z / ez);
        if (m > 1) { p.x /= m; p.z /= m; }
      }
    }
    let fast = 0;
    for (const p of P) {
      if (p.delay > 0) { fast = 1; continue; }
      p.vx = ((p.x - p.px) / dt) * 0.985; p.vy = ((p.y - p.py) / dt) * 0.99; p.vz = ((p.z - p.pz) / dt) * 0.985;
      const s = Math.hypot(p.vx, p.vy, p.vz);
      if (!p.out && s < 0.12) { p.x = p.px; p.y = p.py; p.z = p.pz; p.vx = p.vy = p.vz = 0; }
      fast = Math.max(fast, s);
      p.spin = Math.min(p.spin * 0.985, 2 + s * 3); if (s < 0.25) p.spin *= 0.8;
      if (p.spin > 0.02) { Q.set(p.ax * p.spin * dt, p.ay * p.spin * dt, p.az * p.spin * dt, 1).normalize(); p.q.premultiply(Q); }
    }
    this.parts = P.filter((p) => !(p.out && p.y < -1));
    this.quiet = fast < 0.2 ? this.quiet + dt : 0;
  }

  frame(ms) {
    const dt = Math.min(0.033, (ms - this.last) / 1000 || 0.016); this.last = ms; this.time += dt;
    this.advance(dt);
    this.renderer.render(this.scene, this.camera);
  }
  advance(dt) {
    const live = this.tweens; this.tweens = [];
    for (const t of live) {
      t.t += dt * 1000; const k = Math.min(1, t.t / t.ms); t.fn(k);
      if (k < 1) this.tweens.push(t); else t.done?.();
    }
    // the bag springs back after every shove
    this.offV.x += (this.push.x * 9 - this.off.x * 160 * dt - this.offV.x * 9 * dt); this.offV.y += (this.push.y * 6 - this.off.y * 160 * dt - this.offV.y * 9 * dt);
    this.push.set(0, 0);
    this.off.x = THREE.MathUtils.clamp(this.off.x + this.offV.x * dt, -0.45, 0.45);
    this.off.y = THREE.MathUtils.clamp(this.off.y + this.offV.y * dt, 0, 0.4);
    this.yaw += (this.yawTarget - this.yaw) * Math.min(1, dt * 7);
    this.root.position.set(this.off.x, this.off.y, 0);
    this.root.rotation.set(0, this.yaw, -this.off.x * 0.45);

    if (this.quiet < 0.5) {
      for (let i = 0; i < SUB; i++) this.physics(dt / SUB);
      this.sync();
      for (const s of this.sauces) this.drawSauce(s);
    }
  }
  sync() {
    const n = {}; for (const k in this.meshes) n[k] = 0;
    const coat = this.sauces.length ? this.mixed * 0.42 : 0;
    for (const p of this.parts) {
      const m = this.meshes[p.kind], i = n[p.kind];
      if (p.delay > 0 || i >= COUNTS[p.kind]) continue;
      n[p.kind]++;
      M.compose(V.set(p.x, p.y, p.z), p.q, S.setScalar(p.kind === 'chip' ? 1 : 1.3)); m.setMatrixAt(i, M);
      C.setScalar(p.tint);
      if (coat) C.lerp(this.sauces[i % this.sauces.length].color, coat);
      m.setColorAt(i, C);
    }
    for (const k in this.meshes) {
      const m = this.meshes[k]; m.count = n[k]; m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  // Render small pictures of packs and fillings for the buttons.
  thumbnails(packs, fillings) {
    const out = {}, px = 168, R = this.renderer, old = R.getPixelRatio();
    const sc = new THREE.Scene(); sc.environment = this.scene.environment; sc.environmentIntensity = 0.7;
    const l = new THREE.DirectionalLight('#fff', 2.4); l.position.set(-2, 4, 3); sc.add(l);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
    R.setPixelRatio(1); R.setSize(px, px, false);
    const c2 = document.createElement('canvas'); c2.width = c2.height = px; const g = c2.getContext('2d');
    const snap = (id) => { R.render(sc, cam); g.clearRect(0, 0, px, px); g.drawImage(R.domElement, 0, 0); out[id] = c2.toDataURL(); };
    const parent = this.bag.group.parent; sc.add(this.bag.group);
    cam.position.set(0, 1.7, 6.6); cam.lookAt(0, 1.2, 0);
    for (const p of packs) { this.bag.setColor(p.color); snap(p.id); }
    parent.add(this.bag.group);
    cam.position.set(0, 1.5, 1.25); cam.lookAt(0, 0, 0);
    for (const f of fillings) {
      const grp = new THREE.Group();
      if (f.sauce) grp.add(sauceSquiggle(f.sauce));
      else {
        const F = food(f.look), r = rng(5), k = 0.125 / F.r;
        [[-0.17, 0, 0.09], [0.18, 0, 0.1], [0, 0.03, -0.17]].forEach(([x, y, z], i) => {
          const m = new THREE.Mesh(F.geo, F.mat); m.scale.setScalar(k * 1.15); m.position.set(x, y, z);
          const flat = ['onion', 'coriander'].includes(f.look) ? -1.2 : 0.25;
          m.rotation.set(flat + r() * 0.3, i * 1.3, (r() - 0.5) * 0.4); grp.add(m);
        });
      }
      sc.add(grp); snap(f.id); sc.remove(grp);
    }
    R.setPixelRatio(old); this.resize();
    return out;
  }
  photo() { this.renderer.render(this.scene, this.camera); return this.renderer.domElement; }
}
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
