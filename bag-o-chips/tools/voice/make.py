"""Makes the packet's voice and the dance track. Only needed when lines change.

  pip install kokoro-onnx soundfile numpy      (and ffmpeg on the PATH)
  python make.py --model kokoro.onnx --voices voices.bin [--only dance]

lines.json pairs each on-screen line with how it is spoken. A line without a recording falls back to cartoon babble.
To use a real person instead, replace a file in assets/voice and keep its name.
Voice model: Kokoro-82M, Apache 2.0. The music is original and generated here.
"""
import argparse, json, subprocess, zlib
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent; OUT = HERE.parent.parent / 'assets' / 'voice'; SR = 24000
# pitch: semitones up (also shrinks the mouth, so it sounds small and cartoony). act: how far the tune of the speech is stretched.
# tempo: final speed, so a squeaky voice does not also become a rushed one.
CAST = {
    'roast': dict(pitch=3.8, speed=0.84, act=0.7, flick=2, tempo=1.07),
    'rona': dict(pitch=4.2, speed=0.8, act=0.8, flick=-3, sob=True, tempo=1.0),
    'aalsi': dict(pitch=0.5, speed=0.8, act=0.4, flick=-3, yawn=True, tempo=1.04),
    'dance': dict(pitch=4, speed=0.9, act=0.6, flick=2, tempo=0.96),
    'raja': dict(pitch=-1, speed=0.92, act=0.7, flick=-1.5, hall=True, tempo=1.04),
    'gold': dict(pitch=4.8, speed=0.8, act=0.7, flick=3, shine=True, tempo=0.92),
}

