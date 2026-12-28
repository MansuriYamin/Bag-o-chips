// Records what the phone shows as a vertical MP4: camera picture, packet, words and shop name. Nothing is uploaded.
import { SHOP } from '../../menu.js';
import { tapeTrack } from '../sound.js';
import { cover } from './placement.js';

export const W = 720, H = 1280;
const TYPES = ['video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'];

export function wrap(g, text, width) {
  const lay = (width) => { const rows = ['']; for (const w of text.split(' ')) { const t = (rows.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > width && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = t; } return rows; };
  const n = lay(width).length; while (width > 200 && lay(width - 20).length === n) width -= 20;   // even lines, no lonely last word
  return lay(width);
}

export class Clip {
  constructor(logo) { this.logo = logo; this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H; this.g = this.canvas.getContext('2d', { alpha: false }); }
  get recording() { return this.rec?.state === 'recording'; }
  // source: camera video or canvas (null = plain background), three: the 3D canvas, end: 0 to 1 for the closing card
  paint(source, size, three, words, end, badge) {
    const g = this.g, view = innerWidth / innerHeight, part = cover(innerWidth, innerHeight, W / H), fx = part.x / innerWidth, fy = part.y / innerHeight, fw = part.w / innerWidth, fh = part.h / innerHeight;
    if (source) { const s = cover(size[0], size[1], view); g.drawImage(source, s.x + s.w * fx, s.y + s.h * fy, s.w * fw, s.h * fh, 0, 0, W, H); } else { g.fillStyle = '#ffcc0a'; g.fillRect(0, 0, W, H); }
    g.drawImage(three, three.width * fx, three.height * fy, three.width * fw, three.height * fh, 0, 0, W, H);
    g.drawImage(this.logo, 28, 150, 170, 170 * this.logo.naturalHeight / this.logo.naturalWidth);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (SHOP.instagram) { g.font = '34px Lilita, sans-serif'; g.textAlign = 'right'; g.lineWidth = 9; g.strokeStyle = '#000'; g.strokeText('@' + SHOP.instagram, W - 32, 190); g.fillStyle = '#fff'; g.fillText('@' + SHOP.instagram, W - 32, 190); g.textAlign = 'center'; }
    if (words) {
      g.font = '46px Lilita, sans-serif'; const rows = wrap(g, words, 600); let y = 1040 - (rows.length - 1) * 54;
      for (const r of rows) { g.lineWidth = 14; g.strokeStyle = '#000'; g.strokeText(r, W / 2, y); g.fillStyle = '#fff'; g.fillText(r, W / 2, y); y += 54; }
    }
    if (end > 0) {
      const y = H - 330 * (1 - (1 - Math.min(1, end)) ** 3); g.fillStyle = '#ffcc0a'; g.fillRect(0, y, W, 330); g.fillStyle = '#000'; g.font = '56px Lilita, sans-serif'; g.fillText('Tumhare liye kya karega?', W / 2, y + 74, 660);
      g.font = '700 34px Kalam, cursive'; g.fillText(`${SHOP.name}, Makarba, Ahmedabad`, W / 2, y + 140, 660);
      if (badge) { g.save(); g.translate(W / 2, y - 6); g.rotate(-0.04); g.font = '40px Lilita, sans-serif'; const w = g.measureText(badge).width + 64; g.fillStyle = '#c5161d'; g.beginPath(); g.roundRect(-w / 2, -36, w, 72, 20); g.fill(); g.fillStyle = '#fff'; g.fillText(badge, 0, 2); g.restore(); }
    }
  }
  start() {
    this.cancel(); const type = window.MediaRecorder && this.canvas.captureStream && TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return false;
    try {
      const st = this.canvas.captureStream(30), a = tapeTrack(); if (a) st.addTrack(a);
      const rec = this.rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 5e6 }), parts = []; this.type = type; this.t0 = performance.now();
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      this.file = new Promise((ok) => { rec.onstop = () => { this.ran = (performance.now() - this.t0) / 1000; st.getVideoTracks().forEach((t) => t.stop()); ok(new File(parts, 'bag-o-chips.mp4', { type: 'video/mp4' })); }; });
      rec.start(1000); return true;
    } catch { this.rec = null; return false; }
  }
  cancel() { if (this.recording) this.rec.stop(); this.rec = null; }
  async finish() { const rec = this.rec; if (rec) { if (rec.state !== 'inactive') rec.stop(); const f = await this.file; if (f.size) return f; } return this.photo(); }
  async photo() { return new File([await new Promise((r) => this.canvas.toBlob(r, 'image/png'))], 'bag-o-chips.png', { type: 'image/png' }); }
}
