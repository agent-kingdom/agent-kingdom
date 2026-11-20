#!/usr/bin/env python3
# Cięcie malowanych sprite'ów Aten na części lalki. Specyfikacja: .ai/ateny/RIG.md.
# Uruchomienie: <venv>/bin/python tools/rig/cut.py   (zapisuje parts/ i parts-data.js)
import json
import os
import sys

import cv2
import numpy as np
from scipy import ndimage as ndi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutlib import (apply_pts, bone_matrix, box_matrix, circle_half, clean_edges, crop_alpha, darken, extrude_end,
                    feather_circle, fill_from_core, inpaint, load, poly_mask, save_webp, skin_weight, smooth, warp)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SPR = os.path.join(ROOT, 'public/themes/ateny/sprites')
RIG = os.path.join(ROOT, 'public/themes/ateny/rig')
OUT = os.path.join(RIG, 'parts')

PX = 29           # px/u części
GROUND_W = 936.0  # ziemia na sprite'ach walk_* (podeszwa stojącej stopy)
HEIGHT_W = 945.0  # wysokość postaci na walk_*
WALK = 38.0 * PX / HEIGHT_W  # skala walk_* do 29 px/u
KNEE_R = 32.0     # promień koła na końcu uda, px części


def src(name):
    for ext in ('.png', '.webp'):
        p = os.path.join(SPR, name + ext)
        if os.path.exists(p):
            return load(p)
    raise FileNotFoundError(name)


CACHE = {}


def clean_src(name, erode=2):
    """Źródło po usunięciu drobinek i jasnej otoczki wycinanki (raz na sprite)."""
    key = (name, erode)
    if key not in CACHE:
        CACHE[key] = clean_edges(src(name), erode=erode, sigma=0.7, min_area=1500, open_r=1, fill_holes=900)
    return CACHE[key]


def cut_mask(img, poly, skin=None, grow=0):
    """Wycięcie: wielokąt razy alfa; skin=True zostawia skórę, skin=False tkaninę."""
    m = poly_mask(img.shape, poly)
    out = img.copy()
    if skin is not None:
        w = skin_weight(img[..., :3])
        w = w if skin else 1 - w
        m = m * w
    out[..., 3] = out[..., 3] * m
    return out


def finish(img, erode=1, sigma=0.7):
    """Końcowe czyszczenie części w jej własnej przestrzeni: alfa w dół o 1 px, gładka krawędź, kolor bez rąbka."""
    a = img[..., 3]
    core = a > 0.92
    if core.any():
        rgb = fill_from_core(img[..., :3], core)
    else:
        rgb = img[..., :3]
    out = np.dstack([rgb, a])
    return clean_edges(out, erode=erode, sigma=sigma, min_area=60, open_r=0)


# ------------------------------------------------------------------------------------------------------- kości (walk px)
# Wszystkie punkty są mierzone na powiększeniach sprite'ów (patrz out/cut/z_*.png).
W0 = {
    'shoulder': (208, 216), 'elbow': (140, 352), 'wrist': (93, 478), 'knuckle': (80, 540),
    'hip': (253, 467), 'knee': (335, 665), 'waist': (253, 378), 'neck': (268, 150),
}
W3 = {'knee': (321, 652), 'ankle': (319, 880), 'toe': (438, 880)}

parts = {}   # nazwa -> (obraz, ax, ay, dye)


def add(name, img, ax, ay, dye=False, keep=None):
    k = [(ax, ay)] + (keep or [])
    im, (ox, oy) = crop_alpha(img, keep=k)
    parts[name] = dict(img=im, ax=float(ax - ox), ay=float(ay - oy), dye=dye)


def make_ua():
    s = clean_src('walk_0')
    poly = [(205, 174), (178, 184), (164, 205), (158, 232), (143, 277), (122, 323), (106, 352), (102, 378), (156, 392),
            (172, 352), (181, 340), (197, 321), (206, 294), (229, 261), (252, 236), (256, 212), (246, 188), (226, 176)]
    im = cut_mask(s, poly, skin=True)
    W, H, ax, ay = 200, 300, 100, 56
    M = bone_matrix(W0['shoulder'], W0['elbow'], (ax, ay), WALK)
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    # koniec przy łokciu: walec przechodzi w zaokrąglenie wokół stawu
    L = np.hypot(W0['elbow'][0] - W0['shoulder'][0], W0['elbow'][1] - W0['shoulder'][1]) * WALK
    ey = int(round(ay + L))
    y_cut = ey - 8
    a_row = np.where(r[y_cut, :, 3] > 0.5)[0]
    hw = (a_row[-1] - a_row[0]) / 2
    cx = (a_row[-1] + a_row[0]) / 2
    r2 = r.copy()
    r2[y_cut + 1:, :, 3] = 0
    r2 = extrude_end(r2, y_cut, ey + int(hw), circle_half(cx, ey - 4, hw + 1.5), direction=1, edge_dark=0.12)
    add('ua', r2, ax, ay)
    return L


