#!/usr/bin/env python3
# Zestaw stroju "modest" (sonnet, model domyślny): prosty chiton w barwie drużyny, skórzany pas, sandały, schludne
# włosy, bez wieńca, bez złota, bez meandra. To punkt odniesienia dla poor i rich (.ai/ateny/RIG.md, § Statusy modeli).
#
# Skrypt jest powtarzalny i korzysta z tej samej geometrii co cut.py (kotwice W0, skala WALK, macierze), więc jego części
# pasują do szkieletu base. Tnie sam z walk_0, bo base traci przy cięciu pas i części tkaniny:
#   torso: ramię i goły bok zastępuje tkanina (fałdy z malowanej piersi, odbite i rozciągnięte), znika złota zapinka;
#   skirt: zostaje końcówka skórzanego pasa, znika meander, przy dole zostaje skromne podwinięcie;
#   obie:  tkanina dostaje neutralną skalę z lekko ciepłym odcieniem, bo tylko taka farbuje się równo przez recolorPixels
#          (art.js): zbyt ciepłe cienie fałd zostałyby brązowe, a głębokie zostałyby czarne;
#   reszta: głowa bez wieńca, ręce, nogi i sandały idą z base (brak części w zestawie = bierze z base).
#
# Użycie: <venv>/bin/python tools/rig/costume_modest.py [--preview <katalog>]
import argparse
import json
import pathlib
import subprocess

import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cut as CUT
from cutlib import crop_alpha, poly_mask, skin_weight

ROOT = pathlib.Path(__file__).resolve().parents[2]
RIG = ROOT / 'public/themes/ateny/rig'
SPRITES = ROOT / 'public/themes/ateny/sprites'


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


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
    sat = d / (mx + 1e-6)
    return mx, mn, d, sat


def hue_deg(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(axis=2)
    d = mx - rgb.min(axis=2) + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4))
    return h * 60


def luma(rgb):
    return rgb[..., 0] * 0.3 + rgb[..., 1] * 0.59 + rgb[..., 2] * 0.11


def cloth_mask(img):
    """Maska tkaniny (kremowa wełna i jej fałdy): niskie nasycenie albo chłodny odcień; bez skóry, pasa i konturów."""
    rgb, a = img[..., :3], img[..., 3]
    mx, _, d, sat = hsv_parts(rgb)
    h = hue_deg(rgb)
    warm_skin = (sat > 0.36) & ~((h > 42) & (h < 70) & (mx > 0.7))   # żółtawy rąbek przy końcówce pasa to wciąż tkanina
    blue = ((h > 185) & (h < 275) & (sat > 0.08))
    m = (((~warm_skin) | blue) & (mx > 0.30) & (a > 0.25)).astype(np.uint8)
    # kontury fałd w środku tkaniny też należą do tkaniny; drobne okruchy skóry nie
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 120:
            keep[lab == i] = 1
    return keep.astype(np.float32)


def smooth_edge(img, sigma):
    """Kontur tkaniny z wycinania jest schodkowy: rozmycie alfy i ostry próg dają gładki, malarski brzeg."""
    out = img.copy()
    out[..., 3] = smooth(0.40, 0.60, cv2.GaussianBlur(img[..., 3], (0, 0), sigma))
    return out


def fill_holes(img):
    """Dziury po wycinaniu tła w środku sylwetki (klin przy zapince, wnętrze meandra): domalowane z sąsiadów."""
    a = img[..., 3]
    sil = ndi.binary_fill_holes(a > 0.5)
    hole = (sil & (a < 0.95)).astype(np.uint8)
    if not hole.any():
        return img
    hole = cv2.dilate(hole, np.ones((3, 3), np.uint8))
    bgr = (np.clip(img[..., 2::-1], 0, 1) * 255).astype(np.uint8).copy()
    fixed = cv2.inpaint(bgr, hole, 5, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32) / 255
    out = img.copy()
    out[..., :3] = np.where(hole[..., None] > 0, fixed, img[..., :3])
    out[..., 3] = np.maximum(a, sil.astype(np.float32))
    return out


