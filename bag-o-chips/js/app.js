import { SHOP, PACKS, FILLINGS, READY } from '../menu.js';
import { BagScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rupee = (n) => '₹' + n;
const STEPS = [['pack', 'Pack'], ['veggies', 'Veggies'], ['protein', 'Protein'], ['sauces', 'Sauces']];
const NEXT = { veggies: 'Next: protein', protein: 'Next: sauces', sauces: 'Shake it' };

const state = { step: 'pack', pack: PACKS[0], fill: [], torn: false, energy: 0, shaking: false, sound: true };
let scene = null, thumbs = {};

// ---------- sound: tiny synthesised crunches, no audio files ----------
let ac;
function crunch(kind = 'crunch') {
  if (!state.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    const [dur, freq, gain] = { crunch: [0.16, 2600, 0.5], tear: [0.45, 4200, 0.45], squirt: [0.7, 500, 0.35], shake: [0.09, 3400, 0.35] }[kind];
    const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2 * (kind === 'squirt' || Math.random() > 0.55 ? 1 : 0.1);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = gain;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  } catch { /* sound is optional */ }
}
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* optional */ } };

function splash() {
  if (calm) return;
  const el = document.querySelector('.splash'); el.textContent = '';
  for (const a of [-78, -52, -26, 26, 52, 78]) {
    const b = document.createElement('b'); b.style.setProperty('--a', a + 'deg'); b.style.setProperty('--d', Math.abs(a) > 60 ? '150px' : '120px'); el.append(b);
  }
}

// ---------- order ----------
const total = () => state.pack.price + state.fill.reduce((s, f) => s + f.price, 0);
const has = (f) => state.fill.includes(f);
const say = (t) => { $('live').textContent = t; };

function toggle(f, on = !has(f)) {
  if (on === has(f)) return;
  if (on) {
    state.fill.push(f);
    if (f.sauce) { scene?.addSauce(f.id, f.sauce); crunch('squirt'); }
    else { scene?.add(f.look); setTimeout(() => { crunch(); splash(); }, calm ? 0 : 480); }
    buzz(20);
  } else {
    state.fill = state.fill.filter((x) => x !== f);
    if (f.sauce) scene?.removeSauce(f.id); else scene?.remove(f.look);
  }
  say(`${f.name} ${on ? 'added' : 'removed'}. Total ${rupee(total())}`);
}

function tear() {
  if (state.torn) return;
  state.torn = true;
  scene?.tear(); crunch('tear'); buzz([30, 20, 60]); setTimeout(() => { crunch(); splash(); }, 350);
  go('veggies');
}

function reset(pack = PACKS[0]) {
  scene?.clear();
  Object.assign(state, { step: 'pack', pack, fill: [], torn: false, energy: 0, shaking: false });
  scene?.setPack(pack.color);
  render();
}

function go(step) { state.step = step; state.shaking = false; render(); $('items').scrollLeft = 0; }

// ---------- shaking ----------
async function startShake() {
  state.shaking = true; state.energy = 0; scene?.setMixed(0);
  render();
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission();
  } catch { /* dragging and the button still work */ }
}
let lastA = null, lastCrunch = 0;
addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity;
  if (!state.shaking || !a || a.x === null) return;
  if (lastA) {
    const dx = a.x - lastA.x, dy = a.y - lastA.y, m = Math.hypot(dx, dy, a.z - lastA.z);
    if (m > 7) addEnergy(m / 900, Math.max(-1, Math.min(1, dx / 14)), Math.max(-1, Math.min(1, dy / 14)));
  }
  lastA = { x: a.x, y: a.y, z: a.z };
});
function addEnergy(e, dx, dy) {
  if (!state.shaking) return;
  scene?.shake(dx, dy);
  state.energy = Math.min(1, state.energy + e);
  scene?.setMixed(state.energy);
  document.querySelector('#meter i').style.transform = `scaleX(${state.energy})`;
  const now = performance.now();
  if (now - lastCrunch > 110) { lastCrunch = now; crunch('shake'); buzz(12); }
  if (state.energy >= 1) { state.shaking = false; buzz([40, 40, 90]); setTimeout(ticket, calm ? 0 : 900); }
}
function autoShake() {
  if (calm) return addEnergy(1, 0, 0);
  let n = 0;
  $('go').disabled = true;
  const t = setInterval(() => {
    addEnergy(0.085, n++ % 2 ? 0.8 : -0.8, 0.25);
    if (!state.shaking) { clearInterval(t); $('go').disabled = false; }
  }, 170);
}

