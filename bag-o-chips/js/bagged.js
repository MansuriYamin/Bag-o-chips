import { SHOP, PACKS } from '../menu.js';
import { BaggedScene } from './bagged-scene.js';
import { drawLabel } from './bag.js';
import { bake, doodle, DOODLES, SIZE } from './faces.js';
import { sound, play, buzz, tapeTrack } from './sound.js';
import { weekNo } from './shop.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PACK = PACKS[weekNo() % PACKS.length];   // the packet changes every weekend
const MAX = 4;
const pick = (a) => a[(Math.random() * a.length) | 0];

// ---------- the funny part: edit freely ----------
const VERDICT = {
  jalapeno: ['Extra spicy', 'Too hot to handle', 'Spice level: aunty warned you'],
  cheese: ['Extra cheesy', 'Cheesier than their jokes', '90% cheese, 10% excuses'],
  masala: ['Full masala', 'Contains extra drama', 'All masala, no filter'],
  shake: ['Shaken, still confused', 'Do not shake again', 'Slightly broken inside'],
};
const LINES = ['Zero shelf life', 'Best before 9 AM', 'May contain gossip', 'Not suitable for Mondays', 'Says "5 minutes", takes an hour',
  'Keep away from exam results', 'Once opened, never stops talking', 'Net weight: all attitude', 'Still owes you for last time', 'Serving size: one selfie, 40 retakes', 'Store near a phone charger', 'Reply time: 3 to 5 working days'];
const GROUP_LINES = ['Do not open together', 'One brain cell, shared equally', 'Plan made. Plan cancelled.', 'Who is paying? Nobody knows', 'Louder when mixed'];

const state = { stage: 'face', crew: [], src: null, kind: 'doodle', doodle: 0, view: null, weapon: 'jalapeno', used: null, next: 0, rub: 0, label: null };
let scene = null, stream = null, video = null;
const say = (t) => { $('live').textContent = t; };
const hint = (t) => { $('hint').textContent = t; };

// ---------- step 1: faces ----------
function setSource(kind, src) {
  if (kind !== 'live') stopCamera();
  state.kind = kind; state.src = src; state.view = { x: 0, y: 0, zoom: kind === 'live' ? 1.25 : 1 }; $('zoom').value = state.view.zoom;
  renderFace();
}
function newFace() { $('name').value = ''; state.doodle = state.crew.length; setSource('doodle', doodle(state.doodle)); }
const live = () => state.kind === 'live';
function drawCutter() { bake($('cutter'), state.src, state.view, { drawn: state.kind === 'doodle', mirror: live(), cut: true }); }

function renderFace() {
  $('zoom-row').hidden = state.kind !== 'photo';
  $('cutter').classList.toggle('movable', state.kind === 'photo');
  $('selfie').setAttribute('aria-pressed', live()); $('photo').setAttribute('aria-pressed', state.kind === 'photo'); $('doodle').setAttribute('aria-pressed', state.kind === 'doodle');
  $('doodle').textContent = state.kind === 'doodle' ? 'Another face' : 'Draw me a face';
  $('drop').textContent = live() ? 'Snap' : 'Into the bag';
  $('friend').hidden = live() || state.crew.length >= MAX - 1;
  $('crew').replaceChildren(...state.crew.map((f, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), c = document.createElement('canvas');
    c.width = c.height = 108; c.getContext('2d').drawImage(f.icon, 0, 0, 108, 108);
    b.setAttribute('aria-label', `Remove ${f.name || 'this face'}`); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'; b.prepend(c, f.name);
    b.onclick = () => { state.crew.splice(i, 1); renderFace(); };
    li.append(b); return li;
  }));
  drawCutter();
}

