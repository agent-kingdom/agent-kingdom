#!/usr/bin/env python3
"""Cięcie pomalowanych arkuszy na części lalki (para do tools/rig/paint/bake.cjs):
    python3 tools/rig/paint/cut.py <katalog wypieku> <styl> <public> [--check] [--mask] [--px 13]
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


def cut_mask(bake, skin, pub, px_out, merge=False):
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
            rgba = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
            key = it['key']
            Image.fromarray(rgba, 'RGBA').resize((ow, oh), Image.LANCZOS).save(os.path.join(out_dir, f'{key}.webp'), quality=86, method=6)
            rec = {'f': f'themes/{skin}/rig/paint/{key}.webp', 'x': round(ux, 4), 'y': round(uy, 4), 'w': round(uw2, 4), 'h': round(uh2, 4)}
            dm = dm * inside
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


def main():
    bake, skin, pub = sys.argv[1:4]
    if '--mask' in sys.argv[4:]:
        a = sys.argv[4:]
        px = float(a[a.index('--px') + 1]) if '--px' in a else json.load(open(os.path.join(bake, 'layout.json')))['S']
        cut_mask(bake, skin, pub, px, '--merge' in a)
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