def remove_band(img, cloth):
    """Usuwa meander i niebieskie pasy. Pas to ciągła krzywa wzdłuż dolnego brzegu: górną i dolną krawędź przybliża
    wielomian, a każda kolumna tkaniny jest zamalowana barwą fałd znad pasa i spod pasa, więc fałdy biegną dalej."""
    rgb = img[..., :3].copy()
    a = img[..., 3]
    h = hue_deg(rgb)
    _, _, d, sat = hsv_parts(rgb)
    H, W = a.shape
    filled = np.zeros((H, W), np.float32)
    blue = ((h > 195) & (h < 275) & (sat > 0.09) & (d > 0.04) & (a > 0.3)).astype(np.uint8)
    blue[:int(H * 0.45)] = 0
    n, lab, stats, _ = cv2.connectedComponentsWithStats(cv2.dilate(blue, np.ones((11, 11), np.uint8)), connectivity=8)
    band = np.zeros_like(blue)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_WIDTH] > W * 0.18:
            band[lab == i] = 1
    band &= blue
    if band.sum() < 40:
        return img, filled
    cols = np.where(band.any(axis=0))[0]
    tops = np.array([np.where(band[:, x])[0].min() for x in cols], np.float32)
    bots = np.array([np.where(band[:, x])[0].max() for x in cols], np.float32)
    pt = np.polyfit(cols, tops, 3)
    pb = np.polyfit(cols, bots, 3)
    # kolumny daleko od krzywej to szum: drugie dopasowanie bez nich
    good = (np.abs(np.polyval(pt, cols) - tops) < 12) & (np.abs(np.polyval(pb, cols) - bots) < 12)
    pt = np.polyfit(cols[good], tops[good], 3)
    pb = np.polyfit(cols[good], bots[good], 3)
    for x in range(W):
        col_a = a[:, x] > 0.9
        if not col_a.any():
            continue
        y0 = int(round(np.polyval(pt, np.clip(x, cols.min(), cols.max())))) - 9
        y1 = int(round(np.polyval(pb, np.clip(x, cols.min(), cols.max())))) + 9
        top = [y for y in range(max(0, y0 - 14), y0) if col_a[y]]
        bot = [y for y in range(y1 + 1, min(H, y1 + 12)) if col_a[y]]
        if not top and not bot:
            continue
        ct = np.median(rgb[top, x], axis=0) if top else np.median(rgb[bot, x], axis=0)
        cb = np.median(rgb[bot, x], axis=0) if bot else ct
        for y in range(max(0, y0), min(H, y1 + 1)):
            if a[y, x] <= 0.02:
                continue
            t = (y - y0) / max(1, y1 - y0)
            rgb[y, x] = ct * (1 - t) + cb * t
            filled[y, x] = 1
    # poziome uśrednienie: kolumny nie mogą dać prążków, ale fałdy mają zostać
    soft = cv2.GaussianBlur(rgb, (0, 0), sigmaX=2.4, sigmaY=2.0)
    f = cv2.GaussianBlur(filled, (0, 0), 2.0)[..., None]
    rgb = rgb * (1 - f) + soft * f
    out = img.copy()
    out[..., :3] = rgb
    return out, filled


