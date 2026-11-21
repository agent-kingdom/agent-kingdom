#!/usr/bin/env python3
"""Cięcie malunku skrzata Naparstkowa (format 2, rig/rig.js):
    python3 -I tools/rig/paint/np_cut.py <wypiek>[,<wypiek>...] <public> [px=12] [--dry]
Wypiek z np_bake.cjs (layout.json, sheet-i.png, -a, -tm/-tg, -sm/-sg, -hm/-hg) i obraz malarza sheet-i-p.png.
Kolejne wypieki nadpisują części poprzednich (dopiek odrzuconych). Zapisuje <klucz>.webp (malunek w barwach
wzorcowych), maski -t (drużyna), -s (skóra), -h (włosy) jako alfę i paint-data.js z norm: true.
Zmienne: NP_MERGE=1 (części z dotychczasowego paint-data.js zostają, wypiek dokłada i nadpisuje swoje; bez tego
paint-data.js ma tylko części z podanych wypieków), NP_ONLY=k1,k2 (z wypieku tylko te klucze, np. lepsze ujęcia z drugiego
malunku), NP_FORCE=k1,k2 (malunek przyjęty mimo odchyłki od wektora), NP_TONE=część,… (skóra i włosy w średniej barwie wektora), NP_TONE_ALL=część,… (cała część w średniej barwie wektora), NP_KEEP=część,… (bez wycinania tła), NP_LIVE=klucze.json (tylko te), NP_MARGIN (zasięg
szukania przesunięcia), NP_DEBUG; <wypiek>/cut.json: { margin, keep, painted: [część…] (alfa z malunku, nie z wektora) }.

Wycinek części: z masek części rysowanych osobno (np_bake.cjs --masks), a bez nich z alfy arkusza. Ramka getBBox nie liczy grubości obrysu (pół obrysu wychodzi do 12 px poza ramkę), więc okno ma
zapas E = PAD wypieku, a do części należą składowe alfy dotykające jej ramki (składowa wspólna z sąsiadem dzieli
się po najbliższej ramce). Bez tego malunek był ucięty prostą linią (płaska podeszwa, pionowe cięcie peleryny),
a w oknie zostawały okruchy sąsiadów. Dalej: tło malarza połączone z zewnętrzem sylwetki (białe szwy, obwódki,
plamy) wypada z alfy z 1 px zmiękczenia, resztki bieli przy brzegu dostają barwę z wnętrza, małe wysepki alfy
znikają, a obraz jest przycięty do sylwetki z 2 px zapasu.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut as C  # noqa: E402  (align, bleed, fg_of, shifts)

bakes, pub = sys.argv[1].split(','), sys.argv[2]
px_out = float(sys.argv[3]) if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else 12
dry = '--dry' in sys.argv
MARGIN = int(os.environ.get('NP_MARGIN', '20'))
FORCE = set(os.environ.get('NP_FORCE', '').split(','))
KEEP = set(os.environ.get('NP_KEEP', '').split(','))  # części (nazwy) z pełną alfą wektora
TONE = set(k for k in os.environ.get('NP_TONE', '').split(',') if k)  # części z barwą skóry i włosów dociągniętą do wektora
TONE_ALL = set(k for k in os.environ.get('NP_TONE_ALL', '').split(',') if k)  # części w całości dociągnięte do barwy wektora
E = 14  # zapas okna = PAD wypieku
out_dir = os.path.join(pub, 'themes', 'naparstkowo', 'rig', 'paint')
os.makedirs(out_dir, exist_ok=True)
items, report, rej = {}, [], []
ONLY_K = set(k for k in os.environ.get('NP_ONLY', '').split(',') if k)
PD = os.path.join(pub, 'themes', 'naparstkowo', 'rig', 'paint-data.js')
if os.environ.get('NP_MERGE') and os.path.exists(PD):
    # dotychczasowe malunki (format 2) zostają; ten wypiek nadpisuje tylko swoje klucze
    txt = open(PD).read()
    j = txt.index("window.KIS_PAINT['naparstkowo'] = ") + len("window.KIS_PAINT['naparstkowo'] = ")
    items.update(json.loads(txt[j:txt.rindex(';')])['items'])
stats = {'white': 0, 'islands': 0}


def align_iou(sheet, alpha):
    # malarz skaluje kadr (rzadkie arkusze nawet o 15-20 %): skala x, y i przesunięcie z najlepszym pokryciem sylwetek
    Wd, Hd = sheet.size
    q = 4
    fg = C.fg_of(np.asarray(sheet.resize((Wd // q, Hd // q), Image.BILINEAR)).astype(np.float32)) > 0.5
    am = alpha > 0.5
    ys, xs = np.nonzero(am[::q, ::q])
    best = (-1, 1, 1, 0, 0)
    F = np.fft.fft2(fg.astype(np.float32) - fg.mean())

    def score(sx, sy):
        hh, ww = fg.shape
        m = np.zeros_like(fg, dtype=np.float32)
        yy = np.clip((ys * sy).round().astype(int), 0, hh - 1)
        xx = np.clip((xs * sx).round().astype(int), 0, ww - 1)
        m[yy, xx] = 1
        c = np.real(np.fft.ifft2(F * np.conj(np.fft.fft2(m - m.mean()))))
        j = np.unravel_index(np.argmax(c), c.shape)
        dy = j[0] if j[0] < hh / 2 else j[0] - hh
        dx = j[1] if j[1] < ww / 2 else j[1] - ww
        sh = np.roll(np.roll(m > 0, dy, 0), dx, 1)
        return (sh & fg).sum() / max(1, sh.sum()), dx * q, dy * q
    for sc in np.arange(0.85, 1.301, 0.02):
        v, dx, dy = score(sc, sc)
        if v > best[0]:
            best = (v, sc, sc, dx, dy)
    s0 = best[1]
    for sx in np.arange(s0 - 0.04, s0 + 0.041, 0.01):
        for sy in np.arange(s0 - 0.04, s0 + 0.041, 0.01):
            v, dx, dy = score(sx, sy)
            if v > best[0]:
                best = (v, sx, sy, dx, dy)
    v, sx, sy, dx, dy = best
    warped = sheet.transform((Wd, Hd), Image.AFFINE, (sx, 0, dx, 0, sy, dy), Image.BICUBIC, fillcolor=(255, 255, 255))
    return warped, (round(float(sx), 3), round(float(sy), 3), int(dx), int(dy), round(float(v), 3))


def rgba(p):
    return np.asarray(Image.open(p).convert('RGBA')).astype(np.int16)


def dilate(m, n=1):
    for _ in range(n):
        m = m | np.logical_or.reduce(C.shifts(m))
    return m


def erode(m, n=1):
    for _ in range(n):
        m = m & np.logical_and.reduce(C.shifts(m))
    return m


def reach(seed, allow):
    """Piksele allow osiągalne z seed (rekonstrukcja przez kolejne rozrosty)."""
    cur = seed & allow
    while True:
        nxt = dilate(cur) & allow
        if (nxt == cur).all():
            return cur
        cur = nxt


def islands(mask, keep):
    """Składowe maski mniejsze niż keep px (bez scipy: kolejne ziarna i rekonstrukcja)."""
    left = mask.copy()
    small = np.zeros_like(mask)
    while left.any():
        y, x = np.argwhere(left)[0]
        seed = np.zeros_like(mask)
        seed[y, x] = True
        comp = reach(seed, left)
        if comp.sum() < keep:
            small |= comp
        left &= ~comp
    return small


def own_masks(bake, i, key):
    """Maski części z np_bake.cjs --masks (mask/<i>-<klucz>-*.png, zapas pad px), przycięte do okna E; None bez nich."""
    d = os.path.join(bake, 'mask')
    if not os.path.exists(os.path.join(d, f'{i}-{key}-a.png')):
        return None
    o = json.load(open(os.path.join(d, 'mask.json')))['pad'] - E
    cut = (slice(o, -o), slice(o, -o)) if o > 0 else (slice(None), slice(None))
    ld = lambda suf: rgba(os.path.join(d, f'{i}-{key}-{suf}.png'))[cut]  # noqa: E731
    a = ld('a')[..., 3].astype(np.float32) / 255
    out = {'a': a}
    for k in 'tsh':
        m, g = ld(f'{k}m'), ld(f'{k}g')
        out[k] = ((np.abs(m[..., :3] - g[..., :3]).max(axis=2) > 60) & (a > 0)).astype(np.float32)
    return out


def owners(sheet_items, H, W):
    """Podział arkusza: każdy piksel należy do części z najbliższą ramką (odległość Czebyszewa)."""
    yy, xx = np.mgrid[0:H, 0:W]
    best = np.full((H, W), 1 << 30, np.int32)
    lab = np.full((H, W), -1, np.int32)
    for j, it in enumerate(sheet_items):
        X, Y, w, h = it['px']
        dx = np.maximum(np.maximum(X - xx, 0), xx - (X + w - 1))
        dy = np.maximum(np.maximum(Y - yy, 0), yy - (Y + h - 1))
        d = np.maximum(dx, dy)
        m = d < best
        best[m] = d[m]
        lab[m] = j
    return lab, best == 0


def ownership(a_all, lab_w, inbox_w, j):
    """Własne piksele okna: składowe alfy leżące (w ponad 90 %, liczone w ramkach) w ramce części; obrys sąsiada
    wchodzący w przerwę albo w ramkę zostaje u niego, a składowa naprawdę wspólna dzieli się po najbliższej ramce."""
    own = np.zeros(a_all.shape, bool)
    left = a_all > 0.02
    mine = inbox_w & (lab_w == j)
    other = inbox_w & (lab_w != j)
    while left.any():
        y, x = np.argwhere(left)[0]
        seed = np.zeros_like(left)
        seed[y, x] = True
        comp = reach(seed, left)
        left &= ~comp
        nm, no = int((comp & mine).sum()), int((comp & other).sum())
        if nm <= 0.1 * (nm + no):
            continue  # obrys sąsiada wchodzący w ramkę
        own |= comp if no <= 0.1 * (nm + no) else comp & (lab_w == j)
    return own


for bake in bakes:
    lay = json.load(open(os.path.join(bake, 'layout.json')))
    # <wypiek>/cut.json: { margin, keep: [część…], painted: [część…] } — ustawienia tego wypieku (np. rekwizyty)
    cfg = json.load(open(os.path.join(bake, 'cut.json'))) if os.path.exists(os.path.join(bake, 'cut.json')) else {}
    margin = int(cfg.get('margin', MARGIN))
    keep = KEEP | set(cfg.get('keep', []))
    painted = set(cfg.get('painted', []))
    W, H = lay['w'], lay['h']
    for sh in lay['sheets']:
        i = sh['i']
        src = os.path.join(bake, f'sheet-{i}-p.png')
        if not os.path.exists(src):
            print('brak', src)
            continue
        alpha = rgba(os.path.join(bake, f'sheet-{i}-a.png'))[..., 3].astype(np.float32) / 255
        sheet, gl = align_iou(Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS), alpha)
        sfg = C.fg_of(np.asarray(sheet).astype(np.float32))
        vec = np.asarray(Image.open(os.path.join(bake, f'sheet-{i}.png')).convert('RGB')).astype(np.float32)
        masks = {}
        for k in 'tsh':
            m, g = rgba(os.path.join(bake, f'sheet-{i}-{k}m.png')), rgba(os.path.join(bake, f'sheet-{i}-{k}g.png'))
            masks[k] = ((np.abs(m[..., :3] - g[..., :3]).max(axis=2) > 60) & (alpha > 0)).astype(np.float32)
        lab, inbox = owners(sh['items'], H, W)
        report.append((f'sheet-{i}', gl))
        for j, it in enumerate(sh['items']):
            if ONLY_K and it['key'] not in ONLY_K:
                continue
            X, Y, w, h = it['px']
            bx = (X - E, Y - E, w + 2 * E, h + 2 * E)

            def win(arr, fill=0, e=E):
                o = np.full((h + 2 * e, w + 2 * e) + arr.shape[2:], fill, arr.dtype)
                y0, x0 = max(0, Y - e), max(0, X - e)
                s = arr[y0:Y + h + e, x0:X + w + e]
                o[y0 - (Y - e):y0 - (Y - e) + s.shape[0], x0 - (X - e):x0 - (X - e) + s.shape[1]] = s
                return o
            a_all = win(alpha)
            own_m = own_masks(bake, i, it['key'])
            if own_m:
                # maski części narysowanej osobno (np_bake.cjs --masks): dokładna alfa bez obrysów sąsiadów
                a = own_m['a']
                own = a > 0.02
            else:
                # składowe liczone w oknie 2E (sięga ramek sąsiadów), potem środek E
                own = ownership(win(alpha, 0, 2 * E), win(lab, -1, 2 * E), win(inbox, False, 2 * E), j)[E:-E, E:-E]
                a = a_all * own
            if (a > .5).sum() < 3:
                continue
            # wysepki alfy (okruchy, cienkie kreski poza bryłą części)
            body = a > .5
            tiny = islands(body, max(12, int(body.sum() * 0.004)))
            if tiny.any():
                stats['islands'] += int(tiny.sum())
                a = a * ~dilate(tiny, 1)
            sc, dx, dy = C.align(sfg, bx, a, margin)
            cx, cy = bx[0] + bx[2] / 2, bx[1] + bx[3] / 2
            ox, oy = cx + dx - sc * cx, cy + dy - sc * cy
            crop = sheet.transform((bx[2], bx[3]), Image.AFFINE, (sc, 0, ox + sc * bx[0], 0, sc, oy + sc * bx[1]), Image.BICUBIC, fillcolor=(255, 255, 255))
            rgb = np.asarray(crop).astype(np.float32)
            v = win(vec, 255.0)
            if own_m:
                mt, ms, mh = own_m['t'], own_m['s'], own_m['h']
            else:
                mt, ms, mh = win(masks['t']) * own, win(masks['s']) * own, win(masks['h']) * own
            inside = a > 0.02
            mk = a > .5
            if it['part'] in TONE:
                # NP_TONE: średnia barwa skóry i włosów malunku dociągnięta do wektora (malarz rozjaśnia skórę i włosy,
                # a sklejenie mnoży je przez stosunek do barwy wzorcowej; bez tego twarze wychodziły bledsze od dłoni)
                for mm in (ms, mh):
                    sel = (mm > .5) & mk
                    if sel.sum() < 40:
                        continue
                    g = np.clip(v[sel].mean(axis=0) / np.maximum(1, rgb[sel].mean(axis=0)), 0.6, 1.6)
                    rgb = rgb * (1 + (g - 1) * mm[..., None])
                rgb = rgb.clip(0, 255)
            if it['part'] in TONE_ALL and mk.sum() > 40:
                # NP_TONE_ALL: cała część w średniej barwie wektora (np. len w odcieniach: malarz go ściemniał)
                g = np.clip(v[mk].mean(axis=0) / np.maximum(1, rgb[mk].mean(axis=0)), 0.6, 1.8)
                rgb = (rgb * g).clip(0, 255)
            # kontrola: malunek nie może odbiegać od wektora barwą (średnia różnica) ani zostawić białych plam
            # porównanie we wnętrzu (bez pasa grubego obrysu wektora, ok. 0,6 u), malarz celowo go wyszczupla
            mk = mk & np.logical_and.reduce([np.roll(np.roll(a > .5, dy_, 0), dx_, 1) for dy_ in (-8, 0, 8) for dx_ in (-8, 0, 8)])
            if mk.sum() < 20:
                mk = a > .5
            mad = np.abs(rgb - v).mean(axis=2)[mk].mean()
            lp, lv = rgb.mean(axis=2)[mk], v.mean(axis=2)[mk]
            cor = np.corrcoef(lp, lv)[0, 1] if lp.std() > 1 and lv.std() > 1 else 1.0
            wb = ((rgb.min(axis=2) > 235) & (v.min(axis=2) < 200))[mk].mean()
            nt = mk & (mt < .5)
            dmean = float(np.abs(rgb[nt].mean(axis=0) - v[nt].mean(axis=0)).max()) if nt.sum() > 20 else 0.0
            bad = (mad > 34 and cor < .3) or mad > 55 or wb > .1 or dmean > 30
            bad = bad and it['key'] not in FORCE
            report.append((it['key'], it['part'], round(float(mad), 1), round(float(cor), 2), round(float(wb), 3), round(dmean, 1), 'ODRZ' if bad else ''))
            if os.environ.get('NP_DEBUG'):
                os.makedirs(os.path.join(bake, 'dbg'), exist_ok=True)
                t = np.concatenate([v, rgb], axis=1).clip(0, 255).astype(np.uint8)
                Image.fromarray(t).save(os.path.join(bake, 'dbg', f'{"R" if bad else "ok"}-{i}-{it["part"]}-{it["key"]}.png'))
            if bad:
                rej.append((i, it['part'], it['key']))
                continue
            fg = C.fg_of(rgb)
            # tło malarza połączone z zewnętrzem sylwetki (malarz zwęził albo przesunął kształt: biały szew pod
            # fartuchem, półksiężyc na kolanie, biała plama przy naparstku): poza sylwetką, z 1 px zmiękczenia
            # (tylko tam, gdzie wektor ma barwę: jasna koronka i biel wektora zostają; NP_KEEP: części bez wycinania)
            pale = inside & (((rgb.min(axis=2) > 232) & (rgb.max(axis=2) - rgb.min(axis=2) < 16)) | (fg < 0.5)) & (v.min(axis=2) < 215)
            bg = reach(dilate(~inside, 1) & pale, pale | ~inside) & inside
            if it['part'] in keep:
                bg[:] = False
            if it['part'] in painted:
                # alfa z malunku (ażur koronki, szpilki w innych miejscach niż w wektorze): pierwszy plan malarza przy
                # sylwetce wektora, bez drobnych wysepek
                bg[:] = False
                pa = np.clip(fg, 0, 1) * dilate(inside, 6)
                body = pa > .5
                tiny = islands(body, max(12, int(body.sum() * 0.03)))
                a = pa * ~dilate(tiny, 1)
                inside = a > 0.02
            if bg.any():
                stats['white'] += int(bg.sum())
                soft = (bg.astype(np.float32) * 2 + sum(s.astype(np.float32) for s in C.shifts(bg)) / 4) / 4
                a = a * (1 - np.clip(soft, 0, 1)) * ~bg
                # cienkie kreski malarza przy wyciętym tle (kontur kształtu, którego nie wypełnił)
                body = a > .5
                thin = body & ~dilate(erode(body, 2), 2) & dilate(bg, 3)
                a = a * ~thin
                body = a > .5
                tiny = islands(body, max(12, int(body.sum() * 0.004)))
                if tiny.any():
                    stats['islands'] += int(tiny.sum())
                    a = a * ~dilate(tiny, 1)
                inside = a > 0.02
            core = erode(inside, 3)
            band = erode(inside, 6)
            whiteish = (rgb.min(axis=2) > 228) & (rgb.max(axis=2) - rgb.min(axis=2) < 18) & (v.min(axis=2) < 215)
            white = whiteish & inside & ~band
            white |= inside & ~band & (fg < 0.8)
            # okolica pikseli sąsiada (obrysy stykają się w przerwie): barwa z wnętrza
            alien = dilate((a_all > .3) & ~own, 2) & inside
            stats['white'] += int(white.sum())
            known = inside & ~white & ~alien & (core | (fg > 0.85))
            rgb = C.bleed(rgb, known, inside, 80)
            grow = dilate(inside, 4)
            rgb = C.bleed(rgb, inside, grow, 4)
            # przycięcie do sylwetki z 2 px zapasu
            ys, xs = np.nonzero(inside)
            r0, r1 = max(0, ys.min() - 2), min(inside.shape[0], ys.max() + 3)
            c0, c1 = max(0, xs.min() - 2), min(inside.shape[1], xs.max() + 3)
            x, y, uw, uh = it['u']
            k = (w / uw) if uw else 1
            ux, uy = x + (c0 - E) / k, y + (r0 - E) / k
            uw2, uh2 = (c1 - c0) / k, (r1 - r0) / k
            ow, oh = max(1, round(uw2 * px_out)), max(1, round(uh2 * px_out))
            key = it['key']
            rec = {'f': f'themes/naparstkowo/rig/paint/{key}.webp', 'x': round(ux, 4), 'y': round(uy, 4), 'w': round(uw2, 4), 'h': round(uh2, 4)}
            cut2 = (slice(r0, r1), slice(c0, c1))
            if not dry:
                img = np.dstack([rgb, a * 255])[cut2].clip(0, 255).astype(np.uint8)
                Image.fromarray(img, 'RGBA').resize((ow, oh), Image.LANCZOS).save(os.path.join(out_dir, f'{key}.webp'), quality=75, method=6)  # q75: waga motywu (v5)
            for nm, mm, fld in (('t', mt, 't'), ('s', ms, 's'), ('h', mh, 'hr')):
                mm = mm * inside
                if mm.sum() < 20:
                    continue
                if nm == 't':
                    L = rgb[..., 0] * .299 + rgb[..., 1] * .587 + rgb[..., 2] * .114
                    rec['tl'] = round(float(np.percentile(L[mm > .5], 98)), 1)
                if not dry:
                    im = np.dstack([np.full_like(mm, 255), np.full_like(mm, 255), np.full_like(mm, 255), mm * 255])[cut2].astype(np.uint8)
                    Image.fromarray(im, 'RGBA').resize((ow, oh), Image.LANCZOS).save(os.path.join(out_dir, f'{key}-{nm}.webp'), quality=80, method=6)
                rec[fld] = f'themes/naparstkowo/rig/paint/{key}-{nm}.webp'
            items[key] = rec
        print(f'arkusz {i}: {len(sh["items"])} części, wyrównanie {gl}')
    json.dump(report, open(os.path.join(bake, 'cut-report.json'), 'w'), indent=0)

print('odrzucone:', len(rej))
for r in rej:
    print('  ', r)
print(f'tło malarza w sylwetkach: {stats["white"]} px, wysepki alfy: {stats["islands"]} px')
if os.environ.get('NP_LIVE'):
    # NP_LIVE=plik.json: lista kluczy, które lalka jeszcze rysuje (części zmienione od wypieku wypadają)
    live = set(json.load(open(os.environ['NP_LIVE'])))
    gone_k = [k for k in items if k not in live]
    for k in gone_k:
        del items[k]
    print(f'nieużywane klucze pominięte: {len(gone_k)}')
if not dry:
    keep = set()
    for r in items.values():
        for f in ('f', 't', 's', 'hr'):
            if f in r:
                keep.add(os.path.basename(r[f]))
    gone = [f for f in os.listdir(out_dir) if f.endswith('.webp') and f not in keep]
    for f in gone:
        os.remove(os.path.join(out_dir, f))
    with open(os.path.join(pub, 'themes', 'naparstkowo', 'rig', 'paint-data.js'), 'w') as fh:
        fh.write("'use strict';\n// Malowane części lalki (format 2: barwy wzorcowe i maski drużyny, skóry, włosów; rig/rig.js) — plik generowany\n")
        fh.write('// (tools/rig/paint/np_cut.py).\n')
        fh.write('window.KIS_PAINT = window.KIS_PAINT || {};\n')
        fh.write(f"window.KIS_PAINT['naparstkowo'] = {json.dumps({'norm': True, 'px': px_out, 'items': items}, separators=(',', ':'))};\n")
    print(f'części: {len(items)}, usunięte stare pliki: {len(gone)}')
