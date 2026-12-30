"""Turn AI-generated material photos into tileable PBR textures (albedo + normal + roughness)."""
import numpy as np, sys, os, json
from PIL import Image, ImageFilter
rng = np.random.default_rng(7)
SRC = 'assets/texsrc'; OUT = 'assets/tex'
os.makedirs(OUT, exist_ok=True)

def load(name, size=None):
    im = Image.open(f'{SRC}/{name}.png').convert('RGB')
    if size: im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255

def seamless(a, band=0.5):
    h, w = a.shape[:2]
    r = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    y = np.abs(np.linspace(-1, 1, h))[:, None]; x = np.abs(np.linspace(-1, 1, w))[None, :]
    d = np.maximum(x, y)
    wgt = np.clip((1 - d) / band, 0, 1) ** 1.5
    wgt = wgt[..., None]
    return a * wgt + r * (1 - wgt)

def flatten(a, sigma=0.15):
    """remove low-frequency lighting gradients from AI photos"""
    im = Image.fromarray((a * 255).astype(np.uint8))
    blur = np.asarray(im.filter(ImageFilter.GaussianBlur(a.shape[0] * sigma))).astype(np.float32) / 255
    mean = a.reshape(-1, 3).mean(0)
    return np.clip(a - blur + mean, 0, 1)

def save(a, name, q=88):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=q)

