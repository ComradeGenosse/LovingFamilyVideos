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

# ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# Nara, the long-haired one. Her voice in the music is a cello, her hair is a harp. Nothing above this line knows about it, and nothing here draws a random number when it is loaded,
# so the two approved soundtracks come out the same to the last bit.
from scipy.special import jv
def phrase(notes, B, seed=5, lead=.25, tail=.9, slur=.034, swing=.17):  # notes [(beat, pitch, length, loudness, how)]. In how: '~' on the same bow or breath as the note before, '/' slide into it, 'o' head thrown back; '' a new stroke
    r = np.random.RandomState(seed); T0, T1 = notes[0][0] * B - lead, (notes[-1][0] + notes[-1][2]) * B + tail; n = int((T1 - T0) * SR); t = np.arange(n) / SR + T0; m = np.full(n, float(notes[0][1])); on = []; long = np.zeros(n)
    turn = lambda a, b: .5 - .5 * np.cos(np.pi * np.clip((t - a) / (b - a), 0, 1))
    for i, (b, p, l, g, how) in enumerate(notes):
        a, e = b * B, (b + l) * B
        if i: d = p - notes[i - 1][1]; w = min(.21, .085 + .012 * abs(d)); c = a - .017 - .004 * max(0, 60 - p) / 12; m += d * (turn(c - w * .85, c + w * .15) if '/' in how else turn(c - slur / 2, c + slur / 2))      # a new pitch has arrived on the beat, low strings need a little longer
        if '~' in how: on[-1][1] = e; on[-1][2].append((a, g))
        else: on.append([a, e, [(a, g)]])
        if l * B > .42 and 'o' not in how: k = (t > a) & (t < e); long[k] = np.clip((t[k] - a - swing) / .36, 0, 1)      # the vibrato takes its time
    return r, T0, t, m, on, long
def throw(t, a, e, fall=3.0, low=12, up=.30, droop=(.74, 1)):              # head back: where the pitch is on the way (half tones off the note), how open the mouth is, how much it wobbles. droop: the parts of the howl between which the pitch sinks
    u = t - a; d = e - a; x = np.clip((u - .09) / up, 0, 1); top = .09 + up
    return -low * (1 - (.5 - .5 * np.cos(np.pi * x)) ** .8) - fall * np.clip((u - d * droop[0]) / (d * (droop[1] - droop[0])), 0, 1) ** 1.5 + .35 * np.exp(-((u - top - .03) / .05) ** 2), np.clip(u / .3, 0, 1), np.clip((u - top) / .25, 0, 1) * (1.9 - .7 * np.clip((u - d * .5) / (d * .4), 0, 1))
def wander(r, n, f): x = r.randn(n + SR); c = np.exp(-2 * np.pi * f / SR); x = lfilter([1 - c], [1, -c], lfilter([1 - c], [1, -c], x))[SR:]; return x / x.std()    # slow and never the same twice: a hand is not a machine
def slow(x, f): return smooth(smooth(x, 1 / (2 * np.pi * f), 0), 1 / (2 * np.pi * f), 0)

