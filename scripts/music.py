# Original score + sound effects, synthesised from scratch (numpy/scipy only).
import json, numpy as np, os
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
here = os.path.dirname(os.path.abspath(__file__)); ev = json.load(open(here + '/../audio/events.json'))
SR = 48000; DUR = ev['duration']; N = int(SR * DUR); B = 60 / ev['bpm']; rs = np.random.RandomState(7)
bus = {k: np.zeros((N + SR * 3, 2)) for k in ('dry', 'wet', 'sfx')}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(x, t, g=1.0, pan=0.0, wet=0.25, b='dry'):
    i = max(0, int(t * SR)); x = x[:len(bus[b]) - i]; L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); s = np.stack([x * L, x * R], 1) * g * 1.414
    bus[b][i:i + len(x)] += s; bus['wet'][i:i + len(x)] += s * wet
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
def pluck(m, d=0.6, bright=0.5, damp=0.996, body=True):           # Karplus-Strong string
    f = hz(m); n = int(SR * d); P = SR / f - 0.5; k = int(P); fr = P - k; ex = np.zeros(n); L = min(n, k + 1); e = rs.uniform(-1, 1, L); e = lfilter([bright], [1, -(1 - bright)], e); ex[:L] = e - e.mean()
    a = np.zeros(k + 3); a[0] = 1; g = damp * 0.5; a[k] -= g * (1 - fr); a[k + 1] -= g; a[k + 2] -= g * fr
    y = lfilter([1], a, ex); y *= np.minimum(1, np.linspace(1, 0, n) * 5)
    if body: y = y + 0.5 * filt(y, 180, 420)
    return y / (np.abs(y).max() + 1e-9)
def pizz(m, d=0.42): return pluck(m, d, 0.32, 0.985) * np.exp(-np.arange(int(SR * d)) / SR * 7)
def uke(m, d=0.35): return pluck(m, d, 0.55, 0.993) * np.exp(-np.arange(int(SR * d)) / SR * 6)
def bass(m, d=0.5):
    t = np.arange(int(SR * d)) / SR; f = hz(m); x = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 16)
    return x * np.exp(-t * 4.2) * np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.04) + 0.06 * filt(rs.randn(len(t)), 700, 2500) * np.exp(-t * 90)
def bell(m, d=1.3, dec=4.0):                                          # glockenspiel
    t = np.arange(int(SR * d)) / SR; f = hz(m); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dec * q) for a, r, q in [(1, 1, 1), (.35, 2.756, 2.2), (.16, 5.404, 4)]); return x * np.minimum(1, t / 0.001) * np.minimum(1, (d - t) / 0.05)
def marimba(m, d=0.5):
    t = np.arange(int(SR * d)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .3 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 28) + .08 * filt(rs.randn(len(t)), 400, 3000) * np.exp(-t * 130)) * np.minimum(1, t / 0.0015)
def whistle(notes):                                                   # one legato line with glides, vibrato and breath
    t0, t1 = notes[0][0] * B, (notes[-1][0] + notes[-1][2]) * B + 0.15; n = int((t1 - t0) * SR); t = np.arange(n) / SR + t0; f = np.full(n, hz(notes[0][1])); a = np.zeros(n)
    for b, m, l in notes: i, j = int((b * B - t0) * SR), int(((b + l) * B - t0) * SR); f[i:] = hz(m); s = np.arange(j - i) / SR; a[i:j] = 0.85 + 0.15 * np.exp(-s * 8); a[max(0, j - int(.022 * SR)):j] *= 0.25
    c = np.exp(-1 / (0.011 * SR)); f = np.exp(lfilter([1 - c], [1, -c], np.log(f), zi=[c * np.log(f[0])])[0]); c = np.exp(-1 / (0.010 * SR)); a = lfilter([1 - c], [1, -c], a)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.0065 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, a))) / SR; return t0, a * (np.sin(ph) + 0.10 * np.sin(2 * ph) + 0.03 * np.sin(3 * ph)) + 0.05 * a * filt(rs.randn(n), 1500, 5000)
def noise(d, lo, hi, dec, att=0.001): t = np.arange(int(SR * d)) / SR; return filt(rs.randn(len(t)), lo, hi) * np.exp(-t * dec) * np.minimum(1, t / att)

