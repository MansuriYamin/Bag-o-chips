// Turns a selfie, a photo or a drawn face into a 512px picture baked onto a chip.
import { food, rng } from './food.js';

export const SIZE = 512;
const ink = '#160a02';

// Drawn faces for people who would rather not use a photo.
export const DOODLES = [
  (g) => { eyes(g, 24); arc(g, 256, 262, 105, 0.25, 2.89); line(g, 143, 278, 176, 300); line(g, 369, 278, 336, 300); },
  (g) => { eyes(g, 44, true); g.beginPath(); g.ellipse(256, 350, 58, 74, 0, 0, 7); g.fill(); g.fillStyle = '#e2485a'; g.beginPath(); g.ellipse(256, 394, 38, 26, 0, 0, 7); g.fill(); },
  (g) => { line(g, 130, 205, 226, 205); line(g, 286, 205, 382, 205); dot(g, 186, 224, 20); dot(g, 342, 224, 20); line(g, 190, 350, 318, 334); },
  (g) => { arc(g, 176, 232, 40, 3.4, 6.03); arc(g, 336, 232, 40, 3.4, 6.03); g.beginPath(); g.moveTo(150, 300); g.quadraticCurveTo(256, 322, 362, 300); g.quadraticCurveTo(340, 424, 256, 424); g.quadraticCurveTo(172, 424, 150, 300); g.fill(); g.fillStyle = '#fff'; g.fillRect(186, 312, 140, 24); },
  (g) => { g.fillRect(104, 172, 304, 20); for (const x of [110, 276]) { g.beginPath(); g.roundRect(x, 172, 126, 84, [8, 8, 42, 42]); g.fill(); } g.fillStyle = '#fff9'; g.fillRect(130, 190, 40, 12); g.fillRect(296, 190, 40, 12); g.fillStyle = ink; arc(g, 270, 290, 78, 0.3, 2.3); },
];
function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function line(g, ...p) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); }
function arc(g, x, y, r, a, b) { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }
function eyes(g, r, white) { for (const x of [180, 332]) { if (white) { g.fillStyle = '#fff'; dot(g, x, 210, r); g.stroke(); g.fillStyle = ink; dot(g, x + 6, 214, r * 0.42); } else dot(g, x, 210, r); } }

export function doodle(n) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = ink; g.lineWidth = 17; g.lineCap = g.lineJoin = 'round';
  DOODLES[n % DOODLES.length](g); return c;
}

// the outline of the 3D chip, seen from the front
function outline(g) {
  const k = 0.62, f = (a, b) => a * (1 - k + k * Math.sqrt(1 - (b * b) / 2)), h = SIZE / 2;
  g.beginPath();
  for (const [ax, ay, dx, dy] of [[-1, -1, 1, 0], [1, -1, 0, 1], [1, 1, -1, 0], [-1, 1, 0, -1]]) for (let i = 0; i < 24; i++) {
    const a = ax + (dx * i) / 12, b = ay + (dy * i) / 12; g.lineTo(h + f(a, b) * h, h + f(b, a) * h);
  }
  g.closePath();
}

const layer = document.createElement('canvas'); layer.width = layer.height = SIZE;
let base;
function chipBase() {
  if (base) return base;
  base = document.createElement('canvas'); base.width = base.height = SIZE;
  base.getContext('2d').drawImage(food('chip').mat.map.image, 0, 0, SIZE, SIZE); return base;
}

// src: canvas, image or video. view: { x, y, zoom } moves the photo under the cut-out. cut: trim to the chip outline (for previews)
export function bake(canvas, src, view, { drawn = false, mirror = false, cut = false } = {}) {
  const g = canvas.getContext('2d'); g.clearRect(0, 0, SIZE, SIZE); g.save();
  if (cut) { outline(g); g.clip(); }
  g.drawImage(chipBase(), 0, 0);
  if (drawn) g.drawImage(src, 0, 0);
  else {
    const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
    if (w) {
      const l = layer.getContext('2d'), s = (SIZE / Math.min(w, h)) * view.zoom;
      l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, SIZE, SIZE); l.save();
      l.translate(SIZE / 2 + view.x, SIZE / 2 + view.y); l.scale(mirror ? -s : s, s); l.drawImage(src, -w / 2, -h / 2); l.restore();
      // soft oval so hair and chin melt into the chip
      l.globalCompositeOperation = 'destination-in'; l.save(); l.translate(SIZE / 2, SIZE / 2); l.scale(0.84, 1);
      const m = l.createRadialGradient(0, 0, 0, 0, 0, 250); m.addColorStop(0, '#000'); m.addColorStop(0.86, '#000'); m.addColorStop(1, '#0000');
      l.fillStyle = m; l.fillRect(-400, -400, 800, 800); l.restore();
      g.drawImage(layer, 0, 0);
      // chip ridges and seasoning over the photo
      g.globalAlpha = 0.13; for (let i = 0; i < 11; i += 2) { g.fillStyle = '#a04a00'; g.fillRect((i * SIZE) / 11, 0, SIZE / 11, SIZE); }
      g.globalAlpha = 0.75; const r = rng(3); g.fillStyle = '#8a2f08';
      for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(r() * SIZE, r() * SIZE, 1 + r() * 2.4, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }
  }
  g.restore();
  if (cut) { outline(g); g.lineWidth = 6; g.strokeStyle = '#000'; g.stroke(); }
}
