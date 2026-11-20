#!/usr/bin/env python3
# Zestaw rich (opus, drogie modele): dłuższy chiton, ciężki himation ze złotym meandrem, złota zapinka, pas z meandra,
# opaska na ramieniu, wieniec laurowy. Tkanina himationu pochodzi z malunku role_archive.png, głowa z walk_0.png.
# Wszystkie tkaniny mają dye: 'blue': farbowanie w przeglądarce zmienia tylko niebieskie piksele, więc chiton zostaje
# kremowy, a złoto złote. Skrypt jest powtarzalny: czyta parts-data.js i parts/base/, pisze parts/rich/ i sets/rich.js.
# Uruchomienie: <venv>/bin/python tools/rig/costume_rich.py [katalog_na_podgląd]
import json
import pathlib
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RIG = ROOT / 'public/themes/ateny/rig'
SPRITES = ROOT / 'public/themes/ateny/sprites'
OUT = RIG / 'parts/rich'
TEAMS = ['#2563eb', '#f9bb10', '#1f2230', '#f4f1ea', '#86db06']


def load_parts():
    js = RIG / 'parts-data.js'
    out = subprocess.check_output(['node', '-e', f"global.window={{}};require({json.dumps(str(js))});console.log(JSON.stringify(window.AT_RIG_PARTS))"])
    return json.loads(out)


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255


def save(arr, path, q=93):
    a = (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(path, 'WEBP', quality=q, alpha_quality=95, method=6, exact=True)


def over(top, bot):
    """Składanie „źródło na tło” z nieprzemnożoną alfą."""
    at, ab = top[..., 3:4], bot[..., 3:4]
    a = at + ab * (1 - at)
    rgb = (top[..., :3] * at + bot[..., :3] * ab * (1 - at)) / np.maximum(a, 1e-4)
    return np.dstack([rgb, a])


def quad(src, q, w, h, interp=cv2.INTER_CUBIC):
    """Prostuje czworokąt q (LG, PG, PD, LD) ze źródła na obraz w × h, na alfie przemnożonej, żeby brzeg nie dostał otoczki."""
    pm = src.copy()
    pm[..., :3] *= pm[..., 3:4]
    M = cv2.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    out = cv2.warpPerspective(pm, M, (int(w), int(h)), flags=interp, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return unpm(out)


def unpm(pm):
    pm = np.clip(pm, 0, 1)
    rgb = pm[..., :3] / np.maximum(pm[..., 3:4], 1e-4)
    return np.dstack([np.clip(rgb, 0, 1), pm[..., 3]])


def clean_alpha(img, grow=-2, soft=1.1):
    """Brud po wycinaniu (jasne plamki przy brzegu): zostaje największa bryła, alfa miękka 1 do 2 px, kolor z wnętrza."""
    solid = (img[..., 3] > 0.85).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    if n > 1:
        solid = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    d = cv2.distanceTransform(solid, cv2.DIST_L2, 5)
    inner = (d >= 3).astype(np.uint8)
    _, labels = cv2.distanceTransformWithLabels(1 - inner, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(inner)
    table = np.zeros((labels.max() + 1, 3), np.float32)
    table[labels[ys, xs]] = img[ys, xs, :3]
    rgb = np.where((d < 3)[..., None], table[labels], img[..., :3])
    a = np.clip((d + grow) / 2.0, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), soft)
    return np.dstack([rgb, a])


def hsv(rgb):
    mx, mn = rgb.max(2), rgb.min(2)
    return mx, mx - mn, (mx - mn) / np.maximum(mx, 1e-4)


def strip_from(src, p0, p1, thick, w, h):
    """Prosty pas meandra z ukośnej bordiury malunku: oś p0 → p1, grubość thick px, wynik w × h."""
    p0, p1 = np.float32(p0), np.float32(p1)
    t = (p1 - p0) / np.linalg.norm(p1 - p0)
    n = np.float32([-t[1], t[0]]) * thick / 2
    return quad(src, [p0 - n, p1 - n, p1 + n, p0 + n], w, h)


def repeat_strip(st, w):
    """Pas dowolnej długości z odbić, żeby meander się nie urywał."""
    out = st
    while out.shape[1] < w:
        out = np.concatenate([out, st[:, ::-1]], 1)
    return out[:, :w].copy()


def shade_cyl(img, power=0.55, floor=0.62):
    """Cylindryczne cieniowanie w poprzek (x): pas leży na zaokrąglonym ciele, a nie płasko jak wektor."""
    w = img.shape[1]
    x = np.linspace(-1, 1, w)
    s = floor + (1 - floor) * (1 - np.abs(x) ** 2.2) ** power
    out = img.copy()
    out[..., :3] *= s[None, :, None]
    return out


def bend(img, sag):
    """Wygina pas w dół na środku (obwód ciała widziany z lekka z góry)."""
    h, w = img.shape[:2]
    xx, yy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h + int(abs(sag)) + 2, dtype=np.float32))
    u = xx / max(1, w - 1) * 2 - 1
    my = yy - sag * (1 - u * u)
    pm = img.copy()
    pm[..., :3] *= pm[..., 3:4]
    out = cv2.remap(np.pad(pm, ((0, int(abs(sag)) + 2), (0, 0), (0, 0))), xx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return unpm(out)


def paste(dst, top, x, y):
    """Nakłada top na dst w (x, y) z przycięciem do kadru."""
    H, W = dst.shape[:2]
    h, w = top.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return dst
    dst[y0:y1, x0:x1] = over(top[y0 - y:y1 - y, x0 - x:x1 - x], dst[y0:y1, x0:x1])
    return dst


def feather(mask, r):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), r)


