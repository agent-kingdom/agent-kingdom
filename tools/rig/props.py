#!/usr/bin/env python3
# Rekwizyty lalki Aten, wycięte z malunków. Oś narzędzia biegnie w dół obrazka (robocza końcówka na +y), tak jak w klipach:
# klucz `src` w `props` klipu trafia w AT_RIG_PARTS.props, (ax, ay) to punkt chwytu albo punkt stania na ziemi.
# Uruchomienie osobno: <venv>/bin/python tools/rig/props.py ; cut.py dopisuje wynik do parts-data.js.
import json
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutlib import apply_pts, bone_matrix, box_matrix, clean_edges, crop_alpha, inpaint, load, poly_mask, save_webp, skin_weight, smooth, warp

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SPR = os.path.join(ROOT, 'public/themes/ateny/sprites')
OUT = os.path.join(ROOT, 'public/themes/ateny/rig/parts/props')
PX = 29


def src(name):
    for ext in ('.png', '.webp'):
        p = os.path.join(SPR, name + ext)
        if os.path.exists(p):
            return load(p)
    raise FileNotFoundError(name)


CACHE = {}


def clean(name):
    if name not in CACHE:
        CACHE[name] = clean_edges(src(name), erode=2, sigma=0.7, min_area=800, open_r=1, fill_holes=500)
    return CACHE[name]


def cut(img, poly):
    out = img.copy()
    out[..., 3] *= poly_mask(img.shape, poly)
    return out


def edge(img, erode=1):
    return clean_edges(img, erode=erode, sigma=0.7, min_area=60, open_r=0)


props = {}


def store(name, img, ax, ay, tip=None, keep=None, dye=False, quality=92):
    im, (ox, oy) = crop_alpha(img, margin=4, keep=[(ax, ay)] + (keep or []))
    h, w = im.shape[:2]
    save_webp(os.path.join(OUT, name + '.webp'), im, quality=quality)
    e = dict(f=f'parts/props/{name}.webp', w=int(w), h=int(h), ax=round(float(ax - ox), 1), ay=round(float(ay - oy), 1), dye=dye)
    if tip is not None:
        e['tip'] = [round(float(tip[0] - ax) / PX, 2), round(float(tip[1] - ay) / PX, 2)]
    props[name] = e


def strip_poly(center, half):
    c = np.array(center, float)
    h = np.array(half, float)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    n = np.stack([-t[:, 1], t[:, 0]], 1)
    return np.vstack([c + n * h[:, None], (c - n * h[:, None])[::-1]])


def tile_rows(img, y0, y1, src0, src1):
    """Wiersze y0..y1 wypełnia wierszami src0..src1 w odbiciu lustrzanym (słoje drewna bez szwu)."""
    n = src1 - src0
    out = img.copy()
    for i, y in enumerate(range(y0, y1)):
        k = i % (2 * n)
        k = k if k < n else 2 * n - 1 - k
        out[y] = img[src0 + k]
    return out


def hammer():
    s = clean('role_forge_strike')
    # oś stylisko: od końca przy nadgarstku ku obuchowi
    end = np.array([193.0, 172.0])
    neck = np.array([307.0, 60.0])
    poly = [(281, 24), (300, 5), (328, 5), (352, 35), (366, 78), (346, 99), (318, 99), (306, 76), (268, 113), (254, 99), (294, 56)]
    im = cut(s, poly)
    W, H = 300, 330
    ax, ay = 150, 40
    M = bone_matrix(end, neck, (ax, ay), 1.0)
    r = warp(im, M, (W, H))
    r = edge(r)
    # widoczne stylisko leży tuż pod obuchem; niżej (pod malowaną dłonią) powtarzamy je, koniec zaokrąglony
    ys = np.where((r[..., 3] > 0.5).any(1))[0]
    widths = (r[..., 3] > 0.5).sum(1)
    # pierwszy wiersz, gdzie stylisko ma pełną szerokość, licząc od góry obrazka (strona chwytu)
    rows = [y for y in range(ys[0], H) if 14 <= widths[y] <= 34]
    y_a = rows[6]
    y_b = min(y_a + 40, rows[-1])
    xs = np.where(r[y_b, :, 3] > 0.5)[0]
    cx0 = (xs[0] + xs[-1]) / 2
    hw0 = (xs[-1] - xs[0]) / 2 - 1
    band = np.zeros((H, W), np.float32)
    band[:, int(cx0 - hw0):int(cx0 + hw0) + 1] = 1
    r[:y_b, :, 3] *= band[:y_b]
    r = tile_rows(r, ay - 28, y_a, y_a, y_b)
    # koniec stylisko: zaokrąglenie
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xs = np.where(r[ay + 20, :, 3] > 0.5)[0]
    cx = (xs[0] + xs[-1]) / 2
    hw = (xs[-1] - xs[0]) / 2
    cap = np.hypot(xx - cx, (yy - (ay - 28 + hw)) * 1.0)
    r[..., 3] = np.where(yy < ay - 28 + hw, r[..., 3] * (1 - smooth(hw - 1, hw + 1, cap)), r[..., 3])
    # grip: środek pięści nad końcem stylisko
    tip = apply_pts(M, [(344, 62)])[0]
    store('hammer', r, cx, ay + 6, tip=tip)


