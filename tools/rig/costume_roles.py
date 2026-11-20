#!/usr/bin/env python3
# Stroje czynności Aten (.ai/ateny/RIG.md, § Aktualizacja 13:18): smith, boxer, sailor. Nakładane na status: głowa i stopy
# zostają ze statusu, zmienia się tułów, spódnica i tam, gdzie trzeba, przedramię z dłonią.
#
# Baza to profil z walk_0 (parts/modest albo base), bo role_* patrzą na wprost i ich barki nie pasują do szkieletu:
# z malunków role_* bierzemy materiał (skóra fartucha, mankiety, nagi tors, przepaska, pas torby i torba) i układamy go
# na profilu przekształceniem perspektywicznym. Nic tu nie jest rysowane wektorem: każdy piksel pochodzi z malunku.
#
#   smith:  fartuch i wiązanie z role_forge (barwa skóry dopasowana do role_forge_strike), mankiet z role_forge,
#           tunika w barwie drużyny zostaje widoczna na plecach, barku i przy dolnym brzegu;
#   boxer:  nagi tors i przepaska z role_boxer (odbite, wyprostowane), rzemienne owijki i pięść z role_boxer;
#   sailor: tunika jak modest, pas i torba z role_sail, kapelusz z role_sail (część hat, patrz raport: rig.js jej nie rysuje).
#
# Farbowanie: tkanina zostaje neutralna (jak w costume_modest.tone_for_dye), a skóra, rzemień i ciało dostają chromę ponad
# progiem wełny z recolorPixels, żeby farba ich nie tknęła. Skrypt jest powtarzalny: python costume_roles.py [--preview <katalog>]
import argparse
import json
import pathlib
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import costume_modest as cm  # noqa: E402  (pomiar tkaniny, usuwanie meandra i zapinki, podgląd farby)

ROOT = pathlib.Path(__file__).resolve().parents[2]
RIG = ROOT / 'public/themes/ateny/rig'
SPR = ROOT / 'public/themes/ateny/sprites'
K_WALK = 38.0 * 29 / 945.0   # skala walk_* do 29 px/u (cut.py)
TEAMS = cm.TEAMS


def sprite(name, mirror=False):
    a = cm.rgba(SPR / f'{name}.webp')
    return a[:, ::-1].copy() if mirror else a


def mark(pts, z=2):
    """Punkty mierzone na powiększeniu (out/costume-roles/zoom.png) podaję w pikselach sprite'a, tu tylko tablica."""
    return np.array(pts, np.float32)


def poly(shape, pts, blur=1.0):
    h, w = shape[:2]
    m = np.zeros((h * 4, w * 4), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, np.float32) * 4).astype(np.int32)], 255)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m


def warp(src, q_src, q_dst, size):
    """Przekształcenie perspektywiczne na premultiplied alfie, żeby tło nie weszło w brzeg."""
    M = cv2.getPerspectiveTransform(np.float32(q_src), np.float32(q_dst))
    pm = src.copy()
    pm[..., :3] *= pm[..., 3:4]
    out = cv2.warpPerspective(pm, M, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    out = np.clip(out, 0, 1)
    a = out[..., 3:4]
    return np.dstack([np.clip(out[..., :3] / np.maximum(a, 1e-4), 0, 1), a[..., 0]])


def over(dst, src):
    a = src[..., 3:4]
    b = dst[..., 3:4]
    oa = a + b * (1 - a)
    rgb = (src[..., :3] * a + dst[..., :3] * b * (1 - a)) / np.maximum(oa, 1e-4)
    return np.dstack([rgb, oa[..., 0]])


def pad(img, l=0, t=0, r=0, b=0):
    h, w = img.shape[:2]
    o = np.zeros((h + t + b, w + l + r, 4), np.float32)
    o[t:t + h, l:l + w] = img
    return o


def match_lab(img, mask, ref, ref_mask, k=0.8):
    """Barwa skóry fartucha z drugiego malunku: dopasowanie średniej i rozrzutu w Lab, faktura zostaje."""
    a = cv2.cvtColor(img[..., :3], cv2.COLOR_RGB2LAB)
    b = cv2.cvtColor(ref[..., :3], cv2.COLOR_RGB2LAB)
    m, rm = mask > 0.5, ref_mask > 0.5
    out = a.copy()
    for c in range(3):
        sa, sb = a[..., c][m], b[..., c][rm]
        gain = sb.std() / max(sa.std(), 1e-3) if c == 0 else 1.0  # odcień tylko przesuwamy, rozrzut barwy dałby zielone plamy
        shift = (sb.mean() - sa.mean()) * (k if c == 0 else k * 0.6)
        out[..., c] = (a[..., c] - sa.mean()) * (1 + (gain - 1) * k) + sa.mean() + shift
    r = img.copy()
    r[..., :3] = np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2RGB), 0, 1)
    return r