def bowed(P, be, vb, F, rough, shade, twist=.3, stick=.8, slip=.3, v0=.1):  # one string under a bow. Two waves run along it, to the finger and to the bridge and back; the hair of the bow holds the string and lets it slip once in every period
    n = len(P); X = [0.0] * n; A = [0.0] * (n + 4); C = [0.0] * (n + 4); Y = (1 + twist) / 1.1; d1 = P * (1 - be) - 1; d2 = P * be - 1; k1 = np.floor(d1).astype(int); k2 = np.floor(d2).astype(int); f = d1 - k1; g = (d2 - k2).tolist()
    q0, q1, q2, q3 = [q.tolist() for q in (-f * (f - 1) * (f - 2) / 6, (f + 1) * (f - 1) * (f - 2) / 2, -(f + 1) * f * (f - 2) / 2, (f + 1) * f * (f - 1) / 6)]; k1 = k1.tolist(); k2 = k2.tolist(); cn = (.22 * shade).tolist(); cb = (.16 * shade).tolist()
    lo = (F * (1 + rough) * slip * Y).tolist(); hi = (F * (1 + rough) * (stick - slip) * Y).tolist(); vb = vb.tolist(); held = True; a1 = a2 = b1 = b2 = sa = sb = st = 0.0; W = 1 / (1 + twist)
    for i in range(n):
        j = i - k2[i]; y = C[j] + g[i] * (C[j - 1] - C[j]) if j > 0 else 0.0; c = cb[i]; b = b1 + c * (y + b2 - 2 * b1); b2 = b1; b1 = y; sb += .002 * (b - sb); b = -.985 * b - .015 * sb       # back from the bridge
        j = i - k1[i]; y = q0[i] * A[j + 1] + q1[i] * A[j] + q2[i] * A[j - 1] + q3[i] * A[j - 2] if j > 1 else 0.0; c = cn[i]; a = a1 + c * (y + a2 - 2 * a1); a2 = a1; a1 = y; sa += .002 * (a - sa); a = -.985 * a - .015 * sa   # back from the finger
        D = vb[i] - a - b + st; s = 1.0
        if D < 0: s = -1.0; D = -D
        l = lo[i]; m = l + hi[i]; q = D - v0 - l; r = q * q + 4 * v0 * (D - m)                                                  # does the bow still hold the string, or does it slip?
        if D > m or (not held and q > 0 and r >= 0): D -= (q + r ** .5) / 2; held = False
        else: held = True
        h = s * D * W; st += .007 * (twist * h - st); A[i] = b + h; C[i] = X[i] = a + h
    return np.array(X)
def wood(seed=174, d=.30):                                            # the body of a cello: the first resonances where real cellos have them (air 103 Hz, plates 144, 170, 195, 214 Hz ...), above them hundreds of small ones, a little different to the left and to the right
    r = np.random.RandomState(seed); t = secs(d); L = np.zeros(len(t)); R = np.zeros(len(t)); f = 330.0
    ms = [(f0, q, g * 1.5, ph) for f0, q, g, ph in [(103, 20, .9, 0), (144, 22, .5, .4), (170, 24, .4, -.3), (195, 20, .45, .2), (214, 22, .55, -.2), (232, 22, .50, .3), (277, 24, .55, 0), (305, 24, .45, .5), (355, 24, .42, -.4), (420, 28, .7, .3), (496, 28, .8, -.2), (585, 30, .7, .1)]]
    while f < 11000: ms.append((f, r.uniform(28, 48), .62 * r.randn(), r.uniform(0, 2 * np.pi))); f += r.exponential(11) + 7
    for f0, q, g, ph in ms:
        if 2330 < f0 < 2560: g *= .5                                   # this one had a ringing edge there; a violin maker would have taken a little wood away
        G = g * 10 ** (np.interp(np.log2(f0), np.log2([30, 80, 110, 200, 330, 480, 720, 1000, 1500, 2200, 3000, 4500, 7000, 12000]), [-30, -10, -2, 0, -1, 3, 2.5, -3, -1.5, -3, -9, -20, -36, -56]) / 20) * 2 * np.pi * f0 / q
        w = min(1, max(0, (f0 - 540) / 900)); a, b = r.uniform(-1.2, 1.2) * w, r.uniform(-1.2, 1.2) * w; e = np.exp(-np.pi * f0 / q * t) * G; L += e * np.sin(2 * np.pi * f0 * t + ph + a); R += e * np.sin(2 * np.pi * f0 * t + ph + b)
    return np.stack([L, R], 1) * np.minimum(1, t / .0002)[:, None] / SR
