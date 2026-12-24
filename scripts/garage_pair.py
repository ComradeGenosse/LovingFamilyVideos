# photograph and model in one picture: python3 scripts/garage_pair.py photo.png model.jpg beside|blend   (overwrites model.jpg)
import sys, cv2, numpy as np
a, m, how = cv2.imread(sys.argv[1]), cv2.imread(sys.argv[2]), sys.argv[3]; h, w = m.shape[:2]; a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[2], np.hstack([a, m]) if how == 'beside' else cv2.addWeighted(a, .5, m, .5, 0), [cv2.IMWRITE_JPEG_QUALITY, 90])