function stopCamera() { stream?.getTracks().forEach((t) => t.stop()); stream = null; }
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) { $('file').click(); return; }   // plain http pages: the phone's own camera still works
  try {
    stopCamera();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    if (state.stage !== 'face') return stopCamera();
    video ||= Object.assign(document.createElement('video'), { playsInline: true, muted: true });
    video.srcObject = stream; await video.play();
    setSource('live', video); hint('Fit your face inside the chip');
    const loop = () => { if (!live()) return; drawCutter(); requestAnimationFrame(loop); }; loop();
  } catch { stopCamera(); hint('Camera did not open. Pick a photo or draw a face.'); }
}
function snap() {
  const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
  const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(video, 0, 0);
  const z = state.view.zoom; play('snap'); setSource('photo', c); state.view.zoom = z; $('zoom').value = z; drawCutter(); hint('Drag to move, slide to resize');
}
function keepFace() {
  const make = (cut) => { const c = document.createElement('canvas'); c.width = c.height = SIZE; bake(c, state.src, state.view, { drawn: state.kind === 'doodle', cut }); return c; };
  state.crew.push({ src: state.src, view: state.view, kind: state.kind, doodle: state.doodle, name: $('name').value.trim(), pic: make(false), icon: make(true) });
}

$('selfie').onclick = startCamera;
$('photo').onclick = () => $('file').click();
$('file').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const im = new Image(), url = URL.createObjectURL(f); im.src = url;
  try { await im.decode(); setSource('photo', im); hint('Drag to move, slide to resize'); } catch { hint('That picture did not open. Try another one.'); }
  URL.revokeObjectURL(url);
};
$('doodle').onclick = () => { if (state.kind === 'doodle') state.doodle = (state.doodle + 1) % DOODLES.length; setSource('doodle', doodle(state.doodle)); hint(''); play('crunch'); };
$('zoom').oninput = () => { state.view.zoom = +$('zoom').value; drawCutter(); };
$('name').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
$('friend').onclick = () => { keepFace(); newFace(); play('crunch'); hint('Now your friend'); };
$('drop').onclick = () => { if (live()) return snap(); keepFace(); attack(); };

const touches = new Map();
$('cutter').addEventListener('pointerdown', (e) => { if (state.kind !== 'photo') return; touches.set(e.pointerId, e); $('cutter').setPointerCapture(e.pointerId); });
$('cutter').addEventListener('pointermove', (e) => {
  const old = touches.get(e.pointerId); if (!old) return;
  const k = SIZE / $('cutter').clientWidth;
  if (touches.size === 2) {
    const other = [...touches.values()].find((t) => t.pointerId !== e.pointerId), d = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY) || 1;
    state.view.zoom = Math.max(0.6, Math.min(3, state.view.zoom * d(e) / d(old))); $('zoom').value = state.view.zoom;
  } else { state.view.x += (e.clientX - old.clientX) * k; state.view.y += (e.clientY - old.clientY) * k; }
  touches.set(e.pointerId, e); drawCutter();
});
for (const ev of ['pointerup', 'pointercancel']) $('cutter').addEventListener(ev, (e) => touches.delete(e.pointerId));

// ---------- step 2: attack ----------
function setStage(s) { state.stage = document.body.dataset.stage = s; hint(''); }
const count = () => Object.values(state.used).reduce((a, b) => a + b, 0);

function attack() {
  stopCamera();
  if (!scene) { state.crew.pop(); return hint('This phone cannot show the 3D bag. Try another browser.'); }
  setStage('attack');
  state.used = { shake: 0, jalapeno: 0, masala: 0, cheese: 0 }; state.next = 0; state.rub = 0;
  scene.setCard(false); scene.onLand = () => { play('land'); buzz(30); };
  scene.load(state.crew.map((f) => f.pic), PACK.color);
  hint(state.crew.length > 1 ? 'Tap a face to hit it. Rub the bag to shake.' : 'Tap the face to hit it. Rub the bag to shake.'); renderAttack();
  try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); } catch { /* rubbing still works */ }
}
function renderAttack() {
  for (const b of $('weapons').children) b.setAttribute('aria-pressed', b.dataset.id === state.weapon);
  $('seal').disabled = !count();
}
function fire(weapon, target) {
  const i = target ?? state.next++ % scene.faces.length;
  if (!scene.faces[i]?.landed) return;
  state.used[weapon]++;
  if (weapon === 'shake') shakeRun();
  else throwAt(weapon, i);
  buzz(20); renderAttack();
}
function throwAt(weapon, i) {
  if (weapon === 'jalapeno') scene.jalapeno(i, () => play('splat'));
  if (weapon === 'masala') { scene.masala(i); play('puff'); }
  if (weapon === 'cheese') { scene.cheese(i); play('pour'); }
}
function shakeRun() { for (let n = 0; n < 5; n++) setTimeout(() => { if (scene.faces.length) { scene.shake(n % 2 ? 0.7 : -0.7, 0.25); play('shake'); } }, n * 130); }

