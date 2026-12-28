// "You Got Bagged": the bag builder's packet, with customers' faces on giant chips inside it.
import * as THREE from 'three';
import { BagScene } from './scene.js';
import { food, rng } from './food.js';
import { drawLabel } from './bag.js';

const HALF = 0.32;                             // half the width of a chip before scaling
const CARD_W = 720, CARD_H = 1280;
const PARTS = 90;
// where the faces sit in the mouth of the bag: [x, y, z, size]
const SEATS = {
  1: [[0, 2.78, 0.05, 1.95]],
  2: [[-0.5, 2.72, 0.05, 1.5], [0.5, 2.82, 0, 1.5]],
  3: [[-0.58, 2.9, -0.12, 1.35], [0.58, 2.9, -0.12, 1.35], [0, 2.62, 0.26, 1.35]],
  4: [[-0.44, 3.15, -0.2, 1.2], [0.44, 3.15, -0.2, 1.2], [-0.5, 2.55, 0.22, 1.2], [0.5, 2.55, 0.22, 1.2]],
};
const ease = (t) => 1 - (1 - t) ** 3;

// A chip whose picture is not warped by the chip's rounded outline.
let faceGeo;
function faceGeometry() {
  if (faceGeo) return faceGeo;
  faceGeo = food('chip').geo.clone();
  const p = faceGeo.attributes.position, uv = faceGeo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (HALF * 2), 0.5 + p.getY(i) / (HALF * 2));
  return faceGeo;
}

// Melted cheese hugging the top edge of the chip, with drips of different lengths.
function cheeseGeometry(seed) {
  const r = rng(seed), s = new THREE.Shape(), n = 6, w = (HALF * 1.86) / n, L = -HALF * 0.93;
  s.moveTo(L, HALF * 0.55);
  s.quadraticCurveTo(L, HALF * 0.98, L * 0.55, HALF * 1.0);
  s.lineTo(-L * 0.55, HALF * 1.0);
  s.quadraticCurveTo(-L, HALF * 0.98, -L, HALF * 0.55);
  const long = (r() * n) | 0;
  for (let i = 0; i < n; i++) {
    const x0 = -L - i * w, x1 = x0 - w, edge = i === 0 || i === n - 1;
    const d = HALF * (i === long ? 0.95 : (edge ? 0.75 : 0.2) + r() * 0.4), k = w * 0.36, m = (x0 + x1) / 2, y = HALF * 0.62;
    s.lineTo(m + k, y - d + k);
    s.absarc(m, y - d + k, k, 0, Math.PI, true);
    s.lineTo(m - k, y - 0.03);
    if (i < n - 1) s.quadraticCurveTo(x1, y + 0.03, x1 - w / 2 + k, y - 0.03);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.012, bevelSegments: 5, curveSegments: 10 });
  g.translate(0, -HALF, 0);                    // hang from the top edge so it can grow downwards
  return g;
}

