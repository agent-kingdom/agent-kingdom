#!/usr/bin/env python3
# Zestaw stroju "royal" (fable, dostojnik na lektyce): bierze gotowe części rich (parts/rich, cut.py, costume_rich.py)
# i dokłada to, co odróżnia dostojnika (.ai/ateny/RIG.md, § Statusy modeli):
#   torso, skirt: niebieskie piksele przy złotym meandrze przechodzą w purpurę tyryjską, więc obszycie jest purpurowo-złote;
#                 odcień 305 stopni leży poza zakresem farbowania (recolorPixels, dye: 'blue'), a reszta himationu dalej
#                 przyjmuje barwę drużyny;
#   head:         ciężki wieniec, listki rich powielone w dwóch rzędach za oryginałem i rozjaśnione;
#   hand:         sygnet na palcu (złoto i ciemny karneol), malowany miękką plamą, a nie wektorem;
#   ua, thigh:    wspólne z rich (ten sam plik).
# Użycie: python costume_royal.py   Wynik: public/themes/ateny/rig/parts/royal/, public/themes/ateny/rig/sets/royal.js
import colorsys
import json
import pathlib
import subprocess

import cv2
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
RIG = ROOT / 'public/themes/ateny/rig'
OUT = RIG / 'parts/royal'


def load_rich():
    js = "global.window={AT_RIG_PARTS:{sets:{}}};require(%s);require(%s);console.log(JSON.stringify(window.AT_RIG_PARTS.sets))" % (json.dumps(str(RIG / 'parts-data.js')), json.dumps(str(RIG / 'sets/rich.js')))
    return json.loads(subprocess.check_output(['node', '-e', js]))


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255


