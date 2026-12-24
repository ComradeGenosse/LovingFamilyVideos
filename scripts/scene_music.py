# "Koba Comes Out": original score and sound effects. 128 beats a minute, F major, 80 beats. Prana's voice is the whistle (her tune from the first film), Koba's is the reed.
# node scripts/scene_events.mjs && python3 scripts/scene_music.py   ->  audio/scene.wav
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from instruments import *
here = os.path.dirname(os.path.abspath(__file__)); ev = json.load(open(here + '/../audio/scene_events.json')); B = 60 / ev['bpm']; M = Mix(ev['duration']); put = M.put
def P(notes, inst, g, pan=0.0, wet=.3, **k):                          # a run of single notes: (beat, pitch[, loudness])
    for n in notes: put(inst(n[1], **k), n[0] * B, g * (n[2] if len(n) > 2 else 1), pan, wet)
def sing(voice, notes, g, pan, wet=.45): t0, x = voice(notes, B); put(x, t0, g, pan, wet)
CH = {'F': [60, 65, 69, 72], 'C': [60, 64, 67, 72], 'Dm': [62, 65, 69, 74], 'Bb': [62, 65, 70, 74], 'A7': [61, 64, 69, 73], 'Gm': [62, 67, 70, 74], 'C7': [60, 64, 70, 72]}
def strum(c, b, g=1.0, up=False, d=.26, gap=.009): [put(uke(m, d), b * B + i * gap, .17 * g, -.35, .15) for i, m in enumerate((CH[c] if isinstance(c, str) else c)[::-1 if up else 1])]
def groove(prog, end, full=1.0, claps=True):                           # bass on the beats, ukulele off them, marimba underneath, shaker, kick and clap
    for b0, c, r1, r2 in prog:
        put(bass(r1), b0 * B, .42, 0, .04)
        if b0 + 1 < end: put(bass(r2), (b0 + 1) * B, .36, 0, .04)
        for off, g, up in [(.5, .8, 0), (1.5, .85, 0), (1.75, .5, 1), (1.0, .28, 0)]:
            if b0 + off < end: strum(c, b0 + off, g * full, up)
        for off in (0, .5, 1, 1.5):
            if b0 + off < end: put(marimba(CH[c][int(off * 2) % 4], .3), (b0 + off) * B, .10 * full, .45, .25)
    a = prog[0][0]
    for b in np.arange(a, end, .25): on = abs((b - a) % .5) < 1e-6; put(shaker(on), b * B, (.10 if on else .055) * full, .3, .08)
    for i, b in enumerate(np.arange(a, end, 1)): put(*((clap(), b * B, .17 * full, -.05, .35) if i % 2 else (kick(), b * B, .5 * full, 0, .02))) if claps or not i % 2 else None

# ---- house, beats 0-9: the tiptoe of the first film while the door goes up
P([(0, 53, .8), (.5, 60, .5), (1, 57, .6), (1.5, 60, .45), (2, 52, .8), (2.5, 60, .5), (3, 55, .6), (3.5, 58, .45), (4, 50, .85), (4.5, 57, .5), (5, 53, .65), (5.5, 57, .5), (6, 46, .9), (6.5, 58, .55), (7, 48, .85), (7.5, 58, .6)], pizz, .34, -.25, .35)
P([(0, 72, .8), (1, 69, .6), (2, 72, .7), (3, 67, .6), (4, 69, .8), (5, 65, .6), (6, 70, .8), (7, 67, .7)], pizz, .13, .3, .45, d=.3)
P([(0, 41), (2, 40), (4, 38), (6, 46), (7, 48)], bass, .34, 0, .05, d=.45)
for b in np.arange(1.5, 7.6, 1): put(noise(.05, 5000, 11000, 70), b * B, .10, .4, .1)
P([(3, 72), (3.5, 70), (5, 69), (5.5, 65)], marimba, .22, .35, .4)
P([(7.6 + i * .06, m) for i, m in enumerate([77, 81, 84, 89])], bell, .13, .3, .5)
P([(8, 60, .8), (8.25, 62, .85), (8.5, 64, .95), (8.75, 67, 1.05)], uke, .36, -.2, .25); P([(8, 48), (8.5, 52), (8.75, 55)], pizz, .30, .2, .25); put(swell(.9 * B), 8.1 * B, .06, .2, .2)

