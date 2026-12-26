# Nara's sound, as samples to listen to: her tune, her instrument with two others to choose from, all three dogs together, a sketch of her entrance, her noises.
# 128 beats a minute, F major, like the two films. Everything is worked out sample by sample, nothing is recorded, and it comes out the same every time.
#   python3 scripts/nara_music.py            all five: audio/nara/*.wav, *.m4a and *.mp3          python3 scripts/nara_music.py 1 4     only these
import os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from instruments import *
here = os.path.dirname(os.path.abspath(__file__)); OUT = here + '/../audio/nara/'; B = 60 / 128

# ---- the tunes: (beat, pitch, length) for the first two dogs, (beat, pitch, length, loudness, how) for Nara
HERS = [(0, 72, .5), (.5, 77, .5), (1, 81, .75), (1.75, 79, .25), (2, 77, .5), (2.5, 79, .5), (3, 76, .75), (3.75, 72, .25), (4, 74, .5), (4.5, 77, .5), (5, 81, .75), (5.75, 82, .25), (6, 82, .5), (6.5, 86, .5), (7, 84, .9)]    # Prana, first film
HERS2 = HERS[:14] + [(7, 84, 1), (8, 81, .5), (8.5, 84, .5), (9, 89, .75), (9.75, 88, .25), (10, 86, .5), (10.5, 84, .5), (11, 79, .5), (11.5, 82, .5), (12, 81, .4)]                                          # and how it goes on there
HIS = [(0, 65, .5), (.5, 69, .25), (.75, 65, .25), (1, 72, .72), (1.75, 70, .25), (2, 69, .5), (2.5, 73, .25), (2.75, 69, .25), (3, 76, .72), (3.75, 74, .25), (4, 74, .5), (4.5, 77, .25), (4.75, 74, .25), (5, 81, .72), (5.75, 79, .25), (6, 77, .5), (6.5, 74, .25), (6.75, 77, .25), (7, 70, .45), (7.5, 74, .45), (8, 72, .5), (8.5, 76, .25), (8.75, 72, .25), (9, 79, .72), (9.75, 76, .25), (10, 77, .4)]   # Koba, second film
WAG = [(0, 57, .5), (.5, 60, .5), (1, 65, .25), (1.25, 69, .25), (1.5, 65, .25), (1.75, 69, .25), (2, 64, .5), (2.5, 67, .5), (3, 60, .25), (3.25, 64, .25), (3.5, 60, .25), (3.75, 64, .25), (4, 62, .5), (4.5, 65, .5), (5, 69, .25), (5.25, 65, .25), (5.5, 69, .25), (5.75, 65, .22)]                                  # how he goes along with Prana's tune there
WAG2 = WAG + [(6, 62, .5), (6.5, 65, .5), (7, 70, .25), (7.25, 65, .25), (7.5, 70, .25), (7.75, 65, .22), (8, 57, .5), (8.5, 60, .5), (9, 65, .25), (9.25, 69, .25), (9.5, 65, .25), (9.75, 69, .25), (10, 64, .5), (10.5, 67, .5), (11, 70, .25), (11.25, 67, .25), (11.5, 70, .25), (11.75, 67, .22), (12, 69, .4)]
T3 = 2 / 3
CALL = [(0, 60, 3, .80, ''), (3, 57, 1, .68, '~'), (4, 62, 3, .90, '/'), (7, 58, 1, .68, '~')]                              # "Naaa-ra ... Naaa-ra": her name, sung the way one calls it, and the second time a step higher
FALL = [(8, 65, 2, .95, '/'), (10, 64, T3, .82, '~'), (10 + T3, 62, T3, .76, '~'), (11 + T3 / 2, 60, T3, .70, '~')]         # the highest note, and the hair comes down in three waves
REST = [(12, 57, 2, .72, ''), (14, 55, 2, .62, '~')]
def later(notes, d, up=0): return [(n[0] + d, n[1] + up) + tuple(n[2:]) for n in notes]
def howl(b): return [(b, 72, 2.9, .56, 'o')]                                                                                   # and the third time she throws her head back instead
SNAPS = [(0, 60), (1, 60), (2, 60)]                                                                                               # snap, snap, snap: three even beats, as in the owner's video
NARA = CALL + FALL + REST + later(CALL, 16) + howl(24); NARA_END = [(30, 65, 2.6, .80, '')]                                      # eight bars; between howl and end the three snaps on beats 27, 28, 29