// ---------- ticket ----------
const mark = (veg) => { const m = document.createElement('i'); m.className = 'mark' + (veg ? '' : ' non'); m.setAttribute('role', 'img'); m.setAttribute('aria-label', veg ? 'Veg' : 'Non-veg'); return m; };
function row(name, price, veg) {
  const li = document.createElement('li'); li.className = 'row';
  const s = document.createElement('span'); s.textContent = name;
  const b = document.createElement('b'); b.textContent = rupee(price);
  li.append(...(veg === undefined ? [] : [mark(veg)]), s, document.createElement('i'), b);
  return li;
}
let photo = null;
function snapshot() {
  if (!scene) return null;
  const src = scene.photo(), c = document.createElement('canvas');
  c.width = 900; c.height = 900;
  const g = c.getContext('2d'); g.fillStyle = '#ffcc0a'; g.fillRect(0, 0, 900, 900);
  // the camera frames 4 units of height; crop to the bag
  const unit = Math.min(src.height / 4, src.width / 2.95), side = unit * 3.25;
  g.drawImage(src, src.width / 2 - side / 2, src.height / 2 - side * 0.53, side, side, 0, 0, 900, 900);
  return c;
}
function ticket() {
  if (scene) scene.yawTarget = 0;
  photo = snapshot();
  $('shot').hidden = !photo;
  if (photo) $('shot').src = photo.toDataURL('image/jpeg', 0.9);
  $('order').replaceChildren(row(state.pack.name + ' chips', state.pack.price), ...state.fill.map((f) => row(f.name, f.price)));
  $('sum').textContent = rupee(total());
  const veg = state.fill.every((f) => f.veg);
  $('diet').replaceChildren(mark(veg), ' ' + (veg ? 'Veg' : 'Non-veg') + (SHOP.samplePrices ? ', sample prices' : ''));
  render();
  if (!$('ticket').open) { $('ticket').showModal(); $('ticket').scrollTop = 0; }
}
async function share() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d'), logo = document.querySelector('.logo');
  g.fillStyle = '#ffcc0a'; g.fillRect(0, 0, 1080, 1350);
  if (photo) g.drawImage(photo, 60, 200, 960, 960);
  g.drawImage(logo, 40, 40, 300, 300 * (942 / 1290));
  g.fillStyle = '#000'; g.fillRect(0, 1130, 1080, 220);
  g.fillStyle = '#ffcc0a'; g.font = '64px Lilita'; g.fillText('I loaded this bag', 50, 1212);
  g.fillStyle = '#fff'; g.font = '700 32px Kalam';
  g.fillText(SHOP.address, 50, 1268); g.fillText(SHOP.hoursText, 50, 1314);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'my-bag-o-chips.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- menu ----------
function openState(now = new Date()) {
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  const today = SHOP.openDays.includes(ist.getDay());
  if (today && ist.getHours() >= SHOP.openHour) return 'Open now, until midnight';
  if (today) return 'Opens today at 7 PM';
  return 'Closed today. ' + SHOP.hoursText;
}
function buildMenu() {
  $('addr').textContent = SHOP.address; $('map').href = SHOP.mapUrl;
  $('ready').replaceChildren(...READY.map((r) => {
    const pack = PACKS.find((p) => p.id === r.pack), fill = r.fill.map((id) => FILLINGS.find((f) => f.id === id));
    const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('p'), btn = document.createElement('button');
    if (thumbs[pack.id]) { const im = new Image(); im.src = thumbs[pack.id]; im.alt = ''; li.append(im); }
    b.textContent = r.name; s.textContent = fill.map((f) => f.name).join(', ');
    d.append(mark(fill.every((f) => f.veg)), ' ', b, s);
    btn.className = 'pill'; btn.textContent = rupee(pack.price + fill.reduce((n, f) => n + f.price, 0));
    btn.setAttribute('aria-label', `Load ${r.name}, ${btn.textContent}`);
    btn.onclick = () => { $('menu').close(); loadReady(pack, fill); };
    li.append(d, btn); return li;
  }));
  const lists = [['Packs', PACKS], ...STEPS.slice(1).map(([id, n]) => [n, FILLINGS.filter((f) => f.step === id)])];
  $('lists').replaceChildren(...lists.flatMap(([title, items]) => {
    const h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = title;
    ul.append(...items.map((i) => row(i.name, i.price, i.veg ?? true))); return [h, ul];
  }));
}
let readyRun = 0;
async function loadReady(pack, fill) {
  const run = ++readyRun, wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  reset(pack); await wait(600); if (run !== readyRun) return;
  tear(); await wait(900);
  for (const f of fill) { if (run !== readyRun || !state.torn) return; toggle(f, true); render(); await wait(f.sauce ? 1200 : 550); }
  if (run === readyRun) go('sauces');
}