def make_fa():
    s = clean_src('walk_0')
    poly = [(112, 330), (104, 352), (100, 392), (93, 432), (86, 470), (84, 492), (128, 492), (141, 432), (160, 392), (172, 352), (168, 332)]
    im = cut_mask(s, poly, skin=True)
    W, H, ax, ay = 170, 280, 85, 46
    M = bone_matrix(W0['elbow'], W0['wrist'], (ax, ay), WALK)
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    L = np.hypot(W0['wrist'][0] - W0['elbow'][0], W0['wrist'][1] - W0['elbow'][1]) * WALK
    # koniec przy łokciu: czapa w górę od wiersza zaufanego
    y_cut = ay + 2
    a_row = np.where(r[y_cut, :, 3] > 0.5)[0]
    hw = (a_row[-1] - a_row[0]) / 2
    cx = (a_row[-1] + a_row[0]) / 2
    r2 = r.copy()
    r2[:y_cut, :, 3] = 0
    r2 = extrude_end(r2, y_cut, ay - int(hw) - 6, circle_half(cx, ay, hw + 1.0), direction=-1, edge_dark=0.10)
    # miękkie wejście na ramię, żeby przy prostym łokciu nie było szwu
    r2 = feather_circle(r2, cx, ay - 2, hw * 0.62, hw + 2, only_above=ay + 1)
    add('fa', r2, ax, ay)
    return L


def make_hand():
    s = clean_src('walk_0')
    poly = [(86, 460), (62, 486), (52, 520), (70, 556), (94, 562), (124, 522), (132, 478), (128, 460)]
    im = cut_mask(s, poly)
    W, H, ax, ay = 170, 170, 90, 34
    M = bone_matrix(W0['wrist'], W0['knuckle'], (ax, ay), WALK)
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    add('hand', feather_circle(r, ax, ay - 12, 18, 30, only_above=ay - 2), ax, ay)


def make_torso():
    s0 = clean_src('walk_0')
    s3 = clean_src('walk_3')
    # Tułów składamy z dwóch malunków: przód z walk_0 (ramię bliższe odchodzi tam w tył), tył z walk_3 (ramię idzie w przód,
    # więc widać tylną połę i bok ciała). Malunek walk_3 stoi o DX3 px dalej w prawo.
    DX3 = -25
    arm0 = [(205, 172), (176, 182), (160, 205), (153, 232), (138, 277), (118, 323), (104, 352), (100, 378), (160, 396),
            (176, 356), (185, 344), (201, 325), (210, 298), (233, 265), (256, 240), (260, 212), (250, 186), (228, 172)]
    hole = poly_mask(s0.shape, arm0) > 0.2
    # tylna poła, bok ciała i bluza z walk_3 (bez ramienia), współrzędne walk_3
    back3 = [(236, 150), (204, 168), (172, 236), (165, 342), (176, 356), (190, 362), (246, 366), (244, 345), (241, 330), (229, 308), (222, 282),
             (218, 255), (203, 250), (199, 230), (201, 196), (212, 178), (232, 168), (262, 164)]
    M3 = np.array([[1, 0, DX3], [0, 1, 0]], float)
    s3w = warp(s3, M3, (s0.shape[1], s0.shape[0]), 1)
    usable = warp(np.dstack([np.zeros(s0.shape[:2] + (3,), np.float32), poly_mask(s0.shape, back3)]), M3, (s0.shape[1], s0.shape[0]), 1)[..., 3]
    usable = usable * s3w[..., 3]
    # lewa strona (poza ramieniem też) w całości z walk_3, żeby tylna krawędź była jedną linią
    left = poly_mask(s0.shape, [(120, 150), (196, 150), (186, 200), (176, 300), (150, 372), (120, 372)])
    take3 = np.maximum(left, (hole.astype(np.float32))) * smooth(0.2, 0.8, usable)
    out = s0.copy()
    out[..., 3] = out[..., 3] * (1 - np.maximum(hole.astype(np.float32), left))
    aa = out[..., 3:4]
    tk = take3[..., None]
    a_new = aa + tk * (1 - aa)
    rgb = (out[..., :3] * aa + s3w[..., :3] * tk * (1 - aa)) / np.maximum(a_new, 1e-4)
    out = np.dstack([rgb, a_new])
    body = [(238, 132), (283, 132), (292, 146), (300, 166), (322, 224), (329, 292), (332, 340), (331, 362), (317, 370), (317, 396),
            (188, 396), (188, 374), (150, 372), (136, 344), (142, 240), (150, 196), (176, 156), (200, 152), (232, 150)]
    pm = poly_mask(s0.shape, body)
    # to, czego nie ma w żadnym malunku (pod barkiem), maluje inpaint, ale tylko wewnątrz sylwetki
    gap = ndi.binary_fill_holes(out[..., 3] > 0.5) & (out[..., 3] < 0.9)
    filled = inpaint(out, gap, radius=7)
    filled[..., 3] = np.maximum(out[..., 3], gap.astype(np.float32)) * pm
    W, H, ax, ay = 300, 420, 150, 330
    M = box_matrix(W0['waist'], WALK, (ax, ay))
    r = warp(filled, M, (W, H))
    r = finish(r, erode=1)
    add('torso', r, ax, ay, dye=True)
    return {k: tuple(apply_pts(M, [W0[k]])[0]) for k in ('waist', 'neck', 'shoulder')}


