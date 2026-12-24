# The little band and the noises of the second scene, synthesised from scratch (numpy/scipy only). Pizzicato, ukulele, bass, bells, marimba and whistle are those of the
# first film (scripts/music.py keeps its own copy, because that soundtrack is approved); new are the reed, which is Koba's voice in the music, and the dogs' own noises.
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; rs = np.random.RandomState(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
secs = lambda d: np.arange(int(SR * d)) / SR

class Mix:
    def __init__(self, duration): self.N = int(SR * duration); self.bus = {k: np.zeros((self.N + SR * 3, 2)) for k in ('dry', 'wet', 'sfx')}
    def put(self, x, t, g=1.0, pan=0.0, wet=0.25, b='dry'):
        i = max(0, int(t * SR)); x = x[:max(0, len(self.bus[b]) - i)]; L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); s = np.stack([x * L, x * R], 1) * g * 1.414
        self.bus[b][i:i + len(x)] += s; self.bus['wet'][i:i + len(x)] += s * wet
    def write(self, path, fade_out=.35):                              # room, mix, limit: as in the first film
        N = self.N; n = int(1.3 * SR); e = np.exp(-np.arange(n) / SR * 5.2); ir = np.stack([filt(rs.randn(n), 250, 5500) * e, filt(rs.randn(n), 250, 5500) * e], 1); ir /= np.sqrt((ir ** 2).sum(0))
        wet = np.stack([fftconvolve(self.bus['wet'][:, c], ir[:, c])[:N] for c in (0, 1)], 1); mix = self.bus['dry'][:N] + self.bus['sfx'][:N] + .55 * wet; mix = np.stack([filt(mix[:, c], 32) for c in (0, 1)], 1)
        mix *= 1.0 / np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix * .9) * .68; f = np.ones(N); k = int(fade_out * SR); f[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; f[:200] = np.linspace(0, 1, 200); mix *= f[:, None]
        wavfile.write(path, SR, (mix * 32767).astype(np.int16)); return mix

def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x)
    return x
def noise(d, lo, hi, dec, att=0.001): t = secs(d); return filt(rs.randn(len(t)), lo, hi) * np.exp(-t * dec) * np.minimum(1, t / att)
def smooth(x, s, first=None): c = np.exp(-1 / (s * SR)); return lfilter([1 - c], [1, -c], x, zi=[c * (x[0] if first is None else first)])[0]

def pluck(m, d=0.6, bright=0.5, damp=0.996, body=True):               # Karplus-Strong string
    f = hz(m); n = int(SR * d); P = SR / f - 0.5; k = int(P); fr = P - k; ex = np.zeros(n); L = min(n, k + 1); e = rs.uniform(-1, 1, L); e = lfilter([bright], [1, -(1 - bright)], e); ex[:L] = e - e.mean()
    a = np.zeros(k + 3); a[0] = 1; g = damp * 0.5; a[k] -= g * (1 - fr); a[k + 1] -= g; a[k + 2] -= g * fr
    y = lfilter([1], a, ex); y *= np.minimum(1, np.linspace(1, 0, n) * 5)
    if body: y = y + 0.5 * filt(y, 180, 420)
    return y / (np.abs(y).max() + 1e-9)
def pizz(m, d=0.42): return pluck(m, d, 0.32, 0.985) * np.exp(-secs(d) * 7)
def uke(m, d=0.35): return pluck(m, d, 0.55, 0.993) * np.exp(-secs(d) * 6)
def bass(m, d=0.5, bend=0.0):
    t = secs(d); f = hz(m) * (1 + bend * np.exp(-t * 14)); p = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(p) + 0.45 * np.sin(2 * p) * np.exp(-t * 9) + 0.2 * np.sin(3 * p) * np.exp(-t * 16)
    return x * np.exp(-t * 4.2) * np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.04) + 0.06 * filt(rs.randn(len(t)), 700, 2500) * np.exp(-t * 90)
def bell(m, d=1.3, dec=4.0):                                          # glockenspiel
    t = secs(d); f = hz(m); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dec * q) for a, r, q in [(1, 1, 1), (.35, 2.756, 2.2), (.16, 5.404, 4)]); return x * np.minimum(1, t / 0.001) * np.minimum(1, (d - t) / 0.05)
def marimba(m, d=0.5):
    t = secs(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .3 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 28) + .08 * filt(rs.randn(len(t)), 400, 3000) * np.exp(-t * 130)) * np.minimum(1, t / 0.0015)
def line(notes, B, gap=.022, glide=.011):                             # notes [(beat, pitch, length)] as one legato line: start, time, pitch in Hz, loudness
    t0, t1 = notes[0][0] * B, (notes[-1][0] + notes[-1][2]) * B + 0.15; n = int((t1 - t0) * SR); t = np.arange(n) / SR + t0; f = np.full(n, hz(notes[0][1])); a = np.zeros(n)
    for b, m, l in notes: i, j = int((b * B - t0) * SR), int(((b + l) * B - t0) * SR); f[i:] = hz(m); s = np.arange(j - i) / SR; a[i:j] = 0.85 + 0.15 * np.exp(-s * 8); a[max(0, j - int(gap * SR)):j] *= 0.25
    return t0, t, np.exp(smooth(np.log(f), glide)), smooth(a, .010, 0)