def tone_for_dye(img, cloth):
    """Tkanina: neutralna, lekko ciepła, jasność w zakresie, który recolorPixels w całości farbuje mnożeniem.
    Pozostałe piksele (skóra, pas): chroma ponad progiem wełny, żeby farba ich nie tknęła."""
    rgb = img[..., :3]
    L = luma(rgb)
    # jasny kraniec tkaniny = 0,93 (biel wełny w art.js), cień fałdy = ok. 0,54; kontur zostaje ciemniejszy
    lit = np.percentile(L[(cloth > 0.5) & (img[..., 3] > 0.9)], 92) if (cloth > 0.5).any() else 0.9
    T = np.clip(L / lit, 0, 1.05)
    tone = 0.56 + (T - 0.52) / 0.48 * 0.37
    tone = np.where(T < 0.52, 0.56 * np.clip(T / 0.52, 0, 1) ** 0.5, tone)   # kontury miękną, ale fałd nie gubią
    # delikatna faktura wełny: malunek ma zostać malunkiem, a nie gładkim gradientem
    rng = np.random.default_rng(7)
    grain = cv2.GaussianBlur(rng.normal(0, 1, L.shape).astype(np.float32), (0, 0), 0.8) * 0.012
    tone = np.clip(tone + grain, 0, 0.95)
    neutral = np.stack([tone * 1.0, tone * 0.982, tone * 0.955], axis=2)
    m = cv2.GaussianBlur(cloth, (0, 0), 0.8)[..., None]
    rgb2 = rgb * (1 - m) + neutral * m
    # poza tkaniną: farba nie może wejść w jasne światła na skórze
    mx, mn, d, _ = hsv_parts(rgb2)
    wc = (1 - smooth(0.14, 0.24, d)) * smooth(0.38, 0.52, mx)
    risky = (wc > 0.01) & (cloth < 0.5)
    lo = rgb2.min(axis=2)
    need = np.clip(0.255 - d, 0, 1)
    k = np.where(risky, need, 0)
    # obniżamy najmniejszy kanał (zwykle błękit), czyli ledwo widoczne ocieplenie światła
    idx = rgb2.argmin(axis=2)
    for c in range(3):
        rgb2[..., c] = np.where(idx == c, rgb2[..., c] - k, rgb2[..., c])
    out = img.copy()
    out[..., :3] = np.clip(rgb2, 0, 1)
    return out


def hem(img, cloth, depth=19, width=3.2, strength=0.17):
    """Skromne podwinięcie przy dole: cienka ciemniejsza linia równoległa do dolnego brzegu i jaśniejszy pasek pod nią."""
    a = img[..., 3]
    H, W = a.shape
    ys = np.full(W, np.nan)
    for x in range(W):
        yy = np.where((cloth[:, x] > 0.5) & (a[:, x] > 0.8))[0]
        if yy.size:
            ys[x] = yy.max()
    ok = ~np.isnan(ys)
    if ok.sum() < 8:
        return img
    xs = np.arange(W)
    ys = np.interp(xs, xs[ok], ys[ok])
    ys = cv2.GaussianBlur(ys.astype(np.float32).reshape(1, -1), (0, 0), sigmaX=9).ravel()
    yy = np.arange(H)[:, None]
    dist = yy - (ys - depth)[None, :]
    wob = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (1, W)).astype(np.float32), (0, 0), sigmaX=14).ravel() * 9
    dist = dist + wob[None, :]
    line = np.exp(-(dist / width) ** 2)
    under = np.exp(-((dist - 6.5) / 5.0) ** 2)
    m = (cloth > 0.5).astype(np.float32) * smooth(0, 1, np.clip(ok.astype(np.float32), 0, 1))[None, :]
    out = img.copy()
    k = (1 - strength * line * m + 0.035 * under * m)[..., None]
    out[..., :3] = np.clip(img[..., :3] * k, 0, 1)
    return out


TEAMS = ['#2563eb', '#f9bb10', '#1f2230', '#f4f1ea', '#86db06']