def make_skirt():
    s = clean_src('walk_0')
    poly = [(192, 368), (316, 368), (318, 400), (322, 480), (337, 540), (352, 582), (336, 594), (310, 602), (240, 610),
            (175, 602), (130, 584), (138, 560), (170, 470), (188, 396)]
    im = cut_mask(s, poly)
    # pod rąbkiem malunek ma pasek ud: zostałby przyklejony do spódnicy, gdy nogi pójdą w inną stronę
    w = skin_weight(s[..., :3])
    low = smooth(586, 594, np.arange(s.shape[0], dtype=np.float32))[:, None]
    im[..., 3] *= 1 - smooth(0.25, 0.6, w) * low
    W, H, ax, ay = 300, 320, 150, 110
    M = box_matrix(W0['hip'], WALK, (ax, ay))
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    add('skirt', r, ax, ay, dye=True)


def make_thigh():
    s = clean_src('walk_0')
    poly = [(250, 609), (276, 637), (298, 666), (301, 684), (302, 716), (372, 716), (367, 680), (367, 651), (360, 637), (350, 599), (300, 596)]
    im = cut_mask(s, poly)
    W, H, ax, ay = 220, 340, 110, 70
    M = bone_matrix(W0['hip'], W0['knee'], (ax, ay), WALK)
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    L = np.hypot(W0['knee'][0] - W0['hip'][0], W0['knee'][1] - W0['hip'][1]) * WALK
    return r, L, ax, ay, W, H


def finish_thigh(r, L, ax, ay):
    # pierwszy wiersz bez podcięcia po skosie rąbka spódnicy: tu zaczyna się pełna szerokość
    rows = np.where((r[..., 3] > 0.5).sum(1) > 40)[0]
    # szukamy wiersza o największej szerokości w górnej połowie malunku
    widths = (r[..., 3] > 0.5).sum(1).astype(np.float32)
    y_full = rows[0] + int(np.argmax(widths[rows[0]:rows[0] + 60]))
    xs = np.where(r[y_full, :, 3] > 0.5)[0]
    l0, r0 = xs[0], xs[-1]
    cx = (l0 + r0) / 2
    hw0 = (r0 - l0) / 2
    hw_top = hw0 * 1.28

    def outline(y):
        t = np.clip((y_full - y) / max(y_full - (ay - 30), 1), 0, 1)
        hw = hw0 + (hw_top - hw0) * smooth(0, 1, t)
        # zamknięcie koła nad stawem biodra
        top = ay - hw_top * 0.8
        if y < top + hw_top:
            d = np.clip((top + hw_top - y) / hw_top, 0, 1)
            hw = hw * np.sqrt(max(1 - d * d, 0))
        if hw < 1:
            return None
        return cx - hw, cx + hw
    r2 = r.copy()
    r2[:y_full, :, 3] = 0
    r2 = extrude_end(r2, y_full, int(ay - hw_top * 0.8), outline, direction=-1, blur_x=2.5, edge_dark=0.05)
    r2 = muscle_detail(r2, y_full, int(ay - hw_top * 0.8), cx, hw_top)
    return joint_disc(r2, ax, ay + L)