def cello(notes, B, seed=5, vib=1.0, dark=1.0):                       # Nara's voice: long strokes, one leaning into the next. Returns the start and a sound with a left and a right side
    r, T0, t, m, on, long = phrase(notes, B, seed); n = len(t); v = np.zeros(n); press = np.ones(n); s = 1.0; shade = np.full(n, dark); bite = np.zeros(n); of = lambda a: next(q for q in notes if abs(q[0] * B - a) < 1e-6); early = lambda a: .036 + .022 * max(0, 60 - of(a)[1]) / 12
    for i, (a, e, gs) in enumerate(on):
        first = i == 0 or a - on[i - 1][1] > .03; last = i + 1 == len(on) or on[i + 1][0] - e > .03; e1 = e if last else on[i + 1][0] - early(on[i + 1][0]); a1 = a - early(a) - .044 * first; k = (t >= a1) & (t < e1); u = t[k]; bite[k] = (.3 if of(a)[1] > 56 else .4) * np.exp(-(u - a1) / .14); lev = np.full(len(u), gs[0][1])
        for aa, g in gs[1:]: lev += (g - lev[-1]) * (.5 - .5 * np.cos(np.pi * np.clip((u - aa + .05) / .15, 0, 1)))
        v[k] = s * lev * (.78 + .22 * np.sin(np.pi * np.clip((u - a) / (e - a), 0, 1)) ** .8) * (np.clip((u - a1) / .11, .12, 1) if first else 1) * (np.clip((e - u) / min(.3 if 'o' in of(gs[0][0])[4] else .6, .45 * (e - a)), 0, 1) ** .7 if last else 1); s = -s      # every stroke swells a little and the next one goes the other way
    for (b, p, l, g, how) in notes:
        if 'o' in how:                                                 # from the change of the bow on she starts an octave under the note and climbs. A lighter bow up there, or the string scratches; the droop begins early and stays while the string rings out, or nobody hears it
            k = (t > b * B - (.036 if any(abs(q[0] + q[2] - b) < .06 for q in notes) else 1)) & (t < min([q[0] * B - .036 for q in notes if q[0] > b], default=1e9)); x, o, w = throw(t[k], b * B, (b + l) * B, droop=(.55, .88)); m[k] = p + x + .16 * o; long[k] = w; shade[k] *= 1 - .45 * o; press[k] = 1 - .2 * o
    f0 = hz(m); up = slow(v, 13); lv = np.abs(up); vb = .20 * up * (1 + .022 * wander(r, n, 6)); N = np.maximum(.25 * slow(np.abs(v), 9), lv) * slow(press * (1 + bite), 12); be = .105 - .02 * np.clip((m - 60) / 12, 0, 1.2); F = np.maximum(.104 * N / be ** 1.5 * (1 + .03 * wander(r, n, 4)), 1e-6)
    cents = vib * 21 * slow(long, 5) * (1 + .10 * wander(r, n, 1.3)) * np.sin(2 * np.pi * np.cumsum(5.5 + .22 * wander(r, n, .7)) / SR) + 2.0 * wander(r, n, 1.1); P = SR / (f0 * 2 ** (cents / 1200)); P -= .35 + .002 * P
    x = bowed(P, be, vb, F, .05 * (262 / f0) ** .7 * r.randn(n), shade * (1.30 - .40 * np.clip(lv, 0, 1.2)) * (220 / f0) ** 1.4) * np.minimum(1, np.arange(n)[::-1] / (.2 * SR)); x = filt(filt(x, 55), 55); q = 1 << int(np.ceil(np.log2(n + 2 * SR))); W = 2 * np.pi * np.fft.rfftfreq(q); X = np.fft.rfft(x, q)
    ring = sum(1 / (1 - 10 ** (-3 / (d * f1)) * (.5 + .5 * np.cos(W)) ** .5 * np.exp(-1j * W * SR / f1)) for f1, d in ((65.41, 2.6), (98.0, 2.4), (146.83, 2.0), (220.0, 1.7))) - 4          # the four open strings beside it hum along
    y = np.fft.irfft((X * (1 + .0022 * ring))[:, None] * np.fft.rfft(wood(), q, axis=0), q, axis=0)[:n + SR]; y *= np.minimum(1, np.arange(len(y))[::-1] / (.3 * SR))[:, None]; return T0, .30 * y
