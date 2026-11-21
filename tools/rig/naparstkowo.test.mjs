// Test lalki Naparstkowa (themes/naparstkowo/rig/, silnik core/rig.js; docs/RIG.md, spec §G): kompilacja bez ostrzeżeń
// IK i pętli, pętle domknięte, kontakt narzędzi z miejscami < 1 px (metadane klipów: checks, rowPts, contactOf), cele dłoni
// w kluczach osiągnięte, stopy bez poślizgu, stopa w marszu i przy noszeniu cofa się z prędkością mapy, CSS w zakresie
// stylu, rysunki bez liter (poza wszywką flagi) i izolacja od innych stylów.
// Uruchom: node --test tools/rig/naparstkowo.test.mjs
// Pliki stylu to zwykłe skrypty przeglądarki: wczytujemy je w vm w kolejności z themes/catalog.js (npRigFiles)
// i rig/manifest.js, z atrapą dokumentu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PUB = new URL('../../public/', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, PUB), 'utf8');
const RAD = Math.PI / 180;
const rot = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const SCOPE = 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';

// Manifest lalki (lista części i klipów).
function manifest() {
  const w = {};
  w.window = w;
  vm.createContext(w);
  vm.runInContext(read('themes/naparstkowo/rig/manifest.js'), w);
  return w.NP_RIG_MANIFEST;
}
// Lista plików lalki w kolejności wczytywania: ta sama funkcja co na stronie (window.npRigFiles z catalog.js).
function rigFiles() {
  const cat = read('themes/catalog.js');
  const m = cat.match(/window\.npRigFiles = \(m = \{\}\) => \{\s*const list = (\[[^\n]*\]);/);
  assert.ok(m, 'catalog.js ma window.npRigFiles z listą plików lalki');
  const list = vm.runInNewContext(m[1], { m: manifest() });
  return list.map((k) => `themes/naparstkowo/${k}.js`);
}

// Atrapa elementu: wystarczy na <style> wstawiane przez pliki lalki.
function fakeEl(log) {
  const el = {
    id: '', textContent: '', innerHTML: '', style: {}, children: [], dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {}, append(...c) { el.children.push(...c); }, appendChild(c) { el.children.push(c); },
    insertAdjacentHTML(_, h) { el.innerHTML += h; }, querySelector: () => null, querySelectorAll: () => [],
  };
  log.push(el);
  return el;
}

// Wczytuje rdzeń i pliki lalki przy data-theme = theme (i data-theme-base = base). Zwraca okno, NapRig, ostrzeżenia,
// elementy utworzone i wstawione do dokumentu oraz nowe globale.
function load(theme = 'naparstkowo', base = '') {
  const warns = [];
  const created = [];
  const appended = [];
  const cons = { ...console, log() {}, warn: (...a) => warns.push(a.join(' ')), error: (...a) => warns.push(`ERROR ${a.join(' ')}`) };
  const document = {
    documentElement: { dataset: base ? { theme, themeBase: base } : { theme }, classList: { toggle() {}, add() {} }, style: { setProperty() {} } },
    currentScript: { src: 'http://x/' },
    createElement: () => fakeEl(created),
    createElementNS: () => fakeEl(created),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    head: { append: (...c) => appended.push(...c), appendChild: (c) => appended.push(c) },
    body: { append: (...c) => appended.push(...c), appendChild: (c) => appended.push(c) },
  };
  const win = {
    document, location: { href: 'http://x/', search: '', pathname: '/' }, console: cons, URL, URLSearchParams,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
    addEventListener() {}, KISThemes: { register() {}, get: () => null },
  };
  win.window = win;
  vm.createContext(win);
  for (const f of ['core/art.js', 'themes/naparstkowo/art.js', 'core/rig.js']) vm.runInContext(read(f), win, { filename: f });
  const before = new Set(Object.keys(win));
  for (const f of rigFiles()) vm.runInContext(read(f), win, { filename: f });
  const globals = Object.keys(win).filter((k) => !before.has(k));
  return { win, R: win.NapRig, warns, created, appended, globals };
}

const A = load('naparstkowo');
const { R } = A;
const compiled = R.compile();
const B = A.win.NP_RIG_BONES;
const CLIPS = [...R.clips.values()].filter((c) => c.solved);
// Skala postaci: pomocnik (selektor .peltast) 1,1, projektant i klipy wspólne 1,45 (spec: k = 1,45 / 1,1).
const kOf = (c) => (/\.peltast\b/.test(c.selector || '') ? 1.1 : 1.45);

// Próbka kanałów klipu w chwili t (jak sampleKeys rdzenia, na kluczach po normalize).
function sample(c, t) {
  const K = c.solved.K;
  let i = 0;
  while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const a = K[i];
  const b = K[i + 1] || a;
  const span = b.t - a.t;
  const e = span > 0 ? a.ease(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  const v = (f) => (a[f] == null ? null : Array.isArray(a[f]) ? a[f].map((x, j) => x + (b[f][j] - x) * e) : a[f] + (b[f] - a[f]) * e);
  const out = {};
  for (const f of ['root', 'rot', 'face', 'footN', 'footF', 'footNa', 'footFa', 'handN', 'handF', 'elbowN', 'elbowF', 'kneeN', 'kneeF']) out[f] = v(f);
  return out;
}
// Punkt z układu korzenia lalki do układu stóp: translate(root) rotate(rot) scale(face, 1).
const world = (p, root, r, face) => add(root, rot([p[0] * (face ?? 1), p[1]], r || 0));
// Punkt w dłoni (local w układzie chwytu, obrócony o rl) w chwili t, w układzie stóp.
function handPt(c, t, side, local, rl = 0) {
  const p = R.poseAt(c.name, t / c.dur);
  const s = sample(c, t);
  const q = add(p[`wrist${side}`], rot(add(B.grip, rot(local, rl)), p[`hand${side}A`]));
  return world(q, p.root, p.rot, s.face);
}

test('manifest i katalog: każdy plik lalki istnieje i każdy plik rig/ jest wczytywany', () => {
  const listed = rigFiles();
  for (const f of listed) assert.ok(fs.existsSync(new URL(f, PUB)), `brak ${f}`);
  const dir = new URL('themes/naparstkowo/rig/', PUB);
  const onDisk = [
    // paint-data.js (malowane części) wczytuje catalog.js osobno: jego brak to tylko wektor
    ...fs.readdirSync(dir).filter((f) => f !== 'manifest.js' && f !== 'paint-data.js'),
    ...fs.readdirSync(new URL('clips/', dir)).map((f) => `clips/${f}`),
    ...fs.readdirSync(new URL('parts/', dir)).map((f) => `parts/${f}`),
  ].filter((f) => f.endsWith('.js')).map((f) => `themes/naparstkowo/rig/${f}`);
  for (const f of onDisk) assert.ok(listed.includes(f), `${f} nie jest w manifeście`);
  assert.ok(read('themes/catalog.js').includes("'themes/naparstkowo/rig/rig.css'"), 'rig.css w arkuszach Naparstkowa');
  assert.ok(read('themes/catalog.js').includes('/rig/paint-data.js'), 'paint-data.js wczytywany przez catalog.js');
});

test('wczytanie i kompilacja bez ostrzeżeń ani błędów', () => {
  assert.equal(compiled, true, 'compile() zwraca true');
  assert.ok(R.ready !== false, 'NapRig gotowy');
  assert.deepEqual(A.warns, []);
  assert.ok(CLIPS.length >= 40, `klipów: ${CLIPS.length}`);
});

test('IK: cel żadnej kończyny nie leży poza zasięgiem, kości mają stałą długość', () => {
  const bad = [];
  const chains = [['shN', 'elbowN', B.ua], ['elbowN', 'wristN', B.fa], ['shF', 'elbowF', B.ua], ['elbowF', 'wristF', B.fa],
    ['hipN', 'kneeN', B.thigh], ['kneeN', 'ankN', B.shin], ['hipF', 'kneeF', B.thigh], ['kneeF', 'ankF', B.shin]];
  for (const c of CLIPS) {
    const N = Math.min(600, Math.max(60, Math.round(c.dur * 20)));
    for (let i = 0; i <= N; i++) {
      const p = R.poseAt(c.name, i / N);
      // Przy zmianie strony zgięcia (elbow/knee między −1 a 1) rdzeń celowo skraca łańcuch w poseAt (płynne przejście);
      // takie próbki pomijamy.
      const sm = sample(c, (i / N) * c.dur);
      const half = (n) => sm[n] != null && Math.abs(Math.abs(sm[n]) - 1) > 1e-6;
      for (const [a, b, len] of chains) {
        if ((/elbowN|wristN/.test(b) && half('elbowN')) || (/elbowF|wristF/.test(b) && half('elbowF'))
          || (/kneeN|ankN/.test(b) && half('kneeN')) || (/kneeF|ankF/.test(b) && half('kneeF'))) continue;
        const d = Math.hypot(p[b][0] - p[a][0], p[b][1] - p[a][1]);
        if (Math.abs(d - len) > 1e-3) bad.push(`${c.name} ${a}-${b} ${d.toFixed(3)} ≠ ${len}`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 5), []);
  assert.ok(!A.warns.some((w) => /poza zasięgiem/.test(w)));
});

test('pętla: pierwszy klucz = ostatni klucz na każdym kanale', () => {
  const bad = [];
  const same = (x, y) => (Array.isArray(x) ? x.every((v, i) => Math.abs(v - y[i]) < 1e-6) : Math.abs(x - y) < 1e-6);
  for (const c of CLIPS) {
    const K = c.solved.K;
    const a = K[0];
    const z = K[K.length - 1];
    assert.ok(Math.abs(z.t - c.dur) < 1e-6, `${c.name}: ostatni klucz w dur`);
    for (const f of Object.keys(a)) {
      if (['t', 'ease', 'show', 'hide', 'handNr', 'handFr'].includes(f) || a[f] == null || z[f] == null) continue;
      if (!same(a[f], z[f])) bad.push(`${c.name}.${f}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(!A.warns.some((w) => /pętla skoczy/.test(w)));
});

test('kontakt narzędzi z miejscami < 1 px (metadane klipów: checks, rowPts, contactOf)', (t) => {
  const bad = [];
  const stat = {};
  const note = (c, errU) => {
    const px = errU * kOf(c);
    const s = (stat[c.name] ||= { n: 0, worst: 0 });
    s.n += 1;
    s.worst = Math.max(s.worst, px);
    return px;
  };
  for (const c of CLIPS) {
    // checks: punkt local w dłoni side (układ chwytu) w chwili t ma leżeć w at (u, układ stóp)
    for (const ch of c.checks || []) {
      const p = handPt(c, ch.t, ch.side, ch.local, ch.rot || 0);
      const px = note(c, Math.hypot(p[0] - ch.at[0], p[1] - ch.at[1]));
      if (px >= 1) bad.push(`${c.name} ${ch.id} t=${ch.t}: ${px.toFixed(2)} px`);
    }
    // rowPts + hitLocal (Szwalnia): przy każdej iskierce sp<n><j> czoło młoteczka w punkcie rzędu pinezek n
    if (c.rowPts && c.hitLocal) {
      for (const key of c.keys) {
        for (const id of key.show || []) {
          const m = /^sp(\d)(\d)$/.exec(id);
          if (!m) continue;
          const p = handPt(c, key.t, 'N', c.hitLocal);
          const T = c.rowPts[+m[1] - 1];
          const px = note(c, Math.hypot(p[0] - T[0], p[1] - T[1]));
          if (px >= 1) bad.push(`${c.name} iskra ${id} t=${key.t}: ${px.toFixed(2)} px`);
        }
      }
    }
    // contactOf(t) → { N|F: { p, L, skip } }: punkt L od nadgarstka wzdłuż dłoni (opuszki, grot) w p (u)
    if (typeof c.contactOf === 'function') {
      const N = 1200;
      for (let i = 0; i < N; i++) {
        const tt = (i / N) * c.dur;
        const ct = c.contactOf(tt);
        const pose = R.poseAt(c.name, i / N);
        const s = sample(c, tt);
        for (const side of ['N', 'F']) {
          const q = ct?.[side];
          if (!q || q.skip || !q.p) continue;
          const tip = world(add(pose[`wrist${side}`], rot([0, q.L], pose[`hand${side}A`])), pose.root, pose.rot, s.face);
          const px = note(c, Math.hypot(tip[0] - q.p[0], tip[1] - q.p[1]));
          if (px >= 1) bad.push(`${c.name} ${side} t=${tt.toFixed(2)}: ${px.toFixed(2)} px`);
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
  // Każde stanowisko z narzędziem przy miejscu ma klip ze sprawdzonym kontaktem.
  for (const act of ['forge', 'drill', 'archive', 'scribe', 'painter']) {
    const n = CLIPS.filter((c) => c.act === act && stat[c.name]?.n).length;
    assert.ok(n >= 2, `czynność ${act}: klipy projektanta i pomocnika ze sprawdzonym kontaktem (${n})`);
  }
  t.diagnostic(`kontakty: ${Object.entries(stat).map(([n, s]) => `${n} ${s.n}× ≤ ${s.worst.toFixed(2)} px`).join(', ')}`);
});

test('cele dłoni w kluczach osiągnięte (rekwizyty liczone z pozy: Pasmanteria, Przystań, rejs, budowa, sen, Fotel)', () => {
  // Klipy bez metadanych kontaktu rysują rekwizyty z tej samej pozy, którą podają kluczom: wystarczy, że nadgarstek
  // dochodzi do celu klucza (< 1 px mapy). Cele biegunowe (handNp) pomijamy.
  const bad = [];
  for (const c of CLIPS) {
    const K = c.solved.K;
    for (const k of K) {
      const p = R.poseAt(c.name, Math.min(k.t / c.dur, 1 - 1e-9));
      for (const s of ['N', 'F']) {
        if (!k[`hand${s}`] || k[`hand${s}p`]) continue;
        const w = p[`wrist${s}`];
        const e = Math.hypot(w[0] - k[`hand${s}`][0], w[1] - k[`hand${s}`][1]) * kOf(c);
        if (e >= 1) bad.push(`${c.name} hand${s} t=${k.t}: ${e.toFixed(2)} px`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 8), []);
});

test('stopy bez poślizgu poza marszem: stopa na ziemi stoi w miejscu (< 0,1 u między próbkami)', () => {
  const bad = [];
  for (const c of CLIPS) {
    if (c.gait) continue;
    const N = Math.min(3000, Math.round(c.dur * 60));
    let prev = null;
    let worst = 0;
    let at = '';
    for (let i = 0; i <= N; i++) {
      const s = sample(c, (i / N) * c.dur);
      const cur = { face: s.face ?? 1 };
      for (const f of ['footN', 'footF']) cur[f] = Math.abs(s[f][1]) < 1e-3 ? world(s[f], s.root, s.rot, s.face) : null;
      if (prev && Math.abs(cur.face - prev.face) < 1e-6) {
        for (const f of ['footN', 'footF']) {
          if (!cur[f] || !prev[f]) continue;
          const d = Math.hypot(cur[f][0] - prev[f][0], cur[f][1] - prev[f][1]);
          if (d > worst) { worst = d; at = `${f} t=${((i / N) * c.dur).toFixed(2)} s`; }
        }
      }
      prev = cur;
    }
    if (worst >= 0.1) bad.push(`${c.name}: ${worst.toFixed(3)} u (${at})`);
  }
  assert.deepEqual(bad, []);
});

test('stopy bez sunięcia: stopa na ziemi nie przesuwa się w jednym ciągu o 0,5 u i więcej (krok ma łuk)', () => {
  // Wyjątek: pal-sit — tragarz siedzi na szpulce i wyciąga nogę po podłodze (stopa nie niesie ciężaru).
  const SEATED = ['pal-sit'];
  const bad = [];
  for (const c of CLIPS) {
    if (c.gait || SEATED.includes(c.name)) continue;
    const K = c.solved.K;
    for (const f of ['footN', 'footF']) {
      let run = 0;
      let from = 0;
      for (let i = 0; i < K.length - 1; i++) {
        const a = K[i];
        const b = K[i + 1];
        const on = Math.abs(a[f][1]) < 1e-3 && Math.abs(b[f][1]) < 1e-3 && (a.face ?? 1) === (b.face ?? 1);
        const dx = on ? world(b[f], b.root, b.rot, b.face)[0] - world(a[f], a.root, a.rot, a.face)[0] : 0;
        if (on && Math.abs(dx) > 1e-3) {
          if (!run) from = a.t;
          run += dx;
          if (Math.abs(run) >= 0.5) { bad.push(`${c.name} ${f} od ${from} s: ${run.toFixed(2)} u`); run = 0; }
        } else run = 0;
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('marsz i noszenie: stopa w podporze cofa się z prędkością mapy (±2 %)', () => {
  // spec §G.3: 72,7 / 110,2 / 50,9 / 67,1 u/s (KISMotion.speed 3,1 × 34 px/s × czynnik / k). Warianty noszenia
  // (pod brodą, guzik) idą z tą samą prędkością co paczka.
  const WANT = { walk: 72.7, 'walk-pom': 110.2, carry: 50.9, 'carry-pom': 67.1, 'carry-chin': 50.9, 'carry-chin-pom': 67.1, 'carry-button': 50.9, 'carry-button-pom': 67.1 };
  const bad = [];
  for (const [name, want] of Object.entries(WANT)) {
    const c = R.clips.get(name);
    assert.ok(c?.solved && c.gait, `${name}: klip chodu`);
    const dur = c.durHero || c.durHelper || c.dur;
    const N = 800;
    const v = [];
    for (let i = 0; i < N; i++) {
      const a = R.poseAt(name, i / N);
      const b = R.poseAt(name, (i + 1) / N);
      for (const s of ['N', 'F']) {
        // stopa płasko na ziemi: kostka na wysokości kostki w obu próbkach (korzeń chodu stoi w [0, 0])
        const ya = a[`ank${s}`][1] + a.root[1];
        const yb = b[`ank${s}`][1] + b.root[1];
        if (Math.abs(ya + B.ankle) < 0.01 && Math.abs(yb + B.ankle) < 0.01) v.push(((b[`ank${s}`][0] + b.root[0] - a[`ank${s}`][0] - a.root[0]) * N) / dur);
      }
    }
    assert.ok(v.length > 10, `${name}: są próbki stopy płasko na ziemi`);
    v.sort((x, y) => x - y);
    const med = -v[v.length >> 1];
    if (Math.abs(med - want) > want * 0.02) bad.push(`${name}: ${med.toFixed(1)} u/s, mapa ${want} u/s`);
  }
  assert.deepEqual(bad, []);
});

// Lista selektorów rozdzielona przecinkami najwyższego poziomu (nie w :is(…), :not(…) i zagnieżdżeniach).
function splitTop(s) {
  const out = [];
  let d = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') d++;
    else if (ch === ')') d--;
    if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  return [...out, cur];
}

// Selektory reguł arkusza (bez @media, @keyframes i ich klatek) oraz nazwy @keyframes.
function rulesOf(text) {
  const sels = [];
  const frames = [];
  let depth = 0;
  let kf = -1;
  let buf = '';
  for (const ch of text) {
    if (ch === '{') {
      const s = buf.trim();
      if (/^@keyframes/.test(s)) { kf = depth; frames.push(s.slice(10).trim()); }
      else if (!/^@/.test(s) && kf < 0) sels.push(s);
      depth++;
      buf = '';
    } else if (ch === '}') {
      depth--;
      if (depth === kf) kf = -1;
      buf = '';
    } else if (ch === ';' && depth > 0) buf = '';
    else buf += ch;
  }
  return { sels, frames };
}

test('CSS: każda reguła w zakresie stylu, klatki np-, bez filtrów, animacje tylko przy pełnym ruchu', () => {
  const css = A.created.find((e) => e.id === 'np-rig-clips')?.textContent || '';
  assert.ok(css.length > 1000, 'arkusz klipów jest wygenerowany');
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const sheets = { 'np-rig-clips': css, 'rig.css': strip(read('themes/naparstkowo/rig/rig.css')), 'figure.css': strip(read('themes/naparstkowo/figure.css')) };
  for (const e of A.created) if (e.id && e.id !== 'np-rig-clips' && e.textContent) sheets[e.id] = e.textContent;
  for (const e of A.created) if (!e.id && /[{}]/.test(e.textContent)) sheets[`<style> bez id #${A.created.indexOf(e)}`] = e.textContent;
  for (const [name, text] of Object.entries(sheets)) {
    const { sels, frames } = rulesOf(strip(text));
    assert.ok(sels.length > 0 || frames.length > 0, `${name}: są reguły`);
    for (const f of frames) assert.ok(/^np-/.test(f), `${name}: @keyframes ${f} bez przedrostka np-`);
    for (const s of sels) {
      for (const one of splitTop(s)) {
        const o = one.trim();
        // html.np-near:is(…) — ta sama reguła zakresu z klasą widoku (rig/view.js)
        const ok = o.startsWith(SCOPE) || o.startsWith(`html.np-near${SCOPE.slice(4)}`) || /^\d+(\.\d+)?%$|^(from|to)$/.test(o);
        assert.ok(ok, `${name}: selektor poza zakresem: ${o.slice(0, 100)}`);
      }
    }
    assert.ok(!/(^|[;{\s])filter\s*:/.test(text), `${name}: filtr CSS`);
    assert.ok(!/animation(-name)?\s*:[^;{}]*!important/.test(text), `${name}: animacja z !important`);
  }
  // Animacje lalki (klipy) wyłącznie w @media (prefers-reduced-motion: no-preference): poza nią zostaje poza z t = 0.
  const media = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(media >= 0, 'arkusz klipów ma blok pełnego ruchu');
  assert.ok(!/animation:(?!none)/.test(css.slice(0, media)), 'animacja klipu poza blokiem pełnego ruchu');
  // Wszystkie @keyframes postaci Naparstkowa mają przedrostek np- (spec §G.8).
  const files = [];
  const walk = (u) => {
    for (const d of fs.readdirSync(u, { withFileTypes: true })) {
      if (d.isDirectory()) walk(new URL(`${d.name}/`, u));
      else if (/\.(css|js)$/.test(d.name)) files.push(new URL(d.name, u));
    }
  };
  // Postać: rig/ i figure.css (theme.css ma klatki interfejsu, nie postaci).
  walk(new URL('themes/naparstkowo/rig/', PUB));
  files.push(new URL('themes/naparstkowo/figure.css', PUB), new URL('themes/naparstkowo/art.js', PUB));
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of src.matchAll(/@keyframes\s+([\w$\-{}]+)/g)) {
      if (m[1].startsWith('$')) continue; // nazwa z szablonu JS sprawdzona wyżej w gotowym arkuszu
      assert.ok(/^np-/.test(m[1]), `${f.pathname.split('/public/')[1]}: @keyframes ${m[1]}`);
    }
  }
});

test('rysunki: napis tylko na wszywce flagi (flag.js) i znak snu „zzz” silnika, obrazy rastrowe tylko z rig.js', () => {
  for (const f of rigFiles()) {
    const src = read(f).replace(/<g class="zzz">(<text[^>]*>[zZ]<\/text>)+<\/g>/g, '');
    if (!f.endsWith('/flag.js')) assert.ok(!/<text\b/.test(src), `${f}: <text> poza wszywką flagi`);
    // malunek (paint-data.js) wstawia tylko rig.js (drawPart, NapRig.paint); reszta lalki rysuje wektorem albo przez nie
    // wyjątek v5: malowany manekin Przymierzalni (draw.js mannequinImg, img/nsb-drill-form-*) to rekwizyt miejsca
    const src2 = f.endsWith('/rig/draw.js') ? src.replace(/<image\$\{cls[^\n]*nsb-drill-form-[^\n]*/, '') : src;
    if (!f.endsWith('/rig/rig.js')) assert.ok(!/<image\b/.test(src2), `${f}: <image> poza rig.js`);
    assert.ok(!/\bfilter\s*[:=]/.test(src), `${f}: filtr na postaci`);
  }
  // Znaczniki gotowej lalki: tekst tylko w .np-noflip (wszywka) i w .zzz.
  const html = R.render({ color: '#2a6fdb', hero: true, seed: 3, tier: 'rich', vendor: 'claude', model: 'claude-opus-4-6', effort: 'high' });
  const texts = [...html.matchAll(/<text\b[^>]*class="([^"]*)"/g)].map((m) => m[1]);
  for (const cl of texts) assert.ok(/np-fl-name/.test(cl), `tekst w lalce: ${cl}`);
});

test('statusy: każdy z czterech daje lalkę, royal ma palankin', () => {
  for (const tier of ['poor', 'modest', 'rich', 'royal']) {
    for (const hero of [true, false]) {
      const html = R.render({ color: '#c0392b', hero, seed: 5, tier, vendor: 'openai', model: 'gpt-5', effort: 'low' });
      assert.ok(html && html.length > 2000, `${tier} ${hero ? 'projektant' : 'pomocnik'}: znaczniki`);
      if (tier === 'royal') assert.ok(/np-pal/.test(html), 'royal: palankin');
      else assert.ok(new RegExp(`np-${tier}\\b`).test(html), `${tier}: klasa statusu na korzeniu`);
    }
  }
});

test('tłum: osiem twarzy i osiem fryzur z ziarna, twarz i grzywka bez animacji, bez naramiennika', () => {
  const D = A.win.NpDraw;
  const faces = new Set();
  const styles = new Set();
  for (let s = 0; s < 4096; s += 64) {
    const l = D.look(s * 7 + 64, true);
    faces.add(l.face);
    styles.add(l.style);
  }
  assert.equal(faces.size, 8, `twarze: ${[...faces]}`);
  assert.equal(styles.size, 8, `fryzury: ${[...styles]}`);
  const html = R.render({ color: '#2563eb', hero: true, seed: 3 << 9, tier: 'modest', vendor: 'claude', model: '' });
  assert.ok(/class="np-face"/.test(html) && /class="np-bangs"/.test(html), 'kości face i bangs w lalce');
  assert.ok(!/np-capeS/.test(html), 'bez naramiennika');
  const css = A.created.find((e) => e.id === 'np-rig-clips')?.textContent || '';
  assert.ok(/@keyframes np-walk/.test(css), 'arkusz klipów jest');
  // kości face i bangs (rekwizyt „face” guzika w carry-button ma własne klatki -a-face)
  const kf = (css.match(/@keyframes np-[\w-]+-(face|bangs)\{/g) || []).filter((k) => !/-a-(face|bangs)\{$/.test(k));
  assert.deepEqual(kf, [], 'face i bangs bez klatek');
  const a = R.render({ color: '#2563eb', hero: true, seed: 0, tier: 'modest', vendor: 'claude', model: '' });
  const b = R.render({ color: '#2563eb', hero: true, seed: 5 << 9, tier: 'modest', vendor: 'claude', model: '' });
  const faceOf = (h) => h.slice(h.indexOf('class="np-face"'), h.indexOf('class="np-bangs"'));
  assert.notEqual(faceOf(a), faceOf(b), 'różne ziarna, różne twarze');
});

test('izolacja: na stronie Aten i Antyku pliki lalki Naparstkowa nic nie definiują i nic nie wstawiają', () => {
  for (const theme of ['ateny', 'antyk']) {
    const O = load(theme, theme === 'ateny' ? 'antyk' : '');
    assert.deepEqual(O.globals, [], `${theme}: brak nowych globali`);
    assert.equal(O.R, undefined, `${theme}: brak NapRig`);
    assert.equal(O.appended.length, 0, `${theme}: brak elementów w <head>/<body>`);
    assert.equal(O.created.length, 0, `${theme}: brak utworzonych elementów`);
    assert.deepEqual(O.warns, []);
  }
  // Styl zbudowany na Naparstkowie (data-theme-base) dostaje lalkę.
  const D = load('naparstkowo-pochodny', 'naparstkowo');
  assert.ok(D.R, 'styl pochodny: NapRig');
  // Globale Naparstkowa: tylko te z przedrostkiem Np/NP_/NapRig.
  for (const g of A.globals) assert.ok(/^(Np|NP_|NapRig$)/.test(g), `global ${g}`);
});

test('izolacja: catalog.js pobiera manifest lalki tylko dla Naparstkowa i stylów na nim', () => {
  const run = (theme) => {
    const writes = [];
    const reg = new Map();
    const KISThemes = {
      register(k, d) {
        const o = reg.get(k) || { files: {} };
        reg.set(k, { ...o, ...d, files: { ...o.files, ...(d.files || {}) } });
      },
      get: (k) => reg.get(k),
      chain(k) {
        const out = [];
        for (let c = k; c; c = reg.get(c)?.base) out.unshift(c);
        return out;
      },
    };
    const w = {
      KISThemes, URLSearchParams, URL, location: { search: `?theme=${theme}` }, localStorage: { getItem: () => null },
      document: { currentScript: { src: 'http://x/themes/catalog.js' }, write: (s) => writes.push(s) },
    };
    w.window = w;
    vm.createContext(w);
    vm.runInContext(read('themes/catalog.js'), w);
    return writes.join('');
  };
  assert.ok(/naparstkowo\/rig\/manifest\.js/.test(run('naparstkowo')), 'Naparstkowo wczytuje manifest');
  for (const t of ['ateny', 'antyk']) assert.ok(!/naparstkowo\//.test(run(t)), `${t}: bez plików Naparstkowa`);
});

test('Drzemkownia: rząd tuż za malowaną kanapą zablokowany, rząd dalej wolny (oparcie zakrywało skrzaty)', () => {
  const w = { NapKit: { C: {}, wash: () => '' }, Art: {} };
  w.window = w;
  vm.createContext(w);
  vm.runInContext(read('themes/naparstkowo/places/camp.js'), w);
  const camp = w.Places.camp;
  const blocked = (x, y) => camp.block.some(([x0, y0, bw, bd]) => x >= x0 && x < x0 + bw && y >= y0 && y < y0 + bd);
  // kanapa: gx 0,15…3,58 działki, oparcie przy y = 0,15 (places/camp.js); jej sylwetka sięga rzędu y = −1
  for (let x = 0; x < 4; x++) assert.ok(blocked(x, -1), `pole (${x}, −1) za kanapą zablokowane`);
  for (let x = 0; x < 6; x++) assert.ok(!blocked(x, -2), `pole (${x}, −2) wolne: przejście do Przymierzalni zostaje`);
  // żaden blok poza działką nie ma 4 pól i więcej (silnik dałby mu cień budynku na pustej podłodze)
  for (const [x0, y0, bw, bd] of camp.block) if (y0 < 0) assert.ok(bw * bd < 4, `blok [${x0}, ${y0}, ${bw}, ${bd}] bez cienia budynku`);
});
