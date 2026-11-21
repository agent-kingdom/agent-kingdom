// Test lalki Antyku (themes/antyk/rig/, silnik core/rig.js; docs/RIG.md, spec §G.3): kompilacja bez ostrzeżeń IK i pętli,
// pętle domknięte, kontakt narzędzi z rekwizytami miejsc < 1 px (metadane contacts klipów), stopy bez poślizgu, stopa
// w marszu cofa się z prędkością mapy, warstwa tylna tułowia ma klasę r-torso, CSS w zakresie stylu, izolacja od Aten.
// Uruchom: node --test tools/rig/antyk.test.mjs
// Pliki stylu to zwykłe skrypty przeglądarki: wczytujemy je w vm w kolejności z themes/catalog.js, z atrapą dokumentu.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const PUB = new URL('../../public/', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, PUB), 'utf8');
const RAD = Math.PI / 180;
const rot = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// Lista plików lalki z katalogu stylów (wpis antyk, pole art): jedno źródło prawdy o kolejności wczytywania.
function rigFiles() {
  const cat = read('themes/catalog.js');
  const m = cat.match(/themes\/antyk\/art\.js', \.\.\.\[([\s\S]*?)\]\s*\.map\(\(k\) => `themes\/antyk\/rig\/\$\{k\}\.js`\)/);
  assert.ok(m, 'wpis antyk w catalog.js ma listę plików lalki');
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => `themes/antyk/rig/${x[1]}.js`);
}

// Atrapa elementu: wystarczy na <style>, <svg id="ak-defs"> i rozbiór ładunku w harbor.js (innerHTML bez DOM).
function fakeEl(log) {
  const el = {
    id: '', textContent: '', innerHTML: '', style: {}, children: [],
    setAttribute() {}, append(...c) { el.children.push(...c); }, appendChild(c) { el.children.push(c); },
    insertAdjacentHTML(_, h) { el.innerHTML += h; }, querySelector: () => null, querySelectorAll: () => [],
  };
  log.push(el);
  return el;
}

// Wczytuje rdzeń i pliki lalki przy data-theme = theme. Zwraca okno, AkRig, ostrzeżenia i elementy wstawione do dokumentu.
function load(theme = 'antyk') {
  const warns = [];
  const created = [];
  const appended = [];
  const cons = { ...console, log() {}, warn: (...a) => warns.push(a.join(' ')), error: (...a) => warns.push(`ERROR ${a.join(' ')}`) };
  const document = {
    documentElement: { dataset: { theme } },
    currentScript: { src: 'http://x/' },
    createElement: () => fakeEl(created),
    createElementNS: () => fakeEl(created),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    head: { append: (...c) => appended.push(...c), appendChild: (c) => appended.push(c) },
    body: { append: (...c) => appended.push(...c), appendChild: (c) => appended.push(c) },
  };
  const win = { document, location: { href: 'http://x/', search: '', pathname: '/' }, console: cons, URL, URLSearchParams, setTimeout, clearTimeout, KISThemes: { register() {} } };
  win.window = win;
  vm.createContext(win);
  // Rdzeń rysunków i rysunki Antyku (kit sk7 window.Art.ak7 dla części), potem silnik lalki — jak na stronie.
  for (const f of ['core/art.js', 'themes/antyk/art.js', 'core/rig.js']) vm.runInContext(read(f), win, { filename: f });
  const before = new Set(Object.keys(win));
  for (const f of rigFiles()) vm.runInContext(read(f), win, { filename: f });
  const globals = Object.keys(win).filter((k) => !before.has(k));
  return { win, R: win.AkRig, warns, created, appended, globals };
}

const A = load('antyk');
const { R } = A;
const compiled = R.compile();
const CLIPS = [...R.clips.values()].filter((c) => c.solved); // bez klipów zastąpionych (stand → idle)
const kOf = (c) => (/-(pom|helper|h)(-|$)|^esc-.*-h(-|$)/.test(c.name) || /\.peltast/.test(c.selector || '') ? 1.25 : 1.45);