def anvil():
    s = clean('role_forge_strike')
    poly = [(226, 686), (300, 690), (359, 687), (432, 690), (492, 694), (570, 705), (526, 738), (495, 760), (472, 775), (485, 810), (497, 832),
            (510, 839), (510, 852), (521, 855), (526, 920), (535, 1065), (510, 1085), (360, 1093), (275, 1081), (239, 1065), (244, 930),
            (252, 852), (281, 850), (281, 837), (305, 824), (322, 800), (320, 775), (302, 752), (270, 715)]
    im = cut(s, poly)
    r = edge(im)
    ax, ay = 385.0, 1090.0
    store('anvil', r, ax, ay, tip=(405, 690))


def brush():
    s = clean('role_painter')
    c = [(8, 256), (55, 304), (98, 349), (142, 396), (162, 419), (183, 446), (200, 466), (216, 486)]
    h = [1.8, 3.0, 4.2, 5.0, 5.2, 9.0, 8.0, 0.6]
    # gęste próbkowanie, żeby krawędzie były gładkie
    t = np.linspace(0, 1, 60)
    k = np.linspace(0, 1, len(c))
    cc = np.stack([np.interp(t, k, np.array(c)[:, i]) for i in (0, 1)], 1)
    hh = np.interp(t, k, h)
    im = cut(s, strip_poly(cc, hh))
    W, H = 110, 340
    ax, ay = 55, 8
    M = bone_matrix(c[0], c[-1], (ax, ay), 1.0)
    r = warp(im, M, (W, H))
    r = clean_edges(r, erode=0, sigma=0.7, min_area=30, open_r=0)
    grip = apply_pts(M, [(98, 349)])[0]
    tip = apply_pts(M, [c[-1]])[0]
    store('brush', r, grip[0], grip[1], tip=tip)


def palette():
    s = clean('role_painter')
    h, w = s.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy, a, b, ang = 387.0, 438.5, 105.0, 60.0, np.radians(-21.0)
    u = (xx - cx) * np.cos(ang) + (yy - cy) * np.sin(ang)
    v = -(xx - cx) * np.sin(ang) + (yy - cy) * np.cos(ang)
    e = np.sqrt((u / a) ** 2 + (v / b) ** 2)
    m = 1 - smooth(0.985, 1.005, e)
    im = s.copy()
    im[..., 3] = im[..., 3] * m
    r = edge(im)
    store('palette', r, 322.0, 462.0, tip=(392, 430))


def scroll():
    s = clean('role_archive').copy()
    sheet = [(2, 272), (14, 258), (34, 258), (45, 267), (100, 272), (150, 270), (162, 278), (167, 292), (155, 302), (172, 335), (190, 365),
             (206, 400), (216, 420), (230, 419), (235, 430), (232, 443), (218, 442), (167, 439), (96, 437), (84, 419), (68, 361), (46, 300),
             (20, 297), (5, 290)]
    pm = poly_mask(s.shape, sheet)
    hand = poly_mask(s.shape, [(34, 296), (90, 308), (92, 348), (74, 380), (50, 366)]) + poly_mask(s.shape, [(152, 334), (222, 328), (224, 404), (162, 380)])
    hole = (hand > 0.3) & (pm > 0.3)
    f = inpaint(s, hole, radius=9)
    f[..., 3] = np.maximum(f[..., 3], hole.astype(np.float32)) * pm
    r = edge(f)
    store('scroll', r, 62.0, 342.0, tip=(150, 350))


