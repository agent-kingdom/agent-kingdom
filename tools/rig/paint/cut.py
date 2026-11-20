#!/usr/bin/env python3
"""Cięcie pomalowanych arkuszy na części lalki (para do tools/rig/paint/bake.cjs):
    python3 tools/rig/paint/cut.py <katalog wypieku> <styl> <public>
Bierze sheet-i-p.png (obraz malarza, dowolna rozdzielczość, skalowany do size x size), alfę z sheet-i-a.png i maskę
barwy drużyny z różnicy sheet-i-m.png / sheet-i-g.png. Zapisuje public/themes/<styl>/rig/paint/<klucz>.webp (malunek
poza barwą drużyny), <klucz>-d.webp (jasność malunku w barwie drużyny, barwi ją filtr w core/rig.js) i paint-data.js.
"""
import json
import os
import sys

import numpy as np
from PIL import Image


def shifts(a):
    """8 sąsiadów (przesunięcia o 1 px, brzeg zerowy)."""
    out = []
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx:
                s = np.zeros_like(a)
                s[max(dy, 0):a.shape[0] + min(dy, 0), max(dx, 0):a.shape[1] + min(dx, 0)] = \
                    a[max(-dy, 0):a.shape[0] + min(-dy, 0), max(-dx, 0):a.shape[1] + min(-dx, 0)]
                out.append(s)
    return out


def pad_edge(paint, alpha, n=2):
    """Brzeg sylwetki (n px) dostaje barwę z wnętrza — bez białej obwódki, gdy malarz zwęził kształt."""
    inside = alpha > 0.02
    core = inside.copy()
    for _ in range(n):
        core = core & np.logical_and.reduce(shifts(core))
    ok = core.copy()
    col = paint * ok[..., None]
    for _ in range(n + 2):
        need = inside & ~ok
        if not need.any():
            break
        acc = np.zeros_like(paint)
        cnt = np.zeros(ok.shape, np.float32)
        for c, o in zip(shifts(col), shifts(ok.astype(np.float32))):
            acc += c
            cnt += o
        fill = need & (cnt > 0)
        col[fill] = acc[fill] / cnt[fill][:, None]
        ok = ok | fill
    out = paint.copy()
    m = inside & ~core & ok
    out[m] = col[m]
    return out


def main():
    bake, skin, pub = sys.argv[1:4]
    # --check: część, której malunek odbiega od wektora (model dorysował coś obcego), zostaje wektorem
    check = '--check' in sys.argv[4:]
    skipped = 0
    lay = json.load(open(os.path.join(bake, 'layout.json')))
    size = lay['size']
    out_dir = os.path.join(pub, 'themes', skin, 'rig', 'paint')
    os.makedirs(out_dir, exist_ok=True)
    items = {}
    for sh in lay['sheets']:
        i = sh['i']
        src = os.path.join(bake, f'sheet-{i}-p.png')
        if not os.path.exists(src):
            print(f'brak {src}, pomijam arkusz {i}')
            continue
        paint = np.asarray(Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32)
        alpha = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-a.png')).convert('RGBA'))[..., 3].astype(np.float32) / 255
        m = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-m.png')).convert('RGBA')).astype(np.int16)
        g = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-g.png')).convert('RGBA')).astype(np.int16)
        dye = ((np.abs(m[..., :3] - g[..., :3]).max(axis=2) > 60) & (alpha > 0)).astype(np.float32)
        paint = pad_edge(paint, alpha)
        lum = paint[..., 0] * 0.299 + paint[..., 1] * 0.587 + paint[..., 2] * 0.114
        if check:
            vec = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}.png')).convert('RGB')).astype(np.float32)
            va = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-a.png')).convert('RGBA'))[..., :3].astype(np.float32)
        for it in sh['items']:
            X, Y, W, H = it['px']
            sl = (slice(Y, Y + H), slice(X, X + W))
            a = alpha[sl]
            dm = dye[sl]
            if check and (a > .5).sum() >= 5:
                mk = a > .5
                mad = np.abs(paint[sl] - vec[sl]).mean(axis=2)[mk].mean()
                lp, lv = paint[sl].mean(axis=2)[mk], vec[sl].mean(axis=2)[mk]
                cor = np.corrcoef(lp, lv)[0, 1] if lp.std() > 1 and lv.std() > 1 else 1.0
                # biała plama: malarz zostawił tło tam, gdzie wektor ma kolor
                wb = ((paint[sl].min(axis=2) > 235) & (vec[sl].min(axis=2) < 200))[mk].mean()
                # pełny prostokąt alfy: część z obcinaniem (clip/mask) albo tłem, którego wypiek nie oddał
                full = (a > .5).mean() > .9
                if (mad > 30 and cor < .5) or mad > 70 or wb > .12 or full:
                    skipped += 1
                    continue
            rgb = paint[sl]
            if check:
                # półprzezroczyste brzegi, poświaty i cienie: kolor z wektora (bez białych obwódek z tła malarza)
                rgb = np.where((a < .9)[..., None], va[sl], rgb)
            rgba = np.dstack([rgb, a * (1 - dm) * 255]).clip(0, 255).astype(np.uint8)
            key = it['key']
            Image.fromarray(rgba, 'RGBA').save(os.path.join(out_dir, f'{key}.webp'), quality=88, method=6)
            x, y, w, h = it['u']
            rec = {'f': f'themes/{skin}/rig/paint/{key}.webp', 'x': round(x, 4), 'y': round(y, 4), 'w': round(w, 4), 'h': round(h, 4)}
            if dm.sum() > 30:
                L = lum[sl]
                p98 = np.percentile(L[dm > 0], 98) or 1.0
                Ln = (L / max(p98, 1e-3)).clip(0, 1) * 255
                d = np.dstack([Ln, Ln, Ln, a * dm * 255]).clip(0, 255).astype(np.uint8)
                Image.fromarray(d, 'RGBA').save(os.path.join(out_dir, f'{key}-d.webp'), quality=88, method=6)
                rec['d'] = f'themes/{skin}/rig/paint/{key}-d.webp'
            items[key] = rec
        print(f'arkusz {i}: {len(sh["items"])} części')
    data = {'items': items}
    with open(os.path.join(pub, 'themes', skin, 'rig', 'paint-data.js'), 'w') as fh:
        fh.write("'use strict';\n// Malowane części lalki (tools/rig/paint/cut.py) — plik generowany.\n")
        fh.write('window.KIS_PAINT = window.KIS_PAINT || {};\n')
        fh.write(f"window.KIS_PAINT['{skin}'] = {json.dumps(data, separators=(',', ':'))};\n")
    print(f'części: {len(items)} → {out_dir}' + (f' (odrzucone, zostają wektorem: {skipped})' if check else ''))


if __name__ == '__main__':
    main()
