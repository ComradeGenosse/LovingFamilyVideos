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
def ck(n, size): im = Image.open(f'frames/ck1/{n}.jpg'); return im if im.size[0] == size else im.resize((size, round(size * im.size[1] / im.size[0])), Image.LANCZOS)
def main_sheet(): # front, three-quarter and side: photo, then checkpoint beside now
    C, G, B, X, Y = 700, 10, 46, 60, 268; xs = [X, X + C + B, X + 2 * C + B + G, X + 3 * C + 2 * B + G, X + 4 * C + 2 * B + 2 * G]; s = Sheet(xs[-1] + C + X, Y + 3 * (C + 16) + 44, 'Prana: checkpoint beside this pass', 'Same cameras, same neutral white light, no film lighting. Her photos are on the left.')
    for x, t in ((xs[0], 'Photo'), (xs[1], 'Mouth closed'), (xs[3], 'Mouth open')): s.text(x + 2, Y - 92, t, 34, True)
    for i in (1, 3): s.text(xs[i] + 2, Y - 42, 'Checkpoint', 27, fill=SOFT); s.text(xs[i + 1] + 2, Y - 42, 'Now', 27, True)
    for j, (k, n, box) in enumerate((('front', 'grass', (175, 0, 725, 550)), ('q34', 'office', (545, 262, 1005, 722)), ('side', 'sleep', (868, 545, 1428, 1105)))):
        y = Y + j * (C + 16)
        for x, im in zip(xs, (photo(n, box, C), ck(f'c_{k}_closed', C), shot(f's_{k}_closed', C), ck(f'c_{k}_open', C), shot(f's_{k}_open', C))): s.put(im, x, y)
    s.save('Prana_1_checkpoint_vs_now.jpg')
def film_sheet(): # the film's own pixels, never enlarged
    C, G, B, X, Y = 900, 8, 48, 60, 236; s = Sheet(X * 2 + 4 * C + 2 * G + B, Y + 2 * (C + 78), 'At playback size', 'The film\'s own pixels, cut from 1920 x 1080 frames and not enlarged. View at 100% to see what the video will show.')
    for i, (f, x0, y0, t) in enumerate(((268, 560, 90, '8.9 s'), (330, 510, 90, '11.0 s'), (388, 510, 90, '12.9 s'), (425, 540, 110, '14.2 s'))):
        x = X + (i % 2) * (2 * C + G + B); y = Y + (i // 2) * (C + 78); box = (x0, y0, x0 + C, y0 + C); s.put(Image.open(f'frames/ck1/p_{f}.jpg').crop(box), x, y, f'Checkpoint, {t}'); s.put(Image.open(f'frames/p_{f}.jpg').crop(box), x + C + G, y, 'Now, same frame')
    s.save('Prana_2_film_frames_at_playback_size.jpg')
def match_sheet():
    C, G, B, X, Y = 600, 8, 44, 60, 200; s = Sheet(X * 2 + 4 * C + 2 * G + B, Y + 4 * (C + 62) + 20, 'Same camera: photo beside model', 'Each render uses the lens and viewpoint worked out from that photo. The light is neutral, so compare shape, markings and expression, not brightness.')
    for i, (n, t) in enumerate((('smile', 'Her open grin'), ('cute', 'Colorful cushion: the lopsided closed smile'), ('grass', 'On the grass'), ('office', 'Three-quarter'), ('ball', 'Three-quarter, head low'), ('sofa', 'From above'), ('shark', 'Looking up'), ('profile', 'Her right side, from below'))):
        x = X + (i % 2) * (2 * C + G + B); y = Y + (i // 2) * (C + 62); a, b = photo(n, None, C), shot(f's_ph_{n}', C); h = min(C, a.size[1]); s.put(a.crop((0, 0, C, h)), x, y, t, 25); s.put(b.crop((0, 0, C, h)), x + C + G, y)
    s.save('Prana_3_photo_beside_model.jpg')
def detail_sheet():
    C, G, L, X, Y = 560, 14, 190, 60, 250; W = X * 2 + L + 6 * C + 5 * G; E = (W - 2 * X - 6 * G) // 7; s = Sheet(W, Y + 3 * (C + G) + 150 + E + 70, 'Close-ups and expressions', 'Top: photo, checkpoint and now. Bottom: one resting face and what her facial controls do with it.')
    cols = (('Eye', 'office', (645, 435, 815, 605), 'eye'), ('Nose', 'grass', (318, 270, 558, 510), 'nose'), ('Ear', 'grass', (478, 0, 678, 200), 'ear'), ('Cheek fur, tan into white', 'ball', (1400, 450, 1640, 690), 'blend'), ('Open mouth', 'smile', (470, 470, 850, 850), 'mouth'), ('Open mouth from the side', None, None, 'jaw'))
    for j, t in enumerate(('Photo', 'Checkpoint', 'Now')): s.text(X, Y + j * (C + G) + 6, t, 30, True)
    for i, (t, n, box, k) in enumerate(cols):
        x = X + L + i * (C + G); s.text(x + 2, Y - 50, t, 30, True)
        if n: s.put(photo(n, box, C), x, Y)
        else: s.d.rectangle((x, Y, x + C - 1, Y + C - 1), fill=(222, 222, 219)); s.text(x + 34, Y + C // 2 - 44, 'None of the photos shows\nher open mouth from the side', 28, fill=SOFT)
        s.put(ck(f'c_d_{k}', C), x, Y + C + G); s.put(shot(f's_d_{k}', C), x, Y + 2 * (C + G))
    y = Y + 3 * (C + G) + 76; s.text(X, y - 50, 'Expressions', 30, True)
    for i, (n, t) in enumerate((('rest', 'At rest'), ('half', 'Halfway through a blink'), ('blink', 'Eyes closed'), ('curious', 'Curious'), ('sniff', 'Sniffing'), ('content', 'Content, mouth closed'), ('grin', 'Grin'))): s.put(shot(f's_ex_{n}', E), X + i * (E + G), y, t, 25)
    s.save('Prana_4_closeups_and_expressions.jpg')
if __name__ == '__main__': main_sheet(); film_sheet(); match_sheet(); detail_sheet()
