import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENCOUNTERS, choose, odds, script } from '../js/ar/encounters.js';

test('chances add up to one and the last act is left out', () => {
  for (const h of [[], ['roast'], ['roast', 'rona', 'aalsi'], ['gone']]) {
    const o = odds(h); assert.ok(Math.abs(o.reduce((a, b) => a + b.chance, 0) - 1) < 1e-9);
    assert.ok(!o.some((x) => x.encounter.id === h[0]));
  }
});
test('first visit: commons 20%, Maharaja 15%, Golden Packet 5%', () => {
  assert.deepEqual(Object.fromEntries(odds([]).map((x) => [x.encounter.id, Math.round(x.chance * 100)])), { roast: 20, rona: 20, aalsi: 20, dance: 20, raja: 15, gold: 5 });
});
test('older acts are half as likely', () => {
  const c = Object.fromEntries(odds(['roast', 'rona']).map((x) => [x.encounter.id, x.chance]));
  assert.ok(Math.abs(c.rona - c.dance / 2) < 1e-9);
});
test('20,000 visits: never twice in a row, every act turns up fairly', () => {
  let h = []; const n = {};
  for (let i = 0; i < 20000; i++) { const e = choose(h); assert.notEqual(e.id, h[0]); n[e.id] = (n[e.id] || 0) + 1; h = [e.id, ...h].slice(0, 3); }
  const share = (id) => n[id] / 20000;
  for (const e of ENCOUNTERS.filter((x) => x.tier === 'common')) assert.ok(share(e.id) > 0.17 && share(e.id) < 0.22, `${e.id} ${share(e.id)}`);
  assert.ok(share('raja') > 0.13 && share('raja') < 0.19, `raja ${share('raja')}`); assert.ok(share('gold') > 0.04 && share('gold') < 0.075, `gold ${share('gold')}`);
});
test('weights are respected, and a single act still works', () => {
  const list = [{ id: 'a', on: true, weight: 95 }, { id: 'b', on: true, weight: 5 }, { id: 'c', on: false, weight: 50 }];
  let b = 0; for (let i = 0; i < 20000; i++) if (choose([], Math.random, list).id === 'b') b++;
  assert.ok(Math.abs(b / 20000 - 0.05) < 0.01);
  assert.equal(choose(['a'], Math.random, [list[0]]).id, 'a');
});
test('every line has a recording, and spoken acts stay short', () => {
  const dir = new URL('../assets/voice/', import.meta.url);
  for (const e of ENCOUNTERS) {
    const made = JSON.parse(readFileSync(new URL(`${e.id}.json`, dir), 'utf8')), secs = {};
    for (const t of [...e.opening, ...e.middle, ...e.punch, ...e.taps]) { assert.ok(made[t], `${e.id}: ${t}`); assert.ok(existsSync(new URL(made[t].file, dir))); secs[t] = made[t].seconds; }
    if (e.song) assert.ok(existsSync(new URL(e.song, dir)));
    for (let i = 0; i < 300; i++) { const s = script(e, Math.random, secs); assert.ok(s.end >= 9 && s.end <= 18.5, `${e.id} ${s.end}`); s.lines.forEach((l, k) => assert.ok(!k || l.at >= s.lines[k - 1].at + s.lines[k - 1].dur)); }
  }
});
test('every act lasts 12 to 18 seconds and never repeats a line', () => {
  for (const e of ENCOUNTERS) for (let i = 0; i < 300; i++) {
    const s = script(e); assert.ok(s.end >= 11.5 && s.end <= 17.5, `${e.id} ${s.end}`);
    assert.equal(new Set(s.lines.map((l) => l.text)).size, 4);
  }
});
