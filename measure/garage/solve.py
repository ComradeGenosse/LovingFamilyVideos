"""Bundle adjustment of the garage photographs. Owner: survey.
  python3 measure/garage/solve.py            solves again (15 seconds) and says how far the result is from the published cams.json
  python3 measure/garage/solve.py --write    also writes cams.json and solution.json
Part 1 solves room and cameras together from points.json, part 2 places the cars and the things with the cameras held fixed.
A point is [x, y, z]; each coordinate is a number, a named unknown ("wallL", also "wallL+0.05" or "ry0-2.44"), "F" (height of the floor at that z),
"?" (free for this one observation: the observation only says that the pixel lies on that line) or "~" (unknown that belongs to this point)."""
import json, sys, re, os, numpy as np
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 1245, 1653
def rot(r):  # Rodrigues, for one vector
    t = np.linalg.norm(r)
    if t < 1e-12: return np.eye(3)
    k = r / t; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def look(pos, at, roll=0):  # camera axes: x right, y up, z backward (as in three.js); returns the rotation world -> camera
    pos, at = np.array(pos, float), np.array(at, float); b = pos - at; b /= np.linalg.norm(b); r = np.cross([0, 1, 0], b); r /= np.linalg.norm(r); u = np.cross(b, r); R = np.stack([r, u, b]); c, s = np.cos(roll), np.sin(roll); return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]) @ R
def rvec(R):
    import cv2
    return cv2.Rodrigues(R)[0][:, 0]
