#!/usr/bin/env node
'use strict';
// Wypiek części skrzata Naparstkowa do malowania (format 2, NapRig.paintKit; para do tools/rig/paint/np_cut.py):
//   node tools/rig/paint/np_bake.cjs <port> <katalog> [S=12] [W=1024] [H=1536]
//     arkusze po strojach (status lub strój czynności, projektant i pomocnik razem), barwy wzorcowe; maski drużyny,
//     skóry i włosów z par magenta/zieleń (sheet-i-tm/-tg, -sm/-sg, -hm/-hg). NP_KEYS=plik.json: tylko te klucze
//     (arkusz 'retry'; z NP_GROUPS=1 osobno twarze, głowy z grzywkami i naramiennikami, rekwizyty, reszta).
//     NP_MINPX=220: drobne części i rekwizyty powiększone na arkuszu (do 3×), żeby malarz miał miejsce na szczegół;
//     np_cut.py i tak zapisuje je w px=12 na u.
//   node tools/rig/paint/np_bake.cjs <port> <katalog> --masks
//     maski każdej części osobno (mask/<i>-<klucz>-{a,tm,tg,sm,sg,hm,hg}.png, ramka z zapasem MASK_PAD) wg layout.json
//     istniejącego wypieku: obrysy sąsiednich części stykają się w przerwie arkusza, więc wycinek z alfy całego
//     arkusza łapał cudze kreski. np_cut.py bierze te maski, gdy są.
// Playwright: pakiet playwright w NODE_PATH.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const MASKS = process.argv.includes('--masks');
const [port, outDir, sArg, wArg, hArg] = process.argv.slice(2).filter((a) => a !== '--masks');
const MASK_PAD = 24; // zapas ramki maski (pół obrysu wychodzi do ok. 14 px poza getBBox)
const S = +(sArg || 12), SW = +(wArg || 1024), SH = +(hArg || 1536), PAD = 14;
const GREY = '#bdbdbd';
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: SW + 40, height: SH + 40 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.warn('[strona]', e.message));
  await page.goto(`http://127.0.0.1:${port}/dev/rig.html?theme=naparstkowo&clip=idle&frames=1`);
  await page.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
  const info = await page.evaluate(({ GREY }) => {
    const R = window.NapRig;
    const M = (window.NP_PAINT_COLLECT = new Map());
    const seeds = [];
    // fryzura (bity 6–8), twarz (bity 9–11, NpDraw.look face 0..7), wariant naparstka royal (bit 4), len fartucha (bity 12–13)
    for (let s = 0; s < 8; s++) for (let f = 0; f < 8; f++) for (const b of [0, 1]) for (let l = 0; l < 4; l++) seeds.push((s << 6) | (f << 9) | (b << 4) | (l << 12));
    let errs = 0;
    for (const tier of ['modest', 'poor', 'rich', 'royal']) for (const hero of [true, false]) for (const seed of seeds) for (const boat of [false, true]) {
      try { R.render({ color: '#3366cc', hero, seed, tier, vendor: 'claude', model: '', boat }); } catch (e) { errs++; }
    }
    // ładunek paczki (malowany rekwizyt 'parcel' w slocie cargo)
    for (const hero of [true, false]) try { R.render({ color: '#3366cc', hero, seed: 0, tier: 'modest', vendor: 'claude', model: '', boat: false, toolKey: 'parcel' }); } catch (e) { errs++; }
    window.NP_PAINT_COLLECT = null;
    const host = document.querySelector('.np-rig');
    const rootAttrs = host ? `class="${host.getAttribute('class') || ''}"` : 'class="rig np-rig"';
    window.__bakeRoot = rootAttrs;
    window.__bakeItems = [...M.values()];
    const wrap = document.createElement('div');
    wrap.id = 'kis-bake';
    wrap.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647';
    document.body.append(wrap);
    const st = document.createElement('style');
    st.textContent = 'html,body{background:transparent!important}body>*:not(#kis-bake),body>*:not(#kis-bake) *{visibility:hidden!important}#kis-bake,#kis-bake *{visibility:visible}#kis-bake .np-olx,#kis-bake .nzz{display:none!important}#kis-bake .kb-item>*{display:inline!important}';
    document.head.append(st);
    const K = R.paintKit;
    const out = [];
    window.__bakeItems.forEach((it, idx) => {
      const svg = K.draw(it.part, it.ctx, { team: GREY }).replace(/^<g([^>]*?) transform="[^"]*"/, '<g$1');
      wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><g ${rootAttrs}><g class="kb-item">${svg}</g></g></svg>`;
      const g = wrap.querySelector('.kb-item > *');
      let b = null;
      try { b = g ? g.getBBox() : null; } catch (e) { b = null; }
      if (!b || !(b.width > 0.01) || !(b.height > 0.01)) return;
      out.push({ idx, key: it.key, group: it.group, part: it.part_key, side: it.side, b: [b.x, b.y, b.width, b.height] });
    });
    wrap.innerHTML = '';
    return { out, errs, n: M.size };
  }, { GREY });
  console.log(`części: ${info.n}, z ramką: ${info.out.length}, błędy: ${info.errs}`);
  if (MASKS) {
    // maski części osobno, w tym samym położeniu ułamkowym co na arkuszu (przesunięcie całkowite)
    await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '#kis-bake .nlamp{display:none!important}'; document.head.append(st); });
    const lay = JSON.parse(fs.readFileSync(path.join(outDir, 'layout.json'), 'utf8'));
    const byKey = new Map(info.out.map((it) => [it.key, it]));
    const mdir = path.join(outDir, 'mask');
    fs.mkdirSync(mdir, { recursive: true });
    const VARS = [['a', { team: GREY }], ['tm', { team: '#ff00ff' }], ['tg', { team: '#00ff00' }], ['sm', { team: GREY, skin: '#ff00ff' }],
      ['sg', { team: GREY, skin: '#00ff00' }], ['hm', { team: GREY, hair: '#ff00ff' }], ['hg', { team: GREY, hair: '#00ff00' }]];
    let n = 0;
    let miss = 0;
    for (const sh of lay.sheets) {
      for (const li of sh.items) {
        const it = byKey.get(li.key);
        if (!it) { miss++; continue; }
        const [, , w, h] = li.px;
        const sc = w / li.u[2];
        const x0 = Math.round(li.u[0] * sc);
        const y0 = Math.round(li.u[1] * sc);
        const cw = w + 2 * MASK_PAD;
        const ch = h + 2 * MASK_PAD;
        for (const [suf, o] of VARS) {
          await page.evaluate(({ idx, o, x0, y0, sc, cw, ch, M }) => {
            const wrap = document.getElementById('kis-bake');
            const e = window.__bakeItems[idx];
            const svg = window.NapRig.paintKit.draw(e.part, e.ctx, o).replace(/^<g([^>]*?) transform="[^"]*"/, '<g$1');
            wrap.style.background = 'transparent';
            wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}" style="display:block"><g ${window.__bakeRoot}><g transform="translate(${M - x0},${M - y0}) scale(${sc})"><g class="kb-item">${svg}</g></g></g></svg>`;
          }, { idx: it.idx, o, x0, y0, sc, cw, ch, M: MASK_PAD });
          await page.screenshot({ path: path.join(mdir, `${sh.i}-${li.key}-${suf}.png`), clip: { x: 0, y: 0, width: cw, height: ch }, omitBackground: true });
        }
        n++;
      }
    }
    fs.writeFileSync(path.join(mdir, 'mask.json'), JSON.stringify({ pad: MASK_PAD }));
    console.log(`maski: ${n} części, brak klucza w lalce: ${miss}`);
    await browser.close();
    return;
  }
  // głowy osobno (jedna grupa twarzy), reszta po strojach
  const ONLY = process.env.NP_KEYS ? new Set(JSON.parse(fs.readFileSync(process.env.NP_KEYS, 'utf8'))) : null;
  const sized = info.out.filter((it) => !ONLY || ONLY.has(it.key)).map((it) => {
    // arkusz = strój (projektant i pomocnik razem); głowy przy częściach wspólnych (modest); stroje czynności
    // glove, tape i paperhat razem (mało części)
    const g0 = it.group.split('.')[0];
    const BODY = ['torso', 'apron', 'skirt', 'head', 'face', 'bangs', 'thimble', 'ua', 'fa', 'hand', 'thigh', 'shin', 'foot', 'cape', 'capeS', 'hat', 'torsoB', 'torsoF'];
    const byKind = it.part === 'face' ? 'face' : ['head', 'bangs', 'capeS'].includes(it.part) ? 'head' : BODY.includes(it.part) ? 'retry' : 'props';
    const g = ONLY ? (process.env.NP_GROUPS ? byKind : 'retry') : it.part === 'head' ? 'modest' : ['glove', 'tape', 'paperhat'].includes(g0) ? 'sets' : g0;
    let sc = S;
    const minPx = +(process.env.NP_MINPX || 0);
    if (minPx) sc = S * Math.min(3, Math.max(1, minPx / (Math.max(it.b[2], it.b[3]) * S)));
    const room = Math.min(SW, SH) - 2 * PAD;
    const big = Math.max(it.b[2], it.b[3]) * S + 2;
    if (big * (sc / S) > room) sc = (S * room) / big;
    const x0 = Math.floor(it.b[0] * sc), y0 = Math.floor(it.b[1] * sc);
    const W = Math.ceil((it.b[0] + it.b[2]) * sc) - x0, H = Math.ceil((it.b[1] + it.b[3]) * sc) - y0;
    return { ...it, group: g, sc, x0, y0, W, H };
  });
  const groups = new Map();
  for (const it of sized) { if (!groups.has(it.group)) groups.set(it.group, []); groups.get(it.group).push(it); }
  for (const g of groups.values()) g.sort((a, b) => b.H - a.H || b.W - a.W);
  const sheets = [];
  let cur = null, cx = PAD, cy = PAD, rowH = 0;
  const fresh = () => { cur = []; sheets.push(cur); cx = PAD; cy = PAD; rowH = 0; };
  for (const [name, list] of groups) {
    fresh(); // każdy strój od nowego arkusza
    for (const it of list) {
      if (cx + it.W + PAD > SW) { cx = PAD; cy += rowH + PAD; rowH = 0; }
      if (cy + it.H + PAD > SH) fresh();
      it.X = cx; it.Y = cy; cur.push(it); cx += it.W + PAD; rowH = Math.max(rowH, it.H);
    }
    console.log(`grupa ${name}: ${list.length} części`);
  }
  const layout = { S, w: SW, h: SH, grey: GREY, sheets: [] };
  // poświata lampki (.nlamp) nie należy do malunku: rysuje ją wektor nad malowaną częścią (rig.js), więc nie ma jej w alfie
  await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '#kis-bake .nlamp{display:none!important}'; document.head.append(st); });
  const VARS = [['', { team: GREY }, '#ffffff'], ['-a', { team: GREY }, ''], ['-tm', { team: '#ff00ff' }, ''], ['-tg', { team: '#00ff00' }, ''],
    ['-sm', { team: GREY, skin: '#ff00ff' }, ''], ['-sg', { team: GREY, skin: '#00ff00' }, ''], ['-hm', { team: GREY, hair: '#ff00ff' }, ''], ['-hg', { team: GREY, hair: '#00ff00' }, '']];
  for (let i = 0; i < sheets.length; i++) {
    const sh = sheets[i];
    layout.sheets.push({ i, group: sh[0].group, items: sh.map((it) => ({ key: it.key, part: it.part, side: it.side, px: [it.X, it.Y, it.W, it.H], u: [it.x0 / it.sc, it.y0 / it.sc, it.W / it.sc, it.H / it.sc] })) });
    for (const [suf, o, bg] of VARS) {
      await page.evaluate(({ sh, o, bg, SW, SH }) => {
        const wrap = document.getElementById('kis-bake');
        const K = window.NapRig.paintKit;
        const body = sh.map((it) => {
          const e = window.__bakeItems[it.idx];
          const svg = K.draw(e.part, e.ctx, o).replace(/^<g([^>]*?) transform="[^"]*"/, '<g$1');
          return `<g transform="translate(${it.X - it.x0},${it.Y - it.y0}) scale(${it.sc})"><g class="kb-item">${svg}</g></g>`;
        }).join('');
        wrap.style.background = bg || 'transparent';
        wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="display:block"><g ${window.__bakeRoot}>${body}</g></svg>`;
      }, { sh: sh.map(({ idx, X, Y, x0, y0, sc }) => ({ idx, X, Y, x0, y0, sc })), o, bg, SW, SH });
      await page.waitForTimeout(60);
      await page.screenshot({ path: path.join(outDir, `sheet-${i}${suf}.png`), clip: { x: 0, y: 0, width: SW, height: SH }, omitBackground: !bg });
    }
    console.log(`arkusz ${i}: ${sh.length} części (${sh[0].group})`);
  }
  fs.writeFileSync(path.join(outDir, 'layout.json'), JSON.stringify(layout, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
