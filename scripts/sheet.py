# Assembles the comparison sheets from frames/s_*.jpg and the reference photographs.
import sys, os, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); sys.path[:0] = ['measure', 'scripts']
from overlay import F, U; from pairs import PH
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'; os.makedirs(OUT, exist_ok=True)
FONT = next((f for f in ('/usr/share/fonts/opentype/inter/Inter-Regular.otf', '/usr/share/fonts/truetype/lato/Lato-Regular.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') if os.path.exists(f)), None); BOLD = next((f for f in ('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', '/usr/share/fonts/truetype/lato/Lato-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if os.path.exists(f)), FONT)
BG, INK, SOFT = (236, 236, 234), (38, 36, 34), (112, 108, 104); font = lambda s, b=False: ImageFont.truetype(BOLD if b else FONT, s)
def photo(n, box=None, size=900):
    f = F.get(n, n); im = cv2.imread(U + (f if '.' in f else f + '-image.png'))
    if n == 'smile': # leave only the dog: cover the person behind her
        ov = im.copy(); cv2.fillPoly(ov, [np.array([(180, 90), (505, 90), (470, 170), (420, 215), (330, 262), (262, 285), (180, 300)], np.int32)], (120, 84, 62)); k = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(k, [np.array([(180, 90), (505, 90), (470, 170), (420, 215), (330, 262), (262, 285), (180, 300)], np.int32)], 255); k = cv2.GaussianBlur(k, (0, 0), 6)[..., None] / 255.; im = (im * (1 - k) + ov * k).astype(np.uint8)
    x0, y0, x1, y1 = box or PH[n]; pad = max(0, -x0, -y0, x1 - im.shape[1], y1 - im.shape[0])
    if pad: im = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REPLICATE); x0, y0, x1, y1 = x0 + pad, y0 + pad, x1 + pad, y1 + pad
    c = im[y0:y1, x0:x1]; w = size; h = round(size * c.shape[0] / c.shape[1]); c = cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA if c.shape[1] > w else cv2.INTER_CUBIC); return Image.fromarray(c[..., ::-1])
def shot(n, size=900): im = Image.open(f'frames/{n}.jpg'); return im if im.size[0] == size else im.resize((size, round(size * im.size[1] / im.size[0])), Image.LANCZOS)
class Sheet:
    def __init__(s, w, h, title, sub): s.im = Image.new('RGB', (w, h), BG); s.d = ImageDraw.Draw(s.im); s.d.text((60, 44), title, font=font(54, True), fill=INK); s.d.text((62, 112), sub, font=font(28), fill=SOFT)
    def put(s, im, x, y, label=None, size=27): s.im.paste(im, (x, y)); label and s.d.text((x + 2, y + im.size[1] + 10), label, font=font(size), fill=SOFT)
    def text(s, x, y, t, size=30, bold=False, fill=INK): s.d.text((x, y), t, font=font(size, bold), fill=fill)
    def save(s, n): s.im.save(f'{OUT}/{n}', quality=93, subsampling=0); print(n, s.im.size, os.path.getsize(f'{OUT}/{n}') // 1024, 'KB')
def main_sheet():
    C, G, X, Y = 860, 24, 60, 232; s = Sheet(X * 2 + 3 * C + 2 * G, Y + 3 * (C + G + 8) + 40, 'Prana, revised model', 'Neutral white light, no film lighting. Left column: her photos.')
    for i, t in enumerate(('Photo', 'Mouth closed', 'Mouth relaxed open')): s.text(X + i * (C + G) + 2, Y - 50, t, 32, True)
    rows = (('front', 'grass', (175, 0, 725, 550)), ('q34', 'office', (545, 262, 1005, 722)), ('side', 'sleep', (868, 545, 1428, 1105)))
    for j, (k, n, box) in enumerate(rows):
        y = Y + j * (C + G + 8)
        for i, im in enumerate((photo(n, box, C), shot(f's_{k}_closed', C), shot(f's_{k}_open', C))): s.put(im, X + i * (C + G), y)
    s.save('Prana_1_comparison_sheet.jpg')
def match_sheet():
    C, G, X, Y = 560, 14, 60, 190; W = X * 2 + 4 * C + 2 * G + 44; s = Sheet(W, Y + 4 * (C + 62) + 30, 'Same camera, photo beside model', 'Each render uses the lens and viewpoint worked out from that photo. The light is neutral, so compare shape and markings, not brightness.')
    names = (('grass', 'On the grass (main reference)'), ('shark', 'Looking up'), ('office', 'Three-quarter'), ('ball', 'Three-quarter, head low'), ('profile', 'Her right side, from below'), ('sofa', 'From above'), ('cute', 'Colorful cushion'), ('smile', 'Open mouth'))
    for i, (n, t) in enumerate(names):
        x = X + (i % 2) * (2 * C + G + 44); y = Y + (i // 2) * (C + 62); a, b = photo(n, None, C), shot(f's_ph_{n}', C); h = min(C, a.size[1]); s.put(a.crop((0, 0, C, h)), x, y, t, 25); s.put(b.crop((0, 0, C, h)), x + C + G, y)
    s.save('Prana_2_same_camera.jpg')
def detail_sheet():
    C, G, X, Y = 640, 20, 60, 232; W = X * 2 + 4 * C + 3 * G; H1 = C + 86; s = Sheet(W, Y + 2 * H1 + 560, 'Details, build and film light', 'Top: photo beside model, same camera. Middle: whole body, neutral light. Bottom: the 11-second frame, previous version and now.')
    C3 = (W - 2 * X - 5 * G) // 6; y = Y - 50; s.text(X, y, 'Ear', 32, True); s.text(X + 2 * (C3 + G), y, 'Eye', 32, True); s.text(X + 4 * (C3 + G), y, 'Muzzle and nose', 32, True); y = Y
    for i, im in enumerate((photo('grass', (478, 0, 678, 200), C3), shot('s_ear', C3), photo('office', (674, 462, 794, 582), C3), shot('s_eye', C3), photo('grass', (330, 285, 545, 500), C3), shot('s_muzzle', C3))): s.put(im, X + i * (C3 + G), y)
    y = Y + C3 + 34
    for i, n in enumerate(('front', 'q34', 'side', 'right')): s.put(shot(f's_body_{n}', C), X + i * (C + G), y)
    y += C + 34; w = (W - 2 * X - G) // 2; h = round(w * 9 / 16); a = Image.open('frames/v2/f_11.0.png').convert('RGB').resize((w, h), Image.LANCZOS); b = Image.open('frames/p_330.jpg').resize((w, h), Image.LANCZOS)
    need = y + h + 80; full = Image.new('RGB', (W, need), BG); full.paste(s.im.crop((0, 0, W, min(need, s.im.size[1]))), (0, 0)); s.im = full; s.d = ImageDraw.Draw(full); s.put(a, X, y, 'Previous version, 11 s'); s.put(b, X + w + G, y, 'Now, same frame'); s.save('Prana_3_details_body_film.jpg')
if __name__ == '__main__': main_sheet(); match_sheet(); detail_sheet()