// ---------- drawing the controls ----------
function render() {
  const { step, shaking } = state;
  $('tabs').replaceChildren(...STEPS.map(([id, name]) => {
    const b = document.createElement('button'); b.textContent = name;
    if (id === step) b.setAttribute('aria-current', 'step');
    b.disabled = id === 'pack' ? state.torn : !state.torn;
    b.onclick = () => go(id);
    return b;
  }));
  const list = step === 'pack' ? PACKS : FILLINGS.filter((f) => f.step === step);
  const box = $('items'), x = box.scrollLeft, focused = document.activeElement?.dataset?.id;
  box.replaceChildren(...list.map((it) => {
    const b = document.createElement('button'), n = document.createElement('span');
    b.dataset.id = it.id; b.setAttribute('aria-pressed', step === 'pack' ? it === state.pack : has(it));
    if (thumbs[it.id]) { const im = new Image(); im.src = thumbs[it.id]; im.alt = ''; b.append(im); }
    n.textContent = it.name; b.append(n, rupee(it.price));
    if (it.veg !== undefined) b.append(mark(it.veg));
    b.onclick = () => {
      readyRun++;
      if (step === 'pack') { state.pack = it; scene?.setPack(it.color); crunch(); say(it.name + ' chips'); } else toggle(it);
      render();
    };
    return b;
  }));
  box.scrollLeft = x;
  if (focused) box.querySelector(`[data-id="${focused}"]`)?.focus({ preventScroll: true });
  $('total').textContent = rupee(total());
  $('draft').hidden = !SHOP.samplePrices;
  $('meter').hidden = !shaking;
  document.querySelector('#meter i').style.transform = `scaleX(${state.energy})`;
  $('go').disabled = false;
  $('go').textContent = shaking ? 'Shake it for me' : step === 'pack' ? 'Tear it open' : NEXT[step];
  $('hint').textContent = shaking ? 'Shake your phone or rub the bag' : step === 'pack' ? 'Swipe across the packet to tear it' : '';
}

$('go').onclick = () => {
  if (state.shaking) return autoShake();
  if (state.step === 'pack') return tear();
  if (state.step === 'sauces') { readyRun++; return startShake(); }
  go(state.step === 'veggies' ? 'protein' : 'sauces');
};
$('sound').onclick = () => { state.sound = !state.sound; $('sound').setAttribute('aria-pressed', state.sound); };
$('open-menu').onclick = () => { $('status').textContent = openState(); $('menu').showModal(); };
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
$('menu').addEventListener('click', (e) => { if (e.target === $('menu')) $('menu').close(); });
$('ticket').addEventListener('close', () => { state.energy = 0; scene?.setMixed(0); render(); });
$('share').onclick = share;
$('edit').onclick = () => { $('ticket').close(); go('veggies'); };
$('again').onclick = () => { $('ticket').close(); readyRun++; reset(); };

// drag on the bag: tear, turn or shake, depending on the moment
let drag = null;
const cv = $('bag');
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX }; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x; drag.x = e.clientX;
  if (state.shaking) { if (Math.abs(dx) > 3) addEnergy(Math.min(0.03, Math.abs(dx) / 2600), Math.max(-0.6, Math.min(0.6, dx / 45)), 0.05); }
  else if (state.step === 'pack' && !state.torn) { if (Math.abs(e.clientX - drag.sx) > 110) { drag = null; tear(); } }
  else if (scene) scene.yawTarget = Math.max(-0.9, Math.min(0.9, scene.yawTarget + dx * 0.008));
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; if (scene) scene.yawTarget = 0; });

// ---------- start ----------
render();
try {
  const logo = document.querySelector('.logo'); await logo.decode();
  scene = new BagScene(cv, logo, { calm });
  thumbs = scene.thumbnails(PACKS, FILLINGS);
  scene.setPack(state.pack.color, false);
} catch (e) { console.error('3D view unavailable, menu still works', e); }
buildMenu(); render();
window.__bag = { scene, state };