def save(arr, name, far=True):
    arr8 = (np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(arr8, 'RGBA').save(OUT / f'{name}.webp', 'WEBP', quality=92, alpha_quality=100, method=6, exact=True)
    if far:
        dark = arr.copy()
        dark[..., :3] *= 0.78
        Image.fromarray((np.clip(dark, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(OUT / f'{name}_far.webp', 'WEBP', quality=92, alpha_quality=100, method=6, exact=True)


def hsv(img):
    return cv2.cvtColor(img[..., :3], cv2.COLOR_RGB2HSV)  # H 0..360, S i V 0..1


def purple_trim(img, reach=13):
    h = hsv(img)
    a = img[..., 3] > 0.3
    gold = ((h[..., 0] > 22) & (h[..., 0] < 62) & (h[..., 1] > 0.22) & (h[..., 2] > 0.32) & a).astype(np.uint8)
    gold = cv2.morphologyEx(gold, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    near = cv2.dilate(gold, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (reach * 2 + 1, reach * 2 + 1))).astype(np.float32)
    near = cv2.GaussianBlur(near, (0, 0), 1.6)
    blue = ((h[..., 0] > 180) & (h[..., 0] < 280) & (h[..., 1] > 0.1)).astype(np.float32)
    w = (near * blue)[..., None]
    v = np.clip(h[..., 2] * 1.55 + 0.05, 0, 0.82)
    hh = h.copy()
    hh[..., 0] = 305
    hh[..., 1] = 0.74
    hh[..., 2] = v
    pur = cv2.cvtColor(hh, cv2.COLOR_HSV2RGB)
    out = img.copy()
    out[..., :3] = img[..., :3] * (1 - w) + pur * w
    return out


def heavy_wreath(img):
    h = hsv(img)
    H, W = img.shape[:2]
    gold = ((h[..., 0] > 26) & (h[..., 0] < 58) & (h[..., 1] > 0.38) & (h[..., 2] > 0.42) & (img[..., 3] > 0.5)).astype(np.uint8)
    gold[int(H * 0.5):] = 0  # sam wieniec, bez skóry policzka
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(gold, np.ones((5, 5), np.uint8)), connectivity=8)
    keep = np.zeros((H, W), np.uint8)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 120:
            keep[lab == i] = 1
    alpha = cv2.GaussianBlur((keep & gold).astype(np.float32), (0, 0), 0.9)
    leaf = img.copy()
    leaf[..., 3] = alpha
    leaf[..., :3] = np.clip(leaf[..., :3] * 1.12, 0, 1)
    pad = 10
    def layer(dx, dy, s, gain):
        M = np.float32([[s, 0, W * (1 - s) / 2 + dx + pad], [0, s, H * 0.28 * (1 - s) + dy + pad]])
        p = cv2.warpAffine(leaf * np.array([gain, gain, gain, 1], np.float32), M, (W + pad * 2, H + pad * 2))
        return p
    base = np.zeros((H + pad * 2, W + pad * 2, 4), np.float32)
    base[pad:pad + H, pad:pad + W] = img
    def over(top, bot):
        ta = top[..., 3:4]
        ba = bot[..., 3:4]
        oa = ta + ba * (1 - ta)
        rgb = (top[..., :3] * ta + bot[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-4)
        return np.dstack([rgb, oa])
    res = base
    # dwa rzędy listków: nad i pod wieńcem oryginalnym, oryginał na wierzchu
    res = over(res, layer(-2, -5, 1.05, 0.82))
    res = over(res, layer(1, 4, 1.03, 0.9))
    res = over(res, layer(-3, -1, 1.07, 0.74))
    top = np.zeros_like(res)
    top[pad:pad + H, pad:pad + W] = leaf
    return over(top, res), pad


def signet(img):
    H, W = img.shape[:2]
    # palec wskazujący: jasny pas w dolnej części dłoni przy prawej krawędzi kciuka
    cx, cy = W * 0.70, H * 0.66
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot((xx - cx) / 8.5, (yy - cy) / 6.0)
    band = np.clip(1.25 - d, 0, 1)[..., None] * (img[..., 3:4] > 0.4)
    gold = np.array([0.86, 0.66, 0.26], np.float32) * (1.06 - 0.22 * np.clip((yy - cy) / 6, -1, 1))[..., None]
    gem = np.clip(1.5 - np.hypot((xx - cx) / 3.6, (yy - cy) / 2.8), 0, 1)[..., None]
    out = img.copy()
    out[..., :3] = out[..., :3] * (1 - band) + gold * band
    out[..., :3] = out[..., :3] * (1 - gem) + np.array([0.32, 0.05, 0.08], np.float32) * gem
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    sets = load_rich()
    rich = sets['rich']
    base = sets['base']
    data = {}
    for key in ('torso', 'skirt'):
        p = rich[key]
        save(purple_trim(rgba(RIG / p['f'])), key)
        data[key] = {**p, 'f': f'parts/royal/{key}.webp'}
    p = rich['head']
    head, pad = heavy_wreath(rgba(RIG / p['f']))
    save(head, 'head')
    data['head'] = {**p, 'f': 'parts/royal/head.webp', 'w': p['w'] + pad * 2, 'h': p['h'] + pad * 2, 'ax': p['ax'] + pad, 'ay': p['ay'] + pad}
    p = base['hand']
    save(signet(rgba(RIG / p['f'])), 'hand')
    data['hand'] = {**p, 'f': 'parts/royal/hand.webp'}
    for key in ('ua', 'thigh'):
        if key in rich:
            data[key] = rich[key]
    body = json.dumps(data, indent=2)
    (RIG / 'sets/royal.js').write_text("'use strict';\n// Generuje tools/rig/costume_royal.py, nie edytuj ręcznie. Zestaw royal: części rich, obszycia purpurowo-złote, ciężki\n// wieniec, sygnet na dłoni. Purpura leży poza zakresem farbowania, więc zostaje purpurą w każdej barwie drużyny.\nif (window.AT_RIG_PARTS) window.AT_RIG_PARTS.sets.royal = " + body + ";\n")


if __name__ == '__main__':
    main()
