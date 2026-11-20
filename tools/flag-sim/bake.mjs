// Wypieka obraz wiszącej flagi (public/core/flag-hang.png): symulacja tkaniny → rasteryzacja.
// Szarość PNG to światło i cień (mnożone przez kolor drużyny w app.js), alfa to sylwetka płachty.
// Użycie: W=27 NX=40 NY=26 node tools/flag-sim/cloth.mjs 5 1 /tmp/mesh.json && node tools/flag-sim/bake.mjs /tmp/mesh.json public/core/flag-hang.png
import fs from 'fs';
import { rasterize } from './raster.mjs';
const [mesh, out] = process.argv.slice(2);
fs.writeFileSync(out, rasterize(mesh, { yaw: 1.4, ppu: 6 }));