// Próbka kanałów klipu w chwili t (to samo co sampleKeys rdzenia: klucze po normalize w c.solved.K).
function sample(c, t) {
  const K = c.solved.K;
  let i = 0;
  while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const a = K[i];
  const b = K[i + 1] || a;
  const span = b.t - a.t;
  const e = span > 0 ? a.ease(Math.min(1, Math.max(0, (t - a.t) / span))) : 1;
  const v = (f) => (a[f] == null ? null : Array.isArray(a[f]) ? a[f].map((x, j) => x + (b[f][j] - x) * e) : a[f] + (b[f] - a[f]) * e);
  return { root: v('root'), rot: v('rot'), face: v('face'), footN: v('footN'), footF: v('footF') };
}
// Punkt z układu korzenia lalki do układu stóp (ziemia, twarz w +x): translate(root) rotate(rot) scale(face, 1).
const world = (p, root, r, face = 1) => add(root, rot([p[0] * (face ?? 1), p[1]], r || 0));

// Transform CSS rekwizytu (pole anim klipu: { '12.5%': 'rotate(..deg) translate(..px,..px)' }) w chwili u ∈ [0, 1],
// liniowo między klatkami (animacja liniowa), jako lista funkcji [[nazwa, liczby…]].
function animAt(anim, u) {
  const stops = Object.entries(anim).map(([q, tr]) => [parseFloat(q) / 100, [...tr.matchAll(/(\w+)\(([^)]*)\)/g)].map((m) => [m[1], ...m[2].split(',').map((s) => parseFloat(s))])]).sort((x, y) => x[0] - y[0]);
  if (u <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [qa, fa] = stops[i];
    const [qb, fb] = stops[i + 1];
    if (u <= qb) {
      const f = qb > qa ? (u - qa) / (qb - qa) : 1;
      return fa.map((fn, j) => [fn[0], ...fn.slice(1).map((x, d) => x + ((fb[j]?.[d + 1] ?? x) - x) * f)]);
    }
  }
  return stops[stops.length - 1][1];
}
// Lista funkcji transform działa na punkt od prawej do lewej.
function applyFns(fns, p) {
  let q = p;
  for (let i = fns.length - 1; i >= 0; i--) {
    const [fn, a = 0, b] = fns[i];
    if (fn === 'translate') q = [q[0] + a, q[1] + (b ?? 0)];
    else if (fn === 'rotate') q = rot(q, a);
    else if (fn === 'scale') q = [q[0] * a, q[1] * (b ?? a)];
    else if (fn === 'scaleX') q = [q[0] * a, q[1]];
    else if (fn === 'scaleY') q = [q[0], q[1] * a];
  }
  return q;
}
// Statyczne ułożenie rekwizytu (at, rot, scale) i jego animacja w chwili u.
function propPoint(p, pt, u) {
  let q = p.anim ? applyFns(animAt(p.anim, u), pt) : pt;
  if (p.scale) q = [q[0] * p.scale, q[1] * p.scale];
  if (p.rot) q = rot(q, p.rot);
  if (p.at) q = add(q, p.at);
  return q;
}
const HAND_SLOT = /^tool[NF]f?$/;