let drag = null, lastRub = 0;
const cv = $('bag');
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sum: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x; drag.x = e.clientX; drag.sum += Math.abs(dx) + Math.abs(e.clientY - drag.y); drag.y = e.clientY;
  if (Math.abs(dx) > 3 && drag.sum > 14) rub(Math.max(-0.6, Math.min(0.6, dx / 45)), 0.05);
});
cv.addEventListener('pointerup', (e) => {
  const tap = drag && drag.sum < 14; drag = null; if (!tap) return;
  const r = cv.getBoundingClientRect(), i = scene.faceAt(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  if (i >= 0) fire(state.weapon === 'shake' ? 'jalapeno' : state.weapon, i);
});
cv.addEventListener('pointercancel', () => { drag = null; });
function rub(dx, dy) {
  scene.shake(dx, dy); state.rub += Math.abs(dx);
  const now = performance.now(); if (now - lastRub > 110) { lastRub = now; play('shake'); buzz(12); }
  if (state.rub > 2.5) { state.rub = 0; state.used.shake++; renderAttack(); }
}
let lastA = null;
addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity; if (state.stage !== 'attack' || !a || a.x === null) return;
  if (lastA) { const dx = a.x - lastA.x, dy = a.y - lastA.y; if (Math.hypot(dx, dy, a.z - lastA.z) > 7) rub(Math.max(-1, Math.min(1, dx / 14)), Math.max(-1, Math.min(1, dy / 14))); }
  lastA = { x: a.x, y: a.y, z: a.z };
});
$('back').onclick = () => { setStage('face'); const f = state.crew.pop(); if (f) { state.doodle = f.doodle; setSource(f.kind, f.src); state.view = f.view; $('zoom').value = f.view.zoom; $('name').value = f.name; drawCutter(); } scene.load([], PACK.color); };
$('seal').onclick = () => { newLabel(); story(); };

// ---------- step 3: the story ----------
const card = $('card'), G = card.getContext('2d');
let back = null, run = null, result = null;

function newLabel() {
  const names = state.crew.map((f) => f.name.toUpperCase()).filter(Boolean), n = state.crew.length;
  const name = !names.length ? (n > 1 ? 'MYSTERY MIX' : 'MYSTERY CHIP') : names.length === 1 ? names[0] + (n > 1 ? ' & CO.' : '') : names.length === 2 && n === 2 ? names.join(' & ') : `${names[0]} & CO.`;
  const top = Object.entries(state.used).sort((a, b) => b[1] - a[1])[0][0], old = state.label?.lines ?? [];
  const other = (list) => pick(list.filter((t) => !old.includes(t)));
  state.label = { name, lines: [other(VERDICT[top]), other(n > 1 ? GROUP_LINES : LINES)] };
}

// The video replays what was done to the bag, squeezed into about eight seconds.
function script() {
  const u = state.used, n = state.crew.length, ev = [], at = (t, fn) => ev.push([t, fn]);
  let t = 1.0 + 0.28 * n;
  if (u.shake) { for (let i = 0; i < 6; i++) at(t + i * 0.13, () => { scene.shake(i % 2 ? 0.75 : -0.75, 0.25); play('shake'); }); t += 0.85; }
  const hits = Math.min(5, u.jalapeno); for (let i = 0; i < hits; i++) at(t + i * 0.2, () => throwAt('jalapeno', i % n)); if (hits) t += 0.3 + hits * 0.2;
  const dust = u.masala ? Math.max(n, Math.min(3, u.masala)) : 0; for (let i = 0; i < dust; i++) at(t + i * 0.22, () => throwAt('masala', i % n)); if (dust) t += 0.2 + dust * 0.22;
  if (u.cheese) { for (let i = 0; i < n; i++) at(t + i * 0.2, () => throwAt('cheese', i)); t += 0.85 + n * 0.2; }
  let done = 0;
  at(t + 0.2, () => {
    const faces = scene.portraits(); play('seal');
    scene.seal(() => { scene.label(PACK.color, faces, state.label.name, state.label.lines); play('stamp'); buzz([40, 30, 90]); run.sealed = scene.time - run.t0; });
  });
  done = t + 0.2 + 0.64 + 2.9;
  if (!calm) for (let b = 0; b * 0.25 < done - 0.3; b++) { const s = b % 8; if ([0, 3, 4, 6].includes(s)) at(b * 0.25, () => play('dha')); if ([2, 5, 6, 7].includes(s)) at(b * 0.25, () => play('tak')); }
  return { ev: ev.sort((a, b) => a[0] - b[0]), end: done };
}

