// Wake the Packet: open the camera, drop the packet, play one act, hand over the clip.
// Add ?test to the address for the tester panel (mode, act, measurements).
import { SHOP, PACKS } from '../../menu.js';
import { sound, play, babble, speakUp, buzz } from '../sound.js';
import { ENCOUNTERS, LAND, choose, seen, remember, script } from './encounters.js';
import { lengths, fetchLines, fetchSong, say, sing, stopSong, hush } from './voice.js';
import { SensorPlacement, WorldPlacement, askMotion } from './placement.js';
import { Stage } from './stage.js';
import { Clip } from './clip.js';

const $ = (id) => document.getElementById(id), body = document.body;
const testing = new URLSearchParams(location.search).has('test');
const TAP = 'Tap where I should land';
let stage, clip, spot, run = null, result = null, url = null, lastPlace = null, opening = false;
const m = { frames: 0, time: 0, worst: Infinity, sec: 0, secFrames: 0, slow: 0 };

const BADGE = { rare: 'Rare: Maharaja', legendary: 'Legendary: Golden Packet' };
const setStage = (s) => { body.dataset.stage = s; report(); };
const at = () => body.dataset.stage;
const hint = (t) => { if ($('hint').textContent !== t) $('hint').textContent = t; };
const words = (t) => { if ($('words').textContent !== t) $('words').textContent = t; };

// ---------- opening ----------
async function open(useCamera) {
  if (opening) return; opening = true; $('error').textContent = ''; $('go').disabled = true; $('go').textContent = 'Opening';
  speakUp(); play('crunch'); prepare();          // the tap is what allows sound later
  const mode = testing && useCamera ? document.querySelector('[name=mode]:checked').value : 'sensor'; m.tapped = performance.now();
  try {
    if (useCamera && !navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: isSecureContext ? 'InApp' : 'Insecure' });
    const motion = await askMotion(); m.motion = motion;
    if (mode === 'world') { hint('Loading world tracking'); spot = new WorldPlacement({ camera: stage.camera, canvas: $('world'), onFrame: frame }); } else spot = new SensorPlacement({ camera: stage.camera, video: $('cam'), useCamera, onFrame: frame });
    body.dataset.mode = mode; body.dataset.camera = useCamera ? 'on' : 'off';
    await spot.start(motion); m.camera = performance.now(); aim();
  } catch (e) {
    console.error(e); spot?.stop(); spot = null; hint(''); body.dataset.mode = ''; setStage('intro');
    $('error').textContent = {
      NotAllowedError: 'Camera is blocked. Allow it in your browser settings for this site, or play without camera.',
      NotFoundError: 'No camera found. You can still play without it.', NotReadableError: 'Another app is using the camera. Close it and try again.',
      InApp: 'This app cannot open the camera. Open this page in Chrome or Safari.', Insecure: 'The camera needs a secure (https) address.',
    }[e.name] || (mode === 'world' ? `${e.message}. Try "Stand still".` : 'Camera did not open. Try again, or play without it.');
  }
  opening = false; $('go').disabled = false; $('go').textContent = 'Open camera';
}
$('go').onclick = () => open(true);
$('plain').onclick = () => open(false);

// ---------- landing ----------
let waited = 0;
function aim() { setStage('place'); waited = 0; stage.spot.visible = true; hint(TAP); }
function land(nx, ny) { stage.place(stage.under(nx, ny)); lastPlace = [nx, ny]; begin(); }

