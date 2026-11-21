// Arkusz wzorców hełmów i grzebieni (ścieżki sk7 z art.js) na zielonym tle, S px/u; layout z ramkami w u.
const { chromium } = require('playwright');
const fs = require('fs');
const [port, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1024, height: 1536 } });
  await p.goto(`http://127.0.0.1:${port}/dev/rig.html?theme=antyk&clip=idle&frames=1`);
  await p.waitForSelector('body[data-ready="1"]');
  const res = await p.evaluate(() => {
    const A = window.Art.ak7;
    const n2 = (v) => Math.round(v * 100) / 100;
    const grow = (d, t) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${n2(0.4 + (x - 0.4) * t[0])},${n2(-31.2 + (+y + 31.2) * t[1])}`);
    const fan = 'M-.55,-31.2 C-1.6,-33 -1.7,-35.6 -.9,-37.4 Q.25,-37.9 1.4,-37.4 C2.2,-35.6 2.1,-33 1.05,-31.2 Z';
    const G = '#b4b4b4';
    const pieces = [
      ['helm', `<path d="${A.HELMET7}" fill="#a8792e" stroke="#4a3210" stroke-width=".12"/><path d="${A.EYEHOLE7}" fill="#1d0f06"/>`],
      ['helmgold', `<path d="${A.HELMET7}" fill="#e2b445" stroke="#6a4810" stroke-width=".12"/><path d="${A.EYEHOLE7}" fill="#1d0f06"/>`],
      ['crestflow', `<path d="${grow(A.CREST7[0], [0.95, 0.8])}" fill="${G}" stroke="#555" stroke-width=".12"/>`],
      ['cresthigh', `<path d="${grow(A.CREST7[1], [0.9, 0.82])}" fill="${G}" stroke="#555" stroke-width=".12"/>`],
      ['crestroyal', `<path d="${grow(A.CREST7[1], [0.98, 1.02])}" fill="${G}" stroke="#555" stroke-width=".12"/>`],
      ['cresttrans', `<path d="${fan}" fill="${G}" stroke="#555" stroke-width=".12"/>`],
    ];
    const S = 52;
    const svgNS = 'http://www.w3.org/2000/svg';
    const host = document.createElementNS(svgNS, 'svg');
    host.setAttribute('width', 400); host.setAttribute('height', 400);
    document.body.append(host);
    const boxes = pieces.map(([n, s]) => { host.innerHTML = `<g>${s}</g>`; const bb = host.firstChild.getBBox(); return { n, s, b: [bb.x, bb.y, bb.width, bb.height] }; });
    // rozkład: dwa rzędy po trzy, komórki 340 x 500 px
    const cells = [[40, 60], [540, 60], [40, 1080], [40, 560], [540, 1080], [600, 560]];
    const order = ['crestflow', 'cresthigh', 'helm', 'crestroyal', 'helmgold', 'cresttrans'];
    let body = '';
    const lay = [];
    order.forEach((n, i) => {
      const it = boxes.find((x) => x.n === n);
      const [cx, cy] = cells[i];
      const X = cx + 20, Y = cy + 20;
      body += `<g transform="translate(${X - it.b[0] * S},${Y - it.b[1] * S}) scale(${S})">${it.s}</g>`;
      lay.push({ name: n, px: [X, Y, Math.ceil(it.b[2] * S), Math.ceil(it.b[3] * S)], u: it.b });
    });
    document.body.innerHTML = `<svg xmlns="${svgNS}" width="1024" height="1536" style="position:fixed;left:0;top:0;background:#00ff00">${body}</svg>`;
    document.body.style.margin = '0';
    return { S, items: lay };
  });
  await p.screenshot({ path: out, clip: { x: 0, y: 0, width: 1024, height: 1536 } });
  fs.writeFileSync(out.replace(/\.png$/, '.json'), JSON.stringify(res, null, 1));
  await b.close();
})();