def joint_disc(img, jx, jy):
    """Koniec kości za stawem: koło o środku w stawie. Przy dowolnym zgięciu obraca się w miejscu, więc nie robi ostrogi ani dziury."""
    h, w = img.shape[:2]
    R = KNEE_R  # mniejsze od czapy goleni, która przykrywa to koło: przy prostej nodze nic nie wystaje z obrysu
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot(xx - jx, yy - jy)
    below = smooth(jy - 3, jy + 3, yy)
    core = img[..., 3] > 0.9
    out = img.copy()
    out[..., :3] = fill_from_core(img[..., :3], core)
    disc = (1 - smooth(R - 1.5, R + 1.0, d))
    out[..., 3] = img[..., 3] * (1 - below) + disc * below
    return out


def muscle_detail(img, y_full, y_top, cx, hw):
    """Dorobiona góra uda jest gładka; rzeźbę (stosunek jasności do jej rozmycia) bierzemy z malowanego uda boksera."""
    s = src('role_boxer')
    x0, y0, x1, y1 = 216, 556, 344, 690
    patch = s[y0:y1, x0:x1, :3]
    lum = patch.mean(-1)
    # średnia skala: mięśnie tak, włosy i pory nie
    fine = cv2.GaussianBlur(lum, (0, 0), 4.5)
    base = cv2.GaussianBlur(lum, (0, 0), 26)
    det = np.clip(fine / np.maximum(base, 0.05), 0.8, 1.22)
    H = y_full - y_top + 30
    W = int(2.2 * hw)
    det = cv2.resize(det, (W, H), interpolation=cv2.INTER_CUBIC)
    out = img.copy()
    yy, xx = np.mgrid[y_top:y_top + H, int(cx - W / 2):int(cx - W / 2) + W]
    yy2 = np.clip(yy, 0, img.shape[0] - 1)
    xx2 = np.clip(xx, 0, img.shape[1] - 1)
    fade = 1 - smooth(y_full - 26, y_full + 6, yy.astype(np.float32))
    k = 1 + (det - 1) * 0.8 * fade
    out[yy2, xx2, :3] = np.clip(out[yy2, xx2, :3] * k[..., None], 0, 1)
    return out


def make_shin():
    s = clean_src('walk_3')
    poly = [(291, 600), (284, 625), (291, 656), (295, 679), (284, 715), (280, 752), (291, 797), (296, 830), (295, 880),
            (293, 900), (350, 900), (346, 860), (342, 818), (350, 761), (348, 725), (350, 684), (356, 647), (353, 620), (350, 600)]
    im = cut_mask(s, poly)
    W, H, ax, ay = 190, 340, 95, 44
    M = bone_matrix(W3['knee'], W3['ankle'], (ax, ay), WALK)
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    L = np.hypot(W3['ankle'][0] - W3['knee'][0], W3['ankle'][1] - W3['knee'][1]) * WALK
    # miękkie wejście na udo: kolano to zaokrąglone koło wokół stawu
    y_cut = ay - 2
    xs = np.where(r[y_cut, :, 3] > 0.5)[0]
    cx = (xs[0] + xs[-1]) / 2
    hw = (xs[-1] - xs[0]) / 2
    R = max(ax - xs[0], xs[-1] - ax) + 1.0
    add('shin', feather_circle(r, ax, ay, R * 0.74, R + 2, only_above=ay + 1), ax, ay)
    return L


def make_foot():
    s = clean_src('walk_3')
    poly = [(296, 846), (290, 880), (283, 912), (284, 932), (300, 942), (444, 942), (444, 912), (420, 900), (390, 884), (362, 870), (346, 850)]
    im = cut_mask(s, poly)
    W, H, ax, ay = 240, 170, 66, 56
    M = box_matrix(W3['ankle'], WALK, (ax, ay))
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    ankle_h = (GROUND_W - W3['ankle'][1]) * WALK
    add('foot', feather_circle(r, ax, ay - 2, 26, 36, only_above=ay - 2), ax, ay)
    return ankle_h


def make_head():
    s = clean_src('role_painter')
    poly = [(196, 80), (200, 40), (232, 8), (280, 2), (322, 12), (345, 50), (340, 90), (318, 130), (300, 144), (295, 156),
            (284, 170), (262, 178), (242, 172), (230, 158), (226, 146), (205, 130)]
    im = cut_mask(s, poly)
    scale = 1.10
    W, H, ax, ay = 240, 260, 110, 220
    pivot = (262, 160)
    M = box_matrix(pivot, scale, (ax, ay))
    r = warp(im, M, (W, H))
    r = finish(r, erode=1)
    add('head', r, ax, ay)


