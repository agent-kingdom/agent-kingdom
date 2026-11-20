#!/usr/bin/env python3
# Zestaw stroju "poor" (haiku, tańsze modele): najuboższy. Spłowiała, połatana tunika w barwie drużyny, postrzępiony dół,
# brud i zacieki, sznurek zamiast pasa, boso, włosy w nieładzie, zarost, bez wieńca, chudsze kończyny (.ai/ateny/RIG.md).
#
# Skrypt jest powtarzalny: bierze gotowe części base (parts-data.js, parts/base/), przerabia je i zapisuje parts/poor/
# oraz sets/poor.js. Malowane elementy pochodzą z malunku (sznur z role_painter.png), reszta to obróbka malunku, nie wektor.
#
# Wypłowienie jest zapisane w samych pikselach: recolorPixels (art.js) farbuje wełnę tym słabiej, im większa chroma d
# (pełna farba przy d = 0,14, zero przy 0,24), więc mapa zużycia wear steruje siłą farby w każdym punkcie. Brud ma
# d powyżej progu albo mx poniżej 0,38 i zostaje brunatny na każdym kolorze. Łata z worka jest niefarbowana, a łata ciemna
# idzie gałęzią niebieską, czyli dostaje ciemniejszy odcień barwy drużyny.
#
# Użycie: <venv>/bin/python tools/rig/costume_poor.py; ocena na public/dev/rig.html?clip=idle&tier=poor (prawdziwe farbowanie).
import argparse
import json
import math
import os
import pathlib
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutlib import fill_from_core, poly_mask, smooth

ROOT = pathlib.Path(__file__).resolve().parents[2]
RIG = ROOT / 'public/themes/ateny/rig'
SPRITES = ROOT / 'public/themes/ateny/sprites'
OUT = RIG / 'parts/poor'
SEED = 1977
DIRT = np.array([0.37, 0.27, 0.18], np.float32)
FAR = 0.78  # jak w cut.py

TEAMS = ['#2563eb', '#f9bb10', '#1f2230', '#f4f1ea', '#86db06']


def load_parts():
    """Czyta parts-data.js przez Node: to jedyne pewne źródło geometrii części."""
    js = RIG / 'parts-data.js'
    out = subprocess.check_output(['node', '-e', f"global.window={{}};require({json.dumps(str(js))});console.log(JSON.stringify(window.AT_RIG_PARTS))"])
    return json.loads(out)


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255


def save_webp(arr, path, q=92):
    Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(path, 'WEBP', quality=q, alpha_quality=100, method=6, exact=True)


def hsv_parts(rgb):
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    d = mx - mn
    return mx, mn, d, d / (mx + 1e-6)


def hue_deg(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(axis=2)
    d = mx - rgb.min(axis=2) + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4))
    return h * 60


def luma(rgb):
    return rgb[..., 0] * 0.3 + rgb[..., 1] * 0.59 + rgb[..., 2] * 0.11


