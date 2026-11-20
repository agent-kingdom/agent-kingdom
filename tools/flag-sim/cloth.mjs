// Symulacja tkaniny (Verlet + więzy): flaga 40×17 przypięta wzdłuż masztu, tylko grawitacja.
import fs from 'fs';
const seed = +(process.argv[2] || 1);
let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
const W = +(process.env.W || 40), H = 17, NX = +(process.env.NX || 34), NY = +(process.env.NY || 15);
const dx = W / (NX - 1), dy = H / (NY - 1);
const P = [];
const hoistFrac = +(process.argv[3] || 1); // ile krawędzi przy maszcie przypiąć (1 = cała, uchwyty u góry i u dołu)
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const u = i * dx, v = j * dy, mode = process.env.MODE || 'flat';
  let x = u, y = v, z = 0.6 * Math.sin(i * 0.9 + seed) * (i / NX) + (rnd() - .5) * .2;
  if (mode === 'hang' && i > 0) { // płótno już opada: fly w dół, z harmonijką fałd w z
    const t = u / W; x = u * 0.25 * (1 - t) + 1.2 * Math.sin(v * 0.9 + seed) * t; y = v * (1 - .6 * t) + u * .9; z = 2.2 * t * Math.sin(v * 1.1 + seed * .7) + (rnd() - .5) * .1;
  }
  P.push({ x, y, z, px: x, py: y, pz: z, pin: i === 0 && (j === 0 || j === NY - 1 || hoistFrac >= 1) });
}
const id = (i, j) => j * NX + i;
const C = [];
const link = (a, b, k) => { const p = P[a], q = P[b]; C.push([a, b, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), k]); };
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  if (i < NX - 1) link(id(i, j), id(i + 1, j), 1);
  if (j < NY - 1) link(id(i, j), id(i, j + 1), 1);
  if (i < NX - 1 && j < NY - 1) { link(id(i, j), id(i + 1, j + 1), .6); link(id(i + 1, j), id(i, j + 1), .6); }
  if (i < NX - 2) link(id(i, j), id(i + 2, j), +(process.env.BEND || .08));
  if (j < NY - 2) link(id(i, j), id(i, j + 2), +(process.env.BEND || .08));
}
const G = 0.02, damp = 0.985;
for (let step = 0; step < 6000; step++) {
  const wind = step < 400 ? 0.004 * (1 - step / 400) : 0; // podmuch na starcie, potem cisza
  for (const p of P) {
    if (p.pin) continue;
    const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp, vz = (p.z - p.pz) * damp;
    p.px = p.x; p.py = p.y; p.pz = p.z;
    p.x += vx; p.y += vy + G; p.z += vz + wind * Math.sin(p.y * .5 + seed);
  }
  for (let it = 0; it < 20; it++) for (const [a, b, L, k] of C) {
    const p = P[a], q = P[b];
    const ex = q.x - p.x, ey = q.y - p.y, ez = q.z - p.z, d = Math.hypot(ex, ey, ez) || 1e-6;
    const f = (d - L) / d * .5 * k;
    if (!p.pin) { p.x += ex * f; p.y += ey * f; p.z += ez * f; }
    if (!q.pin) { q.x -= ex * f; q.y -= ey * f; q.z -= ez * f; }
  }
  // maszt: płótno nie wchodzi w drzewce (walec o promieniu 1 przy x=0, z=0)
  for (const p of P) { if (p.pin) continue; const d = Math.hypot(p.x + 0.9, p.z); if (d < 1.1) { p.x = -0.9 + (p.x + 0.9) / d * 1.1; p.z = p.z / d * 1.1; } }
}
fs.writeFileSync(process.argv[4], JSON.stringify({ NX, NY, P: P.map((p) => [p.x, p.y, p.z]) }));
const ys = P.map((p) => p.y), xs = P.map((p) => p.x);
console.log('bbox x', Math.min(...xs).toFixed(1), Math.max(...xs).toFixed(1), 'y', Math.min(...ys).toFixed(1), Math.max(...ys).toFixed(1));
