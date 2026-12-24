# Recover camera poses and a symmetric 3D landmark set of Koba's head from the photo landmarks.
# Frame: x to Prana's left, y up, z out of the face. Unit: distance between the outer eye corners = 1.
import numpy as np, json, sys, os
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from landmarks import PH
SYM = {'EO': ('RO', 'LO'), 'EI': ('RI', 'LI'), 'NS': ('NR', 'NL'), 'H': ('HR', 'HL'), 'M': ('MR', 'ML'), 'BI': ('EIR', 'EIL'), 'BO': ('EOR', 'EOL')}; MID = ['NT', 'NB', 'NF', 'LC']
init = {'EO': (0.5, 0.0, -0.096), 'EI': (0.244, -0.08, 0.096), 'NS': (0.18, -0.60, 0.72), 'H': (0.09, -0.65, 0.86), 'M': (0.36, -0.75, -0.02), 'BI': (0.344, 0.671, -0.70), 'BO': (0.965, 0.164, -0.905), 'NT': (0, -0.5, 0.80), 'NB': (0, -0.76, 0.78), 'NF': (0, -0.64, 0.93), 'LC': (0, -0.85, 0.72)} # started from Prana
SK, MK = list(SYM), MID; P = list(PH); nS, nM = len(SK), len(MK)
W = {'NT': 0.4, 'NB': 0.6, 'NF': 0.6, 'LC': 0.5, 'BI': 0.35, 'BO': 0.25, 'H': 0.6, 'NS': 0.8, 'M': 0.7}
def pts(v):
    o = {}
    for i, k in enumerate(SK): x, y, z = v[i * 3:i * 3 + 3]; o[SYM[k][0]] = np.array([-x, y, z]); o[SYM[k][1]] = np.array([x, y, z])
    for i, k in enumerate(MK): y, z = v[nS * 3 + i * 2:nS * 3 + i * 2 + 2]; o[k] = np.array([0, y, z])
    return o
nG = nS * 3 + nM * 2
RG = np.full(nG, 1.0); RG[SK.index('M') * 3] = 60; RG[:6] = 5; RG[SK.index('BO') * 3:SK.index('BO') * 3 + 3] = 5; RG[SK.index('BI') * 3:SK.index('BI') * 3 + 3] = 5 # eyes and ears hold the frame; her mouth corner's width is kept, profiles cannot show it
def proj(c, X, size):  # c: rotvec(3), t(3) in units, log f ; camera looks down -z, image y down
    q = Ro.from_rotvec(c[:3]).apply(X) + c[3:6]; f = np.exp(c[6]); d = -q[..., 2]; return np.stack([size[0] / 2 + f * q[..., 0] / d, size[1] / 2 - f * q[..., 1] / d], -1)
wt = {}
for k in SK:
    for n in SYM[k]: wt[n] = W.get(k, 1.0)
for k in MK: wt[k] = W[k]
def start():
    v = []
    for k in SK: v += init[k]
    for k in MK: v += init[k][1:]
    G = pts(np.array(v)); cams = []
    for n in P:
        ph = PH[n]; names = list(ph['p']); X = np.array([G[a] for a in names]); U = np.array([ph['p'][a] for a in names]); best = None
        w = np.array([wt[a] for a in names])[:, None]; span = np.linalg.norm(U.max(0) - U.min(0))
        for yaw in (-1.3, -0.7, 0, 0.7, 1.3):
            for roll in (-0.6, 0, 0.6):
                for pit in (-0.4, 0.3):
                    R = Ro.from_euler('zxy', [roll, pit, yaw]); d = ph['f'] * 1.8 / span; c0 = np.r_[R.as_rotvec(), (U.mean(0)[0] - ph['size'][0] / 2) * d / ph['f'], -(U.mean(0)[1] - ph['size'][1] / 2) * d / ph['f'], -d, np.log(ph['f'])]
                    r = least_squares(lambda c: np.r_[((proj(c, X, ph['size']) - U) * w / span * 100).ravel(), (c[6] - np.log(ph['f'])) / 0.05], c0, loss='soft_l1', max_nfev=60)
                    if best is None or r.cost < best.cost: best = r
        cams.append(best.x); print('%-8s start cost %.2f' % (n, best.cost))
    return np.r_[v, np.ravel(cams)]
def res(p):
    G = pts(p[:nG]); out = []
    for i, n in enumerate(P):
        ph = PH[n]; c = p[nG + i * 7:nG + i * 7 + 7]; names = list(ph['p']); X = np.array([G[a] for a in names]); U = np.array([ph['p'][a] for a in names]); span = np.linalg.norm(U.max(0) - U.min(0)); w = np.array([wt[a] for a in names])[:, None]
        out += [((proj(c, X, ph['size']) - U) * w / span * 100).ravel(), [(c[6] - np.log(ph['f'])) / ph['fs']]]
    out += [[(G['LO'][0] - G['RO'][0] - 1) * 1000, (G['LO'][1] + G['RO'][1]) * 100, (G['LO'][2] + G['LI'][2]) * 100]]
    v0 = np.concatenate([np.r_[init[k]] for k in SK] + [np.r_[init[k][1:]] for k in MK]); out += [(p[:nG] - v0) * RG]
    return np.concatenate([np.ravel(o) for o in out])
p = start(); r = least_squares(res, p, loss='soft_l1', f_scale=1.5, max_nfev=400); p = r.x; G = pts(p[:nG])
print('\n3D landmarks (outer-canthal distance = 1)');
for k in SK: print('  %-3s % .3f % .3f % .3f' % (k, *G[SYM[k][1]]))
for k in MK: print('  %-3s % .3f % .3f % .3f' % (k, *G[k]))
print('\nphoto     f   yaw  pitch roll dist   per-landmark error (px at 300px head)')
cam = {}
for i, n in enumerate(P):
    ph = PH[n]; c = p[nG + i * 7:nG + i * 7 + 7]; names = list(ph['p']); X = np.array([G[a] for a in names]); U = np.array([ph['p'][a] for a in names]); e = np.linalg.norm(proj(c, X, ph['size']) - U, axis=1); ow = np.exp(c[6]) / -c[5]
    R = Ro.from_rotvec(c[:3]); F = R.apply([0,0,1.]); U_ = R.apply([0,1.,0]); toC = -c[3:6]/np.linalg.norm(c[3:6]); yaw = np.degrees(np.arctan2(F[0],F[2])); pit = np.degrees(np.arcsin(F[1])); roll = np.degrees(np.arctan2(-U_[0],U_[1]))
    print('%-8s %5.0f %5.0f %5.0f %5.0f %5.2f  ' % (n, np.exp(c[6]), yaw, pit, roll, -c[5]), ' '.join('%s:%.0f' % (a, x / ow * 200) for a, x in zip(names, e))); cam[n] = dict(rotvec=list(c[:3]), t=list(c[3:6]), f=float(np.exp(c[6])), size=ph['size'])
json.dump(dict(points={k: list(map(float, v)) for k, v in G.items()}, cams=cam), open(os.path.join(os.path.dirname(__file__), 'solution.json'), 'w'), indent=1)