# ---- bars 1-3: tiptoe pizzicato while the door wakes up
for b, m, g in [(0, 53, .8), (.5, 60, .5), (1, 57, .6), (1.5, 60, .45), (2, 52, .8), (2.5, 60, .5), (3, 55, .6), (3.5, 58, .45), (4, 50, .85), (4.5, 57, .5), (5, 53, .65), (5.5, 57, .5), (6, 46, .9), (6.5, 58, .55), (7, 60, .7), (7.25, 62, .7), (7.5, 64, .8), (7.75, 65, .85)]: put(pizz(m), b * B, .34 * g, -.25, .35); put(pizz(m + 12, .3), b * B, .15 * g, .3, .4)
for b, m in [(0, 29), (2, 28), (4, 26), (6, 34), (7, 36)]: put(bass(m + 12, .45), b * B, .34, 0, .05)
for b in np.arange(1, 8, 1): put(noise(.05, 5000, 11000, 70), (b + .5) * B, .10, .4, .1)
for b, m in [(3, 84), (3.5, 82), (5, 81), (5.5, 77)]: put(marimba(m - 12), b * B, .22, .35, .4)
# ears pop up on beat 8
for i, m in enumerate([77, 81, 84, 89]): put(bell(m + 0), 8 * B + i * .035, .16, .2 + .1 * i, .5)
put(pizz(65, .6), 8 * B, .35, -.1, .3)
# head tilt: a little rising question, then the smile lands on it
for b, m in [(9, 72), (9.25, 74), (9.5, 76)]: put(marimba(m), b * B, .34, .1, .35)
for b, m in [(10.5, 77), (10.625, 81), (10.75, 84)]: put(bell(m), b * B, .15, .2, .5); put(marimba(m - 12), b * B, .25, -.1, .3)
for b, m in [(11, 60), (11.25, 62), (11.5, 64), (11.75, 67)]: put(uke(m), b * B, .34, -.2, .25); put(pizz(m - 12), b * B, .3, .2, .25)
# ---- groove: she's off!
CH = {'F': [60, 65, 69, 72], 'C': [60, 64, 67, 72], 'Dm': [62, 65, 69, 74], 'Bb': [62, 65, 70, 74]}; prog = [(12, 'F', 41, 48), (14, 'C', 40, 43), (16, 'Dm', 38, 45), (18, 'Bb', 46, 41), (20, 'F', 41, 45), (22, 'C', 36, 43)]
for b0, c, r1, r2 in prog:
    put(bass(r1), b0 * B, .42, 0, .04); put(bass(r2), (b0 + 1) * B, .36, 0, .04)
    for off, g, up in [(.5, .8, 0), (1.5, .85, 0), (1.75, .5, 1), (1.0, .28, 0)]:
        for i, m in enumerate(CH[c][::-1] if up else CH[c]): put(uke(m, .26), (b0 + off) * B + i * .009, .17 * g, -.35, .15)
    for off in (0, .5, 1, 1.5): put(marimba(CH[c][int(off * 2) % 4], .3), (b0 + off) * B, .10, .45, .25)
for b in np.arange(12, 24, .25): put(noise(.05, 6000, 14000, 75 if b % .5 else 45, .004), b * B, .055 if b % .5 else .10, .3, .08)
for b in range(13, 24, 2): x = noise(.12, 900, 4500, 38); put(x + np.roll(x, 380) * .6, b * B, .17, -.05, .35)
for b in range(12, 24, 2): t = np.arange(int(.16 * SR)) / SR; put(np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 38)))) * np.exp(-t * 17), b * B, .5, 0, .02)
mel = [(12, 72, .5), (12.5, 77, .5), (13, 81, .75), (13.75, 79, .25), (14, 77, .5), (14.5, 79, .5), (15, 76, .75), (15.75, 72, .25), (16, 74, .5), (16.5, 77, .5), (17, 81, .75), (17.75, 82, .25), (18, 82, .5), (18.5, 86, .5), (19, 84, 1), (20, 81, .5), (20.5, 84, .5), (21, 89, .75), (21.75, 88, .25), (22, 86, .5), (22.5, 84, .5), (23, 79, .5), (23.5, 82, .5), (24, 81, .4)]
t0, w = whistle(mel); put(w, t0, .15, .08, .45)
for b, m, l in mel[11:]: put(bell(m + 0, .7, 6), b * B, .055, .35, .5)
for m in CH['F']: put(uke(m, .5), 24 * B, .2, -.3, .3)
put(bass(41, .6), 24 * B, .42)
# ---- close-up: two curious tilts, a boof, a wink
for b, m in [(25, 60), (25.5, 62)]: put(pizz(m), b * B, .3, -.2, .35)
for b, m in [(26, 76), (26.25, 79)]: put(marimba(m), b * B, .34, -.3, .4); put(bell(m + 12, .8), b * B, .05, -.3, .5)
for b, m in [(27.5, 74), (27.75, 70)]: put(marimba(m), b * B, .34, .3, .4); put(bell(m + 12, .8), b * B, .05, .3, .5)
for i, (b, m) in enumerate([(29, 65), (29.17, 69), (29.33, 72), (29.5, 77), (29.67, 81), (29.83, 84)]): put(pizz(m), b * B, .34, -.3 + .1 * i, .3); put(marimba(m), b * B, .22, .2, .3)
for i, m in enumerate([53, 60, 65, 69, 72, 77]): put(uke(m, 1.1) , 30 * B + i * .016, .24, -.3 + .1 * i, .4)
put(bass(41, .9), 30 * B, .45); put(bell(89, 1.6, 2.8), 30 * B, .17, .25, .6); put(bell(96, 1.4, 3.2), 30 * B + .06, .10, .4, .6)

