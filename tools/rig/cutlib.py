# Narzędzia cięcia malowanych sprite'ów: wczytanie, odszumienie krawędzi, normalizacja kości, zakończenia stawów.
# Obrazy trzymamy jako float32 RGBA w [0, 1], kolor NIE jest przemnożony przez alfę, poza wnętrzem warp().
import os

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def load(path):
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255.0
    return a.copy()


def save_webp(path, img, quality=92):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a8 = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a8, 'RGBA').save(path, 'WEBP', quality=quality, alpha_quality=100, method=6, exact=True)


def save_png(path, img):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a8 = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(a8, 'RGBA').save(path, 'PNG')


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def poly_mask(shape, pts):
    """Maska wielokąta z gładką krawędzią, w pikselach obrazu (shape = wysokość, szerokość)."""
    m = np.zeros(shape[:2], np.uint8)
    p = np.round(np.array(pts, dtype=np.float32) * 16).astype(np.int32)
    cv2.fillPoly(m, [p], 255, lineType=cv2.LINE_AA, shift=4)
    return m.astype(np.float32) / 255.0


def fill_from_core(rgb, core):
    """Kolor poza `core` zastępuje kolorem najbliższego piksela rdzenia (usuwa otoczkę i szary rąbek)."""
    if core.all():
        return rgb
    if not core.any():
        return rgb
    idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]


def clean_edges(img, erode=2, sigma=0.8, min_area=400, open_r=1, fill_holes=0):
    """Czyści wycięcie: usuwa drobinki, obgryza alfę o `erode` px, uzupełnia rąbek kolorem z rdzenia, wygładza krawędź."""
    alpha = img[..., 3]
    mask = alpha > 0.5
    if fill_holes:
        # dziurki po wycinaniu tła na białej tkaninie: zamykamy je, kolor bierzemy z sąsiedztwa
        lab, n = ndi.label(~mask)
        if n:
            sizes = ndi.sum(~mask, lab, range(1, n + 1))
            small = np.zeros(n + 1, bool)
            small[1:] = sizes < fill_holes
            holes = small[lab]
            if holes.any():
                img = inpaint(img, cv2.dilate(holes.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool), radius=3)
                mask = mask | holes
    if open_r:
        st = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * open_r + 1, 2 * open_r + 1))
        mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_OPEN, st).astype(bool)
    lab, n = ndi.label(mask)
    if n:
        sizes = ndi.sum(mask, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[1:] = sizes >= min_area
        mask = keep[lab]
    core = mask
    if erode:
        st = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * erode + 1, 2 * erode + 1))
        core = cv2.erode(mask.astype(np.uint8), st).astype(bool)
    rgb = fill_from_core(img[..., :3], core)
    a = cv2.GaussianBlur(core.astype(np.float32), (0, 0), sigma) if sigma else core.astype(np.float32)
    a = smooth(0.12, 0.88, a)
    return np.dstack([rgb, a])