def protect(img, keep):
    """Poza tkaniną chroma ponad progiem wełny z recolorPixels: skóra i rzemień nie łapią farby."""
    rgb = img[..., :3].copy()
    mx, _, d, _ = cm.hsv_parts(rgb)
    wc = (1 - cm.smooth(0.14, 0.24, d)) * cm.smooth(0.38, 0.52, mx)
    risky = (wc > 0.005) & (keep > 0.25)
    need = np.where(risky, np.clip(0.262 - d, 0, 1), 0)
    idx = rgb.argmin(axis=2)
    for c in range(3):
        rgb[..., c] = np.where(idx == c, rgb[..., c] - need, rgb[..., c])
    out = img.copy()
    out[..., :3] = np.clip(rgb, 0, 1)
    return out


def contact(img, m, sigma=6, k=0.34, cloth=None):
    """Miękki cień kontaktowy tuż obok nałożonego elementu: bez niego wygląda na doklejony."""
    s = cv2.GaussianBlur(m, (0, 0), sigma) * (1 - m)
    out = img.copy()
    out[..., :3] *= (1 - k * s)[..., None]
    return out


# ---------------------------------------------------------------------------------------- pomiary na malunkach (px sprite'a)
FORGE_BIB = [(222, 168), (235, 172), (206, 244), (312, 244), (336, 170), (352, 176), (336, 244), (350, 330), (358, 410),
             (169, 410), (172, 330), (183, 244)]
FORGE_BIB_Q = [(185, 244), (334, 244), (357, 408), (170, 403)]
FORGE_LOW = [(165, 404), (352, 404), (349, 452), (358, 625), (367, 780), (117, 782), (130, 625), (152, 480)]
FORGE_LOW_Q = [(162, 425), (350, 425), (367, 778), (117, 778)]
FORGE_CUFF = [(403, 447), (461, 452), (456, 490), (442, 546), (396, 529), (398, 480)]
FORGE_CUFF_Q = [(403, 447), (461, 452), (441, 546), (396, 529)]
STRIKE_LEATHER = [(190, 360), (370, 360), (370, 515), (190, 515)]


def bx(p):
    """Powiększenie boxera: ekran -> sprite."""
    return (50 + (p[0] - 745) / 1.89, 150 + (p[1] - 96) / 1.89)


BOX_TORSO = [bx(p) for p in [(925, 150), (985, 120), (1090, 125), (1125, 150), (1165, 170), (1225, 165), (1252, 190),
                             (1240, 300), (1226, 400), (1200, 512), (1060, 566), (880, 522), (905, 470), (890, 400),
                             (885, 290), (885, 215), (900, 170)]]
BOX_NECK = bx((1120, 135))     # punkt pod brodą, tu przychodzi szyja lalki
BOX_NAVEL = bx((1040, 530))    # środek pasa
BOX_LOIN = [bx(p) for p in [(862, 530), (1060, 580), (1192, 538), (1225, 620), (1268, 745), (1160, 690), (1120, 700),
                            (1040, 800), (1000, 820), (940, 870), (838, 950), (808, 800), (815, 700), (835, 590)]]
