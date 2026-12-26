"""Generates the restaurant's moody imagery (no stock photos). Run: python3 design/make_images.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(11)

def grain(im, amt=7):
    a = np.asarray(im).astype(np.int16)
    a += rng.integers(-amt, amt + 1, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def add(base, layer):
    return Image.fromarray(np.clip(np.asarray(base).astype(np.int16) + np.asarray(layer), 0, 255).astype(np.uint8))

def bokeh(size, n, colors, rmin, rmax, blur, yband=(0, 1)):
    layer = Image.new('RGB', size, (0, 0, 0)); d = ImageDraw.Draw(layer)
    for _ in range(n):
        x = rng.uniform(0, size[0]); y = rng.uniform(size[1] * yband[0], size[1] * yband[1]); r = rng.uniform(rmin, rmax)
        c = colors[rng.integers(len(colors))]; k = rng.uniform(.25, .8)
        d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(int(v * k) for v in c))
    return layer.filter(ImageFilter.GaussianBlur(blur))

def radial(size, cx, cy, r, color):
    w, h = size; yy, xx = np.mgrid[0:h, 0:w]
    f = np.clip(1 - np.hypot(xx - cx, yy - cy) / r, 0, 1) ** 2
    return Image.fromarray((f[..., None] * np.array(color)).astype(np.uint8))

GOLD = [(255, 196, 120), (255, 170, 90), (240, 210, 160)]
# hero: candlelit room out of focus
W, H = 1800, 1100
im = Image.new('RGB', (W, H), (12, 10, 9))
im = add(im, radial((W, H), 900, 760, 900, (60, 36, 18)))
im = add(im, bokeh((W, H), 90, GOLD, 18, 70, 12, (.2, .8)))
im = add(im, bokeh((W, H), 30, GOLD, 4, 10, 2, (.3, .7)))
im = grain(im); im.save('public/img/hero.jpg', quality=85)

# plate: overhead, dark ceramic with abstract plating
W, H = 1200, 1200
im = Image.new('RGB', (W, H), (20, 18, 17))
im = add(im, radial((W, H), 300, 200, 900, (34, 26, 20)))
d = ImageDraw.Draw(im)
d.ellipse([140, 150, 1080, 1090], fill=(8, 8, 8))
d.ellipse([160, 160, 1060, 1060], fill=(34, 33, 32))
d.ellipse([250, 250, 970, 970], fill=(28, 27, 27))
d.arc([340, 360, 880, 900], 200, 330, fill=(214, 196, 160), width=26)
for x, y, r, c in [(520, 540, 70, (238, 228, 205)), (640, 600, 50, (178, 40, 48)), (700, 500, 26, (92, 128, 64)), (590, 680, 34, (210, 150, 70)),
                   (470, 650, 18, (92, 128, 64)), (760, 640, 14, (240, 220, 180)), (430, 520, 10, (178, 40, 48)), (680, 720, 12, (92, 128, 64))]:
    d.ellipse([x - r, y - r, x + r, y + r], fill=c)
for i in range(16):
    a = rng.uniform(0, 6.28); rr = rng.uniform(120, 220)
    x, y = 600 + rr * np.cos(a), 600 + rr * np.sin(a); s = rng.uniform(3, 7)
    d.ellipse([x - s, y - s, x + s, y + s], fill=(120, 150, 80))
im = im.filter(ImageFilter.GaussianBlur(1.2))
im = add(im, radial((W, H), 380, 300, 500, (40, 30, 18)))
im = grain(im, 6); im.save('public/img/plate.jpg', quality=86)

# room: arched windows at dusk, candles on tables
W, H = 1400, 1000
im = Image.new('RGB', (W, H), (16, 13, 11))
d = ImageDraw.Draw(im)
for x in (260, 700, 1140):
    d.rounded_rectangle([x - 120, 120, x + 120, 620], 120, fill=(34, 40, 54))
    d.line([(x, 120), (x, 620)], fill=(16, 13, 11), width=10); d.line([(x - 120, 380), (x + 120, 380)], fill=(16, 13, 11), width=10)
d.rectangle([0, 700, W, H], fill=(24, 18, 14))
for x in range(120, W, 230):
    d.rectangle([x - 70, 690, x + 70, 704], fill=(70, 52, 38))
im = im.filter(ImageFilter.GaussianBlur(5))
im = add(im, bokeh((W, H), 40, GOLD, 10, 26, 6, (.62, .72)))
im = add(im, radial((W, H), 700, 700, 700, (40, 24, 10)))
im = grain(im); im.save('public/img/room.jpg', quality=85)
print('ok')
