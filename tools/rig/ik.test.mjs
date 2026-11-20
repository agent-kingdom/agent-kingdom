// Test kinematyki lalki (silnik core/rig.js, klient Aten themes/ateny/rig/rig.js; docs/RIG.md): ik2 i przebiegi kątów
// z compile(). Uruchom: node --test tools/rig/ik.test.mjs
// Oba pliki to zwykłe skrypty przeglądarki, więc wczytujemy je w vm z atrapą dokumentu i atrapą części.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const CORE = new URL('../../public/core/rig.js', import.meta.url);
const RIG = new URL('../../public/themes/ateny/rig/rig.js', import.meta.url);
const BONES = { ua: 7.2, fa: 6.6, thigh: 9.2, shin: 8.9, torso: 11.4, neck: [0.8, -11.6], shoulderN: [1.0, -9.9], shoulderF: [-0.8, -9.8], hipN: [0.4, 1.2], hipF: [-0.6, 1.0], waist: [0, -19.9], hipStand: [0, -20.04], torsoAt: [0, -3.58], ankle: 2.25, grip: [0, 2.1] };

function load() {
  const style = { textContent: '', id: '' };
  const document = { currentScript: { src: 'http://x/themes/ateny/rig/rig.js' }, createElement: () => style, head: { append() {} }, querySelectorAll: () => [] };
  const win = { document, location: { href: 'http://x/', search: '', pathname: '/' }, console, URL, URLSearchParams, AT_RIG_PARTS: { px: 29, bones: BONES, sets: { base: {} } } };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(fs.readFileSync(CORE, 'utf8'), win);
  vm.runInContext(fs.readFileSync(RIG, 'utf8'), win);
  return { R: win.AtRig, style, win };
}
const { R } = load();
const RAD = Math.PI / 180;
// Kinematyka prosta: gdzie naprawdę kończy się łańcuch przy kątach z ik2 (kąt 0 = kość zwisa, dodatni ku −x).
const tip = (S, r, a, b) => [
  S[0] - a * Math.sin(r.th1 * RAD) - b * Math.sin(r.th2 * RAD),
  S[1] + a * Math.cos(r.th1 * RAD) + b * Math.cos(r.th2 * RAD),
];
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) < eps, `${msg ?? ''} ${x} ≠ ${y}`);

test('cel w zasięgu: koniec łańcucha trafia dokładnie w cel', () => {
  for (const S of [[0, 0], [3, -21], [-2.4, -30.1]]) {
    for (const bend of [1, -1]) {
      for (let a = 0; a < 360; a += 15) {
        for (const d of [3, 7.5, 12, 15.5]) {
          const T = [S[0] + d * Math.cos(a * RAD), S[1] + d * Math.sin(a * RAD)];
          const r = R.ik2(S, T, 9.2, 8.9, bend);
          assert.equal(r.over, 0);
          const e = tip(S, r, 9.2, 8.9);
          near(e[0], T[0], 1e-3, 'x');
          near(e[1], T[1], 1e-3, 'y');
          near(r.end[0], T[0], 1e-6, 'end x');
          near(Math.hypot(r.joint[0] - S[0], r.joint[1] - S[1]), 9.2, 1e-6, 'długość pierwszej kości');
        }
      }
    }
  }
});

test('cel za daleko: prosta kończyna w stronę celu, over mówi o ile', () => {
  const r = R.ik2([0, 0], [30, 0], 7, 6, -1);
  near(r.over, 17, 0.01, 'over');
  near(r.th1, r.th2, 2, 'wyprostowana');
  near(r.end[0], 13, 0.01, 'zasięg');
  near(r.end[1], 0, 1e-6);
  near(tip([0, 0], r, 7, 6)[0], 13, 0.01, 'koniec na granicy zasięgu');
});

test('cel za blisko i w samym stawie: bez NaN', () => {
  const r = R.ik2([0, 0], [0.5, 0], 7, 6, 1);
  assert.ok(r.over > 0);
  near(Math.hypot(...r.end), 1, 0.01, 'minimalny dystans |a−b|');
  const z = R.ik2([1, 1], [1, 1], 7, 7, 1);
  for (const v of [z.th1, z.th2, ...z.joint, ...z.end]) assert.ok(Number.isFinite(v));
});