BOX_FIST = [bx(p) for p in [(842, 100), (850, 205), (832, 250), (770, 266), (690, 252), (658, 190), (690, 130), (760, 98)]]
BOX_WRIST = bx((838, 150))
BOX_KNUCK = bx((690, 205))
BOX_WRAP_Q = [bx(p) for p in [(1325, 372), (1405, 340), (1350, 165), (1285, 195)]]  # łokieć L, łokieć P, nadgarstek P, L
BOX_WRAP = [bx(p) for p in [(1285, 195), (1350, 165), (1380, 250), (1405, 340), (1325, 372), (1310, 320), (1295, 260)]]


def sl(p):
    """Powiększenie role_sail: ekran -> sprite."""
    return (100 + (p[0] - 1433) / 1.89, 200 + (p[1] - 83) / 1.89)


SAIL_STRAP = [sl(p) for p in [(1465, 55), (1505, 25), (1540, 100), (1620, 250), (1700, 400), (1760, 500), (1735, 530),
                              (1670, 440), (1590, 300), (1510, 160)]]
SAIL_BAG = [sl(p) for p in [(1725, 530), (1760, 500), (1800, 480), (1830, 520), (1880, 570), (1920, 630), (1945, 735),
                            (1870, 808), (1810, 800), (1775, 750), (1750, 640)]]
SAIL_W = 497
# kapelusz role_sail (px sprite'a): górna krawędź, rondo; szyja lalki i środek głowy mierzone na tym samym sprite'cie
SAIL_HAT = [(83, 138), (140, 72), (170, 52), (195, 8), (214, 5), (326, 42), (324, 62), (250, 92), (195, 108), (150, 132), (100, 148)]


def load_sets():
    js = [RIG / 'parts-data.js', RIG / 'sets/modest.js']
    code = 'global.window={};' + ''.join(f'require({json.dumps(str(j))});' for j in js) + 'console.log(JSON.stringify(window.AT_RIG_PARTS))'
    return json.loads(subprocess.check_output(['node', '-e', code]))['sets']


def tunic(sets):
    """Czysty chiton: gotowe parts/modest, a gdy ich nie ma, to samo liczone z base."""
    out = {}
    for key in ('torso', 'skirt'):
        m = sets.get('modest', {}).get(key)
        if m and (RIG / m['f']).exists():
            out[key] = (cm.rgba(RIG / m['f']), m)
            continue
        b = sets['base'][key]
        img = cm.rgba(RIG / b['f'])
        img, _ = cm.remove_brooch(img)
        img, _ = cm.remove_band(img, cm.cloth_mask(img))
        out[key] = (cm.tone_for_dye(img, cm.cloth_mask(img)), b)
    return out


def hip_drop(sk):
    """Różnica obrazków tułów -> spódnica: anchor spódnicy z cut.py leży na biodrze, 89 px walk pod pasem."""
    return 89 * K_WALK if sk['ay'] > 50 else 0


written = {}


def put(setname, key, img, ax, ay, dye):
    """Zapis części; dolny i prawy nadmiar obcinany, staw przeliczany."""
    a = img[..., 3]
    ys, xs = np.where(a > 0.01)
    x0, x1, y0, y1 = max(0, xs.min() - 2), min(a.shape[1], xs.max() + 3), max(0, ys.min() - 2), min(a.shape[0], ys.max() + 3)
    im = img[y0:y1, x0:x1]
    d = RIG / 'parts' / setname
    d.mkdir(parents=True, exist_ok=True)
    cm.save_webp(im, d / f'{key}.webp')
    far = im.copy()
    far[..., :3] *= 0.78
    if key not in ('torso', 'skirt', 'hat'):
        cm.save_webp(far, d / f'{key}_far.webp')
    written.setdefault(setname, {})[key] = dict(f=f'parts/{setname}/{key}.webp', w=int(x1 - x0), h=int(y1 - y0), ax=round(float(ax - x0), 1), ay=round(float(ay - y0), 1), dye=dye)
    return im