// Punkt kontaktu w u (układ stóp) albo null, gdy wpis nie podaje, co porównać. Formaty klipów:
//   { hand, prop, tip, target, k }      czubek rekwizytu w dłoni (tip w układzie rekwizytu, gdy rekwizyt klipu siedzi
//                                       w slocie dłoni; inaczej w układzie dłoni); rot: obrót rekwizytu, gdy klip go nie ma
//   { hand, tip: r, pin }               treasury: opuszki r od nadgarstka wzdłuż dłoni, podstawa odważnika pin niżej
//   { hand, target } bez tip             chwyt dłoni (sail: uchwyt i drzewce wiosła w u; harbor-up: dłoń przy skrzyni)
//   { prop, end, unit: 'u' }            idle: koniec drzewca (butt) rekwizytu klipu w dłoni N
//   { prop: 'load', point }             harbor: punkt ładunku (AkRig.loco.harbor) z animacji rekwizytu
//   { prop: 'amphora.base' }            treasury-loop: stopka amfory w slocie .tool dłoni N
function contactPoint(c, ct) {
  const u = ct.t / c.dur;
  const p = R.poseAt(c.name, u);
  const s = sample(c, ct.t);
  const G = R.bones.grip;
  const hand = ct.hand || 'N';
  const wr = p[`wrist${hand}`];
  const ha = p[`hand${hand}A`];
  const inHand = (q) => world(add(wr, rot(add(G, q), ha)), s.root, s.rot, s.face);
  if (ct.prop === 'load' && ct.point) {
    const H = R.loco.harbor;
    const key = { base: 'box', hull: 'sack', foot: 'amph' }[ct.point];
    const lp = c.props.load;
    const fns = animAt(lp.anim, u);
    const pts = ct.point === 'hull' ? H.LOAD.sack.hull : [H.LOAD[key][ct.point]];
    const w = pts.map((h) => applyFns(fns, rot(h, -H.CARRY_A))).map((q) => world(q, [0, 0], 0));
    return w.reduce((m, q) => (q[1] > m[1] ? q : m)); // najniższy punkt (dotyk ziemi)
  }
  if (ct.prop === 'amphora.base') return inHand(R.props.amphora.base);
  if (ct.end) return inHand(propPoint(c.props[ct.prop], R.props[ct.prop][ct.end], u));
  if (ct.pin != null) {
    const d = [-Math.sin(ha * RAD), Math.cos(ha * RAD)];
    return world(add(add(wr, [d[0] * ct.tip, d[1] * ct.tip]), [0, ct.pin]), s.root, s.rot, s.face);
  }
  if (Array.isArray(ct.tip)) {
    const own = c.props?.[ct.prop];
    if (own && HAND_SLOT.test(own.slot || '')) return inHand(propPoint(own, ct.tip, u));
    return inHand(ct.rot ? rot(ct.tip, ct.rot) : ct.tip);
  }
  if (ct.target) return inHand([0, 0]); // chwyt dłoni (sail, harbor-up: dłoń na skrzyni przy krawędzi pomostu)
  return null;
}

test('katalog: każdy plik lalki istnieje i każdy plik rig/ jest w katalogu', () => {
  const listed = rigFiles();
  for (const f of listed) assert.ok(fs.existsSync(new URL(f, PUB)), `brak ${f}`);
  const dir = new URL('themes/antyk/rig/', PUB);
  // paint-data.js (malowane części) wczytuje catalog.js osobno: jego brak to tylko wektor
  const onDisk = [...fs.readdirSync(dir).filter((f) => f !== 'paint-data.js'), ...fs.readdirSync(new URL('clips/', dir)).map((f) => `clips/${f}`), ...fs.readdirSync(new URL('parts/', dir)).map((f) => `parts/${f}`)]
    .filter((f) => f.endsWith('.js')).map((f) => `themes/antyk/rig/${f}`);
  for (const f of onDisk) assert.ok(listed.includes(f), `${f} nie jest w catalog.js`);
  assert.ok(fs.readFileSync(new URL('themes/catalog.js', PUB), 'utf8').includes('/rig/paint-data.js'), 'paint-data.js wczytywany przez catalog.js');
});

test('wczytanie i kompilacja bez ostrzeżeń ani błędów', () => {
  assert.equal(compiled, true, 'compile() zwraca true (jest szkielet)');
  assert.ok(R.ready, 'AkRig.ready');
  assert.deepEqual(A.warns, []);
});