# ---- sound effects
d0, d1 = ev['door']['start'], ev['door']['end']; t = np.arange(int((d1 - d0) * SR)) / SR; env = np.minimum(1, t / .12) * np.minimum(1, (d1 - d0 - t) / .15); f0 = 57 * (1 + .04 * np.minimum(1, t / .4)); ph = 2 * np.pi * np.cumsum(f0) / SR
hum = sum(np.sin(ph * k + k) / k for k in range(1, 12)); hum = filt(hum, 70, 650) * (1 + .18 * np.sin(2 * np.pi * 14 * t)) + .5 * filt(rs.randn(len(t)), 250, 1400) * (.6 + .4 * np.sin(2 * np.pi * 9.5 * t)); put(hum * env, d0, .040, .05, .35, 'sfx')
for x in np.arange(d0 + .1, d1, .135): put(noise(.05, 1200, 5200, 90), x + rs.uniform(-.012, .012), .045 * rs.uniform(.5, 1), rs.uniform(-.3, .3), .5, 'sfx')
def thunk(g, t, f): s = np.arange(int(.3 * SR)) / SR; put(np.sin(2 * np.pi * f * s) * np.exp(-s * 20) + .5 * noise(.3, 200, 1800, 32), t, g, 0, .5, 'sfx')
thunk(.30, d0, 82); thunk(.24, d1, 70)
for i, s in enumerate(ev['steps']):                                   # paws on concrete, tag jingling
    pan = -.15 if s['foot'][1] == 'L' else .15; x = noise(.05, 300, 2200, 95) + .5 * noise(.05, 2500, 7000, 260); put(x, s['t'], .085 * rs.uniform(.75, 1.1), pan, .3, 'sfx')
    if s['foot'][0] == 'F':
        for f in (5230, 7110, 8870): q = np.arange(int(.16 * SR)) / SR; put(np.sin(2 * np.pi * f * rs.uniform(.99, 1.01) * q) * np.exp(-q * 34), s['t'] + rs.uniform(0, .03), .0085, .1, .4, 'sfx')
# "boof": pitch-dropping buzz through dog-sized formants
q = np.arange(int(.20 * SR)) / SR; f = 175 + 235 * np.exp(-((q - .035) / .045) ** 2); p = np.cumsum(f) / SR; src = (2 * (p % 1) - 1) + .55 * rs.randn(len(q)); out = 0
for fc, bw, g in ((560, 170, 1.0), (1180, 260, .75), (2500, 500, .28)): out = out + g * sosfilt(butter(1, [fc - bw / 2, fc + bw / 2], 'bp', fs=SR, output='sos'), src)
put(out / np.abs(out).max() * np.minimum(1, q / .010) * np.exp(-np.maximum(0, q - .05) * 24) * np.minimum(1, (.20 - q) / .03), 28.5 * B - .02, .42, 0, .35, 'sfx')
air = filt(rs.randn(N), 120, 700); put(air * (1 + .4 * np.sin(np.arange(N) / SR * .9)), 0, .006, 0, 0, 'sfx')

# ---- room, mix, limit
n = int(1.3 * SR); e = np.exp(-np.arange(n) / SR * 5.2); ir = np.stack([filt(rs.randn(n), 250, 5500) * e, filt(rs.randn(n), 250, 5500) * e], 1); ir /= np.sqrt((ir ** 2).sum(0)); wet = np.stack([fftconvolve(bus['wet'][:, c], ir[:, c])[:N] for c in (0, 1)], 1)
mix = bus['dry'][:N] + bus['sfx'][:N] + .55 * wet; mix = np.stack([filt(mix[:, c], 32) for c in (0, 1)], 1); mix *= 1.0 / np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix * .9) * .68
f = np.ones(N); k = int(.35 * SR); f[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; f[:200] = np.linspace(0, 1, 200); mix *= f[:, None]
wavfile.write(here + '/../audio/soundtrack.wav', SR, (mix * 32767).astype(np.int16)); r = [20 * np.log10(np.sqrt((mix[i:i + SR // 2] ** 2).mean()) + 1e-9) for i in range(0, N, SR // 2)]; print('peak %.2f' % np.abs(mix).max(), 'rms dB', np.round(r, 1))
