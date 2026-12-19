"""Render a card-stack travel reel from a config JSON and prepped clips.
Usage: python3 render.py CONFIG.json stills T1 T2 ...   -> writes still_T.jpg into work_dir
       python3 render.py CONFIG.json render OUT.mp4
"""
import cv2, numpy as np, subprocess, sys, math, json, os
from PIL import Image, ImageDraw, ImageFont

CFG = json.load(open(sys.argv[1]))
W, H, FPS = 1080, 1920, 30
WD = CFG.get('work_dir', os.path.dirname(os.path.abspath(sys.argv[1])))
CL = os.path.join(WD, 'clips')
FD = CFG.get('font_dir', os.path.join(WD, 'fonts'))
SERIF = f'{FD}/CormorantGaramond%5Bwght%5D.ttf'
SERIF_I = f'{FD}/CormorantGaramond-Italic%5Bwght%5D.ttf'
SANS = f'{FD}/Montserrat%5Bwght%5D.ttf'
if not os.path.exists(SERIF):   # fallback fonts
    SERIF = SERIF_I = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
    SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

PLACES = [(c['name'], c.get('sub')) for c in CFG['clips']]
N = len(PLACES)
BG = np.array([14, 18, 24], np.uint8)      # BGR deep warm night
GOLD = (196, 168, 122)                      # RGB soft champagne gold

# ---------- timeline ----------
S0, P, TR, EXP = 2.7, float(CFG.get('clip_seconds', 3.4)), 0.7, 0.8
starts = [S0 + k * P for k in range(N)]
OUT0 = starts[-1] + P            # last card begins shrinking
OUT_SHRINK = 0.9
END = OUT0 + 3.4
TOTAL = END

def clamp(x, a=0., b=1.): return max(a, min(b, x))
def eo(x): x = clamp(x); return 1 - (1 - x) ** 3
def eio(x): x = clamp(x); return 4*x**3 if x < .5 else 1 - (-2*x+2)**3/2
def lerp(a, b, t): return a + (b - a) * t

# ---------- clip frames ----------
class Clip:
    def __init__(self, path):
        self.cap = cv2.VideoCapture(path); self.i = -1; self.f = None
    def get(self, n):
        n = max(0, n)
        while self.i < n:
            ok, fr = self.cap.read()
            if not ok: break
            self.f = fr; self.i += 1
        return self.f
clips = [Clip(f'{CL}/c{k}.mp4') for k in range(N)]
thumbs = []
for k in range(N):
    c = cv2.VideoCapture(f'{CL}/c{k}.mp4'); ok, fr = c.read(); thumbs.append(fr)
last_frames = [None] * N
def clip_frame(k, t):
    f = clips[k].get(int((t - starts[k]) * FPS))
    return f

# ---------- drawing helpers ----------
def cover(img, w, h):
    ih, iw = img.shape[:2]
    s = max(w / iw, h / ih)
    cw, ch = w / s, h / s
    x0, y0 = (iw - cw) / 2, (ih - ch) / 2
    crop = img[int(y0):int(y0 + ch), int(x0):int(x0 + cw)]
    return cv2.resize(crop, (max(1, int(round(w))), max(1, int(round(h)))), interpolation=cv2.INTER_AREA)