test('IK: żaden cel nie leży poza zasięgiem (kompilacja nie zgłasza „poza zasięgiem”)', () => {
  // compile() ostrzega przy over > 0,05 u na łańcuch; tu dodatkowo każdy klucz każdego klipu.
  const S = R.bones;
  const bad = [];
  for (const c of CLIPS) {
    const N = Math.max(60, Math.round(c.dur * 30));
    for (let i = 0; i <= N; i++) {
      const p = R.poseAt(c.name, i / N);
      for (const [a, b, len] of [['shN', 'elbowN', S.ua], ['elbowN', 'wristN', S.fa], ['shF', 'elbowF', S.ua], ['elbowF', 'wristF', S.fa], ['hipN', 'kneeN', S.thigh], ['kneeN', 'ankN', S.shin], ['hipF', 'kneeF', S.thigh], ['kneeF', 'ankF', S.shin]]) {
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

test('kontakt narzędzi z rekwizytami miejsc < 1 px (metadane contacts)', (t) => {
  const bad = [];
  const counted = {};
  const worstOf = {};
  let worst = 0;
  for (const c of CLIPS) {
    for (const ct of c.contacts || []) {
      if (ct.foot || ct.pole != null) continue; // chód (test niżej), drzewce eskorty (test niżej)
      const pt = contactPoint(c, ct);
      if (!pt) continue; // wpis tylko opisowy (np. dłoń na linii sznuru)
      const k = ct.k || kOf(c);
      const unitU = !ct.k; // bez k cel jest w u (układ stóp)
      const tgt = unitU ? ct.target : [ct.target[0] / k, -ct.target[1] / k];
      const dx = pt[0] - tgt[0];
      const dy = pt[1] - tgt[1];
      const errU = ct.axis === 'x' ? Math.abs(dx) : Math.hypot(dx, dy);
      // tol: px dla celów w px; dla celów w u (sail: 0,3 u, idle: 0,15 u) w u. Domyślnie 1 px.
      const tolU = ct.tol == null ? 1 / k : unitU && ct.target ? ct.tol : ct.tol / k;
      const errPx = errU * k;
      worst = Math.max(worst, errPx);
      counted[c.name] = (counted[c.name] || 0) + 1;
      worstOf[c.name] = Math.max(worstOf[c.name] || 0, errPx);
      if (errU > tolU + 1e-9) bad.push(`${c.name} t=${ct.t} ${ct.hand || ''} ${ct.prop || ''}: błąd ${errPx.toFixed(2)} px (tol ${(tolU * k).toFixed(2)} px)`);
    }
  }
  assert.deepEqual(bad, []);
  // Każda czynność pracy ma sprawdzony kontakt (oprócz lekkoatletyki, obozu i pałacu, gdzie nic nie dotyka miejsca).
  for (const act of ['forge', 'archive', 'scribe', 'painter', 'drill', 'treasury', 'harbor', 'sail', 'site']) {
    const n = CLIPS.filter((c) => (c.act === act || new RegExp(`act-${act}\\b`).test(c.selector || '') || c.name.startsWith(act)) && counted[c.name]).length;
    assert.ok(n > 0, `czynność ${act} ma klip ze sprawdzonym kontaktem`);
  }
  assert.ok(worst < 1.5, `najgorszy kontakt ${worst.toFixed(2)} px`);
  t.diagnostic(`kontakty: ${Object.entries(counted).map(([n, c]) => `${n} ${c}× ≤ ${worstOf[n].toFixed(2)} px`).join(', ')}`);
});

test('eskorta: chwyt dłoni na drzewcu przez całą pętlę (< 1 px w poziomie)', () => {
  const G = R.bones.grip;
  for (const c of CLIPS) {
    for (const ct of (c.contacts || []).filter((x) => x.pole != null)) {
      const k = ct.k || kOf(c);
      let e = 0;
      for (let i = 0; i < 96; i++) {
        const p = R.poseAt(c.name, i / 96);
        const s = sample(c, (i / 96) * c.dur);
        const gw = world(add(p[`wrist${ct.hand || 'N'}`], rot(G, p[`hand${ct.hand || 'N'}A`])), s.root, s.rot, s.face);
        e = Math.max(e, Math.abs(gw[0] - ct.pole));
      }
      assert.ok(e * k < 1, `${c.name}: dłoń zjeżdża z drzewca o ${(e * k).toFixed(2)} px`);
    }
  }
});

test('stopy bez poślizgu: stopa na ziemi stoi w miejscu (< 0,1 u między próbkami)', () => {
  const bad = [];
  for (const c of CLIPS) {
    if (c.gait || ['walk', 'carry'].includes(c.act)) continue;
    const N = Math.round(c.dur * 60);
    let prev = null;
    let worst = 0;
    let at = '';
    for (let i = 0; i <= N; i++) {
      const s = sample(c, (i / N) * c.dur);
      const cur = {};
      // Stopa na ziemi: cel stopy dokładnie na y = 0. Obrót przez face (site-wall: odbicie w miejscu) to zamierzony
      // obrót na stopach, więc próbki z różnym face pomijamy.
      for (const f of ['footN', 'footF']) cur[f] = Math.abs(s[f][1]) < 1e-3 ? world(s[f], s.root, s.rot, s.face) : null;
      cur.face = s.face ?? 1;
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

test('marsz i noszenie: stopa na ziemi cofa się z prędkością mapy', () => {
  // Prędkość jak w generatorze (KISRig.gait): KISMotion.speed × 34 px/s × czynnik; w u: przez skalę postaci k.
  const G = A.win.KISRig.gait({ bones: R.bones, foot: R.foot, scale: { hero: 1.45, helper: 1.25 } });
  const MAP = G.M.speed * 34;
  const bad = [];
  const gaits = CLIPS.filter((c) => c.contacts?.some((x) => x.foot === 'grounded'));
  assert.ok(gaits.length >= 8, 'klipy walk i carry mają metadane chodu');
  for (const c of gaits) {
    const ct = c.contacts.find((x) => x.foot === 'grounded');
    const want = -(MAP * ct.mul); // px/s w układzie postaci: ziemia ucieka do tyłu
    const N = 400;
    const dt = c.dur / N;
    const v = [];
    for (let i = 0; i < N; i++) {
      const a = R.poseAt(c.name, i / N);
      const b = R.poseAt(c.name, (i + 1) / N);
      for (const s of ['N', 'F']) {
        const ya = a[`ank${s}`][1];
        const yb = b[`ank${s}`][1];
        // stopa płasko na ziemi: kostka na wysokości kostki w obu próbkach
        if (Math.abs(ya + R.bones.ankle) < 0.01 && Math.abs(yb + R.bones.ankle) < 0.01) v.push(((b[`ank${s}`][0] - a[`ank${s}`][0]) / dt) * ct.k);
      }
    }
    assert.ok(v.length > 10, `${c.name}: są próbki stopy płasko na ziemi`);
    v.sort((x, y) => x - y);
    const med = v[v.length >> 1];
    // Mediana z dokładnością 2 px/s (≈ 2 % prędkości; klucze co 1/16 cyklu, CSS interpoluje liniowo).
    if (Math.abs(med - want) > 2) bad.push(`${c.name}: mediana ${med.toFixed(1)} px/s, mapa ${want.toFixed(1)} px/s`);
  }
  assert.deepEqual(bad, []);
});

test('warstwa tylna tułowia (torsoB) ma klasę r-torso i rusza się z tułowiem', () => {
  const pup = R.puppet({ tier: 'modest', kind: 'hoplite', team: '#a3241f', seed: 3 });
  const n = (pup.body.match(/class="r-torso"/g) || []).length;
  assert.equal(n, 2, 'dwie grupy r-torso (torsoB i torso)');
  const css = A.created.find((e) => e.id === 'ak-rig-clips')?.textContent || '';
  assert.ok(/ \.r-torso\{animation:ak-/.test(css), 'klipy animują .r-torso (obie grupy, ta sama klasa)');
});

test('CSS: każda reguła w zakresie html[data-theme="antyk"], klatki ak-, bez filtrów i bez !important w animacjach', () => {
  const css = A.created.find((e) => e.id === 'ak-rig-clips')?.textContent || '';
  assert.ok(css.length > 1000, 'arkusz klipów jest wygenerowany');
  const sheets = { 'ak-rig-clips': css, 'rig.css': read('themes/antyk/rig/rig.css').replace(/\/\*[\s\S]*?\*\//g, '') };
  for (const e of A.created) if (e.id && e.id !== 'ak-rig-clips' && e.textContent) sheets[e.id] = e.textContent;
  for (const [name, text] of Object.entries(sheets)) {
    // selektory reguł (bez @media, @keyframes i ich klatek)
    const sels = [];
    let depth = 0;
    let kf = -1;
    let buf = '';
    for (const ch of text) {
      if (ch === '{') {
        const s = buf.trim();
        if (/^@keyframes/.test(s)) { kf = depth; assert.ok(/^@keyframes ak-/.test(s), `${name}: ${s.slice(0, 60)}`); }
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
    assert.ok(sels.length > 0, `${name}: są reguły`);
    for (const s of sels) for (const one of s.split(/,(?![^(]*\))/)) assert.ok(one.trim().startsWith('html[data-theme="antyk"]'), `${name}: selektor poza zakresem: ${one.trim().slice(0, 90)}`);
    assert.ok(!/(^|[;{\s])filter\s*:/.test(text), `${name}: filtr CSS`);
    assert.ok(!/animation(-name)?\s*:[^;{}]*!important/.test(text), `${name}: animacja z !important`);
    const media = text.indexOf('@media (prefers-reduced-motion: no-preference)');
    const anim = text.search(/animation:(?!none)/);
    if (anim >= 0) assert.ok(media >= 0 && anim > media, `${name}: animacje tylko w @media (prefers-reduced-motion: no-preference)`);
  }
});

test('rysunki: napis tylko na tabliczce sztandaru (standard.js), bez obrazów rastrowych', () => {
  const dir = new URL('themes/antyk/rig/', PUB);
  for (const f of rigFiles()) {
    const src = read(f);
    if (!f.endsWith('/standard.js')) assert.ok(!/<text\b/.test(src), `${f}: <text> poza sztandarem`);
    // części rysują wektor; obraz wstawiają tylko engine.js (malowane części z paint-data.js), parts/base.js
    // (malowane kończyny K.spr, tools/rig/costume_antyk.py) i props.js (malowane rekwizyty img/prop-*)
    if (!/\/(engine|parts\/base|props)\.js$/.test(f)) assert.ok(!/<image\b/.test(src), `${f}: <image> (części Antyku są wektorowe)`);
  }
  assert.ok(fs.existsSync(new URL('standard.js', dir)));
});

test('izolacja: na stronie Aten (baza antyk) pliki lalki Antyku nic nie definiują i nic nie wstawiają', () => {
  const B = load('ateny');
  assert.deepEqual(B.globals, [], 'brak nowych globali');
  assert.equal(B.R, undefined, 'brak AkRig');
  assert.equal(B.appended.length, 0, 'brak elementów w <head>/<body>');
  assert.equal(B.created.length, 0, 'brak utworzonych elementów');
  assert.deepEqual(B.warns, []);
  // Na Antyku jedynym nowym globalem jest AkRig.
  assert.deepEqual(A.globals, ['AkRig']);
});

test('budżet DOM: postać nosi tylko rekwizyty klipów, w które może trafić (rodzaj, ubóstwo, wariant)', (t) => {
  const count = (s) => (s.match(/<[a-zA-Z]/g) || []).length;
  const seen = new Set();
  const sizes = {};
  for (const kind of ['hoplite', 'peltast']) {
    for (const tier of ['poor', 'modest', 'rich', 'royal']) {
      for (let v = 0; v < 4; v++) {
        const html = R.render({ color: '#1f5fa8', kind, hero: kind === 'hoplite', tier, seed: v, variant: v, vendor: 'anthropic', model: 'Opus 5.5', effort: 'high' });
        for (const m of html.matchAll(/class="ak-rp ak-rp-([\w-]+)"/g)) seen.add(m[1]);
        if (v === 0) sizes[`${kind}.${tier}`] = count(html);
      }
    }
  }
  // Każdy rekwizyt każdego klipu (poza eskortą, która ma własne lalki) trafia do jakiejś lalki.
  const lost = [];
  for (const c of CLIPS) {
    if (/^esc-/.test(c.name)) continue;
    for (const name of Object.keys(c.props || {})) if (!seen.has(`${c.name}-${name}`.replace(/[^\w-]/g, '_'))) lost.push(`${c.name}/${name}`);
  }
  assert.deepEqual(lost, []);
  t.diagnostic(`węzły postaci (royal z eskortą): ${JSON.stringify(sizes)}; cel ze specyfikacji 650`);
  // Strażnik regresji: skromny hoplita i peltast (z rekwizytami wszystkich swoich klipów i sztandarem) poniżej 960.
  // (950 → 960: szpary palców dłoni i splot płata; na mapie malowana część to jeden <image>, więc tam węzłów nie przybywa.)
  assert.ok(sizes['hoplite.modest'] < 960, `hoplita modest ${sizes['hoplite.modest']}`);
  assert.ok(sizes['peltast.modest'] < 960, `peltast modest ${sizes['peltast.modest']}`);
});

// Leniwe stroje (cfg.lazySets, core/rig.js §leniwe stroje): grupa stroju jest w DOM tylko, gdy pasuje trasa klipu z tym
// strojem. Selektory decyzji muszą być dokładnie tymi z reguły CSS, która strój pokazuje — inaczej strój zniknąłby albo
// został w złej czynności. (W przeglądarce: KISRig.active().checkSets() w każdej klatce daje 0 grup w złym stanie.)
const topSplit = (s) => {
  const out = [];
  let d = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') d++;
    if (ch === ')' || ch === ']') d--;
    if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
};
test('leniwe stroje: selektory decyzji = selektory reguły display:inline stroju', () => {
  assert.equal(R.lazySets, false, 'w vm bez MutationObserver silnik nie obserwuje dokumentu');
  const rules = R.setRules;
  assert.ok(rules?.size > 0, 'kompilacja liczy reguły strojów'); // Map z innego kontekstu vm: bez instanceof
  const css = A.created.find((e) => e.id === 'ak-rig-clips')?.textContent || '';
  const fromCss = new Map(); // strój → trasy z reguł `<trasa> .ak-rs-<strój>{display:inline}`
  for (const m of css.matchAll(/([^{}]+)\{display:inline\}/g)) {
    for (const sel of topSplit(m[1])) {
      const k = sel.match(/^(.*) \.ak-rs-([\w-]+)$/);
      if (!k) continue;
      if (!fromCss.has(k[2])) fromCss.set(k[2], new Set());
      fromCss.get(k[2]).add(k[1]);
    }
  }
  const used = new Set(CLIPS.filter((c) => c.set && R.parts.sets[c.set]).map((c) => c.set));
  assert.deepEqual([...rules.keys()].sort(), [...used].sort(), 'reguła dla każdego stroju klipów');
  assert.deepEqual([...fromCss.keys()].sort(), [...used].sort(), 'CSS pokazuje te same stroje');
  for (const [name, rule] of rules) {
    // Trasy Antyku kończą się korzeniem lalki: decyzja na korzeniu (tania), nie na rodzicu każdej grupy.
    assert.ok(rule.rootSel && !rule.nodeSel, `${name}: trasy kończą się .ak-rig`);
    assert.deepEqual(new Set(topSplit(rule.rootSel)), fromCss.get(name), `${name}: te same trasy co w CSS`);
  }
});

test('leniwe stroje: tylko Antyk (Ateny i Naparstkowo bez zmian)', () => {
  assert.equal(A.win.KISRig.byTheme('antyk'), R);
  for (const inst of A.win.KISRig.instances) if (inst.theme !== 'antyk') assert.equal(inst.setRules, null, inst.theme);
  const B = load('ateny');
  for (const inst of B.win.KISRig.instances) assert.equal(inst.setRules, null, `${inst.theme}: bez cfg.lazySets`);
});
