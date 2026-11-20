// Rasteryzator z z-buforem: siatka tkaniny → PNG (szarość = światło, alfa = sylwetka). Cieniowanie Gourauda, 4× supersampling.
import fs from 'fs'; import zlib from 'zlib';
export function rasterize(file, { yaw = 0, scale = .9, ox = 4.4, oy = 3, vx0 = -6, vy0 = 0, vw = 30, vh = 34, ppu = 8, ss = 4 } = {}) {
  const { NX, NY, P } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const Q = P.map(([x, y, z]) => [ox + (x * c + z * s) * scale, oy + y * scale, -x * s + z * c]);
  const Lv = [-.5, -.45, .74], Ln = Math.hypot(...Lv), L = Lv.map((v) => v / Ln);
  const VN = Q.map(() => [0, 0, 0]);
  const tris = [];
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = j * NX + i, b = a + 1, cc = a + NX + 1, d = a + NX;
    tris.push([a, b, cc], [a, cc, d]);
  }
  for (const [a, b, cc] of tris) {
    const A = Q[a], B = Q[b], C = Q[cc];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const k of [a, b, cc]) { VN[k][0] += n[0]; VN[k][1] += n[1]; VN[k][2] += n[2]; }
  }
  const I = VN.map((n) => { const l = Math.hypot(...n) || 1; const d = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l; return .18 + .82 * Math.abs(d); });
  const W = vw * ppu * ss, H = vh * ppu * ss, k = ppu * ss;
  const zb = new Float32Array(W * H).fill(-1e9), col = new Float32Array(W * H), cov = new Uint8Array(W * H);
  for (const [a, b, cc] of tris) {
    const p = [a, b, cc].map((q) => [(Q[q][0] - vx0) * k, (Q[q][1] - vy0) * k, Q[q][2], I[q]]);
    const minX = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])));
    const minY = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])));
    const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]);
    if (Math.abs(area) < 1e-9) continue;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + .5, py = y + .5;
      const w0 = ((p[1][0] - px) * (p[2][1] - py) - (p[2][0] - px) * (p[1][1] - py)) / area;
      const w1 = ((p[2][0] - px) * (p[0][1] - py) - (p[0][0] - px) * (p[2][1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const z = w0 * p[0][2] + w1 * p[1][2] + w2 * p[2][2], o = y * W + x;
      if (z > zb[o]) { zb[o] = z; col[o] = w0 * p[0][3] + w1 * p[1][3] + w2 * p[2][3]; cov[o] = 1; }
    }
  }
  // downsample
  const w = W / ss, h = H / ss, raw = Buffer.alloc(h * (w * 2 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 2 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      let sc = 0, sa = 0;
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const o = (y * ss + j) * W + x * ss + i; if (cov[o]) { sa++; sc += col[o]; } }
      const g = sa ? Math.round(255 * Math.min(1, sc / sa)) : 0, al = Math.round(255 * sa / (ss * ss));
      raw[y * (w * 2 + 1) + 1 + x * 2] = g; raw[y * (w * 2 + 1) + 2 + x * 2] = al;
    }
  }
  return png(w, h, raw);
}
export function png(w, h, raw) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 4; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
