# Lays Prana's photographs beside the model seen through the same lenses (frames/s_*.jpg from scripts/sheet.mjs):
#   python3 scripts/sheet.py [folder]   ->  Prana_photo_beside_model.jpg
import sys, os, re, glob, json, subprocess, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'; os.makedirs(OUT, exist_ok=True); UP = os.environ.get('PHOTOS', '/mnt/user-data/uploads')
first = lambda *f: next((x for x in f if os.path.exists(x)), None)
FONT = first('/usr/share/fonts/opentype/inter/Inter-Regular.otf', '/usr/share/fonts/truetype/lato/Lato-Regular.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'); BOLD = first('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', '/usr/share/fonts/truetype/lato/Lato-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') or FONT
BG, INK, SOFT = (236, 236, 234), (38, 36, 34), (112, 108, 104); font = lambda s, b=False: ImageFont.truetype(BOLD if b else FONT, s)
class Sheet:
    def __init__(s, w, h, title, sub): s.im = Image.new('RGB', (w, h), BG); s.d = ImageDraw.Draw(s.im); s.d.text((60, 44), title, font=font(54, True), fill=INK); s.d.text((62, 114), sub, font=font(28), fill=SOFT)
    def put(s, im, x, y, label=None, size=27): s.im.paste(im, (round(x), round(y))); label and s.d.text((x + 2, y + im.size[1] + 10), label, font=font(size), fill=SOFT)
    def text(s, x, y, t, size=30, bold=False, fill=INK): s.d.text((x, y), t, font=font(size, bold), fill=fill)
    def save(s, n): s.im.save(f'{OUT}/{n}', quality=93, subsampling=0); print(n, s.im.size, os.path.getsize(f'{OUT}/{n}') // 1024, 'KB')
IDS = dict(grass='232367c2', smile='ed4838c8', office='1c707227', ball='e4cc591e', sofa='9ad88ac6', shark='abc668a8', cute='4586b4be', side='8016c2a2', right='55efb7bd', left='88355a2a')
BOX = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { HEADS, BODIES } from './scripts/sheet.mjs'; console.log(JSON.stringify(Object.fromEntries(Object.entries({ ...HEADS, ...BODIES }).map(([k, v]) => [k, v.box]))))"], capture_output=True, text=True, check=True).stdout)
def photo(n): x0, y0, x1, y1 = BOX[n]; return cv2.imread(glob.glob(f'{UP}/{IDS[n]}*')[0])[max(0, y0):y1, max(0, x0):x1] # only the part with the dog
def fit(a, w, h): return Image.fromarray(cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if a.shape[1] > w else cv2.INTER_CUBIC)[..., ::-1])
def pair(n, w, h): return fit(photo(n), w, h), fit(cv2.imread(f'frames/s_{n}.jpg'), w, h)
if __name__ == '__main__':
    C, G, B, X, Y = 640, 8, 44, 60, 210; W = 2 * X + 4 * C + 2 * G + B; H2 = 600; s = Sheet(W, Y + 4 * (C + 66) + H2 + 90, 'Her photos beside the model, seen through the same lens', 'Photo on the left, model on the right. Lens, viewpoint and direction of the light were worked out from each photo; the backgrounds are plain.')
    J = [('grass', 'On the grass'), ('smile', 'Her open grin'), ('office', 'Three-quarter view'), ('ball', 'Head low'), ('sofa', 'From above'), ('shark', 'Looking up'), ('cute', 'Mouth closed, coloured light'), ('side', 'True profile, in the sun')]
    for i, (n, t) in enumerate(J):
        x, y = X + (i % 2) * (2 * C + G + B), Y + (i // 2) * (C + 66); q = BOX[n]; r = (q[3] - q[1]) / (q[2] - q[0]); a, b = pair(n, C, round(C * r)); top = max(0, round((a.size[1] - C) * 0.42)); s.put(a.crop((0, top, C, top + C)), x, y, t); s.put(b.crop((0, top, C, top + C)), x + C + G, y)
    y = Y + 4 * (C + 66); R = [(n, t, round(H2 * (BOX[n][2] - BOX[n][0]) / (BOX[n][3] - BOX[n][1]))) for n, t in (('right', 'Standing, her right side'), ('left', 'Standing, her left side'))]; free = W - 2 * X - sum(2 * w + G for _, _, w in R); x = X
    for n, t, w in R: a, b = pair(n, w, H2); s.put(a, x, y, t); s.put(b, x + w + G, y); x += 2 * w + G + free
    s.save('Prana_photo_beside_model.jpg')
