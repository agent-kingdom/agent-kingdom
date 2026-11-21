#!/usr/bin/env node
'use strict';
// Wypiek części lalki do arkuszy dla malarza (docs/RIG.md, malowane części):
//   node tools/rig/paint/bake.cjs <port> <styl> <katalog> [S px na u, domyślnie 22] [--w 1024] [--h 1536] [--seeds 8]
//     [--group] [--grey #cfcfcf] [--skip public/themes/<styl>/rig/paint-data.js] [--pad 14]
// Strona dev/rig.html stylu z KISRig.collecting zbiera znaczniki części (render po statusach, bohater/pomocnik, ziarna,
// łódź); każda część ląduje w arkuszu W x H (S px na u) cztery razy: sheet-i.png (TEAM szary, białe tło),
// sheet-i-a.png (to samo, przezroczyste), sheet-i-m.png (TEAM #ff00ff), sheet-i-g.png (TEAM #00ff00) i layout.json.
// --group: części są grupowane po stroju (zestaw części: Antyk AkRig.partsRaw, inaczej status i rodzaj renderu), a grupa, która
// mieści się na jednym arkuszu, nie jest dzielona: cały strój maluje się na jednym obrazie (to samo światło i materiał).
// Bez --group jak dawniej: jedna wspólna kolejka półek. --grey: barwa wełny drużyny na arkuszu malarza.
// --skip: pomija części, które już są w podanym paint-data.js (dopiek brakujących wariantów; cut.py --merge).
// --seeds: ile ziaren renderować (warianty z bitów ziarna; 64+ pokrywa wszystkie warianty Antyku).
// --parts ua,fa,hand: tylko te części (klucz części R.part, Antyk), np. przemalowanie samych rąk.
// Playwright: pakiet playwright w NODE_PATH (np. z innego projektu).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VALUED = ['--w', '--h', '--seeds', '--grey', '--skip', '--parts', '--pad'];
const pos = argv.filter((a, i) => !a.startsWith('--') && !VALUED.includes(argv[i - 1]));
const [port, skin, outDir, sArg] = pos;
if (!port || !skin || !outDir) {
  console.error('użycie: node tools/rig/paint/bake.cjs <port> <styl> <katalog> [S] [--w 1024] [--h 1536] [--seeds 8]');
  process.exit(1);
}
const SW = +opt('--w', 1024);
const SH = +opt('--h', opt('--w', 1024));
const SEEDS = +opt('--seeds', 8);
const S = Number(sArg) || 22; // px na u (Naparstkowo ma większe jednostki: 5)
const PAD = +opt('--pad', 14); // odstęp części na arkuszu (malarz z luźnym obrysem: 24+)
const TEAM = '#3366cc';
const GREY = opt('--grey', '#cfcfcf'); // wełna drużyny na arkuszu malarza (Antyk: #b4b4b4, miejsce na światła i cienie fałd)
const GROUP = argv.includes('--group');
const PARTS = opt('--parts', '') ? opt('--parts', '').split(',').map((s) => s.trim()) : null;
const SKIP = (() => {
  const f = opt('--skip', '');
  if (!f) return [];
  const m = /KIS_PAINT\[[^\]]+\] = (\{.*\});/.exec(fs.readFileSync(f, 'utf8'));
  return m ? Object.keys(JSON.parse(m[1]).items || {}) : [];
})();

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: SW + 40, height: SH + 40 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.warn('[strona]', e.message));
  await page.goto(`http://127.0.0.1:${port}/dev/rig.html?theme=${skin}&clip=idle&frames=1`);
  await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
  // Zbieranie części i ramki (bbox w u, we własnym układzie <g> części) z grupą stroju.
  const items = await page.evaluate(({ skin, TEAM, GREY, SEEDS, SKIP, PARTS }) => {
    const skip = new Set(SKIP);
    const only = PARTS ? new Set(PARTS) : null;
    let pk = ''; // klucz części najbardziej zewnętrznej (--parts)
    const K = window.KISRig;
    const R = K.byTheme(skin);
    // grupa: zestaw najbardziej zewnętrznej funkcji części (Antyk), inaczej status i rodzaj renderu
    let depth = 0;
    let tag = '';
    let call = '';
    const raw = R.partsRaw;
    if (raw && R.part) {
      for (const [set, parts] of [...raw]) {
        for (const [key, v] of Object.entries(parts)) {
          const fn = v.fn;
          R.part(set, key, (c) => {
            if (!depth) { tag = set; pk = key; }
            depth++;
            try { return fn(c); } finally { depth--; }
          }, { layer: v.layer });
        }
      }
    }
    K.collected.clear();
    const group = new Map();
    const partOf = new Map();
    const orig = K.collected.set.bind(K.collected);
    K.collected.set = (k, v) => { if (!group.has(k)) { group.set(k, tag || call); partOf.set(k, pk); } return orig(k, v); };
    K.collecting = true;
    let errs = 0;
    for (const tier of ['poor', 'modest', 'rich', 'royal']) for (const hero of [true, false]) for (let seed = 0; seed < SEEDS; seed++) for (const boat of [false, true]) {
      call = `${tier}.${hero ? 'hero' : 'helper'}`;
      for (const color of [TEAM, '#f0d050']) {
        try { R.render({ color, hero, seed, tier, vendor: 'claude', model: '', boat }); } catch (e) { errs++; }
      }
    }
    K.collected.set = orig;
    const host = document.querySelector(`.${R.root}`);
    const rootAttrs = host ? `class="${host.getAttribute('class') || ''}" style="${(host.getAttribute('style') || '').replace(/"/g, '&quot;')}"` : `class="${R.rootClass} ${R.root}"`;
    const wrap = document.createElement('div');
    wrap.id = 'kis-bake';
    wrap.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647';
    document.body.append(wrap);
    window.__bakeRoot = rootAttrs;
    const out = [];
    for (const it of K.collected.values()) {
      if (skip.has(it.key)) continue;
      if (only && !only.has(partOf.get(it.key))) continue;
      const svg = it.draw(GREY).replace(/^<g([^>]*?) transform="[^"]*"/, '<g$1');
      wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><g ${rootAttrs}><g class="kb-item">${svg}</g></g></svg>`;
      const g = wrap.querySelector('.kb-item > *');
      if (g && g.style) g.style.setProperty('display', 'inline', 'important');
      let b = null;
      try { b = g ? g.getBBox() : null; } catch (e) { b = null; }
      if (!b || !(b.width > 0.01) || !(b.height > 0.01)) continue;
      out.push({ key: it.key, group: group.get(it.key) || '', part: partOf.get(it.key) || '', svg: Object.fromEntries([GREY, '#ff00ff', '#00ff00'].map((t) => [t, it.draw(t)])), b: [b.x, b.y, b.width, b.height] });
    }
    // rysowanie (it.draw) też potrzebuje trybu zbierania: styl z własnym drawPart daje wtedy wektor, nie obraz
    K.collecting = false;
    wrap.innerHTML = '';
    return { out, errs, n: K.collected.size };
  }, { skin, TEAM, GREY, SEEDS, SKIP, PARTS });
  console.log(`części: ${items.n}, z ramką: ${items.out.length}, błędy render: ${items.errs}`);

  // Grupy strojów po kolei; w grupie półki, wysokie najpierw; część za duża na arkusz dostaje mniejsze S.
  const sized = items.out.map((it) => {
    let sc = S;
    const room = Math.min(SW, SH) - 2 * PAD;
    const big = Math.max(it.b[2], it.b[3]) * S + 2;
    if (big > room) sc = (S * room) / big;
    const x0 = Math.floor(it.b[0] * sc);
    const y0 = Math.floor(it.b[1] * sc);
    const W = Math.ceil((it.b[0] + it.b[2]) * sc) - x0;
    const H = Math.ceil((it.b[1] + it.b[3]) * sc) - y0;
    return { ...it, sc, x0, y0, W, H };
  });
  const groups = new Map();
  for (const it of sized) {
    if (!GROUP) it.group = '';
    if (!groups.has(it.group)) groups.set(it.group, []);
    groups.get(it.group).push(it);
  }
  for (const g of groups.values()) g.sort((a, b) => b.H - a.H || b.W - a.W);
  const sheets = [];
  let cur = null;
  let cx = PAD;
  let cy = PAD;
  let rowH = 0;
  const fresh = () => { cur = []; sheets.push(cur); cx = PAD; cy = PAD; rowH = 0; };
  // Próba: czy cała grupa zmieści się od następnej półki bieżącego arkusza.
  const fits = (list) => {
    let x = PAD;
    let y = cur.length ? cy + rowH + PAD : cy;
    let h = 0;
    for (const it of list) {
      if (x + it.W + PAD > SW) { x = PAD; y += h + PAD; h = 0; }
      if (y + it.H + PAD > SH) return false;
      x += it.W + PAD;
      h = Math.max(h, it.H);
    }
    return true;
  };
  for (const [name, list] of groups) {
    if (!cur || !fits(list)) fresh();
    if (cur.length) { cx = PAD; cy += rowH + PAD; rowH = 0; } // nowa grupa od nowej półki
    for (const it of list) {
      if (cx + it.W + PAD > SW) { cx = PAD; cy += rowH + PAD; rowH = 0; }
      if (cy + it.H + PAD > SH) fresh();
      it.X = cx;
      it.Y = cy;
      cur.push(it);
      cx += it.W + PAD;
      rowH = Math.max(rowH, it.H);
    }
    console.log(`grupa ${name || '-'}: ${list.length} części`);
  }
  const layout = { skin, S, size: SW, w: SW, h: SH, team: TEAM, sheets: [] };
  for (let i = 0; i < sheets.length; i++) {
    const sh = sheets[i];
    const names = [...new Set(sh.map((it) => it.group))];
    layout.sheets.push({ i, groups: names, items: sh.map((it) => ({ key: it.key, group: it.group, part: it.part, px: [it.X, it.Y, it.W, it.H], u: [it.x0 / it.sc, it.y0 / it.sc, it.W / it.sc, it.H / it.sc] })) });
    for (const [suf, team, bg] of [['', GREY, '#ffffff'], ['-a', GREY, ''], ['-m', '#ff00ff', ''], ['-g', '#00ff00', '']]) {
      await page.evaluate(({ sh, team, bg, SW, SH }) => {
        const wrap = document.getElementById('kis-bake');
        const body = sh.map((it) => {
          const svg = it.svg[team].replace(/^<g([^>]*?) transform="[^"]*"/, '<g$1');
          return `<g transform="translate(${it.X - it.x0},${it.Y - it.y0}) scale(${it.sc})"><g class="kb-item">${svg}</g></g>`;
        }).join('');
        wrap.style.background = bg || 'transparent';
        wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="display:block"><g ${window.__bakeRoot}>${body}</g></svg>`;
        for (const g of wrap.querySelectorAll('.kb-item > *')) if (g.style) g.style.setProperty('display', 'inline', 'important');
        let st = document.getElementById('kis-bake-css');
        if (!st) {
          st = document.createElement('style');
          st.id = 'kis-bake-css';
          document.head.append(st);
        }
        st.textContent = `html,body{background:transparent!important}body>*:not(#kis-bake){visibility:hidden!important}#kis-bake,#kis-bake *{visibility:visible}`;
      }, { sh, team, bg, SW, SH });
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(outDir, `sheet-${i}${suf}.png`), clip: { x: 0, y: 0, width: SW, height: SH }, omitBackground: !bg });
    }
    console.log(`arkusz ${i}: ${sh.length} części (${names.join(', ')})`);
  }
  fs.writeFileSync(path.join(outDir, 'layout.json'), JSON.stringify(layout, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
