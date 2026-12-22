# photo | render from the same camera | blend with the render's outlines on the photo
import cv2, sys, numpy as np
sys.path.insert(0, 'measure'); from overlay import F, U
PH = dict(grass=[160,0,700,540], shark=[500,640,880,1020], sofa=[1660,660,2180,1180], car=[1160,440,2120,1400], cute=[350,510,890,1050], smile=[200,110,1000,910], ball=[1080,85,1770,775], office=[540,270,1000,730], profile=[640,120,1180,660], sleep=[880,600,1420,960], roses=[1900,940,3480,2520], grey=[1000,240,1900,1140])
def pair(n, pre='ph_', w=600):
    f = F[n]; im = cv2.imread(U + (f if '.' in f else f + '-image.png')); x0, y0, x1, y1 = PH[n]; r = cv2.imread(f'frames/{pre}{n}.jpg'); h = r.shape[0]
    pad = cv2.copyMakeBorder(im, 0, max(0, y1 - im.shape[0]), 0, max(0, x1 - im.shape[1]), cv2.BORDER_CONSTANT); p = cv2.resize(pad[y0:y1, x0:x1], (r.shape[1], h), interpolation=cv2.INTER_AREA if (x1 - x0) > w else cv2.INTER_CUBIC)
    e = cv2.Canny(cv2.GaussianBlur(r, (3, 3), 0), 40, 110); b = p.copy(); b[cv2.dilate(e, np.ones((2, 2), np.uint8)) > 0] = (255, 255, 0); return p, r, b
if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2].split(','); pre = sys.argv[3] if len(sys.argv) > 3 else 'ph_'; rows = []
    for n in names:
        row = np.hstack(pair(n, pre)); cv2.putText(row, n, (8, 26), 0, .8, (255, 255, 255), 2, cv2.LINE_AA); rows.append(row)
    W = max(r.shape[1] for r in rows); rows = [cv2.copyMakeBorder(r, 0, 0, 0, W - r.shape[1], cv2.BORDER_CONSTANT) for r in rows]; cv2.imwrite(out, np.vstack(rows), [1, 90])
