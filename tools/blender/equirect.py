import numpy as np, sys
from PIL import Image
W, Hh = 4096, 2048
src = np.asarray(Image.open('/home/user/apartment3d/assets/pano_city.webp').convert('RGBA')).astype(np.float32) / 255
lit = np.asarray(Image.open('/home/user/apartment3d/assets/pano_lights.webp').convert('L')).astype(np.float32) / 255
Hp, Wp = src.shape[:2]
night = len(sys.argv) > 1 and sys.argv[1] == 'night'
u = (np.arange(W) + .5) / W; v = 1 - (np.arange(Hh) + .5) / Hh
phi = (u - .5) * 2 * np.pi; el = (v - .5) * np.pi
PH, EL = np.meshgrid(phi, el)
Dx = -np.cos(PH) * np.cos(EL); Dy = np.sin(PH) * np.cos(EL); Dz = np.sin(EL)
# blender -> three: (x, y, z)_three = (Dx, Dz, -Dy)
tx, tz = Dx, -Dy
N = np.array([np.sqrt(.5), -np.sqrt(.5)]); E = np.array([np.sqrt(.5), np.sqrt(.5)])
az = np.arctan2(tx * E[0] + tz * E[1], tx * N[0] + tz * N[1])
u3 = np.mod(az / (2 * np.pi) - .75, 1.0)
top, bot = np.radians(6.33), np.radians(-45)
v3 = (EL - bot) / (top - bot)
col = (u3 * Wp).astype(int) % Wp; row = np.clip(((1 - v3) * Hp).astype(int), 0, Hp - 1)
band = (EL <= top) & (EL >= bot)
px = src[row, col]; L = lit[row, col]
# sky gradient
t = np.clip(EL / (np.pi / 2), 0, 1)
if night:
    sky = np.stack([0.02 + 0.03 * (1 - t), 0.025 + 0.035 * (1 - t), 0.05 + 0.04 * (1 - t)], -1)
else:
    hz = np.array([0.80, 0.84, 0.88]); zen = np.array([0.36, 0.55, 0.80])
    sky = hz * (1 - t[..., None] ** 0.55) + zen * t[..., None] ** 0.55
ground = np.array([0.32, 0.31, 0.27]) * (0.08 if night else 1)
out = np.where((EL < bot)[..., None], ground, sky)
a = (px[..., 3] * band)[..., None]
city = px[..., :3]
if night:
    city = city * 0.06 + L[..., None] * np.array([1.0, 0.72, 0.42]) * 1.6
out = out * (1 - a) + city * a
img = (np.clip(out, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8)
Image.fromarray(img).save('world_night.png' if night else 'world_day.png')
print('ok', img.shape)