class Problem:
    def __init__(s, D, photos=None):
        s.D = D; s.photos = [p for p in D['photos'] if photos is None or p in photos]; s.names = []; s.x0 = []; s.sig = []; s.ref = []; s.idx = {}
        for n, (v, sg) in D['unknowns'].items(): s.var(n, v, sg)
        s.obs = []
        for p in s.photos:
            for o in D['photos'][p]['obs']:
                nm, u, v = o[0], o[1], o[2]; w = o[3] if len(o) > 3 else 1.0; d = D['points'].get(nm)
                if d is None: raise SystemExit(f'{p}: no point {nm}')
                s.obs.append([p, nm, u, v, w, d])
        s.cam = {}
        for p in s.photos:
            c = D['photos'][p]; s.cam[p] = len(s.x0); R = look(c['pos'], c['at'], np.radians(c.get('roll', 0))); rv = rvec(R)
            for k, (val, sg) in enumerate(zip([*c['pos'], *rv, c['f'][0], c.get('k', [0, 0.02])[0]], [None] * 6 + [c['f'][1], c.get('k', [0, 0.02])[1]])): s.names.append(f'{p}.{"px py pz rx ry rz f k".split()[k]}'); s.x0.append(val); s.sig.append(sg); s.ref.append(val)
        s.rows = []
        for i, (p, nm, u, v, w, d) in enumerate(s.obs):
            r = []
            for a, e in enumerate(d):
                if e == '?':
                    # start value of the free coordinate: given per axis
                    n = f'_{i}.{a}'; s.var(n, [0.5, 1.2, -3.0][a], None); r.append(('v', s.idx[n], 0, 1))
                elif e == '~': n = f'{nm}.{"xyz"[a]}'; n in s.idx or s.var(n, D.get('start', {}).get(nm, [0.5, 1.2, -3.0])[a], None); r.append(('v', s.idx[n], 0, 1))
                elif isinstance(e, str) and re.fullmatch(r'F(\+[\d.]+)?', e): r.append(('F', 0, float(e[2:] or 0), 1))
                elif e == 'C': r.append(('C', 0, 0, 1))
                elif isinstance(e, str):
                    m = re.fullmatch(r'(-?)([A-Za-z]\w*)\s*(?:([+-])\s*([\d.]+))?', e); assert m, e; r.append(('v', s.idx[m[2]], (float(m[4]) * (1 if m[3] == '+' else -1)) if m[4] else 0, -1 if m[1] else 1))
                else: r.append(('c', 0, float(e), 1))
            s.rows.append(r)
        s.x0 = np.array(s.x0, float)
        n = len(s.obs); s.A = np.zeros((n, 3)); s.I = np.full((n, 3), -1); s.G = np.ones((n, 3)); s.Fl = np.zeros(n, bool); s.Cl = np.zeros(n, bool)
        for i, r in enumerate(s.rows):
            for a, (t, j, c, g) in enumerate(r):
                s.A[i, a] = c; s.G[i, a] = g
                if t == 'v': s.I[i, a] = j
                if t == 'F': s.Fl[i] = True
                if t == 'C': s.Cl[i] = True
        s.uv = np.array([[o[2], o[3]] for o in s.obs], float); s.w = np.array([o[4] for o in s.obs]); s.P = np.array([s.cam[o[0]] for o in s.obs]); s.pi = np.array([s.photos.index(o[0]) for o in s.obs])
        s.dist = []
        for a, b, d, sg in D.get('dist', []):
            ia = next((i for i, o in enumerate(s.obs) if o[1] == a), None); ib = next((i for i, o in enumerate(s.obs) if o[1] == b), None)
            if ia is not None and ib is not None: s.dist.append((ia, ib, d, sg))
        s.prior = [(i, s.ref[i], sg) for i, sg in enumerate(s.sig) if sg]
        # starting values of free coordinates: the point of the line that lies nearest to the ray
    def var(s, n, v, sg): s.idx[n] = len(s.x0); s.names.append(n); s.x0.append(v); s.sig.append(sg); s.ref.append(v)
    def xyz(s, x):
        X = s.A + s.G * np.where(s.I >= 0, x[np.maximum(s.I, 0)], 0); f = s.Fl; X[f, 1] = s.A[f, 1] + x[s.idx['floorSlope']] * -X[f, 2]; c = s.Cl; g = lambda n: x[s.idx[n]]
        if c.any(): X[c, 1] = g('hf0') + (g('hf1') - g('hf0')) * (X[c, 2] - g('zW')) / (g('zbF') - g('zW'))
        return X
    def project(s, x, X=None):
        X = s.xyz(x) if X is None else X; R = np.stack([rot(x[s.cam[p] + 3:s.cam[p] + 6]) for p in s.photos])[s.pi]; C = np.stack([x[s.cam[p]:s.cam[p] + 3] for p in s.photos])[s.pi]
        q = np.einsum('nij,nj->ni', R, X - C); z = np.minimum(q[:, 2], -0.05); a, b = q[:, 0] / -z, q[:, 1] / -z; f, k = x[s.P + 6], x[s.P + 7]; r2 = a * a + b * b; d = 1 + k * r2
        return np.stack([W / 2 + f * a * d, H / 2 - f * b * d], 1), q[:, 2]
    def res(s, x):
        q, z = s.project(x); r = (q - s.uv) * s.w[:, None]; r = np.where((z > -0.05)[:, None], 300.0, r); r = np.clip(r, -3000, 3000)
        X = s.xyz(x); return np.concatenate([r.ravel(), [(x[i] - v) / sg for i, v, sg in s.prior], [(np.linalg.norm(X[a] - X[b]) - d) / sg for a, b, d, sg in s.dist]])
    def sparsity(s):
        n = len(s.obs); M = lil_matrix((2 * n + len(s.prior) + len(s.dist), len(s.x0)), dtype=int); fs = s.idx['floorSlope']
        for i in range(n):
            for k in (2 * i, 2 * i + 1):
                M[k, s.P[i]:s.P[i] + 8] = 1
                for a in range(3):
                    if s.I[i, a] >= 0: M[k, s.I[i, a]] = 1
                if s.Fl[i]: M[k, fs] = 1
                if s.Cl[i]:
                    for nm in ('hf0', 'hf1', 'zW', 'zbF'): M[k, s.idx[nm]] = 1
        for j, (i, _, _) in enumerate(s.prior): M[2 * n + j, i] = 1
        for j, (a, b, _, _) in enumerate(s.dist):
            for i in (a, b):
                for c in range(3):
                    if s.I[i, c] >= 0: M[2 * n + len(s.prior) + j, s.I[i, c]] = 1
                if s.Fl[i]: M[2 * n + len(s.prior) + j, fs] = 1
        return M
    def init_free(s, x):  # put every free coordinate where the line comes nearest to the ray
        for i, r in enumerate(s.I):
            fr = [a for a in range(3) if s.names[s.I[i, a]].startswith('_') and s.I[i, a] >= 0]
            if len(fr) != 1: continue
            a = fr[0]; j = s.I[i, a]; best = None; lo, hi = [(-2, 5), (-0.1, 3.2), (-7, 0.3)][a]
            for t in np.linspace(lo, hi, 60):
                x[j] = t; X = s.xyz(x)[i]; c = s.P[i]; q = rot(x[c + 3:c + 6]) @ (X - x[c:c + 3])
                if q[2] > -0.05: continue
                e = np.hypot(W / 2 + x[c + 6] * q[0] / -q[2] - s.uv[i, 0], H / 2 - x[c + 6] * q[1] / -q[2] - s.uv[i, 1])
                if best is None or e < best[0]: best = (e, t)
            x[j] = best[1] if best else x[j]
        return x
    def solve(s, x=None, f_scale=2.0, nfev=200, only=None, verbose=0):
        x = s.x0.copy() if x is None else x; S = s.sparsity()
        r = least_squares(s.res, x, jac_sparsity=S, loss='soft_l1', f_scale=f_scale, x_scale='jac', max_nfev=nfev, verbose=verbose); return r
