#!/usr/bin/env python3
# Lokalne "malowanie" arkuszy części (zapas, gdy nie ma Replicate): objętość z odległości od krawędzi,
# światło z lewej góry, faktura pędzla, poświata krawędzi i cień kontaktowy. Tylko PIL + numpy.
# Uruchomienie: python3 tools/rig/paint/shade.py <bakeDir> [--only i,j]
# Wejście: sheet-<i>.png (+ alfa z sheet-<i>-a.png), wyjście: sheet-<i>-p.png obok.
import os
import re
import sys

import numpy as np
from PIL import Image


def box(img, r, axis=None):
    # rozmycie pudełkowe przez sumy skumulowane (r w px), 2D albo wzdłuż jednej osi
    if r < 1:
        return img
    out = img
    for ax in ((0, 1) if axis is None else (axis,)):
        p = np.pad(out, [(r + 1, r) if a == ax else (0, 0) for a in range(out.ndim)], mode='edge')
        c = np.cumsum(p, axis=ax, dtype=np.float64)
        n = out.shape[ax]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax)
        lo = np.take(c, np.arange(0, n), axis=ax)
        out = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return out


def dist(mask, k):
    # przybliżona odległość od krawędzi: liczba przetrwanych erozji (4/8-sąsiedztwo na zmianę = metryka ośmiokątna)
    d = np.zeros(mask.shape, np.float32)
    cur = mask.copy()
    for s in range(k):
        if not cur.any():
            break
        d += cur
        n = cur.copy()
        n[1:, :] &= cur[:-1, :]
        n[:-1, :] &= cur[1:, :]
        n[:, 1:] &= cur[:, :-1]
        n[:, :-1] &= cur[:, 1:]
        n[0, :] = n[-1, :] = False
        n[:, 0] = n[:, -1] = False
        if s % 2:
            n[1:, 1:] &= cur[:-1, :-1]
            n[:-1, :-1] &= cur[1:, 1:]
            n[1:, :-1] &= cur[:-1, 1:]
            n[:-1, 1:] &= cur[1:, :-1]
        cur = n
    return d


def height(d, r):
    t = np.clip(d / float(r), 0.0, 1.0)
    return r * (1.0 - (1.0 - t) ** 2)  # zaokrąglony profil, płasko w środku