def normal_from_height(hgt, strength=2.0):
    gy, gx = np.gradient(hgt)
    n = np.dstack([-gx * strength, -gy * strength, np.ones_like(hgt)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * 0.5 + 0.5

def lum(a): return a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11

def write_set(name, alb, hgt, rough_base, rough_var=0.15, nstrength=2.0):
    save(alb, name)
    save(normal_from_height(hgt, nstrength), name + '_n', 92)
    l = lum(alb); r = rough_base + (l - l.mean()) * -rough_var * 4 + (1 - hgt) * 0.0
    save(np.dstack([np.clip(r, 0.05, 1)] * 3), name + '_r', 85)

def planks(grain, out=2048, rows=8, cols=2, gap=3, tint=0.06, name='oak', rough=0.55):
    """plank floor: rows x staggered planks. grain image is rotated so grain runs along x."""
    g = grain
    gh, gw = g.shape[:2]
    ph = out // rows; pw = out // cols
    alb = np.zeros((out, out, 3), np.float32); hgt = np.ones((out, out), np.float32)
    for r in range(rows):
        off = int(rng.integers(0, pw))
        for c in range(-1, cols + 1):
            x0 = c * pw + off
            sy = int(rng.integers(0, gh - ph)); sx = int(rng.integers(0, max(1, gw - pw)))
            patch = g[sy:sy + ph, sx:sx + pw] if gw >= pw else np.tile(g[sy:sy + ph], (1, pw // gw + 1, 1))[:, :pw]
            if rng.random() < .5: patch = patch[:, ::-1]
            patch = patch * (1 + rng.normal(0, tint * 0.6))
            xs = np.arange(x0, x0 + pw) % out
            alb[r * ph:(r + 1) * ph][:, xs] = patch
            hgt[r * ph:(r + 1) * ph, xs[:gap]] = 0.2
            hgt[r * ph:(r + 1) * ph, xs[:1]] = 0.0
        hgt[r * ph:r * ph + gap] = np.minimum(hgt[r * ph:r * ph + gap], 0.2)
    dark = (1 - hgt)[..., None] * 0.35
    alb = alb * (1 - dark)
    hb = np.asarray(Image.fromarray((hgt * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255
    hb = hb * 0.85 + lum(alb) * 0.15
    write_set(name, alb, hb, rough, nstrength=3.0)

def herring(grain, out=2048, n=8, ratio=5, name='herring', rough=0.5):
    """herringbone: plank w x (ratio*w), 45deg pattern, periodic over out px."""
    w = out // (n * 2) * 1.0
    alb = np.zeros((out, out, 3), np.float32); hgt = np.ones((out, out), np.float32)
    yy, xx = np.mgrid[0:out, 0:out].astype(np.float32)
    u = (xx + yy) / np.sqrt(2); v = (xx - yy) / np.sqrt(2)
    # classic herringbone via block coordinates
    L = w * ratio
    k = np.floor(u / w)
    shift = (k % 2) * w
    # alternate directions
    a = np.floor((v + k * w) / L)
    idx = (k.astype(int) * 131 + a.astype(int) * 17)
    local_u = u - k * w; local_v = (v + k * w) - a * L
    gh, gw = grain.shape[:2]
    # map each plank to random grain offset
    ids = np.unique(idx)
    offs = {i: (int(rng.integers(0, gh - 64)), int(rng.integers(0, gw - 64)), 1 + rng.normal(0, .07)) for i in ids}
    oy = np.vectorize(lambda i: offs[i][0])(idx); ox = np.vectorize(lambda i: offs[i][1])(idx)
    tn = np.vectorize(lambda i: offs[i][2])(idx).astype(np.float32)
    gy = ((oy + local_u) % gh).astype(int); gx = ((ox + local_v * 0.6) % gw).astype(int)
    alb = grain[gy, gx] * tn[..., None]
    edge = np.minimum(np.minimum(local_u, w - local_u), np.minimum(local_v, L - local_v))
    hgt = np.clip(edge / 3.0, 0, 1)
    alb *= (0.7 + 0.3 * hgt)[..., None]
    write_set(name, alb, hgt * .85 + lum(alb) * .15, rough, nstrength=3.0)

def tiles(stone, out=2048, nx=2, ny=2, grout=6, gcol=(0.8, 0.78, 0.74), name='tile', rough=0.6, stagger=False):
    s = seamless(flatten(stone, .2))
    from PIL import Image as I
    s = np.asarray(I.fromarray((s * 255).astype(np.uint8)).resize((out, out), I.LANCZOS)).astype(np.float32) / 255
    alb = s.copy(); hgt = np.ones((out, out), np.float32)
    tw, th = out // nx, out // ny
    for j in range(ny):
        off = (tw // 2 if (stagger and j % 2) else 0)
        # per-tile tone variation
        for i in range(-1, nx + 1):
            x0 = i * tw + off
            xs = np.arange(x0, x0 + tw) % out
            alb[j * th:(j + 1) * th][:, xs] *= (1 + rng.normal(0, .03))
            hgt[j * th:(j + 1) * th, xs[:grout]] = 0
        hgt[j * th:j * th + grout] = 0
    g = np.array(gcol, np.float32)
    alb = np.where(hgt[..., None] < .5, g, alb)
    hb = np.asarray(Image.fromarray((hgt * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    write_set(name, alb, hb * .8 + lum(alb) * .2, rough, nstrength=2.5)

def plain(src, name, rough=0.8, size=1024, nstr=1.5, flat=.15, tint=None, gain=1.0):
    a = seamless(flatten(load(src, size), flat)) * gain
    if tint is not None: a = a * np.array(tint, np.float32)
    write_set(name, np.clip(a, 0, 1), lum(a), rough, nstrength=nstr)

if __name__ == '__main__':
    which = sys.argv[1:] or ['all']
    def want(k): return 'all' in which or k in which
    def grain(src, size=1024):
        g = flatten(load(src, size), .12)
        return g
    if want('oak'): planks(grain('oak'), name='oak_floor', rows=10, cols=2, rough=.55)
    if want('walnut'):
        planks(grain('walnut'), name='walnut_floor', rows=10, cols=2, rough=.5)
        plain('walnut', 'walnut', rough=.45, nstr=1.0)
    if want('smoked'): herring(grain('smoked'), name='smoked_herring', rough=.45)
    if want('oakwood'): plain('oak', 'oak', rough=.6, nstr=1.0)
    if want('travertine'):
        tiles(load('travertine', 1024), name='trav_floor', nx=2, ny=3, grout=4, gcol=(.78, .72, .62), rough=.55)
        plain('travertine', 'travertine', rough=.6, nstr=2.0)
    if want('marble'): plain('marble_black', 'marble_black', rough=.18, nstr=.6, flat=.3)
    if want('calacatta'):
        plain('marble_white', 'marble_white', rough=.2, nstr=.6, flat=.3)
        tiles(load('marble_white', 1024), name='marble_tile', nx=2, ny=4, grout=3, gcol=(.85, .85, .84), rough=.25)
    if want('plaster'): plain('plaster', 'plaster', rough=.9, nstr=1.2, flat=.08)
    if want('limewash'): plain('limewash', 'limewash', rough=.92, nstr=1.6, flat=.1)
    if want('micro'): plain('microcement', 'microcement', rough=.7, nstr=1.2, flat=.1)
    if want('linen'): plain('linen', 'linen', rough=.95, nstr=2.5, size=512, flat=.2)
    if want('boucle'): plain('boucle', 'boucle', rough=1, nstr=3.5, size=512, flat=.2)
    if want('velvet'): plain('velvet', 'velvet', rough=.75, nstr=1.5, size=512, flat=.25)
    if want('teak'): planks(grain('teak'), name='teak_deck', rows=12, cols=2, gap=7, rough=.7)
    if want('jute'): plain('jute', 'jute', rough=1, nstr=3, size=512, flat=.2)
    if want('paving'): tiles(load('paving', 1024), name='paving', nx=2, ny=2, grout=5, gcol=(.25, .25, .25), rough=.8)
    if want('zellige'): tiles(load('zellige', 1024), name='zellige', nx=8, ny=8, grout=3, gcol=(.85, .84, .8), rough=.15)
    print('done', which)