def rr_mask(w, h, r):
    m = np.zeros((h, w), np.uint8)
    r = int(min(r, w // 2, h // 2))
    if r <= 0: m[:] = 255; return m
    cv2.rectangle(m, (r, 0), (w - 1 - r, h - 1), 255, -1, cv2.LINE_AA)
    cv2.rectangle(m, (0, r), (w - 1, h - 1 - r), 255, -1, cv2.LINE_AA)
    for cx, cy in [(r, r), (w - 1 - r, r), (r, h - 1 - r), (w - 1 - r, h - 1 - r)]:
        cv2.circle(m, (cx, cy), r, 255, -1, cv2.LINE_AA)
    return m

def blend(canvas, src, mask, x, y, alpha=1.0):
    """src (h,w,3) with mask (h,w) uint8 at x,y (top-left, ints), clipped."""
    h, w = mask.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
    m = mask[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)[..., None] * (alpha / 255.)
    d = canvas[y0:y1, x0:x1].astype(np.float32)
    canvas[y0:y1, x0:x1] = (d + (s - d) * m).astype(np.uint8)

def shadow(canvas, cx, cy, w, h, ang, strength):
    if strength <= 0.01: return
    q = 4
    sm = np.zeros((H // q, W // q), np.uint8)
    box = cv2.boxPoints(((cx / q, cy / q + 18 / q), (w / q, h / q), ang))
    cv2.fillPoly(sm, [box.astype(np.int32)], 255, cv2.LINE_AA)
    sm = cv2.GaussianBlur(sm, (0, 0), 14)
    sm = cv2.resize(sm, (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32) * (0.7 * strength / 255.)
    canvas[:] = (canvas.astype(np.float32) * (1 - sm[..., None])).astype(np.uint8)

def card(canvas, img, cx, cy, w, h, ang=0., r=0., alpha=1., dim=0., shadow_s=0.):
    w, h = max(2, w), max(2, h)
    if shadow_s: shadow(canvas, cx, cy, w, h, ang, shadow_s)
    content = cover(img, w, h)
    if dim > 0: content = cv2.convertScaleAbs(content, alpha=1 - dim)
    mask = rr_mask(content.shape[1], content.shape[0], r)
    if abs(ang) < 0.05:
        blend(canvas, content, mask, int(round(cx - content.shape[1] / 2)), int(round(cy - content.shape[0] / 2)), alpha)
        return
    ch, cw = content.shape[:2]
    M = cv2.getRotationMatrix2D((cw / 2, ch / 2), ang, 1.0)
    M[0, 2] += cx - cw / 2; M[1, 2] += cy - ch / 2
    wc = cv2.warpAffine(content, M, (W, H), flags=cv2.INTER_LINEAR)
    wm = cv2.warpAffine(mask, M, (W, H), flags=cv2.INTER_LINEAR)
    blend(canvas, wc, wm, 0, 0, alpha)

# ---------- text (pre-rendered RGBA) ----------
def font(path, size, wght):
    f = ImageFont.truetype(path, size)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f

def tracked(draw_text, txt, fnt, track):
    widths = [fnt.getlength(ch) for ch in txt]
    return sum(widths) + track * (len(txt) - 1), widths

def text_layer(lines, pad=40):
    """lines: list of (text, font, rgb, track, gap_after). Returns BGRA np image centred layout."""
    meas = []
    for txt, fnt, col, tr, gap in lines:
        if txt == '__RULE__':
            meas.append((fnt, 2)); continue
        tw, ws = tracked(None, txt, fnt, tr)
        a, d = fnt.getmetrics()
        meas.append((tw, a + d))
    Wl = int(max(m[0] for m in meas)) + pad * 2
    Hl = int(sum(m[1] + l[4] for m, l in zip(meas, lines))) + pad * 2
    im = Image.new('RGBA', (Wl, Hl), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    y = pad
    for (txt, fnt, col, tr, gap), (tw, th) in zip(lines, meas):
        if txt == '__RULE__':
            x0 = (Wl - tw) / 2
            dr.line([(x0, y), (x0 + tw, y)], fill=col + (230,), width=2)
        else:
            x = (Wl - tw) / 2
            for ch in txt:
                dr.text((x, y), ch, font=fnt, fill=col + (255,))
                x += fnt.getlength(ch) + tr
        y += th + gap
    # soft shadow for legibility
    a = np.array(im)
    sh = cv2.GaussianBlur(a[..., 3], (0, 0), 6).astype(np.float32) * 0.55
    out = np.zeros_like(a, dtype=np.float32)
    rgb = a[..., :3].astype(np.float32); al = a[..., 3:4].astype(np.float32) / 255.
    out[..., :3] = rgb * al
    out[..., 3] = np.maximum(a[..., 3], sh)
    # store premultiplied BGR + alpha
    bgr = out[..., :3][..., ::-1]
    return np.dstack([bgr, out[..., 3]]).astype(np.float32)

def paste_text(canvas, layer, cy, alpha, dy=0):
    if alpha <= 0.005: return
    h, w = layer.shape[:2]
    x, y = (W - w) // 2, int(cy - h / 2 + dy)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    L = layer[y0 - y:y1 - y, x0 - x:x1 - x]
    a = L[..., 3:4] / 255. * alpha
    d = canvas[y0:y1, x0:x1].astype(np.float32)
    canvas[y0:y1, x0:x1] = np.clip(d * (1 - a) + L[..., :3] * alpha, 0, 255).astype(np.uint8)

f_num = font(SANS, 24, 500)
f_name = font(SERIF, 66, 500)
f_sub = font(SERIF_I, 38, 400)
WHITE = (247, 242, 233)
place_layers = []
for k, (name, sub) in enumerate(PLACES):
    sz = 66
    while True:
        fn = font(SERIF, sz, 500)
        if tracked(None, name.upper(), fn, 7)[0] <= 860 or sz <= 40: break
        sz -= 2
    lines = [(f"{k+1:02d}", f_num, GOLD, 8, 14), ('__RULE__', 56, GOLD, 0, 22),
             (name.upper(), fn, WHITE, 7, 4 if sub else 0)]
    if sub: lines.append((sub, f_sub, (235, 225, 205), 1, 0))
    place_layers.append(text_layer(lines))

f_t1 = font(SANS, 30, 400)
f_t2 = font(SERIF_I, 150, 400)
f_t3 = font(SANS, 22, 400)
title_top = text_layer([(CFG.get("title_top", "SHADES  OF"), f_t1, GOLD, 16, 0)])
title_main = text_layer([(CFG.get("title_main", "Dubai"), f_t2, WHITE, 2, 0)])
title_bot = text_layer([('__RULE__', 70, GOLD, 0, 26), (CFG.get("tagline", ""), f_t3, (220, 205, 180), 7, 0)])

# central vignette to seat the place name
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
glow = np.exp(-(((xx - W / 2) / 520) ** 2 + ((yy - H / 2) / 230) ** 2))
glow = (1 - 0.5 * glow)[..., None].astype(np.float32)

# ---------- strips layout ----------
SW, SG, SH = 70, 24, 1060
SX0 = (W - (N * SW + (N - 1) * SG)) / 2
SCY = 990
def strip_rect(k):  # centre x, centre y, w, h
    return SX0 + k * (SW + SG) + SW / 2, SCY, SW, SH

FSW = W / N   # full-bleed strip width (108px)

def strip_at(canvas, k, left, w, yoff=0., img=None):
    """Draw a full-height strip of clip k with its left edge at `left`, width w."""
    x0, x1 = int(round(left)), int(round(left + w))
    if x1 <= 0 or x0 >= W or x1 <= x0: return
    src = cover(thumbs[k] if img is None else img, x1 - x0, H)
    y = int(round(yoff))
    sx0, sx1 = max(0, -x0), (x1 - x0) - max(0, x1 - W)
    sy0, sy1 = max(0, -y), H - max(0, y)
    if sy1 <= sy0: return
    canvas[sy0 + y:sy1 + y, x0 + sx0:x0 + sx1] = src[sy0:sy1, sx0:sx1]

def strips_intro(canvas, t, t0=0.1, stagger=0.06, dur=0.8):
    for k in range(N):
        p = eo((t - t0 - k * stagger) / dur)
        if p <= 0: continue
        strip_at(canvas, k, k * FSW, FSW, yoff=(1 - p) * H * (1 if k % 2 else -1))

def scrim(canvas, a):
    if a <= 0.005: return
    m = (1 - a * (0.28 + 0.42 * glow_t))[..., None]
    canvas[:] = (canvas.astype(np.float32) * m).astype(np.uint8)

def place_text(canvas, k, t, settle):
    fin = eo((t - settle - 0.15) / 0.55)
    fout = 1 - clamp((t - (starts[k] + P - 0.45)) / 0.35) if k < N - 1 else 1 - clamp((t - (OUT0 - 0.4)) / 0.35)
    a = fin * fout
    if a <= 0: return
    canvas[:] = (canvas.astype(np.float32) * lerp(1, glow, a)).astype(np.uint8) if a > 0.01 else canvas
    paste_text(canvas, place_layers[k], H / 2, a, dy=(1 - fin) * 18)

glow_t = np.exp(-(((xx - W / 2) / 560) ** 2 + ((yy - H / 2) / 330) ** 2)).astype(np.float32)

def titles(canvas, a, dy=0):
    paste_text(canvas, title_top, H / 2 - 118 + dy, a)
    paste_text(canvas, title_main, H / 2 - 22 + dy, a)
    paste_text(canvas, title_bot, H / 2 + 112 - dy, a)

def frame_at(t):
    cv = np.empty((H, W, 3), np.uint8); cv[:] = BG
    # ----- intro -----
    if t < S0 + EXP:
        ta = eo((t - 0.8) / 0.8) * (1 - eio((t - S0) / 0.45))
        if t < S0:
            strips_intro(cv, t)
        else:
            p = eio((t - S0) / EXP)
            w0 = lerp(FSW, W, p)
            strip_at(cv, 0, 0, w0, img=clip_frame(0, t))
            for j in range(1, N):
                strip_at(cv, j, w0 + (j - 1) * FSW, FSW)
        scrim(cv, max(ta, 0))
        titles(cv, ta, dy=(1 - eo((t - 0.8) / 0.8)) * 14)
        if t >= S0: place_text(cv, 0, t, S0 + EXP)
        return cv
    # ----- outro -----
    if t >= OUT0:
        k = N - 1
        p = eio((t - OUT0) / OUT_SHRINK)
        wl = lerp(W, FSW, p)
        left = W - wl
        strip_at(cv, k, left, wl, img=clip_frame(k, min(t, OUT0 + OUT_SHRINK)))
        for j in range(N - 1):
            strip_at(cv, j, left - (N - 1 - j) * FSW, FSW)
        ta = eo((t - OUT0 - 0.6) / 0.9)
        scrim(cv, ta)
        titles(cv, ta, dy=(1 - ta) * 14)
        place_text(cv, k, t, starts[k] + TR)
        fo = clamp((t - (END - 0.5)) / 0.5)
        if fo > 0: cv[:] = cv2.convertScaleAbs(cv, alpha=1 - fo)
        return cv
    # ----- clips with card-deal transitions -----
    k = max(i for i in range(N) if starts[i] <= t)
    if k > 0 and t < starts[k] + TR:
        p = (t - starts[k]) / TR
        q = eio(p)
        # outgoing card recedes into the stack
        s = lerp(1, 0.88, q)
        card(cv, clip_frame(k - 1, t), W / 2, H / 2 - q * 40, W * s, H * s, ang=q * -3.5, r=q * 34, dim=q * 0.55)
        # incoming card dealt up from below
        e = eo(p)
        s2 = lerp(0.84, 1, e)
        card(cv, clip_frame(k, t), W / 2 + (1 - e) * 140, H / 2 + (1 - e) * H * 0.95, W * s2, H * s2,
             ang=(1 - e) * 9, r=(1 - e) * 34, shadow_s=1 - e * 0.85)
        return cv
    cv[:] = clip_frame(k, t)
    settle = S0 + EXP if k == 0 else starts[k] + TR
    place_text(cv, k, t, settle)
    return cv

if __name__ == '__main__':
    mode = sys.argv[2]
    if mode == 'stills':   # times must be ascending (clip readers only move forward)
        for ts in sys.argv[3:]:
            cv2.imwrite(os.path.join(WD, f'still_{ts}.jpg'), frame_at(float(ts)))
    else:
        out = sys.argv[3]
        nf = int(TOTAL * FPS)
        p = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                              '-r', str(FPS), '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
                              '-shortest', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
                              '-profile:v', 'high', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', out],
                             stdin=subprocess.PIPE)
        for i in range(nf):
            p.stdin.write(frame_at(i / FPS).tobytes())
            if i % 150 == 0: print(i, '/', nf, flush=True)
        p.stdin.close(); p.wait()
        print('done', out, f'{TOTAL:.1f}s')