def cloth_mask(img):
    """Maska tkaniny: niskie nasycenie albo chłodny odcień; bez skóry, pasa i konturów."""
    rgb, a = img[..., :3], img[..., 3]
    mx, _, d, sat = hsv_parts(rgb)
    h = hue_deg(rgb)
    m = ((((sat <= 0.36) | ((h > 185) & (h < 275) & (sat > 0.08)))) & (mx > 0.30) & (a > 0.25)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 600:
            keep[lab == i] = 1
    return keep.astype(np.float32)


def remove_brooch(img):
    """Zamalowuje zapinkę na ramieniu, jeśli jest: okrągła brązowo-złota plama w górnej części tułowia."""
    rgb, a = img[..., :3], img[..., 3]
    h = hue_deg(rgb)
    mx, _, d, sat = hsv_parts(rgb)
    H, W = a.shape
    gold = ((h > 28) & (h < 62) & (sat > 0.32) & (a > 0.3)).astype(np.uint8)
    gold[int(H * 0.42):] = 0
    gold = cv2.morphologyEx(gold, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(gold, connectivity=8)
    if n <= 1:
        return img, np.zeros((H, W), np.float32)
    best = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, w, hh = stats[best, :4]
    if stats[best, cv2.CC_STAT_AREA] < 60:
        return img, np.zeros((H, W), np.float32)
    mask = np.zeros((H, W), np.uint8)
    cv2.ellipse(mask, (int(x + w // 2), int(y + hh // 2)), (int(w // 2 + 7), int(hh // 2 + 7)), 0, 0, 360, 1, -1)
    bgr = (rgb[..., ::-1] * 255).astype(np.uint8).copy()
    fixed = cv2.inpaint(bgr, mask, 7, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32) / 255
    f = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.6)[..., None]
    out = img.copy()
    out[..., :3] = rgb * (1 - f) + fixed * f
    return out, mask.astype(np.float32)



def fbm(shape, rng, sig=40.0, octaves=4, ax=1.0, ay=1.0):
    h, w = shape
    out = np.zeros((h, w), np.float32)
    amp = 1.0
    for i in range(octaves):
        s = sig / 2 ** i
        n = rng.normal(0, 1, (h, w)).astype(np.float32)
        n = cv2.GaussianBlur(n, (0, 0), sigmaX=max(0.5, s * ax), sigmaY=max(0.5, s * ay))
        out += amp * n / (n.std() + 1e-6)
        amp *= 0.55
    lo, hi = np.percentile(out, [2, 98])
    return np.clip((out - lo) / (hi - lo), 0, 1).astype(np.float32)


def ell(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def solidify(img, r=13):
    """Tkanina bez dziur: domyka alfę i zalewa dziury kolorem z sąsiedztwa."""
    a = img[..., 3]
    m = (a > 0.5).astype(np.uint8)
    closed = cv2.morphologyEx(m, cv2.MORPH_CLOSE, ell(r)).astype(bool)
    n, lab = cv2.connectedComponents((~closed).astype(np.uint8), connectivity=4)
    border = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    solid = np.isin(lab, list(border), invert=True) | closed
    core = a > 0.9
    rgb = fill_from_core(img[..., :3], core)
    hole = cv2.GaussianBlur((solid & ~core).astype(np.float32), (0, 0), 1.5)[..., None]
    soft = cv2.GaussianBlur(rgb, (0, 0), 2.6)
    rgb = rgb * (1 - hole) + soft * hole
    al = np.maximum(a, cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.8))
    return np.dstack([rgb, al])


def inpaint(rgb, mask, r=6, blur=2.2):
    """Zamalowuje maskę kolorem z brzegów."""
    bgr = (np.clip(rgb[..., ::-1], 0, 1) * 255).astype(np.uint8)
    fixed = cv2.inpaint(bgr, mask.astype(np.uint8), r, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32) / 255
    if blur:
        fixed = cv2.GaussianBlur(fixed, (0, 0), blur)
    f = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 1.2)[..., None]
    return rgb * (1 - f) + fixed * f


def belt_mask(img):
    """Skórzany pas: brunatne piksele w dolnej części tułowia (razem z węzłem i zwisem)."""
    rgb, a = img[..., :3], img[..., 3]
    mx, _, d, sat = hsv_parts(rgb)
    H = a.shape[0]
    m = ((sat > 0.34) & (mx < 0.72) & (a > 0.3)).astype(np.uint8)
    m[:int(H * 0.78)] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.dilate(m, ell(4))


def wool(img, cloth, wear, rng):
    """Tkanina: fałdy z malunku, chroma z mapy zużycia; mx ponad progiem, żeby farba doszła też do fałd."""
    rgb = img[..., :3]
    L = luma(rgb)
    sel = (cloth > 0.5) & (img[..., 3] > 0.9)
    lit = np.percentile(L[sel], 90) if sel.any() else 0.9
    T = np.clip(L / lit, 0, 1.06)
    v = 0.57 + 0.37 * smooth(0.48, 1.02, T)
    v = np.where(T < 0.48, 0.57 * np.clip(T / 0.48, 0, 1) ** 0.8, v)
    v = v * (1 + 0.035 * (fbm(L.shape, rng, 2.0, 2) - 0.5))
    d = 0.148 + 0.07 * wear
    woolrgb = np.dstack([v, v - d * 0.52, v - d])
    m = cv2.GaussianBlur(cloth, (0, 0), 0.8)[..., None]
    out = img.copy()
    out[..., :3] = np.clip(rgb * (1 - m) + woolrgb * m, 0, 1)
    return out, np.clip(T, 0, 1)


def protect_skin(img, cloth):
    """Skóra w części farbowanej: chroma ponad progiem wełny, inaczej światła na szyi złapałyby farbę."""
    rgb = img[..., :3].copy()
    mx, mn, d, _ = hsv_parts(rgb)
    wc = (1 - smooth(0.14, 0.24, d)) * smooth(0.38, 0.52, mx)
    risky = (wc > 0.01) & (cloth < 0.5)
    k = np.where(risky, np.clip(0.255 - d, 0, 1), 0)
    idx = rgb.argmin(axis=2)
    for c in range(3):
        rgb[..., c] = np.where(idx == c, rgb[..., c] - k, rgb[..., c])
    out = img.copy()
    out[..., :3] = np.clip(rgb, 0, 1)
    return out


def soil(img, g, T=None):
    """Brud: brunatny, poza farbą; fałdy prześwitują."""
    out = img.copy()
    t = 1.0 if T is None else (0.72 + 0.34 * T)[..., None]
    gg = np.clip(g, 0, 1)[..., None]
    out[..., :3] = img[..., :3] * (1 - gg) + (DIRT * t) * gg
    return out


def patch(img, T, cx, cy, w, h, rot, kind, rng):
    """Łata przyszyta na tkaninie: nieregularny kawałek, fałdy idą pod nią dalej, wokół szew z grubej nici."""
    H, W = T.shape
    n = 16
    pts = []
    for i in range(n):
        u = i / n * 4
        side = int(u)
        s = u - side
        c = [(-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)]
        x = (c[side][0] * (1 - s) + c[side + 1][0] * s) * w / 2
        y = (c[side][1] * (1 - s) + c[side + 1][1] * s) * h / 2
        pts.append((x + rng.normal(0, 2.2), y + rng.normal(0, 2.2)))
    ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    pts = [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in pts]
    m = poly_mask((H, W), pts)
    a = img[..., 3]
    m = m * smooth(0.6, 0.95, a)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    xr = X * ca + Y * sa
    yr = -X * sa + Y * ca
    weave = 0.5 + 0.5 * np.sin(xr * 2 * np.pi / (3.4 if kind == 'sack' else 2.7)) * np.sin(yr * 2 * np.pi / (3.4 if kind == 'sack' else 2.7))
    nub = fbm((H, W), rng, 3.0, 2)
    tone = cv2.GaussianBlur(T, (0, 0), 1.6) * (0.90 + 0.12 * weave + 0.10 * (nub - 0.5))
    if kind == 'sack':
        lay = np.dstack([0.66 * tone, 0.50 * tone, 0.34 * tone])
    else:
        # gałąź niebieska recolorPixels: l2 = jasność drużyny + (l - 0,3), nasycenie z s
        l = 0.19 + 0.09 * tone
        s = 0.33
        q = l * (1 + s)
        p = 2 * l - q
        lay = np.dstack([p, p + (q - p) * 0.37, q])
    out = img.copy()
    rgb = out[..., :3]
    # cień pod brzegiem łaty i zgrubienie szwu
    edge = cv2.GaussianBlur(m, (0, 0), 2.2) * (1 - m)
    rgb = rgb * (1 - 0.34 * edge[..., None])
    rgb = rgb * (1 - m[..., None]) + lay * m[..., None]
    # nić: krótkie ściegi w poprzek brzegu
    th = np.zeros((H * 2, W * 2), np.float32)
    P = pts + [pts[0]]
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        steps = max(1, int(L / 7))
        nx, ny = (y1 - y0) / (L + 1e-6), -(x1 - x0) / (L + 1e-6)
        for i in range(steps):
            t = (i + 0.5) / steps
            px = x0 + (x1 - x0) * t
            py = y0 + (y1 - y0) * t
            ln = rng.uniform(3.0, 5.0)
            sk = rng.uniform(-2, 2)
            a0 = (int((px + nx * ln + sk) * 2), int((py + ny * ln) * 2))
            a1 = (int((px - nx * ln - sk) * 2), int((py - ny * ln) * 2))
            cv2.line(th, a0, a1, 1.0, 2, cv2.LINE_AA)
    th = cv2.resize(th, (W, H), interpolation=cv2.INTER_AREA)
    th = th * smooth(0.5, 0.9, a)
    rgb = rgb * (1 - 0.86 * th[..., None]) + np.array([0.13, 0.095, 0.07], np.float32) * 0.86 * th[..., None]
    out[..., :3] = np.clip(rgb, 0, 1)
    return out


_rope = None


def rope_src():
    """Prawdziwy malowany sznur z węzłem i zwisem: role_painter.png, x 160..335, y 396..655."""
    global _rope
    if _rope is not None:
        return _rope
    s = rgba(SPRITES / 'role_painter.png')
    c = s[396:655, 160:335].copy()
    H, W = c.shape[:2]
    mx, _, d, sat = hsv_parts(c[..., :3])
    brown = ((sat > 0.33) | (mx < 0.56)).astype(np.uint8)
    zone = np.zeros((H, W), np.uint8)
    zone[2:32, 8:164] = 1
    cv2.circle(zone, (112, 22), 21, 1, -1)
    zone[20:254, 103:124] = 1
    m = cv2.morphologyEx(brown & zone, cv2.MORPH_CLOSE, ell(2))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, ell(1))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    best = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    al = cv2.GaussianBlur((lab == best).astype(np.float32), (0, 0), 0.7)
    rgb = fill_from_core(c[..., :3], lab == best)
    _rope = (np.dstack([rgb, al]), H, W)
    return _rope


def lay_rope(img, x_l, x_k, x_r, y_c, sy=0.60, clip=None):
    """Nakłada sznur: pas biegnie od x_l do x_r przez węzeł x_k na wysokości y_c, zwis krótszy o sy."""
    src, sH, sW = rope_src()
    H, W = img.shape[:2]
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    mx = np.interp(X.ravel(), [x_l, x_k, x_r], [8, 112, 164]).reshape(H, W).astype(np.float32)
    yy = Y - y_c
    my = np.where(yy < 12, yy + 16, 28 + (yy - 12) / sy).astype(np.float32)
    pm = src.copy()
    pm[..., :3] *= pm[..., 3:4]
    lay = cv2.remap(pm, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    lay = np.clip(lay, 0, 1)
    al = lay[..., 3:4]
    if clip is not None:
        al = al * clip[..., None]
    # sznur rzuca wąski cień na tkaninę
    sh = cv2.GaussianBlur(np.roll(al[..., 0], (2, 1), (0, 1)), (0, 0), 2.0)[..., None] * (1 - al)
    out = img.copy()
    rgb = out[..., :3] * (1 - 0.40 * sh)
    k = al / np.maximum(lay[..., 3:4], 1e-4)
    # sznur brudny i ciemny: ma nie złapać farby (mx < 0,38 albo d > 0,24)
    rope_rgb = np.clip(lay[..., :3] / np.maximum(lay[..., 3:4], 1e-4), 0, 1) * np.array([0.80, 0.76, 0.72], np.float32)
    out[..., :3] = rgb * (1 - al) + rope_rgb * al
    return out


def torn_hem(W, ybase, rng):
    """Krzywa dolnego brzegu: nierówna linia, zwisające języki szmaty i rozdarcia w górę."""
    x = np.arange(W, dtype=np.float32)

    def nz(s):
        v = cv2.GaussianBlur(rng.normal(0, 1, (1, W)).astype(np.float32), (0, 0), sigmaX=s).ravel()
        return v / (v.std() + 1e-6)

    y = ybase + 8 * nz(26) + 4.5 * nz(8) + 1.6 * nz(1.5)
    for _ in range(9):
        x0, w, L = rng.uniform(0, W), rng.uniform(9, 22), rng.uniform(16, 44)
        y += L * np.clip(1 - np.abs(x - x0) / w, 0, 1) ** 1.3
    for _ in range(6):
        x0, w, L = rng.uniform(0, W), rng.uniform(3.5, 8), rng.uniform(18, 44)
        y -= L * np.clip(1 - np.abs(x - x0) / w, 0, 1) ** 0.8
    return y


def do_skirt(base, rng):
    img = solidify(base)
    H, W = img.shape[:2]
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    rgb, a = img[..., :3], img[..., 3]
    mx, _, d, sat = hsv_parts(rgb)
    # zwis pasa i kontury meandra: zamalować; meander leży w pasie u dołu
    blue = ((rgb[..., 2] > rgb[..., 0] - 0.02) & (a > 0.2)).astype(np.uint8)
    blue[:int(H * 0.5)] = 0
    rows = np.where(blue.sum(axis=1) > W * 0.2)[0]
    ytop = int(rows.min()) if rows.size else int(H * 0.72)
    band = np.zeros((H, W), np.uint8)
    band[ytop - 8:] = 1
    brown = ((sat > 0.34) & (mx < 0.72) & (a > 0.3)).astype(np.uint8)
    img = img.copy()
    for x in range(W):
        col = np.where(a[:, x] > 0.8)[0]
        col = col[(col > ytop - 30) & (col < ytop - 8)]
        if col.size:
            c = np.median(rgb[col, x], axis=0)
            yy = np.where(band[:, x])[0]
            img[yy, x, :3] = c
    img[..., :3] = cv2.GaussianBlur(img[..., :3], (0, 0), sigmaX=1.6, sigmaY=0.1) * band[..., None] + img[..., :3] * (1 - band[..., None])
    if brown.sum():
        img[..., :3] = inpaint(img[..., :3], cv2.dilate(brown, ell(3)), 5, 1.6)
    cloth = (img[..., 3] > 0.1).astype(np.float32)
    wear = np.clip(0.34 + 0.46 * fbm((H, W), rng, 34) * fbm((H, W), rng, 12, 3) + 0.30 * smooth(ytop - 90, ytop, Y), 0, 1)
    img, T = wool(img, cloth, wear, rng)
    # brud: zacieki biegną w dół, gęstnieją przy brzegu
    streak = fbm((H, W), rng, 10, 3, ax=0.45, ay=2.6)
    blot = fbm((H, W), rng, 22, 4)
    g = 0.72 * smooth(0.62, 0.92, blot) + 0.55 * smooth(0.60, 0.88, streak) * smooth(ytop - 130, ytop - 30, Y)
    hem = torn_hem(W, ytop + 2, rng)
    g = np.maximum(g, 0.80 * smooth(52, 2, hem[None, :] - Y) * (0.45 + 0.75 * fbm((H, W), rng, 7, 3)))
    img = soil(img, g, T)
    # łaty
    img = patch(img, T, 192, 118, 74, 58, -7, 'sack', rng)
    img = patch(img, T, 88, 132, 62, 66, 6, 'dark', rng)
    # postrzępiony dół: alfa z krzywej, nitki poniżej
    al = img[..., 3] * (1 - smooth(-1.0, 1.0, Y - hem[None, :]))
    rgbf = fill_from_core(img[..., :3], al > 0.8)
    th = np.zeros((H * 2, W * 2), np.float32)
    for _ in range(90):
        x0 = rng.uniform(4, W - 4)
        y0 = float(np.interp(x0, np.arange(W), hem)) - 2
        L, dx = rng.uniform(6, 24), rng.uniform(-3.5, 3.5)
        cv2.line(th, (int(x0 * 2), int(y0 * 2)), (int((x0 + dx) * 2), int((y0 + L) * 2)), 1.0, 2, cv2.LINE_AA)
    th = cv2.resize(th, (W, H), interpolation=cv2.INTER_AREA) * (img[..., 3] > 0.5) * 0.9
    al = np.maximum(al, th)
    return np.dstack([rgbf, al]), T


def do_torso(base, rng):
    img = solidify(base, 9)
    img, _ = remove_brooch(img)
    H, W = img.shape[:2]
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    belt = belt_mask(img)
    rows = np.where(belt.sum(axis=1) > W * 0.25)[0]
    y_c = float(rows.mean()) if rows.size else H - 24.0
    img[..., :3] = inpaint(img[..., :3], belt, 7, 2.4)
    cloth = cloth_mask(img)
    cloth = np.maximum(cloth, cv2.dilate(belt, ell(2)).astype(np.float32))
    wear = np.clip(0.34 + 0.46 * fbm((H, W), rng, 30) * fbm((H, W), rng, 11, 3) + 0.30 * smooth(H * 0.35, 0, Y), 0, 1)
    img, T = wool(img, cloth, wear, rng)
    img = protect_skin(img, cloth)
    streak = fbm((H, W), rng, 9, 3, ax=0.5, ay=2.4)
    blot = fbm((H, W), rng, 18, 4)
    g = (0.62 * smooth(0.64, 0.92, blot) + 0.42 * smooth(0.64, 0.9, streak)) * cloth
    g = np.maximum(g, 0.55 * cloth * smooth(y_c - 38, y_c - 6, Y) * fbm((H, W), rng, 8, 3))
    img = soil(img, g, T)
    img = patch(img, T, 176, 196, 56, 48, 8, 'sack', rng)
    img = patch(img, T, 150, 96, 38, 40, -12, 'dark', rng)
    ys, xs = np.where((img[..., 3] > 0.6) & (np.abs(Y - y_c) < 4))
    x_l, x_r = float(xs.min()), float(xs.max())
    x_k = x_l + (x_r - x_l) * 0.76
    clip = cv2.dilate((img[..., 3] > 0.5).astype(np.uint8), ell(2)).astype(np.float32)
    img = lay_rope(img, x_l - 1, x_k, x_r + 1, y_c, clip=clip)
    return img, (x_l, x_k, x_r, y_c)


def thin(img, mid, end):
    """Zwężenie w poprzek kości: najmocniej w połowie, stawy zostają szersze, więc kolana i łokcie wystają."""
    H, W = img.shape[:2]
    a = img[..., 3]
    rows = np.where((a > 0.5).any(axis=1))[0]
    y0, y1 = rows.min(), rows.max()
    centre = np.full(H, W / 2.0, np.float32)
    for y in rows:
        xs = np.where(a[y] > 0.5)[0]
        centre[y] = (xs.min() + xs.max()) / 2
    centre = cv2.GaussianBlur(centre.reshape(-1, 1), (0, 0), sigmaX=0.1, sigmaY=18).ravel()
    t = np.clip((np.arange(H) - y0) / max(1, y1 - y0), 0, 1)
    s = end + (mid - end) * np.sin(np.pi * t) ** 0.7
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    mx = centre[:, None] + (X - centre[:, None]) / s[:, None]
    pm = img.copy()
    pm[..., :3] *= pm[..., 3:4]
    o = np.clip(cv2.remap(pm, mx.astype(np.float32), Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    al = o[..., 3:4]
    return np.dstack([np.clip(o[..., :3] / np.maximum(al, 1e-4), 0, 1), al])


def skin(img, rng, dirt=0.0, y_from=0.0):
    """Skóra: mniej nasycona, ogorzała, mięśnie mniej wyrzeźbione, brud i kurz rosną ku końcowi kończyny."""
    H, W = img.shape[:2]
    rgb = img[..., :3]
    a = img[..., 3]
    core = cv2.erode((a > 0.7).astype(np.uint8), ell(4)).astype(np.float32)
    core = cv2.GaussianBlur(core, (0, 0), 3)[..., None]
    soft = cv2.GaussianBlur(rgb, (0, 0), 9)
    rgb = rgb * (1 - 0.34 * core) + soft * 0.34 * core
    gray = luma(rgb)[..., None]
    rgb = gray + (rgb - gray) * 0.86
    rgb = rgb * np.array([0.90, 0.82, 0.73], np.float32)
    Y = np.mgrid[0:H, 0:W][0].astype(np.float32)
    amt = dirt * smooth(y_from * H, H, Y) if dirt else np.zeros((H, W), np.float32)
    n = fbm((H, W), rng, 12, 4)
    g = np.clip(amt * (0.35 + 1.0 * n) + 0.13 * smooth(0.55, 0.9, fbm((H, W), rng, 16, 3)), 0, 0.82)[..., None]
    rgb = rgb * (1 - g) + (DIRT * (0.55 + 0.75 * gray)) * g
    return np.dstack([np.clip(rgb, 0, 1), a])


def strap_mask(img, thr=0.66, rel=True):
    rgb, a = img[..., :3], img[..., 3]
    V = rgb.max(axis=2)
    ref = np.percentile(V[a > 0.8], 80) if (a > 0.8).any() else 0.85
    m = ((V < thr * ref) & (a > 0.2)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return m


def grain(rgb, mask, rng, amp=0.012):
    n = fbm(mask.shape, rng, 1.6, 2) - 0.5
    return rgb + (n * amp * 2 * mask)[..., None]


def do_shin(base, rng):
    img = base.copy()
    img[..., :3] = fill_from_core(img[..., :3], img[..., 3] > 0.9)
    m = strap_mask(img)
    H, W = m.shape
    m[:int(H * 0.45)] = 0
    m = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_CLOSE, ell(4)), ell(4))
    img[..., :3] = grain(inpaint(img[..., :3], m, 7, 3.2), cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2), rng)
    img = thin(img, 0.78, 0.90)
    return skin(img, rng, dirt=0.74, y_from=0.42)


def do_foot(base, rng):
    img = base.copy()
    H, W = img.shape[:2]
    a = img[..., 3]
    img[..., :3] = fill_from_core(img[..., :3], a > 0.9)
    m = strap_mask(img, 0.72)
    # podeszwa: dolne wiersze; kolumna po kolumnie szukamy górnej krawędzi podeszwy
    ys, xs = np.where(a > 0.5)
    ymax = int(ys.max())
    sole_top = int(ymax - 0.20 * (ymax - ys.min()))
    sole = np.zeros((H, W), bool)
    sole[sole_top:] = (m[sole_top:] > 0) | (a[sole_top:] < 0.5)
    bottom = np.zeros(W, np.float32)
    for x in range(W):
        col = np.where((a[:, x] > 0.5) & ~sole[:, x])[0]
        bottom[x] = col.max() if col.size else -1
    ok = bottom >= 0
    xs_ok = np.where(ok)[0]
    x0, x1 = xs_ok.min(), xs_ok.max()
    b = cv2.medianBlur(np.interp(np.arange(W), xs_ok, bottom[xs_ok]).astype(np.float32).reshape(1, -1), 5).ravel()
    # paski i podeszwa: zamalować skórą
    strap = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_CLOSE, ell(3)), ell(3))
    strap[sole_top + 2:] = 1
    img[..., :3] = grain(inpaint(img[..., :3], strap, 6, 2.2), cv2.GaussianBlur(strap.astype(np.float32), (0, 0), 1.2), rng)
    # bosa stopa stoi na ziemi: dolna linia z łukiem podbicia, zaokrąglona pięta i palce
    ground = float(ymax)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    t = np.clip((np.arange(W) - x0) / max(1, x1 - x0), 0, 1)
    arch = 6.5 * np.exp(-((t - 0.46) / 0.15) ** 2)
    round_ends = 11 * (1 - smooth(0, 0.05, t)) + 13 * smooth(0.93, 1.0, t)
    low = np.minimum(ground - arch - round_ends, ground)
    al = 1 - smooth(-1.0, 1.0, Y - low[None, :])
    al = np.minimum(img[..., 3], al)
    # od spodu ciemniej (brudna podeszwa, kontakt z ziemią)
    under = smooth(15, 0, low[None, :] - Y)[..., None]
    rgb = img[..., :3] * (1 - 0.46 * under)
    # palce: krótkie bruzdy przy przednim końcu stopy (malunek palców zniknął razem z paskami)
    items = []
    for i, off in enumerate((9, 17, 25, 33)):
        xb = float(x1 - off)
        yb = float(low[int(xb)])
        items.append((bez((xb, yb), (xb - 2.5, yb - 5), (xb - 1.5, yb - 11 + i)), 1.0))
    st = cv2.GaussianBlur(strokes((H, W), items), (0, 0), 0.6)[..., None]
    rgb = rgb * (1 - 0.72 * st) + np.array([0.20, 0.12, 0.08], np.float32) * 0.72 * st
    out = np.dstack([rgb, al])
    out = thin(out, 0.94, 0.96)
    return skin(out, rng, dirt=0.90, y_from=-1.0)


def strokes(shape, items, thick=1):
    """Warstwa kresek (alfa) z nadpróbkowaniem 3 ×."""
    H, W = shape
    c = np.zeros((H * 3, W * 3), np.float32)
    for pts, val in items:
        p = np.round(np.array(pts, np.float32) * 3 * 16).astype(np.int32)
        cv2.polylines(c, [p], False, float(val), thick * 3, cv2.LINE_AA, shift=4)
    return cv2.resize(c, (W, H), interpolation=cv2.INTER_AREA)


def bez(p0, p1, p2, n=7):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * np.array(p0) + 2 * (1 - t) * t * np.array(p1) + t ** 2 * np.array(p2)


def do_head(base, rng):
    pad = 26
    img = np.zeros((base.shape[0] + pad * 2, base.shape[1] + pad, 4), np.float32)
    img[pad:pad + base.shape[0], pad:pad + base.shape[1]] = base
    H, W = img.shape[:2]
    rgb = fill_from_core(img[..., :3], img[..., 3] > 0.9)
    a = img[..., 3]
    V = rgb.max(axis=2)
    hair = ((V < 0.36) & (a > 0.5)).astype(np.uint8)
    hair = cv2.morphologyEx(hair, cv2.MORPH_OPEN, ell(1))
    hair[int(pad + 0.62 * base.shape[0]):] = 0
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    # włosy: nieregularne przesunięcie malunku
    w = cv2.GaussianBlur(cv2.dilate(hair, ell(5)).astype(np.float32), (0, 0), 5)
    dx = (fbm((H, W), rng, 11, 3) - 0.5) * 16 * w
    dy = (fbm((H, W), rng, 11, 3) - 0.5) * 16 * w
    pm = np.dstack([rgb * a[..., None], a])
    pm = np.clip(cv2.remap(pm, (X + dx).astype(np.float32), (Y + dy).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    a = pm[..., 3]
    rgb = fill_from_core(np.clip(pm[..., :3] / np.maximum(a[..., None], 1e-4), 0, 1), a > 0.9)
    # skóra: ogorzała, brudna; włosy zszarzałe od kurzu
    skinm = ((rgb.max(axis=2) >= 0.36) & (a > 0.3)).astype(np.float32)
    skinm = cv2.GaussianBlur(skinm, (0, 0), 1)[..., None]
    gray = luma(rgb)[..., None]
    sk = (gray + (rgb - gray) * 0.84) * np.array([0.89, 0.81, 0.72], np.float32)
    rgb = rgb * (1 - skinm) + sk * skinm
    hd = (1 - skinm) * fbm((H, W), rng, 14, 3)[..., None] * 0.14
    rgb = rgb * (1 - hd) + np.array([0.42, 0.36, 0.30], np.float32) * hd
    # zapadnięty policzek i brudne smugi
    px = lambda x, y: (x + pad, y + pad)
    cheek = np.zeros((H, W), np.float32)
    cv2.ellipse(cheek, px(84, 128), (20, 15), 20, 0, 360, 1, -1, cv2.LINE_AA)
    cheek = cv2.GaussianBlur(cheek, (0, 0), 8)[..., None]
    rgb = rgb * (1 - 0.26 * cheek * skinm)
    gg = (0.62 * smooth(0.66, 0.93, fbm((H, W), rng, 9, 3)))[..., None] * skinm
    rgb = rgb * (1 - gg) + DIRT * (0.6 + 0.6 * gray) * gg
    # zarost: cień i kreski na policzku, brodzie, nad wargą
    zone = poly_mask((H, W), [px(*p) for p in [(46, 92), (66, 102), (84, 116), (104, 112), (126, 114), (134, 124), (130, 140), (127, 160), (112, 176), (84, 180), (62, 170), (46, 138)]])
    lip = np.zeros((H, W), np.float32)
    cv2.ellipse(lip, px(115, 131), (18, 3), 3, 0, 360, 1, -1, cv2.LINE_AA)
    zone = cv2.GaussianBlur(zone, (0, 0), 4.0) * (1 - cv2.GaussianBlur(lip, (0, 0), 1.2))
    dark = np.array([0.075, 0.055, 0.045], np.float32)
    rgb = rgb * (1 - (0.30 * zone * (0.65 + 0.7 * fbm((H, W), rng, 5, 3)))[..., None]) + dark * (0.30 * zone * 0.8)[..., None]
    items = []
    ys, xs = np.where((zone > 0.3) & (a > 0.5))
    for i in rng.choice(ys.size, min(ys.size, 900), replace=False):
        x, y = float(xs[i]), float(ys[i])
        lean = (x - (pad + 100)) / 90.0
        L = rng.uniform(3.5, 8)
        d = (lean * 0.5 + rng.normal(0, 0.35), 1.0)
        items.append((bez((x, y), (x + d[0] * L * 0.6 + rng.normal(0, 1.2), y + L * 0.5), (x + d[0] * L, y + L)), float(rng.uniform(0.45, 1))))
    st = strokes((H, W), items) * (a > 0.3) * np.clip(zone * 1.6, 0, 1)
    rgb = rgb * (1 - 0.62 * st[..., None]) + dark * 0.62 * st[..., None]
    # niesforne kosmyki poza obrysem włosów (i przez czoło)
    edge = (cv2.dilate((a > 0.5).astype(np.uint8), ell(1)) - cv2.erode((a > 0.5).astype(np.uint8), ell(2))).astype(bool)
    hair2 = cv2.dilate(((rgb.max(axis=2) < 0.34) & (a > 0.5)).astype(np.uint8), ell(3)).astype(bool)
    ys, xs = np.where(edge & hair2)
    cx, cy = pad + 78.0, pad + 86.0
    hitems = []
    for i in rng.choice(ys.size, min(ys.size, 60), replace=False):
        x, y = float(xs[i]), float(ys[i])
        nx, ny = x - cx, y - cy
        n = math.hypot(nx, ny) + 1e-6
        nx, ny = nx / n, ny / n
        ang = rng.normal(0, 0.8)
        tx, ty = nx * math.cos(ang) - ny * math.sin(ang), nx * math.sin(ang) + ny * math.cos(ang)
        L = rng.uniform(7, 17)
        mid = (x + tx * L * 0.55 + rng.normal(0, 4), y + ty * L * 0.55 + rng.normal(0, 4))
        end = (x + tx * L + rng.normal(0, 3), y + ty * L + rng.normal(0, 3) + 2)
        hitems.append((bez((x - nx * 6, y - ny * 6), mid, end, 9), float(rng.uniform(0.55, 1))))
    ha = strokes((H, W), hitems)
    ha = cv2.GaussianBlur(ha, (0, 0), 0.5)
    hc = np.array([0.095, 0.07, 0.055], np.float32)
    rgb = rgb * (1 - ha[..., None]) + hc * ha[..., None]
    a2 = np.maximum(a, ha)
    return np.dstack([np.clip(rgb, 0, 1), a2]), pad


def do_limb(base, rng, kind):
    img = base.copy()
    img[..., :3] = fill_from_core(img[..., :3], img[..., 3] > 0.9)
    if kind == 'ua':
        return skin(thin(img, 0.80, 0.93), rng, 0.10, 0.3)
    if kind == 'fa':
        return skin(thin(img, 0.80, 0.92), rng, 0.30, 0.3)
    if kind == 'thigh':
        return skin(thin(img, 0.78, 0.90), rng, 0.36, 0.45)
    if kind == 'hand':
        return skin(thin(img, 0.92, 0.94), rng, 0.46, 0.2)
    raise ValueError(kind)


def far(img):
    o = img.copy()
    o[..., :3] *= FAR
    return o


def build():
    data = load_parts()
    base = data['sets']['base']
    OUT.mkdir(parents=True, exist_ok=True)
    made = {}
    # torso i spódnica muszą mieć wspólny sznur; kolejność: tułów, potem spódnica
    rng = np.random.default_rng(SEED)
    torso, (x_l, x_k, x_r, y_c) = do_torso(rgba(RIG / base['torso']['f']), rng)
    made['torso'] = torso
    skirt, T = do_skirt(rgba(RIG / base['skirt']['f']), rng)
    b = data['bones']
    # wiersz i kolumna pasa w układzie spódnicy: tułów stoi w r-hip w punkcie torsoAt
    dx = base['skirt']['ax'] + b['torsoAt'][0] * data['px'] - base['torso']['ax']
    dy = base['skirt']['ay'] + b['torsoAt'][1] * data['px'] - base['torso']['ay']
    clip = (skirt[..., 3] > 0.3).astype(np.float32)
    made['skirt'] = lay_rope(skirt, x_l + dx - 1, x_k + dx, x_r + dx + 1, y_c + dy, clip=clip)
    for k in ('ua', 'fa', 'thigh', 'hand'):
        made[k] = do_limb(rgba(RIG / base[k]['f']), np.random.default_rng(SEED + len(k) * 7 + ord(k[0])), k)
    made['shin'] = do_shin(rgba(RIG / base['shin']['f']), np.random.default_rng(SEED + 3))
    made['foot'] = do_foot(rgba(RIG / base['foot']['f']), np.random.default_rng(SEED + 4))
    head, pad = do_head(rgba(RIG / base['head']['f']), np.random.default_rng(SEED + 5))
    made['head'] = head
    for name, img in made.items():
        save_webp(img, OUT / f'{name}.webp', q=92)
        save_webp(far(img), OUT / f'{name}_far.webp', q=92)
    out = {}
    for key, e in base.items():
        stem = pathlib.Path(e['f']).stem
        n = dict(e)
        n['f'] = f'parts/poor/{stem}.webp'
        if key == 'head':
            n['w'], n['h'] = head.shape[1], head.shape[0]
            n['ax'] = e['ax'] + pad
            n['ay'] = e['ay'] + pad
        out[key] = n
    js = "'use strict';\n// Generuje tools/rig/costume_poor.py, nie edytuj ręcznie. Status poor: .ai/ateny/RIG.md.\nwindow.AT_RIG_PARTS.sets.poor = " + json.dumps(out, ensure_ascii=False) + ';\n'
    (RIG / 'sets/poor.js').write_text(js, encoding='utf-8')
    return data, out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    args = ap.parse_args()
    data, out = build()
    print('poor: gotowe,', len(out), 'kluczy')
