#!/usr/bin/env python3
# Antyk: malowane części lalki z arkuszy gpt-image-2 (zielone tło), na wzór Aten (tools/rig/cut.py, costume_*.py).
# Arkusz powstaje z części Aten (parts/base/*.webp) rozłożonych na zielonym tle w znanych miejscach (layout *.json),
# malarz przemalowuje je na Spartanina w tych samych obrysach. Tu: wycięcie z tła (klucz zieleni), dopasowanie do
# obrysu źródła (staw zostaje tam, gdzie był), skala do kości Antyku, warianty skóry i dalszej strony, zapis webp
# do public/themes/antyk/rig/parts/sprites/ i bloku danych w public/themes/antyk/rig/parts/base.js (AkRig.sprites).
# Źródła (arkusze) w tools/rig/src-antyk/. Uruchomienie: python3 -I tools/rig/costume_antyk.py [katalog podglądu]
import json
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools/rig/src-antyk')
AT = os.path.join(ROOT, 'public/themes/ateny/rig')
OUT = os.path.join(ROOT, 'public/themes/antyk/rig/parts/sprites')
BASE_JS = os.path.join(ROOT, 'public/themes/antyk/rig/parts/base.js')
PX = 20.0      # px na u Antyku w plikach wynikowych (MAX_ZOOM przy DPR 2 to ok. 14 px/u)
AT_PX = 29.0   # px na u Aten w parts/base
SKIN_FIX = (1.0, 1.1, 1.26)  # skóra malunku → odcień twarzy Antyku (mniej pomarańczu)
SW = 0.86      # szerokość: u Aten → u Antyku (lalka Antyku jest ok. 0,86 lalki Aten)


def rgba(p):
    return np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255


def save(arr, path, q=88):
    a = (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(path, 'WEBP', quality=q, alpha_quality=90, method=6)


def shifts(m):
    return [np.roll(m, 1, 0), np.roll(m, -1, 0), np.roll(m, 1, 1), np.roll(m, -1, 1)]


def key_green(img, bg=(0.015, 0.968, 0.043)):
    """Alfa z zielonego tła i odmieszanie zieleni z półprzezroczystego brzegu (C = a·F + (1 − a)·tło)."""
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    d = g - np.maximum(r, b)          # tło ~0,93, skóra/brąz/skóra buta < 0
    a = np.clip(1 - (d - 0.08) / 0.55, 0, 1)
    G = np.array(bg, np.float32)
    rgb = (img[..., :3] - (1 - a[..., None]) * G) / np.maximum(a[..., None], 0.05)
    rgb = np.clip(rgb, 0, 1)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 0.01)
    # brzeg o 1 px do środka (resztki tła) i miękko
    solid = a > 0.5
    core = solid & np.logical_and.reduce(shifts(solid))
    a = np.where(core, a, a * 0.35)
    return np.dstack([rgb, a])


def label(mask):
    """Etykiety brył 4-spójnych (bez scipy: przebieg wierszami z unią zbiorów)."""
    H, W = mask.shape
    lab = np.zeros((H, W), np.int32)
    parent = [0]

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    nxt = 1
    for y in range(H):
        row = mask[y]
        xs = np.flatnonzero(row)
        if not len(xs):
            continue
        # odcinki w wierszu
        br = np.flatnonzero(np.diff(xs) > 1)
        starts = np.r_[xs[0], xs[br + 1]]
        ends = np.r_[xs[br], xs[-1]] + 1
        for a, b in zip(starts, ends):
            up = np.unique(lab[y - 1, a:b]) if y else np.array([0])
            up = up[up > 0]
            if len(up):
                r = min(find(int(u)) for u in up)
                for u in up:
                    parent[find(int(u))] = r
                lab[y, a:b] = r
            else:
                parent.append(nxt)
                lab[y, a:b] = nxt
                nxt += 1
    roots = np.array([find(i) for i in range(len(parent))], np.int32)
    return roots[lab]


def largest(a, thr=0.5):
    """Tylko największa bryła alfy (bez okruchów sąsiednich części), z brzegiem 2 px."""
    lab = label(a > thr)
    ids, cnt = np.unique(lab[lab > 0], return_counts=True)
    if len(ids) <= 1:
        return a
    keep = lab == ids[np.argmax(cnt)]
    for _ in range(2):
        keep = keep | np.logical_or.reduce(shifts(keep))
    return a * keep