test('kolano zgina się ku przodowi, łokieć ku tyłowi', () => {
  for (const T of [[0, 14], [2, 15], [-2, 15], [4, 12]]) {
    const r = R.ik2([0, 0], T, 9.2, 8.9, 1);
    const cross = T[0] * r.joint[1] - T[1] * r.joint[0];
    assert.ok(cross < 0, `kolano po stronie +x prostej biodro-kostka, ${T}`);
    assert.ok(r.joint[0] > T[0] / 2, 'kolano przed linią nogi');
  }
  const r = R.ik2([0, 0], [6, 7], 7.2, 6.6, -1);
  const cross = 6 * r.joint[1] - 7 * r.joint[0];
  assert.ok(cross > 0, 'łokieć po stronie −x prostej bark-dłoń');
  assert.ok(r.joint[0] < 3, 'łokieć za linią ręki');
});

test('zgięcie stopniowe: przejście z ujemnego na dodatnie jest ciągłe', () => {
  let prev = null;
  for (let b = -1; b <= 1.0001; b += 0.05) {
    const r = R.ik2([0, 0], [3, 12], 7.2, 6.6, b);
    if (prev) assert.ok(Math.abs(r.th1 - prev.th1) < 6, 'skok kąta przy zmianie strony');
    prev = r;
  }
});

test('unwrap: ręka nad głową nie obraca się przez cały krąg', () => {
  const V = [[170], [178], [-176], [-170], [179], [-179]];
  R.unwrap(V, [0]);
  for (let i = 1; i < V.length; i++) assert.ok(Math.abs(V[i][0] - V[i - 1][0]) < 60, `skok ${V[i - 1][0]} → ${V[i][0]}`);
  near(V[2][0], 184, 1e-9);
});

// Kompilacja klipu z ręką przechodzącą nad głową: w @keyframes żaden sąsiedni kąt nie może odskoczyć o pół obrotu.
test('compile: zamach nad głowę daje ciągłe kąty i trafia w dłoń', () => {
  const { R: Q, style } = load();
  Q.clip('t', {
    act: 't',
    dur: 2,
    keys: [
      { t: 0, hip: [0, -19.2], lean: 0, handN: [8, -30], handF: [4, -12], footN: [2.2, 0], footF: [-2.2, 0], ease: 'linear' },
      { t: 1, hip: [0, -19.2], handN: [-9, -31], handF: [4, -12], ease: 'linear' },
      { t: 2, hip: [0, -19.2], handN: [8, -30], handF: [4, -12], ease: 'linear' },
    ],
  });
  assert.equal(Q.compile(), true);
  const m = style.textContent.match(/@keyframes rig-t-uaN\{(.*?)\}\}/);
  assert.ok(m, 'jest przebieg ramienia');
  const a = [...m[1].matchAll(/rotate\((-?[\d.]+)deg\)/g)].map((x) => Number(x[1]));
  assert.ok(a.length > 4);
  for (let i = 1; i < a.length; i++) assert.ok(Math.abs(a[i] - a[i - 1]) < 40, `skok ${a[i - 1]} → ${a[i]}`);
  const p = Q.poseAt('t', 0.25);
  assert.ok(Number.isFinite(p.wristN[0]));
});

test('poseAt: nadgarstek stoi w punkcie klucza, stopy stoją w miejscu', () => {
  const { R: Q } = load();
  Q.clip('p', {
    act: 'p',
    dur: 2,
    keys: [
      { t: 0, hip: [0.4, -18.6], lean: 6, handN: [9, -28], handF: [7, -16], footN: [3, 0], footF: [-4, 0], ease: 'linear' },
      { t: 1, hip: [1.2, -17.8], lean: 14, handN: [10, -19], handF: [8, -14], ease: 'linear' },
      { t: 2, hip: [0.4, -18.6], lean: 6, handN: [9, -28], handF: [7, -16], ease: 'linear' },
    ],
  });
  Q.compile();
  const a = Q.poseAt('p', 0);
  const b = Q.poseAt('p', 0.5);
  near(a.wristN[0], 9, 1e-6);
  near(a.wristN[1], -28, 1e-6);
  near(b.wristN[0], 10, 1e-6);
  near(a.ankF[0], b.ankF[0], 1e-6, 'stopa dalsza stoi');
  near(a.ankN[1], b.ankN[1], 1e-6, 'stopa bliższa stoi');
});

