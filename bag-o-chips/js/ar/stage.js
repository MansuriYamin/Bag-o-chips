// The 3D layer drawn over the camera picture: packet, shadow, crumbs, landing spot.
import * as THREE from 'three';
import { RoomEnvironment } from '../../vendor/RoomEnvironment.js';
import { Packet } from './packet.js';
import { EYE } from './placement.js';
import { LAND } from './encounters.js';
import { food } from '../food.js';

const FALL = LAND, NEAR = 0.9, FAR = 2.4, SIZE = 0.36, SPAN = 3.5;   // SPAN: packet width with its arms out

function glow(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, inner); r.addColorStop(0.45, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

export class Stage {
  constructor(canvas, logo, color) {
    this.canvas = canvas; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, 60);
    this.gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.ratio = Math.min(devicePixelRatio, 2);
    const pm = new THREE.PMREMGenerator(this.gl); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.sun = new THREE.DirectionalLight('#ffffff', 1.6); this.sun.position.set(1.5, 4, 2.5); this.scene.add(this.sun);
    this.light = { level: 0.6, now: 0.6 };

    this.packet = new Packet(logo, color); this.packet.root.visible = false; this.scene.add(this.packet.root);
    const flat = (tex, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); return m; };
    this.shadow = flat(glow('rgba(0,0,0,.5)', 'rgba(0,0,0,0)'), 1);
    this.spot = new THREE.Group(); this.scene.add(this.spot);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 40), new THREE.MeshBasicMaterial({ color: '#ffcc0a', side: THREE.DoubleSide })), pad = flat(glow('rgba(0,0,0,.4)', 'rgba(0,0,0,0)'), 0.5);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; pad.visible = true; this.spot.add(pad, ring); this.spot.visible = false;

    this.crumbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: '#f7ab1d', roughness: 0.7 }), 26); this.crumbs.frustumCulled = false; this.crumbs.visible = false; this.scene.add(this.crumbs);
    this.disco();
    this.bits = []; this.size = SIZE; this.fall = 1; this.home = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.dummy = new THREE.Object3D(); this.eye = new THREE.Vector3(); this.resize(); this.warm();
  }
  // Draw everything once while nobody is looking, so the packet's first appearance does not stutter.
  warm() {
    const hidden = []; this.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } }); this.scene.traverse((o) => { if (o.isMesh) { o.userData.cull = o.frustumCulled; o.frustumCulled = false; } });
    this.gl.render(this.scene, this.camera);
    this.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = o.userData.cull; }); for (const o of hidden) o.visible = false; this.gl.clear();
  }
  // The dance floor: turning lights, a mirror ball and four chips as backup dancers.
  disco() {
    this.club = new THREE.Group(); this.club.visible = false; this.scene.add(this.club); this.clubSize = 0; this.songTime = null;
    this.lights = ['255,40,90', '30,200,255', '255,204,10', '150,70,255'].map((c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: glow(`rgba(${c},.75)`, `rgba(${c},0)`), transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; this.club.add(m); return m; });
    this.ball = new THREE.Group(); const mirror = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 3), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.12, flatShading: true })), string = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3), new THREE.MeshBasicMaterial({ color: '#111' }));
    string.position.y = 1.8; this.ball.add(mirror, string); this.club.add(this.ball);
    this.crew = [[-1.5, -0.55], [1.5, -0.55], [-1.2, 0.75], [1.2, 0.75]].map(([x, z]) => { const f = food('chip'), c = new THREE.Mesh(f.geo, f.mat); c.position.set(x, 0, z); c.userData.x = x; this.club.add(c); return c; });
  }
  // t: song time in seconds, or null when the music stops.
  party(t) { this.songTime = t; if (t !== null) this.club.visible = true; }
  dance(dt) {
    const on = this.songTime !== null, t = this.songTime ?? 0; this.clubSize += ((on ? 1 : 0) - this.clubSize) * (1 - Math.exp(-dt * 9)); if (!on && this.clubSize < 0.02) { this.club.visible = false; return; }
    const beat = Math.abs(Math.sin(t * Math.PI * 2)); this.club.position.copy(this.home); this.club.rotation.y = this.packet.root.rotation.y; this.club.scale.setScalar(this.size * this.clubSize);
    this.lights.forEach((l, i) => { const a = t * 1.6 + i * Math.PI / 2; l.position.set(Math.cos(a) * 0.95, 0.008 + i * 0.002, Math.sin(a) * 0.6); l.material.opacity = 0.45 + 0.55 * (Math.floor(t * 2 + i) % 2); });
    this.ball.position.y = 3.95 + (1 - this.clubSize) * 3; this.ball.rotation.y = t * 1.5;
    this.crew.forEach((c, i) => { const s = Math.sin(t * Math.PI * 2 + (i % 2) * Math.PI); c.position.y = 0.42 + Math.abs(s) * 0.45; c.rotation.set(Math.PI / 2 - 0.25, 0, s * 0.5); c.scale.setScalar(1.05 + beat * 0.12); });
  }
  resize() { this.gl.setPixelRatio(this.ratio); this.gl.setSize(innerWidth, innerHeight, false); }
  easeOff() { if (this.ratio <= 1) return false; this.ratio = Math.max(1, this.ratio * 0.72); this.resize(); return true; }

  // The place under a point on the screen. On the floor when it is close, otherwise at a comfortable distance in that direction.
  under(nx, ny, out = new THREE.Vector3()) {
    this.camera.updateMatrixWorld(); this.ray.setFromCamera({ x: nx, y: ny }, this.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction, run = Math.hypot(d.x, d.z);
    const floor = d.y < -0.01 ? (o.y / -d.y) * run : Infinity;
    if (run < 0.05) { const f = this.camera.getWorldDirection(out), l = Math.hypot(f.x, f.z) || 1; return out.set(o.x + (f.x / l) * NEAR, 0, o.z + (f.z / l) * NEAR); }
    const dist = Math.max(NEAR, Math.min(FAR, floor)), k = dist / run;
    return out.set(o.x + d.x * k, floor <= FAR ? 0 : o.y + d.y * k, o.z + d.z * k);
  }
  // Life size, unless that would not fit across the screen.
  fit() {
    const far = Math.hypot(this.home.x - this.camera.position.x, this.home.y + 0.5 - this.camera.position.y, this.home.z - this.camera.position.z);
    this.size = Math.min(SIZE, (2 * far / this.camera.projectionMatrix.elements[0]) / SPAN);
  }
  place(p) { this.home.copy(p); this.fit(); this.packet.root.position.copy(p); this.packet.root.rotation.y = this.facing(); }
  facing() { return Math.atan2(this.camera.position.x - this.home.x, this.camera.position.z - this.home.z); }
  drop(onLand) { this.fall = 0; this.onLand = onLand; this.packet.root.visible = this.shadow.visible = true; this.spot.visible = false; }
  hit(nx, ny) {
    if (!this.packet.root.visible) return false;
    this.camera.updateMatrixWorld(); this.ray.setFromCamera({ x: nx, y: ny }, this.camera);
    const mid = this.home.clone().add(new THREE.Vector3(0, 1.35 * this.size, 0)); return this.ray.ray.distanceToPoint(mid) < 1.3 * this.size;
  }
  // Where the packet is on screen: x, y from -1 to 1, or seen = false when it is out of view.
  look() { this.camera.updateMatrixWorld(); const v = this.home.clone(); v.y += 1.3 * this.size; const z = v.clone().applyMatrix4(this.camera.matrixWorldInverse); const p = v.project(this.camera), front = z.z < 0; return { x: front ? p.x : Math.sign(z.x || 1) * 2, y: p.y, seen: front && Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.4 }; }
  burst(n = 26) { this.bits = Array.from({ length: n }, () => { const a = Math.random() * 6.3, s = 0.5 + Math.random() * 1.2; return { p: this.home.clone().add(new THREE.Vector3(Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12)), v: new THREE.Vector3(Math.cos(a) * s, 1 + Math.random() * 1.6, Math.sin(a) * s), r: Math.random() * 6, s: 0.5 + Math.random() }; }); this.crumbs.visible = true; }

  update(dt) {
    const root = this.packet.root; this.eye.copy(this.camera.position);
    if (this.spot.visible) this.under(0, -0.4, this.spot.position);
    if (root.visible) {
      let up = 0;
      if (this.fall < 1) { this.fall = Math.min(1, this.fall + dt / FALL); up = 2.2 * (1 - this.fall ** 2); if (this.fall === 1) { this.packet.poke(5); this.burst(); this.onLand?.(); } }
      root.position.set(this.home.x, this.home.y + up, this.home.z); root.scale.setScalar(this.size);
      let turn = this.facing() - root.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); root.rotation.y += turn * (1 - Math.exp(-dt * 5));
      this.packet.update(dt, this.eye);
      const high = up + (this.packet.now.hop + this.packet.now.lift * 0.2) * this.size, k = 1 / (1 + high * 1.6);
      this.shadow.position.set(this.home.x, this.home.y + 0.003, this.home.z); this.shadow.scale.setScalar(this.size * (2.5 + 0.7 * Math.abs(this.packet.now.rz) + 0.5 * Math.abs(this.packet.now.rx)) * (0.55 + 0.45 * k)); this.shadow.material.opacity = k;
    }
    if (this.club.visible) this.dance(dt);
    if (this.bits.length) {
      let live = 0;
      this.bits.forEach((b, i) => { b.v.y -= 6 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < this.home.y + 0.02) { b.p.y = this.home.y + 0.02; b.v.multiplyScalar(0.4); b.v.y *= -0.5; b.s -= dt * 0.8; } if (b.s > 0) live++; this.dummy.position.copy(b.p); this.dummy.rotation.set(b.r, b.r, 0); this.dummy.scale.setScalar(Math.max(0, b.s) * this.size * 3); this.dummy.updateMatrix(); this.crumbs.setMatrixAt(i, this.dummy.matrix); });
      this.crumbs.count = this.bits.length; this.crumbs.instanceMatrix.needsUpdate = true; if (!live) { this.bits = []; this.crumbs.visible = false; }
    }
    // match the packet to how bright the surroundings are
    this.light.now += (this.light.level - this.light.now) * (1 - Math.exp(-dt * 2)); this.gl.toneMappingExposure = 0.55 + this.light.now * 0.75;
    this.gl.render(this.scene, this.camera);
  }
  matchLight(source) {
    if (!this.probe) { const c = document.createElement('canvas'); c.width = c.height = 8; this.probe = c.getContext('2d', { willReadFrequently: true }); }
    try { this.probe.drawImage(source, 0, 0, 8, 8); const d = this.probe.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const all = (r + g + b) / 3 || 1; this.light.level = Math.min(1, all / 64 / 190); this.sun.color.setRGB(0.6 + 0.4 * r / all, 0.6 + 0.4 * g / all, 0.6 + 0.4 * b / all); } catch { /* keep the last light */ }
  }
}
export { EYE };
