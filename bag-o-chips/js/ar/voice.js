// The packet's recorded lines and songs. Files and lengths come from assets/voice, made by tools/voice/make.py.
import { decode, playBuffer } from '../sound.js';

const DIR = new URL('../../assets/voice/', import.meta.url), lists = {}, clips = new Map(); let now = null, song = null;
const get = async (file) => { const r = await fetch(new URL(file, DIR)); if (!r.ok) throw new Error(`${file} ${r.status}`); return r; };

async function clip(key, file) {
  if (clips.has(key)) return;
  const buffer = await decode(await (await get(file)).arrayBuffer()), d = buffer.getChannelData(0), step = Math.floor(buffer.sampleRate / 25), loud = [];
  for (let i = 0; i < d.length; i += step) { let s = 0; const e = Math.min(d.length, i + step); for (let j = i; j < e; j++) s += d[j] * d[j]; loud.push(Math.sqrt(s / (e - i))); }
  clips.set(key, { buffer, loud });
}
// { line: seconds } for one act, or {} when there are no recordings.
export async function lengths(id) {
  try { lists[id] ||= await (await get(`${id}.json`)).json(); return Object.fromEntries(Object.entries(lists[id]).map(([t, v]) => [t, v.seconds])); } catch { return {}; }
}
export const fetchLines = (id, texts) => Promise.allSettled(texts.filter((t) => lists[id]?.[t]).map((t) => clip(t, lists[id][t].file)));
export const fetchSong = (file) => clip(file, file).catch(() => {});

// Speaks a line. Returns { open } telling whether the mouth is open right now, or null if there is no recording that fits.
export function say(text, room = Infinity) {
  now?.stop(); now = null; const c = clips.get(text); if (!c || c.buffer.duration > room + 0.2) return null;
  const p = playBuffer(c.buffer, 1.25); if (!p) return null;
  song?.level(0.32); now = p; p.onend(() => { if (now === p) { now = null; song?.level(0.6); } });
  return { seconds: c.buffer.duration, open: () => (c.loud[Math.floor(p.time() * 25)] || 0) > 0.05 };
}
export function sing(file) { stopSong(); const c = clips.get(file); song = c ? playBuffer(c.buffer, 0.6, true) : null; return song; }
export function stopSong() { song?.stop(); song = null; }
export function hush() { now?.stop(); now = null; stopSong(); }