// ---------- the act ----------
// The next act is picked and its voice downloaded early, so nobody waits for it.
let next = null;
const forced = () => testing && ENCOUNTERS.find((e) => e.id === $('act').value);
async function prepare() {
  const act = forced() || choose(seen()), n = next = { act, script: null }, secs = await lengths(act.id);
  n.script = script(act, Math.random, secs); if (act.song) fetchSong(act.song);
  await fetchLines(act.id, n.script.lines.map((l) => l.text)); await fetchLines(act.id, act.taps); n.ready = true;
}
function startSong(r) { r.track = r.act.song ? sing(r.act.song) : null; }
function begin() {
  const pinned = forced(), n = next && (!pinned || next.act === pinned) ? next : { act: pinned || choose(seen()) }, act = n.act; hush(); stage.party(null);
  if (url) { URL.revokeObjectURL(url); url = null; } result = null; $('play').removeAttribute('src'); hint(''); words(''); setStage('act');
  Object.assign(m, { frames: 0, time: 0, worst: Infinity, sec: 0, secFrames: 0, act: act.name, clip: null });
  run = { act, ...(n.script || script(act)), t: 0, line: null, beat: 0, syl: 0, landed: false, over: false, end2: 0, react: 0 };
  const me = run; stage.packet.wear({ ...act.wear, goggles: act.goggles[Math.floor(Math.random() * act.goggles.length)] }); $('badge').textContent = ''; stage.packet.pose({ mood: 'o', armL: [2.4, 0.3], armR: [2.4, 0.3] }); stage.packet.talking = false;
  stage.drop(() => { me.landed = true; startSong(me); play('land'); play(act.entry || 'boing'); buzz(40); if (!m.first) m.first = performance.now(); });
  remember(act.id); prepare(); paint(); me.taped = clip.start(); report();
}

function perform(dt) {
  const r = run, p = stage.packet; if (!r) return; r.t += dt;
  if (!r.landed) return;
  const line = r.lines.find((l) => r.t >= l.at && r.t < l.at + l.dur) || null, last = r.lines.at(-1), beat = r.t >= last.at ? 'punch' : r.lines.find((l) => r.t < l.at + l.dur)?.beat || 'punch';
  const songT = r.track ? r.track.time() : r.t - LAND; if (r.act.song) { if (r.t < last.at) stage.party(songT); else if (stage.songTime !== null) { stage.party(null); stopSong(); play('scratch'); p.poke(5); } }
  p.pose(r.act.pose(r.act.song ? songT : r.t, beat)); r.react = Math.max(0, r.react - dt);
  if (line !== r.line) { r.line = line; r.voice = line ? say(line.text, line.dur) : null; if (line) { p.poke(1.6); if (!r.voice) play('shake'); } }
  const speaking = r.react > 0 ? r.reply : line?.text || ''; if (r.t < r.end || r.react > 0) words(speaking); else words('');
  const chatter = r.react > 0.9 || (line && r.t < line.at + Math.min(line.dur - 0.5, line.text.length * 0.05)); p.talking = r.voice ? r.voice.open() : !!chatter;
  if (chatter && !r.voice && (r.syl -= dt) <= 0) { babble(r.act.voice); r.syl = 0.12 + Math.random() * 0.06; }
  if (r.act.song && !r.track && r.t < last.at) while (r.beat * 0.25 < r.t) { const s = r.beat++ % 8; if ([0, 3, 4, 6].includes(s)) play('dha'); if ([2, 5, 6, 7].includes(s)) play('tak'); }
  if (r.act.sparkle && r.t < r.end && r.t > (r.glow ||= 1.8)) { r.glow = r.t + 2.6; stage.burst(16); play('shine'); }
  if (r.t >= r.end) { r.end2 = (r.t - r.end) / 0.35; if (!r.over && r.t >= r.end + 1.7) { r.over = true; finish(r); } }
}

async function finish(r) {
  setStage('after'); $('badge').textContent = BADGE[r.act.tier] || ''; $('watch').disabled = true; $('watch').textContent = 'Saving clip'; hint('Tap the packet. It bites back.');
  const file = r.taped ? await clip.finish() : await clip.photo(); if (run !== r) return;
  result = file; url = URL.createObjectURL(file); const video = file.type.startsWith('video');
  $('play').hidden = !video; $('still').hidden = video; if (video) $('play').src = url; else $('still').src = url;
  $('watch').disabled = false; $('watch').textContent = video ? 'Watch my clip' : 'See my picture';
  if (video) $('play').onloadedmetadata = () => { m.clip = { length: $('play').duration, ran: clip.ran, mb: file.size / 1e6 }; report(); };
  report();
}
const paint = () => clip.paint(spot?.source, spot?.size, stage.canvas, $('words').textContent, run?.end2 || 0, BADGE[run?.act.tier]);