def whistle(notes, B):                                                # Prana's voice in the music: somebody whistling
    t0, t, f, a = line(notes, B); ph = 2 * np.pi * np.cumsum(f * (1 + 0.0065 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, a))) / SR; return t0, a * (np.sin(ph) + 0.10 * np.sin(2 * ph) + 0.03 * np.sin(3 * ph)) + 0.05 * a * filt(rs.randn(len(t)), 1500, 5000)
def reed(notes, B, gap=.030):                                         # Koba's voice: a small clarinet, hollow and a bit cheeky
    t0, t, f, a = line(notes, B, gap, .007); a = a * (1 + .10 * np.sin(2 * np.pi * 5.1 * t) * smooth(np.minimum(1, a), .12, 0)); ph = 2 * np.pi * np.cumsum(f * (1 + 0.0030 * np.sin(2 * np.pi * 5.1 * t))) / SR; x = 0
    for k, g in enumerate([1, .05, .62, .08, .36, .07, .20, .05, .12, .03, .07], 1): x = x + g / (1 + (f * k / 2600) ** 4) * np.sin(ph * k) * np.minimum(1, a + .2) ** (k * .16) # softer notes are darker
    return t0, .72 * a * x + .030 * a * filt(rs.randn(len(t)), 900, 4200)
def slide(m0, m1, d, dec=3.0): t = secs(d); f = hz(m0 + (m1 - m0) * (t / d) ** 1.3); p = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(p) + .12 * np.sin(2 * p)) * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .02) * np.exp(-t * dec)

# drums
def kick(): t = secs(.16); return np.sin(2 * np.pi * (52 * t + 3.2 * (1 - np.exp(-t * 38)))) * np.exp(-t * 17)
def clap(): x = noise(.12, 900, 4500, 38); return x + np.roll(x, 380) * .6
def shaker(long=False): return noise(.05, 6000, 14000, 45 if long else 75, .004)
def brush(d=.07): return noise(d, 1500, 9000, 34, .003)
def swell(d): t = secs(d); return filt(rs.randn(len(t)), 3500, 12000) * (t / d) ** 2.6 * np.minimum(1, (d - t) / .015)

# the garage and the dogs
def thunk(f): t = secs(.3); return np.sin(2 * np.pi * f * t) * np.exp(-t * 20) + .5 * noise(.3, 200, 1800, 32)
def motor(d):                                                         # the door opener
    t = secs(d); env = np.minimum(1, t / .12) * np.minimum(1, (d - t) / .15); ph = 2 * np.pi * np.cumsum(57 * (1 + .04 * np.minimum(1, t / .4))) / SR; hum = sum(np.sin(ph * k + k) / k for k in range(1, 12))
    return (filt(hum, 70, 650) * (1 + .18 * np.sin(2 * np.pi * 14 * t)) + .5 * filt(rs.randn(len(t)), 250, 1400) * (.6 + .4 * np.sin(2 * np.pi * 9.5 * t))) * env
def paw(): return noise(.05, 300, 2200, 95) + .5 * noise(.05, 2500, 7000, 260)
def tag(f): t = secs(.16); return np.sin(2 * np.pi * f * rs.uniform(.99, 1.01) * t) * np.exp(-t * 34)
def boof(size=1.0):                                                   # pitch-dropping buzz through dog-sized formants; size > 1: a bigger chest
    t = secs(.20); f = (175 + 235 * np.exp(-((t - .035) / .045) ** 2)) / size; p = np.cumsum(f) / SR; src = (2 * (p % 1) - 1) + .55 * rs.randn(len(t)); out = 0
    for fc, bw, g in ((560, 170, 1.0), (1180, 260, .75), (2500, 500, .28)): fc /= size ** .7; out = out + g * sosfilt(butter(1, [fc - bw / 2, fc + bw / 2], 'bp', fs=SR, output='sos'), src)
    return out / np.abs(out).max() * np.minimum(1, t / .010) * np.exp(-np.maximum(0, t - .05) * 24) * np.minimum(1, (.20 - t) / .03)
def sniff(): d = rs.uniform(.075, .10); t = secs(d); return filt(rs.randn(len(t)), 1300, 6200) * np.sin(np.pi * np.minimum(1, t / d) ** .6) ** 1.5
def slurp():                                                          # a lick: a wet little sweep
    t = secs(.17); x = rs.randn(len(t)); out = np.zeros(len(t)); y1 = y2 = 0.0; r = .982
    for i in range(len(t)): f = 520 + 1900 * (t[i] / .17) ** 1.6; y = x[i] + 2 * r * np.cos(2 * np.pi * f / SR) * y1 - r * r * y2; y2, y1 = y1, y; out[i] = y
    return out / np.abs(out).max() * np.sin(np.pi * t / .17) ** .8 * (.75 + .25 * np.sin(2 * np.pi * 38 * t))