function layer(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function fit(g, text, px, width) { do g.font = `${px}px Lilita, sans-serif`; while (g.measureText(text).width > width && --px > 20); }
function title(text) {
  return layer(720, 190, (g) => {
    fit(g, text, 118, 610); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#000'; g.lineWidth = 30; g.strokeText(text, 360, 98); g.fillStyle = '#fff'; g.fillText(text, 360, 98);
  });
}
function buildLayers() {
  back ||= layer(720, 1280, (g, w, h) => {
    const c = document.createElement('canvas'); c.width = 1440; c.height = 1280; drawLabel(c, '#ffcc0a', null, { chips: false });
    g.drawImage(c, 0, 0); g.fillStyle = 'rgba(255,204,10,.72)'; g.fillRect(0, 0, w, h);
  });
  const many = state.crew.length > 1;
  return {
    before: title(many ? 'BAGGING IN PROGRESS' : state.crew[0].name ? `${state.crew[0].name.toUpperCase()} IS GOING IN` : 'SOMEONE IS GOING IN'),
    after: title(many ? 'WE GOT BAGGED 😭' : 'I GOT BAGGED 😭'),
    ask: layer(720, 120, (g) => { g.font = '54px Lilita, sans-serif'; const t = "Who's next? @______", w = g.measureText(t).width + 60; g.translate(360, 60); g.rotate(-0.02); g.fillStyle = '#c5161d'; g.beginPath(); g.roundRect(-w / 2, -44, w, 88, 22); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 2); }),
    foot: layer(720, 150, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#ffcc0a'; g.font = '46px Lilita, sans-serif';
      g.fillText(SHOP.name + (SHOP.instagram ? '  @' + SHOP.instagram : ''), 360, 58, 660); g.fillStyle = '#fff'; g.font = '700 30px Kalam, cursive'; g.fillText('Makarba, Ahmedabad. Sat and Sun, 7 PM on', 360, 106, 660);
    }),
  };
}
function slam(img, cx, cy, k) {                // lands big, settles to size
  if (k <= 0) return; const s = k >= 1 ? 1 : 1 + 1.3 * (1 - k) ** 3;
  G.save(); G.globalAlpha = Math.min(1, k * 3); G.translate(cx, cy); G.scale(s, s); G.drawImage(img, -img.width / 2, -img.height / 2); G.restore();
}
function paint(t) {
  const L = run.layers, s = run.sealed === null ? -1 : t - run.sealed;
  G.drawImage(back, 0, 0); G.drawImage(L.foot, 0, 1130);
  if (s < 0) slam(L.before, 360, 235, 1);
  G.drawImage(cv, 0, 0);
  if (s >= 0) { slam(L.after, 360, 235, calm ? 1 : (s - 0.35) / 0.3); slam(L.ask, 360, 1060, calm ? 1 : (s - 1.1) / 0.3); }
}
const TYPES = ['video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'];
function record() {
  // Instagram only takes MP4 video. Browsers that cannot make one share a picture instead.
  const type = !calm && window.MediaRecorder && card.captureStream && TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  try {
    const st = card.captureStream(30), a = tapeTrack(); if (a) st.addTrack(a);
    const rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 7e6 }), parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const file = new Promise((r) => { rec.onstop = () => { st.getVideoTracks().forEach((t) => t.stop()); r(new File(parts, 'i-got-bagged.mp4', { type: 'video/mp4' })); }; });
    rec.start(500); return { rec, file };
  } catch { return null; }
}
function stopRun() { if (run?.tape?.rec.state === 'recording') run.tape.rec.stop(); run = null; }