def write_data(bones):
    sets = {}
    base = {}
    for n, p in parts.items():
        f = f'parts/base/{n}.webp'
        fa = f'parts/base/{n}_far.webp'
        h, w = p['img'].shape[:2]
        entry = dict(f=f, w=int(w), h=int(h), ax=round(p['ax'], 1), ay=round(p['ay'], 1), dye=bool(p['dye']))
        base[n] = entry
        if n in ('ua', 'fa', 'hand', 'thigh', 'shin', 'foot'):
            base[n + 'N'] = entry
            base[n + 'F'] = dict(entry, f=fa)
    sets['base'] = base
    data = dict(px=PX, bones=bones, sets=sets, props=load_props())
    head = ('// Generuje tools/rig/cut.py, nie edytuj ręcznie. Specyfikacja: .ai/ateny/RIG.md.\n'
            '// bones: długości w u. neck, shoulderN, shoulderF: względem stawu pasa (r-torso). hipN, hipF: względem r-hip.\n'
            '// waist: staw pasa względem stóp w pozie stojącej, hipStand: r-hip względem stóp w tej samej pozie,\n'
            '// więc r-torso stoi w r-hip w punkcie torsoAt = waist - hipStand. ankle: wysokość stawu skokowego nad podeszwą\n'
            '// (cel IK stopy w kluczach klipu jest na ziemi, staw leży o ankle wyżej). hand: długość dłoni, grip: punkt chwytu\n'
            '// w kości dłoni. part.ax, part.ay: staw w pikselach obrazka; f względem public/themes/ateny/rig/.\n')
    body = 'window.AT_RIG_PARTS = ' + json.dumps(data, ensure_ascii=False, indent=2) + ';\n'
    with open(os.path.join(RIG, 'parts-data.js'), 'w', encoding='utf-8') as fh:
        fh.write(head + body)


def load_props():
    p = os.path.join(OUT, 'props', 'props.json')
    if os.path.exists(p):
        with open(p, encoding='utf-8') as fh:
            return json.load(fh)
    return {}


def main():
    Lua = make_ua()
    Lfa = make_fa()
    make_hand()
    t = make_torso()
    make_skirt()
    th, Lth, ax, ay, W, H = make_thigh()
    add('thigh', finish_thigh(th, Lth, ax, ay), ax, ay)
    Lsh = make_shin()
    ankle = make_foot()
    make_head()

    u = lambda v: round(float(v) / PX, 2)
    wu = lambda v: round(float(v) * WALK / PX, 2)
    waist = W0['waist']
    hip = W0['hip']
    hip_h = wu(GROUND_W - hip[1])
    leg = u(Lth) + u(Lsh) + u(ankle)
    bones = dict(
        ua=u(Lua), fa=u(Lfa), thigh=u(Lth), shin=u(Lsh), ankle=u(ankle), hand=wu(np.hypot(13, 62)),
        torso=wu(np.hypot(W0['neck'][0] - waist[0], W0['neck'][1] - waist[1])),
        neck=[wu(W0['neck'][0] - waist[0]), wu(W0['neck'][1] - waist[1])],
        shoulderN=[wu(W0['shoulder'][0] - waist[0]), wu(W0['shoulder'][1] - waist[1])],
        shoulderF=[wu(264 - waist[0]), wu(222 - waist[1])],
        hipN=[0.5, 0.0], hipF=[-0.5, 0.0],
        hipStand=[0.0, -round(leg, 2)],
        waist=[wu(waist[0] - hip[0]), -round(leg + wu(hip[1] - waist[1]), 2)],
        torsoAt=[wu(waist[0] - hip[0]), wu(waist[1] - hip[1])],
        grip=[0.0, 2.1],
        height=round(leg + wu(hip[1] - waist[1]) - wu(W0['neck'][1] - waist[1]) + (parts['head']['ay'] - 4) / PX, 2),  # noga prosta, do czubka włosów
    )
    os.makedirs(os.path.join(OUT, 'base'), exist_ok=True)
    for n, p in parts.items():
        save_webp(os.path.join(OUT, 'base', n + '.webp'), p['img'])
        save_webp(os.path.join(OUT, 'base', n + '_far.webp'), darken(p['img'], 0.78))
    write_data(bones)
    print(json.dumps(bones))
    for n, p in parts.items():
        print(n, p['img'].shape[1], p['img'].shape[0], p['ax'], p['ay'])


if __name__ == '__main__':
    main()