def hsl_arr(rgb):
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    d = mx - mn
    l = (mx + mn) / 2
    s = np.where(d > 0, d / (1 - np.abs(2 * l - 1) + 1e-9), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = d + 1e-9
    h = np.where(mx == r, ((g - b) / dd + 6) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, s, l, d, mx


def dye_preview(img, team):
    """Wierne przeniesienie recolorPixels z art.js (tylko do arkuszy kontrolnych; prawdziwa próba jest w przeglądarce)."""
    v = int(team[1:], 16)
    T = np.array([(v >> 16) & 255, (v >> 8) & 255, v & 255], np.float32) / 255
    mxT, mnT = T.max(), T.min()
    Lt0 = (mxT + mnT) / 2
    lift = float(np.clip((0.3 - Lt0) / 0.3, 0, 1))
    h, s, l, d, mx = hsl_arr(img[..., :3])
    wb = smooth(185, 200, h) * (1 - smooth(255, 270, h)) * smooth(0.16, 0.3, s) * smooth(0.07, 0.12, d)
    out = img.copy()
    rgb = img[..., :3]
    wc = ((1 - smooth(0.14, 0.24, d)) * smooth(0.38, 0.52, mx) * (1 - wb))[..., None]
    tt = np.minimum(1, rgb / 0.93)
    lf = lift * 0.22
    dyed = np.minimum(1, T[None, None, :] * tt + lf * tt * tt)
    out[..., :3] = rgb + (dyed - rgb) * wc
    return out


# ------------------------------------------------------------------------------------------------- części
def make_torso():
    s = CUT.clean_src('walk_0').copy()
    H, W = s.shape[:2]
    body = [(244, 138), (308, 138), (306, 160), (322, 224), (329, 292), (332, 340), (331, 362), (317, 370), (317, 396),
            (188, 396), (188, 374), (169, 358), (163, 342), (156, 318), (149, 288), (145, 240), (152, 205), (172, 175),
            (200, 160), (236, 156)]
    pm = poly_mask(s.shape, body)
    s = fill_holes(s)
    # ramię, goły bok i zapinka: wszystko to pokrywa tkanina z piersi. Okno piersi (same fałdy) jest odbite i rozciągnięte
    # na obszar ramienia, a pasek na barku z malunku zostaje, więc góra stroju jest prawdziwa, nie zamalowana.
    arm = [(205, 172), (176, 182), (160, 205), (153, 232), (138, 277), (118, 323), (104, 352), (100, 378), (160, 396),
           (176, 356), (185, 344), (201, 325), (210, 298), (233, 265), (256, 240), (260, 212), (250, 186), (228, 172)]
    side = [(236, 236), (262, 232), (258, 300), (248, 334), (224, 338), (176, 338), (170, 300), (190, 250)]
    zone = np.maximum(poly_mask(s.shape, arm), poly_mask(s.shape, side)).astype(np.float32)
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    zone *= smooth(-3, 3, Y - (178 - (X - 240) * 0.33))          # powyżej tej linii malowany pasek na barku
    zone *= 1 - smooth(334, 342, Y)                              # bluzowanie nad pasem zostaje z malunku
    zone = np.maximum(zone, cv2.ellipse(np.zeros((H, W), np.float32), (242, 173), (24, 19), 0, 0, 360, 1.0, -1))
    # każda resztka skóry ramienia po stronie pleców i łokcia też idzie pod tkaninę; szyja i dekolt zostają
    _, _, _, sat = hsv_parts(s[..., :3])
    left = (sat > 0.30) & (X < 240) & (Y > 150) & (Y < 356) & (s[..., 3] > 0.3)
    zone = np.maximum(zone, cv2.dilate(left.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32))
    zone = np.minimum(zone, pm)
    # dalsze ramię zza pleców: rysuje je własna kość
    pm = pm * (1 - ((sat > 0.34) & (X > 318) & (Y > 250)).astype(np.float32))
    mx = 325 - (X - 145) / (262 - 145) * (325 - 262)
    my = 228 + (Y - 170) / (345 - 170) * (336 - 228)
    mirrored = cv2.remap(s[..., :3], np.clip(mx, 262, 316), np.clip(my, 228, 336), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    # bryła: tkanina ciemnieje ku plecom, światło siedzi na boku, jak na malunku piersi
    edge = cv2.distanceTransform((pm > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    shade = 1 - 0.30 * np.exp(-edge / 16)
    mirrored = mirrored * shade[..., None]
    z = cv2.GaussianBlur(zone, (0, 0), 2.6)[..., None]
    out = s.copy()
    out[..., :3] = s[..., :3] * (1 - z) + mirrored * z
    out[..., 3] = np.maximum(s[..., 3], (zone > 0.1).astype(np.float32)) * pm
    W2, H2, ax, ay = 300, 420, 150, 330
    M = CUT.box_matrix(CUT.W0['waist'], CUT.WALK, (ax, ay))
    r = CUT.finish(CUT.warp(out, M, (W2, H2)), erode=1)
    cl = cloth_mask(r)
    r = smooth_edge(tone_for_dye(r, cl), 2.4)
    return r, ax, ay


def make_skirt():
    s = CUT.clean_src('walk_0')
    H, W = s.shape[:2]
    poly = [(192, 368), (316, 368), (319, 400), (324, 480), (337, 540), (352, 582), (336, 594), (310, 602), (240, 610),
            (175, 602), (130, 584), (138, 560), (170, 470), (188, 396)]
    m = poly_mask(s.shape, poly)
    Y = np.arange(H, dtype=np.float32)[:, None]
    # skóra ud pod dolnym brzegiem nie wchodzi; pas, jego końcówka i wnętrze meandra (też kremowe) zostają
    _, _, _, sat = hsv_parts(s[..., :3])
    skin = ((sat > 0.38) & (Y > 560)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(skin, connectivity=8)
    legs = np.zeros((H, W), np.float32)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 300:
            legs[lab == i] = 1
    im = fill_holes(s)
    im[..., 3] = im[..., 3] * m * (1 - cv2.GaussianBlur(legs, (0, 0), 0.8))
    cl = cloth_mask(im)
    im, _ = remove_band(im, cl)
    W2, H2, ax, ay = 300, 320, 150, 110
    M = CUT.box_matrix(CUT.W0['hip'], CUT.WALK, (ax, ay))
    r = CUT.finish(CUT.warp(im, M, (W2, H2)), erode=1)
    cl = cloth_mask(r)
    r = smooth_edge(hem(tone_for_dye(r, cl), cl), 1.6)
    return r, ax, ay


def write_set(entries):
    body = json.dumps(entries, ensure_ascii=False, indent=2)
    txt = ("'use strict';\n"
           '// Generuje tools/rig/costume_modest.py, nie edytuj ręcznie. Zestaw modest: prosty chiton w barwie drużyny, skórzany pas,\n'
           '// bez zapinki i bez meandra; czego tu nie ma, bierze z base (głowa bez wieńca, ręce, nogi, sandały).\n'
           'if (window.AT_RIG_PARTS) window.AT_RIG_PARTS.sets.modest = ' + body + ';\n')
    (RIG / 'sets/modest.js').write_text(txt, encoding='utf-8')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview', help='katalog na arkusz kontrolny z farbami drużyn')
    args = ap.parse_args()
    out = RIG / 'parts/modest'
    out.mkdir(parents=True, exist_ok=True)
    entries = {}
    done = {}
    for name, fn in (('torso', make_torso), ('skirt', make_skirt)):
        img, ax, ay = fn()
        im, (ox, oy) = crop_alpha(img, keep=[(ax, ay)])
        save_webp(im, out / f'{name}.webp')
        h, w = im.shape[:2]
        entries[name] = dict(f=f'parts/modest/{name}.webp', w=int(w), h=int(h), ax=round(float(ax - ox), 1), ay=round(float(ay - oy), 1), dye=True)
        done[name] = (im, float(ax - ox), float(ay - oy))
        print(name, w, h, entries[name]['ax'], entries[name]['ay'])
    write_set(entries)
    if args.preview:
        preview(done, pathlib.Path(args.preview))


def preview(done, folder):
    """Arkusz kontrolny: tułów ze spódnicą w pozie stojącej, bez ramion, na kolorach z zadania."""
    folder.mkdir(parents=True, exist_ok=True)
    parts = load_parts()
    b = parts['bones']
    px = parts['px']
    tor, tax, tay = done['torso']
    ski, sax, say = done['skirt']
    W, H = 330, 700
    hipx, hipy = 165, 430                                  # staw r-hip na arkuszu
    tx, ty = hipx + b['torsoAt'][0] * px, hipy + b['torsoAt'][1] * px
    cols = []
    for team in [None] + TEAMS:
        c = np.zeros((H, W, 4), np.float32)
        for im, x, y in ((ski, hipx - sax, hipy - say), (tor, tx - tax, ty - tay)):
            d = im if team is None else dye_preview(im, team)
            x, y = int(round(x)), int(round(y))
            h, w = im.shape[:2]
            al = d[..., 3:4]
            c[y:y + h, x:x + w, :3] = d[..., :3] * al + c[y:y + h, x:x + w, :3] * (1 - al)
            c[y:y + h, x:x + w, 3:4] = al + c[y:y + h, x:x + w, 3:4] * (1 - al)
        bg = np.array([150, 140, 105], np.float32) / 255
        cols.append(c[..., :3] + bg * (1 - c[..., 3:4]))
    sheet = np.concatenate(cols, axis=1)
    Image.fromarray((np.clip(sheet, 0, 1) * 255).astype(np.uint8)).save(folder / 'dye_sheet.png')


if __name__ == '__main__':
    main()
