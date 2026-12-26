# The sheet of Nara's hair: photo | model through the same lens, then her sides and poses (pictures from lab/hairsheet.mjs).  python3 lab/hairsheet.py out/nara_hair_2.jpg [height]
# It shows original photographs, so it stays in out/ and never goes into the repository.   PHOTOS: folder of the originals
import cv2, json, os, sys, numpy as np
out, H = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 620; D = os.environ.get('PHOTOS', '/home/claude/nara_ref/photos') + '/'; V = json.load(open('lab/hairviews.json')); W = 2640
fit = lambda a: cv2.resize(a, (int(a.shape[1] * H / a.shape[0]), H), interpolation=cv2.INTER_AREA if a.shape[0] > H else cv2.INTER_CUBIC)
def say(a, t):
    for c, k in (((0, 0, 0), 4), ((255, 255, 255), 1)): cv2.putText(a, t, (10, H - 14), cv2.FONT_HERSHEY_SIMPLEX, 0.62, c, k, cv2.LINE_AA)
    return a
def pair(n):
    v = V[n]; a = cv2.imread(D + v['photo'] + '.jpg'); m = cv2.imread(f'frames/h_{n}.jpg'); x0, y0, x1, y1 = v['box']; a = a[y0:y1, x0:x1]; return np.hstack([say(fit(a), v['photo']), np.full((H, 3, 3), 255, np.uint8), say(fit(m), 'model')])
tiles = [pair(n) for n in ('walk', 'rug', 'plants', 'window')] + [say(fit(cv2.imread(f'frames/h_{n}.jpg')), n) for n in ('bodyL', 'bodyR', 'rear', 'top', 'sit', 'lie', 'arooo', 'bow')]
rows, r, w = [], [], 0
for t in tiles:
    if r and w + t.shape[1] > W: rows.append(np.hstack(r)); r, w = [], 0
    r += [t, np.full((H, 8, 3), 255, np.uint8)]; w += t.shape[1] + 8
rows.append(np.hstack(r)); m = max(x.shape[1] for x in rows); s = np.vstack([np.hstack([x, np.full((H, m - x.shape[1], 3), 255, np.uint8)]) for x in rows]); cv2.imwrite(out, s, [1, 92]); print(out, s.shape)
