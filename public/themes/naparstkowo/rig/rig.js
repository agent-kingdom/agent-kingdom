'use strict';
// Naparstkowo: wektorowa lalka skrzata na wspólnym silniku core/rig.js (window.KISRig, docs/RIG.md). Ten plik spina
// szkielet (skeleton.js), części (parts/*.js) i klipy (clips/*.js) w jedną instancję window.NapRig.
//
// ======================================== HOW TO (dla autorów części, klipów, flagi, legendy) ========================================
// Kolejność wczytywania (themes/catalog.js, lista z rig/manifest.js): art.js, rig/draw.js, rig/skeleton.js, rig/parts/*.js,
// rig/rig.js, rig/flag.js, rig/palanquin.js, rig/view.js, rig/legend.js, rig/clips/*.js. Klipy kompilują się leniwie przy
// pierwszym render(), więc każdy plik wczytany przed mapą może jeszcze coś zarejestrować.
//
// CZĘŚCI — window.NP_RIG_PARTS.sets.<zestaw>.<klucz> = { ol, svg, layer? }
//   zestawy: base (= modest), poor, rich, royal (statusy: brakujący klucz bierze base) i stroje czynności (glove, tape,
//   paperhat, stained…: `set:` w klipie; ich części zastępują części statusu tylko w tej czynności; głowa i stopy zostają).
//   Stroje są nakładkami na część statusu (NP_RIG_PARTS.kit.tierPart z parts/poor.js), więc ubogi w rękawicy dalej ma
//   len, a bogaty kamizelkę; czapka z gazety (paperhat) podmienia część thimble, osobny klucz hat nie jest potrzebny.
//   klucze: torso, apron (dół fartucha; NIE skirt), head, thimble (naparstek z lampką/szpilką, grupa .hat), ua, fa, hand,
//   thigh, shin, foot (strona z ctx.side; można też uaN/uaF itd.), cape, capeS, cargo, flagHeld, hat (tylko stroje:
//   nakrycie na głowie nad naparstkiem), torsoB/torsoF (warstwy tułowia rdzenia, opcjonalnie).
//   ol:  napis d albo funkcja ctx → d (sam kształt; rig.js rysuje z niego obrys z daleka w przebiegu 'ol'); ctx → '<…>'
//        (napis zaczynający się od '<') wstawia gotowy znacznik. Bez ol część nie ma obrysu sylwetki.
//   svg: napis albo funkcja ctx → znacznik wypełnienia (przebieg 'fill'). Rysuj w układzie kości: staw w (0,0), kość
//        zwisa w +y. Kształty z układu stojącego (stopy w 0,0) przenosi NpDraw.toBone(d, staw).
//   layer: 'over' — część rysuje się po dzieciach kości.
//   Stawy w pozie stojącej (świat): miednica [0,1; −11], pas [0,3; −15], szyja [1,2; −21,5], bark N [4; −21], bark F
//   [0,7; −21], biodro N [2,2; −11], F [−2; −11], kolano −5,6, kostka −1,55, łokieć +4,9 od barku, nadgarstek +8,75,
//   chwyt dłoni [0; 1,05] od nadgarstka, zaczep peleryny [0,7; −23,5].
// ctx części: { team (#rrggbb), teamD (ciemny kolor drużyny), tier, seed, hero (true: projektant, false: pomocnik),
//   kind ('hero'|'helper'), side ('N'|'F'|''), key, bone, set (strój czynności albo undefined), pass ('ol'|'fill'),
//   cls (klasa zewnętrzna: rig.js ją nakłada), later, look { skin, skinD, hair, hairD, style, freckles },
//   toolKey, vendor, model, effort, mirrored }.
//   Barwa drużyny tylko na pelerynie, naramienniku, próbce flagi, pasku naparstka (rich) i żaglu łódki.
//   Gradienty: url(#n-*) z art.js (A.DEFS); kierunkowe dostają klasę (nsh, nln, nbr, nrim, ncy, npn, nst, ntin, nag,
//   nbr2, nmop…), a figure.css podmienia je na bliźniaki -m w postaci odbitej. Bez filtrów, bez liter i cyfr.
//
// KLIPY — NapRig.clip(name, def) (format docs/RIG.md §Clips; klasy: korzeń .np-rig, kości .np-<kość>)
//   act: 'forge' | ['walk', …] | '*'; where: '[data-role="fit-a"]'; selector: '.w.hero.act-forge .np-rig' (zakres
//   html:is([data-theme="naparstkowo"], …) dokłada silnik); set: 'glove'; sync; gait; dur/durHero/durHelper; props.
//   Kanały ponad rdzeń: cape (kąt albo [kąt, sy]), hat ([x, y, kąt] naparstka w układzie głowy), cargo ([x, y, kąt]
//   ładunku względem [5,6; −3,2] od pasa), face (±1). skirt/skirtS sterują fartuchem (kość apron, staw w pasie).
//   Rekwizyty: props: { nazwa: { slot: 'toolN'|'toolF', front?, z: 'propsB'|'propsF', at, rot, scale, svg, anim } },
//   klasy np-rp np-rp-<klip>-<nazwa>; własny obrys z daleka dajcie sami (NpDraw.olP). Nie używajcie klasy „tool”.
//   Punkty miejsc w px mapy dzielcie przez k: projektant 1,45 (NapRig.K.hero), pomocnik 1,1 (NapRig.K.helper).
//   Chód: NapRig.gait (KISRig.gait ze stopą skrzata). Bez klipu czynność stoi w pozie 'idle' (zapasowej, niżej).
//   Klucze pieczone gęsto z osi czasu przepuśćcie przez NapRig.unslide(keys) (stopa przesuwana po podłodze dostaje łuk
//   kroku) i NapRig.reachKeys(keys) (cele dłoni i stóp w zasięgu, także między kluczami). Rekwizyty klipu z selektorem
//   .w.hero / .w.peltast trafiają tylko do lalek tego rodzaju (skipProps niżej). Test: tools/rig/naparstkowo.test.mjs
//   (metadane kontaktu w klipie: checks [{ t, side, local, at }], rowPts + hitLocal, contactOf(t)).
//
// FLAGA — NapRig.banner(o) → znacznik flagi wbitej (warstwa np-banner, klasa np-flag-planted), o = { color, vendor,
//   model, effort, tier, hero, seed }; NapRig.flagHeld(ctx) → flaga w dalszej dłoni (układ chwytu, oś szpilki pionowo
//   przez (0,0), grot 12 u niżej; klasa np-flag-held nakłada się sama). rig.css przełącza obie kopie wg czynności.
// PALANKIN — NapRig.palanquin(o) → znacznik zamiast lalki dla tier 'royal' (albo null). NapRig.puppet() do tragarzy.
// MIEJSCA — NapRig.takes('form-a', …): klip rysuje sam część miejsca z data-np-prop="<rola>" (manekin, belka wagi),
//   więc view.js chowa oryginał, gdy pracuje skrzat z tą rolą. Rysunki części: NpDraw.mannequin, NpDraw.scaleBeam.
// LEGENDA — NapRig.legend() → obiekt figure.legend() (core/legend.js). ŁADUNKI — NapRig.tools[klucz] = znacznik.
// ==========================================================================================================================
(() => {
  const K = window.KISRig;
  const D = window.NpDraw;
  if (!K || !D || !window.NP_RIG_BONES) return;
  const SCOPE = 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';
  if (!window.NP_RIG_PARTS) window.NP_RIG_PARTS = { sets: { base: {} }, props: {} };
  const parts = () => window.NP_RIG_PARTS;

  // Część wektorowa w dwóch przebiegach: 'ol' — sam obrys z daleka (OLS) z kształtu ol, 'fill' — rysunek svg.
  // Klasa ctx.cls zawsze na zewnętrznej grupie (silnik chowa i pokazuje po niej części strojów i statusów).
  function drawPart(part, ctx) {
    const c = ctx.look ? ctx : { ...ctx, look: D.look(ctx.seed, ctx.hero !== false), teamD: ctx.teamD || D.shade(ctx.team || D.TEAM0, -0.42) };
    if (c.hero === undefined) c.hero = true;
    const cls = c.cls ? ` class="${c.cls}"` : '';
    let body = '';
    if (c.pass === 'ol') {
      const o = typeof part.ol === 'function' ? part.ol(c) : part.ol;
      body = !o ? '' : o.trimStart().startsWith('<') ? o : D.olP(o);
    } else body = (typeof part.svg === 'function' ? part.svg(c) : part.svg) || '';
    return `<g${cls}>${body}</g>`;
  }

  // ---------- ładunki silnika (figure.tool) ----------
  // Jedyny slot <g class="tool np-load"> jest w kości cargo (przed piersią). Paczka stoi pionowo, środek w slocie;
  // guzik toczy klip carry-button (znacznik np-load-button wybiera klip przez :has()).
  const TOOLS = {
    parcel: D.parcel(),
    button: '<g class="np-load-button"></g>',
    none: '',
  };
  const tool = (key) => TOOLS[key] ?? '';

  // ---------- flaga zapasowa (do czasu rig/flag.js): dawna flaga-szpilka, wbita za postacią albo w dalszej dłoni ----------
  const plantedFlag = ({ color, hero }) => {
    const team = D.okColor(color);
    return `<g class="np-flag-planted" transform="translate(-8.5,0) rotate(-4)"><ellipse cx="0" cy=".15" rx=".9" ry=".3" fill="rgba(58,36,30,.45)"/>`
      + `<g transform="translate(${hero ? 3.4 : 3},12.4)">${D.pinFlag(team, D.shade(team, -0.42), hero !== false)}</g></g>`;
  };
  const heldFlag = (c) => `<g transform="translate(${c.hero ? 3.4 : 3},24.4)">${D.pinFlag(c.team, c.teamD, c.hero)}</g>`;

  const ZZZ = '<g class="zzz"><text x="-23" y="-17">z</text><text x="-16" y="-25">z</text><text x="-8" y="-34">Z</text></g>';
  const BOAT_K = Math.round((1.45 / 1.1) * 1000) / 1000; // łódź pomocnika w skali wyrównującej do łódki projektanta

  const R = K.create({
    ns: 'np',
    pfx: 'np',
    root: 'np-rig',
    rootClass: 'rig',
    cls: { prop: 'np-rp', set: 'np-rs', base: 'np-rb', tier: 'np-' },
    scope: SCOPE,
    theme: 'naparstkowo',
    tag: 'NapRig',
    styleId: 'np-rig-clips',
    baseCss: false, // stałe reguły lalki są w rig/rig.css
    passes: ['ol', 'fill'],
    bones: () => window.NP_RIG_BONES,
    parts,
    drawPart,
    // Malowane części (themes/naparstkowo/rig/paint-data.js z tools/rig/paint); bez pliku wektor.
    paint: () => (window.KIS_PAINT || {}).naparstkowo || null,
    extraBones: () => window.NP_RIG_EXTRA || [],
    pairs: [['fit-a', 'fit-b']],
    // Wydajność: lalka niesie rekwizyty tylko tych klipów, które mogą ją kiedyś animować. Klip projektanta (.w.hero)
    // nie trafi w pomocnika (.w.peltast) i odwrotnie, a klipy palankinu (.np-pal…) nie trafią w zwykłą postać
    // (ctx.npMain z render.ctx; lalki palankinu woła rig/palanquin.js bez niego). Bez tego każda lalka miała ukryte
    // rekwizyty wszystkich klipów: ok. 2/3 węzłów postaci.
    skipProps(c, ctx) {
      const s = c.selector || '';
      if (ctx.npMain && /\.np-pal\b/.test(s)) return true;
      if (ctx.npPalOnly && !/\.np-pal\b/.test(s)) return true;
      if (ctx.hero === true && /\.w\.peltast\b/.test(s)) return true;
      if (ctx.hero === false && /\.w\.hero\b/.test(s)) return true;
      return false;
    },
    tiers: ['poor', 'modest', 'rich', 'royal'],
    render: {
      defaults: { boat: true, vendor: 'claude' },
      // Fable niosą w palankinie (rig/palanquin.js); bez niego dostojnik idzie pieszo w częściach royal.
      alt: (o) => (o.tier === 'royal' && typeof api.palanquin === 'function' ? api.palanquin(o) : null),
      ctx: (o) => ({
        npMain: true,
        kind: o.hero ? 'hero' : 'helper',
        teamD: D.shade(o.team, -0.42),
        look: D.look(o.seed, !!o.hero),
        toolKey: o.toolKey || '',
        vendor: o.vendor || '',
        model: o.model || '',
        effort: o.effort || '',
      }),
      shadow: '<ellipse class="shadow np-shadow" cx="0" cy="0" rx="9" ry="3.4" fill="url(#n-shd)"/>',
      layers(o) {
        const A = window.Art || {};
        const withBoat = o.boat && typeof A.boatBack === 'function' && typeof A.boatFront === 'function';
        const sc = o.hero ? '' : ` transform="scale(${BOAT_K})"`;
        const flagO = { color: o.team, vendor: o.vendor, model: o.model, effort: o.effort, tier: o.tier, hero: !!o.hero, seed: o.seed };
        return {
          back: withBoat ? `<g class="np-boat"${sc}>${A.boatBack(o.team)}</g>` : '',
          banner: (typeof api.banner === 'function' ? api.banner(flagO) : plantedFlag(flagO)) || '',
          front: withBoat ? `<g class="np-boat np-boat-f"${sc}>${A.boatFront(o.team)}</g>` : '',
          over: o.zzz ? ZZZ : '',
        };
      },
    },
  });

  // Poza zapasowa dla każdej czynności bez własnego klipu (act '*'): stoi, ciężar lekko przenosi się z nogi na nogę,
  // dalsza dłoń na pasku. Właściwy klip idle (clips/idle.js) zastępuje go tą samą nazwą.
  R.clip('idle', {
    act: '*',
    dur: 6.4,
    keys: [
      { t: 0, hip: [0.1, -10.7], lean: 1, head: 0, footN: [2.2, 0], footF: [-2.0, 0], handN: [4.9, -12.5], handF: [3.0, -14.6], handFa: -30, cape: 0 },
      { t: 1.6, handN: [5.1, -12.6] },
      { t: 4.8, handN: [4.7, -12.4] },
      { t: 3.2, hip: [0.35, -10.78], lean: 1.8, head: -3, cape: 1.5 },
      { t: 6.4, hip: [0.1, -10.7], lean: 1, head: 0, handN: [4.9, -12.5], cape: 0 },
    ],
  });

  // Cele dłoni i stóp w kluczach przycięte do zasięgu ręki i nogi (do tol u): nie dalej niż wyprostowana kończyna
  // i nie bliżej niż całkiem złożona. Rdzeń przy celu poza zasięgiem i tak
  // prostuje kończynę w stronę celu, więc poza się nie zmienia; znika tylko ostrzeżenie „poza zasięgiem” w krótkich
  // przejściach w powietrzu (klipy pieczone z osi czasu: archive, scribe, painter). Większe chybienie zostaje
  // ostrzeżeniem, bo to już błąd klipu. Pola nieobecne w kluczu biorą wartość z poprzedniego klucza (jak normalize).
  function reachKeys(keys, tol = 1) {
    const B = window.NP_RIG_BONES;
    const RAD = Math.PI / 180;
    const rv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
    const ad = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const st = { hip: [0, -(B.thigh + B.shin + B.ankle)], hipa: 0, lean: 0, footNa: 0, footFa: 0 };
    // len: zasięg łańcucha; lo: najbliżej, jak da się złożyć staw (|a − b|: dłoń przy barku, łokieć złożony do końca)
    const pull = (from, to, len, lo = 0) => {
      const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1e-6;
      const over = Math.max(d - (len - 2e-3), lo + 2e-3 - d);
      if (over <= 0 || over > tol) return null;
      const f = (d > len - 2e-3 ? len - 2e-3 : lo + 2e-3) / d;
      return [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f].map((v) => Math.round(v * 1000) / 1000);
    };
    // Klucze pieczone (pełne, liniowe): gdy cel dłoni między dwoma kluczami przechodzi zbyt blisko barku albo za daleko,
    // dokładamy klucz pośredni (pola liczbowe i wektory interpolowane liniowo), a pętla niżej go przycina.
    const shOf = (k, s) => ad(ad(k.hip, rv(B.torsoAt, k.hipa || 0)), rv(B[`shoulder${s}`], (k.hipa || 0) + (k.lean || 0)));
    const miss = (k, s) => {
      const h = k[`hand${s}`];
      const sh = shOf(k, s);
      const d = Math.hypot(h[0] - sh[0], h[1] - sh[1]);
      return Math.max(d - (B.ua + B.fa), Math.abs(B.ua - B.fa) - d);
    };
    const lerpK = (a, b, f) => {
      const o = { t: Math.round((a.t + (b.t - a.t) * f) * 1000) / 1000, ease: a.ease };
      for (const [x, v] of Object.entries(a)) {
        if (x === 't' || x === 'ease' || b[x] == null) continue;
        if (typeof v === 'number' && typeof b[x] === 'number') o[x] = v + (b[x] - v) * f;
        else if (Array.isArray(v) && v.every((e) => typeof e === 'number')) o[x] = v.map((e, j) => e + (b[x][j] - e) * f);
      }
      return o;
    };
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (!a.hip || !b.hip || a.ease !== 'linear' || b.t - a.t < 0.008) continue;
      for (const s of ['N', 'F']) {
        if (!Array.isArray(a[`hand${s}`]) || !Array.isArray(b[`hand${s}`])) continue;
        let worst = [0.045, 0];
        for (let j = 1; j < 8; j++) {
          const m = miss(lerpK(a, b, j / 8), s);
          if (m > worst[0]) worst = [m, j / 8];
        }
        if (worst[1]) {
          keys.splice(i + 1, 0, lerpK(a, b, worst[1]));
          i -= 1; // ten sam odcinek jeszcze raz (już krótszy)
          break;
        }
      }
    }
    for (const k of keys) {
      for (const f of ['hip', 'hipa', 'lean', 'footNa', 'footFa']) if (k[f] != null) st[f] = k[f];
      const waist = ad(st.hip, rv(B.torsoAt, st.hipa));
      for (const s of ['N', 'F']) {
        const h = k[`hand${s}`];
        if (Array.isArray(h)) {
          const q = pull(ad(waist, rv(B[`shoulder${s}`], st.hipa + st.lean)), h, B.ua + B.fa, Math.abs(B.ua - B.fa));
          if (q) k[`hand${s}`] = q;
        }
        const ft = k[`foot${s}`];
        if (Array.isArray(ft)) {
          const hipJ = ad(st.hip, rv(B[`hip${s}`], st.hipa));
          const ank = ad(ft, rv([0, -B.ankle], st[`foot${s}a`]));
          const q = pull(hipJ, ank, B.thigh + B.shin, Math.abs(B.thigh - B.shin));
          if (q) k[`foot${s}`] = ad(ft, [q[0] - ank[0], q[1] - ank[1]]).map((v) => Math.round(v * 1000) / 1000);
        }
      }
    }
    return keys;
  }

  // Stopa nie sunie po podłodze: w kluczach pieczonych gęsto (każdy klucz ma footN i footF) odcinek, w którym stopa stoi
  // na ziemi (y = 0) w kolejnych kluczach, a mimo to przesuwa się o co najmniej min u, staje się krokiem: ten sam punkt
  // startu i końca, przesunięcie po krzywej smooth i łuk w górę (wysokość 0,3 drogi, 0,5–1,5 u). Gdy w tym samym czasie
  // idą obie stopy (przesunięcie całej postaci), najpierw krok robi bliższa, potem dalsza, każda w połowie okna.
  // Klucze z rot albo face ≠ 1 zostawiamy (tam przesunięcie bywa obrotem na stopach).
  function unslide(keys, min = 0.5) {
    if (keys.some((k) => (k.rot && k.rot !== 0) || (k.face != null && k.face !== 1))) return keys;
    const rx = (k, prev) => (k.root ? k.root[0] : prev);
    const xs = [];
    let r = 0;
    for (const k of keys) { r = rx(k, r); xs.push(r); }
    const runs = [];
    for (const f of ['footN', 'footF']) {
      let cur = null;
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i][f];
        const b = keys[i + 1][f];
        const moving = Array.isArray(a) && Array.isArray(b) && Math.abs(a[1]) < 1e-3 && Math.abs(b[1]) < 1e-3
          && Math.abs(b[0] + xs[i + 1] - a[0] - xs[i]) > 1e-3;
        if (moving && cur && cur.i1 === i) cur.i1 = i + 1;
        else if (moving) runs.push((cur = { f, i0: i, i1: i + 1 }));
      }
    }
    const big = runs.filter((q) => Math.abs(keys[q.i1][q.f][0] + xs[q.i1] - keys[q.i0][q.f][0] - xs[q.i0]) >= min);
    const smooth = (u) => u * u * (3 - 2 * u);
    for (const q of big) {
      let ta = keys[q.i0].t;
      let tb = keys[q.i1].t;
      const other = big.find((o) => o.f !== q.f && keys[o.i0].t < tb && keys[o.i1].t > ta);
      if (other) {
        const lo = Math.min(ta, keys[other.i0].t);
        const hi = Math.max(tb, keys[other.i1].t);
        [ta, tb] = q.f === 'footN' ? [lo, (lo + hi) / 2] : [(lo + hi) / 2, hi];
        q.i0 = Math.min(q.i0, other.i0);
        q.i1 = Math.max(q.i1, other.i1);
      }
      const x0 = keys[q.i0][q.f][0] + xs[q.i0];
      const x1 = keys[q.i1][q.f][0] + xs[q.i1];
      const h = Math.min(1.5, Math.max(0.5, 0.3 * Math.abs(x1 - x0)));
      for (let i = q.i0; i <= q.i1; i++) {
        const k = keys[i];
        if (!Array.isArray(k[q.f])) return keys;
        const u = Math.min(1, Math.max(0, (k.t - ta) / Math.max(1e-6, tb - ta)));
        const r3 = (v) => Math.round(v * 1000) / 1000;
        k[q.f] = [r3(x0 + (x1 - x0) * smooth(u) - xs[i]), r3(-h * Math.sin(Math.PI * u))];
      }
    }
    return keys;
  }

  const api = Object.assign(R, {
    unslide,
    reachKeys,
    tools: TOOLS,
    tool,
    draw: D,
    SCOPE,
    K: { hero: 1.45, helper: 1.1 },
    // Flaga w dalszej dłoni: rig/flag.js podaje NapRig.flagHeld(ctx); bez niego dawna flaga-szpilka.
    flagHeldOf: (c) => (typeof api.flagHeld === 'function' ? api.flagHeld(c) : heldFlag(c)) || '',
    // Generator chodu skrzata (KISRig.gait ze stopą i skalą Naparstkowa).
    gait: K.gait({ bones: window.NP_RIG_BONES, foot: window.NP_RIG_BONES.foot, scale: { hero: 1.45, helper: 1.1 } }),
  });
  window.NapRig = api;
})();