def write_sets():
    notes = {
        'smith': 'fartuch i mankiety kowala',
        'boxer': 'nagi tors, przepaska w barwie drużyny, rzemienne owijki',
        'sailor': 'krótka tunika, pas i torba, kapelusz (hat: rig.js jeszcze jej nie rysuje)',
    }
    for name, entries in written.items():
        body = json.dumps(entries, ensure_ascii=False, indent=2)
        (RIG / 'sets' / f'{name}.js').write_text(
            f"'use strict';\n// Generuje tools/rig/costume_roles.py, nie edytuj ręcznie: {notes[name]}.\n"
            f'if (window.AT_RIG_PARTS) window.AT_RIG_PARTS.sets.{name} = {body};\n', encoding='utf-8')


# ------------------------------------------------------------------------------------------------------------------ smith
def smith(t):
    torso, tm = t['torso']
    skirt, sm = t['skirt']
    forge = sprite('role_forge')
    strike = sprite('role_forge_strike')
    ref = poly(strike.shape, STRIKE_LEATHER, 0)
    # fartuch górą: profil widzi go od przodu do boku, więc bib trafia na przód tułowia
    H, W = torso.shape[:2]
    src = forge.copy()
    src[..., 3] *= poly(forge.shape, FORGE_BIB, 1.0)
    src = match_lab(src, poly(forge.shape, FORGE_BIB, 0) * forge[..., 3], strike, ref)
    tq = [(tm['ax'] - 3, tm['ay'] - 202), (tm['ax'] + 75, tm['ay'] - 194), (tm['ax'] + 91, tm['ay'] - 8), (tm['ax'] - 35, tm['ay'] - 8)]
    bib = warp(src, FORGE_BIB_Q, tq, (W, H))
    bib[..., 3] *= cv2.GaussianBlur(cv2.erode(torso[..., 3], np.ones((3, 3), np.uint8)), (0, 0), 0.8)
    ma = bib[..., 3]
    tor = contact(torso, ma)
    tor = over(tor, bib)
    tor = protect(tor, ma)
    put('smith', 'torso', tor, tm['ax'], tm['ay'], True)
    # fartuch dołem: dłuższy niż tunika, tunika zostaje z tyłu i pod spodem
    sk = pad(skirt, r=26, b=54)
    Hs, Ws = sk.shape[:2]
    low = forge.copy()
    low[..., 3] *= poly(forge.shape, FORGE_LOW, 1.0)
    low = match_lab(low, poly(forge.shape, FORGE_LOW, 0) * forge[..., 3], strike, ref)
    wx = sm['ax']
    wy = sm['ay'] - hip_drop(sm)
    q = [(wx - 52, wy + 18), (wx + 86, wy + 18), (wx + 124, wy + 306), (wx - 88, wy + 312)]
    apron = warp(low, FORGE_LOW_Q, q, (Ws, Hs))
    m2 = apron[..., 3]
    s2 = contact(sk, m2, sigma=7)
    s2 = over(s2, apron)
    s2 = protect(s2, m2)
    put('smith', 'skirt', s2, sm['ax'], sm['ay'], True)
    # mankiet na przedramieniu
    b = dict(load_base['fa'])
    fa = pad(cm.rgba(RIG / b['f']), l=10, r=10)
    ax, ay = b['ax'] + 10, b['ay']
    cuff = forge.copy()
    cuff[..., 3] *= poly(forge.shape, FORGE_CUFF, 1.0)
    fq = [(ax - 34, ay + 62), (ax + 34, ay + 62), (ax + 29, ay + 153), (ax - 29, ay + 153)]
    c = warp(cuff, FORGE_CUFF_Q, fq, (fa.shape[1], fa.shape[0]))
    fa2 = contact(fa, c[..., 3], sigma=4, k=0.3)
    put('smith', 'fa', over(fa2, c), ax, ay, False)