def snap(m, d=.5, seed=None, at=.22, tug=0.0):                          # the cello again, but snapped: the string is pulled up and smacks back on the wood. Her jaws do the same. seed: the noise of the smack; at: where the finger pulls (part of the string); tug: how hard (a hard tug starts sharp)
    r = np.random.RandomState(int(m) if seed is None else seed); t = secs(d); T = t + tug * (1 - np.exp(-22 * t)) / 22; f = hz(m); x = sum(np.sin(np.pi * k * at) / k ** .8 * np.exp(-t * (5 + 2.6 * k)) * np.sin(2 * np.pi * f * k * (1 + .00008 * k * k) * T) for k in range(1, 26) if f * k < 9000)
    c = filt(r.randn(len(t)), 900, 5200) * np.exp(-t * 210) * 1.1 + filt(r.randn(len(t)), 250, 900) * np.exp(-t * 70) * .9; y = fftconvolve(x * .35 + c, wood().mean(1))[:len(t)] + .10 * c; return y / np.abs(y).max() * np.minimum(1, t / .0008) * np.minimum(1, (d - t) / .06)
def harp(m, d=2.2, soft=1.0):                                         # a gut string plucked near its middle with the soft side of a finger
    t = secs(d); f = hz(m); d1 = 1.9 * (262 / f) ** .55; x = 0
    for k in range(1, 22):
        if f * k > 9000: break
        a = np.sin(np.pi * k * .41) / k ** 1.25 * np.exp(-(k * f / 2600) ** 1.1 * .55 * soft); g = np.exp(-t * (6.9 / d1 / 1.7) * (1 + .33 * (k - 1))); x = x + a * np.sin(2 * np.pi * f * k * (1 + .00006 * k * k) * t) * (.72 * g + .28 * g ** .4)
    return (x + .05 * noise_of(int(m) + 7, t, 180, 1400) * np.exp(-t * 60)) * np.minimum(1, t / .0022) * np.minimum(1, (d - t) / .25)
def noise_of(seed, t, lo, hi): return filt(np.random.RandomState(seed).randn(len(t)), lo, hi)                                    # a noise that is the same every time

def tone(ph, amps, f, pitch):                                         # overtones on one running phase; amps(k, f) gives the level of number k at every moment. Nothing above 11 kHz
    x = np.zeros(len(ph))
    for k in range(1, 30):
        if pitch.min() * k > 11000: break
        x += amps(k, f * k) * np.clip((11000 - f * k) / 1500, 0, 1) * np.sin(ph * k)
    return x
def steep(k, s):                                                      # how a loud sound wave in a long brass tube leans over and gets its overtones (Fubini's formula): s 0 .. 1 is how far it leans
    g = np.linspace(.02, .99, 60); return np.interp(s, g, 2 * jv(k, k * g) / (k * g))
def breath(t, on, notes, rise, fall, seed=0):                         # loudness of a wind instrument: tongued at the start of every stroke, a soft lean on every note inside it
    a = np.zeros(len(t))
    for i, (s, e, gs) in enumerate(on):
        k = (t >= s - rise * .6) & (t < e + fall); u = t[k]; lev = np.full(len(u), gs[0][1])
        for q, g in gs[1:]: lev += (g - lev[-1]) * (.5 - .5 * np.cos(np.pi * np.clip((u - q + .03) / .08, 0, 1))); lev *= 1 - .22 * np.exp(-((u - q) / .016) ** 2)
        a[k] = np.maximum(a[k], lev * np.clip((u - s + rise * .6) / rise, 0, 1) ** 1.3 * (.82 + .18 * np.sin(np.pi * np.clip((u - s) / (e - s), 0, 1)) ** .8) * np.clip((e - u) / fall + .5, 0, 1) ** 1.2)
    return smooth(a, .006, 0)