def align(src_a, out_a, r=14):
    """Przesunięcie (dx, dy), które najlepiej nakłada alfę malunku na alfę źródła (IoU)."""
    best, bd = -1, (0, 0)
    S = src_a > 0.5
    for dy in range(-r, r + 1, 2):
        for dx in range(-r, r + 1, 2):
            O = np.roll(np.roll(out_a > 0.5, -dy, 0), -dx, 1)
            iou = (S & O).sum() / max(1, (S | O).sum())
            if iou > best:
                best, bd = iou, (dx, dy)
    bx, by = bd
    for dy in range(by - 1, by + 2):
        for dx in range(bx - 1, bx + 2):
            O = np.roll(np.roll(out_a > 0.5, -dy, 0), -dx, 1)
            iou = (S & O).sum() / max(1, (S | O).sum())
            if iou > best:
                best, bd = iou, (dx, dy)
    return bd, best


def pieces(sheet, layout, margin=24):
    """Części arkusza: { nazwa: (rgba w układzie źródła × S, IoU) }."""
    lay = json.load(open(os.path.join(SRC, layout)))
    S = lay['S']
    img = key_green(rgba(os.path.join(SRC, sheet)))
    H, W = img.shape[:2]
    out = {}
    for it in lay['items']:
        x, y, w, h = it['x'], it['y'], it['w'], it['h']
        x0, y0, x1, y1 = max(0, x - margin), max(0, y - margin), min(W, x + w + margin), min(H, y + h + margin)
        crop = img[y0:y1, x0:x1].copy()
        crop[..., 3] = largest(crop[..., 3])
        src = rgba(os.path.join(AT, 'parts/base', it['src'] + '.webp'))
        src = np.asarray(Image.fromarray((src * 255).astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS), np.float32) / 255
        sa = np.zeros(crop.shape[:2], np.float32)
        sa[y - y0:y - y0 + h, x - x0:x - x0 + w] = src[..., 3]
        (dx, dy), iou = align(sa, crop[..., 3])
        if it.get('fixed'):  # bosa stopa jest niższa od sandała: zostaje w miejscu (podeszwa na tej samej linii)
            dx, dy = 0, 0
        crop = np.roll(np.roll(crop, -dy, 0), -dx, 1)
        # układ źródła: (0,0) = lewy górny róg części Aten w skali S
        out[it['name']] = dict(img=crop, ox=x - x0, oy=y - y0, S=S, iou=iou, shift=(dx, dy))
    return out


def ateny_parts():
    js = open(os.path.join(AT, 'parts-data.js')).read()
    m = re.search(r'window\.AT_RIG_PARTS = (\{.*\});', js, re.S)
    return json.loads(m.group(1))


