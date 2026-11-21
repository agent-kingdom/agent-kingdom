#!/usr/bin/env python3
"""Cięcie pomalowanych arkuszy na części lalki (para do tools/rig/paint/bake.cjs):
    python3 tools/rig/paint/cut.py <katalog wypieku> <styl> <public> [--check] [--mask] [--key] [--px 13] [--rim]
--key (Antyk): malunek na zielonym tle, obrys z malunku (cut_key).
--merge: dopisuje części do istniejącego paint-data.js (dopiek brakujących wariantów, bake.cjs --skip).
--mask (Antyk): <klucz>.webp to cała część (wełna drużyny w szarości malarza), <klucz>-m.webp maska wełny (barwi
ją raz na drużynę engine.js na płótnie, bez filtra SVG); --px: px na u zapisanych plików (domyślnie jak wypiek);
białe resztki tła malarza w masce i brzeg sylwetki dostają barwę z wnętrza (bez białych obwódek).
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


def bleed(paint, known, inside, n):
    """Barwa z sąsiadów dla pikseli inside bez znanej barwy (n przejść po 1 px)."""
    col = paint * known[..., None]
    ok = known.copy()
    for _ in range(n):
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
    m = inside & ~known & ok
    out[m] = col[m]
    return out


def fg_of(rgb):
    """Malunek bez białego tła malarza (0..1)."""
    d = 255 - rgb.min(axis=2)
    ch = rgb.max(axis=2) - rgb.min(axis=2)
    return np.clip(np.maximum(d - 14, ch - 10) / 20, 0, 1)


def align(sheet_fg, box, a, margin):
    """Malarz przesuwa i skaluje części: szukamy skali s i przesunięcia (dx, dy), przy których malunek pokrywa maskę
    wektorową (korelacja przez FFT). Zwraca (s, dx, dy) dla mapy: punkt q wektora → c + s·(q − c) + d na arkuszu."""
    X, Y, W, H = box
    Hs, Ws = sheet_fg.shape
    x0, y0 = max(0, X - margin), max(0, Y - margin)
    x1, y1 = min(Ws, X + W + margin), min(Hs, Y + H + margin)
    reg = sheet_fg[y0:y1, x0:x1]
    am = (a > 0.5).astype(np.float32)
    best = (-1e9, 1.0, 0, 0)
    cx, cy = W / 2, H / 2
    for sc in np.arange(0.95, 1.051, 0.01):
        w2, h2 = max(1, round(W * sc)), max(1, round(H * sc))
        t = np.asarray(Image.fromarray((am * 255).astype(np.uint8)).resize((w2, h2), Image.BILINEAR)).astype(np.float32) / 255
        t = t - t.mean()
        P = np.zeros_like(reg)
        if t.shape[0] > reg.shape[0] or t.shape[1] > reg.shape[1]:
            continue
        P[:h2, :w2] = t
        R = reg - reg.mean()
        corr = np.real(np.fft.ifft2(np.fft.fft2(R) * np.conj(np.fft.fft2(P))))
        corr = corr[: reg.shape[0] - h2 + 1, : reg.shape[1] - w2 + 1]
        j = np.unravel_index(np.argmax(corr), corr.shape)
        # ocena: IoU maski i malunku w ramce maski z zapasem 6 px (sama korelacja woli większą skalę)
        Tm = np.asarray(Image.fromarray((am * 255).astype(np.uint8)).resize((w2, h2), Image.BILINEAR)) > 127
        ya, xa = max(0, j[0] - 6), max(0, j[1] - 6)
        yb, xb = min(reg.shape[0], j[0] + h2 + 6), min(reg.shape[1], j[1] + w2 + 6)
        Fw = reg[ya:yb, xa:xb] > 0.5
        Tw = np.zeros_like(Fw)
        Tw[j[0] - ya:j[0] - ya + h2, j[1] - xa:j[1] - xa + w2] = Tm[:Tw.shape[0] - (j[0] - ya), :Tw.shape[1] - (j[1] - xa)]
        v = (Fw & Tw).sum() / max(1, (Fw | Tw).sum())
        if v > best[0]:
            # lewy górny róg przeskalowanej maski na arkuszu: x0 + j[1]; środek: + w2/2
            dx = x0 + j[1] + w2 / 2 - (X + cx)
            dy = y0 + j[0] + h2 / 2 - (Y + cy)
            best = (v, sc, dx, dy)
    return best[1:]


def align_sheet(sheet, alpha):
    """Cały arkusz: malarz zwykle przeskalowuje i przesuwa kadr. Szukamy skali (osobno x i y) i przesunięcia
    malunku względem masek wektora na zmniejszonych obrazach; wynik to arkusz malunku w układzie wektora."""
    W, H = sheet.size
    q = 4
    fg = fg_of(np.asarray(sheet.resize((W // q, H // q), Image.BILINEAR)).astype(np.float32))
    am = np.asarray(Image.fromarray((alpha > 0.5).astype(np.uint8) * 255).resize((W // q, H // q), Image.BILINEAR)).astype(np.float32) / 255
    best = (-1e9, 1, 1, 0, 0)
    F = np.fft.fft2(fg - fg.mean())
    def score(sx, sy):
        # maska przeskalowana (sx, sy) wokół (0,0) i korelacja z malunkiem
        w2, h2 = round(am.shape[1] * sx), round(am.shape[0] * sy)
        t = np.asarray(Image.fromarray((am * 255).astype(np.uint8)).resize((w2, h2), Image.BILINEAR)).astype(np.float32) / 255
        P = np.zeros_like(fg)
        P[:min(h2, fg.shape[0]), :min(w2, fg.shape[1])] = t[:fg.shape[0], :fg.shape[1]] - t.mean()
        c = np.real(np.fft.ifft2(F * np.conj(np.fft.fft2(P))))
        j = np.unravel_index(np.argmax(c), c.shape)
        dy = j[0] if j[0] < fg.shape[0] / 2 else j[0] - fg.shape[0]
        dx = j[1] if j[1] < fg.shape[1] / 2 else j[1] - fg.shape[1]
        return c[j], dx * q, dy * q
    for sc in np.arange(0.86, 1.141, 0.01):
        v, dx, dy = score(sc, sc)
        if v > best[0]:
            best = (v, sc, sc, dx, dy)
    s0 = best[1]
    for sx in np.arange(s0 - 0.03, s0 + 0.031, 0.01):
        for sy in np.arange(s0 - 0.03, s0 + 0.031, 0.01):
            v, dx, dy = score(sx, sy)
            if v > best[0]:
                best = (v, sx, sy, dx, dy)
    _, sx, sy, dx, dy = best
    # punkt q wektora → (sx·qx + dx, sy·qy + dy) na malunku
    warped = sheet.transform((W, H), Image.AFFINE, (sx, 0, dx, 0, sy, dy), Image.BICUBIC, fillcolor=(255, 255, 255))
    return warped, (round(float(sx), 3), round(float(sy), 3), int(dx), int(dy))


def cut_mask(bake, skin, pub, px_out, merge=False, rim=False):
    """Wariant --mask: część w całości + maska wełny, przeskalowane do px_out px na u."""
    lay = json.load(open(os.path.join(bake, 'layout.json')))
    W, H = lay.get('w', lay['size']), lay.get('h', lay['size'])
    out_dir = os.path.join(pub, 'themes', skin, 'rig', 'paint')
    os.makedirs(out_dir, exist_ok=True)
    data_js = os.path.join(pub, 'themes', skin, 'rig', 'paint-data.js')
    items = {}
    if merge and os.path.exists(data_js):
        txt = open(data_js).read()
        items = json.loads(txt[txt.index('= {') + 2:txt.rindex(';')])['items']
    fixed = 0
    report = []
    for sh in lay['sheets']:
        i = sh['i']
        src = os.path.join(bake, f'sheet-{i}-p.png')
        if not os.path.exists(src):
            print(f'brak {src}, pomijam arkusz {i}')
            continue
        alpha = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-a.png')).convert('RGBA'))[..., 3].astype(np.float32) / 255
        sheet, gl = align_sheet(Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS), alpha)
        report.append((f'sheet-{i}', *gl))
        # sheet-i-pick.json {klucz: przyrostek}: część z innej wersji malunku (sheet-i-<przyrostek>.png), gdy nowa jest gorsza
        alt = {}
        pick_f = os.path.join(bake, f'sheet-{i}-pick.json')
        pick = json.load(open(pick_f)) if os.path.exists(pick_f) else {}
        for suf in set(pick.values()):
            im = align_sheet(Image.open(os.path.join(bake, f'sheet-{i}-{suf}.png')).convert('RGB').resize((W, H), Image.LANCZOS), alpha)[0]
            alt[suf] = (im, fg_of(np.asarray(im).astype(np.float32)))
        main_sheet, main_fg = sheet, fg_of(np.asarray(sheet).astype(np.float32))
        vec = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}.png')).convert('RGB')).astype(np.float32)
        m = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-m.png')).convert('RGBA')).astype(np.int16)
        g = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-g.png')).convert('RGBA')).astype(np.int16)
        dye = ((np.abs(m[..., :3] - g[..., :3]).max(axis=2) > 60) & (alpha > 0)).astype(np.float32)
        for it in sh['items']:
            X, Y, w, h = it['px']
            # ramka z zapasem 4 px (rozlanie barwy za brzeg, żeby skalowanie nie wciągało tła)
            E = 4
            bx = (X - E, Y - E, w + 2 * E, h + 2 * E)
            sl = (slice(Y - E, Y + h + E), slice(X - E, X + w + E))
            a = np.zeros((h + 2 * E, w + 2 * E), np.float32)
            a_src = alpha[max(0, Y - E):Y + h + E, max(0, X - E):X + w + E]
            a[:a_src.shape[0], :a_src.shape[1]] = a_src
            if (a > .5).sum() < 3:
                continue
            sheet, sfg = alt.get(pick.get(it['key']), (main_sheet, main_fg))
            sc, dx, dy = align(sfg, bx, a, 14)
            # próbkowanie malunku w układzie wektora: q → c + s·(q − c) + d
            cx, cy = bx[0] + bx[2] / 2, bx[1] + bx[3] / 2
            ox = cx + dx - sc * cx
            oy = cy + dy - sc * cy
            crop = sheet.transform((bx[2], bx[3]), Image.AFFINE, (sc, 0, ox + sc * bx[0], 0, sc, oy + sc * bx[1]), Image.BICUBIC)
            rgb = np.asarray(crop).astype(np.float32)
            v = np.zeros_like(rgb)
            vs = vec[max(0, Y - E):Y + h + E, max(0, X - E):X + w + E]
            v[:vs.shape[0], :vs.shape[1]] = vs
            dm = np.zeros_like(a)
            ds = dye[max(0, Y - E):Y + h + E, max(0, X - E):X + w + E]
            dm[:ds.shape[0], :ds.shape[1]] = ds
            report.append((it['key'], round(float(sc), 2), round(float(dx), 1), round(float(dy), 1)))
            inside = a > 0.02
            core = inside.copy()
            for _ in range(3):
                core = core & np.logical_and.reduce(shifts(core))
            band = inside.copy()
            for _ in range(6):
                band = band & np.logical_and.reduce(shifts(band))
            # resztki tła malarza w sylwetce (w wełnie tylko przy brzegu: jasne światła na szarym suknie zostają)
            white = (rgb.min(axis=2) > 228) & (rgb.max(axis=2) - rgb.min(axis=2) < 18) & (v.min(axis=2) < 215)
            white = white & inside & ((dm < 0.5) | ~band)
            # przy brzegu (6 px) także półbiel: mieszanina malunku z tłem przy zwężonym kształcie
            white = white | (inside & ~band & (fg_of(rgb) < 0.8))
            # szersza smuga tła przy brzegu (malunek przesunięty o kilka px): w paśmie 10 px piksele wyraźnie jaśniejsze
            # i bledsze od wnętrza części
            deep = inside.copy()
            for _ in range(10):
                deep = deep & np.logical_and.reduce(shifts(deep))
            if deep.sum() > 30:
                L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
                ch = rgb.max(axis=2) - rgb.min(axis=2)
                lim = np.percentile(L[deep], 85) + 12
                white = white | (inside & ~deep & (L > lim) & (ch < np.percentile(ch[deep], 50) + 6))
            fixed += int(white.sum())
            rgb = bleed(rgb, core & ~white, inside, 60)
            grow = inside.copy()
            for _ in range(E):
                grow = grow | np.logical_or.reduce(shifts(grow))
            rgb = bleed(rgb, inside, grow, E)
            x, y, uw, uh = it['u']
            k = (w / uw) if uw else 1
            ux, uy, uw2, uh2 = x - E / k, y - E / k, uw + 2 * E / k, uh + 2 * E / k
            ow, oh = max(1, round(uw2 * px_out)), max(1, round(uh2 * px_out))
            wool = (dm * inside).sum() > 20
            if rim and wool:
                # --rim: brzeg alfy sukna zwężony o 1 px (bez jasnej obwódki tła malarza)
                a = np.where(inside & ~erode(inside, 1), a * 0.3, a)
            rgba = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
            key = it['key']
            Image.fromarray(rgba, 'RGBA').resize((ow, oh), Image.LANCZOS).save(os.path.join(out_dir, f'{key}.webp'), quality=86, method=6)
            rec = {'f': f'themes/{skin}/rig/paint/{key}.webp', 'x': round(ux, 4), 'y': round(uy, 4), 'w': round(uw2, 4), 'h': round(uh2, 4)}
            dm = dm * inside
            # obrys wełny w wektorze (ciemny brzeg) nie wchodzi do maski: rozlanie 3 px do środka na mało nasycone piksele
            sat = rgb.max(axis=2) - rgb.min(axis=2)
            for _ in range(3):
                dm = np.where(inside & (sat < 45), np.maximum(dm, np.maximum.reduce(shifts(dm))), dm)
            if rim and wool:
                # --rim: szare i jasne piksele obrysu sukna w paśmie 4 px przy brzegu też barwione
                edge = inside & ~erode(inside, 4)
                dm = np.where(edge & (sat < 70) & dilate(dm > 0.5, 4), np.maximum(dm, 1.0), dm)
            # maska wełny rozlana za brzeg sylwetki (alfa i tak 0): bez szarej obwódki niebarwionego malunku na brzegu
            for _ in range(E):
                dm = np.where(inside, dm, np.maximum(dm, np.maximum.reduce(shifts(dm))))
            if dm.sum() > 20:
                mk = np.dstack([np.full_like(dm, 255), np.full_like(dm, 255), np.full_like(dm, 255), dm * 255]).astype(np.uint8)
                Image.fromarray(mk, 'RGBA').resize((ow, oh), Image.BOX).save(os.path.join(out_dir, f'{key}-m.webp'), quality=80, method=6)
                rec['m'] = f'themes/{skin}/rig/paint/{key}-m.webp'
            items[key] = rec
        print(f'arkusz {i}: {len(sh["items"])} części')
    with open(os.path.join(bake, 'align.json'), 'w') as fh:
        json.dump(report, fh)
    with open(data_js, 'w') as fh:
        fh.write("'use strict';\n// Malowane części lalki (tools/rig/paint/cut.py --mask) — plik generowany.\n")
        fh.write('window.KIS_PAINT = window.KIS_PAINT || {};\n')
        fh.write(f"window.KIS_PAINT['{skin}'] = {json.dumps({'items': items, 'px': px_out}, separators=(',', ':'))};\n")
    print(f'części: {len(items)} → {out_dir} (białe piksele tła w sylwetkach poprawione: {fixed})')


def key_green(rgb):
    """Malunek na zielonym tle (#00ff00): alfa z przewagi zieleni i odmieszanie tła z półprzezroczystego brzegu."""
    H, W = rgb.shape[:2]
    edge = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    edge = edge[(edge[:, 1] - np.maximum(edge[:, 0], edge[:, 2])) > 120]
    bg = np.median(edge, axis=0) if len(edge) else np.array([4, 247, 11], np.float32)
    d = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
    span = max(60.0, float(bg[1] - max(bg[0], bg[2])))
    a = np.clip(1 - (d - 0.08 * span) / (0.6 * span), 0, 1)
    out = (rgb - (1 - a[..., None]) * bg) / np.maximum(a[..., None], 0.05)
    out = np.clip(out, 0, 255)
    out[..., 1] = np.minimum(out[..., 1], np.maximum(out[..., 0], out[..., 2]) * 1.02 + 2)
    return out, a


def dilate(m, n):
    for _ in range(n):
        m = m | np.logical_or.reduce(shifts(m))
    return m


def erode(m, n):
    for _ in range(n):
        m = m & np.logical_and.reduce(shifts(m))
    return m


def align_key(paint, alpha):
    """Cały arkusz na zielonym tle: skala i przesunięcie malunku względem alfy wektora (korelacja FFT na 1/4)."""
    H, W = alpha.shape
    q = 4
    _, pa = key_green(np.asarray(Image.fromarray(paint.astype(np.uint8)).resize((W // q, H // q), Image.BILINEAR)).astype(np.float32))
    am = np.asarray(Image.fromarray((alpha > 0.5).astype(np.uint8) * 255).resize((W // q, H // q), Image.BILINEAR)).astype(np.float32) / 255
    F = np.fft.fft2(pa - pa.mean())
    best = (-1e9, 1.0, 1.0, 0, 0)

    def score(sx, sy):
        w2, h2 = round(am.shape[1] * sx), round(am.shape[0] * sy)
        t = np.asarray(Image.fromarray((am * 255).astype(np.uint8)).resize((w2, h2), Image.BILINEAR)).astype(np.float32) / 255
        P = np.zeros_like(pa)
        P[:min(h2, pa.shape[0]), :min(w2, pa.shape[1])] = t[:pa.shape[0], :pa.shape[1]] - t.mean()
        c = np.real(np.fft.ifft2(F * np.conj(np.fft.fft2(P))))
        # przesunięcie najwyżej 64 px (siatka jednakowych części dawała skok o całą kolumnę)
        lim = 64 // q
        c[lim + 1:c.shape[0] - lim, :] = -np.inf
        c[:, lim + 1:c.shape[1] - lim] = -np.inf
        j = np.unravel_index(np.argmax(c), c.shape)
        dy = j[0] if j[0] < pa.shape[0] / 2 else j[0] - pa.shape[0]
        dx = j[1] if j[1] < pa.shape[1] / 2 else j[1] - pa.shape[1]
        return c[j], dx * q, dy * q
    for sc in np.arange(0.92, 1.081, 0.01):
        v, dx, dy = score(sc, sc)
        if v > best[0]:
            best = (v, sc, sc, dx, dy)
    s0 = best[1]
    for sx in np.arange(s0 - 0.02, s0 + 0.021, 0.01):
        for sy in np.arange(s0 - 0.02, s0 + 0.021, 0.01):
            v, dx, dy = score(sx, sy)
            if v > best[0]:
                best = (v, sx, sy, dx, dy)
    _, sx, sy, dx, dy = best
    im = Image.fromarray(paint.astype(np.uint8)).transform((W, H), Image.AFFINE, (sx, 0, dx, 0, sy, dy), Image.BICUBIC, fillcolor=(4, 247, 11))
    return np.asarray(im).astype(np.float32), (round(float(sx), 3), round(float(sy), 3), int(dx), int(dy))


def cut_key(bake, skin, pub, px_out, merge=False, grow=6, bronze=False, rim=False):
    """Wariant --key (Antyk): malarz dostał arkusz na zielonym tle (sheet-i-p.png) i mógł zmiękczyć obrys. Alfa części
    to malunek wycięty z zieleni, najwyżej grow px poza sylwetkę wektora i nie mniej niż jej rdzeń, więc staw i zakładki
    zostają; maska wełny to wełna wektora rozlana na szare piksele malunku (bez szarej obwódki na brzegu).
    Część, którą malarz zmienił w inną rzecz (dużo malunku poza sylwetką albo inna jasność), zostaje starym malunkiem."""
    lay = json.load(open(os.path.join(bake, 'layout.json')))
    W, H = lay.get('w', lay['size']), lay.get('h', lay['size'])
    out_dir = os.path.join(pub, 'themes', skin, 'rig', 'paint')
    os.makedirs(out_dir, exist_ok=True)
    data_js = os.path.join(pub, 'themes', skin, 'rig', 'paint-data.js')
    items = {}
    if merge and os.path.exists(data_js):
        txt = open(data_js).read()
        items = json.loads(txt[txt.index('= {') + 2:txt.rindex(';')])['items']
    rep = {'ok': 0, 'odrzucone': []}
    for sh in lay['sheets']:
        i = sh['i']
        src = os.path.join(bake, f'sheet-{i}-p.png')
        if not os.path.exists(src):
            continue
        paint = np.asarray(Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)
        alpha = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-a.png')).convert('RGBA'))[..., 3].astype(np.float32) / 255
        paint, gl = align_key(paint, alpha)
        print(f'arkusz {i}: skala/przesunięcie malunku {gl}')
        prgb, pa = key_green(paint)
        vec = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-a.png')).convert('RGBA'))[..., :3].astype(np.float32)
        m = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-m.png')).convert('RGBA')).astype(np.int16)
        g = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}-g.png')).convert('RGBA')).astype(np.int16)
        dye = (np.abs(m[..., :3] - g[..., :3]).max(axis=2) > 60) & (alpha > 0)
        M = 16
        for it in sh['items']:
            X, Y, w, h = it['px']
            x0, y0, x1, y1 = max(0, X - M), max(0, Y - M), min(W, X + w + M), min(H, Y + h + M)
            va, vr, dm = alpha[y0:y1, x0:x1], vec[y0:y1, x0:x1], dye[y0:y1, x0:x1]
            if (va > .5).sum() < 3:
                continue
            V = va > 0.5
            # przesunięcie malunku (malarz przesuwa części o kilka px)
            best, bd = -1, (0, 0)

            def scan(rng, c0=(0, 0)):
                nonlocal best, bd
                for dy in rng:
                    for dx in rng:
                        yy0, xx0 = y0 + c0[1] + dy, x0 + c0[0] + dx
                        if yy0 < 0 or xx0 < 0 or yy0 + V.shape[0] > H or xx0 + V.shape[1] > W:
                            continue
                        K = pa[yy0:yy0 + V.shape[0], xx0:xx0 + V.shape[1]] > 0.5
                        v = (K & V).sum() / max(1, (K | V).sum())
                        if v > best:
                            best, bd = v, (c0[0] + dx, c0[1] + dy)
            scan(range(-6, 7))
            if best < 0.6:  # część daleko od miejsca (arkusz z kilkoma częściami): szerzej, potem dokładnie
                scan(range(-40, 41, 3))
                scan(range(-2, 3), bd)
            dx, dy = bd
            ka = pa[y0 + dy:y1 + dy, x0 + dx:x1 + dx].copy()
            kr = prgb[y0 + dy:y1 + dy, x0 + dx:x1 + dx].copy()
            allowed = dilate(va > 0.3, grow + (4 if it.get('part') in ('head', 'hat') else 0))
            out_frac = ((ka > 0.5) & ~allowed).sum() / max(1, (ka > 0.5).sum())
            core = erode(V, 3)
            Lp = kr @ np.array([0.299, 0.587, 0.114], np.float32)
            Lv = vr @ np.array([0.299, 0.587, 0.114], np.float32)
            nd = core & ~dm
            ldiff = float(np.abs(Lp[nd] - Lv[nd]).mean()) if nd.sum() > 20 else 0.0
            head = it.get('part') in ('head', 'hat')  # włosy i broda mogą urosnąć bardziej niż sukno
            if best < (0.55 if head else 0.72) or out_frac > (0.22 if head else 0.10) or (ldiff > 62 and best < 0.9):
                rep['odrzucone'].append((it['key'], it.get('group', ''), it.get('part', ''), round(float(best), 2), round(float(out_frac), 2), round(ldiff)))
                continue
            a = ka * allowed
            a = np.maximum(a, core.astype(np.float32))
            known = ka > 0.6
            inside = a > 0.02
            kr = bleed(kr, known, inside, 12)
            if bronze and it.get('part') in ('torso', 'torsoF'):
                # goła pierś i bark: malarz trzyma jasną skórę wektora; przyciemnienie ku opaleniźnie malowanych kończyn
                r_ = kr[..., 0] + 1
                sk = (kr[..., 0] > kr[..., 1]) & (kr[..., 1] > kr[..., 2]) & ((kr[..., 0] - kr[..., 2]) / r_ > 0.22) & (kr[..., 1] / r_ < 0.82)
                L = kr @ np.array([0.299, 0.587, 0.114], np.float32)
                f = np.where(sk & (L > 128), (128 / np.maximum(L, 1)) ** 0.75, 1.0)
                kr = kr * f[..., None] * np.where(sk & (L > 128), 1, 1)[..., None]
                kr[..., 2] = np.where(sk & (L > 128), kr[..., 2] * 0.92, kr[..., 2])
            if bronze and 'royal' not in it.get('group', ''):
                # malarz robi z brązu żółte złoto: przygaszenie ku ciepłemu brązowi hełmów i nagolenników (złoto króla zostaje)
                r_, g_, b_ = kr[..., 0] + 1, kr[..., 1], kr[..., 2]
                mx, mn = kr.max(axis=2), kr.min(axis=2)
                metal = (g_ / r_ > 0.68) & (g_ / r_ < 1.02) & (b_ / r_ < 0.6) & (mx - mn > 0.3 * mx) & (mx > 60)
                L = (kr @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
                gr = ((np.clip(kr / 255, 0, 1) ** 1.12) * 255)
                Lg = (gr @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
                gr = (Lg + (gr - Lg) * 0.74) * np.array([0.9, 0.78, 0.62], np.float32)
                kr = np.where(metal[..., None], gr, kr)
            # maska wełny: wełna wektora i szare piksele malunku tuż przy niej
            sat = kr.max(axis=2) - kr.min(axis=2)
            dmk = dm | (dilate(dm, 6) & (sat < 34))
            dmk = dmk & inside
            if rim and dm.sum() > 20:
                # --rim: wełna aż do brzegu sylwetki (szare i jasne piksele obrysu w paśmie 4 px też barwione) i brzeg
                # alfy zwężony o 1 px: bez szarej albo białej obwódki sukna
                edge = inside & ~erode(inside, 4)
                dmk = dmk | (dilate(dmk, 4) & edge & (sat < 70))
                a = np.where(inside & ~erode(inside, 1), a * 0.3, a)
            dmf = dmk.astype(np.float32)
            # miękko na brzegu wełny (bez schodków po skalowaniu)
            dmf = np.maximum(dmf, 0.5 * (dilate(dmk, 1) & inside & (sat < 46)))
            # ramka w u: px tej części (skala wypieku) → u
            ux, uy, uw, uh = it['u']
            k = w / uw if uw else 1
            ys, xs = np.where(a > 0.02)
            ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            a, kr, dmf = a[ya:yb, xa:xb], kr[ya:yb, xa:xb], dmf[ya:yb, xa:xb]
            rx, ry = ux + (x0 + xa - X) / k, uy + (y0 + ya - Y) / k
            rw, rh = (xb - xa) / k, (yb - ya) / k
            ow, oh = max(1, round(rw * px_out)), max(1, round(rh * px_out))
            pm = np.dstack([kr * a[..., None], a * 255]).clip(0, 255).astype(np.uint8)
            im = np.asarray(Image.fromarray(pm, 'RGBA').resize((ow, oh), Image.LANCZOS)).astype(np.float32)
            rgb = im[..., :3] / np.maximum(im[..., 3:4] / 255, 1e-3)
            rgba = np.dstack([rgb, im[..., 3]]).clip(0, 255).astype(np.uint8)
            key = it['key']
            Image.fromarray(rgba, 'RGBA').save(os.path.join(out_dir, f'{key}.webp'), quality=88, method=6)
            rec = {'f': f'themes/{skin}/rig/paint/{key}.webp', 'x': round(rx, 4), 'y': round(ry, 4), 'w': round(rw, 4), 'h': round(rh, 4)}
            if dmk.sum() > 20:
                mk = np.dstack([np.full_like(dmf, 255), np.full_like(dmf, 255), np.full_like(dmf, 255), dmf * 255]).astype(np.uint8)
                Image.fromarray(mk, 'RGBA').resize((ow, oh), Image.BOX).save(os.path.join(out_dir, f'{key}-m.webp'), quality=80, method=6)
                rec['m'] = f'themes/{skin}/rig/paint/{key}-m.webp'
            items[key] = rec
            rep['ok'] += 1
    with open(data_js, 'w') as fh:
        fh.write("'use strict';\n// Malowane części lalki (tools/rig/paint/cut.py --mask / --key) — plik generowany.\n")
        fh.write('window.KIS_PAINT = window.KIS_PAINT || {};\n')
        fh.write(f"window.KIS_PAINT['{skin}'] = {json.dumps({'items': items, 'px': px_out}, separators=(',', ':'))};\n")
    print(f"części: {rep['ok']} nowych, razem {len(items)}; odrzucone ({len(rep['odrzucone'])}): {rep['odrzucone']}")


def main():
    bake, skin, pub = sys.argv[1:4]
    if '--prune' in sys.argv[4:]:
        # zostają tylko części z podanych wypieków (layout.json); reszta (kończyny i hełmy malowane dziś rastrem
        # parts/sprites, K.spr) wypada z paint-data.js razem z plikami
        a = sys.argv[4:]
        keep = set()
        for d in [bake] + a[a.index('--prune') + 1].split(','):
            if d:
                keep |= {it['key'] for sh in json.load(open(os.path.join(d, 'layout.json')))['sheets'] for it in sh['items']}
        data_js = os.path.join(pub, 'themes', skin, 'rig', 'paint-data.js')
        txt = open(data_js).read()
        data = json.loads(txt[txt.index('= {') + 2:txt.rindex(';')])
        out_dir = os.path.join(pub, 'themes', skin, 'rig', 'paint')
        drop = [k for k in data['items'] if k not in keep]
        for k in drop:
            for suf in ('', '-m', '-d'):
                f = os.path.join(out_dir, f'{k}{suf}.webp')
                if os.path.exists(f):
                    os.remove(f)
            del data['items'][k]
        used = {os.path.basename(v[f]) for v in data['items'].values() for f in ('f', 'm', 'd') if f in v}
        for f in os.listdir(out_dir):
            if f not in used:
                os.remove(os.path.join(out_dir, f))
        with open(data_js, 'w') as fh:
            fh.write(txt[:txt.index('= {') + 2] + json.dumps(data, separators=(',', ':')) + ';\n')
        print(f'usunięte: {len(drop)}, zostaje {len(data["items"])}')
        return
    if '--key' in sys.argv[4:]:
        a = sys.argv[4:]
        px = float(a[a.index('--px') + 1]) if '--px' in a else 15
        cut_key(bake, skin, pub, px, '--merge' in a, bronze='--bronze' in a, rim='--rim' in a)
        return
    if '--mask' in sys.argv[4:]:
        a = sys.argv[4:]
        px = float(a[a.index('--px') + 1]) if '--px' in a else json.load(open(os.path.join(bake, 'layout.json')))['S']
        cut_mask(bake, skin, pub, px, '--merge' in a, rim='--rim' in a)
        return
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