def smooth(x, n): return np.convolve(np.pad(x, n // 2, 'edge'), np.ones(n) / n, 'valid')[:len(x)]

def tune(x):
    """Pitch of the speech every 10 ms in semitones around its middle, and loudness."""
    hop, win = SR // 100, SR // 25; n = max(1, (len(x) - win) // hop); st = np.full(n, np.nan); loud = np.zeros(n)
    for i in range(n):
        f = x[i * hop:i * hop + win]; f = f - f.mean(); loud[i] = np.sqrt((f ** 2).mean())
        s = np.fft.rfft(f * np.hanning(win), win * 2); a = np.fft.irfft(s * s.conj()); lo, hi = SR // 420, SR // 70; k = lo + a[lo:hi].argmax()
        if loud[i] > 0.012 and a[k] > 0.35 * a[0]: st[i] = 12 * np.log2(SR / k / 100)
    ok = ~np.isnan(st); mid = np.median(st[ok]) if ok.any() else 0
    st = np.interp(np.arange(n), np.flatnonzero(ok), st[ok]) - mid if ok.sum() > 3 else np.zeros(n)
    return smooth(np.clip(st, -7, 7), 9), loud

def warp(x, semis):
    """Speed the tape up and down so pitch follows semis (one value per 10 ms)."""
    rate = 2 ** (np.interp(np.arange(len(x)), np.arange(len(semis)) * SR // 100, semis) / 12); t = np.concatenate([[0], np.cumsum(1 / rate)])
    return np.interp(np.arange(int(t[-1])), t[:-1], x)

def act(x, c, seed):
    r = np.random.default_rng(seed); st, loud = tune(x); n = len(st); extra = np.zeros(n); talk = smooth((loud > 0.02).astype(float), 7) > 0.3
    edges = np.flatnonzero(np.diff(np.concatenate([[0], talk.astype(int), [0]])))
    for a, b in zip(edges[::2], edges[1::2]):                      # each phrase starts somewhere new and ends with a flick
        k = np.linspace(0, 1, b - a); extra[a:b] = r.uniform(-1, 1.6) + np.sin(k * np.pi) * r.uniform(0.3, 1.6) + c['flick'] * np.clip((k - 0.72) / 0.28, 0, 1) ** 1.5
    t = np.arange(n) / 100
    if c.get('sob'): extra += np.sin(t * 2 * np.pi * 6.5) * 0.7 * (0.4 + 0.6 * np.linspace(0, 1, n))
    if c.get('yawn'): extra += np.sin(t * 2 * np.pi * 0.45) * 1.2
    if c.get('hall'): extra += np.sin(t * 2 * np.pi * 5) * 0.25
    y = warp(x, c['pitch'] + st * c['act'] + smooth(extra, 5))
    if c.get('sob'): y = y * (1 - 0.16 * (0.5 + 0.5 * np.sin(np.arange(len(y)) / SR * 2 * np.pi * 8)))
    if c.get('sob'): y = np.concatenate([y, sniff(r)])
    if c.get('yawn'): y = np.concatenate([sigh(r), y])
    if c.get('hall'): y = echo(y, [(0.09, 0.14), (0.19, 0.1), (0.31, 0.06)], 0.35)
    if c.get('shine'): y = echo(y, [(0.12, 0.08), (0.24, 0.05)], 0.25)
    y = y / (np.sqrt((y[np.abs(y) > 0.01] ** 2).mean()) + 1e-6) * 0.2; y = np.tanh(y * 1.25)
    return y / max(1, np.abs(y).max() / 0.92)

def band(x, lo, hi):
    f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(f * np.exp(-((w - (lo + hi) / 2) / (hi - lo)) ** 2 * 2), len(x))
def sniff(r):
    out = [np.zeros(SR // 12)]
    for d in (0.13, 0.2): n = int(SR * d); out += [band(r.normal(size=n), 1200, 3800) * np.linspace(0, 1, n) ** 2 * 0.35, np.zeros(SR // 25)]
    return np.concatenate(out)
def sigh(r): n = int(SR * 0.38); return band(r.normal(size=n), 300, 1500) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.22
def echo(x, taps, tail):
    y = np.concatenate([x, np.zeros(int(SR * tail))]); z = y.copy()
    for d, g in taps: k = int(d * SR); z[k:] += g * y[:-k]
    return z
def trim(x):
    e = np.flatnonzero(np.abs(x) > 0.012); return x[max(0, e[0] - 240):e[-1] + 900] if len(e) else x
def stretch(x, k):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={k}', '-f', 'f32le', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True); return np.frombuffer(p.stdout, '<f4').astype(float)
def chant(parts):
    """Puts each phrase on a beat (0.5 s) so the line can be sung over the track."""
    out = []
    for i, p in enumerate(parts): out.append(p if i == len(parts) - 1 else np.concatenate([p, np.zeros(-len(p) % (SR // 2))]))
    return np.concatenate(out)
def save(x, path, rate='56k'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', rate, str(path)], input=x.astype('<f4').tobytes(), check=True)

# ---------- the dance track: eight bars at 120 beats a minute ----------
def music(plain):
    beat = SR // 2; total = beat * 32; mix = np.zeros(total + SR * 2); r = np.random.default_rng(7)
    def put(x, at, g=1.0): i = int(at * beat); e = min(len(mix), i + len(x)); mix[i:e] += x[:e - i] * g
    def t(d): return np.arange(int(SR * d)) / SR
    k = t(0.34); dagga = np.sin(2 * np.pi * (62 * k + 3.2 * (1 - np.exp(-k * 28)))) * np.exp(-k * 9) + band(r.normal(size=len(k)), 100, 900) * np.exp(-k * 60) * 0.7
    k = t(0.11); tilli = (np.sin(2 * np.pi * 410 * k) * 0.5 + band(r.normal(size=len(k)), 1500, 5000) * 1.6) * np.exp(-k * 42)
    k = t(0.18); clap = band(r.normal(size=len(k)), 900, 2600) * (np.exp(-k * 28) + (k > 0.018) * np.exp(-np.abs(k - 0.018) * 70)) * 1.3
    k = t(0.05); hat = band(r.normal(size=len(k)), 7000, 11000) * np.exp(-k * 90)
    def pluck(f, d=0.42):                                         # one-string tumbi twang
        n = int(SR / f); b = r.uniform(-1, 1, n); out = np.zeros(int(SR * d))
        for i in range(0, len(out), n): out[i:i + n] = b[:len(out[i:i + n])]; b = 0.5 * (b + np.roll(b, 1)) * 0.985
        return np.tanh(out * 2.2) * np.exp(-t(d)[:len(out)] * 5)
    def bass(f, d=0.36): k = t(d); return np.tanh(2.2 * np.sin(2 * np.pi * f * k)) * np.minimum(1, k * 200) * np.exp(-k * 6)
    D = 293.66; note = lambda s: D * 2 ** (s / 12); riffs = [[0, 0, 3, 0, 5, 3, 1, 0], [0, 0, 3, 5, 7, 5, 3, 1], [7, 7, 8, 7, 5, 3, 5, 3], [5, 3, 1, 3, 1, 0, -2, 0]]; roots = [0, 0, 5, -2]
    sw = 0.63                                                     # the bhangra lilt: off-beats arrive late
    for bar in range(8):
        for q in range(4):
            b = bar * 4 + q; put(dagga, b, 0.95 if q % 2 == 0 else 0.35); put(tilli, b, 0.4); put(tilli, b + sw, 0.6)
            if q in (1, 3): put(dagga, b + sw, 0.75); put(clap, b, 0.5)
            if q == 2 and bar % 2: put(tilli, b + 0.33, 0.5); put(tilli, b + 0.83, 0.5)
            put(hat, b + sw, 0.35); put(bass(note(roots[bar % 4]) / 4), b, 0.5); put(bass(note(roots[bar % 4]) / 4), b + sw, 0.32)
            for h in (0, 1): put(pluck(note(riffs[bar % 4][q * 2 + h])), b + h * sw, 0.5)
    crowd = {}
    for name, text in dict(hoy='होय!', balle='बल्ले बल्ले!', oye='ओए होए!').items():
        layers = [trim(warp(plain(text, v, 1.0), np.full(400, p))) for v, p in (('hm_omega', 0), ('hm_psi', 2.5), ('hf_alpha', 1), ('hf_beta', 4))]
        z = np.zeros(max(map(len, layers)) + 900)
        for i, l in enumerate(layers): z[i * 220:i * 220 + len(l)] += l
        crowd[name] = np.tanh(z * 1.1)
    for bar, name in ((0, 'hoy'), (1, 'balle'), (3, 'hoy'), (5, 'oye'), (7, 'balle')): put(crowd[name], bar * 4 + (3 if name == 'hoy' else 2), 0.42)
    mix[:SR * 2] += mix[total:total + SR * 2]; mix = np.tanh(mix[:total] * 0.75); return mix / np.abs(mix).max() * 0.85

def main():
    a = argparse.ArgumentParser(); a.add_argument('--model', required=True); a.add_argument('--voices', required=True); a.add_argument('--only'); a.add_argument('--base', default='hm_omega'); a.add_argument('--cache', help='folder that keeps the plain speech, so changing CAST is quick'); o = a.parse_args()
    from kokoro_onnx import Kokoro
    k = Kokoro(o.model, o.voices); say = lambda text, voice, speed: np.asarray(k.create(text, voice=voice, speed=speed, lang='hi')[0], dtype=float)
    def plain(text, voice, speed):
        f = Path(o.cache) / f'{zlib.crc32(repr((text, voice, speed)).encode()):08x}.npy' if o.cache else None
        if f and f.exists(): return np.load(f)
        x = trim(say(text, voice, speed))
        if f: np.save(f, x)
        return x
    OUT.mkdir(parents=True, exist_ok=True)
    for who, lines in json.loads((HERE / 'lines.json').read_text('utf-8')).items():
        if o.only and who != o.only: continue
        listing = OUT / f'{who}.json'; old = json.loads(listing.read_text('utf-8')) if listing.exists() else {}; made = {}
        for t, v in old.items():
            if t not in lines: (OUT / v['file']).unlink(missing_ok=True)
        for text, spoken in lines.items():
            c = CAST[who]; seed = zlib.crc32(text.encode()); sung = spoken.startswith('*'); phrases = [s.strip() + '!' for s in spoken[1:].split('!') if s.strip()] if sung else [spoken]
            parts = [stretch(act(plain(s, o.base, c['speed']), c, seed + i), c['tempo']) for i, s in enumerate(phrases)]; y = chant([trim(q) for q in parts]) if sung else parts[0]; name = f'{who}-{zlib.crc32(text.encode()):08x}.mp3'
            save(y, OUT / name); made[text] = dict(file=name, seconds=round(len(y) / SR, 2))
        listing.write_text(json.dumps(made, ensure_ascii=False, indent=1), 'utf-8')
    if not o.only or o.only == 'dance': save(music(plain), OUT / 'dance-track.mp3', '96k')
if __name__ == '__main__': main()