// ---------- every frame ----------
let probe = 0, since = 0;
function frame(dt) {
  if (at() === 'clip') return;
  if (at() === 'place') { waited += dt; if (waited > 3 && !hold) land(0, -0.4); }
  perform(dt); stage.update(dt);
  if (run && !run.over && (since += dt) >= 0.03) { since %= 0.03; paint(); }   // the clip is 30 frames a second, however fast the screen is
  if (stage.packet.root.visible) { const l = stage.look(); $('find').hidden = l.seen; $('find').classList.toggle('left', l.x < 0); }
  if ((probe += dt) > 0.5) { probe = 0; if (spot?.name === 'motion sensors' && spot.source) stage.matchLight(spot.source); }
  if (at() === 'act') {
    m.frames++; m.time += dt; m.sec += dt; m.secFrames++;
    if (m.sec >= 1) { const f = m.secFrames / m.sec; m.worst = Math.min(m.worst, f); m.sec = m.secFrames = 0; m.slow = f < 24 ? m.slow + 1 : 0; if (m.slow >= 2) { m.slow = 0; stage.easeOff(); } report(); }
  }
}

// ---------- touch ----------
const fingers = new Map(), cv = $('three'); let moved = 0, hold = null, grip = null;
const spotOf = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1; };
cv.addEventListener('pointerdown', (e) => {
  fingers.set(e.pointerId, e); try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
  if (fingers.size === 2) { grip = { gap: gap(), size: stage.size }; hold = null; moved = 99; } else { moved = 0; hold = { on: at() !== 'place' && stage.hit(...spotOf(e)) }; }
});
cv.addEventListener('pointermove', (e) => {
  const old = fingers.get(e.pointerId); if (!old) return; moved += Math.hypot(e.clientX - old.clientX, e.clientY - old.clientY); fingers.set(e.pointerId, e);
  if (fingers.size === 2 && grip) stage.size = Math.max(0.12, Math.min(0.8, grip.size * gap() / grip.gap));
  else if (hold?.on && moved > 12) { const [x, y] = spotOf(e); stage.home.copy(stage.under(x, y - 0.25)); }
});
const lift = (e, tap) => {
  if (!fingers.delete(e.pointerId)) return; const h = hold; if (!fingers.size) { hold = grip = null; }
  if (!tap || moved > 12 || !h) return;
  if (at() === 'place') land(...spotOf(e)); else if (h.on && run?.landed) tapped();
};
cv.addEventListener('pointerup', (e) => lift(e, true)); cv.addEventListener('pointercancel', (e) => lift(e, false));
function tapped() {                              // it reacts, but never changes the act
  stage.packet.poke(4); play('boing'); buzz(20); if (!run.over || run.react > 0) return;
  const t = run.act.taps; run.tapNo = (run.tapNo ?? -1) + 1; run.reply = t[run.tapNo % t.length]; run.voice = say(run.reply); run.react = Math.max(2.4, (run.voice?.seconds || 0) + 0.3); hint('');
}
$('find').onclick = () => { stage.home.copy(stage.under(0, -0.4)); stage.packet.poke(3); play('boing'); };

