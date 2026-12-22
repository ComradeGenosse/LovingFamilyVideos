# puts each lookdev render beside the photo it is meant to match
import cv2, sys, numpy as np
R = {'smile34': 'smile', 'right': 'cushion', 'roses': None}; T = []; h = 620
for k in sys.argv[2:]:
    a = cv2.imread(f'frames/look_{k}.jpg'); a = cv2.resize(a, (h, h), interpolation=cv2.INTER_AREA); b = cv2.imread(f'ref/{R.get(k, k)}.png'); 
    if b is None: b = np.zeros((h, 10, 3), np.uint8)
    s = min(h / b.shape[0], h / b.shape[1]); b = cv2.resize(b, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); c = np.zeros((h, h, 3), np.uint8); c[:b.shape[0], :b.shape[1]] = b; T.append(np.hstack([c, a]))
while len(T) % 2: T.append(np.zeros_like(T[0]))
cv2.imwrite(sys.argv[1], np.vstack([np.hstack(T[i:i + 2]) for i in range(0, len(T), 2)]))
