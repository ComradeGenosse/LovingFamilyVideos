# Crops of Prana's head/body from the supplied photographs (dog only), with an optional pixel grid for measuring.
import cv2, sys, os, numpy as np
U = '/mnt/user-data/uploads/'
C = { # name: (file, x0, y0, x1, y1) in original pixels
 'sleep': ('e4b9650d', 640, 560, 1480, 1160), 'pet': ('1ccc03d9', 280, 720, 960, 1420), 'cute': ('4586b4be', 340, 500, 960, 1140), 'shoulder': ('cb6e2b58', 60, 220, 620, 1020),
 'grey': ('0e03de86', 1000, 240, 1900, 1180), 'close': ('cc834f69', 440, 0, 1600, 1640), 'office': ('1c707227', 540, 260, 1140, 1040), 'yawn': ('8917913c', 1060, 140, 1680, 860),
 'car': ('3a75992c', 1160, 440, 2205, 1500), 'roses': ('8736311c', 1900, 940, 3480, 2440), 'sofa': ('9ad88ac6', 1660, 660, 2180, 1260), 'ball': ('e4cc591e', 1100, 60, 1980, 1080),
 'shark': ('abc668a8', 500, 620, 880, 1180), 'chi': ('473ac03e', 30, 210, 480, 830), 'tree': ('76fefb00', 800, 0, 2205, 1600), 'smile': ('ed4838c8', 200, 110, 1100, 960),
 'profile': ('5501ec25', 640, 120, 1180, 620), 'back': ('8f6353aa', 300, 250, 940, 1350), 'cushion': ('aafc3b14', 900, 300, 2000, 1360), 'held': ('52c44722', 400, 40, 760, 420), 'bed': ('d1a1a85a', 960, 640, 1380, 1260) }
def crop(k, grid=0, H=900):
    f, x0, y0, x1, y1 = C[k]; im = cv2.imread(U + f + '-image.png')[y0:y1, x0:x1]; s = H / im.shape[0]; im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    if grid:
        for x in range((x0 // grid + 1) * grid, x1, grid): X = int((x - x0) * s); cv2.line(im, (X, 0), (X, im.shape[0]), (255, 255, 0), 1); cv2.putText(im, str(x), (X + 2, 12), 0, .42, (0, 255, 255), 1, cv2.LINE_AA)
        for y in range((y0 // grid + 1) * grid, y1, grid): Y = int((y - y0) * s); cv2.line(im, (0, Y), (im.shape[1], Y), (255, 255, 0), 1); cv2.putText(im, str(y), (2, Y - 3), 0, .42, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.putText(im, k, (8, im.shape[0] - 12), 0, .9, (255, 255, 255), 2, cv2.LINE_AA); return im
if __name__ == '__main__':
    out, grid, H, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); I = [crop(k, grid, H) for k in sys.argv[5:]]; w = max(i.shape[1] for i in I); I = [np.pad(i, ((0, 0), (0, w - i.shape[1]), (0, 0))) for i in I]
    while len(I) % cols: I.append(np.zeros_like(I[0]))
    cv2.imwrite(out, np.vstack([np.hstack(I[i:i + cols]) for i in range(0, len(I), cols)]), [cv2.IMWRITE_JPEG_QUALITY, 93])