def horn(notes, B, seed=6):                                           # first other choice: a French horn, round and golden
    r, T0, t, m, on, long = phrase(notes, B, seed, slur=.045, tail=.4); n = len(t); a = breath(t, on, notes, .085, .10); lean = np.zeros(n)
    for s, e, gs in on: u = t - s; m -= np.where(u > -.06, .42 * np.exp(-np.maximum(0, u + .02) / .030), 0) * (u < e - s)          # lips find the note from just below
    for (b, p, l, g, how) in notes:
        if 'o' in how:                                                 # a whoop: the tube only has these notes, so it climbs them like stairs
            k = (t > b * B - .06) & (t < (b + l) * B + .03); x, o, w = throw(t[k], b * B, (b + l) * B, up=.36); st = np.array([-12, -9, -7, -5, -3, -1.5, 0]); up = x < -.8; up &= (t[k] < b * B + .5); y = np.where(up, st[np.argmin(np.abs(x[:, None] - st), 1)], x); m[k] = p + smooth(y, .007); lean[k] = .10 * o; long[k] = w * 2.2
    f = hz(m) * 2 ** ((2.2 * wander(r, n, 1.5) + 5 * slow(long, 5) * np.sin(2 * np.pi * np.cumsum(5.0 + .2 * wander(r, n, .7)) / SR)) / 1200); ph = 2 * np.pi * np.cumsum(f) / SR; lv = a * (1 + .02 * wander(r, n, 5)); s = np.clip(.60 + .36 * lv + lean, .05, .975)
    shape = lambda q: 10 ** (np.interp(np.log2(q), np.log2([80, 180, 350, 700, 1100, 1600, 2600, 5000, 11000]), [-9, -4, .5, 3.5, 0, -5, -13, -28, -48]) / 20)
    x = tone(ph, lambda k, q: steep(k, s) * shape(q), f, f) * lv + .010 * lv * filt(r.randn(n), 250, 2600); y = np.stack([x, x], 1)
    for d, g, c in ((.0113, .34, 0), (.0171, .30, 1), (.0237, .24, 0), (.0291, .22, 1), (.041, .16, 0), (.047, .15, 1)): i = int(d * SR); y[i:, c] += g * filt(x, 120, 2600)[:n - i]          # its bell points backwards, at the wall
    return T0, .42 * y
def mute(notes, B, seed=7):                                           # second other choice: a trumpet with a mute and a hand in front of it. It can talk
    r, T0, t, m, on, long = phrase(notes, B, seed, slur=.030, tail=.4); n = len(t); a = breath(t, on, notes, .045, .06); hand = np.full(n, .15); lean = np.zeros(n)
    for s, e, gs in on:
        u = t - s; k = (u > -.05) & (t < e + .08); d = e - s; m[k] -= .55 * np.exp(-np.maximum(0, u[k] + .02) / .045)
        hand[k] = np.interp(u[k], [-.05, .02, min(.28, .5 * d), max(.29, .75 * d), d], [.05, .10, 1, .62 if d > .5 else .8, .12])         # wah
    for (b, p, l, g, how) in notes:
        if 'o' in how: k = (t > b * B - .06) & (t < (b + l) * B + .03); x, o, w = throw(t[k], b * B, (b + l) * B); m[k] = p + x; lean[k] = .05 * o; long[k] = w; hand[k] = np.clip(o * (1 - .75 * np.clip((t[k] - (b + l * .72) * B) / (l * .28 * B), 0, 1)) - .30 * np.clip(w, 0, 1) * (.5 + .5 * np.sin(2 * np.pi * 5.3 * t[k])), .05, 1)
    hand = smooth(hand, .018, .1); vib = slow(long, 6) * np.sin(2 * np.pi * np.cumsum(5.3 + .2 * wander(r, n, .7)) / SR); f = hz(m) * 2 ** ((2.5 * wander(r, n, 1.5) + 15 * vib) / 1200); ph = 2 * np.pi * np.cumsum(f) / SR; lv = a * (1 + .02 * wander(r, n, 5)); s = np.clip(.86 + .11 * lv + lean, .05, .988)
    c = 620 * 2.45 ** hand; res = lambda q, c, w, g: g / np.sqrt(1 + ((q / c - c / q) * w) ** 2)
    shape = lambda q: q / np.sqrt(q * q + 900 ** 2) * (.16 + .20 * hand + res(q, c, 3.2, 1.0) + res(q, 2350, 2.6, 1.5) * (.12 + .88 * hand ** 1.5)) / (1 + (q / 4600) ** 4)
    x = tone(ph, lambda k, q: steep(k, s) * shape(q), f, f) * lv; w = filt(r.randn(n), 900, 5000) * lv * (.3 + .7 * hand); x = x + .012 * w; return T0, 1.0 * np.stack([x, np.concatenate([np.zeros(9), x[:-9]])], 1)

