'use strict';
// Antyk: faktury terenu dla płótna mapy. Każda funkcja (seed) zwraca nowe płótno, które zawija się bez szwów:
// szum jest okresowy, a każdy szczegół rysujemy z zawijaniem współrzędnych do bufora.
// 1 px faktury = 1 px świata, pole mapy to romb 64×32, światło z prawej góry, cienie padają w lewo.
// Wymiary są wielokrotnością 64×32, więc bruk, nabrzeże i rzędy pól trafiają w siatkę mapy,
// jeśli wzorzec zaczyna się w punkcie (0,0) świata. Zmienność w skali powyżej ~128 px jest celowo słaba
// (inaczej widać powtarzanie faktury) — duże plamy na mapie najlepiej robi silnik maską niskiej częstotliwości.
//
// Generatory to czysta arytmetyka na tablicach (bez DOM), więc ten sam kod działa w Workerze. Pamięć, Workery
// i IndexedDB ('sparta-textures', jak dotąd) daje rdzeń: core/textures-kit.js.
// Textures.foam(seed) — dodatkowa, przezroczysta koronka piany do pasa przy brzegu.
(() => {
  // Fabryka generatorów: każdy zwraca { w, h, data } (RGBA, Uint8ClampedArray). Nie używa DOM ani window.
  function factory() {
    // ---------- losowość ----------
    function rng(seed) {
      let s = (Math.imul(seed | 0, 0x9e3779b1) ^ 0x5bd1e995) >>> 0;
      return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const sstep = (a, b, v) => {
      const t = clamp01((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    // Reszta z dzielenia dla liczb ułamkowych. Boki faktur są potęgami dwójki, więc liczby całkowite
    // w gorących pętlach zawijamy maską bitową (v & (W - 1)), co działa też dla ujemnych.
    const mod = (v, n) => ((v % n) + n) % n;
    const TAU = Math.PI * 2;

    // ---------- szum gradientowy okresowy ----------
    function grads(px, py, R) {
      const g = new Float32Array(px * py * 2);
      for (let i = 0; i < px * py; i++) {
        const a = R() * TAU;
        g[i * 2] = Math.cos(a);
        g[i * 2 + 1] = Math.sin(a);
      }
      return g;
    }
    // Próbka w dowolnym punkcie (u, v w komórkach siatki px×py, zawija się), wynik ok. −1..1.
    function perlin(g, px, py, u, v) {
      let ix = Math.floor(u);
      let iy = Math.floor(v);
      const fx = u - ix;
      const fy = v - iy;
      ix %= px;
      iy %= py;
      if (ix < 0) ix += px;
      if (iy < 0) iy += py;
      const jx = ix + 1 === px ? 0 : ix + 1;
      const jy = iy + 1 === py ? 0 : iy + 1;
      const a = (iy * px + ix) * 2;
      const b = (iy * px + jx) * 2;
      const c = (jy * px + ix) * 2;
      const d = (jy * px + jx) * 2;
      const na = g[a] * fx + g[a + 1] * fy;
      const nb = g[b] * (fx - 1) + g[b + 1] * fy;
      const nc = g[c] * fx + g[c + 1] * (fy - 1);
      const nd = g[d] * (fx - 1) + g[d + 1] * (fy - 1);
      const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const ab = na + (nb - na) * sx;
      return (ab + (nc + (nd - nc) * sx - ab) * sy) * 1.41;
    }

    // Normalizacja pola: średnia 0, odchylenie 1 (progi podajemy w jednostkach odchylenia).
    function normalize(f) {
      let s = 0;
      let s2 = 0;
      for (let i = 0; i < f.length; i++) { s += f[i]; s2 += f[i] * f[i]; }
      const m = s / f.length;
      const sd = Math.sqrt(Math.max(1e-9, s2 / f.length - m * m));
      for (let i = 0; i < f.length; i++) f[i] = (f[i] - m) / sd;
      return f;
    }

    // Powiększenie dwuliniowe z zawijaniem (pola liczone rzadziej). Indeksy kolumn liczone raz na wywołanie.
    function upsample(f, w, h, s) {
      const W = w * s;
      const H = h * s;
      const out = new Float32Array(W * H);
      const i0 = new Int32Array(W);
      const i1 = new Int32Array(W);
      const fxA = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        const u = x / s;
        const i = Math.floor(u);
        fxA[x] = u - i;
        i0[x] = i % w;
        i1[x] = (i + 1) % w;
      }
      for (let y = 0; y < H; y++) {
        const v = y / s;
        const j = Math.floor(v);
        const fy = v - j;
        const r0 = (j % h) * w;
        const r1 = ((j + 1) % h) * w;
        const o = y * W;
        for (let x = 0; x < W; x++) {
          const a = f[r0 + i0[x]];
          const b = f[r0 + i1[x]];
          const fx = fxA[x];
          const ab = a + (b - a) * fx;
          const cd = f[r1 + i0[x]] + (f[r1 + i1[x]] - f[r1 + i0[x]]) * fx;
          out[o + x] = ab + (cd - ab) * fy;
        }
      }
      return out;
    }

    // Pole fBm W×H: cx×cy komórek w pierwszej oktawie, każda następna dwa razy gęstsza (okres zostaje).
    // step > 1 liczy pole rzadziej i powiększa (duże plamy), ridge daje grzbiety (skały, kaustyki).
    function fbm(W, H, R, cx, cy, oct, gain = 0.5, step = 1, ridge = false) {
      const w = W / step;
      const h = H / step;
      const f = new Float32Array(w * h);
      let amp = 1;
      for (let k = 0; k < oct; k++) {
        const px = cx << k;
        const py = cy << k;
        const g = grads(px, py, R);
        // losowe przesunięcie oktawy: bez niego linie siatek wszystkich oktaw pokrywają się (m.in. w x = 0,
        // czyli na szwie) i tam szum ma inny charakter; przesunięcie o stałą nie psuje okresowości
        const offU = R() * px;
        const offV = R() * py;
        const i0 = new Int32Array(w);
        const i1 = new Int32Array(w);
        const fxA = new Float32Array(w);
        const sxA = new Float32Array(w);
        for (let x = 0; x < w; x++) {
          const u = (x * px) / w + offU;
          const i = Math.floor(u);
          const t = u - i;
          fxA[x] = t;
          sxA[x] = t * t * t * (t * (t * 6 - 15) + 10);
          i0[x] = (i % px) * 2;
          i1[x] = ((i + 1) % px) * 2;
        }
        for (let y = 0; y < h; y++) {
          const v = (y * py) / h + offV;
          const j = Math.floor(v);
          const fy = v - j;
          const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
          const r0 = (j % py) * px * 2;
          const r1 = ((j + 1) % py) * px * 2;
          const o = y * w;
          for (let x = 0; x < w; x++) {
            const fx = fxA[x];
            const a = r0 + i0[x];
            const b = r0 + i1[x];
            const c = r1 + i0[x];
            const d = r1 + i1[x];
            const na = g[a] * fx + g[a + 1] * fy;
            const nb = g[b] * (fx - 1) + g[b + 1] * fy;
            const nc = g[c] * fx + g[c + 1] * (fy - 1);
            const nd = g[d] * (fx - 1) + g[d + 1] * (fy - 1);
            const sx = sxA[x];
            const ab = na + (nb - na) * sx;
            let n = (ab + (nc + (nd - nc) * sx - ab) * sy) * 1.41;
            if (ridge) { n = 1 - Math.abs(n); n *= n; }
            f[o + x] += amp * n;
          }
        }
        amp *= gain;
      }
      normalize(f);
      return step > 1 ? upsample(f, w, h, step) : f;
    }

    // Próbnik fBm w dowolnym punkcie (do zawijania domeny), wynik ok. −1..1.
    function sampler(W, H, R, cx, cy, oct, gain = 0.5) {
      const L = [];
      let amp = 1;
      let tot = 0;
      for (let k = 0; k < oct; k++) {
        const px = cx << k;
        const py = cy << k;
        L.push({ g: grads(px, py, R), px, py, sx: px / W, sy: py / H, ou: R() * px, ov: R() * py, amp });
        tot += amp;
        amp *= gain;
      }
      const k2 = 2.2 / tot;
      return (x, y) => {
        let s = 0;
        for (let i = 0; i < L.length; i++) {
          const l = L[i];
          s += l.amp * perlin(l.g, l.px, l.py, x * l.sx + l.ou, y * l.sy + l.ov);
        }
        return s * k2;
      };
    }

    // Rozmycie pudełkowe z zawijaniem (dwa przejścia ≈ Gauss), promień r w px.
    function blur(f, W, H, r, passes = 2) {
      let src = f;
      const n = 2 * r + 1;
      const mx = W - 1;
      const my = H - 1;
      for (let p = 0; p < passes; p++) {
        const t = new Float32Array(W * H);
        for (let y = 0; y < H; y++) {
          const o = y * W;
          let s = 0;
          for (let k = -r; k <= r; k++) s += src[o + (k & mx)];
          for (let x = 0; x < W; x++) {
            t[o + x] = s / n;
            s += src[o + ((x + r + 1) & mx)] - src[o + ((x - r) & mx)];
          }
        }
        const u = new Float32Array(W * H);
        for (let x = 0; x < W; x++) {
          let s = 0;
          for (let k = -r; k <= r; k++) s += t[(k & my) * W + x];
          for (let y = 0; y < H; y++) {
            u[y * W + x] = s / n;
            s += t[((y + r + 1) & my) * W + x] - t[((y - r) & my) * W + x];
          }
        }
        src = u;
      }
      return src;
    }

    // Okresowy Voronoi (siatka komórek z losowym punktem): odległość do krawędzi komórki, numer komórki
    // i przesunięcie od punktu komórki (do płaskich ścianek).
    // Oś y liczona ×2, więc komórki są spłaszczone jak teren w rzucie. wx, wy — przesunięcie domeny (poszarpane krawędzie).
    function voronoi(W, H, R, nx, ny, wx = null, wy = null) {
      const cw = W / nx;
      const ch = H / ny;
      const P = new Float32Array(nx * ny * 2);
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          P[(j * nx + i) * 2] = (i + 0.1 + R() * 0.8) * cw;
          P[(j * nx + i) * 2 + 1] = (j + 0.1 + R() * 0.8) * ch;
        }
      }
      // sąsiedzi każdej komórki razem z przesunięciem o okres
      const NB = new Float32Array(nx * ny * 27);
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          let q = (j * nx + i) * 27;
          for (let dj = -1; dj <= 1; dj++) {
            for (let di = -1; di <= 1; di++) {
              const ii = i + di;
              const jj = j + dj;
              const k = mod(jj, ny) * nx + mod(ii, nx);
              NB[q++] = P[k * 2] + Math.floor(ii / nx) * W;
              NB[q++] = P[k * 2 + 1] + Math.floor(jj / ny) * H;
              NB[q++] = k;
            }
          }
        }
      }
      // losowe przesunięcie całego wzoru: punkty nie leżą przy liniach siatki komórek, więc krawędzie gęstnieją
      // przy tych liniach — bez przesunięcia jedna z nich wypadałaby dokładnie na szwie (x = 0, y = 0)
      const offX = R() * cw;
      const offY = R() * ch;
      const edge = new Float32Array(W * H);
      const id = new Int32Array(W * H);
      const id2 = new Int32Array(W * H);
      const ox = new Float32Array(W * H);
      const oy = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const o = y * W + x;
          let px = x + 0.5 + offX;
          let py = y + 0.5 + offY;
          if (wx) {
            px += wx[o];
            py += wy[o];
          }
          px = px < 0 ? px + W : px >= W ? px - W : px;
          py = py < 0 ? py + H : py >= H ? py - H : py;
          const ci = Math.min(nx - 1, Math.floor(px / cw));
          const cj = Math.min(ny - 1, Math.floor(py / ch));
          let q = (cj * nx + ci) * 27;
          let d1 = 1e9;
          let d2 = 1e9;
          let ax = 0;
          let ay = 0;
          let bx = 0;
          let by = 0;
          let best = 0;
          let second = 0;
          for (let k = 0; k < 9; k++, q += 3) {
            const dx = px - NB[q];
            const dy = (py - NB[q + 1]) * 2;
            const d = dx * dx + dy * dy;
            if (d < d1) {
              d2 = d1; bx = ax; by = ay; second = best;
              d1 = d; ax = NB[q]; ay = NB[q + 1]; best = NB[q + 2];
            } else if (d < d2) {
              d2 = d; bx = NB[q]; by = NB[q + 1]; second = NB[q + 2];
            }
          }
          const sep = Math.sqrt((ax - bx) * (ax - bx) + 4 * (ay - by) * (ay - by)) || 1;
          edge[o] = (d2 - d1) / (2 * sep);
          id[o] = best;
          id2[o] = second;
          ox[o] = px - ax;
          oy[o] = py - ay;
        }
      }
      return { edge, id, id2, ox, oy };
    }

    // ---------- bufor koloru i stemple (wszystko zawija się modulo) ----------
    function buf(W, H) {
      return { W, H, c: new Float32Array(W * H * 3) };
    }
    // Stemple rysują tylko wiersze clipLo <= py < clipHi (współrzędne przed zawinięciem). Obiekty sortowane po y
    // zasłaniają się poprawnie wewnątrz faktury, ale części wystające ponad górną krawędź zawijają się na dół
    // i zostałyby przykryte przez obiekty z dołu faktury. Dlatego takie obiekty rysujemy najpierw tylko w wierszach
    // py >= 0, a na koniec ich wystające części (py < 0). Każdy piksel powstaje raz, więc cienkie, półprzezroczyste
    // krawędzie nie robią się przy szwie mocniejsze.
    let clipLo = -Infinity;
    let clipHi = Infinity;
    const clipRows = (lo, hi) => {
      clipLo = lo;
      clipHi = hi;
    };
    // Kierunek do światła (ekran: x w prawo, y w dół, z do widza): z prawej góry.
    const LX = 0.56;
    const LY = -0.4;
    const LZ = 0.72;

    // Wypukły kształt (kamyk, kępka liści, kłos): elipsa obrócona o rot, cieniowana jak kopułka.
    // lobes = [a3, f3, a5, f5] daje nieregularny obrys (kamień zamiast koralika).
    function dome(B, cx, cy, rx, ry, r, g, b, o = {}) {
      const { W, H, c } = B;
      const a = o.a ?? 1;
      const amb = o.amb ?? 0.62;
      const dif = o.dif ?? 0.55;
      const rot = o.rot ?? 0;
      const spec = o.spec ?? 0;
      const lob = o.lobes;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      const ext = Math.max(rx, ry) * (lob ? 1.4 : 1) + 1;
      const x0 = Math.floor(cx - ext);
      const x1 = Math.ceil(cx + ext);
      const y0 = Math.floor(cy - ext);
      const y1 = Math.ceil(cy + ext);
      const edgeW = Math.max(0.6, Math.min(rx, ry));
      for (let py = Math.max(y0, clipLo); py <= y1 && py < clipHi; py++) {
        const yy = (py & (H - 1)) * W;
        for (let px = x0; px <= x1; px++) {
          const qx = px + 0.5 - cx;
          const qy = py + 0.5 - cy;
          let u = (qx * cs + qy * sn) / rx;
          let v = (-qx * sn + qy * cs) / ry;
          if (lob) {
            const th = Math.atan2(v, u);
            const k = 1 + lob[0] * Math.sin(3 * th + lob[1]) + lob[2] * Math.sin(5 * th + lob[3]);
            u /= k;
            v /= k;
          }
          const d2 = u * u + v * v;
          if (d2 > 1.6) continue;
          const d = Math.sqrt(d2);
          const cov = clamp01((1 - d) * edgeW + 0.5) * a;
          if (cov <= 0) continue;
          const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, d2)));
          const nx = u * cs - v * sn;
          const ny = u * sn + v * cs;
          const lam = nx * LX + ny * LY + nz * LZ;
          let sh = amb + dif * (lam > 0 ? lam : lam * 0.35);
          if (spec > 0 && lam > 0.8) sh += spec * (lam - 0.8) * 5;
          const i = (yy + (px & (W - 1))) * 3;
          c[i] += (r * sh - c[i]) * cov;
          c[i + 1] += (g * sh - c[i + 1]) * cov;
          c[i + 2] += (b * sh - c[i + 2]) * cov;
        }
      }
    }

    // Miękki cień (mnożenie) w kształcie elipsy; cień lekko chłodny.
    function shade(B, cx, cy, rx, ry, k) {
      const { W, H, c } = B;
      const x0 = Math.floor(cx - rx - 1);
      const x1 = Math.ceil(cx + rx + 1);
      const y0 = Math.floor(cy - ry - 1);
      const y1 = Math.ceil(cy + ry + 1);
      for (let py = Math.max(y0, clipLo); py <= y1 && py < clipHi; py++) {
        const yy = (py & (H - 1)) * W;
        const v = (py + 0.5 - cy) / ry;
        for (let px = x0; px <= x1; px++) {
          const u = (px + 0.5 - cx) / rx;
          const d2 = u * u + v * v;
          if (d2 >= 1) continue;
          const f = 1 - k * (1 - d2) * (1 - d2);
          const i = (yy + (px & (W - 1))) * 3;
          c[i] *= f;
          c[i + 1] *= f;
          c[i + 2] *= f + (1 - f) * 0.12;
        }
      }
    }

    // Płaska plamka z miękkim brzegiem (porost, kwiatek, odblask).
    function spot(B, cx, cy, rx, ry, r, g, b, a) {
      const { W, H, c } = B;
      const x0 = Math.floor(cx - rx - 1);
      const x1 = Math.ceil(cx + rx + 1);
      const y0 = Math.floor(cy - ry - 1);
      const y1 = Math.ceil(cy + ry + 1);
      const e = Math.max(0.6, Math.min(rx, ry));
      for (let py = Math.max(y0, clipLo); py <= y1 && py < clipHi; py++) {
        const yy = (py & (H - 1)) * W;
        const v = (py + 0.5 - cy) / ry;
        for (let px = x0; px <= x1; px++) {
          const u = (px + 0.5 - cx) / rx;
          const d = Math.sqrt(u * u + v * v);
          const cov = clamp01((1 - d) * e + 0.5) * a;
          if (cov <= 0) continue;
          const i = (yy + (px & (W - 1))) * 3;
          c[i] += (r - c[i]) * cov;
          c[i + 1] += (g - c[i + 1]) * cov;
          c[i + 2] += (b - c[i + 2]) * cov;
        }
      }
    }

    // Źdźbło / łodyga: odcinek zwężający się ku końcowi, kolor od nasady (c0) do czubka (c1).
    function stroke(B, x0, y0, x1, y1, w, c0, c1, a) {
      const { W, H, c } = B;
      const minx = Math.floor(Math.min(x0, x1) - w);
      const maxx = Math.ceil(Math.max(x0, x1) + w);
      const miny = Math.floor(Math.min(y0, y1) - w);
      const maxy = Math.ceil(Math.max(y0, y1) + w);
      const dx = x1 - x0;
      const dy = y1 - y0;
      const L2 = dx * dx + dy * dy || 1e-6;
      for (let py = Math.max(miny, clipLo); py <= maxy && py < clipHi; py++) {
        const yy = (py & (H - 1)) * W;
        for (let px = minx; px <= maxx; px++) {
          const qx = px + 0.5 - x0;
          const qy = py + 0.5 - y0;
          let t = (qx * dx + qy * dy) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = qx - t * dx;
          const ey = qy - t * dy;
          const dist = Math.sqrt(ex * ex + ey * ey);
          const hw = w * 0.5 * (1 - 0.55 * t);
          const cov = clamp01(hw - dist + 0.5) * a;
          if (cov <= 0) continue;
          const i = (yy + (px & (W - 1))) * 3;
          c[i] += (c0[0] + (c1[0] - c0[0]) * t - c[i]) * cov;
          c[i + 1] += (c0[1] + (c1[1] - c0[1]) * t - c[i + 1]) * cov;
          c[i + 2] += (c0[2] + (c1[2] - c0[2]) * t - c[i + 2]) * cov;
        }
      }
    }

    // Cieniowanie rzeźby z mapy wysokości h: zbocza zwrócone w prawo-górę jaśniejsze, cienie chłodniejsze (cool).
    function relief(B, h, k, d = 1, cool = 0.18) {
      const { W, H, c } = B;
      const mx = W - 1;
      const my = H - 1;
      for (let y = 0; y < H; y++) {
        const yu = ((y - d) & my) * W;
        const yd = ((y + d) & my) * W;
        const y0 = y * W;
        for (let x = 0; x < W; x++) {
          const gx = h[y0 + ((x + d) & mx)] - h[y0 + ((x - d) & mx)];
          const gy = h[yd + x] - h[yu + x];
          let s = 1 + k * (-0.85 * gx + 0.5 * gy);
          if (s < 0.25) s = 0.25;
          const i = (y0 + x) * 3;
          const w = (s - 1) * cool;
          c[i] *= s + w;
          c[i + 1] *= s;
          c[i + 2] *= s - w;
        }
      }
    }

    // Mnożenie jasności całego bufora przez pole (np. plamy światła), z siłą k.
    function modulate(B, f, k) {
      const c = B.c;
      for (let i = 0; i < f.length; i++) {
        const m = 1 + f[i] * k;
        c[i * 3] *= m;
        c[i * 3 + 1] *= m;
        c[i * 3 + 2] *= m;
      }
    }

    // Bufor → piksele RGBA (z lekkim ditheringiem, żeby gładkie przejścia nie robiły pasków).
    function finish(B, R) {
      const data = new Uint8ClampedArray(B.W * B.H * 4);
      const c = B.c;
      const dither = new Float32Array(4093);
      for (let i = 0; i < dither.length; i++) dither[i] = R() - 0.5;
      for (let i = 0, j = 0, k = 0; i < c.length; i += 3, j += 4) {
        const n = dither[k];
        k = k + 1 === 4093 ? 0 : k + 1;
        data[j] = c[i] + n;
        data[j + 1] = c[i + 1] + n;
        data[j + 2] = c[i + 2] + n;
        data[j + 3] = 255;
      }
      return { w: B.W, h: B.H, data };
    }

    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const pick = (R, arr) => arr[Math.floor(R() * arr.length)];
    // Kolor z rampy [[t, [r,g,b]], ...] dla t w 0..1.
    function rampColor(stops, t, out = [0, 0, 0]) {
      let k = 0;
      while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      const [t0, a] = stops[k];
      const [t1, b] = stops[k + 1];
      const f = clamp01((t - t0) / (t1 - t0 || 1));
      out[0] = a[0] + (b[0] - a[0]) * f;
      out[1] = a[1] + (b[1] - a[1]) * f;
      out[2] = a[2] + (b[2] - a[2]) * f;
      return out;
    }
    const at = (W, H, x, y) => (Math.floor(y) & (H - 1)) * W + (Math.floor(x) & (W - 1));
    const lobes = (R, k = 1) => [(R() * 0.22 + 0.04) * k, R() * TAU, (R() * 0.12 + 0.02) * k, R() * TAU];

    // Kamyki: cień w lewo-dół, nieregularny obrys, część przysypana ziemią (kolor zbliżony do podłoża).
    function pebbles(B, R, n, rmin, rmax, cols, o = {}) {
      const { W, H, c } = B;
      for (let k = 0; k < n; k++) {
        const x = R() * W;
        const y = R() * H;
        if (o.mask && R() > o.mask[at(W, H, x, y)]) continue;
        const r = rmin + (rmax - rmin) * Math.pow(R(), o.pow ?? 2.2);
        const i = at(W, H, x, y) * 3;
        let col = mul(pick(R, cols), 0.86 + R() * 0.26);
        const dust = (o.dust ?? 0.35) * R();
        col = mix(col, [c[i], c[i + 1], c[i + 2]], dust);
        const ry = r * (0.5 + R() * 0.22);
        const rot = (R() - 0.5) * 0.9;
        shade(B, x - r * 0.55, y + ry * 0.3, r * 1.25, ry * 1.1, o.shadow ?? 0.4);
        dome(B, x, y, r, ry, col[0], col[1], col[2], { rot, amb: 0.56, dif: 0.62, spec: o.spec ?? 0.03, lobes: r > 1.2 ? lobes(R) : null });
      }
    }

    // ---------- łąka: trawa i sucha trawa ----------
    function meadow(seed, P) {
      const W = 512;
      const H = 512;
      const R = rng(seed);
      const B = buf(W, H);
      const c = B.c;
      // plamy łąki w skali 20–60 px (1–2 m); większa zmienność należy do silnika, bo w skali okresu faktury widać by było powtarzanie
      const big = fbm(W, H, R, 2, 4, 3, 0.5, 4);
      const mid = fbm(W, H, R, 10, 20, 3, 0.5, 2);
      const small = fbm(W, H, R, 24, 48, 2, 0.5, 2);
      const clump = fbm(W, H, R, 80, 160, 1, 0.5, 1);
      const sheen = fbm(W, H, R, 8, 16, 2, 0.5, 2);
      const hueN = fbm(W, H, R, 10, 20, 2, 0.5, 2);
      const wet = new Float32Array(W * H);
      const tmp = [0, 0, 0];
      for (let i = 0; i < W * H; i++) {
        wet[i] = sstep(-1.7, 1.7, big[i] * 0.06 + mid[i] * 0.66 + small[i] * 0.6 + P.wetBias);
        rampColor(P.ground, wet[i], tmp);
        const k = 0.88 + 0.12 * clump[i] + (R() - 0.5) * 0.1;
        c[i * 3] = tmp[0] * k;
        c[i * 3 + 1] = tmp[1] * k;
        c[i * 3 + 2] = tmp[2] * k;
      }
      // Gołe placki ziemi na suchych miejscach (bareM: tam źdźbła rzadsze, kępki omijają).
      const bareM = new Float32Array(W * H);
      if (P.bare) {
        for (let i = 0; i < W * H; i++) {
          const bw = P.bareW || [0.55, 0.7, 0.1, -0.25];
          const b = sstep(P.bare[0], P.bare[1], -mid[i] * bw[0] - small[i] * bw[1] - big[i] * bw[2] - clump[i] * bw[3]);
          bareM[i] = b;
          if (b <= 0) continue;
          const k = 0.92 + (R() - 0.5) * 0.16;
          c[i * 3] += (P.soil[0] * k - c[i * 3]) * b;
          c[i * 3 + 1] += (P.soil[1] * k - c[i * 3 + 1]) * b;
          c[i * 3 + 2] += (P.soil[2] * k - c[i * 3 + 2]) * b;
        }
      }
      // Źdźbła na rozrzuconej siatce, wiersz po wierszu (niższe zasłaniają wyższe).
      // krok dobrany tak, żeby siatka mieściła się w fakturze całkowitą liczbę razy (nasady w [0, H), bez podwójnej gęstości na szwie)
      const stx = W / Math.round(W / P.step);
      const sty = H / Math.round(H / P.step);
      const edgeBlades = [];
      for (let gy = 0; gy < H - 1e-6; gy += sty) {
        for (let gx = 0; gx < W - 1e-6; gx += stx) {
          const x = gx + R() * stx;
          const y = Math.min(H - 1e-3, gy + R() * sty);
          const i = at(W, H, x, y);
          const w = wet[i];
          if (R() > P.density(w, clump[i]) * (1 - bareM[i] * (P.bareThin || 0))) continue;
          let col = rampColor(P.blade, clamp01(w + (R() - 0.5) * P.jitter));
          if (R() < P.straw(w)) col = mix(pick(R, P.strawCols), col, R() * 0.35);
          col = mul(col, 0.8 + R() * 0.3 + clump[i] * 0.07 + small[i] * 0.03);
          // odmiany traw: plamy bardziej sinozielone i bardziej żółtawe
          const hv = hueN[i] * P.hue;
          col[0] *= 1 + hv * 0.035;
          col[1] *= 1 + hv * 0.012;
          col[2] *= 1 - hv * 0.07;
          const len = P.len * (0.55 + R() * 0.9) * (0.8 + 0.35 * w);
          const ang = (R() - 0.5) * P.spread + P.lean + sheen[i] * 0.06;
          const lit = 1 + 0.2 * Math.sin(ang);
          const tip = P.tip * lit * (1 + 0.03 * sheen[i]);
          const x1 = x + Math.sin(ang) * len;
          const y1 = y - Math.cos(ang) * len * 0.9;
          const c0 = mul(col, P.base);
          const c1 = mul(col, tip);
          const head = P.seedHeads && R() < P.seedHeads * (1 - w);
          const edge = y1 < 3;
          if (edge) {
            edgeBlades.push([x, y, x1, y1, c0, c1, head]);
            clipRows(0, Infinity);
          }
          stroke(B, x, y, x1, y1, P.width, c0, c1, 0.92);
          if (head) spot(B, x1, y1, 0.7, 0.9, 226, 214, 172, 0.7);
          if (edge) clipRows(-Infinity, Infinity);
        }
      }
      // czubki wystające ponad górną krawędź leżą przed źdźbłami z dołu faktury (zob. clipLo/clipHi)
      clipRows(-Infinity, 0);
      for (const [x, y, x1, y1, c0, c1, head] of edgeBlades) {
        stroke(B, x, y, x1, y1, P.width, c0, c1, 0.92);
        if (head) spot(B, x1, y1, 0.7, 0.9, 226, 214, 172, 0.7);
      }
      clipRows(-Infinity, Infinity);
      // Kępki: cień u nasady w lewo-dół i wachlarz dłuższych źdźbeł.
      const tufts = Math.floor(W * H * P.tufts);
      for (let n = 0; n < tufts; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        const w = wet[i];
        if (R() > 0.4 + mid[i] * 0.2 || bareM[i] > 0.6) continue;
        const size = P.tuftSize * (0.6 + R() * 0.8);
        shade(B, x - size * 0.5, y + 0.3, size * 0.95, size * 0.3, P.tuftShadow);
        let base = rampColor(P.tuft, clamp01(w + (R() - 0.5) * 0.4));
        if (R() < P.straw(w) * 0.8) base = mix(pick(R, P.strawCols), base, 0.25);
        const blades = 6 + Math.floor(R() * 8);
        for (let k = 0; k < blades; k++) {
          const ang = (k / (blades - 1) - 0.5) * 1.4 + (R() - 0.5) * 0.4 + P.lean;
          const len = size * (0.7 + R() * 0.6) * (1 - Math.abs(ang) * 0.3);
          const bx = x + (R() - 0.5) * size * 0.5;
          const by = y + (R() - 0.5) * size * 0.15;
          const col = mul(base, 0.85 + R() * 0.35);
          const lit = 1 + 0.25 * Math.sin(ang);
          stroke(B, bx, by, bx + Math.sin(ang) * len, by - Math.cos(ang) * len * 0.9, P.width * 1.1, mul(col, 0.52), mul(col, 1.24 * lit), 0.95);
        }
      }
      // Koniczyna i drobne kwiaty — rzadko, w skupiskach.
      for (let n = 0; n < P.flowerGroups; n++) {
        const cx = R() * W;
        const cy = R() * H;
        const col = R() < 0.12 ? P.rareFlower : pick(R, P.flowers);
        const cnt = 2 + Math.floor(R() * 5);
        const clover = R() < P.clover;
        for (let k = 0; k < cnt; k++) {
          const x = cx + (R() - 0.5) * 18;
          const y = cy + (R() - 0.5) * 8;
          if (clover) {
            for (let l = 0; l < 3; l++) dome(B, x + (R() - 0.5) * 3, y + 1 + (R() - 0.5) * 1.4, 1.1, 0.8, 70, 98, 44, { amb: 0.55, dif: 0.6 });
          }
          const r = 0.55 + R() * 0.45;
          shade(B, x - 0.9, y + 0.5, r * 1.6, r * 0.8, 0.22);
          dome(B, x, y - 1, r, r * 0.85, col[0], col[1], col[2], { amb: 0.78, dif: 0.35 });
        }
      }
      // Plamy światła i cienia w średniej skali, żeby z daleka nie było płasko. Bujniejsze (wilgotniejsze) płaty
      // są ciemniejsze — ten sam znak co rampa koloru (wet z mid i small), inaczej modulacja znosi się z rampą.
      for (let i = 0; i < W * H; i++) {
        // miękkie ograniczenie skrajnych plam: najciemniejsze i najjaśniejsze najbardziej zdradzają powtarzanie faktury
        const m = mid[i] / (1 + Math.abs(mid[i]) * 0.4);
        const k = P.bright * (1 - m * P.midK + big[i] * 0.004 + sheen[i] * 0.006 - small[i] * P.smallK);
        c[i * 3] *= k;
        c[i * 3 + 1] *= k;
        c[i * 3 + 2] *= k;
      }
      return finish(B, R);
    }

    function grass(seed = 1) {
      return meadow(seed * 31 + 3, {
        wetBias: 0.35,
        // późne lato: oliwkowa szarozieleń, nie wiosenny trawnik
        ground: [[0, [92, 85, 60]], [0.5, [77, 77, 52]], [1, [65, 69, 46]]],
        blade: [[0, [172, 161, 116]], [0.3, [151, 147, 102]], [0.65, [129, 131, 88]], [1, [111, 118, 78]]],
        tuft: [[0, [150, 143, 98]], [0.5, [117, 122, 76]], [1, [94, 106, 65]]],
        // gleba między kępami (czerwonawa terra rossa, w cieniu kęp ciemniejsza niż ubita droga):
        // głównie w skali kęp (clump), rzadziej w większych suchych płatach; ok. 11% powierzchni
        soil: [150, 126, 96],
        bare: [0.55, 1.45],
        bareW: [0.35, 0.5, 0.05, 0.5],
        bareThin: 0.88,
        midK: 0.06,
        smallK: 0.03,
        strawCols: [[190, 176, 124], [174, 160, 108], [202, 188, 138]],
        hue: 0.55,
        bright: 1.13,
        tuftShadow: 0.2,
        straw: (w) => 0.24 * (1 - w) + 0.04,
        density: (w) => 0.86 + 0.14 * w,
        flowers: [[236, 234, 222], [232, 230, 214], [226, 200, 82]],
        rareFlower: [178, 156, 196],
        flowerGroups: 46,
        clover: 0.5,
        step: 1.9,
        len: 5.2,
        width: 1.05,
        spread: 1.0,
        lean: 0.12,
        jitter: 0.5,
        base: 0.62,
        tip: 1.14,
        tufts: 0.0026,
        tuftSize: 8,
      });
    }

    function dryGrass(seed = 1) {
      return meadow(seed * 37 + 5, {
        wetBias: -0.85,
        midK: -0.03,
        smallK: -0.025,
        ground: [[0, [160, 134, 92]], [0.6, [134, 114, 72]], [1, [96, 92, 52]]],
        soil: [178, 152, 110],
        bare: [0.55, 1.6],
        blade: [[0, [218, 196, 134]], [0.4, [206, 180, 112]], [0.7, [182, 162, 94]], [1, [134, 134, 66]]],
        tuft: [[0, [212, 186, 120]], [0.6, [186, 160, 96]], [1, [124, 126, 60]]],
        strawCols: [[226, 208, 152], [210, 184, 120], [192, 164, 100], [196, 182, 140]],
        hue: 0.6,
        bright: 1.04,
        tuftShadow: 0.22,
        straw: (w) => 0.4 * (1 - w),
        density: (w, cl) => 0.5 + 0.35 * w + 0.12 * cl,
        flowers: [[242, 238, 222], [222, 196, 92]],
        rareFlower: [196, 120, 160],
        flowerGroups: 12,
        clover: 0,
        seedHeads: 0.07,
        step: 2.0,
        len: 6.4,
        width: 1.0,
        spread: 1.2,
        lean: 0.2,
        jitter: 0.5,
        base: 0.66,
        tip: 1.12,
        tufts: 0.0034,
        tuftSize: 9,
      });
    }

    // ---------- ziemia, piasek ----------
    function dirt(seed = 1) {
      const W = 512;
      const H = 512;
      const R = rng(seed * 41 + 7);
      const B = buf(W, H);
      const c = B.c;
      const low = fbm(W, H, R, 4, 8, 3, 0.5, 2);
      const grit = fbm(W, H, R, 64, 128, 2, 0.6);
      const colBig = fbm(W, H, R, 3, 6, 3, 0.5, 4);
      const colMid = fbm(W, H, R, 12, 24, 3, 0.5, 2);
      const stoneM = fbm(W, H, R, 6, 12, 3, 0.5, 4);
      const crackM = fbm(W, H, R, 8, 16, 2, 0.5, 2);
      const fineC = fbm(W, H, R, 32, 64, 2, 0.5, 2);
      const ww = fbm(W, H, R, 12, 24, 3, 0.5, 2);
      const wv = fbm(W, H, R, 12, 24, 3, 0.5, 2);
      for (let i = 0; i < W * H; i++) { ww[i] *= 3.5; wv[i] *= 1.8; }
      const vor = voronoi(W, H, R, 16, 32, ww, wv);
      // ślady ubijania wzdłuż obu osi izometrycznych (słabe, rozmyte pasma); pole 512×256, bo po ścięciu
      // o x/2 przesunięcie o 512 px w poziomie daje 256 px w pionie — okres musi się zgadzać
      const trackA = fbm(W, 256, R, 2, 32, 2, 0.5, 2);
      const stops = [[0, [146, 116, 80]], [0.4, [166, 137, 98]], [0.7, [180, 153, 112]], [1, [196, 172, 132]]];
      const tmp = [0, 0, 0];
      const hgt = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          rampColor(stops, sstep(-2.6, 2.6, colBig[i] * 0.15 + colMid[i] * 0.45 + fineC[i] * 0.3 + low[i] * 0.12 - grit[i] * 0.2), tmp);
          // drobne ziarno: jasność i lekko barwa
          const g = 1 + (R() - 0.5) * 0.12;
          const h = (R() - 0.5) * 6;
          // pasma ubitej ziemi: próbka pola pasm w układzie obróconym o ±26.6° (okres zgodny z fakturą)
          const ta = trackA[((y - (x >> 1)) & 255) * W + (x & 511)];
          const tb = trackA[((y + (x >> 1) + 128) & 255) * W + ((x + 256) & 511)];
          const tr = 1 - 0.035 * (sstep(0.8, 2, ta) + sstep(0.8, 2, tb));
          c[i * 3] = (tmp[0] * g + h) * tr;
          c[i * 3 + 1] = tmp[1] * g * tr;
          c[i * 3 + 2] = (tmp[2] * g - h * 0.5) * tr;
          hgt[i] = low[i] * 0.8 + grit[i] * 0.14;
        }
      }
      relief(B, hgt, 0.26, 1, 0.12);
      // drobne zagłębienia ciemniejsze (kurz w porach)
      for (let i = 0; i < W * H; i++) {
        const k = 1 - 0.06 * sstep(0.4, 2, -grit[i]);
        c[i * 3] *= k;
        c[i * 3 + 1] *= k;
        c[i * 3 + 2] *= k;
      }
      // Rzadkie, poszarpane pęknięcia ubitej ziemi.
      for (let i = 0; i < W * H; i++) {
        const m = sstep(0.7, 1.9, crackM[i]);
        if (m <= 0) continue;
        const e = vor.edge[i];
        const wd = 0.25 + 0.45 * m;
        if (e > wd + 1) continue;
        const k = 1 - 0.27 * m * clamp01(wd + 0.5 - e);
        c[i * 3] *= k;
        c[i * 3 + 1] *= k;
        c[i * 3 + 2] *= k;
      }
      const stoneMask = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) stoneMask[i] = 0.35 + 0.65 * sstep(-0.6, 1.4, stoneM[i]);
      // ziarenka, żwir, kamyki, kilka większych kamieni
      for (let n = 0; n < 14000; n++) {
        const x = R() * W;
        const y = R() * H;
        const v = R() < 0.5 ? 0.66 + R() * 0.14 : 1.14 + R() * 0.18;
        const i = at(W, H, x, y) * 3;
        spot(B, x, y, 0.45 + R() * 0.4, 0.35 + R() * 0.2, c[i] * v, c[i + 1] * v, c[i + 2] * v, 0.85);
      }
      const stones = [[190, 176, 150], [164, 150, 128], [136, 116, 92], [214, 204, 184], [172, 132, 98], [156, 146, 130]];
      pebbles(B, R, 3400, 0.55, 1.5, stones, { mask: stoneMask, shadow: 0.34, dust: 0.25 });
      pebbles(B, R, 760, 1.4, 3.2, stones, { mask: stoneMask, shadow: 0.42, dust: 0.2 });
      pebbles(B, R, 56, 3, 5.5, stones, { mask: stoneMask, shadow: 0.5, dust: 0.15 });
      return finish(B, R);
    }

    function sandBase(seed, P) {
      const W = 512;
      const H = 512;
      const R = rng(seed);
      const B = buf(W, H);
      const c = B.c;
      const big = fbm(W, H, R, 2, 4, 3, 0.5, 4);
      const mid = fbm(W, H, R, 10, 20, 3, 0.5, 2);
      const warp = sampler(W, H, R, 3, 6, 3);
      const amp = fbm(W, H, R, 3, 6, 3, 0.5, 4);
      const fineH = fbm(W, H, R, 96, 192, 1, 0.5);
      const hgt = new Float32Array(W * H);
      const tmp = [0, 0, 0];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          // zmarszczki wiatrowe: łagodny stok nawietrzny, krótszy zawietrzny (bez ostrej krawędzi)
          const ph = ((x * P.kx) / W + (y * P.ky) / H + warp(x, y) * P.warp) * TAU;
          const wave = Math.sin(ph) + 0.28 * Math.sin(2 * ph + 0.6);
          const rt = P.rippleT || [-1.2, 1.2];
          const a = (P.rippleMin + (1 - P.rippleMin) * sstep(rt[0], rt[1], amp[i])) * P.ripple;
          hgt[i] = wave * a + fineH[i] * P.rough + big[i] * 0.4;
          rampColor(P.stops, sstep(-2.4, 2.4, big[i] * 0.18 + mid[i] * 0.6), tmp);
          const g = 1 + (R() - 0.5) * P.grain;
          const hue = (R() - 0.5) * P.grain * 40;
          c[i * 3] = tmp[0] * g + hue;
          c[i * 3 + 1] = tmp[1] * g;
          c[i * 3 + 2] = tmp[2] * g - hue;
        }
      }
      relief(B, hgt, P.relief, 1, 0.07);
      // ciemniejsze ziarna minerałów i iskierki kwarcu
      for (let n = 0; n < W * H * P.specks; n++) {
        const x = Math.floor(R() * W);
        const y = Math.floor(R() * H);
        const i = (y * W + x) * 3;
        const k = R() < 0.45 ? 0.76 + R() * 0.12 : 1.1 + R() * 0.08;
        c[i] *= k;
        c[i + 1] *= k;
        c[i + 2] *= k * (k < 1 ? 0.98 : 1.02);
      }
      return { B, R, big, W, H };
    }

    function sand(seed = 1) {
      const { B, R } = sandBase(seed * 43 + 11, {
        kx: 4, ky: 92, warp: 1.3, ripple: 0.2, rippleMin: 0.02, rippleT: [-0.2, 1.4], rough: 0.025, relief: 0.5, grain: 0.09, specks: 0.026,
        // greckie plaże: piasek szarawy, nie tropikalnie jasny
        stops: [[0, [194, 176, 138]], [0.5, [207, 191, 154]], [1, [219, 205, 172]]],
      });
      // otoczaki z wapienia (szare i białe), skupione w płatach żwiru
      const shingle = fbm(B.W, B.H, R, 4, 8, 3, 0.5, 4);
      const pm = new Float32Array(B.W * B.H);
      for (let i = 0; i < pm.length; i++) pm[i] = 0.25 + 0.75 * sstep(-0.8, 1.2, shingle[i]);
      const lime = [[226, 222, 212], [208, 204, 194], [186, 182, 172], [160, 156, 148], [236, 232, 222], [196, 186, 168], [142, 136, 128]];
      pebbles(B, R, 1000, 0.75, 1.5, lime, { mask: pm, shadow: 0.32, spec: 0.08, dust: 0.22, pow: 1.6 });
      for (let i = 0; i < pm.length; i++) pm[i] = sstep(-0.3, 1.3, shingle[i]);
      pebbles(B, R, 900, 1.5, 3, lime, { mask: pm, shadow: 0.42, spec: 0.1, dust: 0.1, pow: 1.5 });
      // drobne kawałki muszelek i suchych wodorostów
      for (let n = 0; n < 40; n++) {
        const x = R() * B.W;
        const y = R() * B.H;
        const a = R() * TAU;
        stroke(B, x, y, x + Math.cos(a) * 3, y + Math.sin(a) * 1.5, 0.8, [92, 78, 56], [110, 96, 70], 0.55);
      }
      return finish(B, R);
    }

    function wetSand(seed = 1) {
      const { B, R, big, W, H } = sandBase(seed * 47 + 13, {
        kx: 2, ky: 30, warp: 1.0, ripple: 0.2, rippleMin: 0.15, rough: 0.02, relief: 0.5, grain: 0.05, specks: 0.012,
        stops: [[0, [150, 128, 94]], [0.5, [160, 138, 102]], [1, [170, 150, 114]]],
      });
      const c = B.c;
      // połysk mokrej powierzchni: szerokie, łagodne rozjaśnienie w kolorze nieba
      const sheen = fbm(W, H, R, 2, 10, 3, 0.5, 2);
      for (let i = 0; i < W * H; i++) {
        const s = sstep(-0.6, 2.6, sheen[i] * 0.8 + big[i] * 0.3) * 0.16;
        c[i * 3] += (188 - c[i * 3]) * s;
        c[i * 3 + 1] += (188 - c[i * 3 + 1]) * s;
        c[i * 3 + 2] += (178 - c[i * 3 + 2]) * s;
        // najmokrzejsze smugi odbijają chłodne niebo
        const sky = sstep(1.2, 2.6, sheen[i]) * 0.12;
        c[i * 3] += (176 - c[i * 3]) * sky;
        c[i * 3 + 1] += (190 - c[i * 3 + 1]) * sky;
        c[i * 3 + 2] += (196 - c[i * 3 + 2]) * sky;
      }
      // linie zostawione przez fale: cienka jasna kreska piany z wilgotnym, ciemniejszym pasem pod nią
      for (let l = 0; l < 4; l++) {
        const y0 = (l + R() * 0.6) * (H / 4);
        const m1 = 1 + Math.floor(R() * 2);
        const p1 = R() * TAU;
        const m2 = 3 + Math.floor(R() * 3);
        const p2 = R() * TAU;
        const am = 6 + R() * 8;
        for (let x = 0; x < W; x += 0.5) {
          const t = (x / W) * TAU;
          const y = y0 + Math.sin(t * m1 + p1) * am + Math.sin(t * m2 + p2) * am * 0.3;
          const fade = 0.5 + 0.5 * Math.sin(t * (m1 + 2) + p2);
          if (fade < 0.2) continue;
          shade(B, x, y + 2.2, 1.2, 1.8, 0.035 * fade);
          spot(B, x, y, 0.9, 0.55, 204, 198, 178, 0.12 * fade);
        }
      }
      // dziurki po krabach i drobne muszelki
      for (let n = 0; n < 160; n++) {
        const x = R() * W;
        const y = R() * H;
        if (R() < 0.5) {
          shade(B, x, y, 0.9, 0.6, 0.5);
          spot(B, x + 0.7, y - 0.4, 0.6, 0.35, 186, 168, 136, 0.35);
        } else {
          dome(B, x, y, 0.9, 0.6, 226, 220, 206, { amb: 0.7, dif: 0.4, spec: 0.2 });
        }
      }
      // drobne odblaski wody w zagłębieniach
      for (let n = 0; n < 220; n++) {
        const x = R() * W;
        const y = R() * H;
        spot(B, x, y, 1 + R() * 1.6, 0.4, 236, 238, 230, 0.25 + R() * 0.25);
      }
      return finish(B, R);
    }

    // ---------- płyty: bruk z wapienia i bloki nabrzeża ----------
    // Rzędy płyt wzdłuż osi gx (na ekranie w dół-w prawo), w każdym rzędzie płyty różnej długości (przewiązanie).
    // Całość okresowa co 8 pól, więc faktura 512×256 zawija się zgodnie z siatką mapy, jeśli wzorzec zaczyna się w (0,0) świata.
    function slabs(seed, P) {
      const W = 512;
      const H = 256;
      const R = rng(seed);
      const B = buf(W, H);
      const c = B.c;
      const per = 8;
      const minL = Math.min(...P.lengths);
      // szerokości rzędów: w każdym pasie jednego pola sumują się do 1, więc brzeg placu (całe pola) wypada na spoinie
      const widths = [];
      for (let t = 0; t < per; t++) widths.push(...pick(R, P.split));
      const courses = [];
      let y0 = 0;
      for (const wv of widths) {
        const cuts = [];
        const off = R() * per;
        let len = 0;
        while (len < per - 1e-6) {
          let l = pick(R, P.lengths);
          if (per - (len + l) < minL - 1e-6) l = per - len;
          cuts.push(off + len);
          len += l;
        }
        const list = cuts.map((s, k) => ({
          s,
          e: k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + per,
          tone: R(),
          warm: R() * 1.3 - 0.3,
          mixW: R(),
          tu: (R() - 0.5) * 2,
          tv: (R() - 0.5) * 2,
          crack: R() < P.crackP ? { a: (R() - 0.5) * 1.2 + (R() < 0.5 ? 0 : Math.PI / 2), o: (R() - 0.5) * 0.5 } : null,
          corner: R() < P.cornerP ? { u: R() < 0.5 ? 0 : 1, v: R() < 0.5 ? 0 : 1, r: P.cornerR * (0.5 + R()) } : null,
          dirty: R(),
          blot: R() < P.blotP ? { u: 0.2 + R() * 0.6, v: 0.2 + R() * 0.6, r: 3 + R() * 6, k: 0.06 + R() * 0.1 } : null,
        }));
        courses.push({ y0, y1: y0 + wv, slabs: list });
        y0 += wv;
      }
      const wA = fbm(W, H, R, 8, 4, 4, 0.55);
      const wB = fbm(W, H, R, 16, 8, 3, 0.55);
      const fine = fbm(W, H, R, 64, 32, 2, 0.6);
      const chipLo = fbm(W, H, R, 16, 8, 2, 0.5);
      const chipHi = fbm(W, H, R, 128, 64, 1, 0.5);
      const stain = fbm(W, H, R, 4, 2, 3, 0.5, 2);
      const moss = fbm(W, H, R, 6, 3, 3, 0.5, 2);
      const jointN = fbm(W, H, R, 8, 4, 2, 0.5, 2);
      // patyna: szarawe, ciemniejsze płaty na mniej uczęszczanych miejscach (porosty skorupiaste, brud)
      const patina = fbm(W, H, R, 6, 3, 3, 0.5, 2);
      const UNIT = 28.62; // px prostopadle na jedno pole
      const tmp = [0, 0, 0];
      const L = P.limestone;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const sx = (x + 0.5) / 32;
          const sy = (y + 0.5) / 16;
          let gx = mod((sx + sy) / 2, per);
          const gy = mod((sy - sx) / 2, per);
          let ci = 0;
          while (ci < courses.length - 1 && gy >= courses[ci].y1) ci++;
          const co = courses[ci];
          let sl = co.slabs[co.slabs.length - 1];
          let gxs = gx;
          for (const s of co.slabs) {
            let g2 = gx;
            if (g2 < s.s) g2 += per;
            if (g2 < s.e) { sl = s; gxs = g2; break; }
          }
          gx = gxs;
          const du0 = (gx - sl.s) * UNIT;
          const du1 = (sl.e - gx) * UNIT;
          const dv0 = (gy - co.y0) * UNIT;
          const dv1 = (co.y1 - gy) * UNIT;
          const cu = Math.min(du0, du1);
          const cv = Math.min(dv0, dv1);
          let e = Math.min(cu, cv);
          const rr = P.round;
          if (cu < rr && cv < rr) e = rr - Math.sqrt((rr - cu) * (rr - cu) + (rr - cv) * (rr - cv));
          const u = (gx - sl.s) / (sl.e - sl.s);
          const v = (gy - co.y0) / (co.y1 - co.y0);
          if (sl.corner) {
            const du = (u - sl.corner.u) * (sl.e - sl.s) * UNIT;
            const dv = (v - sl.corner.v) * (co.y1 - co.y0) * UNIT;
            const dc = Math.sqrt(du * du + dv * dv) + chipHi[i] * 0.8;
            e = Math.min(e, dc - sl.corner.r);
          }
          // szerokość fugi zmienia się wzdłuż spoin
          const jw = P.joint * (0.7 + 0.6 * sstep(-1.5, 1.5, jointN[i]));
          // odpryski krawędzi: poszarpane (szum drobny), tylko na niektórych odcinkach (szum grubszy)
          const chipD = Math.max(0, chipLo[i] - P.chipT) * P.chip * (0.6 + 0.4 * chipHi[i]);
          const inChip = e > jw && e < jw + chipD;
          // głębokość odprysku: 0 przy fudze, 1 przy krawędzi nienaruszonej powierzchni
          const chipT = inChip ? (e - jw) / chipD : 1;
          // od której krawędzi jest najbliżej — do oświetlenia fazy
          let ndot;
          if (cv <= cu) ndot = dv0 < dv1 ? 0.95 : -0.95; // prawa-górna jasna, lewa-dolna w cieniu
          else ndot = du0 < du1 ? -0.4 : 0.4;
          // kolor kamienia
          const mott = wA[i] * sl.mixW + wB[i] * (1 - sl.mixW);
          rampColor(L, clamp01(0.5 + (sl.tone - 0.5) * P.toneVar + mott * P.mottle + stain[i] * 0.06 + fine[i] * P.fineK), tmp);
          let k = 1 + (sl.tu * (u - 0.5) + sl.tv * (v - 0.5)) * P.tilt + (R() - 0.5) * P.grain;
          k *= 1 - P.grime * (0.5 + sl.dirty) * sstep(jw + P.grimeW, jw, e);
          k *= 1 + ndot * P.bevelK * sstep(jw + P.bevel, jw, e);
          // odprysk: chropowate wgłębienie — najciemniej przy fudze, ziarniste, z jasną albo ciemną krawędzią
          if (inChip) k *= 0.7 + 0.2 * chipT + 0.08 * chipHi[i] + (chipT > 0.75 ? 0.1 * ndot : 0);
          // patyna i pory wapienia
          const pt = sstep(0.2, 1.6, patina[i]) * P.patina;
          k *= 1 - pt * 0.12;
          // plamy (sadza, wino, oliwa) na niektórych płytach
          if (sl.blot) {
            const bu = (u - sl.blot.u) * (sl.e - sl.s) * UNIT;
            const bv = (v - sl.blot.v) * (co.y1 - co.y0) * UNIT * 2;
            const bd = Math.sqrt(bu * bu + bv * bv) / sl.blot.r + chipLo[i] * 0.25;
            if (bd < 1) k *= 1 - sl.blot.k * (1 - bd * bd);
          }
          if (sl.crack) {
            const ca = Math.cos(sl.crack.a);
            const sa = Math.sin(sl.crack.a);
            const lu = (u - 0.5) * (sl.e - sl.s);
            const lv = (v - 0.5) * (co.y1 - co.y0);
            const dl = Math.abs(lu * sa - lv * ca - sl.crack.o * 0.3) * UNIT + chipHi[i] * 0.9 + chipLo[i] * 0.6;
            if (dl < 0.9) k *= 1 - 0.3 * clamp01(0.9 - dl);
          }
          const warm = sl.warm * P.warm;
          let r = tmp[0] * k + warm - pt * 4;
          let g = tmp[1] * k;
          let b = tmp[2] * k - warm + pt * 3;
          // fuga: ziemia i kurz, w wilgotnych miejscach mech
          const jc = clamp01(jw + 0.5 - e);
          if (jc > 0) {
            const ms = sstep(0.3, 1.4, moss[i]) * P.moss;
            const jk = 0.82 + R() * 0.3;
            const jr = (P.jointCol[0] + (P.mossCol[0] - P.jointCol[0]) * ms) * jk;
            const jg = (P.jointCol[1] + (P.mossCol[1] - P.jointCol[1]) * ms) * jk;
            const jb = (P.jointCol[2] + (P.mossCol[2] - P.jointCol[2]) * ms) * jk;
            r += (jr - r) * jc;
            g += (jg - g) * jc;
            b += (jb - b) * jc;
          }
          c[i * 3] = r;
          c[i * 3 + 1] = g;
          c[i * 3 + 2] = b;
        }
      }
      // dziurki w wapieniu, porosty
      for (let n = 0; n < W * H * P.pits; n++) {
        const x = R() * W;
        const y = R() * H;
        const r = 0.4 + R() * 0.9;
        shade(B, x, y, r, r * 0.6, 0.3);
        spot(B, x + r * 0.5, y - r * 0.3, r * 0.5, r * 0.3, 236, 228, 210, 0.2);
      }
      for (let n = 0; n < P.lichen; n++) {
        const x = R() * W;
        const y = R() * H;
        const r = 0.8 + R() * 2.2;
        const col = pick(R, P.lichenCols);
        spot(B, x, y, r, r * 0.55, col[0], col[1], col[2], 0.25 + R() * 0.25);
      }
      return finish(B, R);
    }

    function paving(seed = 1) {
      return slabs(seed * 53 + 17, {
        split: [[0.5, 0.5], [0.5, 0.5], [0.375, 0.625], [0.625, 0.375], [1], [0.25, 0.75], [0.75, 0.25]],
        lengths: [0.75, 1, 1, 1.25, 1.5],
        limestone: [[0, [190, 178, 154]], [0.5, [211, 201, 179]], [1, [228, 220, 200]]],
        toneVar: 0.34,
        mottle: 0.14,
        fineK: 0.06,
        blotP: 0.12,
        warm: 7,
        round: 1.4,
        chip: 2,
        chipT: 0.85,
        tilt: 0.045,
        grain: 0.05,
        grime: 0.09,
        grimeW: 5,
        joint: 0.75,
        bevel: 1.8,
        bevelK: 0.07,
        crackP: 0.09,
        cornerP: 0.05,
        cornerR: 4,
        jointCol: [128, 114, 92],
        mossCol: [88, 96, 54],
        moss: 0.5,
        pits: 0.0035,
        patina: 1,
        lichen: 60,
        lichenCols: [[232, 230, 220], [160, 156, 144], [206, 198, 154]],
      });
    }

    function quay(seed = 1) {
      return slabs(seed * 59 + 19, {
        split: [[1], [1], [0.5, 0.5], [0.625, 0.375]],
        lengths: [1.25, 1.5, 2, 2.5],
        limestone: [[0, [134, 126, 110]], [0.5, [160, 152, 135]], [1, [182, 174, 156]]],
        toneVar: 0.32,
        mottle: 0.15,
        fineK: 0.07,
        blotP: 0.2,
        warm: 7,
        round: 2.2,
        chip: 3.2,
        chipT: 0.7,
        tilt: 0.06,
        grain: 0.07,
        grime: 0.14,
        grimeW: 8,
        joint: 1.1,
        bevel: 3,
        bevelK: 0.12,
        crackP: 0.16,
        cornerP: 0.1,
        cornerR: 6,
        jointCol: [80, 72, 60],
        mossCol: [66, 78, 48],
        moss: 0.7,
        pits: 0.004,
        patina: 1.3,
        lichen: 90,
        lichenCols: [[214, 212, 204], [124, 120, 110], [196, 176, 112]],
      });
    }

    // ---------- skała ----------
    // Wapień krasowy: bloki z zaokrąglonymi krawędziami; tylko część spoin (ok. 40%) rozmyta w szerokie szczeliny
    // z czerwoną ziemią, kępami makii i suchej trawy, reszta to wąskie, ledwie widoczne złącza. Żłobkowanie (karren)
    // z grzbietowego szumu w dwóch skalach, żłobki spływają w dół stoku (na ekranie pionowo), jamki, porosty.
    function rock(seed = 1) {
      const W = 512;
      const H = 512;
      const R = rng(seed * 61 + 23);
      const B = buf(W, H);
      const c = B.c;
      const wx = fbm(W, H, R, 6, 12, 3, 0.5, 2);
      const wy = fbm(W, H, R, 6, 12, 3, 0.5, 2);
      // spoiny wapienia są prawie proste — słabe wygięcie domeny
      for (let i = 0; i < W * H; i++) { wx[i] *= 5.5; wy[i] *= 2.8; }
      const plates = voronoi(W, H, R, 5, 10, wx, wy);
      for (let i = 0; i < W * H; i++) { wx[i] *= 0.7; wy[i] *= 0.7; }
      const frac = voronoi(W, H, R, 14, 28, wx, wy);
      const und = fbm(W, H, R, 3, 6, 3, 0.5, 2);
      const ridged = fbm(W, H, R, 6, 12, 4, 0.55, 2, true);
      // drobne żłobki: grzbietowy szum wydłużony pionowo (w dół stoku), lekko wygięty
      const flute0 = fbm(W, H, R, 28, 7, 3, 0.5, 2, true);
      const flute = new Float32Array(W * H);
      // próbkowanie dwuliniowe z zawijaniem (najbliższy piksel dawał schodki w cieniowaniu)
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const u = x + wx[i] * 1.6;
          const v = y + wy[i] * 0.6;
          const x0 = Math.floor(u);
          const y0 = Math.floor(v);
          const fx = u - x0;
          const fy = v - y0;
          const r0 = (y0 & (H - 1)) * W;
          const r1 = ((y0 + 1) & (H - 1)) * W;
          const a0 = x0 & (W - 1);
          const a1 = (x0 + 1) & (W - 1);
          const top = flute0[r0 + a0] + (flute0[r0 + a1] - flute0[r0 + a0]) * fx;
          const bot = flute0[r1 + a0] + (flute0[r1 + a1] - flute0[r1 + a0]) * fx;
          flute[i] = top + (bot - top) * fy;
        }
      }
      const rough = fbm(W, H, R, 48, 96, 2, 0.6);
      const grain = fbm(W, H, R, 128, 256, 1, 0.5);
      const colN = fbm(W, H, R, 4, 8, 3, 0.5, 2);
      const ironN = fbm(W, H, R, 6, 12, 3, 0.5, 2);
      const crackM = fbm(W, H, R, 4, 8, 2, 0.5, 4);
      const widthN = fbm(W, H, R, 12, 24, 2, 0.5, 2);
      const lichenM = fbm(W, H, R, 8, 16, 3, 0.5, 2);
      const nCell = 5 * 10;
      const lift = [];
      for (let k = 0; k < nCell; k++) lift.push([R(), R()]);
      // które spoiny między blokami są otwarte (para numerów komórek → los), ok. 40%
      const openP = new Float32Array(nCell * nCell);
      for (let a = 0; a < nCell; a++) {
        for (let b = a + 1; b < nCell; b++) {
          const v = R() < 0.4 ? 0.75 + R() * 0.5 : 0;
          openP[a * nCell + b] = v;
          openP[b * nCell + a] = v;
        }
      }
      // ścianki: każda płyta i każda drobna komórka ma własne nachylenie (kanciasty, łupany kamień);
      // skoki wysokości na krawędziach lekko rozmyte, żeby nie było schodków
      const facets = new Float32Array(14 * 28 * 2);
      for (let k = 0; k < 14 * 28; k++) {
        const a = (R() - 0.5) * 0.07;
        const b = (R() - 0.5) * 0.07;
        const m = R() < 0.5 ? 1 : 0.3;
        facets[k * 2] = a * m;
        facets[k * 2 + 1] = b * m * 2;
      }
      const tilt = new Float32Array(nCell * 2);
      for (let k = 0; k < nCell * 2; k++) tilt[k] = (R() - 0.5) * 0.018 * (k & 1 ? 2 : 1);
      const hgt = new Float32Array(W * H);
      const grike = new Float32Array(W * H); // 0..1: głębokość otwartej szczeliny
      const openA = new Float32Array(W * H); // spoina otwarta przy tym pikselu (do kęp, żwiru, kamieni)
      let round = new Float32Array(W * H);
      const seam = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const op = openP[plates.id[i] * nCell + plates.id2[i]];
        const e = plates.edge[i];
        openA[i] = op > 0 ? 1 - sstep(4, 14, e) : 0;
        // szerokość szczeliny zmienia się wzdłuż spoiny; brzegi bloków zaokrąglone (łagodny spadek do szczeliny)
        const wg = op * (1.1 + 2.4 * sstep(-1.2, 1.2, widthN[i]));
        grike[i] = op > 0 ? 1 - sstep(wg * 0.35, wg + 1.4, e) : 0;
        round[i] = op > 0 ? sstep(0, wg + 7, e) : 1;
        // zamknięte złącze: płytki, wąski rowek
        seam[i] = op > 0 ? 0 : 1 - sstep(0, 1.3, e);
      }
      // ścianki płyt i drobnych komórek + zaokrąglenie brzegów bloków; przy węzłach drugi najbliższy blok się zmienia,
      // więc rozmycie usuwa skoki wysokości (bez niego fałszywe linie w cieniowaniu)
      for (let i = 0; i < W * H; i++) {
        const f = frac.id[i] * 2;
        const t = plates.id[i] * 2;
        round[i] = round[i] * 1.5 + facets[f] * frac.ox[i] + facets[f + 1] * frac.oy[i] + tilt[t] * plates.ox[i] + tilt[t + 1] * plates.oy[i];
      }
      round = blur(round, W, H, 2);
      for (let i = 0; i < W * H; i++) {
        const p = lift[plates.id[i]];
        const m2 = sstep(-0.2, 1, crackM[i]);
        const e2 = 1 - (1 - sstep(0, 2, frac.edge[i])) * m2;
        // duże formy (bloki, szczeliny) mocno, drobna faktura słabiej — inaczej kamień wygląda jak zmięta folia
        hgt[i] = und[i] * 0.5 + ridged[i] * 0.42 + flute[i] * 0.2 + rough[i] * 0.11 + grain[i] * 0.05 + (p[0] - 0.5) * 0.5 +
          round[i] - grike[i] * 1.4 - seam[i] * 0.35 + e2 * 0.4;
      }
      // wnęki ciemniejsze, grzbiety jaśniejsze (zwietrzałe)
      const sm = blur(hgt, W, H, 5);
      const palette = [[0, [110, 103, 92]], [0.35, [142, 135, 120]], [0.65, [172, 165, 149]], [1, [204, 196, 178]]];
      const tmp = [0, 0, 0];
      for (let i = 0; i < W * H; i++) {
        const p = lift[plates.id[i]];
        const cav = hgt[i] - sm[i];
        rampColor(palette, clamp01(0.52 + colN[i] * 0.07 + (p[1] - 0.5) * 0.08 + cav * 0.28), tmp);
        const warm = p[1] * 5 + colN[i] * 3;
        const ao = 0.68 + 0.32 * sstep(-1.2, 0.3, cav);
        const g = 1 + (R() - 0.5) * 0.1;
        // rdzawe zacieki tlenków żelaza, częściej przy otwartych szczelinach (spływa z nich czerwona ziemia)
        const iron = sstep(0.6, 1.8, ironN[i] + openA[i] * 0.5) * 0.22;
        c[i * 3] = (tmp[0] + warm + 30 * iron) * ao * g;
        c[i * 3 + 1] = (tmp[1] + 6 * iron) * ao * g;
        c[i * 3 + 2] = (tmp[2] - warm * 0.6 - 14 * iron) * ao * g;
      }
      relief(B, hgt, 0.85, 1, 0.05);
      // wnętrze szczelin: miękkie zaciemnienie (ściany) i czerwona ziemia na dnie; drobne spękania słabe
      for (let i = 0; i < W * H; i++) {
        const t = grike[i];
        if (t > 0) {
          const k = 1 - 0.58 * t;
          const soil = sstep(0.55, 1, t) * 0.55;
          c[i * 3] = c[i * 3] * k * (1 - soil) + 104 * soil;
          c[i * 3 + 1] = c[i * 3 + 1] * k * (1 - soil) + 70 * soil;
          c[i * 3 + 2] = c[i * 3 + 2] * k * (1 - soil) + 48 * soil;
        }
        const m2 = sstep(0, 1.2, crackM[i]);
        const f = frac.edge[i];
        if (m2 > 0 && f < 1.4) {
          const k = 1 - 0.2 * m2 * clamp01((1.4 - f) / 1.4);
          c[i * 3] *= k;
          c[i * 3 + 1] *= k;
          c[i * 3 + 2] *= k;
        }
      }
      // jamki krasowe: ciemne dołki z jasnym brzegiem po stronie słońca
      for (let n = 0; n < 340; n++) {
        const x = R() * W;
        const y = R() * H;
        const r = 0.6 + Math.pow(R(), 2) * 2.4;
        shade(B, x, y, r, r * 0.6, 0.5);
        spot(B, x + r * 0.55, y - r * 0.25, r * 0.45, r * 0.25, 200, 192, 174, 0.3);
      }
      // porosty: skupiska plamek (stonowane: ochra, szarozielone, białawe, czarne), na wystających miejscach
      const lich = [[188, 168, 112], [164, 166, 148], [214, 212, 200], [82, 80, 74], [176, 142, 96], [148, 152, 132]];
      for (let n = 0; n < 380; n++) {
        const cx = R() * W;
        const cy = R() * H;
        const i = at(W, H, cx, cy);
        if (R() > sstep(-0.6, 1, lichenM[i]) || plates.edge[i] < 5) continue;
        const lc = pick(R, lich);
        const cnt = 5 + Math.floor(R() * 14);
        const sp = 6 + R() * 10;
        for (let k = 0; k < cnt; k++) {
          const x = cx + (R() - 0.5) * sp;
          const y = cy + (R() - 0.5) * sp * 0.5;
          const r = 0.5 + Math.pow(R(), 1.5) * 2;
          spot(B, x, y, r, r * 0.6, lc[0], lc[1], lc[2], 0.3 + R() * 0.3);
        }
      }
      // drobny żwir w szczelinach
      for (let n = 0; n < 2200; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        if (grike[i] < 0.3 && R() > 0.15 * openA[i]) continue;
        const v = 120 + R() * 60;
        dome(B, x, y, 0.8 + R() * 0.9, 0.5 + R() * 0.4, v, v * 0.94, v * 0.86, { amb: 0.55, dif: 0.6 });
      }
      // kępy makii (ciemne, zwarte poduchy) i suchej trawy wyrastające z otwartych szczelin
      const maquis = [[76, 85, 52], [66, 76, 46], [88, 94, 58], [72, 78, 54]];
      for (let n = 0, made = 0; n < 30000 && made < 230; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        if (grike[i] < 0.6 || R() < 0.3) continue;
        made++;
        if (R() < 0.42) {
          // poducha makii: cień w lewo-dół, kilka kopułek liści, jaśniejsze od słońca
          const size = 3 + R() * 2.5;
          const col = pick(R, maquis);
          shade(B, x - size * 0.7, y + size * 0.25, size * 1.5, size * 0.6, 0.45);
          const parts = 4 + Math.floor(R() * 5);
          for (let k = 0; k < parts; k++) {
            const a = R() * TAU;
            const d = Math.sqrt(R()) * size * 0.7;
            const v = 0.85 + R() * 0.3;
            dome(B, x + Math.cos(a) * d, y - size * 0.45 + Math.sin(a) * d * 0.55, size * (0.45 + R() * 0.25), size * (0.35 + R() * 0.2), col[0] * v, col[1] * v, col[2] * v, { amb: 0.55, dif: 0.65 });
          }
          continue;
        }
        const size = 3 + R() * 4;
        shade(B, x - size * 0.5, y + 0.3, size * 0.9, size * 0.3, 0.3);
        const base = R() < 0.5 ? [176, 160, 108] : [132, 136, 80];
        const blades = 5 + Math.floor(R() * 6);
        for (let k = 0; k < blades; k++) {
          const ang = (k / (blades - 1) - 0.5) * 1.5 + (R() - 0.5) * 0.4 + 0.15;
          const len = size * (0.6 + R() * 0.6);
          const col = mul(base, 0.85 + R() * 0.35);
          stroke(B, x, y, x + Math.sin(ang) * len, y - Math.cos(ang) * len * 0.9, 1, mul(col, 0.55), mul(col, 1.2), 0.95);
        }
      }
      // luźne kamienie i okruchy skalne, gęściej przy otwartych szczelinach, z cieniem w lewo-dół
      const stoneMask = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) stoneMask[i] = 0.18 + 0.82 * openA[i];
      pebbles(B, R, 700, 1.2, 4.2, [[204, 196, 178], [186, 178, 160], [216, 210, 194], [168, 160, 144]], { mask: stoneMask, shadow: 0.55, dust: 0.08, pow: 2 });
      return finish(B, R);
    }

    // ---------- pola: zboże i winnica ----------
    // Zboże: rzędy wzdłuż osi gx (stałe gy, na ekranie nachylenie +26.6°) co 1/2 pola — słabe, bo zboże siano
    // rzutem: łan jest prawie zwarty, rzędy to tylko lekkie pasma. Do tego połysk od wiatru (wydłużone smugi)
    // i 2–3 placki wyłożonego zboża (źdźbła położone wirem, jaśniejsze, bez rzędów).
    function wheat(seed = 1) {
      const W = 512;
      const H = 256;
      const R = rng(seed * 67 + 29);
      const B = buf(W, H);
      const c = B.c;
      const big = fbm(W, H, R, 4, 4, 3, 0.5, 2);
      const mid = fbm(W, H, R, 16, 16, 2, 0.5, 2);
      const ripe = fbm(W, H, R, 4, 4, 2, 0.5, 4);
      const thin = fbm(W, H, R, 8, 8, 2, 0.5, 2);
      const warp = fbm(W, H, R, 8, 8, 2, 0.5, 2);
      const vis = fbm(W, H, R, 8, 8, 2, 0.5, 2);
      // smugi wiatru: wydłużone pasma połysku (pochylone kłosy odbijają więcej albo mniej światła)
      const wind = fbm(W, H, R, 4, 16, 3, 0.5, 2);
      const tmp = [0, 0, 0];
      const rowAt = (x, y, i) => mod((y + 0.5) / 16 - (x + 0.5) / 32 + warp[i] * 0.03, 1);
      // jasność przekroju: 0..0.58 wierzch z kłosami, 0.58..0.9 ściana w cieniu, 0.9..1 bruzda (najciemniej −14%)
      const prof = (f) => (f < 0.58 ? 1.02 - f * 0.1 : f < 0.9 ? 0.93 - (f - 0.58) * 0.12 : 0.892 - (f - 0.9) * 0.32);
      const top = [[0, [158, 120, 58]], [0.5, [190, 152, 82]], [1, [212, 178, 106]]];
      // wyłożone placki: środek, promienie, kierunek wiru; maska z poszarpanym brzegiem, zawijana
      const lodges = [];
      const nL = 2 + Math.floor(R() * 2);
      for (let k = 0; k < nL; k++) lodges.push({ x: R() * W, y: R() * H, rx: 26 + R() * 26, ry: 0, spin: R() < 0.5 ? 1 : -1, a0: R() * TAU });
      for (const l of lodges) l.ry = l.rx * (0.45 + R() * 0.15);
      const lodge = new Float32Array(W * H);
      const lodgeA = new Float32Array(W * H); // kierunek położonych źdźbeł
      const lodgeS = new Float32Array(W * H); // brzeg od strony słońca (1) albo cienia (0)
      for (const l of lodges) {
        const ext = l.rx * 1.5;
        for (let py = Math.floor(l.y - ext); py <= l.y + ext; py++) {
          for (let px = Math.floor(l.x - ext * 1.2); px <= l.x + ext * 1.2; px++) {
            const i = (py & (H - 1)) * W + (px & (W - 1));
            const dx = (px + 0.5 - l.x) / l.rx;
            const dy = (py + 0.5 - l.y) / l.ry;
            const d = Math.sqrt(dx * dx + dy * dy) + mid[i] * 0.2 + big[i] * 0.14;
            const m = 1 - sstep(0.78, 0.98, d);
            if (m > lodge[i]) {
              lodge[i] = m;
              lodgeS[i] = clamp01(0.5 + dx * 0.5 - dy * 0.35);
              // źdźbła kładą się stycznie do wiru, z lekkim rozchyleniem na zewnątrz
              lodgeA[i] = Math.atan2(dy * 0.5, dx) + l.spin * (Math.PI / 2 - 0.35) + l.a0 * 0.15;
            }
          }
        }
      }
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const f = rowAt(x, y, i);
          const L = lodge[i];
          rampColor(top, clamp01(0.5 + big[i] * 0.16 + mid[i] * 0.08), tmp);
          // widoczność rzędów zmienia się wzdłuż rzędu (łan miejscami zwarty, miejscami rzadszy), w wyłożonych plackach znika
          const vk = (0.45 + 0.55 * sstep(-1.2, 0.8, vis[i])) * (1 - L);
          const wv = wind[i] / 1.6;
          const sheen = 1 + 0.08 * (wv < -1 ? -1 : wv > 1 ? 1 : wv);
          // brzeg placka: stojący łan po stronie słońca rzuca cień na położone źdźbła (prawa-górna część brzegu ciemniejsza)
          const rim = L > 0 && L < 1 ? L * (1 - L) * 4 : 0;
          const k = (1 - (1 - prof(f)) * vk) * (0.93 + R() * 0.1) * sheen * (1 + 0.05 * L) * (1 - 0.16 * rim * lodgeS[i]);
          // bruzda: ziemia z resztkami słomy, nie złoto
          const soil = sstep(0.88, 0.97, f) * vk * 0.35;
          // położone źdźbła pokazują jaśniejsze, słomkowe łodygi
          const st = L * 0.28;
          c[i * 3] = (tmp[0] + (110 - tmp[0]) * soil + (222 - tmp[0]) * st) * k;
          c[i * 3 + 1] = (tmp[1] + (88 - tmp[1]) * soil + (192 - tmp[1]) * st) * k;
          c[i * 3 + 2] = (tmp[2] + (56 - tmp[2]) * soil + (126 - tmp[2]) * st) * k;
        }
      }
      // ściana źdźbeł: pionowe kreski w cieniu, niektóre podświetlone (poza wyłożonymi plackami)
      for (let n = 0; n < W * H * 0.1; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        const f = rowAt(x, y, i);
        if (f < 0.56 || f > 0.95 || lodge[i] > 0.3) continue;
        const v = R() < 0.2 ? 1.05 + R() * 0.2 : 0.74 + R() * 0.26;
        const l = 2.5 + R() * 2.5;
        stroke(B, x, y + l * 0.5, x + 0.3 + (R() - 0.5) * 0.6, y - l * 0.5, 0.6, [124 * v, 98 * v, 54 * v], [180 * v, 148 * v, 86 * v], 0.45);
      }
      // położone źdźbła: gęste smugi wzdłuż wiru (od nasady ciemniej do kłosa jaśniej), w obrębie każdego placka
      for (const l of lodges) {
        const cnt = Math.floor(l.rx * l.ry * 2.2);
        for (let n = 0; n < cnt; n++) {
          const x = l.x + (R() * 2 - 1) * l.rx;
          const y = l.y + (R() * 2 - 1) * l.ry;
          const i = at(W, H, x, y);
          if (R() > lodge[i] * 1.2) continue;
          const a = lodgeA[i] + (R() - 0.5) * 0.35;
          const len = 5 + R() * 6;
          const v = 0.8 + R() * 0.32;
          const dx = Math.cos(a) * len;
          const dy = Math.sin(a) * len * 0.5;
          stroke(B, x - dx * 0.5, y - dy * 0.5, x + dx * 0.5, y + dy * 0.5, 0.8, [150 * v, 118 * v, 62 * v], [226 * v, 194 * v, 124 * v], 0.75);
          if (R() < 0.3) dome(B, x + dx * 0.5, y + dy * 0.5, 1.4, 0.7, 214 * v, 178 * v, 100 * v, { rot: Math.atan2(dy, dx), amb: 0.6, dif: 0.5 });
        }
      }
      // kłosy (sortowane po y — niższe zasłaniają wyższe); w rzadszych miejscach mniej kłosów; zboże siane rzutem,
      // więc kłosy także między rzędami (rzadziej w bruździe)
      const gold = [[224, 186, 106], [212, 172, 90], [234, 200, 124], [200, 158, 80], [220, 184, 104]];
      const green = [186, 178, 108];
      const ears = [];
      for (let n = 0; n < W * H * 0.3; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        const f = rowAt(x, y, i);
        if (R() < lodge[i] * 1.3) continue;
        if (f > 0.66 && R() < 0.55 + 0.35 * sstep(0.85, 0.97, f)) continue;
        if (R() > 0.72 + 0.28 * sstep(-1.4, 0.4, thin[i])) continue;
        let col = mul(pick(R, gold), 0.86 + R() * 0.2 + big[i] * 0.03 - Math.min(f, 0.7) * 0.1 + 0.05 * clamp01(wind[i] / 1.6));
        col = mix(col, green, sstep(0.8, 2, ripe[i]) * 0.4);
        const lean = 0.3 + (R() - 0.5) * 0.5 + big[i] * 0.1 + warp[i] * 0.08 + wind[i] * 0.06;
        // kłosy z tyłu rzędu krótsze, żeby bruzda za nimi była widoczna
        const len = (2.8 + R() * 1.6) * (f < 0.2 ? 0.75 : 1);
        ears.push({ x, y, col, lean, len, w: 0.85 + R() * 0.25, awn: R() < 0.42 ? 1.5 + R() * 1.8 : 0 });
      }
      ears.sort((a, b) => a.y - b.y);
      const drawEar = (e) => {
        dome(B, e.x + Math.sin(e.lean) * e.len * 0.5, e.y - e.len * 0.5, e.w, e.len * 0.55, e.col[0], e.col[1], e.col[2], { rot: e.lean, amb: 0.56, dif: 0.6 });
        if (e.awn) {
          // ość
          const tx = e.x + Math.sin(e.lean) * e.len;
          const ty = e.y - e.len;
          stroke(B, tx, ty, tx + Math.sin(e.lean + 0.25) * e.awn, ty - Math.cos(e.lean + 0.25) * e.awn, 0.42, mul(e.col, 1.05), mul(e.col, 1.18), 0.42);
        }
      };
      // kłosy przy górnej krawędzi: najpierw tylko w wierszach py >= 0, wystające części na końcu
      for (const e of ears) {
        const edge = e.y < 10;
        if (edge) clipRows(0, Infinity);
        drawEar(e);
        if (edge) clipRows(-Infinity, Infinity);
      }
      clipRows(-Infinity, 0);
      for (const e of ears) {
        if (e.y >= 10) break;
        drawEar(e);
      }
      clipRows(-Infinity, Infinity);
      // pojedyncze maki i chabry na wierzchu łanu
      for (let n = 0; n < 16; n++) {
        const x = R() * W;
        const y = R() * H;
        if (rowAt(x, y, at(W, H, x, y)) > 0.5) continue;
        const col = R() < 0.75 ? [186, 50, 36] : [86, 104, 170];
        dome(B, x, y, 1, 0.8, col[0], col[1], col[2], { amb: 0.72, dif: 0.4 });
      }
      modulate(B, big, 0.04);
      return finish(B, R);
    }

    // Winnica: osobne, niskie krzewy „na kozła” (bez podpór) w rzędach wzdłuż osi gy (stałe gx, nachylenie −26.6°)
    // co 1 pole, krzew co ok. 0,45 pola, między nimi widać czerwonobrązową ziemię. Cień każdego krzewu pada w lewo-dół.
    function vineyard(seed = 1) {
      const W = 512;
      const H = 256;
      const R = rng(seed * 71 + 31);
      const B = buf(W, H);
      const c = B.c;
      const big = fbm(W, H, R, 4, 4, 3, 0.5, 2);
      const clod = fbm(W, H, R, 32, 32, 3, 0.55);
      const tmp = [0, 0, 0];
      const soil = [[0, [126, 90, 64]], [0.5, [146, 106, 76]], [1, [166, 128, 94]]];
      for (let i = 0; i < W * H; i++) {
        rampColor(soil, clamp01(0.5 + big[i] * 0.16 + clod[i] * 0.12), tmp);
        const g = 0.93 + R() * 0.14;
        c[i * 3] = tmp[0] * g;
        c[i * 3 + 1] = tmp[1] * g;
        c[i * 3 + 2] = tmp[2] * g;
      }
      relief(B, clod, 0.22, 1);
      pebbles(B, R, 800, 0.5, 1.5, [[176, 156, 134], [146, 112, 86], [196, 182, 164]], { shadow: 0.3, dust: 0.4 });
      // suche chwasty między rzędami
      for (let n = 0; n < 220; n++) {
        const x = R() * W;
        const y = R() * H;
        for (let k = 0; k < 5; k++) {
          const a = (R() - 0.5) * 1.4;
          const l = 2 + R() * 3;
          stroke(B, x, y, x + Math.sin(a) * l, y - Math.cos(a) * l * 0.9, 0.8, [120, 108, 60], [178, 164, 104], 0.8);
        }
      }
      // krzewy: rzędy gx = k + 0.5, czyli linie y = 32k + 16 − x/2; krok wzdłuż rzędu tak, by w 512 px mieściła się
      // całkowita liczba krzewów (faktura się zawija)
      const vigor = fbm(W, H, R, 4, 4, 2, 0.5, 4);
      const bushes = [];
      const per = 36;
      const step = W / per;
      for (let k = 0; k < H / 32; k++) {
        const b0 = 32 * k + 16;
        const off = R() * step;
        for (let j = 0; j < per; j++) {
          if (R() < 0.05) continue; // wypadły krzew
          const x = off + j * step + (R() - 0.5) * 2.4;
          const y = b0 - x / 2 + (R() - 0.5) * 1.2;
          const v = vigor[at(W, H, x, y)];
          bushes.push([x, mod(y, H), (0.82 + R() * 0.3) * (1 + v * 0.1), (R() * 4294967296) >>> 0]);
        }
      }
      for (const [x, y, s] of bushes) shade(B, x - 5 * s, y + 1.4, 7 * s, 2.7 * s, 0.3);
      bushes.sort((a, b) => a[1] - b[1]);
      const greens = [[92, 104, 52], [100, 108, 54], [110, 114, 58], [118, 118, 60], [126, 123, 62], [134, 128, 64]];
      const yellow = [[176, 160, 84], [164, 146, 72], [186, 168, 96]];
      const drawBush = ([x, y, s, sd]) => {
        const r = rng(sd);
        // krótki, sękaty pień
        stroke(B, x, y + 0.6, x + 0.5, y - 3, 1.7, [66, 50, 36], [92, 72, 50], 0.95);
        const rr = 5.6 * s; // promień korony w płaszczyźnie gruntu
        const rh = 4.6 * s; // wysokość korony
        // kiście winogron pod liśćmi — widać je tylko w prześwitach
        if (r() < 0.5) {
          const gx = x + (r() - 0.5) * rr * 0.9;
          const gy = y - 1.5 - r() * 1.5;
          for (let k = 0; k < 4; k++) dome(B, gx + (r() - 0.5) * 1.4, gy + (r() - 0.5) * 1.6, 0.7, 0.7, 66, 40, 70, { amb: 0.6, dif: 0.55, spec: 0.2 });
        }
        // liście w spłaszczonej kuli: u wzdłuż gx, v wzdłuż gy, w w górę; na ekranie (0.894(u−v), 0.447(u+v) − w)
        const n = Math.floor(44 * s * s);
        const leaves = [];
        for (let k = 0; k < n; k++) {
          let u;
          let v;
          let w;
          do {
            u = r() * 2 - 1;
            v = r() * 2 - 1;
            w = r() * 2 - 1;
          } while (u * u + v * v + w * w > 1 || w < -0.35);
          const sx = 0.894 * (u - v);
          const sy = 0.447 * (u + v);
          leaves.push([x + sx * rr, y + sy * rr - (w * 0.75 + 0.95) * rh, sx, sy, w, sy * rr + w * 0.3 * rh]);
        }
        leaves.sort((p, q) => p[5] - q[5]);
        for (const [lx, ly, nx, ny, nw] of leaves) {
          // światło z prawej góry i z góry; liście wewnątrz korony w cieniu
          const lit = clamp01(0.5 + nx * 0.24 - ny * 0.3 + nw * 0.3);
          const col = r() < 0.08 ? pick(r, yellow) : pick(r, greens);
          const k = 0.62 + lit * 0.5 + r() * 0.1;
          dome(B, lx, ly, 1.3 + r() * 0.9, 1 + r() * 0.6, col[0] * k, col[1] * k, col[2] * k, { amb: 0.6, dif: 0.5, rot: r() * 3 });
        }
      };
      // korony krzewów przy górnej krawędzi: najpierw wiersze py >= 0, wystające części na końcu
      for (const b of bushes) {
        const edge = b[1] < 18;
        if (edge) clipRows(0, Infinity);
        drawBush(b);
        if (edge) clipRows(-Infinity, Infinity);
      }
      clipRows(-Infinity, 0);
      for (const b of bushes) {
        if (b[1] >= 18) break;
        drawBush(b);
      }
      clipRows(-Infinity, Infinity);
      modulate(B, big, 0.035);
      return finish(B, R);
    }

    // ---------- woda ----------
    // Fale: suma sinusoid o całkowitych liczbach falowych (okresowe), kierunki rozrzucone wokół wiatru,
    // na ziemi izotropowe, na ekranie spłaszczone 2:1. Jasność z nachylenia (odbicie nieba), błyski słońca.
    // Układy fal: [{ n, kmin, kmax, spread, dir, decay, amp }] — fala wiatrowa i słabsza martwa fala z boku.
    // Faza każdej fali jest wyginana jednym z pól ±A, ±B (wolny szum okresowy): krzyżujące się ciągi fal
    // nie tworzą wtedy regularnej kratki (romby interferencji przesuwają się różnie w różnych miejscach).
    function waveField(W, H, R, systems, warpK) {
      // cos/sin wygięcia fazy dla dwóch pól; −A i −B to te same tablice ze zmienionym znakiem sinusa
      const wc = [];
      const ws = [];
      // pole wolne: cos/sin liczone w 1/4 rozdzielczości i powiększane (milion wywołań trygonometrii mniej)
      for (let k = 0; k < 2; k++) {
        const f = fbm(W / 4, H / 4, R, 2, 4, 3, 0.5, 1);
        const c = new Float32Array(f.length);
        const s = new Float32Array(f.length);
        for (let i = 0; i < f.length; i++) {
          c[i] = Math.cos(f[i] * warpK);
          s[i] = Math.sin(f[i] * warpK);
        }
        wc.push(upsample(c, W / 4, H / 4, 4));
        ws.push(upsample(s, W / 4, H / 4, 4));
      }
      // fale pogrupowane według wygięcia (0: bez, 1: +A, 2: −A, 3: +B, 4: −B), osobno długie i krótkie
      const long = [[], [], [], [], []];
      const short = [[], [], [], [], []];
      for (const S of systems) {
        for (let k = 0; k < S.n; k++) {
          const mag = S.kmin * Math.pow(S.kmax / S.kmin, R());
          const dir = S.dir + (R() - 0.5) * S.spread;
          const kx = Math.round(Math.cos(dir) * mag);
          const ky = Math.round(Math.sin(dir) * mag * 2);
          const g = Math.floor(R() * 5);
          if (kx === 0 && ky === 0) continue;
          const amp = S.amp * Math.pow(mag / S.kmin, -S.decay) * (0.6 + R() * 0.8) * sstep(0, 2.5 * S.kmin, mag);
          const ph = R() * TAU;
          const ax = (TAU * kx) / W;
          const ay = (TAU * ky) / H;
          // długość fali na ekranie; długie liczymy w połowie rozdzielczości (błąd interpolacji pomijalny)
          const lam = 1 / Math.sqrt((kx / W) ** 2 + (ky / H) ** 2);
          (lam >= 20 ? long : short)[g].push({ ax, ay, ph, hA: amp * (S.hW ?? 1), dA: amp * ay, dX: amp * ax });
        }
      }
      // Suma fal na siatce Wd×Hd (co sc px): sumy po falach w rejestrach, obrót fazy grupy na końcu —
      // sin(θ+φ) = sinθ·cosφ + cosθ·sinφ, więc w grupie wystarczą sumy sinusów i cosinusów.
      function accumulate(groups, sc) {
        const Wd = W / sc;
        const Hd = H / sc;
        const list = groups.flat();
        const n = list.length;
        const h = new Float32Array(Wd * Hd);
        const hy = new Float32Array(Wd * Hd);
        const hx = new Float32Array(Wd * Hd);
        if (!n) return { h, hy, hx };
        const SX = new Float32Array(n * Wd);
        const CX = new Float32Array(n * Wd);
        const SY = new Float32Array(n * Hd);
        const CY = new Float32Array(n * Hd);
        const hA = new Float32Array(n);
        const dA = new Float32Array(n);
        const dX = new Float32Array(n);
        list.forEach((w, k) => {
          for (let x = 0; x < Wd; x++) { SX[k * Wd + x] = Math.sin(w.ax * x * sc + w.ph); CX[k * Wd + x] = Math.cos(w.ax * x * sc + w.ph); }
          for (let y = 0; y < Hd; y++) { SY[k * Hd + y] = Math.sin(w.ay * y * sc); CY[k * Hd + y] = Math.cos(w.ay * y * sc); }
          hA[k] = w.hA;
          dA[k] = w.dA;
          dX[k] = w.dX;
        });
        const gEnd = [];
        let acc = 0;
        for (const G of groups) gEnd.push((acc += G.length));
        const rs = new Float32Array(n);
        const rc = new Float32Array(n);
        for (let y = 0; y < Hd; y++) {
          for (let k = 0; k < n; k++) { rs[k] = SY[k * Hd + y]; rc[k] = CY[k * Hd + y]; }
          for (let x = 0; x < Wd; x++) {
            const iw = y * sc * W + x * sc; // piksel pełnej rozdzielczości (tablice wygięcia)
            let th = 0;
            let ty = 0;
            let tx = 0;
            let k = 0;
            for (let g = 0; g < 5; g++) {
              let hs = 0;
              let hc = 0;
              let ys = 0;
              let yc = 0;
              let xs = 0;
              let xc = 0;
              for (const e = gEnd[g]; k < e; k++) {
                const sx = SX[k * Wd + x];
                const cx = CX[k * Wd + x];
                const sn = sx * rc[k] + cx * rs[k];
                const cs = cx * rc[k] - sx * rs[k];
                hs += hA[k] * sn;
                hc += hA[k] * cs;
                ys += dA[k] * sn;
                yc += dA[k] * cs;
                xs += dX[k] * sn;
                xc += dX[k] * cs;
              }
              if (g === 0) {
                th += hs;
                ty += yc;
                tx += xc;
              } else if (gEnd[g] > (g ? gEnd[g - 1] : 0)) {
                const cw = g < 3 ? wc[0][iw] : wc[1][iw];
                const sw = (g < 3 ? ws[0][iw] : ws[1][iw]) * (g & 1 ? 1 : -1);
                th += hs * cw + hc * sw;
                ty += yc * cw - ys * sw;
                tx += xc * cw - xs * sw;
              }
            }
            const o = y * Wd + x;
            h[o] = th;
            hy[o] = ty;
            hx[o] = tx;
          }
        }
        return { h, hy, hx };
      }
      const L = accumulate(long, 2);
      const S2 = accumulate(short, 1);
      const Lh = upsample(L.h, W / 2, H / 2, 2);
      const Ly = upsample(L.hy, W / 2, H / 2, 2);
      const Lx = upsample(L.hx, W / 2, H / 2, 2);
      for (let i = 0; i < W * H; i++) {
        S2.h[i] += Lh[i];
        S2.hy[i] += Ly[i];
        S2.hx[i] += Lx[i];
      }
      return S2;
    }

    function waterBase(seed, P) {
      const W = 512;
      const H = 512;
      const R = rng(seed);
      const B = buf(W, H);
      const c = B.c;
      const big = fbm(W, H, R, 2, 4, 3, 0.5, 4);
      const bottom = fbm(W, H, R, 6, 12, 3, 0.5, 2);
      // gładkie i wzburzone pasma: wydłużone wzdłuż grzbietów fal (cieńsze i liczniejsze niż plamy — mniej widać powtarzanie)
      const calm = fbm(W, H, R, P.calmC[0], P.calmC[1], 3, 0.6, 2);
      const sun = fbm(W, H, R, 3, 6, 2, 0.5, 4);
      const wv = waveField(W, H, R, [
        { n: P.waves, kmin: P.kmin, kmax: P.kmax, spread: P.spread, dir: Math.PI / 2, decay: P.decay, amp: 1 },
        // martwa fala tylko w nachyleniach (bez wpływu wysokości na kolor — długie pasma zdradzałyby okres faktury)
        { n: 4, kmin: P.swellK, kmax: P.swellK * 1.6, spread: 0.3, dir: Math.PI / 2 + 0.9, decay: 0.5, amp: 0.4, hW: 0 },
      ], P.warp);
      const rip = fbm(W, H, R, P.rx, P.ry, 3, 0.55);
      // zmarszczki drobne: różnica pionowa szumu
      const tmp = [0, 0, 0];
      let s2 = 0;
      for (let i = 0; i < W * H; i++) s2 += wv.hy[i] * wv.hy[i];
      const sd = Math.sqrt(s2 / (W * H)) || 1;
      for (let y = 0; y < H; y++) {
        const yu = mod(y - 1, H) * W;
        const yd = mod(y + 1, H) * W;
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const rough = P.ripMin + (1 - P.ripMin) * sstep(-1.4, 1, calm[i]);
          const gust = 0.55 + 0.45 * rough;
          const gy = (wv.hy[i] / sd) * 0.5 * gust + (rip[yd + x] - rip[yu + x]) * P.ripK * rough;
          const gx = (wv.hx[i] / sd) * 0.5 * gust;
          rampColor(P.stops, clamp01(0.5 + big[i] * P.bigK + bottom[i] * P.bottomK + wv.h[i] * 0.02), tmp);
          // zbocza zwrócone od widza odbijają jaśniejsze niebo, zwrócone do widza — ciemniejsza toń
          const refl = clamp01(0.4 + gy * P.fres);
          let r = tmp[0] + (P.sky[0] - tmp[0]) * refl * P.reflK;
          let g = tmp[1] + (P.sky[1] - tmp[1]) * refl * P.reflK;
          let b = tmp[2] + (P.sky[2] - tmp[2]) * refl * P.reflK;
          // gładkie plamy (bez zmarszczek) odbijają niebo jak lustro — jaśniejsze i jednolite; wzburzone ciemniejsze
          const sl = (1 - rough) * P.slick;
          r += (P.sky[0] - r) * sl;
          g += (P.sky[1] - g) * sl;
          b += (P.sky[2] - b) * sl;
          const dk = (1 - clamp01(-gy * P.dark) * 0.25) * (1 - rough * P.roughDark);
          r *= dk;
          g *= dk;
          b *= dk;
          // błysk słońca na fasetach skierowanych w prawo-górę, skupiony w „słonecznych” plamach
          const sm = sstep(-0.6, 1.4, sun[i]);
          const sp = clamp01((gy * 0.6 - gx * 0.8 - P.glintT + sm * 0.25) * P.glintK) * rough;
          const sp3 = sp * sp * sp * (0.15 + 0.85 * sm * sm);
          c[i * 3] = r + (255 - r) * sp3;
          c[i * 3 + 1] = g + (252 - g) * sp3;
          c[i * 3 + 2] = b + (240 - b) * sp3;
        }
      }
      // drobne iskry: krótkie poziome kreski, głównie w słonecznych plamach
      for (let n = 0; n < P.sparks; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        if (wv.hy[i] / sd < 0.7 || R() > sstep(-0.8, 1.2, sun[i])) continue;
        spot(B, x, y, 0.8 + R() * 1.6, 0.4 + R() * 0.2, 250, 250, 238, 0.35 + R() * 0.5);
      }
      return { B, R, W, H, big, calm };
    }

    function water(seed = 1) {
      const { B, R, W, H, big } = waterBase(seed * 73 + 37, {
        waves: 34, kmin: 6, kmax: 60, spread: 1.0, decay: 1.05, swellK: 3, warp: 1.2, rx: 16, ry: 96, ripK: 1.2, ripMin: 0.35, slick: 0.1, roughDark: 0.04, calmC: [4, 16],
        stops: [[0, [42, 114, 128]], [0.5, [58, 136, 148]], [1, [82, 162, 166]]], bigK: 0.1, bottomK: 0.14,
        sky: [176, 214, 220], fres: 0.9, reflK: 0.42, dark: 0.7, glintT: 1.15, glintK: 1.2, sparks: 520,
      });
      // kaustyki na płyciźnie: sieć jasnych linii, słabo, mocniej nad jasnym dnem
      const wx = fbm(W, H, R, 4, 8, 2, 0.5, 2);
      const caus = fbm(W, H, R, 8, 16, 2, 0.45, 1, true);
      const c = B.c;
      for (let i = 0; i < W * H; i++) {
        const v = sstep(1.0, 2.7, caus[i] + wx[i] * 0.2) * (0.08 + 0.08 * sstep(-1, 1, big[i]));
        c[i * 3] += (196 - c[i * 3]) * v;
        c[i * 3 + 1] += (236 - c[i * 3 + 1]) * v;
        c[i * 3 + 2] += (226 - c[i * 3 + 2]) * v;
      }
      return finish(B, R);
    }

    function deepWater(seed = 1) {
      const { B, R, W, H } = waterBase(seed * 79 + 41, {
        waves: 44, kmin: 3, kmax: 34, spread: 0.9, decay: 1.05, swellK: 2, warp: 1.2, rx: 12, ry: 64, ripK: 0.9, ripMin: 0.08, slick: 0.14, roughDark: 0.05, calmC: [4, 16],
        stops: [[0, [22, 62, 84]], [0.5, [28, 76, 98]], [1, [38, 92, 112]]], bigK: 0.1, bottomK: 0.06,
        sky: [136, 178, 192], fres: 0.9, reflK: 0.4, dark: 0.7, glintT: 1.3, glintK: 1.1, sparks: 200,
      });
      // rzadkie grzywki piany
      for (let n = 0; n < 14; n++) {
        const x = R() * W;
        const y = R() * H;
        for (let k = 0; k < 5; k++) spot(B, x + k * 1.6 + (R() - 0.5), y + (R() - 0.5) * 0.6, 1.4, 0.5, 232, 238, 236, 0.35 + R() * 0.3);
      }
      return finish(B, R);
    }

    // Piana przybrzeżna (opcjonalna, dla silnika): przezroczysta koronka — sieć cienkich nitek piany
    // (krawędzie komórek, spłaszczone 2:1 jak teren w rzucie), gęstsze płaty i drobne pęcherzyki.
    // Kanał alfa niesie pianę, kolor biały z chłodnym, półprzezroczystym brzegiem. Kładziona na wodę pasem
    // wzdłuż brzegu, z maską gęstniejącą ku lądowi; zawija się jak pozostałe faktury.
    function foam(seed = 1) {
      const W = 512;
      const H = 256;
      const R = rng(seed * 83 + 43);
      const wx = fbm(W, H, R, 8, 8, 4, 0.55, 2);
      const wy = fbm(W, H, R, 8, 8, 4, 0.55, 2);
      for (let i = 0; i < W * H; i++) { wx[i] *= 7; wy[i] *= 3.5; }
      // sieć komórek (pęcherzy): grubość nitek rośnie z gęstością piany — rzadka piana to koronka,
      // gęsta to biały płat z małymi dziurami
      const net = voronoi(W, H, R, 30, 30, wx, wy);
      for (let i = 0; i < W * H; i++) { wx[i] *= 0.5; wy[i] *= 0.5; }
      const fineNet = voronoi(W, H, R, 64, 64, wx, wy);
      // plamy gęstości spłaszczone 2:1 (na gruncie okrągłe)
      const dens = fbm(W, H, R, 8, 8, 3, 0.5, 2);
      const breakN = fbm(W, H, R, 24, 24, 2, 0.5, 2);
      const fine = fbm(W, H, R, 64, 32, 2, 0.5);
      const B = buf(W, H);
      const c = B.c;
      const A = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const d = sstep(-1.4, 1.4, dens[i] + fine[i] * 0.12);
        // szerokość nitki (px od krawędzi komórki): 0.25 w rzadkiej koronce, ok. 4 w gęstej pianie
        const wl = 0.25 + 3.8 * d * d;
        // w rzadkiej pianie nitki się rwą
        const brk = sstep(-0.8, 0.2, breakN[i] + d * 2);
        const l1 = (1 - sstep(wl, wl + 0.9, net.edge[i])) * brk;
        // drobne pęcherze tylko w gęstej pianie (dziury w płatach mniejsze i liczniejsze)
        const wf = 0.2 + 2.2 * d * d;
        const l2 = (1 - sstep(wf, wf + 0.7, fineNet.edge[i])) * sstep(0.35, 0.75, d);
        const a = Math.max(l1, l2 * 0.9) * (0.35 + 0.65 * sstep(0.05, 0.6, d));
        A[i] = clamp01(a);
        // grubsza piana bielsza; cienka przepuszcza wodę (chłodniejsza, ciemniejsza)
        const t = clamp01(a * 1.1);
        c[i * 3] = 192 + 56 * t + fine[i] * 3;
        c[i * 3 + 1] = 210 + 42 * t + fine[i] * 3;
        c[i * 3 + 2] = 214 + 36 * t + fine[i] * 2;
      }
      // pęcherzyki: drobne jasne kropki przy nitkach
      for (let n = 0; n < 1800; n++) {
        const x = R() * W;
        const y = R() * H;
        const i = at(W, H, x, y);
        const d = sstep(-1.4, 1.4, dens[i]);
        if (net.edge[i] > 2 || R() > sstep(0.1, 0.5, d)) continue;
        const r = 0.45 + R() * 0.55;
        const x0 = Math.floor(x - r - 1);
        const y0 = Math.floor(y - r - 1);
        for (let py = y0; py <= y + r + 1; py++) {
          for (let px = x0; px <= x + r + 1; px++) {
            const dx = (px + 0.5 - x) / r;
            const dy = (py + 0.5 - y) / (r * 0.7);
            const cov = clamp01((1 - Math.sqrt(dx * dx + dy * dy)) * r + 0.5) * 0.7;
            if (cov <= 0) continue;
            const j = (py & (H - 1)) * W + (px & (W - 1));
            A[j] = Math.max(A[j], cov);
            c[j * 3] += (250 - c[j * 3]) * cov;
            c[j * 3 + 1] += (252 - c[j * 3 + 1]) * cov;
            c[j * 3 + 2] += (250 - c[j * 3 + 2]) * cov;
          }
        }
      }
      const out = finish(B, R);
      for (let i = 0; i < W * H; i++) out.data[i * 4 + 3] = A[i] * 255;
      return out;
    }

    return { grass, dryGrass, dirt, sand, wetSand, paving, quay, rock, wheat, vineyard, water, deepWater, foam };
  }

  window.Textures = KISCore.textures(factory, { db: 'sparta-textures' });

  // Tylko sam Antyk (Ateny dziedziczą ten plik i zostają przy fakturach z kodu): grunt Lakonii malowany pędzlem —
  // sucha łąka doliny Eurotasu, płowa trawa, terra rossa dróg i podwórzy, wapień Tajgetu i nierówny bruk agory.
  // Obrazy img/ground-*.webp (gpt-image-2, rzut z góry zszyty bez szwu i przerzutowany na pole 64×32, okres
  // 1024×512 = 16 pól), 1 px = 1 px świata jak faktury z kodu. Gdy obraz się nie wczyta, zostaje faktura z kodu.
  // Pozostałe nawierzchnie (piasek, woda, pola, nabrzeże) liczy dalej fabryka.
  if (document.documentElement.dataset.theme === 'antyk') {
    const base = window.Textures;
    // Łąka, płowa trawa i bruk w gwaszu (druga runda): kępy z jasnym bokiem, bruk z prostokątnych płyt na siatce pól
    // (spoiny na krawędziach pól, okres 16 pól). Plaża i mokry pas też malowane (img/gr-*.webp).
    const PAINTED = ['grass', 'dryGrass', 'dirt', 'rock', 'paving', 'sand', 'wetSand'];
    const FILE = { sand: 'gr-sand', wetSand: 'gr-wetSand' }; // reszta: ground-<nazwa>
    // Siła ziarna na malowanym kaflu (reszta 0,14): gwasz ma własny rysunek, mocne ziarno szarzyło go jak fotografię.
    const GRAIN_OF = { paving: 0.1, rock: 0.2, grass: 0.06, dryGrass: 0.06, sand: 0.08, wetSand: 0.06 };
    const root = window.KISBoot?.root || document.baseURI;
    const bmp = {};
    let loading = null;
    const load = () => (loading ||= Promise.all(PAINTED.map(async (n) => {
      try {
        const res = await fetch(new URL(`themes/antyk/img/${FILE[n] || `ground-${n}`}.webp`, root));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        bmp[n] = await createImageBitmap(await res.blob());
      } catch (e) {
        console.warn('[antyk] malowana faktura', n, e);
      }
    })));
    const api = {};
    for (const n of Object.keys(base)) {
      api[n] = (seed = 1) => {
        const b = bmp[n];
        if (!b) return base[n](seed);
        const cv = document.createElement('canvas');
        cv.width = b.width;
        cv.height = b.height;
        const g = cv.getContext('2d');
        g.drawImage(b, 0, 0);
        // Drobne ziarno 1 px z kodu (raz, przy wczytaniu): malunek jest gładki, a przy z4 płótno terenu jest 4× powiększone
        // i rozmyte; ziarno trzyma ostrość jak faktury z kodu Aten. Bruk agory mocniej (spoiny zlewały się w plamę).
        const noise = window.Terrain?.noiseCanvas?.(128, 31 + seed);
        if (noise) {
          g.globalCompositeOperation = 'overlay';
          g.globalAlpha = GRAIN_OF[n] ?? 0.14;
          g.fillStyle = g.createPattern(noise, 'repeat');
          g.fillRect(0, 0, cv.width, cv.height);
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = 1;
        }
        return cv;
      };
    }
    // malowanych nie liczymy w Workerach; fabryka dostaje je dopiero, gdy obraz zawiódł
    Object.defineProperty(api, 'prepare', {
      value: async (names = Object.keys(base), seed = 1) => {
        const list = Array.isArray(names) ? names : [names];
        await Promise.all([base.prepare(list.filter((n) => !PAINTED.includes(n)), seed), load()]);
        const miss = list.filter((n) => PAINTED.includes(n) && !bmp[n]);
        if (miss.length) await base.prepare(miss, seed);
      },
    });
    window.Textures = api;
  }
})();