export class BaggedScene extends BagScene {
  constructor(canvas, logo, opts) {
    super(canvas, logo, opts);
    this.logo = logo;
    this.faces = []; this.bits = []; this.zoom = 0; this.stamp = 0;
    this.bitMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.022, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), PARTS);
    this.bitMesh.count = 0; this.bitMesh.frustumCulled = false;
    this.scene.add(this.bitMesh);
    this.cheeseMat = new THREE.MeshStandardMaterial({ color: '#e0a400', roughness: 0.4, envMapIntensity: 0.4 });
  }

  // ---------- framing ----------
  setCard(on) { this.card = on; this.zoom = 0; this.renderer.setPixelRatio(on ? 1 : Math.min(devicePixelRatio || 1, 2)); this.resize(); }
  resize() {
    const t = Math.tan((15 * Math.PI) / 180), cam = this.camera;
    if (this.card) {
      this.renderer.setSize(CARD_W, CARD_H, false);
      cam.aspect = CARD_W / CARD_H;
      const z = this.zoom, ppu = 200 + 54 * z, y = (330 - 20 * z) / ppu, dist = CARD_H / ppu / 2 / t, a = 0.3 - 0.17 * z;
      cam.position.set(0, y + dist * Math.sin(a), dist * Math.cos(a)); cam.lookAt(0, y, 0);
    } else {
      const c = this.renderer.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
      this.renderer.setSize(w, h, false);
      cam.aspect = w / h;
      const dist = Math.max(4.5 / 2 / t, 2.95 / 2 / t / cam.aspect);
      cam.position.set(0, 1.8 + dist * 0.3, dist * 0.95); cam.lookAt(0, 1.8, 0);
    }
    cam.updateProjectionMatrix();
  }

  // ---------- faces ----------
  // pictures: 512px canvases of a face baked onto a chip
  load(pictures, color) {
    this.clear();
    for (const f of this.faces) { this.root.remove(f.g); f.tex.dispose(); }
    for (const m of Object.values(this.meshes)) { m.visible = true; m.position.y = 0; }
    this.bits = []; this.stamp = 0;
    this.setPack(color, false); this.gloss(false);
    this.bag.setOpen(1); this.bag.strip.visible = false;
    for (let i = 0; i < 34; i++) this.spawn('chip', { x: (this.rand() - 0.5) * 1.2, y: 1.5 + this.rand() * 1.2, z: (this.rand() - 0.5) * 0.5 });
    for (let i = 0; i < 200; i++) this.physics(1 / 120);

    const back = food('chip').mat.clone(); back.side = THREE.BackSide;
    this.faces = pictures.map((pic, i) => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
      canvas.getContext('2d').drawImage(pic, 0, 0);
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const [x, y, z, size] = SEATS[pictures.length][i], g = new THREE.Group();
      for (const mat of [new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), back]) {
        const m = new THREE.Mesh(faceGeometry(), mat); m.castShadow = m.receiveShadow = true; g.add(m);
      }
      this.root.add(g);
      const lean = (i % 2 ? -1 : 1) * 0.13;
      return { g, canvas, tex, size, rest: new THREE.Vector3(x, y, z), lean, pos: new THREE.Vector3(x, 7, z), vel: new THREE.Vector3(), rot: new THREE.Vector3(), spin: new THREE.Vector3(), grow: 1, wait: 0.15 + i * 0.28, jal: 0, dust: 0, cheese: null };
    });
    if (this.calm) for (const f of this.faces) { f.wait = 0; f.pos.copy(f.rest); f.landed = true; }
    this.posFaces(0);
  }

  hit(f, x, y, z, tumble = 0) {
    f.vel.x += x; f.vel.y += y; f.vel.z += z;
    f.spin.x += -y * 1.2 + (this.rand() - 0.5) * 3; f.spin.y += x * 2.4; f.spin.z += -x * 1.6 + tumble;
  }
  shake(dx, dy) {
    super.shake(dx, dy);
    const hard = Math.abs(dx) > 0.45;
    for (const f of this.faces) if (f.landed) this.hit(f, dx * (2 + this.rand() * 2), Math.abs(dx) * (1 + this.rand() * 2), 0, hard && Math.abs(f.spin.z) < 6 ? -Math.sign(dx) * (6 + this.rand() * 7) : 0);
  }

  posFaces(dt) {
    for (const f of this.faces) {
      if (f.wait > 0) { f.wait -= dt; f.g.visible = false; continue; }
      f.g.visible = true;
      if (!f.landed) {
        f.vel.y -= 16 * dt; f.pos.addScaledVector(f.vel, dt); f.rot.z += 5 * dt;
        f.grow = 1 + 1.1 * Math.min(1, Math.max(0, (f.pos.y - f.rest.y) / 4));      // starts life-size, shrinks on the way in
        if (f.pos.y <= f.rest.y) {
          f.landed = true; f.vel.y = -3.5; f.grow = 1;
          super.shake(0.2, 0.5); this.burst(f.pos, ['#f0a008', '#ffc94a'], 14); this.onLand?.();
        }
      } else if (dt) {
        f.vel.addScaledVector(V.copy(f.rest).sub(f.pos), 110 * dt).multiplyScalar(Math.exp(-6 * dt));
        f.vel.clampLength(0, 7);
        f.pos.addScaledVector(f.vel, dt);
        // springs back upright, by the nearest way round after a tumble
        for (const a of ['x', 'y', 'z']) {
          const home = a === 'x' ? -0.2 : a === 'z' ? f.lean : 0, turn = Math.round((f.rot[a] - home) / 6.2832) * 6.2832 + home;
          f.spin[a] = Math.max(-16, Math.min(16, f.spin[a] + (turn - f.rot[a]) * 60 * dt)) * Math.exp(-4.5 * dt);
          f.rot[a] += f.spin[a] * dt;
        }
      }
      f.g.position.copy(f.pos); f.g.rotation.set(f.rot.x, f.rot.y, f.rot.z); f.g.scale.setScalar(f.size * f.grow);
    }
  }

  faceAt(nx, ny) {
    RAY.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const h = RAY.intersectObjects(this.faces.map((f) => f.g), true)[0];
    return h ? this.faces.findIndex((f) => { let o = h.object; while (o && o !== f.g) o = o.parent; return !!o; }) : -1;
  }

  // ---------- attacks ----------
  burst(p, colors, n) {
    for (let i = 0; i < n; i++) this.bits.push({ x: p.x, y: p.y, z: p.z + 0.15, vx: (this.rand() - 0.5) * 4, vy: this.rand() * 3.4, vz: this.rand() * 2, s: 0.7 + this.rand() * 1.5, life: 1.1, c: colors[(this.rand() * colors.length) | 0] });
    this.bits.splice(0, Math.max(0, this.bits.length - PARTS));
  }

  jalapeno(i, done) {
    const f = this.faces[i], j = food('jalapeno'), m = new THREE.Mesh(j.geo, j.mat);
    m.castShadow = true; m.scale.setScalar(1.3); this.root.add(m);
    const side = this.rand() < 0.5 ? -1 : 1, from = new THREE.Vector3(side * 2, 0.6, 4);
    this.tween(330, (k) => {
      m.position.lerpVectors(from, f.pos, k); m.position.y += Math.sin(k * Math.PI) * 0.7; m.rotation.set(k * 12, k * 7, 0);
    }, () => {
      this.root.remove(m); this.hit(f, -side * 2.6, 0.8, -2); this.burst(f.pos, ['#a9c25a', '#2f5d12', '#efe3a2'], 12);
      if (f.jal < 6) {                        // sticks to the forehead, cheeks and chin
        const a = [2.3, 0.35, 3.7, 0.95, 5.3, 1.6][f.jal++] + (this.rand() - 0.5) * 0.35, d = HALF * 0.74;
        m.scale.setScalar(0.5); m.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.05); m.rotation.set(Math.PI / 2 + (this.rand() - 0.5) * 0.4, this.rand() * 6, (this.rand() - 0.5) * 0.4, 'XZY');
        f.g.add(m);
      }
      done?.();
    });
  }

  masala(i) {
    const f = this.faces[i], g = f.canvas.getContext('2d');
    this.hit(f, (this.rand() - 0.5) * 3, 0.6, -1); this.burst(f.pos, ['#d9480f', '#b32d06', '#f08c1a'], 40);
    if (f.dust > 3) return;
    f.dust++;
    const cx = 120 + this.rand() * 270, cy = 120 + this.rand() * 270, glow = g.createRadialGradient(cx, cy, 0, cx, cy, 210);
    glow.addColorStop(0, 'rgba(206,58,4,.62)'); glow.addColorStop(1, 'rgba(214,72,8,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 512, 512);
    for (let n = 0; n < 260; n++) {
      const a = this.rand() * 6.28, d = 230 * this.rand() ** 0.7;
      g.fillStyle = ['#8a2f08', '#b9320c', '#d9540f', '#5a2608', '#3f5a14'][(this.rand() * 5) | 0];
      g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + this.rand() * 5, 1.5 + this.rand() * 4, a, 0, 7); g.fill();
    }
    f.tex.needsUpdate = true;
  }

  cheese(i) {
    const f = this.faces[i], first = !f.cheese;
    if (!this.sauces.length) this.addSauce('cheese', '#e8ac00');
    if (first) {
      const m = new THREE.Mesh(cheeseGeometry(11 + i * 7), this.cheeseMat);
      m.position.set(0, HALF, 0.05); m.scale.y = 0.01; m.castShadow = m.receiveShadow = true;
      f.g.add(m); f.cheese = { m, len: 0 };
    }
    const c = f.cheese, from = c.len, to = Math.min(0.95, from ? from + 0.14 : 0.52); c.len = to;
    const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1, 12), this.cheeseMat); this.root.add(pour);
    this.hit(f, 0, -1.4, 0);
    this.tween(850, (k) => {
      const top = f.pos.y + HALF * f.size * 0.95, end = k < 0.7 ? 6 : 6 - (6 - top) * ((k - 0.7) / 0.3);
      pour.scale.y = Math.max(0.01, end - top); pour.position.set(f.pos.x + Math.sin(k * 9) * 0.16 * f.size, top + pour.scale.y / 2, f.pos.z + 0.03);
      c.m.scale.y = from + (to - from) * ease(Math.min(1, k * 1.15));
    }, () => { this.root.remove(pour); pour.geometry.dispose(); });
  }

  // ---------- sealing ----------
  portraits() {
    const R = this.renderer, px = 512, cam = new THREE.OrthographicCamera(-0.36, 0.36, 0.36, -0.36, 0.1, 10), sc = new THREE.Scene();
    cam.position.z = 4;
    sc.environment = this.scene.environment; sc.environmentIntensity = 0.45;
    const l = new THREE.DirectionalLight('#fff', 1.5); l.position.set(-1.5, 2.5, 4); sc.add(l);
    R.setPixelRatio(1); R.setSize(px, px, false);
    const out = this.faces.map((f) => {
      f.g.position.set(0, 0, 0); f.g.rotation.set(0, 0, 0); f.g.scale.setScalar(1); f.g.visible = true; sc.add(f.g);
      R.render(sc, cam);
      const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(R.domElement, 0, 0);
      this.root.add(f.g); return c;
    });
    R.setPixelRatio(this.card ? 1 : Math.min(devicePixelRatio || 1, 2)); this.resize(); this.posFaces(0);
    return out;
  }

  // faces sink, the packet closes, then onSealed fires
  seal(onSealed) {
    const start = this.faces.map((f) => ({ y: f.rest.y, s: f.size }));
    this.tween(520, (k) => this.faces.forEach((f, i) => { f.rest.y = start[i].y - 1.7 * ease(k); f.size = start[i].s * (1 - 0.45 * k); }), () => {
      for (const f of this.faces) this.root.remove(f.g);
      this.faces = [];
    });
    this.tween(640, (k) => {
      for (const m of [...Object.values(this.meshes), ...this.sauces.map((s) => s.mesh)]) { m.position.y = -1.5 * k; m.visible = k < 0.75; }
      this.bag.setOpen(1 - ease(Math.max(0, (k - 0.35) / 0.65)));
      if (k === 1) this.bag.strip.scale.setScalar(1);
    }, onSealed);
    this.tween(900, (k) => { this.zoom = ease(k); this.resize(); });
  }

  gloss(matte) { this.bag.mat.roughness = matte ? 0.55 : 0.34; this.bag.mat.envMapIntensity = matte ? 0.6 : 1; }
  // print the faces and the funny label on the closed packet
  label(color, faces, name, lines) {
    const cv = this.bag.canvas, W = cv.width / 2, H = cv.height, g = cv.getContext('2d');
    this.gloss(true);              // less glare, so the label reads well in the video
    drawLabel(cv, color, this.logo, { logoY: 0.13, logoScale: 0.38, chips: false });
    const n = faces.length, size = [0, 450, 440, 370, 320][n];
    const at = { 1: [[0, 0]], 2: [[-205, 0], [205, 0]], 3: [[-270, -10], [270, -10], [0, 20]], 4: [[-330, -5], [-110, 15], [110, -5], [330, 15]] }[n];
    for (const side of [0, W]) {
      g.save(); g.translate(side + W / 2, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      faces.forEach((f, i) => { g.save(); g.translate(at[i][0], H * 0.445 + at[i][1]); g.rotate((i % 2 ? 1 : -1) * 0.07); g.drawImage(f, -size / 2, -size / 2, size, size); g.restore(); });
      let px = 150; do { g.font = `${px}px Lilita, sans-serif`; px -= 4; } while (px > 40 && g.measureText(name).width > 760);
      g.strokeStyle = '#000'; g.lineWidth = 34; g.strokeText(name, 0, H * 0.715); g.fillStyle = '#ffcc0a'; g.fillText(name, 0, H * 0.715);
      lines.forEach((t, i) => {
        const y = H * (0.812 + i * 0.075); let s = 56; do { g.font = `${s}px Lilita, sans-serif`; s -= 2; } while (s > 24 && g.measureText(t).width > 700);
        const w = g.measureText(t).width + 44;
        g.save(); g.translate(0, y); g.rotate(i ? 0.012 : -0.016); g.fillStyle = i ? '#fff' : '#000'; g.fillRect(-w / 2, -34, w, 68); g.fillStyle = i ? '#000' : '#ffcc0a'; g.fillText(t, 0, 3); g.restore();
      });
      g.restore();
    }
    this.bag.tex.needsUpdate = true;
    this.tween(520, (k) => { const q = Math.sin(k * Math.PI * 2.5) * (1 - k); this.bag.group.scale.set(1 + 0.13 * q, 1 - 0.13 * q, 1); });
    this.push.y += 0.5; this.burst(new THREE.Vector3(0, 2.4, 0.4), ['#f0a008', '#ffc94a', '#c5161d'], 50);
  }

  // ---------- loop ----------
  frame(ms) { super.frame(ms); this.onFrame?.(); }
  advance(dt) {
    super.advance(dt);
    if (!this.faces) return;                  // first frame of the parent constructor
    this.posFaces(dt);
    let n = 0;
    this.bits = this.bits.filter((b) => (b.life -= dt) > 0);
    for (const b of this.bits) {
      b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      M.makeScale(b.s, b.s, b.s).scale(V.setScalar(Math.min(1, b.life * 3))).setPosition(b.x, b.y, b.z);
      this.bitMesh.setMatrixAt(n, M); this.bitMesh.setColorAt(n++, C.set(b.c));
    }
    this.bitMesh.count = n; this.bitMesh.instanceMatrix.needsUpdate = true; if (this.bitMesh.instanceColor) this.bitMesh.instanceColor.needsUpdate = true;
  }
}
const RAY = new THREE.Raycaster(), V = new THREE.Vector3(), M = new THREE.Matrix4(), C = new THREE.Color();