def warp(img, M, size, interp=cv2.INTER_LANCZOS4):
    """Przekształcenie afiniczne na kolorze przemnożonym przez alfę (bez ciemnych i jasnych obwódek)."""
    pm = img.copy()
    pm[..., :3] *= pm[..., 3:4]
    out = cv2.warpAffine(pm, M, size, flags=interp, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    out = np.clip(out, 0, 1)
    a = out[..., 3:4]
    rgb = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
    return np.dstack([np.clip(rgb, 0, 1), a])


def bone_matrix(p0, p1, anchor, scale, stretch=1.0, up=False):
    """Macierz 2x3: p0 trafia w anchor, kierunek p0 -> p1 w dół obrazka (albo w górę, gdy up)."""
    p0 = np.array(p0, float)
    p1 = np.array(p1, float)
    d = p1 - p0
    ang = np.arctan2(d[0], d[1])  # kąt od osi +y ku +x
    if up:
        ang = np.arctan2(-d[0], -d[1])
    c, s = np.cos(ang), np.sin(ang)
    R = np.array([[c, -s], [s, c]])  # obrót sprowadzający d na +y
    S = np.diag([scale, scale * stretch])
    A = S @ R
    t = np.array(anchor, float) - A @ p0
    return np.hstack([A, t[:, None]])


def apply_pts(M, pts):
    p = np.array(pts, float)
    return (M[:, :2] @ p.T).T + M[:, 2]


def box_matrix(origin, scale, anchor):
    """Sama skala i przesunięcie: punkt origin w anchor (bez obrotu, najmniej rozmycia)."""
    s = scale
    return np.array([[s, 0, anchor[0] - s * origin[0]], [0, s, anchor[1] - s * origin[1]]], float)


def skin_weight(rgb):
    """Waga skóry: ciepła barwa o wyraźnym nasyceniu. Tkanina jest prawie szara, więc odpada."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    sat = (mx - mn) / (mx + 1e-5)
    warm = smooth(0.0, 0.05, r - b) * smooth(-0.02, 0.03, r - g)
    return smooth(0.20, 0.30, sat) * warm


def extrude_end(img, y_trust, y_end, half, cx=None, direction=1, row_avg=3, edge_dark=0.0, blur_x=1.5, noise=0.0, seed=1):
    """Dorabia koniec kończyny za wierszem zaufanym y_trust.

    half(y) -> (lewa krawędź, prawa krawędź) w kolumnach obrazka.
    Kolor to wiersz referencyjny (kilka wierszy uśrednionych) rozciągnięty na nową szerokość, więc cieniowanie walca
    przechodzi w dorobiony fragment. direction = +1 dorabia w dół, -1 w górę.
    """
    h, w = img.shape[:2]
    out = img.copy()
    alpha_row = img[y_trust, :, 3]
    xs = np.where(alpha_row > 0.5)[0]
    if xs.size < 2:
        return out
    l0, r0 = xs[0], xs[-1]
    rows = [y_trust - direction * k for k in range(row_avg)]
    ref = np.mean([img[y, :, :3] for y in rows], axis=0)
    # krawędzie wiersza referencyjnego mają czysty kolor z rdzenia
    if blur_x:
        ref_b = cv2.GaussianBlur(ref[None, :, :], (0, 0), blur_x)[0]
    else:
        ref_b = ref
    rng = np.random.default_rng(seed)
    y = y_trust + direction
    while (y <= y_end if direction > 0 else y >= y_end) and 0 <= y < h:
        res = half(y)
        if res is None:
            y += direction
            continue
        l, r = res
        if r <= l:
            y += direction
            continue
        x = np.arange(w, dtype=np.float32)
        u = (x - l) / max(r - l, 1e-3)
        src = l0 + u * (r0 - l0)
        si = np.clip(src, 0, w - 1)
        i0 = np.floor(si).astype(int)
        i1 = np.minimum(i0 + 1, w - 1)
        f = (si - i0)[:, None]
        col = ref_b[i0] * (1 - f) + ref_b[i1] * f
        if edge_dark:
            e = np.abs(u * 2 - 1)
            col = col * (1 - edge_dark * smooth(0.72, 1.0, e))[:, None]
        if noise:
            col = col * (1 + noise * rng.normal(size=(1,)))
        a = smooth(-0.8, 0.8, x - l) * smooth(-0.8, 0.8, r - x)
        keep = out[y, :, 3:4]
        new_a = a[:, None]
        mixed_a = keep + new_a * (1 - keep)
        rgb = (out[y, :, :3] * keep + col * new_a * (1 - keep)) / np.maximum(mixed_a, 1e-4)
        out[y, :, :3] = rgb
        out[y, :, 3:4] = mixed_a
        y += direction
    return out


def circle_half(cx, cy, r):
    """Krawędzie koła o środku (cx, cy) w danym wierszu."""
    def f(y):
        d = (y - cy) / r
        if abs(d) >= 1:
            return None
        k = r * np.sqrt(1 - d * d)
        return cx - k, cx + k
    return f


def feather_top(img, y0, y1):
    """Miękkie wejście: alfa rośnie od y0 do y1, żeby część wtapiała się w poprzednią przy prostej kończynie."""
    h = img.shape[0]
    t = smooth(y0, y1, np.arange(h, dtype=np.float32))
    out = img.copy()
    out[..., 3] *= t[:, None]
    return out


def feather_circle(img, cx, cy, r0, r1, only_above=None):
    """Miękki brzeg wokół punktu stawu; `only_above` ogranicza działanie do wierszy powyżej tej wartości."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot(xx - cx, yy - cy)
    t = 1 - smooth(r0, r1, d)
    if only_above is not None:
        t = np.where(yy < only_above, t, 1.0)
    out = img.copy()
    out[..., 3] *= t
    return out


def darken(img, k):
    out = img.copy()
    out[..., :3] *= k
    return out


def crop_alpha(img, margin=6, keep=None):
    """Przycina obraz do treści; `keep` to punkty (x, y), które muszą zostać w kadrze. Zwraca obraz i przesunięcie."""
    a = img[..., 3] > 0.01
    ys, xs = np.where(a)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    if keep:
        for (px, py) in keep:
            x0, x1 = min(x0, int(px)), max(x1, int(px))
            y0, y1 = min(y0, int(py)), max(y1, int(py))
    x0 = max(0, x0 - margin)
    y0 = max(0, y0 - margin)
    x1 = min(img.shape[1], x1 + margin + 1)
    y1 = min(img.shape[0], y1 + margin + 1)
    return img[y0:y1, x0:x1], (x0, y0)


def inpaint(img, mask, radius=7):
    """Uzupełnia dziurę Telea na RGB; mask = True tam, gdzie trzeba malować."""
    rgb8 = (np.clip(img[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8)
    m8 = mask.astype(np.uint8) * 255
    out = cv2.inpaint(rgb8, m8, radius, cv2.INPAINT_TELEA)
    res = img.copy()
    res[..., :3] = out.astype(np.float32) / 255.0
    return res
