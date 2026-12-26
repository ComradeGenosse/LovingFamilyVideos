# The music and the noises of "Nara Comes Out", 80 beats, three times: her voice as a cello, a horn, a muted trumpet. All the rest is worked out once and is the same in all three.
#   python3 scripts/narascene_score.py [cello horn mute]      -> audio/nara/scene_cello.wav, .m4a, .mp3 …      (first: node scripts/narascene_events.mjs)
import copy, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import nara_music as N; from nara_music import *
ev = json.load(open(here + '/../audio/nara_scene_events.json')); M = N.M = Stage(80, 0); rs.seed(300)
def noise_(x, b, g, pan=0.0, wet=.35): was, M.who = M.who, 'noise'; put(x, b * B, g, pan, wet, 'sfx'); M.who = was
def hair(d, b, g, p0, p1, seed, hi=3400): was, M.who = M.who, 'noise'; M.sweep(swish(d, hi, seed), b * B, g, p0, p1, .5); M.who = was

# 0  together: the two of them hum to themselves. Then wind, a shimmer, and the band loses the thread
groove([(0, 'F', 41, 48), (2, 'C', 40, 43)], 4, .55, claps=False, floor=.8); sing(whistle, HERS[:7], .105, -.3, who='prana'); sing(reed, WAG[:12], .085, .3, .35, 'koba')
hair(2.3, 2.6, .15, -.8, .5, 401, 2900); M.who = 'band'; put(bass(38, 1.4), 4 * B, .30, 0, .08); strum('Dm', 4, .5, d=.5, gap=.03); run(4.4, 7.6, 62, 89, .055, p0=.5, p1=-.5); put(swell(3.0 * B), 5 * B, .055, .1, .3)
# 8  glow: nearly nothing. The light comes up, and her instrument plays its first long note (lead)
put(bass(41, 2.0), 8 * B, .40, 0, .12); put(bell(89, 1.8, 2.4), 8 * B, .06, .3, .7); M.who = 'harp'
for b, m in ((8.5, 65), (9.5, 72), (10.5, 77), (11.5, 72), (12, 62), (13, 70), (14, 74), (14.5, 77)): put(harp(m, 2.2), b * B, .062, .3 - .07 * (b - 8), .55)
M.who = 'band'; put(bass(46, 1.6), 12 * B, .26, 0, .1); hair(2.2, 12.4, .11, .7, -.5, 402, 3000); put(swell(2.4 * B), 13.6 * B, .06, 0, .4); run(14.7, 15.95, 53, 91, .10)
# 16  entrance: half as fast
float_([(16, 'F', 41), (18, 'C', 40), (20, 'Dm', 38), (22, 'Bb', 46), (24, 'F', 45), (26, 'C7', 36), (28, 'Dm7', 38), (30, 'C7', 36)], 32); put(kick(), 16 * B, .30, 0, .06); put(bell(89, 1.6, 2.6), 16 * B, .07, -.3, .6)
P([(26, 88, .8), (26 + T3, 86, .7), (27 + T3 / 2, 84, .6)], bell, .038, .35, .6, d=1.0, dec=5); run(23.0, 23.95, 60, 84, .06); run(30.7, 31.9, 58, 82, .06, NINTH, .5, -.3)
for i, b in enumerate((17.6, 20.4, 23.6, 26.2, 29.0)): hair(1.35, b, .13, (-.6, .6)[i % 2], (.5, -.5)[i % 2], 60 + i)
# 32  stare: the wag of a tail, tick, tick … and it stops. Two heads tilt: plink, plonk
put(bass(41, .6), 32 * B, .32, 0, .05)
for i in range(4): put(shaker(i % 2 == 0), (32 + .5 * i) * B, .07, .3, .1); put(marimba((65, 69)[i % 2], .2), (32 + .5 * i) * B, .09, .3, .2)
put(marimba(65, .2), 34 * B, .10, .3, .2); put(pizz(65, .4), 35.4 * B, .34, -.35, .35); put(pizz(60, .5), 35.8 * B, .36, .35, .35); put(swell(1.4 * B), 36.5 * B, .05, .4, .3)
# 38  toss: hair flies, and a blink
float_([(38, 'Bb', 46), (40, 'F', 45), (42, 'C7', 36), (44, 'Dm7', 38)], 46, .9, drums=False); hair(.60, 40.05, .30, .7, -.6, 410, 3800); run(40.0, 41.2, 65, 91, .075, p0=.5, p1=-.4); put(bell(96, 1.2, 3.2), 43.0 * B, .075, .2, .6); put(bell(89, 1.0, 3.4), 43.9 * B, .05, .3, .6); hair(.50, 45.8, .20, -.5, .6, 411, 3900)
put(pizz(48, .5), 46 * B, .28, -.1, .3); put(bass(36, .7), 46 * B, .32, 0, .05); put(shaker(True), 47 * B, .05, .3, .1)
# 48  arooo: the band falls over its own feet, then snap, snap, snap
P([(48.9, 71, .7), (49.25, 72, .8)], marimba, .17, .35, .4); put(pizz(54, .4), 49.6 * B, .26, -.3, .3); put(kick(), 49.85 * B, .30, 0, .03); put(shaker(True), 50.2 * B, .09, .3, .1); put(shaker(), 50.32 * B, .07, .35, .1); put(shaker(), 50.4 * B, .05, .4, .1); strum('C', 50.6, .45, True)
snapped(51, .34); [noise_(jaw(130 + i), 51 + i, .50, .04, .3) for i in range(3)]; M.who = 'band'
# 54  looks: "did you hear that?" "I did not say anything." And behind them she starts again
put(marimba(77, .15), 54.72 * B, .10, -.35, .3); put(marimba(72, .15), 54.9 * B, .10, .35, .3); sing(whistle, [(56.0, 72, .4), (56.45, 77, .9)], .13, -.35, who='prana'); sing(reed, [(57.2, 69, .4), (57.65, 65, .9)], .12, .35, .35, 'koba'); put(filt(arooo(1.35, 72, 72), 150, 2400), 56.45 * B, .11, .05, .9, 'sfx'); put(pizz(53, .4), 59.0 * B, .26, 0, .3)
# 60  trio: three tunes at once
pickup(60, .9); [put(brush(), b * B, .05 + .07 * (b - 59), -.1, .25) for b in np.arange(59, 61, .25)]
groove([(61, 'F', 41, 48), (63, 'C', 40, 36), (65, 'Dm', 38, 45), (67, 'Bb', 46, 41)], 69, .82, floor=.72); sing(whistle, later(HERS, 61), .135, -.38, who='prana'); sing(reed, later(WAG2[:24], 61), .115, .40, .35, 'koba')
P([(67.1, 72)], pizz, .26, -.35, .3); P([(68.1, 74)], pizz, .26, 0, .3); P([(69.1, 77)], pizz, .28, .35, .3); put(bass(41, .8), 69 * B, .40, 0, .05); strum('F', 69, .9, d=.7)
howling('reed', 77, 71.75, 2.35, .085, .4); howling('whistle', 81, 72.3, 2.1, .085, -.4); M.who = 'band'
P([(74.9, 72, .7), (75.15, 69, .7), (75.4, 65, .8)], pizz, .30, -.1, .3); pickup(76, .9); curtain(77, .95); run(77.05, 78.3, 65, 89, .07); snapped_last = snap(53, seed=60); M.who = 'nara'; put(snapped_last, 78.5 * B, .36, 0, .35); noise_(jaw(140), 78.5, .55, .02, .35)
# paws. Hers are small and soft with hair behind them
M.who = 'noise'; near = lambda s: min(1.0, 1.7 / s['dist'])
for i, s in enumerate(ev['steps']):
    g = near(s) * (.35 + .65 * s['amp']); side = .5 * s['pan'] + (-.14 if s['foot'][1] == 'L' else .14)
    if s['who'] == 'nara': put(pad(70 + i, 1 if s['foot'][0] == 'F' else .85), s['t'] - .03, (.40 if s['slow'] else .26) * g * (1 if s['foot'][0] == 'F' else .55), side, .45, 'sfx'); continue
    put(paw(), s['t'], .085 * g * rs.uniform(.75, 1.1), side, .3, 'sfx')
    if s['who'] == 'koba': put(noise(.02, 3800, 9500, 330), s['t'] + .004, .035 * g, side, .3, 'sfx')
    elif s['foot'][0] == 'F' and s['amp'] > .3: [put(tag(f), s['t'] + .01 * k, .0085 * g, side, .4, 'sfx') for k, f in enumerate((5230, 7110, 8870))]