def shade(rgb, a, seed, team=None):
    h_, w_ = a.shape
    size = max(h_, w_)
    m = a > 0.5
    # krawędzie kolorów w obrębie części (osobne bryły: hełm, twarz, płaszcz)
    dif = np.zeros(a.shape, bool)
    dx = np.abs(rgb[:, 1:] - rgb[:, :-1]).max(axis=2) > 0.07
    dy = np.abs(rgb[1:, :] - rgb[:-1, :]).max(axis=2) > 0.07
    dif[:, 1:] |= dx
    dif[:, :-1] |= dx
    dif[1:, :] |= dy
    dif[:-1, :] |= dy
    r1 = max(6, round(size / 70))   # bryła całej części
    r2 = max(2, round(size / 340))  # faza na granicach kolorów
    dp = dist(m, r1 + 2)
    dr = dist(m & ~dif, r2 + 2)
    hs = max(1, r1 // 5)  # wygładzenie schodków metryki erozji
    h = box(box(0.75 * height(dp, r1), hs), hs) + box(box(0.55 * height(dr, r2), 1), 1)
    gy, gx = np.gradient(h)
    nz = np.ones_like(h)
    nl = np.sqrt(gx * gx + gy * gy + nz * nz)
    nx, ny, nz = -gx / nl, -gy / nl, nz / nl
    L = np.array([-0.55, -0.7, 0.9], np.float32)
    L /= np.linalg.norm(L)
    diff = nx * L[0] + ny * L[1] + nz * L[2]
    lit = 1.0 + 0.62 * (diff - L[2])                     # płasko = kolor bez zmian
    H = L + np.array([0, 0, 1], np.float32)
    H /= np.linalg.norm(H)
    spec = np.clip(nx * H[0] + ny * H[1] + nz * H[2], 0, 1) ** 28 * 0.22
    # cień kontaktowy przy krawędziach + lekki gradient całej części (góra jaśniej)
    ao = 1.0 - 0.16 * np.exp(-dr / 1.6) - 0.10 * np.exp(-dp / 4.0)
    am = box(m.astype(np.float32), max(4, r1 * 2))
    gyy, gxx = np.gradient(am)
    tilt = 1.0 - 1.1 * (gxx * L[0] + gyy * L[1]) * r1      # krawędź od światła ciemniej
    # poświata krawędzi od strony światła
    rim = np.clip(-(gxx * L[0] + gyy * L[1]) * r1 * 3, 0, 1) * np.exp(-dp / 1.5) * 0.18
    # faktura: drobne ziarno + pociągnięcia pędzla (szare, by kolor drużyny został neutralny)
    rng = np.random.default_rng(seed)
    g = box(rng.random(a.shape, dtype=np.float32), 1)
    st = box(box(rng.random(a.shape, dtype=np.float32), 7, axis=1), 1, axis=0)
    st2 = box(box(rng.random(a.shape, dtype=np.float32), 6, axis=0), 1, axis=1)
    tex = 1.0 + 0.10 * (g - g.mean()) / (g.std() + 1e-6) * 0.25 + 0.05 * ((st - st.mean()) / (st.std() + 1e-6)) * 0.5 \
        + 0.04 * ((st2 - st2.mean()) / (st2.std() + 1e-6)) * 0.5
    k = np.clip(lit * ao * np.clip(tilt, 0.85, 1.15) * tex, 0.35, 1.45)[..., None]
    out = rgb * k + (spec + rim)[..., None]
    if team is not None:  # poza kolorem drużyny: światło cieplejsze, cień chłodniejszy
        f = np.clip((k[..., 0] - 1.0) * 2.5, -1, 1) * (~team)
        out = out * (1.0 + f[..., None] * np.array([0.06, 0.01, -0.06], np.float32))
    out = np.clip(out, 0, 1)
    af = a[..., None]
    return out * af + (1.0 - af)  # na białym tle jak wejście


def main():
    args = sys.argv[1:]
    if not args:
        print('użycie: shade.py <bakeDir> [--only i,j]')
        sys.exit(2)
    bake = args[0]
    only = None
    if '--only' in args:
        only = {int(x) for x in args[args.index('--only') + 1].split(',') if x.strip()}
    ids = sorted(int(m.group(1)) for m in (re.match(r'^sheet-(\d+)\.png$', f) for f in os.listdir(bake)) if m)
    if only is not None:
        ids = [i for i in ids if i in only]
    for i in ids:
        src = os.path.join(bake, f'sheet-{i}.png')
        im = Image.open(src).convert('RGB')
        rgb = np.asarray(im, np.float32) / 255.0
        ap = os.path.join(bake, f'sheet-{i}-a.png')
        if os.path.exists(ap):
            a = np.asarray(Image.open(ap).convert('RGBA'), np.float32)[..., 3] / 255.0
            if a.shape != rgb.shape[:2]:
                a = np.asarray(Image.open(ap).convert('RGBA').resize(im.size), np.float32)[..., 3] / 255.0
        else:  # bez alfy: wszystko, co nie białe
            a = (rgb.min(axis=2) < 0.985).astype(np.float32)
        team = None
        mp = os.path.join(bake, f'sheet-{i}-m.png')
        if os.path.exists(mp):  # kolor drużyny (magenta) zostaje neutralnie szary
            q = np.asarray(Image.open(mp).convert('RGBA').resize(im.size), np.int16)
            team = (q[..., 0] > 180) & (q[..., 1] < 110) & (q[..., 2] > 180) & (q[..., 3] > 40)
        out = shade(rgb, a, seed=1000 + i, team=team)
        Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGB').save(os.path.join(bake, f'sheet-{i}-p.png'))
        print(f'shade.py: sheet-{i}-p.png')


if __name__ == '__main__':
    main()
