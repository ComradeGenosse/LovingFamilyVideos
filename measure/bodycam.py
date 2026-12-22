# Finds the cameras of the standing photographs and, with them, how long her back is.
#   python3 measure/bodycam.py   ->  measure/body.json   (body coordinates in metres: x to her left, y up from the floor, z forward)
import json, os, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
at = os.path.dirname(os.path.abspath(__file__)); size = (1245, 1653); f = 1296.0
# where a point of the approved model lies when the back is L metres longer; h: length of the legs, g: girth, as factors
def P(L, h, g): return {
 'FR': (-.088, 0, .205), 'FRt': (-.088, .02, .255), 'FL': (.088, 0, .205), 'FLt': (.088, .02, .255),
 'HR': (-.092, 0, -.290 - L), 'HRt': (-.092, .02, -.238 - L), 'HL': (.092, 0, -.290 - L), 'HLt': (.092, .02, -.238 - L),
 'W': (0, .176 * h + .310 * g, .060), 'RT': (0, .176 * h + .285 * g, -.330 - L), 'RB': (0, .176 * h + .190 * g, -.445 - L),
 'fR': (-.125, .176 * h + .040 * g, -.200 - L), 'fL': (.125, .176 * h + .040 * g, -.200 - L), 'eR': (-.115, .176 * h + .0 * g, .100), 'eL': (.115, .176 * h, .100) }
PH = { # landmark: (x, y, weight)
 'right': dict(FR=(838, 1207, 1), FRt=(882, 1188, .7), HR=(322, 1378, 1), HRt=(372, 1326, .8), W=(765, 836, 1), RT=(262, 965, .5), RB=(186, 1060, .6), fR=(425, 1212, .7), eR=(805, 1140, .7)),
 'left': dict(HL=(748, 1286, 1), HLt=(704, 1266, .8), HR=(915, 1228, .8), W=(488, 592, 1), RT=(915, 850, .3), RB=(985, 1030, .6), fL=(706, 1072, .7), eL=(385, 955, .5)) }
def proj(c, X): q = Ro.from_rotvec(c[:3]).apply(X) + c[3:6]; d = -q[..., 2]; return np.stack([size[0] / 2 + f * q[..., 0] / d, size[1] / 2 - f * q[..., 1] / d], -1)
def solve(L0, fixed=None):
    names = list(PH); start = {'right': (-1.95, -.75), 'left': (2.2, -.70)}; c0 = []
    for n in names: yaw, pit = start[n]; R = Ro.from_euler('xy', [-pit, -yaw]); c0 += list(R.as_rotvec()) + [0, -.1, -1.6]
    def res(p):
        L, h, g = p[-3:]; out = [(h - 1) / .10, (g - 1) / .10]; M = P(L, h, g)
        if fixed is not None: out.append((L - fixed) / .0005)
        for i, n in enumerate(names): k = [a for a in PH[n]]; X = np.array([M[a] for a in k]); U = np.array([PH[n][a] for a in k]); out += list(((proj(p[i * 6:i * 6 + 6], X) - U[:, :2]) * U[:, 2:] / 12).ravel())
        return np.array(out, float)
    return names, least_squares(res, np.r_[c0, L0, 1, 1], loss='soft_l1', max_nfev=3000)
if __name__ == '__main__':
    best = None
    for L0 in (.0, .1, .2, .3):
        n, r = solve(L0)
        if best is None or r.cost < best.cost: best = r
    p = best.x; print('longer by %.3f m, legs x%.2f, girth x%.2f, cost %.2f' % (*p[-3:], best.cost))
    for L in (0, .06, .12, .16, .20, .24, .28): print('  L fixed %.2f cost %.2f' % (L, solve(L, L)[1].cost))
    out = {}; M = P(*p[-3:])
    for i, m in enumerate(n):
        c = p[i * 6:i * 6 + 6]; k = list(PH[m]); e = proj(c, np.array([M[a] for a in k])) - np.array([PH[m][a][:2] for a in k]); print(m, 'distance %.2f m' % -c[5], ' '.join('%s:%d,%d' % (a, *q) for a, q in zip(k, e.round()))); out[m] = dict(rotvec=list(c[:3]), t=list(c[3:6]), f=f, size=size)
    json.dump(dict(cams=out, longer=p[-3]), open(at + '/body.json', 'w'), indent=1)