# ---- out, 9-17: she's off, with her own tune
groove([(9, 'F', 41, 48), (11, 'C', 40, 43), (13, 'Dm', 38, 45), (15, 'Bb', 46, 41)], 17)
HERS = [(0, 72, .5), (.5, 77, .5), (1, 81, .75), (1.75, 79, .25), (2, 77, .5), (2.5, 79, .5), (3, 76, .75), (3.75, 72, .25), (4, 74, .5), (4.5, 77, .5), (5, 81, .75), (5.75, 82, .25), (6, 82, .5), (6.5, 86, .5), (7, 84, .9)]
sing(whistle, [(9 + b, m, l) for b, m, l in HERS], .15, .08); P([(15, 82), (15.5, 86), (16, 84)], bell, .05, .35, .5, d=.7, dec=6)

# ---- wait, 17-27: the band runs out of road with her
put(bass(43), 17 * B, .40, 0, .05); strum('Gm', 17.5, .7); put(bass(48), 18 * B, .36, 0, .05); strum('C7', 18.5, .6); [put(shaker(b % 1 == 0), b * B, g, .3, .08) for b, g in ((17, .09), (17.5, .07), (18, .06), (18.5, .04))]
P([(18.94, 60, 1.0), (18.94, 48, 1.0)], pizz, .34, -.1, .4, d=.6)
P([(19.9, 72, .7), (20.4, 71, .9)], marimba, .26, .1, .45)                          # and?
P([(21.0, 57, .7), (21.35, 58, .8), (21.7, 60, 1)], pizz, .32, -.2, .4); put(bass(36, 1.2), 21.7 * B, .30, 0, .1)      # she looks round
P([(22.5, 55, .6), (23.0, 52, .75)], pizz, .30, .15, .45)
P([(23.95, 72, .8), (24.15, 74, .9), (24.35, 76, 1.1)], marimba, .32, .1, .4); P([(24.4, 88)], bell, .06, .3, .6, d=.9)   # head tilt: a question
P([(25.2, 62, .7), (25.55, 60, .8)], pizz, .30, -.2, .4)

# ---- peek, 27-39: somebody is there. low tiptoe, a nose, two ears ...
P([(27, 38, 1), (27.5, 45, .7), (28, 41, .9)], pizz, .42, .15, .4, d=.5)
sing(reed, [(28.55, 62, .12), (28.7, 65, .35)], .13, .35); P([(29.35, 81, .8), (29.5, 84, 1)], bell, .085, .4, .55, d=.8)     # the nose; the ears
P([(30, 50, .7), (30.25, 53, .75), (30.5, 56, .85), (30.75, 59, 1)], pizz, .34, .2, .35)
put(slide(79, 53, .20, 4), 30.98 * B, .11, .4, .35); put(noise(.16, 1800, 9000, 16, .03), 30.98 * B, .10, .45, .3); put(bass(38, .5), 31.45 * B, .34, .1, .1); put(marimba(50, .4), 31.45 * B, .20, .3, .3)   # gone again
P([(32.0, 86, .6)], marimba, .20, .35, .6)
P([(33.0, 57, .55), (33.2, 58, .6), (33.4, 59, .7), (33.6, 60, .8), (33.8, 61, .9)], pizz, .36, .3, .35); sing(reed, [(34.0, 62, .5)], .125, .35)     # creeping back
P([(34.0, 50, .8), (34.5, 53, .6)], pizz, .34, .1, .4)
sing(reed, [(34.9, 65, .16), (35.1, 68, .16), (35.3, 71, .55)], .13, .35); P([(35.32, 83)], bell, .05, .4, .6, d=.8)          # he tilts his head
P([(36.0, 53, .8), (36.5, 57, .7), (36.75, 58, .7), (37.0, 60, .8), (37.25, 64, .95)], pizz, .34, .2, .35)
strum([53, 60, 65, 69, 72], 37.5, 1.35, d=.9, gap=.016); put(bass(41, .7), 37.5 * B, .42, 0, .05); P([(37.5, 84), (37.6, 89)], bell, .10, .4, .55); strum('F', 38.5, .55); P([(38, 69, .8), (38.25, 65, .7), (38.5, 69, .8), (38.75, 65, .7)], marimba, .18, .4, .3)   # and smiles

# ---- call, 39-47: she asks, he answers
for b0, c, r in [(39, 'F', 41), (41, 'C', 40), (43, 'F', 41), (45, 'C7', 36)]: put(bass(r), b0 * B, .36, 0, .05); [strum(c, b0 + o, .45 if b0 < 45 else .7) for o in (.5, 1.5)]
for b in np.arange(39, 47, .5): put(shaker(b % 1 == 0), b * B, .055 if b < 45 else .085, .3, .08)
P([(40.2, 72, .9), (40.4, 76, 1), (40.6, 79, 1.15)], marimba, .33, -.35, .4); P([(40.62, 91)], bell, .045, -.3, .6, d=.8)
sing(reed, [(41.4, 60, .16), (41.6, 64, .16), (41.8, 67, .5)], .14, .4)
P([(42.5, 79, 1), (42.7, 76, .95), (42.9, 72, 1.1)], marimba, .33, -.35, .4)
sing(reed, [(43.4, 67, .16), (43.6, 64, .16), (43.8, 60, .5)], .14, .4)
P([(45, 60, .6), (45.25, 62, .65), (45.5, 64, .7), (45.75, 65, .75), (46, 67, .8), (46.25, 69, .9), (46.5, 70, 1), (46.75, 71, 1.1)], uke, .36, .15, .25); [put(brush(), b * B, .05 + .09 * (b - 45) / 2, -.1, .25) for b in np.arange(45, 47, .25)]; put(swell(B), 46 * B, .07, .2, .2)

