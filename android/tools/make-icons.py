#!/usr/bin/env python3
"""Maakt alle Android-iconen uit het webicoon van Ploeg B (zelfde logo als de webapp).

Bron: android/icon-source/app-icon-maskable-512.png (uit worker.js, ICON_APP_ICON_MASKABLE_512_PNG).
Gebruik: python3 android/tools/make-icons.py   (vereist Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / 'app/src/main/res'
SRC = ROOT / 'icon-source/app-icon-maskable-512.png'
BG = (0x14, 0x3D, 0x40)      # achtergrond van het webicoon
LETTER = (0xDB, 0xEE, 0xC2)  # de B
DOT = (0x68, 0xA5, 0x8C)     # het stipje
DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def extract(img):
    """B en stip los van de achtergrond, met zachte randen (alpha uit de kleurmenging)."""
    src = img.convert('RGB')
    w, h = src.size
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px, op = src.load(), out.load()
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            best = None
            for f in (LETTER, DOT):
                d = [f[i] - BG[i] for i in range(3)]
                v = [p[i] - BG[i] for i in range(3)]
                n = sum(c * c for c in d)
                t = max(0.0, min(1.0, sum(v[i] * d[i] for i in range(3)) / n))
                res = sum((v[i] - t * d[i]) ** 2 for i in range(3))
                if best is None or res < best[0]:
                    best = (res, t, f)
            res, t, f = best
            # Alleen pixels binnen het donkere vlak; de lichte rand van het bronbestand valt weg.
            if res > 900 or t < 0.02:
                continue
            op[x, y] = (*f, round(t * 255))
    return out


def content(layer):
    box = layer.getbbox()
    return layer.crop(box), box


def place(graphic, box, canvas_px, scale):
    """Plaats de grafiek met dezelfde ligging t.o.v. het midden als in het bronicoon."""
    w, h = graphic.size
    k = canvas_px / 512 * scale
    g = graphic.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    cx = canvas_px / 2 + ((box[0] + box[2]) / 2 - 256) * k
    cy = canvas_px / 2 + ((box[1] + box[3]) / 2 - 256) * k
    canvas = Image.new('RGBA', (canvas_px, canvas_px), (0, 0, 0, 0))
    canvas.alpha_composite(g, (round(cx - g.size[0] / 2), round(cy - g.size[1] / 2)))
    return canvas


def white(img):
    a = img.getchannel('A')
    out = Image.new('RGBA', img.size, (255, 255, 255, 0))
    out.putalpha(a)
    return out


def rounded(size, radius_frac):
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=round(size * 4 * radius_frac), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def circle(size):
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def main():
    layer = extract(Image.open(SRC))
    graphic, box = content(layer)
    letter_only = Image.new('RGBA', layer.size, (0, 0, 0, 0))
    lp, sp = letter_only.load(), layer.load()
    for y in range(layer.size[1]):
        for x in range(layer.size[0]):
            c = sp[x, y]
            if c[3] and c[:3] == LETTER:
                lp[x, y] = c
    letter, lbox = content(letter_only)
    for name, f in DENSITIES.items():
        # Adaptief icoon: 108dp, veilige zone 66dp. Schaal 0,67 geeft dezelfde verhouding als het webicoon en houdt het stipje binnen elk masker.
        fg = place(graphic, box, round(108 * f), 0.67)
        save(fg, RES / f'mipmap-{name}/ic_launcher_foreground.png')
        save(white(place(letter, lbox, round(108 * f), 0.67)), RES / f'mipmap-{name}/ic_launcher_monochrome.png')
        # Klassiek icoon (Android 6 en 7): afgeronde tegel en ronde variant, 48dp.
        size = round(48 * f)
        tile = Image.new('RGBA', (size, size), (*BG, 255))
        tile.alpha_composite(place(graphic, box, size, 1.0))
        sq = tile.copy(); sq.putalpha(rounded(size, 0.22)); save(sq, RES / f'mipmap-{name}/ic_launcher.png')
        rd = Image.new('RGBA', (size, size), (*BG, 255)); rd.alpha_composite(place(graphic, box, size, 0.86)); rd.putalpha(circle(size))
        save(rd, RES / f'mipmap-{name}/ic_launcher_round.png')
        # Meldingsicoon: witte B op transparant, 24dp.
        n = round(24 * f)
        lw, lh = letter.size
        k = n * 0.78 / max(lw, lh)
        b = white(letter.resize((max(1, round(lw * k)), max(1, round(lh * k))), Image.LANCZOS))
        ni = Image.new('RGBA', (n, n), (255, 255, 255, 0)); ni.alpha_composite(b, ((n - b.size[0]) // 2, (n - b.size[1]) // 2))
        save(ni, RES / f'drawable-{name}/ic_notification.png')
        # Opstartscherm: logo op de achtergrondkleur van de app, 180dp.
        save(place(graphic, box, round(180 * f), 1.0), RES / f'drawable-{name}/splash.png')
        # Snelkoppelingen: zelfde tegel als het klassieke icoon.
        save(sq, RES / f'drawable-{name}/shortcut_icon.png')
    print('Iconen gemaakt in', RES)


if __name__ == '__main__':
    main()