# ------------------------------------------------------------------------------------------------------------------ boxer
def boxer(t):
    torso, tm = t['torso']
    torso = pad(torso, r=50)  # tors boksera jest szerszy z przodu niż profil tuniki
    skirt, sm = t['skirt']
    s = sprite('role_boxer')
    Hs, Ws = s.shape[:2]
    # tors: odbicie (cios w prawo) i prostowanie linii szyja-pas na oś szkieletu
    H, W = torso.shape[:2]
    bones = load_bones
    nk = (tm['ax'] + bones['neck'][0] * 29, tm['ay'] + bones['neck'][1] * 29)
    mir = lambda p: (Ws - 1 - p[0], p[1])  # noqa: E731
    img = sprite('role_boxer', mirror=True)
    pts = [mir(p) for p in BOX_TORSO]
    img[..., 3] *= poly(img.shape, pts, 1.2)
    n, w = mir(BOX_NECK), mir(BOX_NAVEL)
    dst_n, dst_w = np.array([nk[0], nk[1] + 44]), np.array([tm['ax'], tm['ay'] + 6])
    src_v = np.array(n) - np.array(w)
    dst_v = dst_n - dst_w
    k = np.linalg.norm(dst_v) / np.linalg.norm(src_v)
    ang = np.arctan2(dst_v[1], dst_v[0]) - np.arctan2(src_v[1], src_v[0])
    ca, sa = np.cos(ang) * k, np.sin(ang) * k
    A = np.array([[ca, -sa], [sa, ca]])
    tr = dst_w - A @ np.array(w)
    M = np.hstack([A, tr[:, None]]).astype(np.float32)
    pm = img.copy()
    pm[..., :3] *= pm[..., 3:4]
    out = cv2.warpAffine(pm, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    out = np.clip(out, 0, 1)
    al = out[..., 3]
    rgb = out[..., :3] / np.maximum(al[..., None], 1e-4)
    core = (al > 0.95)
    # góra: bark i kark dopełnione z tej samej skóry, sylwetka z profilu statusu
    sil = (cv2.GaussianBlur(torso[..., 3], (0, 0), 1.0) > 0.5)
    Y = np.arange(H)[:, None]
    need = (sil & (Y < tm['ay'] - 150) & ~core).astype(np.uint8)
    bgr = (np.clip(rgb, 0, 1)[..., ::-1] * 255).astype(np.uint8)
    bgr[~core] = 0
    fill = cv2.inpaint(bgr, (~core).astype(np.uint8), 7, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32) / 255
    # kontur ramion ciemni dopełnienie: połowa barwy to mediana jasnej skóry z torsu
    lit = rgb[core & (rgb.mean(axis=2) > np.percentile(rgb[core].mean(axis=1), 55))]
    fill = fill * 0.45 + np.median(lit, axis=0)[None, None, :] * 0.55
    rng = np.random.default_rng(11)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.1) * 0.02
    fill = np.clip(fill + grain[..., None], 0, 1)
    al2 = np.maximum(al, cv2.GaussianBlur(need.astype(np.float32), (0, 0), 1.2))
    f = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.2)[..., None]
    rgb2 = rgb * f + fill * (1 - f)
    res = np.dstack([np.clip(rgb2, 0, 1), al2])
    put('boxer', 'torso', res, tm['ax'], tm['ay'], False)
    # przepaska: odbita, z zapasem; cała tkanina farbowana, pasy niebieskie też
    sk_w, sk_h = int(sm['w'] + 90), int(sm['h'] + 90)
    im2 = sprite('role_boxer', mirror=True)
    im2[..., 3] *= poly(im2.shape, [mir(p) for p in BOX_LOIN], 1.2)
    wx, wy = sm['ax'], sm['ay'] - hip_drop(sm)
    top_c = np.array(mir(bx((1040, 500))))
    lk = 1.24  # przepaska musi przykryć nasady ud, a nie tylko pas
    M2 = np.float32([[lk, 0, wx + 2 - lk * top_c[0]], [0, lk, wy + 2 - lk * top_c[1]]])
    pm = im2.copy()
    pm[..., :3] *= pm[..., 3:4]
    lo = np.clip(cv2.warpAffine(pm, M2, (sk_w, sk_h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    lo = np.dstack([np.clip(lo[..., :3] / np.maximum(lo[..., 3:4], 1e-4), 0, 1), lo[..., 3]])
    cl = (lo[..., 3] > 0.02).astype(np.float32)  # cały wycinek to tkanina, także ciemne zakładki
    lo2 = cm.tone_for_dye(lo, cl)
    put('boxer', 'skirt', lo2, sm['ax'], sm['ay'], True)
    # owijki: przedramię
    b = dict(load_base['fa'])
    fa = pad(cm.rgba(RIG / b['f']), l=10, r=10)
    ax, ay = b['ax'] + 10, b['ay']
    wrap = s.copy()
    wrap[..., 3] *= poly(s.shape, BOX_WRAP, 1.0)
    fq = [(ax + 33, ay + 56), (ax - 33, ay + 56), (ax - 27, ay + 158), (ax + 27, ay + 158)]
    c = warp(wrap, BOX_WRAP_Q, fq, (fa.shape[1], fa.shape[0]))
    put('boxer', 'fa', over(contact(fa, c[..., 3], sigma=4, k=0.3), c), ax, ay, False)
    # pięść: oś nadgarstek-kostki w dół
    fist = s.copy()
    fist[..., 3] *= poly(s.shape, BOX_FIST, 1.0)
    hb = load_base['hand']
    Wh, Hh = 150, 170
    hx, hy = 75, 34
    wv = np.array(BOX_KNUCK) - np.array(BOX_WRIST)
    k = 0.98
    ang = np.pi / 2 - np.arctan2(wv[1], wv[0])
    ca, sa = np.cos(ang) * k, np.sin(ang) * k
    A = np.array([[ca, -sa], [sa, ca]])
    tr = np.array([hx, hy]) - A @ np.array(BOX_WRIST)
    pm = fist.copy()
    pm[..., :3] *= pm[..., 3:4]
    h = np.clip(cv2.warpAffine(pm, np.hstack([A, tr[:, None]]).astype(np.float32), (Wh, Hh), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    h = np.dstack([np.clip(h[..., :3] / np.maximum(h[..., 3:4], 1e-4), 0, 1), h[..., 3]])
    put('boxer', 'hand', h, hx, hy, False)


# ----------------------------------------------------------------------------------------------------------------- sailor
def sailor(t):
    torso, tm = t['torso']
    skirt, sm = t['skirt']
    src = sprite('role_sail', mirror=True)
    Hs, Ws = src.shape[:2]
    mir = lambda p: (Ws - 1 - p[0], p[1])  # noqa: E731
    leather = src.copy()
    mask = np.maximum(poly(src.shape, [mir(p) for p in SAIL_STRAP], 1.0), poly(src.shape, [mir(p) for p in SAIL_BAG], 1.0))
    # krem z wycinka odpada, zostaje skóra torby i pasa
    _, _, _, sat = cm.hsv_parts(src[..., :3])
    lm = cv2.GaussianBlur((sat > 0.27).astype(np.float32), (0, 0), 1.0)
    leather[..., 3] *= mask * cm.smooth(0.2, 0.6, lm)
    # pas: od karku po skosie na biodro (punkty w układzie tułowia)
    p0 = np.array(mir(sl((1485, 40))))
    p1 = np.array(mir(sl((1745, 515))))
    q0 = np.array([tm['ax'] + 46, tm['ay'] - 262])
    q1 = np.array([tm['ax'] - 52, tm['ay'] + 2])
    v, u = p1 - p0, q1 - q0
    k = np.linalg.norm(u) / np.linalg.norm(v)
    ang = np.arctan2(u[1], u[0]) - np.arctan2(v[1], v[0])
    ca, sa = np.cos(ang) * k, np.sin(ang) * k
    A = np.array([[ca, -sa], [sa, ca]])
    tr = q0 - A @ p0
    pm = leather.copy()
    pm[..., :3] *= pm[..., 3:4]
    M = np.hstack([A, tr[:, None]]).astype(np.float32)
    H, W = torso.shape[:2]
    a1 = np.clip(cv2.warpAffine(pm, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    a1 = np.dstack([np.clip(a1[..., :3] / np.maximum(a1[..., 3:4], 1e-4), 0, 1), a1[..., 3]])
    a1[..., 3] *= torso[..., 3]
    tor = over(contact(torso, a1[..., 3], sigma=4, k=0.3), a1)
    put('sailor', 'torso', protect(tor, a1[..., 3]), tm['ax'], tm['ay'], True)
    # torba: ten sam układ przesunięty na obrazek spódnicy
    dx = sm['ax'] - tm['ax']
    dy = sm['ay'] - hip_drop(sm) - tm['ay']
    sk = pad(skirt, l=30, b=10)
    M2 = M.copy()
    M2[0, 2] += dx + 30
    M2[1, 2] += dy
    a2 = np.clip(cv2.warpAffine(pm, M2, (sk.shape[1], sk.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)
    a2 = np.dstack([np.clip(a2[..., :3] / np.maximum(a2[..., 3:4], 1e-4), 0, 1), a2[..., 3]])
    s2 = over(contact(sk, a2[..., 3], sigma=6, k=0.34), a2)
    put('sailor', 'skirt', protect(s2, a2[..., 3]), sm['ax'] + 30, sm['ay'], True)
    # kapelusz: część hat, staw = punkt na głowie (osadzenie w rig.js zgłoszone w raporcie)
    hat = sprite('role_sail')
    hat[..., 3] *= poly(hat.shape, SAIL_HAT, 1.2)
    put('sailor', 'hat', hat, 225.0, 140.0, False)


def preview(out):
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    keys = [('smith', 'torso'), ('smith', 'skirt'), ('sailor', 'torso'), ('sailor', 'skirt'), ('boxer', 'skirt')]
    W, H = 330, 380
    for team in TEAMS:
        row = Image.new('RGBA', (W * (len(keys) + 2), H), (96, 112, 92, 255))
        for i, (s, k) in enumerate(keys):
            p = written[s][k]
            img = cm.rgba(RIG / p['f'])
            d = cm.dye_preview(img, team)
            row.alpha_composite(Image.fromarray((np.clip(d, 0, 1) * 255).astype(np.uint8), 'RGBA'), (W * i + 6, 4))
        for i, (s, k) in enumerate([('boxer', 'torso'), ('boxer', 'hand')]):
            row.alpha_composite(Image.open(RIG / written[s][k]['f']).convert('RGBA'), (W * (len(keys) + i) + 6, 4))
        row.convert('RGB').save(out / f'py_{team[1:]}.png')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview')
    args = ap.parse_args()
    sets = load_sets()
    load_base = sets['base']
    load_bones = json.loads(subprocess.check_output(['node', '-e', f"global.window={{}};require({json.dumps(str(RIG / 'parts-data.js'))});console.log(JSON.stringify(window.AT_RIG_PARTS.bones))"]))
    t = tunic(sets)
    smith(t)
    boxer(t)
    sailor(t)
    write_sets()
    if args.preview:
        preview(args.preview)
    print(json.dumps({s: {k: [v['w'], v['h'], v['ax'], v['ay']] for k, v in e.items()} for s, e in written.items()}))
