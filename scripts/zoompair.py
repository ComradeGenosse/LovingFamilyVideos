import cv2, sys, numpy as np
sys.path.insert(0, 'measure'); from overlay import F, U
rows = []
for j in sys.argv[2].split(';'):
    n, box, w, out = j.split(':'); x0, y0, x1, y1 = map(int, box.split(',')); f = F[n]; im = cv2.imread(U + (f if '.' in f else f + '-image.png')); r = cv2.imread(f'frames/{out}.jpg'); p = cv2.resize(im[y0:y1, x0:x1], (r.shape[1], r.shape[0]), interpolation=cv2.INTER_CUBIC)
    e = cv2.Canny(cv2.GaussianBlur(r, (3, 3), 0), 40, 110); b = p.copy(); b[e > 0] = (255, 255, 0); row = np.hstack([p, r, b]); cv2.putText(row, n, (6, 20), 0, .6, (255, 255, 255), 1, cv2.LINE_AA); rows.append(row)
W = max(r.shape[1] for r in rows); cv2.imwrite(sys.argv[1], np.vstack([cv2.copyMakeBorder(r, 0, 0, 0, W - r.shape[1], cv2.BORDER_CONSTANT) for r in rows]), [1, 92])