# her noises
def grains(d, count, lo, hi, env, seed):                              # many single hairs: tiny brushing sounds, thrown over the time; env says how strong at each moment (0 .. 1 of the way)
    r = np.random.RandomState(seed); t = secs(d); out = np.zeros(len(t))
    for _ in range(count):
        c, l, fc, g = r.uniform(0, 1), int(SR * r.uniform(.010, .030)), lo * (hi / lo) ** r.uniform(0, 1), r.uniform(.3, 1); x = filt(r.randn(l), fc * .75, min(fc * 1.35, 16000), 1) * np.hanning(l) * g * env(c); i = int(c * (len(t) - l)); out[i:i + l] += x
    return out
def swish(d=.50, hi=3600, seed=21):                                   # hair in a turn of the head: a silky breath that climbs with the speed and sinks again
    r = np.random.RandomState(seed); t = secs(d); v = np.sin(np.pi * (t / d) ** .8) ** 1.4; fc = 750 * (hi / 750) ** v; x = np.zeros(len(t))
    for fb in 600 * 2 ** np.arange(0, 4.01, 1 / 3): x += filt(r.randn(len(t)), fb * .87, fb * 1.15) * np.exp(-(np.log2(fb / fc) / .55) ** 2) * (fb / 2000) ** -.9
    x *= v ** 1.2 * (1 + .30 * np.clip(wander(r, len(t), 40), -2, 2)); x = filt(.8 * x / np.abs(x).max() + .22 * grains(d, int(300 * d), 1800, 5500, lambda c: np.sin(np.pi * c ** .8) ** 2.2, seed + 1), None, 5200); return .8 * x / np.abs(x).max() * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .04)
def pad(seed=31, size=1.0):                                           # one of her small paws on concrete: a soft slap of skin (400 to 2000 Hz: a small loudspeaker has to play it too) over a little thud, no claws, and the long hair behind the leg brushes after it
    r = np.random.RandomState(seed); t = secs(.26); q = np.maximum(0, t - .03); on = t >= .03; x = .5 * filt(r.randn(len(t)), 130, 750) * np.exp(-q * 62) * np.minimum(1, q / .003) * on + .16 * filt(r.randn(len(t)), 900, 3000) * np.exp(-q * 110) * np.minimum(1, q / .002) * on
    x += 1.4 * filt(r.randn(len(t)), 400, 2000) * np.exp(-q * 85) * np.minimum(1, q / .002) * on + .25 * np.sin(2 * np.pi * (118 * q + 1.1 * (1 - np.exp(-q * 60)))) * np.exp(-q * 48) * np.minimum(1, q / .003) * on; return (size * x + .19 * filt(grains(.26, 60, 1500, 5000, lambda c: np.interp(c, [0, .08, .22, .45, 1], [0, .55, .35, 1, 0]), seed + 1), None, 4500)) * np.minimum(1, (.26 - t) / .03)
def vocal(ph, f, F, bw, tilt=1.0):                                    # a throat with a mouth: overtones of a voice through moving resonances F (Hz, one array each)
    def g(k, q):
        y = k ** -tilt * np.ones(len(q))
        for c, b in zip(F, bw): y = y * c * c / np.sqrt((c * c - q * q) ** 2 + (b * q) ** 2)
        return y
    return tone(ph, g, f, f)
