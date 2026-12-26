# Checks Nara's sound by measuring, because whoever wrote it could not hear it. Needs matplotlib for the pictures.
#   python3 scripts/nara_check.py        prints every value that matters and draws out/nara_sound/*.png
import os, subprocess, sys
import warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import nara_music as N, instruments as I; from instruments import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from scipy.signal import spectrogram
PIC = N.here + '/../out/nara_sound/'; os.makedirs(PIC, exist_ok=True); B = N.B; db = lambda x: 20 * np.log10(np.maximum(np.abs(x), 1e-7)); NAMES = 'C Db D Eb E F Gb G Ab A Bb B'.split(); nm = lambda m: NAMES[int(m) % 12] + str(int(m) // 12 - 1)

def pitch(x, lo=60, hi=1000, win=1200, hop=120, thr=.12):               # YIN: for every 2.5 ms the time, the pitch in Hz and how clear it is
    x = np.concatenate([np.zeros(win), x, np.zeros(win)]); n = (len(x) - 2 * win) // hop; out = np.zeros((n, 3)); a, b = int(SR / hi), min(int(SR / lo), win - 2); k1 = np.arange(1, win)
    for q in range(n):
        s = x[q * hop:q * hop + 2 * win]; S = np.fft.rfft(s, 4 * win); r = np.fft.irfft(S * np.conj(np.fft.rfft(s[:win], 4 * win)))[:win]; e = np.concatenate([[0], np.cumsum(s ** 2)]); d = e[win] + e[win:2 * win] - e[:win] - 2 * r; c = np.ones(win); c[1:] = d[1:] * k1 / (np.cumsum(d[1:]) + 1e-12)
        t = np.flatnonzero(c[a:b] < thr); k = a + (t[0] if len(t) else np.argmin(c[a:b]))
        while k + 1 < b and c[k + 1] < c[k]: k += 1
        y0, y1, y2 = c[k - 1], c[k], c[k + 1]; p = k + .5 * (y0 - y2) / (y0 - 2 * y1 + y2 + 1e-12); out[q] = (q * hop + (p - win) / 2) / SR, SR / p, 1 - c[k]
    return out.T
def level(x, w=.010): n = int(w * SR); return np.sqrt(np.convolve((x ** 2 if x.ndim == 1 else (x ** 2).mean(1)), np.ones(n) / n, 'same') + 1e-14)
def thirds(x):                                                         # level in third-octave bands, dB
    n = 1 << 14; w = np.hanning(n)[:, None]; P = np.mean([(np.abs(np.fft.rfft(x[i:i + n] * w, axis=0)) ** 2).mean(1) for i in range(0, len(x) - n, n // 2)], 0); f = np.fft.rfftfreq(n, 1 / SR); fc = 1000 * 2.0 ** (np.arange(-13, 13) / 3); return fc, np.array([10 * np.log10(P[(f >= q * 2 ** (-1 / 6)) & (f < q * 2 ** (1 / 6))].sum() + 1e-12) for q in fc])
def notes_check(x, t0, notes, name):                                    # tuning of held notes in cents, and when each note really starts against the beat, in ms
    T, F, C = pitch(x); T = T - t0; e = level(x); te = np.arange(len(x)) / SR - t0; worst = [0, 0]; print(f'  {name}: note, cents off while held, start against the beat')
    line = []
    for i, (b, p, l, g, how) in enumerate(notes):
        a = b * B; k = (T > a + .13) & (T < a + l * B - .05) & (C > .75); c = 1200 * np.log2(np.median(F[k]) / hz(p)) if k.sum() > 4 else np.nan; old = notes[i - 1] if i and abs(notes[i - 1][0] + notes[i - 1][2] - b) < .12 else None; s = np.nan
        if 'o' in how: s = np.nan
        elif old and old[1] != p:                                       # the new pitch is reached (less than 40 cents away)
            q = np.flatnonzero((T > a - .20) & (T < a + .12) & (C > .5) & (np.abs(1200 * np.log2(F / hz(p))) < 40)); s = (T[q[0]] - a) * 1000 if len(q) else np.nan
        else:                                                           # out of silence: half as loud as a moment later
            j = int((a + t0) * SR); top = e[j + int(.06 * SR):j + int(.16 * SR)].mean(); q = np.flatnonzero(e[max(0, j - int(.10 * SR)):j + int(.12 * SR)] > .5 * top); s = (q[0] / SR + max(-.10, -(a + t0))) * 1000 if len(q) else np.nan
        line.append(f'{nm(p)}{how} {c:+.0f}c {s:+.0f}ms'); 
        if l * B > .4 and np.isfinite(c) and 'o' not in how: worst[0] = max(worst[0], abs(c))
        if np.isfinite(s): worst[1] = max(worst[1], abs(s))
    print('   ', ' | '.join(line)); print(f'    held notes: at most {worst[0]:.0f} cents off; starts: at most {worst[1]:.0f} ms off'); return [T, F, C]
def picture(name, mix, t0, solo, notes, res, title):
    z = mix.mean(1); fig, ax = plt.subplots(4, 1, figsize=(20, 18), gridspec_kw={'height_ratios': [3, 2, 1.6, 1.6]}); t1 = len(z) / SR - t0
    for a, x, lab in ((ax[0], z, title + ': the finished mix'),):
        f, tt, S = spectrogram(x, SR, nperseg=4096, noverlap=4096 - 512, nfft=8192); k = f < 9000; d = 10 * np.log10(S[k] + 1e-14); a.pcolormesh(tt - t0, f[k], d, vmin=d.max() - 75, vmax=d.max(), shading='auto', cmap='magma', rasterized=True); a.set_title(lab, loc='left'); a.set_ylabel('Hz')
    if res is not None:
        T, F, C = res; k = C > .75; ax[1].plot(T[k], 12 * np.log2(F[k] / 440) + 69, '.', ms=2.5, color='#2a6fbb', label='measured'); [ax[1].plot([b * B, (b + l) * B], [p, p], color='#d1495b', lw=1.6, label='written' if i == 0 else None) for i, (b, p, l, g, h) in enumerate(notes)]; ps = [n[1] for n in notes]; ax[1].set_ylim(min(ps) - 3, max(ps) + 4); ax[1].legend(loc='upper left'); ax[1].set_ylabel('MIDI note'); ax[1].set_title('pitch of the solo alone against the written notes', loc='left')
    e = level(mix, .050)[::480]; ax[2].plot(np.arange(len(e)) * .01 - t0, 20 * np.log10(e + 1e-6), color='#444'); ax[2].set_ylim(-50, -5); ax[2].set_ylabel('dB'); ax[2].set_title('loudness of the mix (50 ms)', loc='left')
    for (w, x), c in zip(solo.items(), ('#d1495b', '#2a6fbb', '#e0a030', '#3a9d6e', '#8855bb', '#777777')): e = level(x, .20)[::960]; ax[3].plot(np.arange(len(e)) * .02 - t0, 20 * np.log10(e + 1e-6), label=w, color=c)
    ax[3].legend(ncol=6, loc='lower left'); ax[3].set_ylim(-60, 0); ax[3].set_ylabel('dB'); ax[3].set_title('voices on their own, before room and limiter (200 ms)', loc='left'); ax[3].set_xlabel('seconds from the first beat')
    for a in ax: a.set_xlim(-t0, t1); a.grid(alpha=.25)
    plt.tight_layout(); plt.savefig(PIC + name + '.png', dpi=60); plt.close()

CHORD = {'F': (5, 9, 0), 'C': (0, 4, 7), 'Dm': (2, 5, 9), 'Bb': (10, 2, 5), 'A7': (9, 1, 4, 7), 'Gm': (7, 10, 2), 'C7': (0, 4, 7, 10), 'Dm7': (2, 5, 9, 0)}; HEARD = {}; LOW = []; CHORDS = []      # which notes belong to a chord; every bass sound of the piece, where it was put (second in the file, pitch), and every change of chord (second, name)
def listen():                                                          # lets the music script tell what its bass plays, and over which chord
    bass_, put_ = N.bass, N.Stage.put
    def bass(m, *a, **k): x = bass_(m, *a, **k); HEARD[id(x)] = (m, x); return x
    def put(self, x, t, *a, **k):
        if id(x) in HEARD: LOW.append((t + self.t0, HEARD[id(x)][0]))
        return put_(self, x, t, *a, **k)
    def told(play): return lambda prog, end, *a, **k: (CHORDS.extend([(p[0] * B + N.M.t0, p[1]) for p in prog] + [(end * B + N.M.t0, None)]), play(prog, end, *a, **k))[1]
    N.bass, N.Stage.put, N.groove, N.float_ = bass, put, told(N.groove), told(N.float_)
def bass_check(lines):                                                  # does every bass note belong to its chord, and does it stand in a voice's way: a half tone, a tritone or a major seventh in any octave, or a whole tone right beside it
    who = {'whistle': 'Prana', 'reed': 'Koba'}; IV = {1: 'half tone', 6: 'tritone', 11: 'major seventh'}; wrong = []; rub = []
    for t, m in LOW:
        c = [q[1] for q in sorted(CHORDS, key=lambda q: q[0]) if q[0] < t + .01][-1:]
        if c and c[0] and m % 12 not in CHORD[c[0]]: wrong.append(f'{t:.2f} s {nm(m)} under {c[0]}')
        for part, _, _, voice, zero in lines:
            for n in part:
                a, d, i = n[0] * B + zero, abs(n[1] - m), (n[1] - m) % 12
                if min(a + n[2] * B, t + .35) - max(a, t) > .06 and (i in IV or 0 < d < 3) and 'o' not in str(n[4:]): rub.append(f"{t:.2f} s {nm(m)} against {who.get(voice, 'Nara')}'s {nm(n[1])} ({IV.get(i, 'whole tone')}, {d // 12} octaves apart)")
    print(f'  bass: {len(LOW)} notes' + ('' if len(LOW) == len(HEARD) else f', BUT {len(HEARD)} WERE PLAYED') + '; not in their chord:', ' | '.join(wrong) or 'none', '; in the way of a voice:', ' | '.join(rub) or 'none')

def intervals():                                                       # every interval that sounds when all three tunes run at once
    print('\nThree tunes at once: every interval, beat by beat'); IV = ['1', 'm2', 'M2', 'm3', 'M3', '4', 'TT', '5', 'm6', 'M6', 'm7', 'M7']; at = lambda t, S: next((n[1] for n in reversed(S) if n[0] - 1e-6 <= t < n[0] + n[2] - 1e-6), None)
    na = [n[:3] for n in N.later(N.CALL + N.FALL, 0, -12)] + [(12, 53, .7)]; chords = [(0, 'F'), (2, 'C'), (4, 'Dm'), (6, 'Bb'), (8, 'F'), (10, 'C7'), (12, 'F')]; ts = sorted({round(x, 4) for S in (N.HERS2, N.WAG2, na) for n in S for x in (n[0], n[0] + n[2]) if x < 12.4} | {float(c[0]) for c in chords}); bad = []; count = {}
    for a, b in zip(ts, ts[1:] + [12.4]):
        if b - a < .03: continue
        t = (a + b) / 2; v = {'Prana': at(t, N.HERS2), 'Koba': at(t, N.WAG2), 'Nara': at(t, na)}; ch = [c for c in chords if c[0] <= t][-1][1]; row = []
        for x, y in (('Nara', 'Koba'), ('Koba', 'Prana'), ('Nara', 'Prana')):
            if v[x] is None or v[y] is None: continue
            i = (v[y] - v[x]) % 12; row.append(f'{x[0]}-{y[0]} {IV[i]}+{(v[y] - v[x]) // 12}oct'); count[IV[i]] = count.get(IV[i], 0) + (b - a)
            if i in (1, 6, 11): bad.append(f'beat {a:.2f} to {b:.2f} over {ch}: {x} {nm(v[x])} with {y} {nm(v[y])}, {IV[i]}')
        print(f'  {a:5.2f} {ch:3s}', ' '.join(f'{w[0]}:{nm(p) if p else "-":4s}' for w, p in v.items()), ' ', '  '.join(row))
    print('  time spent in each interval, beats:', {k: round(q, 2) for k, q in sorted(count.items(), key=lambda q: -q[1])}); print('  minor seconds, major sevenths, tritones:', *(bad or ['none']), sep='\n    ')
    print('  registers: Nara', nm(min(n[1] for n in na)), 'to', nm(max(n[1] for n in na)), '- Koba', nm(min(n[1] for n in N.WAG2)), 'to', nm(max(n[1] for n in N.WAG2)), '- Prana', nm(min(n[1] for n in N.HERS2)), 'to', nm(max(n[1] for n in N.HERS2)))

def voices():                                                          # what each voice is made of: overtones 1 to 12 on the same written notes
    print('\nOvertones of each voice, dB under the strongest (1st to 12th), centre of the sound, share of the even ones'); rows = {}
    for who, make, ps in (('whistle (Prana)', whistle, (77, 81)), ('reed (Koba)', reed, (65, 72)), ('cello (Nara)', cello, (60, 65)), ('horn (B)', horn, (60, 65)), ('muted trumpet (C)', mute, (60, 65))):
        for p in ps:
            t0, x = make([(0, p, 3)] if make in (whistle, reed) else [(0, p, 3, .85, '')], B); x = x if x.ndim == 1 else x.mean(1); i = int((.55 - t0) * SR); s = x[i:i + int(.75 * SR)]; X = np.abs(np.fft.rfft(s * np.hanning(len(s)), 1 << 18)) ** 2; f = np.fft.rfftfreq(1 << 18, 1 / SR); H = np.array([X[np.abs(f - hz(p) * k) < hz(p) * k * .02 + 3].sum() for k in range(1, 13)]); d = 10 * np.log10(H / H.max() + 1e-9); q = f < 12000
            rows.setdefault(who, []).append(d); print(f'  {who:18s} {nm(p):4s}', ' '.join(f'{v:4.0f}' for v in d), f'  centre {(f[q] * X[q]).sum() / X[q].sum():5.0f} Hz  even {100 * H[1::2].sum() / H.sum():3.0f} %')
    fig, ax = plt.subplots(1, 5, figsize=(20, 4), sharey=True)
    for a, (w, d) in zip(ax, rows.items()): a.bar(np.arange(1, 13), np.mean(d, 0) + 60, bottom=-60, color='#2a6fbb', width=.6); a.set_ylim(-60, 2); a.set_title(w, loc='left'); a.set_xlabel('overtone'); a.grid(axis='y', alpha=.3)
    ax[0].set_ylabel('dB'); plt.tight_layout(); plt.savefig(PIC + 'voices.png', dpi=70); plt.close()

def alive():                                                           # what tells a cello from an organ: how the note starts, how the vibrato comes in, how every overtone moves by itself, how much bow is in it
    print('\nThe cello by itself'); t0, y = cello([(0, 60, 6, .85, '')], B, seed=20); x = y.mean(1); e = level(x, .012); t = np.arange(len(x)) / SR + t0; top = np.median(e[(t > .3) & (t < 1.5)]); a = t[np.flatnonzero(e > .1 * top)[0]]; b = t[np.flatnonzero(e > .9 * top)[0]]; T, F, C = pitch(x); T = T + t0; k = (T > .9) & (T < 2.6); c = 1200 * np.log2(F[k] / hz(60)); z = c - c.mean(); S = np.abs(np.fft.rfft(z * np.hanning(len(z)), 1 << 14)); f = np.fft.rfftfreq(1 << 14, .0025); early = (T > .05) & (T < .16)
    print(f'  start from 10 to 90 %: {1000 * (b - a):.0f} ms; vibrato {f[(f > 3) & (f < 9)][np.argmax(S[(f > 3) & (f < 9)])]:.1f} Hz, +-{z.std() * 2 ** .5:.0f} cents, in the first 0.15 s only +-{1200 * np.std(np.log2(F[early])) * 2 ** .5:.0f}')
    w = 2048; n = np.arange(int((1.0 - t0) * SR), int((2.5 - t0) * SR), 240); H = []
    for i in n: X = np.abs(np.fft.rfft(x[i:i + w] * np.hanning(w), 8 * w)); f0 = np.interp((i + w / 2) / SR + t0, T, F); H.append([X[int(k * f0 * 8 * w / SR) - 10:int(k * f0 * 8 * w / SR) + 11].max() for k in range(1, 13)])
    H = 20 * np.log10(np.array(H)); D = H - H.mean(0); R = np.corrcoef(D.T); print('  overtones 1 to 12 go up and down with the vibrato by (dB, peak to peak):', np.round(np.percentile(D, 97, 0) - np.percentile(D, 3, 0)).astype(int), '; do they move together? mean correlation %.2f (an organ or a pad: 1)' % R[np.triu_indices(12, 1)].mean())
    t0, y = cello([(0, 60, 6, .85, '')], B, seed=20, vib=0); s = y.mean(1)[int((1.0 - t0) * SR):int((2.4 - t0) * SR)]; X = np.abs(np.fft.rfft(s * np.blackman(len(s)))) ** 2; f = np.fft.rfftfreq(len(s), 1 / SR); f0 = np.median(pitch(s)[1]); q = np.round(f / f0); near = (np.abs(f - q * f0) < np.maximum(6, .006 * f)) & (q > 0); r = (f > 100) & (f < 9000); print(f'  tone above bow noise: {10 * np.log10(X[near & r].sum() / X[~near & r].sum()):.0f} dB')

def main():
    ref = wavfile.read(N.here + '/../audio/scene.wav')[1] / 32768; fc, r3 = thirds(ref); print('audio/scene.wav: %.1f LUFS, left/right %+.1f dB' % (N.loudness(ref), db(ref[:, 0].std()) - db(ref[:, 1].std()))); bands = {}; T3 = N.T3; listen()
    only = sys.argv[1:]
    for i, piece in enumerate((N.one, N.two, N.three, N.four, N.five), 1):
        if only and str(i) not in only: continue
        [q.clear() for q in (HEARD, LOW, CHORDS)]; I.rs.seed(100 + i); M, name = piece(); mix = N.finish(M, name); st = {k: v[:M.N] for k, v in M.stems.items()}; print('\n' + name); x16 = wavfile.read(N.OUT + name + '.wav')[1]; pk = np.abs(x16).max()
        for ext in ('m4a', 'mp3'): out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', N.OUT + name + '.' + ext, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1].split(); print('  %s by ffmpeg: %s LUFS, true peak %s dB' % (ext, out[out.index('I:') + 1], out[out.index('Peak:') + 1]))
        d = np.abs(np.diff(mix, axis=0)).max(1); j = int(np.argmax(d)); print('  highest sample %.1f dB, samples at the ceiling: %d, first and last sample %d %d, largest step %.3f at %.2f s, left/right %+.1f dB, both sides alike %.2f' % (db(pk / 32768), (np.abs(x16) >= 32700).sum(), np.abs(x16[0]).max(), np.abs(x16[-1]).max(), d[j], j / SR, db(mix[:, 0].std()) - db(mix[:, 1].std()), np.corrcoef(mix[:, 0], mix[:, 1])[0, 1]))
        res = None; notes = []
        for part, t0, y, who, zero in M.lines:
            if who not in ('cello', 'horn', 'mute'): continue
            r = notes_check(np.concatenate([np.zeros(int(.3 * SR)), y.mean(1)]), .3 - t0 + zero, part, who); shift = zero - M.t0; r[0] = r[0] + shift; part = N.later(part, shift / B); q = (r[0] > part[0][0] * B - .1) & (r[0] < (part[-1][0] + part[-1][2]) * B); r = [v[q] for v in r]; res = r if res is None else [np.concatenate([u, v]) for u, v in zip(res, r)]; notes = notes + part
        if LOW: bass_check(M.lines)
        bb = sum(st.get(k, 0) for k in ('band', 'harp'))
        if 'nara' in st and not np.isscalar(bb): 
            a = level(st['nara'], .3); c = level(bb, .3); k = (a > .25 * a.max()); print('  her voice over the band while she plays: %+.1f dB (unweighted), loudness alone %.1f, band alone %.1f LUFS' % (np.median(db(a[k]) - db(c[k])), N.loudness(st['nara']), N.loudness(bb)))
        picture(name, mix, M.t0, st, notes, res, name); bands[name] = thirds(mix)[1]
    print('\nThird-octave bands against audio/scene.wav, dB (same loudness)'); print('  Hz      ' + ' '.join(f'{int(round(q)):5d}' for q in fc)); print('  scene   ' + ' '.join(f'{q - r3.max():5.0f}' for q in r3)); fig, ax = plt.subplots(figsize=(14, 7)); ax.semilogx(fc, r3 - r3.max(), 'k', lw=3, label='audio/scene.wav, approved')
    g0 = N.loudness(ref)
    for k, v in bands.items(): v = v + (g0 + 15.0); print(f'  {k[:8]:8s}' + ' '.join(f'{q:+5.0f}' for q in v - r3)); ax.semilogx(fc, v - r3.max(), label=k)
    ax.grid(alpha=.3, which='both'); ax.legend(); ax.set_xlabel('Hz'); ax.set_ylabel('dB'); plt.tight_layout(); plt.savefig(PIC + 'bands.png', dpi=70); plt.close(); intervals(); voices(); alive()
if __name__ == '__main__': main() if sys.argv[1:] != ['cello'] else alive()