class Stage(Mix):                                                     # the mixing desk of the films; it also remembers how loud each voice is on its own, and it takes sounds that have a left and a right side
    def __init__(self, beats, before=0): super().__init__((beats + before) * B); self.t0 = before * B; self.who = 'band'; self.stems = {}; self.lines = []
    def stem(self): return self.stems.setdefault(self.who, np.zeros((self.N + SR * 3, 2)))
    def add(self, s, t, wet, b): i = max(0, int((t + self.t0) * SR)); s = s[:max(0, len(self.bus[b]) - i)]; self.bus[b][i:i + len(s)] += s; self.bus['wet'][i:i + len(s)] += s * wet; self.stem()[i:i + len(s)] += s
    def put(self, x, t, g=1.0, pan=0.0, wet=.25, b='dry'): self.add(np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * g * 1.414, t, wet, b)
    def put2(self, x, t, g=1.0, pan=0.0, wet=.4, b='dry'): self.add(x * g * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414, t, wet, b)
    def sweep(self, x, t, g, p0, p1, wet=.3, b='sfx'): p = (np.linspace(p0, p1, len(x)) + 1) * np.pi / 4; self.add(np.stack([x * np.cos(p), x * np.sin(p)], 1) * g * 1.414, t, wet, b)
def loudness(x):                                                       # LUFS, as broadcasters measure it (ITU-R BS.1770)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0), axis=0); n = int(.4 * SR); p = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, len(y) - n, n // 4)]) + 1e-12
    g = p[p > 10 ** ((-70 + .691) / 10)]; return -.691 + 10 * np.log10(g[g > g.mean() * .1].mean())