test('manifest: każdy wpis ma plik, inaczej mapa wraca do stylu domyślnego', () => {
  const dir = new URL('../../public/themes/ateny/rig/', import.meta.url);
  const win = {};
  win.window = win;
  vm.runInNewContext(fs.readFileSync(new URL('manifest.js', dir), 'utf8'), win);
  const m = win.AT_RIG_MANIFEST;
  const need = ['parts-data.js', 'rig.js', 'flag.js', 'litter.js', 'rig.css', ...m.sets.map((k) => `sets/${k}.js`), ...m.clips.map((k) => `clips/${k}.js`)];
  const gone = need.filter((f) => !fs.existsSync(new URL(f, dir)));
  assert.deepEqual(gone, []);
});

// Styl z częściami wektorowymi na tym samym silniku: własny przedrostek, zakres selektorów i @keyframes, które nie
// zderzają się z lalką Aten wczytaną na tej samej stronie.
test('KISRig.create: części wektorowe, zakres stylu i przedrostek nie zderzają się z Atenami', () => {
  const { win, style } = load();
  const sheets = [];
  win.document.createElement = () => { const s = { textContent: '', id: '' }; sheets.push(s); return s; };
  const seen = [];
  const box = (id) => ({ svg: (ctx) => { seen.push({ id, ...ctx }); return `<rect class="v-${id}" fill="${ctx.team}" width="2" height="6"/>`; } });
  const base = Object.fromEntries(['torso', 'head', 'skirt', 'ua', 'fa', 'hand', 'thigh', 'shin', 'foot'].map((k) => [k, box(k)]));
  const V = win.KISRig.create({
    ns: 'ak', scope: 'html[data-theme="antyk"]', theme: 'antyk', baseCss: true,
    bones: BONES, parts: { sets: { base, smith: { torso: box('apron') } } },
  });
  V.clip('stoj', { act: '*', dur: 2, keys: [{ t: 0, hip: [0, -19.4] }, { t: 1, hip: [0.4, -19.2], head: 6 }, { t: 2, hip: [0, -19.4] }] });
  V.clip('kuj', { act: 'forge', set: 'smith', dur: 2, props: { mlot: { slot: 'toolN', svg: '<path d="M0,0h3"/>' } }, keys: [{ t: 0, handN: [6, -20], show: ['mlot'] }, { t: 1, handN: [8, -28] }, { t: 2, handN: [6, -20] }] });
  assert.equal(V.compile(), true);
  const css = sheets[sheets.length - 1].textContent;
  assert.match(css, /@keyframes ak-kuj-uaN\{/);
  assert.doesNotMatch(css, /@keyframes rig-/, 'żadnych nazw Aten');
  for (const rule of css.replace(/@media[^{]*\{/, '').split('}').filter((r) => r.includes('{') && !r.startsWith('@keyframes') && !/^\d|^ *\d/.test(r))) {
    if (/^\s*[\d.]+%/.test(rule)) continue;
    const sel = rule.split('{')[0];
    if (!sel || sel.startsWith('@keyframes')) continue;
    for (const one of sel.split(',')) assert.ok(one.startsWith('html[data-theme="antyk"] ') || /%$/.test(one.trim()), `bez zakresu: ${one}`);
  }
  assert.match(css, /html\[data-theme="antyk"\] \.w\.act-forge \.ak \.aks-smith\{display:inline\}/);
  const html = V.render({ color: '#22C55E', seed: 5, tier: 'modest' });
  assert.match(html, /^<g class="ak ak-modest" data-v="1"/);
  assert.match(html, /--ak-d:/);
  assert.match(html, /<g class="akb-torso"><rect class="v-torso" fill="#22c55e"/);
  assert.match(html, /<g class="aks aks-smith"><rect class="v-apron"/);
  assert.match(html, /class="akp akp-kuj-mlot"/);
  assert.ok(seen.some((c) => c.id === 'ua' && c.side === 'F' && c.bone === 'uaF'), 'dalsza strona dostaje side F');
  assert.ok(seen.every((c) => c.seed === 5 && c.tier === 'modest'));
  assert.equal(style.textContent, '', 'arkusz Aten nietknięty');
});

test('KISRig.gait: czas cyklu z prędkości silnika (KISMotion), stopa w podporze cofa się równo', () => {
  const { win } = load();
  win.KISMotion = { speed: 3.1, factor: { hero: 1, helper: 1.15, carry: 0.7, sail: 0.75 } };
  const G = win.KISRig.gait({ bones: BONES, scale: { hero: 1.45, helper: 1.1 } });
  near(G.cycle(46, 1, G.K.hero), (46 * 1.45) / (3.1 * 34), 1e-12);
  win.KISMotion = { speed: 6.2 };
  const G2 = win.KISRig.gait({ bones: BONES, scale: { hero: 1.45 } });
  near(G2.cycle(46, 1, 1.45), G.cycle(46, 1, 1.45) / 2, 1e-12, 'dwa razy szybciej — cykl o połowę krótszy');
  near(G2.M.factor.carry, 0.7, 1e-12, 'brakujące stałe z wartości zapasowych');
  const o = { stride: 46, duty: 0.5, heelA: 15, toeA: 44, heelEnd: 0.07, heelOff: 0.28, cx: 0.25, lift: 3 };
  const a = G.foot(0.1, o);
  const b = G.foot(0.2, o);
  near(a[0] - b[0], 4.6, 1e-9, 'płaska stopa cofa się o stride × Δfaza');
});

// ---------- rozszerzenia dla stylów wektorowych (Antyk, Naparstkowo) ----------
// Instancja wektorowa z arkuszem przechwyconym do sheets; parts: dodatkowe części base.
const box = (id) => ({ svg: (ctx) => `<rect class="v-${id}${ctx.pass ? `-${ctx.pass}` : ''}" width="2" height="6"/>` });
function vec(win, cfg = {}, extraParts = {}) {
  const sheets = [];
  win.document.createElement = () => { const s = { textContent: '', id: '' }; sheets.push(s); return s; };
  const base = Object.fromEntries(['torso', 'head', 'skirt', 'ua', 'fa', 'hand', 'thigh', 'shin', 'foot'].map((k) => [k, box(k)]));
  const V = win.KISRig.create({ ns: 'np', scope: 'html[data-theme="naparstkowo"]', theme: 'naparstkowo', bones: BONES, parts: { sets: { base: { ...base, ...extraParts } } }, ...cfg });
  return { V, css: () => sheets[sheets.length - 1].textContent };
}
const count = (s, re) => (s.match(re) || []).length;

test('passes: ta sama hierarchia kości dwa razy, rekwizyty i slot ładunku tylko w ostatnim przebiegu', () => {
  const { win } = load();
  const { V } = vec(win, { passes: ['ol', 'fill'], toolSlot: 'N', render: { tool: (o) => `<i data-k="${o.toolKey}"/>` } });
  V.clip('stoj', { act: '*', dur: 2, props: { igla: { slot: 'toolN', svg: '<path d="M0,0h3"/>' } }, keys: [{ t: 0 }, { t: 1, head: 5 }, { t: 2 }] });
  const html = V.render({ color: '#22c55e', tier: 'modest', toolKey: 'crate' });
  const ol = html.indexOf('<g class="np-ol">');
  const fill = html.indexOf('<g class="np-fill">');
  assert.ok(ol > 0 && fill > ol, 'najpierw obrysy, potem wypełnienia');
  assert.equal(count(html, /class="np-uaN"/g), 2);
  assert.equal(count(html, /class="np-hip"/g), 2);
  assert.match(html.slice(ol, fill), /v-torso-ol/);
  assert.doesNotMatch(html.slice(ol, fill), /v-torso-fill|npp-stoj-igla|class="tool"/);
  assert.equal(count(html, /npp-stoj-igla/g), 1);
  assert.equal(count(html, /<g class="tool"><i data-k="crate"\/><\/g>/g), 1);
  // Slot ładunku w dłoni bliższej: po części dłoni.
  const hand = html.slice(html.lastIndexOf('class="np-handN"'));
  assert.ok(hand.indexOf('v-hand-fill') < hand.indexOf('class="tool"'));
});

test('extraBones: peleryna z auto(pose) i kanałem klipu, wpięta przed armF; capeS po uaN', () => {
  const { win } = load();
  const { V, css } = vec(win, {
    extraBones: [
      { id: 'cape', parent: 'hip', before: 'armF', at: [0.2, -3.6], fmt: 'trs', channel: 'cape', auto: (p) => [0, 0, 0.65 * p.lean + (p.cape || 0), 1, 0.9] },
      { id: 'capeS', parent: 'torso', after: 'uaN', at: [1, -9.9], channel: 'capeS' },
    ],
  }, { cape: box('cape'), capeS: box('capeS') });
  V.clip('stoj', { act: '*', dur: 2, keys: [{ t: 0, lean: 0, cape: 0, capeS: 0 }, { t: 1, lean: 20, cape: 5, capeS: 12 }, { t: 2, lean: 0, cape: 0, capeS: 0 }] });
  V.clip('kuj', { act: 'forge', dur: 2, keys: [{ t: 0 }, { t: 2 }] });
  assert.equal(V.compile(), true);
  const s = css();
  assert.match(s, /@keyframes np-stoj-cape\{.*?50%\{transform:translate\(0px,0px\) rotate\(18deg\) scale\(1,0\.9\)\}/, '0,65·20 + 5 = 18°');
  assert.match(s, /@keyframes np-stoj-capeS\{/);
  // Klip bez kanału: kość stylu stoi w rest, żeby nie dziedziczyła animacji idle.
  assert.match(s, /\.w\.act-forge \.np \.np-capeS\{animation:none;transform:rotate\(0deg\)\}/);
  const html = V.render({ tier: 'modest' });
  const hip = html.slice(html.indexOf('class="np-hip"'));
  assert.ok(hip.indexOf('class="np-cape"') < hip.indexOf('class="np-armF"'), 'peleryna przed dalszą ręką');
  assert.match(hip, /<g transform="translate\(0\.2,-3\.6\)"><g class="np-cape"><g class="npb-cape">/);
  const torso = html.slice(html.indexOf('class="np-torso"'));
  assert.ok(torso.indexOf('class="np-capeS"') > torso.indexOf('class="np-handN"'), 'naramiennik po bliższej ręce');
  const p = V.poseAt('stoj', 0.5);
  assert.equal(JSON.stringify(p.extra.cape.map((v) => Math.round(v * 100) / 100)), '[0,0,18,1,0.9]');
  near(p.extra.capeS[0], 12, 1e-9);
});

test("layer: 'over', torsoB i torsoF: warstwy tułowia z klasą kości torso", () => {
  const { win } = load();
  const { V, css } = vec(win, {}, { torsoB: box('plaszcz'), torsoF: box('nar'), uaN: { ...box('rekaw'), layer: 'over' } });
  V.clip('stoj', { act: '*', dur: 2, keys: [{ t: 0, lean: 0 }, { t: 1, lean: 10 }, { t: 2, lean: 0 }] });
  const html = V.render({ tier: 'modest' });
  assert.equal(count(html, /class="np-torso"/g), 2, 'tylna kopia ma tę samą klasę kości');
  const hip = html.slice(html.indexOf('class="np-hip"'));
  assert.ok(hip.indexOf('v-plaszcz') < hip.indexOf('class="np-armF"'), 'torsoB na początku hip');
  const torso = html.slice(html.lastIndexOf('class="np-torso"'));
  assert.ok(torso.indexOf('v-nar') > torso.indexOf('class="np-handN"'), 'torsoF po bliższej ręce');
  const ua = html.slice(html.indexOf('class="np-uaN"'));
  assert.ok(ua.indexOf('v-rekaw') > ua.indexOf('class="np-handN"'), 'część over po dzieciach kości');
  // Reguła animacji celuje w klasę, więc obejmuje obie kopie tułowia.
  assert.match(css(), /html\[data-theme="naparstkowo"\] \.np \.np-torso\{animation:np-stoj-torso /);
});

test('root, rootClass i cls: korzeń "rig np-rig", selektory klipów na klasie korzenia', () => {
  const { win } = load();
  const { V, css } = vec(win, { root: 'np-rig', rootClass: 'rig', cls: { tier: 'np-t-' } });
  V.clip('stoj', { act: '*', dur: 2, keys: [{ t: 0 }, { t: 1, head: 5 }, { t: 2 }] });
  V.clip('kuj', { act: 'forge', dur: 2, keys: [{ t: 0 }, { t: 1, head: 9 }, { t: 2 }] });
  assert.match(V.render({ tier: 'rich' }), /^<g class="rig np-rig np-t-rich" /);
  assert.match(css(), /html\[data-theme="naparstkowo"\] \.w\.act-forge \.np-rig \.np-head\{animation:np-kuj-head /);
  assert.doesNotMatch(css(), /\.np \./);
  assert.equal(V.root, 'np-rig');
});

test('gait: czas mnożony przez --<ns>-tm; sync: opóźnienie 0 i stałe tempo także bez pary', () => {
  const { win } = load();
  const { V, css } = vec(win);
  V.clip('chod', { act: 'walk', gait: true, dur: 0.8, keys: [{ t: 0 }, { t: 0.4, head: 3 }, { t: 0.8 }] });
  V.clip('chodH', { act: 'carry', gait: true, dur: 0.8, durHero: 0.6, keys: [{ t: 0 }, { t: 0.4, head: 3 }, { t: 0.8 }] });
  V.clip('postoj', { act: 'harbor', sync: true, dur: 1.6, keys: [{ t: 0 }, { t: 0.8, head: 4 }, { t: 1.6 }] });
  V.compile();
  const s = css();
  assert.match(s, /\.w\.act-walk \.np\{--np-t:calc\(0\.8s \/ var\(--np-s,1\) \* var\(--np-tm,1\)\)\}/);
  assert.match(s, /\.w\.hero\.act-carry \.np\{--np-t:calc\(0\.6s \* var\(--np-tm,1\)\)\}/);
  assert.match(s, /\.w\.act-harbor \.np\{--np-t:1\.6s\}/);
  assert.match(s, /animation:np-postoj-head var\(--np-t\) linear 0s infinite/);
});

test('kompilator pomija nieznane pola klipu, klucza i rekwizytu (contacts, note, tip)', () => {
  const a = vec(load().win);
  const b = vec(load().win);
  const keys = [{ t: 0, handN: [6, -20] }, { t: 1, handN: [8, -28] }, { t: 2, handN: [6, -20] }];
  a.V.clip('kuj', { act: 'forge', dur: 2, props: { m: { slot: 'toolN', svg: '<path/>' } }, keys });
  b.V.clip('kuj', { act: 'forge', dur: 2, contacts: [{ t: 1, hand: 'N', prop: 'm', target: [10, 30] }], note: 'x', props: { m: { slot: 'toolN', svg: '<path/>', tip: [0, -3] } }, keys: keys.map((k) => ({ ...k, note: 'k' })) });
  a.V.compile();
  b.V.compile();
  assert.equal(b.css(), a.css());
});

test('face: kanał odbicia daje scale(face,1) w kości root tylko w klipie, który go podaje', () => {
  const { win } = load();
  const { V, css } = vec(win);
  V.clip('obrot', { act: 'scribe', dur: 2, keys: [{ t: 0, face: 1 }, { t: 1, face: -1 }, { t: 2, face: 1 }] });
  V.clip('stoj', { act: '*', dur: 2, keys: [{ t: 0 }, { t: 1, head: 5 }, { t: 2 }] });
  V.compile();
  assert.match(css(), /@keyframes np-obrot-root\{0%\{transform:translate\(0px,0px\) rotate\(0deg\) scale\(1,1\)\}.*?50%\{transform:[^}]*scale\(-1,1\)\}/);
  assert.match(css(), /\.np \.np-root\{animation:none;transform:translate\(0px,0px\) rotate\(0deg\)\}/);
  assert.equal(V.poseAt('obrot', 0.5).face, -1);
  assert.equal(V.poseAt('stoj', 0.5).face, undefined);
});

test('KISRig.active i byTheme: instancja stylu strony', () => {
  const { win } = load();
  win.document.querySelector = () => null;
  win.document.documentElement = { dataset: { theme: 'naparstkowo' } };
  assert.equal(win.KISRig.active(), null);
  const { V } = vec(win);
  assert.equal(win.KISRig.active(), V);
  assert.equal(win.KISRig.byTheme('ateny'), win.AtRig);
  win.document.documentElement.dataset.theme = 'antyk';
  assert.equal(win.KISRig.active(), null);
});
