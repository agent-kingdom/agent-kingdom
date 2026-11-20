// Wypieka gong z brązu jako pole wysokości, oświetlane piksel po pikselu (rozproszone + odblask metalu):
//   gong-shade.png — szarość = światło rozproszone (mnożone przez kolor drużyny), alfa = tarcza,
//   gong-spec.png  — alfa = odblask (nakładany jasnym kolorem),
//   gong-rim.png   — alfa = brązowe obrzeże i guz na środku.
// Użycie: node tools/flag-sim/gong.mjs public/core
import fs from 'fs';
import { png } from './raster.mjs';
const dir = process.argv[2] || '.';
const R = 9.6, SIZE = 21, PPU = 8, SS = 3, N = SIZE * PPU;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// kucie młotkiem: suma kilkudziesięciu płytkich „dołków”
const dents = Array.from({ length: 70 }, () => { const a = rnd() * 6.283, r = 2.8 + rnd() * 4.6; return [Math.cos(a) * r, Math.sin(a) * r, .5 + rnd() * .7, .05 + rnd() * .06]; });
function h(x, y) {
  const r = Math.hypot(x, y);
  let z;
  if (r < 2.5) z = .35 + 1.25 * Math.sqrt(Math.max(0, 1 - (r / 2.5) ** 2));      // guz
  else if (r < 7.7) z = .35 - .22 * ((r - 2.5) / 5.2);                            // lekko wklęsłe lico
  else z = .13 + .55 * Math.sin(Math.min(1, (r - 7.7) / 1.9) * Math.PI * .5) - .9 * Math.max(0, (r - 9) / .6) ** 2; // wywinięty brzeg
  if (r > 2.6 && r < 7.6) for (const [dx, dy, s, d] of dents) { const q = Math.hypot(x - dx, y - dy) / s; if (q < 1) z -= d * (1 - q * q) ** 2; }
  z += .02 * Math.sin(r * 9); // koncentryczne ślady toczenia
  return z;
}
const L = (() => { const v = [-.45, -.6, .66]; const n = Math.hypot(...v); return v.map((c) => c / n); })();
const Hv = (() => { const v = [L[0], L[1], L[2] + 1]; const n = Math.hypot(...v); return v.map((c) => c / n); })();
const rows = { shade: [], spec: [], rim: [] };
for (let py = 0; py < N; py++) {
  const r1 = [0], r2 = [0], r3 = [0];
  for (let px = 0; px < N; px++) {
    let a = 0, dif = 0, sp = 0, rim = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const x = (px + (i + .5) / SS) / PPU - SIZE / 2, y = (py + (j + .5) / SS) / PPU - SIZE / 2, r = Math.hypot(x, y);
      if (r > R) continue;
      const e = .03, gx = (h(x + e, y) - h(x - e, y)) / (2 * e), gy = (h(x, y + e) - h(x, y - e)) / (2 * e);
      const n = [-gx, -gy, 1], nl = Math.hypot(...n);
      const nd = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl, nh = (n[0] * Hv[0] + n[1] * Hv[1] + n[2] * Hv[2]) / nl;
      a++; dif += .3 + .7 * Math.max(0, nd); sp += Math.max(0, nh) ** 40 * .9 + Math.max(0, nh) ** 6 * .15;
      if (r > 7.75 || r < 2.55) rim++;
    }
    const k = SS * SS, al = Math.round(255 * a / k);
    r1.push(a ? Math.round(255 * Math.min(1, dif / a)) : 0, al);
    r2.push(255, a ? Math.round(255 * Math.min(1, sp / a) * a / k) : 0);
    r3.push(255, Math.round(255 * rim / k));
  }
  rows.shade.push(...r1); rows.spec.push(...r2); rows.rim.push(...r3);
}
for (const [name, data] of Object.entries(rows)) fs.writeFileSync(`${dir}/gong-${name}.png`, png(N, N, Buffer.from(data)));
console.log('ok', N);