def poly(shape, pts):
    m = np.zeros(np.shape(shape)[:2], np.uint8)
    cv2.fillPoly(m, [np.int32(pts)], 1)
    return m


def cloth_field(src, w, h):
    """Płat samej tkaniny bez bordiury (spod zwoju), odbity: fałdy biegną od zapinki w dół ku przodowi."""
    return quad(src, [[282, 276], [105, 276], [105, 640], [282, 640]], w, h)


def tone_cloth(src):
    """Czysty, głęboki himation: bez przetarć i plam z malunku, złoto nasycone, a fałdy mocniejsze, bo farbowanie
    dodaje różnicę jasności do barwy drużyny, więc kontrast musi być już w źródle."""
    rgb = src[..., :3].copy()
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, d, sat = hsv(rgb)
    blue = (b > r * 1.18) & (b > g * 1.05) & (src[..., 3] > 0.5)
    gold = (r > b * 1.22) & (g > b * 1.08) & (sat > 0.30) & (src[..., 3] > 0.5)
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    zone = cv2.morphologyEx(blue.astype(np.uint8), cv2.MORPH_CLOSE, k(21)) > 0
    band = cv2.morphologyEx(gold.astype(np.uint8), cv2.MORPH_CLOSE, k(9))
    n, lab, st, _ = cv2.connectedComponentsWithStats(band, connectivity=8)
    big = np.zeros(band.shape, np.uint8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 900:
            big[lab == i] = 1
    protect = cv2.dilate(big, k(5)) > 0
    scuff = zone & ~blue & ~protect
    m = cv2.dilate(scuff.astype(np.uint8), k(5))
    bgr8 = (np.clip(rgb[..., ::-1], 0, 1) * 255).astype(np.uint8)
    fixed = cv2.inpaint(bgr8, m, 4, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32) / 255
    rgb = rgb + (fixed - rgb) * feather(m, 1.0)[..., None]
    # plamiste przebarwienia: filtr dwustronny wygładza plamy, krawędzie fałd zostają
    sm = cv2.bilateralFilter(rgb, 9, 0.07, 5)
    blue2 = (rgb[..., 2] > rgb[..., 0] * 1.18) & (rgb[..., 2] > rgb[..., 1] * 1.05) & (src[..., 3] > 0.5)
    w = feather(blue2 & ~protect, 1.0)[..., None]
    rgb = rgb + (sm - rgb) * w * 0.8
    mxc, mnc = rgb.max(2), rgb.min(2)
    l = (mxc + mnc) / 2
    l2 = np.clip(0.27 + (l - 0.30) * 1.3, 0.155, 0.60)
    dc = np.maximum(mxc - mnc, 1e-3)
    d2 = np.maximum(dc * l2 / np.maximum(l, 1e-3), 0.17)
    toned = l2[..., None] + (rgb - l[..., None]) * (d2 / dc)[..., None]
    rgb = rgb + (np.clip(toned, 0, 1) - rgb) * feather(blue2, 1.0)[..., None]
    # złoto: mocniejsza barwa i odrobina światła
    gw = feather(big.astype(bool) & gold, 0.8)[..., None]
    gray = rgb.mean(2, keepdims=True)
    rich = np.clip((gray + (rgb - gray) * 1.55) * 1.14, 0, 1)
    rgb = rgb + (rich - rgb) * gw
    out = src.copy()
    out[..., :3] = rgb
    return out


def chiton_layer(W, H, walk):
    """Dłuższy kremowy chiton z drobnymi plisami: faktura i światło z tkaniny walk_0, plisy wzdłuż rąbka, łuk rąbka czysty."""
    tex = quad(walk, [[168, 395], [322, 395], [340, 530], [150, 530]], W, H)
    lum = cv2.GaussianBlur(tex[..., :3].mean(2), (0, 0), 7)
    lum = lum / max(1e-3, float(np.percentile(lum, 80)))
    rng = np.random.default_rng(7)
    n = rng.normal(0, 1, W + 200)
    pl = sum(cv2.GaussianBlur(n.reshape(1, -1), (0, 0), sg)[0] * amp for sg, amp in [(2.2, 1.7), (5.0, 2.5), (13.0, 3.0)])
    pl = pl / pl.std()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # plisy rozchodzą się lekko ku dołowi
    u = (xx - W / 2) * (1 - 0.22 * yy / H) + W / 2 + 100
    pleat = np.interp(u.ravel(), np.arange(W + 200), pl).reshape(H, W)
    shade = np.clip(0.93 + 0.085 * pleat, 0.62, 1.07) * np.clip(lum, 0.75, 1.08)
    edge = 1 - np.abs(np.linspace(-1, 1, W))[None, :] ** 3 * 0.25
    rgb = np.float32([0.955, 0.925, 0.86])[None, None, :] * (shade * edge)[..., None]
    hem = H - 24 + 5 * np.sin(xx / W * np.pi) + 2.0 * np.interp(xx.ravel() + 100, np.arange(W + 200), cv2.GaussianBlur(pl.reshape(1, -1), (0, 0), 9.0)[0]).reshape(H, W)
    a = np.clip((hem - yy) / 1.6, 0, 1)
    # rąbek zawinięty: ciemniejsza linia i jaśniejszy wałek
    fold = np.clip(1 - np.abs(hem - yy - 9) / 3.0, 0, 1)
    rgb = rgb * (1 - 0.16 * fold[..., None])
    return np.dstack([np.clip(rgb, 0, 1), a])


def split_himation(out):
    """Maska samego himationu (niebieski i złoto) w spódnicy; kremowa, poplamiona reszta malunku odpada."""
    rgb = out[..., :3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, d, sat = hsv(rgb)
    blue = (b > r * 1.05) & (out[..., 3] > 0.3)
    gold = (r > b * 1.28) & (g > b * 1.12) & (sat > 0.28) & (out[..., 3] > 0.3)
    m = cv2.morphologyEx((blue | gold).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n > 1:
        m = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    # dziury w środku bryły (przetarcia) zamknięte
    fl = m.copy()
    mask = np.zeros((m.shape[0] + 2, m.shape[1] + 2), np.uint8)
    cv2.floodFill(fl, mask, (0, m.shape[0] - 1), 2)
    m = (fl != 2).astype(np.uint8)
    return m


def build_skirt(src, base, walk):
    # Kość skirt stoi w początku r-hip, a obrazek zaczyna się przy pasie: ay = crop + 104 px (3,58 u, pas nad biodrem).
    # Chiton kończy się tuż pod kolanem (około -9,5 u), himation wyżej.
    W, H, ax, crop = 300, 470, 150, 30
    # Trapez: u góry płat węższy (pas), na dole szeroki; prawa strona malunku to opadający koniec himationu.
    top_l, top_r = 62, 238
    M = cv2.getPerspectiveTransform(np.float32([[84, 449], [402, 449], [402, 968], [84, 968]]),
                                    np.float32([[top_l, 0], [top_r, 0], [W + 2, H], [-2, H]]))
    pm = src.copy()
    pm[..., :3] *= pm[..., 3:4]
    out = unpm(cv2.warpPerspective(pm, M, (W, H), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0)))
    # Górny brzeg: pas i tułów go przykrywają, więc nie może mieć wcięć po zwoju.
    out = clean_alpha(out, grow=-1)
    him = split_himation(out)
    sil = feather(cv2.morphologyEx((out[..., 3] > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)), 1.0)
    out[..., 3] = np.minimum(out[..., 3], feather(him, 1.0))
    # Cień himationu na chitonie, a na spodzie nowy chiton.
    ch = chiton_layer(W, H, walk)
    ch[..., 3] *= sil  # chiton tylko w obrysie malunku, inaczej wystaje płytą spod himationu
    shadow = np.clip(cv2.GaussianBlur(np.roll(him, 7, axis=0).astype(np.float32), (0, 0), 5.0), 0, 1)
    ch[..., :3] *= (1 - 0.5 * shadow)[..., None]
    out = over(out, ch)
    ys = np.arange(H)[:, None]
    fill = (ys < 44) * (np.abs(np.arange(W)[None, :] - (top_l + top_r) / 2) < (top_r - top_l) / 2 + 2)
    out[..., 3] = np.maximum(out[..., 3], feather(fill, 1.2))
    out = out[crop:]
    # Górny brzeg zaokrąglony: przy pochyleniu tułowia żaden róg nie wystaje zza pleców.
    h, w = out.shape[:2]
    xn = (np.arange(w, dtype=np.float32) - w / 2) / ((top_r - top_l) / 2 + 6)
    top = np.clip(16 * np.abs(xn) ** 3, 0, 40)
    out[..., 3] *= np.clip((np.arange(h, dtype=np.float32)[:, None] - top[None, :]) / 2, 0, 1)
    return out, ax, crop + 104


def build_torso(src, base, base_img, strip):
    b = base['torso']
    W, H, ax, ay = b['w'], b['h'], b['ax'], b['ay']
    # Malunek odbity: zapinka na bliższym barku, bordiura biegnie w dół ku przodowi, kremowy chiton zostaje przy szyi.
    sm = src[:, ::-1].copy()
    sw = src.shape[1]
    pin_src = np.float32([sw - 283, 192])
    pin_dst = np.float32([118, 46])
    s = 1.0
    T = np.float32([[s, 0, pin_dst[0] - pin_src[0] * s], [0, s, pin_dst[1] - pin_src[1] * s]])
    pm = sm.copy()
    pm[..., :3] *= pm[..., 3:4]
    up = unpm(cv2.warpAffine(pm, T, (W, H), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0)))
    # Co na odbitym malunku jest tkaniną nad dłonią: maska geometryczna (dłoń, zwój) i kolorystyczna (bez kremowego chitonu).
    mx, d, sat = hsv(up[..., :3])
    cream = ((sat < 0.30) & (mx > 0.40)) | ((up[..., 0] > up[..., 2] * 1.25) & (up[..., 2] > 0.30) & (mx > 0.62) & (sat < 0.5))
    cream = cv2.morphologyEx(cream.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    hand = lambda x, y: (sw - x + pin_dst[0] - pin_src[0], y + pin_dst[1] - pin_src[1])
    hole = poly(up, [hand(130, 262), hand(240, 300), hand(300, 322), hand(312, 345), hand(312, 460), hand(100, 460), hand(100, 262)])
    neck = poly(up, [(100, 0), (112, 22), (122, 34), (157, 44), (182, 90), (W, 90), (W, 0)])  # szyja i włosy malunku zostają poza himationem
    keep = (1 - cream) * (1 - hole) * (1 - neck) * (up[..., 3] > 0.8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(keep.astype(np.uint8), connectivity=8)
    if n > 1:
        keep = lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    upper = up.copy()
    upper[..., 3] = feather(keep, 1.1)
    # Pod dłonią: płat tkaniny z dolnej fałdy, ciągnący ukośne fałdy ku pasowi.
    fieldp = cloth_field(src, W, H)
    fieldp[..., 3] = 1
    sil = cv2.dilate((base_img[..., 3] > 0.5).astype(np.uint8), np.ones((3, 3), np.uint8))
    below_band = poly(up, [(0, 40), (118, 46), (W, 46 + (W - 118) * 0.586), (W, H), (0, H)])
    fill_mask = feather(below_band, 6) * feather(sil, 1.0)
    cloth = over(upper, np.dstack([fieldp[..., :3], fill_mask]))
    cloth[..., 3] *= feather(sil, 1.0)
    # Chiton i szyja z części base, na to himation, na dole pas z meandra (kryje szew z kością skirt).
    out = over(cloth, base_img)
    bh = 31
    belt_y = ay - 18
    belt = repeat_strip(strip, W)
    belt = cv2.resize(belt, (W, bh), interpolation=cv2.INTER_AREA)
    belt[:2, :, 3] *= 0.6
    xs = np.where(sil[belt_y + 6] > 0)[0]
    x0, x1 = xs.min() - 1, xs.max() + 2
    belt = shade_cyl(belt[:, :x1 - x0], 0.6, 0.55)
    belt = bend(belt, 5)
    # Miękki cień pod pasem i nad nim, żeby pas leżał w tkaninie.
    sh = np.zeros((H, W, 4), np.float32)
    sh[belt_y - 4:belt_y + bh + 8, :, 3] = 0.42
    sh[..., 3] = cv2.GaussianBlur(sh[..., 3], (0, 0), 3.5) * (out[..., 3] > 0.3)
    out = over(sh, out)
    # Pod pasem część jest pusta: spódnica leży pod tułowiem i tam widać jej górę.
    cut = feather(np.arange(H)[:, None] < belt_y + bh - 2 + 5 * (1 - (np.linspace(-1, 1, W)[None, :]) ** 2), 1.0)
    out[..., 3] *= cut
    out = paste(out, belt, x0, belt_y)
    return out, W, H, ax, ay


def build_ua(src, base, base_img, strip):
    b = base['ua']
    W, H = b['w'], b['h']
    pad = 8
    W2 = W + pad * 2
    im = np.zeros((H, W2, 4), np.float32)
    im[:, pad:pad + W] = base_img
    arm = im[..., 3] > 0.5
    # Ciężki płat himationu na barku: zakrywa staw, więc przy uniesionej ręce nie ma szwu na tułowiu.
    fld = quad(src, [[318, 215], [398, 225], [398, 330], [318, 318]], W2, 170)
    fld[..., 3] = 1
    edge = 122 + 11 * np.sin(np.linspace(0, np.pi, W2))
    yy = np.arange(H)[:, None]
    capm = (yy < edge[None, :]) & cv2.dilate(arm.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
    cap = np.zeros((H, W2, 4), np.float32)
    cap[:170] = fld
    cap[..., 3] = feather(capm, 1.0)
    # Walcowe światło na płacie: ramię jest okrągłe.
    cap = shade_cyl(cap, 0.6, 0.6)
    out = over(cap, im)
    # Bordiura na brzegu płata.
    bw = 27
    st = cv2.resize(repeat_strip(strip, W2 * 2), (W2, bw), interpolation=cv2.INTER_AREA)
    st = shade_cyl(st, 0.6, 0.6)
    st = bend(st, 11)
    st[..., 3] *= (cv2.dilate(arm.astype(np.uint8), np.ones((9, 9), np.uint8))[100:100 + st.shape[0]] > 0)
    st[..., 3] = cv2.GaussianBlur(st[..., 3], (0, 0), 0.8)
    out = paste(out, st, 0, 100)
    # Opaska: węższy, złoty pas na nagim ramieniu z cieniem pod spodem.
    y = 168
    ah = 14
    aw = 75
    ar = cv2.resize(repeat_strip(strip, 240), (W2, ah), interpolation=cv2.INTER_AREA)
    gold = ar.copy()
    lum = gold[..., :3].mean(2, keepdims=True)
    gold[..., :3] = np.clip(np.float32([0.93, 0.74, 0.32])[None, None, :] * (0.55 + 0.75 * lum), 0, 1)
    gold = shade_cyl(gold, 0.6, 0.5)
    gold = bend(gold, 4)
    mask = (out[y:y + gold.shape[0], :, 3] > 0.5).astype(np.float32)
    gold[..., 3] = cv2.GaussianBlur(mask, (0, 0), 0.7) * gold[..., 3]
    shd = np.zeros_like(out)
    shd[y + ah - 1:y + ah + 7, :, 3] = 0.42
    shd[..., 3] = cv2.GaussianBlur(shd[..., 3], (0, 0), 2.2) * (out[..., 3] > 0.5)
    out = over(shd, out)
    out = paste(out, gold, 0, y)
    return out, W2, H, b['ax'] + pad, b['ay']


def build_thigh(src, base, base_img, strip):
    b = base['thigh']
    W, H = b['w'], b['h']
    pad = 10
    W2 = W + pad * 2
    # Tkanina okrywa udo: w przysiadzie udo wychodzi spod spódnicy jako naciągnięty himation, a nie goła noga.
    im = np.zeros((H, W2, 4), np.float32)
    im[:, pad:pad + W] = base_img
    sil = cv2.dilate((im[..., 3] > 0.5).astype(np.uint8), np.ones((11, 11), np.uint8))
    sil[:30] = sil[30]
    fld = quad(src, [[130, 470], [275, 470], [275, 780], [130, 780]], W2, H)
    fld[..., 3] = 1
    fld = shade_cyl(fld, 0.55, 0.58)
    edge = H - 40
    m = sil * (np.arange(H)[:, None] < edge)
    fld[..., 3] = feather(m, 1.1)
    out = fld
    st = cv2.resize(repeat_strip(strip, W2 * 2), (W2, 26), interpolation=cv2.INTER_AREA)
    st = shade_cyl(st, 0.6, 0.6)
    st = bend(st, 8)
    st[..., 3] *= (sil[edge - 18:edge - 18 + st.shape[0]] > 0)
    st[..., 3] = cv2.GaussianBlur(st[..., 3], (0, 0), 0.8)
    out = paste(out, st, 0, edge - 18)
    return out, W2, H, b['ax'] + pad, b['ay']


def build_head(walk, base):
    b = base['head']
    # Głowa z wieńcem z walk_0: tu rysunek ma 943 px wysokości, więc powiększamy do skali części.
    sc = 38 * 29 / 930
    x0, y0, x1, y1 = 196, 0, 350, 182
    crop = walk[y0:y1, x0:x1].copy()
    pm = crop.copy()
    pm[..., :3] *= pm[..., 3:4]
    big = unpm(cv2.resize(pm, None, fx=sc, fy=sc, interpolation=cv2.INTER_LANCZOS4))
    h, w = big.shape[:2]
    # Odcięcie barku i tkaniny: szyja ściśnięta wielokątem, dół zanika miękko, resztę daje szyja z tułowia.
    nx = (283 - x0) * sc
    ny = (160 - y0) * sc
    m = poly(big, [(0, 0), (w, 0), (w, 165 * sc), ((318 - x0) * sc, 142 * sc), ((316 - x0) * sc, 176 * sc), ((252 - x0) * sc, 176 * sc), ((246 - x0) * sc, 132 * sc), (0, 132 * sc)])
    big[..., 3] *= feather(m, 1.4)
    fade = np.clip((h - 8 - np.arange(h)) / 26.0, 0, 1)[:, None]
    big[..., 3] *= fade
    big = clean_alpha(big, grow=0, soft=0.8)
    big[..., 3] *= fade
    return big, w, h, float(nx), float(ny)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = load_parts()
    base = data['sets']['base']
    B = RIG
    src = rgba(SPRITES / 'role_archive.png')
    walk = rgba(SPRITES / 'walk_0.png')
    src = tone_cloth(src)
    # Pas meandra z długiej ukośnej bordiury (tkanina w bordiurze zachowuje niebieski rąbek do farbowania).
    strip = strip_from(src, (119, 797), (277, 521), 38, 318, 38)
    strip[..., 3] = 1
    img = {k: rgba(B / base[k]['f']) for k in ['torso', 'ua', 'thigh']}
    entries = {}

    def put(name, im, w, h, ax, ay, dye):
        save(im, OUT / f'{name}.webp')
        far = im.copy()
        far[..., :3] *= 0.78
        save(far, OUT / f'{name}_far.webp')
        entries[name] = dict(f=f'parts/rich/{name}.webp', w=int(w), h=int(h), ax=round(float(ax), 1), ay=round(float(ay), 1), dye=dye)

    sk, ax, ay = build_skirt(src, base, walk)
    put('skirt', sk, sk.shape[1], sk.shape[0], ax, ay, 'blue')
    t, w, h, ax, ay = build_torso(src, base, img['torso'], strip)
    put('torso', t, w, h, ax, ay, 'blue')
    u, w, h, ax, ay = build_ua(src, base, img['ua'], strip)
    put('ua', u, w, h, ax, ay, 'blue')
    th, w, h, ax, ay = build_thigh(src, base, img['thigh'], strip)
    put('thigh', th, w, h, ax, ay, 'blue')
    hd, w, h, ax, ay = build_head(walk, base)
    put('head', hd, w, h, ax, ay, False)

    js = "'use strict';\n// Generuje tools/rig/costume_rich.py, nie edytuj ręcznie. Zestaw rich: himation w barwie drużyny ze złotym meandrem,\n// wieniec laurowy, opaska na ramieniu; dye: 'blue' farbuje tylko niebieskie piksele, chiton i złoto zostają.\nif (window.AT_RIG_PARTS) window.AT_RIG_PARTS.sets.rich = " + json.dumps(entries, indent=2) + ";\n"
    (RIG / 'sets/rich.js').write_text(js, encoding='utf-8')
    if len(sys.argv) > 1:
        preview(pathlib.Path(sys.argv[1]), entries, data)


def preview(folder, entries, data):
    folder.mkdir(parents=True, exist_ok=True)
    W = sum(e['w'] + 16 for e in entries.values())
    H = max(e['h'] for e in entries.values()) + 20
    sheet = np.ones((H, W, 3), np.float32) * np.float32([0.72, 0.66, 0.56])
    x = 8
    for n, e in entries.items():
        im = rgba(RIG / e['f'])
        a = im[..., 3:4]
        sheet[8:8 + e['h'], x:x + e['w']] = im[..., :3] * a + sheet[8:8 + e['h'], x:x + e['w']] * (1 - a)
        x += e['w'] + 16
    Image.fromarray((np.clip(sheet, 0, 1) * 255).astype(np.uint8)).save(folder / 'parts.png')


if __name__ == '__main__':
    main()