function story() {
  stopRun(); result = null; setStage('card');
  scene.setCard(true); scene.onLand = () => play('land');
  scene.load(state.crew.map((f) => f.pic), PACK.color);
  const { ev, end } = script();
  run = { ev, end, t0: scene.time, sealed: null, layers: buildLayers(), tape: null, over: false };
  paint(0); run.tape = record();
  $('offer').hidden = true; buttons(false); $('share').textContent = run.tape ? 'Making your video' : 'Making your picture';
}
function buttons(on) { for (const id of ['share', 'relabel', 'again']) $(id).disabled = !on; }

function tick() {
  if (!run) return;
  const me = run, t = scene.time - me.t0;
  while (me.ev.length && me.ev[0][0] <= t) me.ev.shift()[1]();
  paint(t);
  if (t >= me.end && !me.over) { me.over = true; finish(me); }
}
async function finish(me) {
  let file;
  if (me.tape) { if (me.tape.rec.state !== 'inactive') me.tape.rec.stop(); file = await me.tape.file; }
  if (!file?.size) file = new File([await new Promise((r) => card.toBlob(r, 'image/png'))], 'i-got-bagged.png', { type: 'image/png' });
  if (run !== me) return;
  result = file; buttons(true);
  $('share').textContent = navigator.canShare?.({ files: [file] }) ? 'Share to my story' : file.type.startsWith('video') ? 'Save my video' : 'Save my picture';
  if (SHOP.tagOffer) { $('offer').textContent = SHOP.tagOffer; $('offer').hidden = false; }
  say('Your story is ready to share');
}
$('share').onclick = async () => {
  if (!result) return;
  if (SHOP.instagram) navigator.clipboard?.writeText('@' + SHOP.instagram).then(() => hint(`@${SHOP.instagram} copied. Paste it as a tag.`), () => {});
  if (navigator.canShare?.({ files: [result] })) {
    try { return await navigator.share({ files: [result] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(result); a.download = result.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('relabel').onclick = () => { newLabel(); story(); };
$('again').onclick = () => { stopRun(); state.crew = []; setStage('face'); newFace(); scene.load([], PACK.color); };
// a hidden page stops drawing, which would freeze the video: start it over when they come back
document.addEventListener('visibilitychange', () => { if (!document.hidden && run && !run.over) story(); if (document.hidden && live()) setSource('doodle', doodle(state.doodle)); });

// a little heap of masala for its button
function heap() {
  return layer(168, 168, (g) => {
    for (let i = 0; i < 1500; i++) {
      const y = Math.sqrt(Math.random()), x = (Math.random() * 2 - 1) * y; g.fillStyle = pick(['#d9480f', '#b32d06', '#f08c1a', '#8a2f08', '#c5161d']);
      g.beginPath(); g.arc(84 + x * 66 * (1.1 - 0.25 * (1 - y)), 40 + y * 90 + (1 - Math.abs(x)) * 8, 2 + Math.random() * 3, 0, 7); g.fill();
    }
  }).toDataURL();
}

// ---------- start ----------
$('sound').onclick = () => { sound.on = !sound.on; $('sound').setAttribute('aria-pressed', sound.on); play('crunch'); };
newFace();
try {
  const logo = document.querySelector('.logo'); await logo.decode();
  await Promise.all(['60px Lilita', '700 30px Kalam'].map((f) => document.fonts.load(f)));
  scene = new BaggedScene(cv, logo, { calm });
  const pics = scene.thumbnails([], [{ id: 'jalapeno', look: 'jalapeno' }, { id: 'cheese', sauce: '#e8ac00' }]);
  pics.masala = heap();
  $('weapons').replaceChildren(...[['jalapeno', 'Jalapeño'], ['cheese', 'Cheese'], ['masala', 'Masala'], ['shake', 'Shake']].map(([id, name]) => {
    const b = document.createElement('button'), s = document.createElement('span'); b.dataset.id = id; s.textContent = name;
    if (pics[id]) { const im = new Image(); im.src = pics[id]; im.alt = ''; b.append(im); } else b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l-1 3 1 13H8L9 7zM4.500 8 3 12l1.500 4M19.500 8l1.500 4-1.500 4"/></svg>';
    b.append(s); b.onclick = () => { state.weapon = id; fire(id); renderAttack(); }; return b;
  }));
  scene.onFrame = tick;
} catch (e) { console.error('3D view unavailable', e); }
window.__bagged = { state, get scene() { return scene; }, get run() { return run; }, get result() { return result; } };
