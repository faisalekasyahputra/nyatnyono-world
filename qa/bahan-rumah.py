"""Paint the village materials that the two house atlases lacked.

python qa/bahan-rumah.py [folder for a preview]

Weatherboard, slate shingles and white sash windows never belonged on this road.
Their cells now hold concrete block, roller doors, folding doors, casement windows,
panelled doors and zinc. Everything is drawn here by code; the other cells stay as
they are. Doors and frames are nearly white, so src/rumah.js can tint them.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

N = 314
rng = np.random.default_rng(1396579655)


def noise(scale, amount):
    k = max(2, N // scale)
    small = Image.fromarray((rng.random((k, k)) * 255).astype('uint8'))
    return (np.asarray(small.resize((N, N), Image.BICUBIC), float) / 255 - .5) * amount


def picture(color):
    return Image.new('RGB', (N, N), tuple(int(c) for c in color))


def rough(im, grain=9, patch=16):
    a = np.asarray(im, float)
    a += (rng.normal(0, grain, (N, N)) + noise(40, patch) + noise(9, patch * .6))[..., None]
    return a


def done(a):
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def batako(base, dirt):
    im = picture([c * .8 for c in base])
    d = ImageDraw.Draw(im)
    rows, cols = 14, 6
    h, w = N / rows, N / cols
    for j in range(rows):
        for i in range(-1, cols + 1):
            x, y = (i + j % 2 * .5) * w, j * h
            s = 1 + rng.normal(0, .045)
            d.rectangle([x + 1.6, y + 1.6, x + w - 1.6, y + h - 1.6], fill=tuple(int(min(255, c * s)) for c in base))
            d.line([x + 2, y + h - 2, x + w - 2, y + h - 2], fill=tuple(int(c * .72) for c in base))
            d.line([x + 2, y + 2, x + w - 2, y + 2], fill=tuple(int(min(255, c * 1.12)) for c in base))
    a = rough(im)
    y = np.linspace(0, 1, N)[:, None, None]
    a *= 1 - dirt * np.clip(y - .72, 0, 1) * 1.6 - dirt * .5 * np.clip(.1 - y, 0, 1) * 4
    return done(a)


def roller(base, dirt):
    y = np.arange(N)
    slat = 11.2
    p = (y % slat) / slat
    shade = .84 + .2 * np.sin(np.pi * p) - .34 * (p > .87)
    a = np.asarray(base, float)[None, None] * shade[:, None, None] * np.ones((N, N, 1))
    a += noise(60, 12)[..., None] + rng.normal(0, 3, (N, N))[..., None]
    a *= 1 - dirt * np.clip(np.linspace(-1.9, 1, N), 0, 1)[:, None, None]
    im = done(a)
    d = ImageDraw.Draw(im)
    for x in (0, N - 13):
        d.rectangle([x, 0, x + 12, N], fill=(118, 122, 124))
        d.line([x + 6, 0, x + 6, N], fill=(66, 70, 73), width=3)
    d.rectangle([13, 0, N - 14, 17], fill=(133, 137, 139))
    d.rectangle([13, N - 17, N - 14, N], fill=(142, 146, 147))
    d.line([13, N - 17, N - 14, N - 17], fill=(70, 74, 77), width=2)
    for x in (N * .3, N * .7):
        d.rectangle([x - 14, N - 42, x + 14, N - 36], fill=(72, 75, 78))
    d.ellipse([N / 2 - 7, N * .66 - 7, N / 2 + 7, N * .66 + 7], fill=(60, 62, 64))
    return im


def folding(blue):
    # Same pressed-steel pattern as the blue doors, bleached for tinting.
    a = np.asarray(blue.convert('L'), float)
    a = (a - a.mean()) / a.std()
    a = 200 + a * 30
    return done(np.repeat(a[..., None], 3, 2) * [1, .995, .97])


def window():
    im = picture((236, 233, 226))
    d = ImageDraw.Draw(im)
    line, dark = (150, 146, 138), (22, 29, 36)

    def pane(x, y, X, Y):
        d.rectangle([x - 5, y - 5, X + 5, Y + 5], fill=(214, 210, 202), outline=line)
        d.rectangle([x, y, X, Y], fill=dark)
        w, h = X - x, Y - y
        d.polygon([(x + w * .52, y), (x + w * .8, y), (x + w * .3, Y), (x + w * .02, Y)], fill=(33, 44, 54))
        d.line([x, y, X, y], fill=(9, 12, 15), width=3)

    d.rectangle([0, 0, N - 1, N - 1], outline=line, width=3)
    third = (N - 24) / 3
    for i in range(3):
        x = 12 + i * third
        pane(x + 11, 17, x + third - 11, 62)
        d.rectangle([x + 2, 79, x + third - 2, N - 12], outline=line, width=2)
        pane(x + 15, 95, x + third - 15, N - 29)
        d.rectangle([x + third - 11, 186, x + third - 7, 209], fill=(92, 86, 74))
    d.rectangle([9, 69, N - 10, 77], fill=(222, 218, 210), outline=line)
    return done(rough(im, 2.4, 5))


def door():
    im = picture((228, 219, 205))
    d = ImageDraw.Draw(im)
    line, lit = (134, 124, 109), (246, 240, 229)
    d.rectangle([0, 0, N - 1, N - 1], outline=line, width=4)
    for i in range(3):
        x = 14 + i * (N - 28) / 3
        d.rectangle([x + 4, 15, x + (N - 28) / 3 - 4, 51], fill=(24, 30, 36), outline=line, width=2)
    d.rectangle([5, 58, N - 6, 65], fill=(206, 196, 181), outline=line)
    for s in (0, 1):
        x, X = 9 + s * (N / 2 - 4), N / 2 + s * (N / 2 - 9) - 2
        d.rectangle([x, 69, X, N - 4], outline=line, width=2)
        for y, Y in ((85, 157), (171, 213), (227, 296)):
            d.rectangle([x + 20, y, X - 20, Y], fill=(212, 202, 187), outline=line, width=2)
            d.line([x + 21, Y - 1, X - 21, Y - 1], fill=lit, width=2)
            d.rectangle([x + 31, y + 10, X - 31, Y - 10], fill=(232, 224, 211), outline=(166, 155, 139))
    d.line([N / 2, 69, N / 2, N], fill=(74, 66, 56), width=3)
    d.rectangle([N / 2 + 7, 181, N / 2 + 14, 215], fill=(174, 137, 66))
    d.rectangle([N / 2 + 7, 192, N / 2 + 30, 198], fill=(203, 165, 86))
    a = rough(im, 2.5, 5)
    a += (np.sin(np.linspace(0, 190, N) + noise(5, 9)) * 3)[..., None]
    return done(a)


def cell(im, k):
    s = im.width / 4
    return im.crop((round(k % 4 * s), round(k // 4 * s), round((k % 4 + 1) * s), round((k // 4 + 1) * s)))


def repaint(name, cells):
    path = f'src/materials/{name}.jpg'
    im = Image.open(path).convert('RGB')
    s = im.width / 4
    for k, art in cells(im).items():
        x, y = round(k % 4 * s), round(k // 4 * s)
        im.paste(art.resize((round((k % 4 + 1) * s) - x, round((k // 4 + 1) * s) - y), Image.LANCZOS), (x, y))
    im.save(path, quality=90, subsampling=0, optimize=True)
    if len(sys.argv) > 1:
        im.save(f'{sys.argv[1]}/{name}-baru.jpg', quality=90)


repaint('rumah', lambda im: {
    5: batako((158, 155, 147), .3),
    6: roller((186, 190, 192), .22),
    8: folding(cell(im, 15)),
})
repaint('warung', lambda im: {
    8: batako((182, 179, 171), .16),
    9: cell(Image.open('src/materials/rumah.jpg').convert('RGB'), 2).point(lambda v: min(255, int(v * 1.35 + 18))),
    12: window(),
    13: door(),
    14: roller((206, 210, 212), .12),
})