# ---- koba, 47-57: his tune has the wag in it
groove([(47, 'F', 41, 48), (49, 'A7', 45, 40), (51, 'Dm', 38, 45), (53, 'Bb', 46, 41), (55, 'C', 36, 43)], 57)
HIS = [(0, 65, .5), (.5, 69, .25), (.75, 65, .25), (1, 72, .72), (1.75, 70, .25), (2, 69, .5), (2.5, 73, .25), (2.75, 69, .25), (3, 76, .72), (3.75, 74, .25), (4, 74, .5), (4.5, 77, .25), (4.75, 74, .25), (5, 81, .72), (5.75, 79, .25), (6, 77, .5), (6.5, 74, .25), (6.75, 77, .25), (7, 70, .45), (7.5, 74, .45), (8, 72, .5), (8.5, 76, .25), (8.75, 72, .25), (9, 79, .72), (9.75, 76, .25), (10, 77, .4)]
sing(reed, [(47 + b, m, l) for b, m, l in HIS], .125, .10, .35)
sing(whistle, [(54, 82, .9), (55, 84, .9), (56, 88, .7), (56.75, 86, .25), (57, 84, .45)], .085, -.25)                       # she hums along when he gets near
put(bass(41, .7), 57 * B, .40, 0, .05); strum('F', 57, .8, d=.5)

# ---- nose to nose, 57-63: the band holds its breath, and he kisses her
P([(58, 89, .8), (58.5, 84, .6), (59, 88, .8), (59.5, 84, .5)], bell, .045, 0, .7, d=1.2, dec=3); P([(58, 53, .7), (59, 52, .7)], pizz, .26, -.1, .45)
put(slide(77, 91, .16, 1), 59.74 * B, .065, .2, .5); P([(60.2, 96)], bell, .11, -.3, .6, d=1.2, dec=3.4); P([(60.22, 65)], pizz, .32, -.3, .4)
P([(60.7, 72, .8), (60.85, 69, .8), (61.0, 65, .85), (61.15, 60, .9)], pizz, .32, .25, .35); put(bass(41, .7, .35), 61.3 * B, .42, .1, .1); strum('Bb', 61.3, .7, d=.5)     # and bows: play with me
P([(62, 67, .8), (62.25, 69, .85), (62.5, 70, .95), (62.75, 71, 1.1)], uke, .36, -.15, .25); [put(brush(), b * B, .05 + .10 * (b - 62), -.1, .25) for b in np.arange(62, 63, .25)]; put(swell(B), 62 * B, .06, .2, .2)

# ---- pair, 63-80: both tunes at once
groove([(63, 'F', 41, 48), (65, 'C', 40, 43), (67, 'Dm', 38, 45)], 69)
sing(whistle, [(63 + b, m, l) for b, m, l in HERS[:11]] + [(68, 81, .8)], .14, -.15)
WAG = [(0, 57, .5), (.5, 60, .5), (1, 65, .25), (1.25, 69, .25), (1.5, 65, .25), (1.75, 69, .25), (2, 64, .5), (2.5, 67, .5), (3, 60, .25), (3.25, 64, .25), (3.5, 60, .25), (3.75, 64, .25), (4, 62, .5), (4.5, 65, .5), (5, 69, .25), (5.25, 65, .25), (5.5, 69, .25), (5.75, 65, .22)]
sing(reed, [(63 + b, m, l) for b, m, l in WAG], .10, .25, .35)
put(bass(48, .8), 69 * B, .38, 0, .05); strum('C', 69, .6, d=.6)
P([(69.2, 72, .9), (69.4, 76, 1), (69.6, 79, 1.15)], marimba, .34, -.3, .4); P([(69.62, 91)], bell, .05, -.3, .6, d=.8)             # she tilts
sing(reed, [(70.5, 60, .16), (70.7, 64, .16), (70.9, 67, .5)], .14, .35)                                                             # he does it too
P([(71.8, 79, .9), (72.0, 81, 1), (72.2, 84, 1.15)], marimba, .34, -.3, .4); sing(reed, [(71.8, 67, .16), (72.0, 69, .16), (72.2, 72, .6)], .13, .35); P([(72.3, 96)], bell, .05, 0, .6, d=1)      # together
P([(73.0, 57, .7), (73.6, 55, .7), (74.1, 53, .8)], pizz, .30, 0, .4)
P([(75.65, 71, .8), (75.9, 72, 1)], marimba, .28, -.25, .45)                                                                          # did you just ... ?
for i, m in enumerate([65, 69, 72, 77, 81, 84]): b = 76 + i / 6; put(pizz(m), b * B, .34, -.3 + .1 * i, .3); put(marimba(m), b * B, .22, .2, .3)
for i, m in enumerate([53, 60, 65, 69, 72, 77]): put(uke(m, 1.3), 77 * B + i * .016, .24, -.3 + .1 * i, .4)
put(bass(41, 1.0), 77 * B, .45); put(bell(89, 1.6, 2.8), 77 * B, .16, .25, .6); put(bell(96, 1.4, 3.2), 77 * B + .06, .09, .4, .6)
sing(whistle, [(77, 84, 1.7)], .075, -.25); sing(reed, [(77, 69, 1.7)], .055, .25); P([(77.75, 77, .8), (78, 81, .75), (78.25, 77, .65), (78.5, 81, .55), (78.75, 77, .4)], marimba, .16, .35, .4)