def camera(s, x, p):
    c = s.cam[p]; R = rot(x[c + 3:c + 6]); C = x[c:c + 3]; at = C - R[2]; f = x[c + 6]
    return dict(pos=[round(float(v), 4) for v in C], at=[round(float(v), 4) for v in at], up=[round(float(v), 5) for v in R[1]], fov=round(float(np.degrees(2 * np.arctan(H / 2 / f))), 3), f=round(float(f), 1), k=round(float(x[c + 7]), 4))
def report(s, x):
    q, z = s.project(x); e = np.hypot(*(q - s.uv).T); out = {}
    for j, p in enumerate(s.photos): m = s.pi == j; out[p] = (float(e[m].mean()), float(np.median(e[m])), int(m.sum()))
    return e, out
def run(D):  # part 1, coarse to fine
    s = Problem(D); x = s.init_free(s.x0.copy())
    for fs, n in ((60, 80), (15, 80), (4, 120), (2, 150)):
        r = s.solve(x, fs, n); x = r.x
        if fs > 4: x = s.init_free(x)
    return s, x
def spread(s, x):  # formal uncertainty of every unknown (one sigma, times 1.5)
    J = s.solve(x, 2, 5).jac; J = J.toarray() if hasattr(J, 'toarray') else J; return 1.5 * np.sqrt(np.maximum(0, np.diag(np.linalg.pinv(J.T @ J))))
def pinhole(s, x):  # for the viewer, which knows no lens distortion: every camera once more on its own with k = 0
    X = s.xyz(x); out = {}
    for j, p in enumerate(s.photos):
        m = s.pi == j; c = s.cam[p]; q0 = x[c:c + 7].copy(); uv = s.uv[m]; XX = X[m]
        def f(q): Y = (XX - q[:3]) @ rot(q[3:6]).T; z = np.minimum(Y[:, 2], -.05); return np.concatenate([(np.stack([W / 2 + q[6] * Y[:, 0] / -z, H / 2 - q[6] * Y[:, 1] / -z], 1) - uv).ravel(), (q[:3] - q0[:3]) / 0.02])
        q = least_squares(f, q0, loss='soft_l1', f_scale=2).x; e = np.hypot(*(f(q)[:2 * m.sum()].reshape(-1, 2)).T); R = rot(q[3:6]); C = q[:3]
        out[p] = dict(pos=[round(float(v), 4) for v in C], at=[round(float(v), 4) for v in C - R[2]], up=[round(float(v), 5) for v in R[1]], fov=round(float(np.degrees(2 * np.arctan(H / 2 / q[6]))), 3), error=round(float(np.clip(e, 0, 50).mean()), 2))
    return out
def cams_of(s, x): return {p: (rot(x[s.cam[p] + 3:s.cam[p] + 6]), x[s.cam[p]:s.cam[p] + 3], x[s.cam[p] + 6], x[s.cam[p] + 7]) for p in s.photos}
def proj(c, X): R, C, f, k = c; q = R @ (np.asarray(X, float) - C); z = min(q[2], -.05); a, b = q[0] / -z, q[1] / -z; d = 1 + k * (a * a + b * b); return np.array([W / 2 + f * a * d, H / 2 - f * b * d])
def ray(c, u, v):
    R, C, f, k = c; a, b = (u - W / 2) / f, (H / 2 - v) / f; r = np.hypot(a, b); t = r
    for _ in range(12): t = r / (1 + k * t * t)
    d = R.T @ np.array([a * t / max(r, 1e-9), b * t / max(r, 1e-9), -1.0]); return C, d / np.linalg.norm(d)