def finish(M, name, target=-15.0, fade=.6, ceiling=.84):               # room, sum and soft limit exactly as in the films (Mix.write), then the same loudness for every sample
    N = M.N; n = int(1.3 * SR); e = np.exp(-np.arange(n) / SR * 5.2); ir = np.stack([filt(rs.randn(n), 250, 5500) * e, filt(rs.randn(n), 250, 5500) * e], 1); ir /= np.sqrt((ir ** 2).sum(0))
    wet = np.stack([fftconvolve(M.bus['wet'][:, c], ir[:, c])[:N] for c in (0, 1)], 1); mix = M.bus['dry'][:N] + M.bus['sfx'][:N] + .55 * wet; mix = np.stack([filt(mix[:, c], 32) for c in (0, 1)], 1); mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * .9) * .68
    f = np.ones(N); k = int(fade * SR); f[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; f[:240] = np.linspace(0, 1, 240); mix *= f[:, None]; g = 1.0; knee = ceiling * .72
    soft = lambda x: np.where(np.abs(x) < knee, x, np.sign(x) * (knee + (ceiling - knee) * np.tanh((np.abs(x) - knee) / (ceiling - knee))))
    for _ in range(12): g *= 10 ** ((target - loudness(soft(mix * g))) / 20 * .9)
    mix = soft(mix * g); os.makedirs(OUT, exist_ok=True); wavfile.write(OUT + name + '.wav', SR, np.round(mix * 32767).astype(np.int16)); ff = shutil.which('ffmpeg')
    for ext, how in (('m4a', ['-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart']), ('mp3', ['-c:a', 'libmp3lame', '-b:a', '320k', '-write_xing', '1'])) if ff else ():        # mp3 for a web page
        subprocess.run([ff, '-hide_banner', '-loglevel', 'error', '-y', '-i', OUT + name + '.wav'] + how + ['-fflags', '+bitexact', '-flags:a', '+bitexact', OUT + name + '.' + ext], check=True)
    print(f'{name}: {N / SR:.1f} s, {loudness(mix):.1f} LUFS, highest sample {20 * np.log10(np.abs(mix).max()):.1f} dB' + ('' if ff else ' (no ffmpeg found: no m4a, no mp3)')); return mix

# ---- the band, as in scripts/scene_music.py
M = None; put = lambda *a, **k: M.put(*a, **k)
def P(notes, inst, g, pan=0.0, wet=.3, **k):
    for n in notes: put(inst(n[1], **k), n[0] * B, g * (n[2] if len(n) > 2 else 1), pan, wet)
def sing(voice, notes, g, pan, wet=.45, who=None, **take):               # take: which of the many ways to play it (seed); no two bow strokes are the same, and the best take is the one that goes into the film
    was, M.who = M.who, who or M.who; t0, x = voice(notes, B, **take); (M.put2 if x.ndim == 2 else M.put)(x, t0, g, pan, wet); M.who = was; M.lines.append((notes, t0 + M.t0, x, voice.__name__, M.t0))
CH = {'F': [60, 65, 69, 72], 'C': [60, 64, 67, 72], 'Dm': [62, 65, 69, 74], 'Bb': [62, 65, 70, 74], 'A7': [61, 64, 69, 73], 'Gm': [62, 67, 70, 74], 'C7': [60, 64, 70, 72]}
def strum(c, b, g=1.0, up=False, d=.26, gap=.009): [put(uke(m, d), b * B + i * gap, .17 * g, -.35, .15) for i, m in enumerate((CH[c] if isinstance(c, str) else c)[::-1 if up else 1])]
def groove(prog, end, full=1.0, claps=True, floor=1.0):                # floor: how strong the bass is; softer where a cello shares its room
    for b0, c, r1, r2 in prog:
        put(bass(r1), b0 * B, .42 * floor, 0, .04)
        if b0 + 1 < end: put(bass(r2), (b0 + 1) * B, .36 * floor, 0, .04)
        for off, g, up in [(.5, .8, 0), (1.5, .85, 0), (1.75, .5, 1), (1.0, .28, 0)]:
            if b0 + off < end: strum(c, b0 + off, g * full, up)
        for off in (0, .5, 1, 1.5):
            if b0 + off < end: put(marimba(CH[c][int(off * 2) % 4], .3), (b0 + off) * B, .10 * full, .45, .25)
    a = prog[0][0]
    for b in np.arange(a, end, .25): on = abs((b - a) % .5) < 1e-6; put(shaker(on), b * B, (.10 if on else .055) * full, .3, .08)
    for i, b in enumerate(np.arange(a, end, 1)): put(*((clap(), b * B, .17 * full, -.05, .35) if i % 2 else (kick(), b * B, .5 * full, 0, .02))) if claps or not i % 2 else None

# ---- Nara's side of the band: half as fast, with air in it
HP = {'F': [69, 72, 77, 72], 'C': [67, 72, 76, 72], 'Dm': [69, 74, 77, 74], 'Bb': [70, 74, 77, 74], 'C7': [70, 72, 76, 79], 'Dm7': [69, 72, 74, 77]}                 # the harp plays above her
PENTA = [5, 7, 9, 0, 2]; NINTH = [0, 2, 4, 7, 10]                       # strings a harp is tuned to for a run: F G A C D, or C D E G Bb
def run(b0, b1, lo, hi, g=.10, scale=PENTA, p0=-.45, p1=.5):            # a hand drawn over the strings: hair
    ms = [m for m in range(lo, hi + 1) if m % 12 in scale]; was, M.who = M.who, 'harp'
    for i, m in enumerate(ms): u = i / (len(ms) - 1); put(harp(m, 1.9 if m < 84 else 1.3), (b0 + (b1 - b0) * u ** .88) * B, g * (.45 + .55 * u ** 1.3), p0 + (p1 - p0) * u, .5)
    M.who = was
FIFTH = {36: 43, 38: 45, 40: 43}                                        # the second bass note of a chord is its fifth. E is the third of C, so there it is G; a fifth over E would be B, a wrong note under every C
def float_(prog, end, full=1.0, drums=True):                            # the half-time floor under her tune: bass every two beats, harp in quiet waves, one soft strum, a brushed clap only every fourth beat
    a = prog[0][0]
    for b0, c, r in prog:
        put(bass(r, 1.0), b0 * B, .25 * full, 0, .06); put(bass(FIFTH.get(r, r), .7), (b0 + 1.5) * B, .11 * full, 0, .06); strum({'Dm7': 'Dm'}.get(c, c), b0 + 1, .46 * full, d=.40, gap=.016); was, M.who = M.who, 'harp'
        for i, m in enumerate(HP[c]):
            if b0 + i / 2 < end: put(harp(m, 1.6), (b0 + i / 2) * B, (.070 if i else .084) * full, .35 - .1 * i, .45)
        M.who = was
    for b in np.arange(a, end, .5): on = abs((b - a) % 1) < 1e-6; put(shaker(on), b * B, (.050 if on else .028) * full, .3, .12)
    if drums:
        for b in np.arange(a, end, 4): put(kick(), b * B, .32 * full, 0, .03)
        for b in np.arange(a + 2, end, 4): put(clap(), b * B, .075 * full, -.05, .5); put(brush(.10), b * B, .055 * full, -.1, .3)
PULLS = [(0, .22, .004, 1.0), (-8, .30, .010, .88), (6, .16, .016, 1.22)]  # no two snaps are the same: cents off, where the finger pulls, how hard, how loud
def snapped(b, g=.36): was, M.who = M.who, 'nara'; [put(snap(m + c / 100, seed=60 + i, at=at, tug=tug), (b + q) * B, g * s, 0, .25) for i, ((q, m), (c, at, tug, s)) in enumerate(zip(SNAPS, PULLS))]; M.who = was
def curtain(b, g=1.0):                                                  # the last chord of both films
    for i, m in enumerate([53, 60, 65, 69, 72, 77]): put(uke(m, 1.3), b * B + i * .016, .20 * g, -.3 + .1 * i, .4)
    put(bass(41, 1.0), b * B, .42 * g); put(bell(89, 1.6, 2.8), b * B, .12 * g, .25, .6); put(bell(96, 1.4, 3.2), b * B + .06, .07 * g, .4, .6)

def one():                                                              # her tune, eight bars, with the band
    global M; M = Stage(34.4, 1.7); run(-1.5, -.06, 53, 84, .095)
    float_([(0, 'F', 41), (2, 'C', 40), (4, 'Dm', 38), (6, 'Bb', 46), (8, 'F', 45), (10, 'C7', 36), (12, 'Dm7', 38), (14, 'C7', 36), (16, 'F', 41), (18, 'C', 40), (20, 'Dm', 38), (22, 'Bb', 46)], 24)
    P([(10, 88, .8), (10 + T3, 86, .7), (11 + T3 / 2, 84, .6)], bell, .038, .35, .6, d=1.0, dec=5); run(14.9, 15.95, 58, 82, .075, NINTH, .5, -.3)
    put(pizz(48, .5), 24 * B, .30, -.1, .3); put(bass(36, .7), 24 * B, .36, 0, .05)                                                                                   # and the band stops to look
    sing(cello, NARA, 1.0, -.04, .42, 'nara', seed=17); snapped(27); sing(cello, NARA_END, 1.0, -.04, .5, 'nara', seed=6); curtain(30, .8); run(30.05, 31.5, 65, 89, .085)
    return M, '1_nara_motif'
def compact(voice, g, wet, tail=2.3):                                   # the same tune in five bars, for comparing instruments
    float_([(0, 'F', 41), (2, 'C', 40), (4, 'Dm', 38), (6, 'Bb', 46), (8, 'F', 45), (10, 'C7', 36)], 12); put(pizz(48, .5), 12 * B, .30, -.1, .3); put(bass(36, .7), 12 * B, .36, 0, .05)
    n = CALL + FALL + howl(12); s = [(15 + b, m, .42, .82, '') for b, m in SNAPS]; sing(voice, n + s + [(18, 65, 2.0, .80, '')], g, 0, wet, 'nara'); curtain(18, .8)
def two():                                                              # the other two instruments, one after the other
    global M; M = Stage(45.8, .9); d = 23.4; run(-.8, -.06, 60, 84, .08); compact(horn, .39, .75); keep = M.t0; M.t0 += d * B; run(-.8, -.06, 60, 84, .08); compact(mute, .47, .50); M.t0 = keep
    return M, '2_nara_other_voices'
def howling(kind, m, b, l, g, pan, low=12):                             # whistle and reed throw their heads back too
    t = np.arange(int((l * B + .1) * SR)) / SR; x, o, w = throw(t, .02, l * B, low=low); f = hz(m + x + .22 * slow(w, 5) * np.sin(2 * np.pi * 5.2 * t + b)); ph = 2 * np.pi * np.cumsum(f) / SR; a = np.minimum(1, t / .05) * np.clip((l * B - t) / .14 + .3, 0, 1) * (1 - .35 * np.clip((t - l * B * .7) / (l * B * .3), 0, 1)); r = np.random.RandomState(int(m))
    if kind == 'whistle': y = a * (np.sin(ph) + .10 * np.sin(2 * ph) + .03 * np.sin(3 * ph)) + .05 * a * filt(r.randn(len(t)), 1500, 5000)
    else: y = .72 * a * sum(q / (1 + (f * k / 2600) ** 4) * np.sin(ph * k) for k, q in enumerate([1, .05, .62, .08, .36, .07, .20, .05, .12, .03, .07], 1)) + .03 * a * filt(r.randn(len(t)), 900, 4200)
    was, M.who = M.who, 'prana' if kind == 'whistle' else 'koba'; put(y, b * B, g, pan, .5); M.who = was
def pickup(b, g=1.0): P([(b, 60, .8), (b + .25, 62, .85), (b + .5, 64, .95), (b + .75, 67, 1.05)], uke, .36 * g, -.2, .25); put(swell(.9 * B), (b + .1) * B, .06 * g, .2, .2)
def three():                                                            # Prana, Koba, Nara, then all three at once
    global M; M = Stage(58.2, 0); pickup(0); P([(0, 48), (.5, 52), (.75, 55)], pizz, .30, .2, .25)
    groove([(1, 'F', 41, 48), (3, 'C', 40, 43), (5, 'Dm', 38, 45), (7, 'Bb', 46, 41)], 9); sing(whistle, later(HERS, 1), .15, -.12, who='prana'); P([(7, 82), (7.5, 86), (8, 84)], bell, .05, .35, .5, d=.7, dec=6)
    groove([(9, 'F', 41, 48), (11, 'A7', 45, 40), (13, 'Dm', 38, 45), (15, 'Bb', 46, 41), (17, 'C', 36, 43)], 19); sing(reed, later(HIS, 9), .125, .12, .35, 'koba')
    put(bass(41, .9), 19 * B, .40, 0, .05); strum('F', 19, .8, d=.6); run(19.3, 20.94, 53, 86, .095)
    float_([(21, 'F', 41), (23, 'C', 40), (25, 'Dm', 38), (27, 'Bb', 46), (29, 'F', 45), (31, 'C7', 36), (33, 'Dm7', 38), (35, 'C7', 36)], 37); P([(31, 88, .8), (31 + T3, 86, .7), (32 + T3 / 2, 84, .6)], bell, .038, .35, .6, d=1.0, dec=5)
    pickup(36, .9); [put(brush(), b * B, .05 + .07 * (b - 35), -.1, .25) for b in np.arange(35, 37, .25)]
    groove([(37, 'F', 41, 48), (39, 'C', 40, 36), (41, 'Dm', 38, 45), (43, 'Bb', 46, 41), (45, 'F', 41, 45), (47, 'C7', 36, 43)], 49, .82, floor=.72)                          # bass C, not G, in the second bar: G2 rubs on her A2
    sing(whistle, later(HERS2, 37), .135, -.38, who='prana'); sing(reed, later(WAG2, 37), .115, .40, .35, 'koba')
    sing(cello, later(CALL + FALL + REST, 21), 1.0, 0, .42, 'nara', seed=17); sing(cello, later(CALL + FALL, 37, -12) + [(49, 53, .7, .85, '')], 1.08, 0, .36, 'nara', seed=26)                                      # all three: she takes the ground, an octave lower
    put(bass(41, .8), 49 * B, .42, 0, .05); strum('F', 49, 1.1, d=.7); P([(49, 77, 1)], marimba, .2, .3, .3); P([(49, 89)], bell, .10, .3, .5)
    sing(cello, howl(50.5), .95, 0, .5, 'nara'); howling('reed', 77, 51.25, 2.3, .085, .4); howling('whistle', 81, 51.85, 1.75, .085, -.4)                      # a beat of silence, and then she starts and they cannot help it
    P([(54.4, 72, .7), (54.65, 69, .7), (54.9, 65, .8)], pizz, .30, -.1, .3); put(bass(41, .8), 55.15 * B, .42, 0, .05); P([(55.15, 53, 1), (55.15, 65, .8)], pizz, .34, 0, .35); P([(55.15, 89, 1), (55.25, 96, .6)], bell, .10, .3, .6)
    return M, '3_three_dogs'
def four():                                                             # a sketch of her entrance
    global M; M = Stage(43.4, 0); groove([(0, 'F', 41, 48), (2, 'C', 40, 43), (4, 'Dm', 38, 45), (6, 'Bb', 46, 41)], 8); sing(whistle, HERS, .14, -.3, who='prana'); sing(reed, WAG2[:24], .10, .3, .35, 'koba')
    put(swell(1.4 * B), 6.6 * B, .08, .1, .3); put(bass(41, 1.6), 8 * B, .46, 0, .1); put(bell(89, 1.8, 2.2), 8 * B, .08, .3, .7); run(8.05, 10.3, 41, 91, .105, p0=-.6, p1=.6)          # everything stops, and there she is
    M.who = 'noise'; M.sweep(swish(1.9, 3400, 25), 8.3 * B, .20, -.6, .5, .5)
    for i, b in enumerate((12.6, 16.7, 20.3)): M.sweep(swish(1.35, 3400, 60 + i), b * B, .16, (-.6, .6, -.5)[i], (.5, -.5, .6)[i], .5)                                                 # hair in slow motion
    for i, b in enumerate((10, 11, 13, 14, 16, 17, 19, 20)): put(pad(70 + i), b * B - .03, .50, (-.2, .2)[i % 2], .45, 'sfx')
    M.who = 'band'; float_([(10, 'F', 41), (12, 'C', 40), (14, 'Dm', 38), (16, 'Bb', 46), (18, 'F', 45), (20, 'C7', 36)], 22, .95, drums=False); P([(20, 88, .8), (20 + T3, 86, .7), (21 + T3 / 2, 84, .6)], bell, .038, .35, .6, d=1.0, dec=5)
    sing(cello, later(CALL + FALL, 10), 1.0, 0, .5, 'nara', seed=103); M.who = 'noise'; put(arooo(1.75, 72), 22 * B, .25, 0, .45, 'sfx'); M.who = 'band'                                          # and then she opens her mouth
    P([(26.6, 71, .7), (26.95, 72, .8)], marimba, .22, .35, .4); put(pizz(54, .4), 27.5 * B, .30, -.3, .3); put(kick(), 27.78 * B, .36, 0, .03); strum('F', 28.15, .5); put(pizz(53, .4), 28.42 * B, .32, -.2, .3)       # the band looks for its place: a wrong note, a late one, somebody drops the shaker
    put(shaker(True), 28.7 * B, .09, .3, .1); put(shaker(), 28.82 * B, .07, .35, .1); put(shaker(), 28.9 * B, .05, .4, .1); strum('C', 29.1, .7, True); put(clap(), 29.32 * B, .10, -.05, .35); put(kick(), 29.55 * B, .42, 0, .03); put(bass(43, .4), 29.55 * B, .30, 0, .05)
    pickup(30); P([(30, 48), (30.5, 52), (30.75, 55)], pizz, .30, .2, .25); groove([(31, 'F', 41, 48), (33, 'C', 40, 36), (35, 'Dm', 38, 45), (37, 'Bb', 46, 41)], 39, .82, floor=.72); sing(whistle, later(HERS, 31), .135, -.38, who='prana'); sing(reed, later(WAG2[:24], 31), .115, .4, .35, 'koba'); sing(cello, later(CALL, 31, -12) + [(39, 53, 1.6, .75, '/')], 1.08, 0, .36, 'nara', seed=55)      # bass C under her A2 again
    curtain(39, .95); M.who = 'noise'; put(buff(), 41 * B, .30, .05, .4, 'sfx'); M.who = 'band'
    return M, '4_nara_entrance'
def five():                                                             # her noises, one after the other, in the sound of the garage
    global M; M = Stage(16.8 / B); M.who = 'noise'; t = .25
    for i in range(8): put(pad(90 + i, 1 if i % 4 < 2 else .85), t, .34, (-.25, .25, -.12, .12)[i % 4], .35, 'sfx'); t += (.17, .30)[i % 2]                             # small paws, long hair
    t += .75; M.sweep(swish(.50, 3800, 110), t, .32, -.7, .7, .3); t += .95; M.sweep(swish(.46, 4200, 112), t, .32, .7, -.7, .3); t += 1.0; M.sweep(swish(1.6, 3300, 114), t, .28, -.8, .6, .45); t += 2.35                     # a turn of the head, back again, and in slow motion
    put(buff(120), t, .40, 0, .35, 'sfx'); put(buff(121, .86, .205), t + .42, .29, 0, .35, 'sfx'); t += 1.5                                                                      # boof, boof
    [put(jaw(130 + i), t + i * B, .62, .04, .3, 'sfx') for i in range(3)]; t += 2.2                                                                 # she snaps at the air
    put(arooo(1.35, 69, 131), t, .30, -.05, .45, 'sfx'); t += 2.1; put(arooo(2.4, 72, 132), t, .30, .05, .5, 'sfx')                                                        # and sings
    return M, '5_nara_noises'

if __name__ == '__main__':
    for i, piece in enumerate((one, two, three, four, five), 1):
        if len(sys.argv) < 2 or str(i) in sys.argv[1:]: rs.seed(100 + i); finish(*piece())