def arooo(d=1.7, m=72, seed=41):                                      # she sings: a small "a-r", a slide up with a crack in it, a long wobbly "ooo" and a droop with the mouth closing
    r = np.random.RandomState(seed); t = secs(d); n = len(t); s = np.minimum(t, .52) + np.maximum(0, t - .52) * 1.18 / max(.3, d - .52)            # the start always takes half a second, the rest is stretched
    c = np.interp(s, [0, .06, .15, .24, .315, .33, .42, .52, .95, 1.25, 1.50, 1.70], [-10.5, -9.6, -9.0, -6.5, -3.6, -1.6, .35, 0, -.05, -.7, -2.6, -6.5]); wob = np.clip((s - .50) / .35, 0, 1) * (1 - .4 * np.clip((s - 1.3) / .3, 0, 1))
    c = smooth(c, .010) + .46 * wob * np.sin(2 * np.pi * np.cumsum(4.7 + .5 * wander(r, n, .9)) / SR) + .06 * wander(r, n, 7) + .05 * wander(r, n, 30); f = hz(m + c); ph = 2 * np.pi * np.cumsum(f) / SR
    F = [np.interp(s, [0, .10, .24, .45, 1.2, 1.5, 1.7], q) for q in ([780, 960, 760, 640, 620, 520, 400], [1500, 1620, 1250, 1120, 1080, 950, 800], [2700, 2700, 2050, 2350, 2500, 2400, 2300], [3700, 3800, 3500, 3600, 3700, 3600, 3500])]
    x = vocal(ph, f, F, (130, 170, 260, 380)); rough = np.interp(s, [0, .05, .20, .34], [.5, .55, .25, 0]); x *= 1 - rough * (.5 + .5 * np.sin(ph / 2 + .8 * wander(r, n, 25))); a = np.interp(s, [0, .05, .16, .30, .45, 1.0, 1.35, 1.6, 1.7], [0, .26, .38, .66, 1, .92, .66, .22, 0]); x *= smooth(a, .012, 0) * (1 + .05 * wander(r, n, 12))
    b = sum(sosfilt(butter(1, [q - w / 2, q + w / 2], 'bp', fs=SR, output='sos'), r.randn(n)) * g for q, w, g in ((640, 260, 1), (1150, 320, .7), (2450, 600, .35))) * smooth(a, .02, 0); x = x / np.abs(x).max() + .035 * b / b.std() * .5; return x * np.minimum(1, (d - t) / .03)
def buff(seed=51, high=1.0, d=.24):                                    # a sweet boof: rounder and softer than Prana's, more "wuff" than "boof". high: how high she says it (her mouth goes a little with it), d: how long it takes her. Two in a row differ in both
    r = np.random.RandomState(seed); t = secs(d); u = t * (.24 / d); f = high * (215 + 215 * np.exp(-((u - .055) / .050) ** 2)); ph = 2 * np.pi * np.cumsum(f) / SR; F = [high ** .4 * np.interp(u, [0, .05, .14, .24], q) for q in ([420, 720, 560, 380], [1000, 1450, 1150, 850], [2700, 2900, 2700, 2500])]
    x = vocal(ph, f, F, (150, 210, 420), 1.05); x /= np.abs(x).max(); x = x + .16 * filt(r.randn(len(t)), 350, 2600); e = np.minimum(1, u / .022) ** 1.2 * np.exp(-np.maximum(0, u - .075) * 21) * np.minimum(1, (.24 - u) / .04); return x * e / np.abs(x * e).max()
def jaw(seed=61):                                                     # she snaps at the air: the jaws clap shut, and the throat rattles a little after them
    r = np.random.RandomState(seed); d = .16; t = secs(d); x = np.zeros(len(t))
    for i, g in enumerate((1, .62, .45, .28, .16)):
        j = int((.004 + i * .0090 * r.uniform(.94, 1.06)) * SR); q = t[:len(t) - j]
        for f, w, a in ((560, 150, .55), (1450, 330, 1.0), (4200, 480, .32)): x[j:] += g * a * np.exp(-np.pi * w * q) * np.sin(2 * np.pi * f * r.uniform(.96, 1.04) * q)
    x += .30 * filt(r.randn(len(t)), 700, 5200) * np.exp(-np.maximum(0, t - .004) * 260) * np.minimum(1, t / .002); return x / np.abs(x).max() * np.minimum(1, t / .0008) * np.minimum(1, (d - t) / .03)