# ---- noises
d0, d1 = ev['door']['start'], ev['door']['end']; put(motor(d1 - d0), d0, .040, .05, .35, 'sfx')
for x in np.arange(d0 + .1, d1, .135): put(noise(.05, 1200, 5200, 90), x + rs.uniform(-.012, .012), .045 * rs.uniform(.5, 1), rs.uniform(-.3, .3), .5, 'sfx')
put(thunk(82), d0, .30, 0, .5, 'sfx'); put(thunk(70), d1, .24, 0, .5, 'sfx')
near = lambda s: min(1.0, 1.7 / s['dist'])
for s in ev['steps']:                                                  # paws on concrete; Prana's tag jingles, Koba's claws click a little
    g = near(s) * (.35 + .65 * s['amp']) * (.62 if s['amp'] < .5 or s['dist'] > 1.9 else 1); pan = .5 * s['pan'] + (-.12 if s['foot'][1] == 'L' else .12); put(paw(), s['t'], .085 * g * rs.uniform(.75, 1.1), pan, .3, 'sfx')
    if s['who'] == 'koba': put(noise(.02, 3800, 9500, 330), s['t'] + .004, .035 * g * rs.uniform(.6, 1.1), pan, .3, 'sfx')
    elif s['foot'][0] == 'F' and s['amp'] > .3: [put(tag(f), s['t'] + rs.uniform(0, .03), .0085 * g, pan, .4, 'sfx') for f in (5230, 7110, 8870)]
for c in ev['calls']:
    pan = .5 * c['pan']
    if c['kind'] == 'boof':
        x = boof(1.0 if c['who'] == 'prana' else 1.16); put(x, c['t'] - .02, .42, pan, .35, 'sfx')
        if c['who'] == 'prana': put(filt(x, 200, 1500), c['t'] + .27, .085, .25, .9, 'sfx'); put(filt(x, 200, 1000), c['t'] + .54, .035, .35, .9, 'sfx')   # and the garage says it back
    elif c['kind'] == 'sniff': put(sniff(), c['t'] - .04, .095 * (1 if c['who'] == 'koba' else .85), pan, .2, 'sfx')
    else: put(slurp(), c['t'] - .06, .26, pan, .25, 'sfx')
d0, d1 = ev['door2']['start'], ev['door2']['end']; put(motor(d1 - d0) * .94, d0, .030, .45, .35, 'sfx'); put(thunk(78), d0, .20, .45, .5, 'sfx'); put(thunk(66), d1, .17, .45, .5, 'sfx')      # the right-hand door follows
for x in np.arange(d0 + .16, d1, .135): put(noise(.05, 1200, 5200, 90), x + rs.uniform(-.012, .012), .030 * rs.uniform(.5, 1), rs.uniform(.15, .7), .5, 'sfx')
air = filt(rs.randn(M.N), 120, 700); put(air * (1 + .4 * np.sin(np.arange(M.N) / SR * .9)), 0, .006, 0, 0, 'sfx')

mix = M.write(here + '/../audio/scene.wav', .5); r = [20 * np.log10(np.sqrt((mix[i:i + SR] ** 2).mean()) + 1e-9) for i in range(0, M.N, SR)]; print('peak %.2f' % np.abs(mix).max(), 'loudness second by second, dB', np.round(r).astype(int).tolist())