// ---------- clip ----------
$('watch').onclick = () => { setStage('clip'); hint(''); words(''); howTo(); $('play').play?.().catch(() => {}); };
function howTo() {
  const can = result && navigator.canShare?.({ files: [result] }); $('share').hidden = !can; $('save').className = can ? 'pill' : 'go';
  $('how').textContent = can ? `Pick Instagram, or save it and add it to your story.${SHOP.instagram ? ` Tag @${SHOP.instagram}.` : ''}` : 'Save it, then add it to your story from Instagram.';
}
$('share').onclick = async () => {
  if (SHOP.instagram) navigator.clipboard?.writeText('@' + SHOP.instagram).catch(() => {});
  try { await navigator.share({ files: [result], title: '' }); m.shared = 'sent to share sheet'; } catch (e) { m.shared = e.name; if (e.name !== 'AbortError') $('how').textContent = 'Sharing did not open. Use Save instead.'; } report();
};
$('save').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = result.name; a.click(); };
function again() {
  $('play').pause(); play('crunch');
  if (at() === 'clip' && !stage.look().seen) lastPlace = [0, -0.4];
  if (!stage.look().seen && lastPlace) stage.place(stage.under(...lastPlace)); begin();
}
$('again').onclick = $('more').onclick = again;

// ---------- housekeeping ----------
$('sound').onclick = () => { sound.on = !sound.on; $('sound').setAttribute('aria-pressed', sound.on); play('crunch'); };
addEventListener('resize', () => { stage?.resize(); spot?.resize(); });
// A hidden page freezes the act and the recording, so play that same act again on return.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hush(); if (run && !run.over) clip.cancel(); return; }
  $('cam').srcObject && $('cam').play().catch(() => {});
  if (run && !run.over) { const r = run; Object.assign(r, { t: 0, landed: false, line: null, beat: 0, end2: 0, voice: null }); stage.party(null); stage.drop(() => { r.landed = true; startSong(r); play('land'); }); r.taped = clip.start(); }
});
addEventListener('pagehide', () => { hush(); clip?.cancel(); spot?.stop(); });

function report() {
  if (!testing) return; const s = (a, b) => (a && b ? ((b - a) / 1000).toFixed(1) + ' s' : '-');
  $('numbers').textContent = [
    `Mode: ${spot?.name || '-'}`, `Following phone: ${spot ? (spot.tracking ? 'yes' : 'NO, fixed on screen') : '-'} (${spot?.events || 0} updates${spot?.status ? ', ' + spot.status : ''})`, `Motion allowed: ${m.motion ?? '-'}`,
    `Act: ${m.act || '-'}`, `Tap to camera: ${s(m.tapped, m.camera)}`, `Tap to packet: ${s(m.tapped, m.first)}`,
    `Frames per second: ${m.time ? (m.frames / m.time).toFixed(0) : '-'} average, ${m.worst < Infinity ? m.worst.toFixed(0) : '-'} worst`, `Sharpness: ${stage?.ratio.toFixed(2)}`,
    `Clip: ${m.clip ? `${m.clip.length.toFixed(1)} s saved of ${m.clip.ran.toFixed(1)} s, ${m.clip.mb.toFixed(1)} MB` : result ? result.type : '-'}`, `Format: ${run ? clip.type || 'video not supported' : '-'}`, `Share: ${m.shared || '-'}`, `Camera picture: ${spot?.size.join(' x ') || '-'}`, `Screen: ${innerWidth} x ${innerHeight}`, navigator.userAgent,
  ].join('\n');
}
$('copy').onclick = () => { report(); navigator.clipboard?.writeText($('numbers').textContent).then(() => { $('copy').textContent = 'Copied'; }, () => {}); };
if (testing) { $('modes').hidden = $('report').hidden = false; for (const e of ENCOUNTERS) $('act').add(new Option(e.name, e.id)); $('act').onchange = () => { if (spot) prepare(); }; }

try {
  const logo = document.querySelector('.logo'); await logo.decode(); await Promise.all(['46px Lilita', '700 30px Kalam'].map((f) => document.fonts.load(f)));
  stage = new Stage($('three'), logo, PACKS[0].color); clip = new Clip(logo); report();
} catch (e) { console.error(e); $('go').disabled = $('plain').disabled = true; $('error').textContent = 'This phone cannot show 3D here. Try Chrome or Safari.'; }
if (testing) window.__ar = { stage, clip, m, get run() { return run; }, get next() { return next; }, get spot() { return spot; }, get result() { return result; } };