def oar():
    s = clean('role_sail')
    top = np.array([446.0, 8.0])
    bottom = np.array([350.0, 1044.0])
    M = bone_matrix(top, bottom, (120, 14), 1.0)
    W, H = 240, 1070
    r = warp(s, M, (W, H))
    # pas wiosła w układzie po obrocie: pióro dolne szerokie, wąskie drzewce
    cx = 120
    m = np.zeros((H, W), np.float32)
    ramp = [(0, 46), (290, 46), (320, 16), (720, 13), (790, 50), (1030, 50), (1048, 40), (1056, 0)]
    hw = np.interp(np.arange(H), [p[0] for p in ramp], [p[1] for p in ramp])
    for y in range(H):
        l, rr = int(cx - hw[y]), int(cx + hw[y])
        m[y, max(0, l):min(W, rr)] = 1
    r2 = r.copy()
    r2[..., 3] *= m
    # zostawiamy jedno pióro: drzewce kończy się ponad malowaną dłonią, gałka zaokrąglona
    y_hand1 = 425
    src0, src1 = 440, 520
    r3 = tile_rows(r2, 250, y_hand1, src0, src1)
    r3[:250, :, 3] = 0
    xs = np.where(r3[300, :, 3] > 0.5)[0]
    cxs = (xs[0] + xs[-1]) / 2
    hws = (xs[-1] - xs[0]) / 2
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot(xx - cxs, yy - (250 + hws))
    r3[..., 3] = np.where(yy < 250 + hws, r3[..., 3] * (1 - smooth(hws - 1, hws + 1, d)), r3[..., 3])
    n, lab = cv2.connectedComponents((r3[..., 3] > 0.5).astype(np.uint8))
    biggest = 1 + int(np.argmax(np.bincount(lab[lab > 0].ravel())[1:]))
    r3[..., 3] *= (lab == biggest).astype(np.float32)
    r3 = edge(r3)
    store('oar', r3, cxs, 300.0, tip=(cxs, 1000))


def bag():
    s = clean('role_sail')
    poly = [(272, 442), (290, 420), (305, 418), (330, 450), (362, 510), (368, 545), (350, 582), (315, 592), (285, 570), (272, 520)]
    im = cut(s, poly)
    mx = im[..., :3].max(-1)
    mn = im[..., :3].min(-1)
    cloth = smooth(0.62, 0.72, mn) * (1 - smooth(0.12, 0.2, (mx - mn)))
    im[..., 3] *= (1 - cloth)
    r = clean_edges(im, erode=1, sigma=0.7, min_area=300, open_r=1)
    store('bag', r, 300.0, 428.0)


def branch():
    s = clean('role_kneel')
    poly = [(0, 60), (14, 40), (60, 0), (118, 8), (132, 40), (122, 110), (96, 150), (84, 186), (72, 216), (78, 300), (70, 345), (66, 400), (54, 428),
            (42, 424), (36, 370), (28, 310), (28, 216), (22, 192), (0, 120)]
    im = cut(s, poly)
    r = im.copy()
    # pod dłonią jest trzonek owinięty wełną: powtarzamy jego widoczny odcinek
    r = tile_rows(r, 214, 306, 196, 214)
    # liście u góry, chwyt w połowie: obracamy o 180 stopni, żeby robocza końcówka była na +y
    r = r[::-1, ::-1]
    h, w = r.shape[:2]
    r = clean_edges(r, erode=1, sigma=0.7, min_area=200, open_r=0)
    store('branch', r, w - 1 - 50.0, h - 1 - 258.0, tip=(w - 1 - 62.0, h - 1 - 10.0))


def gloves():
    s = clean('role_boxer')
    poly = [(2, 180), (30, 152), (70, 140), (106, 145), (118, 170), (112, 200), (96, 226), (60, 240), (20, 236), (2, 208)]
    im = cut(s, poly)
    M = bone_matrix((112, 176), (18, 192), (75, 30), 1.0)
    r = warp(im, M, (150, 170))
    r = edge(r)
    store('glove', r, 75.0, 74.0)


def main():
    os.makedirs(OUT, exist_ok=True)
    hammer()
    anvil()
    brush()
    palette()
    scroll()
    oar()
    bag()
    branch()
    gloves()
    with open(os.path.join(OUT, 'props.json'), 'w', encoding='utf-8') as fh:
        json.dump(props, fh, ensure_ascii=False, indent=1)
    for k, v in props.items():
        print(k, v)


if __name__ == '__main__':
    main()