BAND = M

# ---- her voice. low: how far she steps down when all three sing (a trumpet does not go that low)
VOICES = { 'cello': (cello, 1.0, .42, -12, 1.08), 'horn': (horn, .39, .75, -12, .42), 'mute': (mute, .47, .50, 0, .36) }
SONG = [('glow', [(10, 60, 3, .62, ''), (13, 57, 1.6, .52, '~')], 1), ('entrance', later(CALL + FALL + REST, 16), 1), ('toss', [(40, 65, 2, .85, '/'), (42, 64, T3, .74, '~'), (42 + T3, 62, T3, .68, '~'), (42 + 2 * T3, 60, T3, .62, '~'), (44, 57, 1.7, .60, '~')], .9), ('arooo', [(48.1, 72, 2.6, .60, 'o')], 1), ('low', None, 0), ('howl', [(70.9, 72, 2.9, .60, 'o')], .95), ('end', [(77, 65, 1.35, .78, '')], .9)]
SEEDS = { 'glow': 6, 'entrance': 103, 'toss': 17, 'arooo': 17, 'low': 55, 'howl': 17, 'end': 6 }
if __name__ == '__main__':
    for name in sys.argv[1:] or VOICES:
        voice, g, wet, low, g2 = VOICES[name]; M = N.M = copy.deepcopy(BAND); rs.seed(400)
        for part, notes, k in SONG:
            how = {'seed': SEEDS[part]} if voice is cello else {}
            if part == 'low': sing(voice, later(CALL, 61, low) + [(69, 65 + low, 1.1, .78, '/')], g2, 0, wet * .85, 'nara', **how)
            else: sing(voice, notes, g * k, 0, wet, 'nara', **how)
        rs.seed(500); finish(M, 'scene_' + name, fade=.35)
