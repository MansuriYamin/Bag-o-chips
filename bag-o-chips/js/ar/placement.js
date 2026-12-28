// Where the phone is looking. Two interchangeable ways, both drive the same 3D camera.
//   SensorPlacement: live camera + motion sensors. The packet stays put while the phone turns.
//   WorldPlacement:  8th Wall world tracking. The packet also stays put while the person walks.
import * as THREE from 'three';

export const EYE = 1.4;                          // assumed height of the phone above the floor, in metres
const LONG_SIDE = THREE.MathUtils.degToRad(65);  // typical view of a phone's main camera across the long side of the video

// The part of a w x h picture that shows when it fills a box of this shape.
export function cover(w, h, aspect) {
  const cw = Math.min(w, h * aspect), ch = Math.min(h, w / aspect); return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch };
}

// Must be called from a tap: iPhone only shows the motion question then.
export async function askMotion() {
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) return (await DeviceOrientationEvent.requestPermission()) === 'granted'; } catch { return false; }
  return typeof DeviceOrientationEvent !== 'undefined';
}

const ZEE = new THREE.Vector3(0, 0, 1), FLAT = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
export function orient(q, alpha, beta, gamma, screenAngle) {
  const r = THREE.MathUtils.degToRad;
  return q.setFromEuler(new THREE.Euler(r(beta), r(alpha), -r(gamma), 'YXZ')).multiply(FLAT).multiply(new THREE.Quaternion().setFromAxisAngle(ZEE, -r(screenAngle)));
}

export class SensorPlacement {
  constructor({ camera, video, useCamera, onFrame }) {
    Object.assign(this, { camera, video, useCamera, onFrame }); this.name = 'motion sensors'; this.events = 0; this.goal = null;
    camera.position.set(0, EYE, 0); camera.quaternion.setFromEuler(new THREE.Euler(-0.32, 0, 0));
    this.listen = (e) => {
      if (e.alpha === null || e.beta === null) return;
      this.events++; const first = !this.goal; this.goal = orient(this.goal || new THREE.Quaternion(), e.alpha, e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0);
      if (first) camera.quaternion.copy(this.goal);
    };
  }
  get tracking() { return !!this.goal; }
  get source() { return this.stream ? this.video : null; }
  get size() { return [this.video.videoWidth || 720, this.video.videoHeight || 1280]; }
  async start(motion) {
    if (this.useCamera) {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      this.video.srcObject = this.stream; await this.video.play();
    }
    if (motion) addEventListener('deviceorientation', this.listen);
    this.resize(); let last = performance.now(); this.running = true;
    const loop = (now) => {
      if (!this.running) return; requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (this.goal) this.camera.quaternion.slerp(this.goal, 1 - Math.exp(-dt * 28));   // hides hand shake without lagging
      this.onFrame(dt);
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const aspect = innerWidth / innerHeight, [w, h] = this.size, part = cover(w, h, aspect);
    const full = h >= w ? Math.tan(LONG_SIDE / 2) : Math.tan(LONG_SIDE / 2) * (h / w);
    this.camera.aspect = aspect; this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(full * (part.h / h))); this.camera.updateProjectionMatrix();
  }
  stop() { this.running = false; removeEventListener('deviceorientation', this.listen); this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; }
}

// Closed-source engine, used unmodified from the public CDN and only when a tester picks this mode.
// Licence: https://github.com/8thwall/engine/blob/main/LICENSE
const ENGINE = 'https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1.0.0/dist/xr.js';
function loadEngine() {
  if (window.XR8) return Promise.resolve(window.XR8);
  return new Promise((ok, fail) => {
    const s = document.createElement('script'), late = setTimeout(() => fail(new Error('World tracking took too long to load')), 45000);
    s.src = ENGINE; s.async = true; s.crossOrigin = 'anonymous'; s.dataset.preloadChunks = 'slam';
    s.onerror = () => { clearTimeout(late); fail(new Error('World tracking did not load')); };
    addEventListener('xrloaded', () => { clearTimeout(late); ok(window.XR8); }, { once: true }); document.head.append(s);
  });
}

export class WorldPlacement {
  constructor({ camera, canvas, onFrame }) { Object.assign(this, { camera, canvas, onFrame }); this.name = 'world tracking'; this.events = 0; this.status = ''; this.live = false; }
  get tracking() { return this.live; }
  get source() { return this.canvas; }
  get size() { return [this.canvas.width, this.canvas.height]; }
  async start() {
    const XR8 = this.XR8 = await loadEngine(); this.resize();
    this.camera.position.set(0, EYE, 0); this.camera.quaternion.identity(); let last = performance.now();
    await new Promise((ok, fail) => {
      const late = setTimeout(() => fail(new Error('World tracking did not start')), 20000), bad = (e) => { clearTimeout(late); fail(e instanceof Error ? e : new Error(String(e?.message || e))); };
      XR8.XrController.configure({ disableWorldTracking: false, scale: 'responsive' });
      XR8.addCameraPipelineModules([XR8.GlTextureRenderer.pipelineModule(), XR8.XrController.pipelineModule(), {
        name: 'bag-o-chips',
        onStart: () => XR8.XrController.updateCameraProjectionMatrix({ origin: { x: 0, y: EYE, z: 0 }, facing: { w: 1, x: 0, y: 0, z: 0 }, cam: { pixelRectWidth: this.canvas.width, pixelRectHeight: this.canvas.height, nearClipPlane: 0.05, farClipPlane: 60 } }),
        onCameraStatusChange: ({ status }) => { if (status === 'failed') bad(new Error('Camera did not open')); },
        onUpdate: ({ processCpuResult }) => {
          const r = processCpuResult?.reality; if (!r?.rotation) return; const c = this.camera;
          this.events++; this.status = r.trackingStatus || ''; c.quaternion.set(r.rotation.x, r.rotation.y, r.rotation.z, r.rotation.w); c.position.set(r.position.x, r.position.y, r.position.z);
          if (r.intrinsics) { c.projectionMatrix.fromArray(r.intrinsics); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
          if (!this.live) { this.live = true; clearTimeout(late); ok(); }
        },
        onRender: () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (this.live) this.onFrame(dt); },
        onException: bad,
      }]);
      XR8.run({ canvas: this.canvas, allowedDevices: XR8.XrConfig.device().MOBILE });
    }).catch((e) => { this.stop(); throw e; });
  }
  resize() { const k = Math.min(devicePixelRatio, 1.5); this.canvas.width = innerWidth * k; this.canvas.height = innerHeight * k; }
  stop() { this.live = false; try { this.XR8?.stop(); this.XR8?.clearCameraPipelineModules(); } catch { /* already stopped */ } }
}
