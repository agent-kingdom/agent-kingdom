#!/usr/bin/env python3
# Składa lalkę w Pythonie (ta sama hierarchia i kolejność co rig.js) i zapisuje PNG do oceny stawów.
# Uruchomienie: <venv>/bin/python tools/rig/preview.py <plik.png> [skala]
import json
import math
import os
import re
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutlib import load, warp

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RIG = os.path.join(ROOT, 'public/themes/ateny/rig')


def read_data():
    t = open(os.path.join(RIG, 'parts-data.js'), encoding='utf-8').read()
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


DATA = read_data()
PX = DATA['px']
B = DATA['bones']
PARTS = DATA['sets']['base']
CACHE = {}


def part(name):
    e = PARTS[name]
    if e['f'] not in CACHE:
        CACHE[e['f']] = load(os.path.join(RIG, e['f']))
    return CACHE[e['f']], e


def T(x, y):
    return np.array([[1, 0, x], [0, 1, y], [0, 0, 1]], float)


def R(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def S(k):
    return np.array([[k, 0, 0], [0, k, 0], [0, 0, 1]], float)


class Canvas:
    def __init__(self, w, h, k, ox, oy, bg=(0.42, 0.50, 0.38)):
        self.w, self.h, self.k = w, h, k
        self.base = T(ox, oy) @ S(k)
        self.c = np.ones((h, w, 3), np.float32) * np.array(bg, np.float32)

    def draw(self, name, M):
        img, e = part(name)
        P = self.base @ M @ S(1.0 / PX) @ T(-e['ax'], -e['ay'])
        lay = warp(img, P[:2].astype(np.float64), (self.w, self.h), cv2.INTER_CUBIC)
        a = lay[..., 3:4]
        self.c = lay[..., :3] * a + self.c * (1 - a)

    def mark(self, M, col=(1, 0, 0)):
        p = self.base @ M @ np.array([0, 0, 1.0])
        cv2.circle(self.c, (int(p[0]), int(p[1])), 3, col, -1, cv2.LINE_AA)


def solve_ik(a, b, tx, ty, flip=1):
    """Dwie kości z punktu (0, 0) do (tx, ty). Zwraca kąty CSS (0 = pionowo w dół, dodatni = koniec ku -x)."""
    d = min(math.hypot(tx, ty), a + b - 1e-3)
    base = math.atan2(-tx, ty)  # kąt celu od +y (dodatni ku -x)
    ca = (a * a + d * d - b * b) / (2 * a * d)
    A = math.acos(max(-1, min(1, ca)))
    cb = (a * a + b * b - d * d) / (2 * a * b)
    Bb = math.acos(max(-1, min(1, cb)))
    th1 = base + flip * A
    th2 = flip * (Bb - math.pi)
    return math.degrees(th1), math.degrees(th2)


def figure(cv, x, pose):
    hip = pose.get('hip', B['hipStand'])
    root = T(x, 0)
    hipM = root @ T(hip[0], hip[1]) @ R(pose.get('pelvis', 0))

    def arm(side, sh):
        tM = hipM @ T(*B['torsoAt']) @ R(pose.get('lean', 0))
        M = tM @ T(*sh) @ R(pose['ua' + side])
        return M

    def draw_arm(side):
        sh = B['shoulder' + side]
        M = arm(side, sh)
        cv.draw('ua' + side, M)
        M2 = M @ T(0, B['ua']) @ R(pose['fa' + side])
        cv.draw('fa' + side, M2)
        M3 = M2 @ T(0, B['fa']) @ R(pose.get('hand' + side, 0))
        cv.draw('hand' + side, M3)

    def draw_leg(side):
        hp = B['hip' + side]
        M = hipM @ T(*hp) @ R(pose['thigh' + side])
        cv.draw('thigh' + side, M)
        M2 = M @ T(0, B['thigh']) @ R(pose['shin' + side])
        cv.draw('shin' + side, M2)
        M3 = M2 @ T(0, B['shin']) @ R(pose.get('foot' + side, 0))
        cv.draw('foot' + side, M3)

    draw_arm('F')
    draw_leg('F')
    draw_leg('N')
    cv.draw('skirt', hipM)
    tM = hipM @ T(*B['torsoAt']) @ R(pose.get('lean', 0))
    cv.draw('torso', tM)
    cv.draw('head', tM @ T(*B['neck']) @ R(pose.get('head', 0)))
    draw_arm('N')


def legs_ik(pose, footN, footF):
    """Dopasowuje kąty nóg do celów stóp (x, ziemia); kolana do przodu."""
    hip = pose.get('hip', B['hipStand'])
    for side, f in (('N', footN), ('F', footF)):
        hp = B['hip' + side]
        tx = f[0] - (hip[0] + hp[0])
        ty = f[1] - B['ankle'] - (hip[1] + hp[1])
        th, sh = solve_ik(B['thigh'], B['shin'], tx, ty, flip=-1)
        pose['thigh' + side] = th
        pose['shin' + side] = -sh
        pose['foot' + side] = -(th - sh)
    return pose


POSES = {
    'prosto': dict(uaN=6, faN=-10, uaF=-6, faF=-10, thighN=0, shinN=0, thighF=0, shinF=0, lean=0, head=0),
    'zgiete': dict(uaN=-70, faN=-120, handN=-20, uaF=40, faF=-110, thighN=-75, shinN=110, footN=-30, thighF=30, shinF=120, footF=20,
                   hip=[0, -15.5], lean=8, head=6),
    'wykrok': legs_ik(dict(uaN=-120, faN=-60, uaF=30, faF=-60, hip=[0, -17.5], lean=14, head=-8), (7.5, 0), (-7, 0)),
    'kuca': legs_ik(dict(uaN=-20, faN=-120, uaF=-30, faF=-100, hip=[-2, -11.5], lean=24, head=-18), (3, 0), (-1.5, 0)),
}


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/preview.png'
    k = float(sys.argv[2]) if len(sys.argv) > 2 else 14
    names = list(POSES)
    W = int(k * 34) * len(names)
    H = int(k * 42)
    cv = Canvas(W, H, k, 0, k * 40)
    for i, n in enumerate(names):
        figure(cv, 15 + 34 * i, POSES[n])
    x0 = int(k * 40)
    cv2.line(cv.c, (0, x0), (W, x0), (0.1, 0.1, 0.1), 1)
    o = (np.clip(cv.c, 0, 1) * 255).astype(np.uint8)
    cv2.imwrite(out, cv2.cvtColor(o, cv2.COLOR_RGB2BGR))
    print(out, o.shape)


if __name__ == '__main__':
    main()