def place(p, ax, ay, sl, sw=SW, dx=0.0, dy=0.0):
    """Część w układzie kości Antyku: staw źródła (ax, ay w px Aten) w (0,0); sl skala wzdłuż kości, sw w poprzek.
    dx, dy: dodatkowe przesunięcie w u Antyku. Zwraca (obraz w PX, x, y, w, h w u)."""
    im, S = p['img'], p['S']
    k = AT_PX * S  # px arkusza na u Aten
    # piksele arkusza → u Antyku: x * sw / k, y * sl / k (względem stawu)
    jx, jy = p['ox'] + ax * S, p['oy'] + ay * S
    H, W = im.shape[:2]
    x_u, y_u = -jx * sw / k + dx, -jy * sl / k + dy
    w_u, h_u = W * sw / k, H * sl / k
    ow, oh = max(1, round(w_u * PX)), max(1, round(h_u * PX))
    pm = im.copy()
    pm[..., :3] *= pm[..., 3:4]
    r = np.asarray(Image.fromarray((np.clip(pm, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((ow, oh), Image.LANCZOS), np.float32) / 255
    rgb = r[..., :3] / np.maximum(r[..., 3:4], 1e-4)
    out = np.dstack([np.clip(rgb, 0, 1), r[..., 3]])
    # przycięcie pustych brzegów
    ys, xs = np.where(out[..., 3] > 0.02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    out = out[y0:y1, x0:x1]
    return out, x_u + x0 / PX, y_u + y0 / PX, (x1 - x0) / PX, (y1 - y0) / PX


def far(img, k=0.74, sat=0.86):
    """Dalsza strona: ciemniej i bledziej (jak *_far.webp Aten)."""
    rgb = img[..., :3]
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    rgb = (L[..., None] + (rgb - L[..., None]) * sat) * k
    return np.dstack([rgb, img[..., 3]])


def tone(img, mul):
    """Wariant skóry: mnożnik kanałów (tylko piksele skóry: r > g > b)."""
    rgb = img[..., :3]
    skin = ((rgb[..., 0] > rgb[..., 1]) & (rgb[..., 1] > rgb[..., 2]) & (rgb[..., 0] - rgb[..., 2] > 0.18)).astype(np.float32)
    out = rgb * (1 - skin[..., None]) + np.clip(rgb * np.array(mul, np.float32), 0, 1) * skin[..., None]
    return np.dstack([out, img[..., 3]])


def grade(img, mul, sat=1.0, gamma=1.0):
    rgb = np.clip(img[..., :3], 0, 1) ** gamma
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    rgb = (L[..., None] + (rgb - L[..., None]) * sat) * np.array(mul, np.float32)
    return np.dstack([np.clip(rgb, 0, 1), img[..., 3]])


def main():
    preview = sys.argv[1] if len(sys.argv) > 1 else None
    os.makedirs(OUT, exist_ok=True)
    AP = ateny_parts()
    AB = AP['bones']
    base = AP['sets']['base']
    with open(os.path.join(ROOT, 'public/themes/antyk/rig/skeleton.js')) as fh:
        sk = fh.read()
    num = lambda k: float(re.search(rf'\b{k}: (-?[\d.]+)', sk).group(1))
    KB = {k: num(k) for k in ('ua', 'fa', 'thigh', 'shin', 'ankle', 'hand')}
    P = pieces('limbs-1.webp', 'limbs-1.json')
    data = {}
    report = []

    def emit(name, img, box, skins=True, farv=True):
        x, y, w, h = box
        img = tone(img, SKIN_FIX)
        rec = {'x': round(x, 3), 'y': round(y, 3), 'w': round(w, 3), 'h': round(h, 3)}
        variants = [('', img)]
        if skins:
            variants.append(('2', tone(img, (0.86, 0.82, 0.8))))  # ciemniejsza skóra (SKIN7[1])
        for suf, im in variants:
            f = f'{name}{suf}.webp'
            save(im, os.path.join(OUT, f))
            rec['f' + suf] = f'themes/antyk/rig/parts/sprites/{f}'
            if farv:
                g = f'{name}{suf}_far.webp'
                save(far(im), os.path.join(OUT, g))
                rec['far' + suf] = f'themes/antyk/rig/parts/sprites/{g}'
        data[name] = rec

    # kończyny gołe (zestaw base)
    for name, piece, src, bone_at, bone_ak, extra in [
        ('ua', 'ua', 'ua', AB['ua'], KB['ua'], {}),
        ('fa', 'fa', 'fa', AB['fa'], KB['fa'], {}),
        ('thigh', 'thigh', 'thigh', AB['thigh'], KB['thigh'], {}),
        ('shin', 'shin', 'shin', AB['shin'], KB['shin'], {}),
    ]:
        a = base[src]
        img, *box = place(P[piece], a['ax'], a['ay'], bone_ak / bone_at)
        emit(name, img, box)
        report.append((name, P[piece]['iou'], P[piece]['shift']))
    # dłoń: chwyt Aten (grip) przesunięty na chwyt Antyku (1,1 u od nadgarstka)
    a = base['hand']
    dy = 1.1 - AB['grip'][1] * SW
    img, *box = place(P['hand'], a['ax'], a['ay'], SW, dy=dy)
    emit('hand', img, box)
    report.append(('hand', P['hand']['iou'], P['hand']['shift']))
    # stopa: kostka Aten (2,25 u nad podeszwą) → kostka Antyku (1,1 u)
    a = base['foot']
    dy = KB['ankle'] - AB['ankle'] * SW
    for name, piece, skins in [('foot', 'foot', True), ('bootfoot', 'bootfoot', True)]:
        img, *box = place(P[piece], a['ax'], a['ay'], SW, dy=dy)
        # górny brzeg stopy (cięcie nad kostką) zanika w goleń zamiast twardej kreski
        fh = int(round((-box[1]) * PX * 0.9))  # od góry obrazu do ok. stawu
        if fh > 2:
            ramp = np.clip(np.arange(img.shape[0]) / fh, 0, 1) ** 1.5
            img[..., 3] *= ramp[:, None]
        emit(name, img, box, skins=skins)
        report.append((name, P[piece]['iou'], P[piece]['shift']))
    # goleń z nagolennikiem (brąz przygaszony ku spartańskiemu, wariant wypolerowany) i w bucie
    a = base['shin']
    for name, piece, g in [('greave', 'greave', ((0.86, 0.72, 0.56), 0.68, 1.15)), ('greave2', 'greave', ((0.98, 0.86, 0.68), 0.78, 1.0)), ('boot', 'boot', None)]:
        img, *box = place(P[piece], a['ax'], a['ay'], KB['shin'] / AB['shin'])
        if g:
            # tylko metal (nie skóra kolana i kostki): piksele o przewadze żółci
            rgb = img[..., :3]
            metal = ((rgb[..., 1] > rgb[..., 2] * 1.25) & (rgb[..., 1] > rgb[..., 0] * 0.62)).astype(np.float32)
            gr = grade(img, *g)
            img = np.dstack([img[..., :3] * (1 - metal[..., None]) + gr[..., :3] * metal[..., None], img[..., 3]])
        emit(name, img, box)
        report.append((name, P[piece]['iou'], P[piece]['shift']))

    # hełmy korynckie i grzebienie z włosia (arkusz helm-1: wzorce ze ścieżek sk7, src-antyk/helm-guide.cjs);
    # ramki w bezwzględnych u pozy stojącej (helmetGroup kładzie je w at(P.neck)), grzebień z maską wełny
    lay = json.load(open(os.path.join(SRC, 'helm-1.json')))
    S = lay['S']
    paint = key_green(rgba(os.path.join(SRC, 'helm-1.webp')))
    guide = key_green(rgba(os.path.join(SRC, 'helm-1-guide.webp')))[..., 3]
    H, W = guide.shape
    for it in lay['items']:
        X, Y, w, h = it['px']
        m = 56
        x0, y0, x1, y1 = max(0, X - m), max(0, Y - m), min(W, X + w + m), min(H, Y + h + m)
        crop = paint[y0:y1, x0:x1].copy()
        crop[..., 3] = largest(crop[..., 3])
        (dx, dy), iou = align(guide[y0:y1, x0:x1], crop[..., 3], r=34)
        crop = np.roll(np.roll(crop, -dy, 0), -dx, 1)
        name = it['name']
        crest = name.startswith('crest')
        if not crest:  # brąz zwykłego hełmu przygaszony jak nagolenniki; złoto króla zostaje
            if name == 'helm':
                crop = grade(crop, (0.88, 0.76, 0.6), 0.72, 1.12)
        # px arkusza → u; obraz w PX
        ux, uy = it['u'][0] - (X - x0) / S, it['u'][1] - (Y - y0) / S
        ch, cw = crop.shape[:2]
        ow, oh = max(1, round(cw / S * PX)), max(1, round(ch / S * PX))
        pm = crop.copy()
        pm[..., :3] *= pm[..., 3:4]
        r = np.asarray(Image.fromarray((np.clip(pm, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((ow, oh), Image.LANCZOS), np.float32) / 255
        img = np.dstack([np.clip(r[..., :3] / np.maximum(r[..., 3:4], 1e-4), 0, 1), r[..., 3]])
        ys, xs = np.where(img[..., 3] > 0.02)
        ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        img = img[ya:yb, xa:xb]
        rec = {'x': round(ux + xa / PX, 3), 'y': round(uy + ya / PX, 3), 'w': round((xb - xa) / PX, 3), 'h': round((yb - ya) / PX, 3)}
        f = f'{name}.webp'
        save(img, os.path.join(OUT, f))
        rec['f'] = f'themes/antyk/rig/parts/sprites/{f}'
        if crest:  # wełna drużyny: szare włosie (bez uchwytu z brązu)
            rgb = img[..., :3]
            sat = rgb.max(2) - rgb.min(2)
            mk = np.clip((0.2 - sat) / 0.08, 0, 1) * (img[..., 3] > 0.02)
            mm = np.dstack([np.ones_like(mk), np.ones_like(mk), np.ones_like(mk), mk])
            save(mm, os.path.join(OUT, f'{name}-m.webp'), q=80)
            rec['m'] = f'themes/antyk/rig/parts/sprites/{name}-m.webp'
        data[name] = rec
        report.append((name, iou, (dx, dy)))

    # blok danych w base.js
    js = open(BASE_JS).read()
    block = ('  // <sprites> generuje tools/rig/costume_antyk.py, nie edytuj ręcznie\n'
             f'  const SPRITES = {json.dumps(data, separators=(",", ":"))};\n'
             '  // </sprites>\n')
    if '// <sprites>' in js:
        js = re.sub(r'  // <sprites>.*?// </sprites>\n', lambda m: block, js, flags=re.S)
    else:
        raise SystemExit('brak znacznika // <sprites> w base.js')
    open(BASE_JS, 'w').write(js)
    for r in report:
        print(f'{r[0]:10s} IoU {r[1]:.3f} przesunięcie {r[2]}')
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'{len(os.listdir(OUT))} plików, {tot / 1024:.0f} kB')
    if preview:
        os.makedirs(preview, exist_ok=True)
        ims = [rgba(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT)) if not f.endswith('_far.webp')]
        Wt = sum(i.shape[1] + 8 for i in ims)
        Ht = max(i.shape[0] for i in ims)
        c = np.zeros((Ht, Wt, 4), np.float32)
        c[..., :3] = (0.64, 0.65, 0.36)
        c[..., 3] = 1
        x = 0
        for i in ims:
            h, w = i.shape[:2]
            a = i[..., 3:4]
            c[:h, x:x + w, :3] = i[..., :3] * a + c[:h, x:x + w, :3] * (1 - a)
            x += w + 8
        save(c, os.path.join(preview, 'sprites.webp'))


if __name__ == '__main__':
    main()
