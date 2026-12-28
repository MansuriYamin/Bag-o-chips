// Small synthesised sounds. They can also be sent into a video recording.
let ac, out, mix, tape;
export const sound = { on: true };
export const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* optional */ } };

function ready() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.connect(ac.destination);
    mix = ac.createDynamicsCompressor(); mix.connect(out);   // keeps stacked sounds from distorting
    tape = ac.createMediaStreamDestination(); mix.connect(tape);
  }
  if (ac.state !== 'running') ac.resume();
  out.gain.value = sound.on ? 1 : 0;
}
const plug = (n) => n.connect(mix);

function noise(dur, freq, gain, { q = 0.8, grain = 0.55, to = freq, soft = false } = {}) {
  const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (soft ? Math.sin(k * Math.PI) : (1 - k) ** 2) * (Math.random() > grain ? 1 : 0.1); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, ac.currentTime); f.frequency.exponentialRampToValueAtTime(to, ac.currentTime + dur);
  g.gain.value = gain; plug(s.connect(f).connect(g)); s.start();
}
function tone(from, to, dur, gain, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  plug(o.connect(g)); o.start(); o.stop(t + dur);
}

const SOUNDS = {
  crunch() { noise(0.16, 2600, 0.5); },
  shake() { noise(0.09, 3400, 0.35); },
  snap() { noise(0.05, 5000, 0.5, { grain: 0 }); },
  land() { noise(0.2, 2200, 0.6); tone(170, 60, 0.22, 0.5); },
  splat() { noise(0.14, 900, 0.6, { grain: 0 }); tone(420, 130, 0.14, 0.25); },
  puff() { noise(0.35, 3000, 0.4, { grain: 0, to: 700 }); },
  pour() { noise(0.8, 420, 0.5, { q: 3, grain: 0.3, soft: true, to: 700 }); },
  seal() { noise(0.6, 1800, 0.45, { to: 5200, grain: 0.4 }); },
  stamp() { tone(150, 42, 0.35, 0.9); noise(0.12, 1400, 0.7, { grain: 0 }); },
  dha() { tone(130, 55, 0.22, 0.4); },
  tak() { noise(0.05, 2400, 0.22, { q: 4, grain: 0 }); tone(620, 480, 0.05, 0.12, 'triangle'); },
};
export function play(kind) { try { ready(); SOUNDS[kind](); } catch { /* sound is optional */ } }
export function tapeTrack() { try { ready(); return tape.stream.getAudioTracks()[0]; } catch { return null; } }
export const audioClock = () => ac?.currentTime ?? 0;
