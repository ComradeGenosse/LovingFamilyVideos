npx esbuild src/lookdev.js --bundle --minify --outfile=dist/lookdev.js --log-level=warning && node scripts/look.mjs && cd frames && python3 -c "
import cv2,numpy as np
I=[cv2.imread(f'look_{k}.jpg') for k in ['neutral','happy','tilt','blink','stepA','stepB']]
cv2.imwrite('sheet.jpg',cv2.resize(np.vstack([np.hstack(I[:2]),np.hstack(I[2:4]),np.hstack(I[4:])]),None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA))"
