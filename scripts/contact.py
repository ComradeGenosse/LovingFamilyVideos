# python3 scripts/contact.py out.jpg cols width frame frame ...
import cv2, sys, numpy as np, os
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); I = []
for f in sys.argv[4:]:
    im = cv2.imread(f'frames/p_{int(f):03d}.jpg'); im = cv2.resize(im, (w, w * 9 // 16), interpolation=cv2.INTER_AREA); cv2.putText(im, f, (10, 26), 0, .8, (255, 255, 255), 2); I.append(im)
while len(I) % cols: I.append(np.zeros_like(I[0]))
cv2.imwrite(out, np.vstack([np.hstack(I[i:i + cols]) for i in range(0, len(I), cols)]))
