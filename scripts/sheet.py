# Lays Prana's photographs beside the model seen through the same lenses (frames/s_*.jpg from scripts/sheet.mjs):
#   python3 scripts/sheet.py [folder]           ->  Prana_photo_beside_model.jpg
#   python3 scripts/sheet.py details [folder]   ->  Prana_1_markings.jpg, Prana_2_eyes_ears_mouth_body.jpg
import sys, os, re, glob, json, subprocess, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = next((a for a in sys.argv[1:] if a != 'details'), 'out'); os.makedirs(OUT, exist_ok=True); UP = os.environ.get('PHOTOS', 'photos')
first = lambda *f: next((x for x in f if os.path.exists(x)), None)
FONT = first('/usr/share/fonts/opentype/inter/Inter-Regular.otf', '/usr/share/fonts/truetype/lato/Lato-Regular.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'); BOLD = first('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', '/usr/share/fonts/truetype/lato/Lato-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') or FONT
BG, INK, SOFT = (236, 236, 234), (38, 36, 34), (112, 108, 104); font = lambda s, b=False: ImageFont.truetype(BOLD if b else FONT, s)
class Sheet:
    def __init__(s, w, h, title, sub): s.im = Image.new('RGB', (w, h), BG); s.d = ImageDraw.Draw(s.im); s.d.text((60, 44), title, font=font(54, True), fill=INK); s.d.text((62, 114), sub, font=font(28), fill=SOFT)
    def put(s, im, x, y, label=None, size=27): s.im.paste(im, (round(x), round(y))); label and s.d.text((x + 2, y + im.size[1] + 10), label, font=font(size), fill=SOFT)
    def text(s, x, y, t, size=30, bold=False, fill=INK): s.d.text((x, y), t, font=font(size, bold), fill=fill)
    def save(s, n): s.im.save(f'{OUT}/{n}', quality=93, subsampling=0); print(n, s.im.size, os.path.getsize(f'{OUT}/{n}') // 1024, 'KB')
IDS = dict(grass='grass_portrait', smile='open_smile', office='office_sofa_three_quarter', ball='red_ball_head_low', sofa='sofa_with_terrier', shark='shark_costume_looking_up', cute='cushion_mouth_closed', side='true_profile_right_sun', right='standing_right_side', left='standing_left_side', top='bed_from_front_above_sun', macro='face_closeup_window', nape='nape_from_behind')
BOX = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { HEADS, DETAILS, NAPE, BODIES } from './scripts/sheet.mjs'; console.log(JSON.stringify(Object.fromEntries(Object.entries({ ...HEADS, ...DETAILS, nape: NAPE, ...BODIES }).map(([k, v]) => [k, v.box]))))"], capture_output=True, text=True, check=True).stdout)
FROM = dict(above='top', nose='top', close='macro', eyes='macro', earR='grass', earL='grass', mouth='grass')
def photo(n): x0, y0, x1, y1 = BOX[n]; return cv2.imread(glob.glob(f'{UP}/{IDS[FROM.get(n, n)]}*')[0])[max(0, y0):y1, max(0, x0):x1] # only the part with the dog
def fit(a, w, h): return Image.fromarray(cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if a.shape[1] > w else cv2.INTER_CUBIC)[..., ::-1])
def pair(n, w, h): return fit(photo(n), w, h), fit(cv2.imread(f'frames/s_{n}.jpg'), w, h)
def rows(name, title, sub, R, C=640, G=8, B=44, X=60, Y=210): # R: rows of (height, [(which, label, where to cut: 0 top … 1 bottom), …]); one entry fills the whole width
    W = 2 * X + 4 * C + 2 * G + B; s = Sheet(W, Y + sum(h + 66 for h, _ in R) + 40, title, sub); y = Y
    for h, L in R:
        c = C if len(L) == 2 else (W - 2 * X - G) // 2
        for i, (n, t, k) in enumerate(L):
            q = BOX[n]; a, b = pair(n, c, round(c * (q[3] - q[1]) / (q[2] - q[0]))); top = round(max(0, a.size[1] - h) * k); x = X + i * (2 * C + G + B); s.put(a.crop((0, top, c, top + h)), x, y, t); s.put(b.crop((0, top, c, top + h)), x + c + G, y)
        y += h + 66
    s.save(name)
def details():
    lens = 'Photo on the left, model on the right, seen through the same lens and lit roughly the same way.'
    rows('Prana_1_markings.jpg', 'Nose, blaze, stripe and nape', lens, [(860, [('above', 'From above', 0.4), ('close', 'Close up, beside a window', 0.6)]), (663, [('nose', 'Her nose from above', 0.5), ('nape', 'From behind (viewpoint only approximate)', 0.12)])])
    rows('Prana_2_eyes_ears_mouth_body.jpg', 'Eyes, ears, mouth and body', lens, [(780, [('eyes', 'Eyes and brows', 0.5)]), (664, [('earR', 'Right ear', 0.6), ('earL', 'Left ear', 0.4)]), (600, [('mouth', 'Mouth closed', 0.4), ('sofa', 'Her face at rest', 0.45)]), (640, [('smile', 'Her smile; the model now smiles more quietly than in the photo', 0.5), ('side', 'True profile', 0.55)]), (522, [('right', 'Standing, her right side', 0.6), ('left', 'Standing, her left side', 0.45)])])
if __name__ == '__main__' and 'details' in sys.argv: details()
elif __name__ == '__main__':
    C, G, B, X, Y = 640, 8, 44, 60, 210; W = 2 * X + 4 * C + 2 * G + B; H2 = 600; s = Sheet(W, Y + 4 * (C + 66) + H2 + 90, 'Her photos beside the model, seen through the same lens', 'Photo on the left, model on the right. Lens, viewpoint and direction of the light were worked out from each photo; the backgrounds are plain.')
    J = [('grass', 'On the grass'), ('smile', 'Her open grin'), ('office', 'Three-quarter view'), ('ball', 'Head low'), ('sofa', 'From above'), ('shark', 'Looking up'), ('cute', 'Mouth closed, coloured light'), ('side', 'True profile, in the sun')]
    for i, (n, t) in enumerate(J):
        x, y = X + (i % 2) * (2 * C + G + B), Y + (i // 2) * (C + 66); q = BOX[n]; r = (q[3] - q[1]) / (q[2] - q[0]); a, b = pair(n, C, round(C * r)); top = max(0, round((a.size[1] - C) * 0.42)); s.put(a.crop((0, top, C, top + C)), x, y, t); s.put(b.crop((0, top, C, top + C)), x + C + G, y)
    y = Y + 4 * (C + 66); R = [(n, t, round(H2 * (BOX[n][2] - BOX[n][0]) / (BOX[n][3] - BOX[n][1]))) for n, t in (('right', 'Standing, her right side'), ('left', 'Standing, her left side'))]; free = W - 2 * X - sum(2 * w + G for _, _, w in R); x = X
    for n, t, w in R: a, b = pair(n, w, H2); s.put(a, x, y, t); s.put(b, x + w + G, y); x += 2 * w + G + free
    s.save('Prana_photo_beside_model.jpg')
