# photo beside a render from the same camera, for several photos:  python3 scripts/match.py out.jpg office,ball,… [cell height] [pairs per row]
import cv2, numpy as np, sys
from pairs import pair
out, names, H, C = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3]) if len(sys.argv) > 3 else 440, int(sys.argv[4]) if len(sys.argv) > 4 else 2
cells = []
for n in names:
    p, r = pair(n)[:2]; s = H / r.shape[0]; c = np.hstack([cv2.resize(i, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) for i in (p, r)]); cv2.putText(c, n, (6, 20), 0, .6, (255, 255, 255), 1, cv2.LINE_AA); cells.append(c)
W = max(c.shape[1] for c in cells); cells = [cv2.copyMakeBorder(c, 0, H - c.shape[0] if c.shape[0] < H else 0, 0, W - c.shape[1], cv2.BORDER_CONSTANT)[:H] for c in cells]
while len(cells) % C: cells.append(np.zeros_like(cells[0]))
cv2.imwrite(out, np.vstack([np.hstack(cells[i:i + C]) for i in range(0, len(cells), C)]), [1, 91])
