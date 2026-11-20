#!/usr/bin/env node
'use strict';
// Arkusz klatek lalki (KISRig, docs/RIG.md): wszystkie klatki stoją naraz na jednej stronie public/dev/rig.html (każda
// z własnym ujemnym opóźnieniem), a zrzut całej strony daje jeden plik PNG z numerami klatek.
//   node tools/rig/contact.cjs --port 4872 --clip forge --tier modest --frames 8 --out /sciezka/forge.png
// Każda inna opcja --klucz wartość idzie wprost do adresu podglądu (--theme antyk, --tier all, --scale 4, --cols 4,
// --hero 0, --debug 1, --color '#a512a5', --flip 1, --seed 3, --ts 0,0.3,0.42). Ostrzeżenia z konsoli strony (IK,
// pętla) trafiają na stderr.
// Playwright: zwykłe require('playwright'), więc działa z node_modules projektu albo przez NODE_PATH
// (np. NODE_PATH=/path/to/node_modules). Przeglądarka: --chrome <ścieżka> albo zmienna CHROME; bez nich własna
// przeglądarka Playwrighta.
const path = require('node:path');

const args = process.argv.slice(2);
const opt = {};
for (let i = 0; i < args.length; i++) {
  if (!args[i].startsWith('--')) continue;
  const k = args[i].slice(2);
  const next = args[i + 1];
  if (next === undefined || next.startsWith('--')) opt[k] = '1';
  else {
    opt[k] = next;
    i += 1;
  }
}
const port = opt.port || process.env.PORT;
if (!port || !opt.out) {
  console.error('użycie: contact.cjs --port <p> --clip <klip> [--tier modest|all] [--frames 8] --out <plik.png>');
  process.exit(2);
}
const { port: _p, out, chrome: chromeOpt, ...rest } = opt;
if (!rest.frames && !rest.ts && !rest.figs && !rest.t) rest.frames = '8';
if (!rest.scale) rest.scale = '4';
const url = `http://127.0.0.1:${port}/dev/rig.html?${new URLSearchParams(rest)}`;

(async () => {
  const { chromium } = require('playwright');
  const executablePath = chromeOpt || process.env.CHROME || undefined;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  let bad = 0;
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') {
      if (m.type() === 'error') bad += 1;
      console.error(`[${m.type()}] ${m.text()}`);
    }
  });
  page.on('pageerror', (e) => {
    bad += 1;
    console.error(`[pageerror] ${e.message}`);
  });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 30000 });
  await page.screenshot({ path: path.resolve(out), fullPage: true });
  await browser.close();
  console.log(path.resolve(out));
  if (bad) process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