def triangulate(cams, obs):
    A = np.zeros((3, 3)); y = np.zeros(3)
    for o in obs: C, d = ray(cams[o[0]], o[1], o[2]); M = np.eye(3) - np.outer(d, d); A += M; y += M @ C
    r = least_squares(lambda X: np.concatenate([proj(cams[o[0]], X) - o[1:3] for o in obs]), np.linalg.solve(A, y), loss='soft_l1', f_scale=3); e = [float(np.hypot(*(proj(cams[o[0]], r.x) - np.array(o[1:3])))) for o in obs]
    return r.x, np.sqrt(np.diag(np.linalg.pinv(r.jac.T @ r.jac))) * max(2.0, np.sqrt(np.mean(np.square(e)))), max(e)
def car(cams, D, slope, sigma):  # a car as a rigid body: place, yaw (rotation.y) and the unknown sizes named in points.json
    n = ['x', 'z', 'yaw']; q0 = list(D['start']); prior = []; L = []
    for k, v in D['unknowns'].items(): n.append(k); q0.append(v[0]); len(v) > 1 and prior.append((len(n) - 1, v[0], v[1]))
    for o in D['obs']:
        l = []
        for e in o[4]:
            if e == '?': n.append(f'_{len(n)}'); q0.append(0.0); prior.append((len(n) - 1, 0.0, 2.0)); e = n[-1]
            l.append(e)
        L.append(l)
    val = lambda q, e: e if not isinstance(e, str) else -q[n.index(e[1:])] if e[0] == '-' else q[n.index(e)]
    def world(q, l): a, h, d = (val(q, e) for e in l); c, s = np.cos(q[2]), np.sin(q[2]); z = q[1] - a * s + d * c; return np.array([q[0] + a * c + d * s, h - slope * z, z])
    def res(q): return np.concatenate([np.concatenate([(proj(cams[o[0]], world(q, l)) - np.array(o[1:3])) / (sigma.get(o[0], 2) * o[3]) for o, l in zip(D['obs'], L)]), [(q[i] - v) / sd for i, v, sd in prior]])
    r = least_squares(res, q0, loss='soft_l1', f_scale=2, max_nfev=400); sd = np.sqrt(np.diag(np.linalg.pinv(r.jac.T @ r.jac))); q = r.x; b = D['wheelbase'] / 2; o = D['overhang']
    return dict(x=q[0], z=q[1], yaw=q[2], sure=[float(v) for v in sd[:3]], streetEnd=q[1] + b + o['street'], houseEnd=q[1] - b - o['house'], sizes={k: float(v) for k, v in zip(n[3:], q[3:]) if k[0] != '_'})
if __name__ == '__main__':
    D = json.load(open(os.path.join(HERE, 'points.json'))); s, x = run(D); sd = spread(s, x); e, o = report(s, x); g = {n: float(x[s.idx[n]]) for n in D['unknowns']}; cams = pinhole(s, x); C = cams_of(s, x); f = os.path.join(HERE, 'cams.json')
    print('photo  mean error px, readings'); print('  '.join(f'{p} {v[0]:.1f}/{v[2]}' for p, v in o.items())); print('  '.join(f'{n} {v:.3f}+-{sd[s.idx[n]]:.3f}' for n, v in g.items()))
    K = {k: car(C, v, g['floorSlope'], D['sigma']) for k, v in D['cars'].items()}; [print('car', k, ' '.join(f'{a} {v[a]:.3f}' for a in ('x', 'z', 'yaw', 'streetEnd', 'houseEnd'))) for k, v in K.items()]
    T = {k: triangulate(C, v) for k, v in D['things'].items()}
    if os.path.exists(f): old = json.load(open(f)); print('largest distance to the published cameras: %.4f m, %.3f degrees of view' % (max(np.linalg.norm(np.array(old[p]['pos']) - cams[p]['pos']) for p in cams), max(abs(old[p]['fov'] - cams[p]['fov']) for p in cams)))
    if '--write' in sys.argv:
        R = lambda v: json.loads(json.dumps(v), parse_float=lambda t: round(float(t), 4)); out = dict(dimensions=g, sure={n: float(sd[s.idx[n]]) for n in g}, cameras={p: camera(s, x, p) for p in s.photos}, cars=K, things={k: dict(at=[float(v) for v in a], sure=[float(v) for v in b], error=c) for k, (a, b, c) in T.items()})
        for name, v in ((f, cams), (os.path.join(HERE, 'solution.json'), R(out))): open(name + '.tmp', 'w').write(json.dumps(v, indent=1)); os.replace(name + '.tmp', name)
