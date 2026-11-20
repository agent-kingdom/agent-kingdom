'use strict';
// Palestra: sparing na drewniane miecze (act-drill, stanowiska z role 'spar-a' i 'spar-b', places/drill.js). Gdy oba
// stanowiska są zajęte, rig.js pairs() daje obu postaciom data-paired i startuje ich klipy (sync) w tej samej chwili.
// Samotny na stanowisku pary nie ma tu klipu: ćwiczy jak pozostali (drill.js).
//
// Odległość: stanowiska (4,53; 5,47) i (5,19; 4,81) różnią się o (+0,66; −0,66) pola, w rzucie iso (pole 64 × 32 px)
// to 0,66 · 64 = 42,24 px w poziomie i 0 w pionie. Postać ma skalę k (bohater 1,45, pomocnik 1,1), a 1 u lalki to 1 px
// przed skalą, więc bohaterów dzieli DIST = 42,24 / 1,45 = 29,13 u. Obaj są rysowani twarzą do +x we własnym układzie
// (spar-b jest odbity przez face −1), więc przeciwnik stoi u każdego w +DIST, a punkt x jednego to DIST − x u drugiego.
// Pomocnik (k = 1,1) stoi 38,4 u od przeciwnika: jego klip (selector, niżej) przesuwa całą lalkę (root) o połowę
// różnicy, więc jego miecz sięga tego samego punktu na mapie, co miecz bohatera.
//
// Choreografia to dwie ścieżki po 10 s, napastnik (atak) i obrońca (obrona), z tymi samymi chwilami trafień:
// garda, krok i cięcie z góry (obrońca zasłania głowę), kontra obrońcy (napastnik cofa się i zasłania), pchnięcie
// z wypadem (obrońca odchodzi w tył i spycha klingę w dół), powrót, opuszczone miecze i ukłon, znowu garda. spar-a gra
// atak, potem obronę; spar-b obronę, potem atak, więc oba klipy (dur 20 s) dopełniają się w każdej chwili.
//
// Miecz w dłoni: dłoń idzie za przedramieniem (zgięcie nadgarstka najwyżej ±BEND), a resztę kąta klingi daje obrót
// miecza w dłoni (anim rekwizytu, ta sama krzywa czasu co klucze). Klucz podaje nadgarstek jako [kąt, wyprost] wokół barku
// (handNp, łuk przy zamachu) i kąt klingi; zbroj() liczy z nich kąt dłoni i obrót miecza. Tarcza na dalszym ramieniu tak samo.
(() => {
  const AR = window.AtRig;
  const S = AR?.skeleton;
  if (!AR || !S) return;

  const RAD = Math.PI / 180;
  const r2 = (v) => Math.round(v * 100) / 100;
  const DIST = 29.13;
  const POM = r2((42.24 / 1.1 - DIST) / 2); // przesunięcie lalki pomocnika ku przeciwnikowi (4,64 u)
  const PALM = S.palm[1]; // chwyt: 2,1 u od nadgarstka wzdłuż dłoni
  const BLADE = 10.5; // od środka pięści do sztychu
  const BEND = 40; // największe zgięcie nadgarstka względem przedramienia
  const GRIP = 34; // obrót miecza w dłoni, do którego dążymy (0: klinga prostopadle do dłoni, jak przy chwycie młotkowym)

  // ---------- rekwizyty ----------
  // Układ dłoni: początek w środku pięści, +x to kierunek klingi, +y wzdłuż palców. Rękojeść leży pod dłonią (slot toolN
  // rysuje się przed obrazkiem dłoni, więc pięść ją zakrywa), jelec za pięścią, klinga w kształcie liścia jak ksyfos.
  const SWORD = '<path d="M-1.55,0 a.5,.5 0 1 0 1,0 a.5,.5 0 1 0 -1,0 Z" fill="#7a5328" stroke="#3e2810" stroke-width=".14"/>'
    + '<rect x="-1.1" y="-.3" width="2.2" height=".6" rx=".2" fill="#8c6232" stroke="#3e2810" stroke-width=".12"/>'
    + '<path d="M1.05,-1.05 Q1.45,-1.1 1.5,-.7 L1.5,.7 Q1.45,1.1 1.05,1.05 Q.9,0 1.05,-1.05 Z" fill="#6e4a22" stroke="#3e2810" stroke-width=".12"/>'
    + '<path d="M1.5,-.36 C3.8,-.42 6.6,-.62 8.4,-.5 C9.3,-.42 10,-.2 10.5,0 C10,.2 9.3,.42 8.4,.5 C6.6,.62 3.8,.42 1.5,.36 Z" fill="#c29a62" stroke="#4e3216" stroke-width=".14"/>'
    + '<path d="M1.7,-.05 C4.5,-.1 7.4,-.12 9.8,0" fill="none" stroke="#8a6436" stroke-width=".16"/>'
    + '<path d="M2,-.24 C4.4,-.3 6.8,-.42 8.6,-.34" fill="none" stroke="rgba(255,240,206,.5)" stroke-width=".12"/>';
  // Mała okrągła tarcza ćwiczebna (plecionka obciągnięta skórą) widziana z boku: soczewka wzdłuż +x z guzem z przodu (+y).
  const SHIELD = '<g transform="translate(2.4,.75)"><path d="M-5.2,0 C-4.6,-.95 4.6,-.95 5.2,0 C4.6,1.25 -4.6,1.25 -5.2,0 Z" fill="#7d5a30" stroke="#3e2810" stroke-width=".16"/>'
    + '<path d="M-4.9,.05 C-4.2,1 4.2,1 4.9,.05" fill="none" stroke="#a87c44" stroke-width=".4"/>'
    + '<path d="M-1.2,.75 C-.7,1.55 .7,1.55 1.2,.75" fill="#9a7444" stroke="#3e2810" stroke-width=".14"/>'
    + '<path d="M-4.6,-.35 C-2.6,-.75 2.6,-.75 4.6,-.35" fill="none" stroke="rgba(255,240,206,.35)" stroke-width=".14"/></g>';

  // ---------- krzywe czasu (jak w rig.js, żeby obrót miecza szedł razem z dłonią) ----------
  function bezier(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2;
        if (c(x1, x2, m) < x) lo = m;
        else hi = m;
      }
      return c(y1, y2, (lo + hi) / 2);
    };
  }
  const EASE = { linear: (x) => x, in: bezier(0.42, 0, 1, 1), out: bezier(0, 0, 0.58, 1), inout: bezier(0.42, 0, 0.58, 1) };

  // ---------- chwyt ----------
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const dirOf = (a) => [-Math.sin(a * RAD), Math.cos(a * RAD)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const near = (a, ref) => a - 360 * Math.round((a - ref) / 360);
  // Bark jak w solve() (miednica bez obrotu): staw pasa nad miednicą, bark obrócony o lean.
  const shoulder = (hip, lean, side) => {
    const w = [hip[0] + S.waist[0], hip[1] + S.waist[1]];
    const s = rotv(S[`shoulder${side}`], lean);
    return [w[0] + s[0], w[1] + s[1]];
  };
  // Ręka trzymająca rekwizyt: p to nadgarstek jako [kąt, wyprost] wokół barku (handNp: 0 ramię w dół, 90 w przód, 180
  // w górę), b kąt rekwizytu (kierunek [cos b, sin b]: 0 w przód, −90 w górę). Dłoń idzie za przedramieniem, zgięta
  // najwyżej o BEND w stronę, w którą chce rekwizyt; resztę kąta daje obrót rekwizytu w dłoni (rot, najchętniej pref).
  function arm(sh, p, b, pref) {
    const L = (S.ua + S.fa) * p[1];
    const W = [sh[0] + Math.sin(p[0] * RAD) * L, sh[1] + Math.cos(p[0] * RAD) * L];
    const { th2 } = AR.ik2(sh, W, S.ua, S.fa, -1);
    const h = r2(th2 + clamp(near(b - pref - th2, 0), -BEND, BEND));
    return { p: [p[0], p[1]], h, rot: b - h, grip: [W[0] + PALM * dirOf(h)[0], W[1] + PALM * dirOf(h)[1]] };
  }

  // Klucz: { t, hip, lean, head, footN, footF, footNa, footFa, sw: [kąt, wyprost, kąt klingi], sh: [kąt, wyprost, kąt
  // tarczy], ease }. Pominięte pola idą z poprzedniego klucza (jak w normalize()). Wynik: klucze klipu i obroty obu
  // rekwizytów w kluczach (dla anim).
  function zbroj(spec) {
    let cur = {};
    let rotS = null;
    let rotT = null;
    const keys = [];
    const rots = [];
    for (const k of spec) {
      cur = { ...cur, ...k };
      const a = arm(shoulder(cur.hip, cur.lean, 'N'), cur.sw, cur.sw[2], GRIP);
      const f = arm(shoulder(cur.hip, cur.lean, 'F'), cur.sh, cur.sh[2], 0);
      rotS = rotS == null ? a.rot : near(a.rot, rotS);
      rotT = rotT == null ? f.rot : near(f.rot, rotT);
      const out = { t: k.t, hip: cur.hip, lean: cur.lean, head: cur.head, handNp: a.p, handNa: a.h, handFp: f.p, handFa: f.h };
      for (const c of ['footN', 'footF', 'footNa', 'footFa', 'ease']) if (k[c] !== undefined) out[c] = k[c];
      keys.push(out);
      rots.push({ t: k.t, sword: rotS, shield: rotT, ease: k.ease });
    }
    return { keys, rots };
  }
  // Obrót rekwizytu jako @keyframes: próbki między kluczami według ease klucza (ten sam przebieg co zgięcie nadgarstka).
  function animOf(rots, name, dur) {
    const out = {};
    const pc = (t) => `${r2((t / dur) * 100)}%`;
    for (let i = 0; i < rots.length; i++) {
      const a = rots[i];
      const b = rots[i + 1] || { ...rots[0], t: dur };
      const e = EASE[a.ease || 'inout'];
      const n = b.t - a.t > 0.3 ? 6 : 3;
      for (let j = 0; j < n; j++) {
        const u = j / n;
        out[pc(a.t + (b.t - a.t) * u)] = `rotate(${r2(a[name] + (b[name] - a[name]) * e(u))}deg)`;
      }
    }
    out['100%'] = `rotate(${r2(rots[0][name])}deg)`;
    return out;
  }

  // ---------- postawy ----------
  // Lewa (dalsza, F) noga i tarcza z przodu, miecz w bliższej (N) dłoni z tyłu. Miednica w lekkim przysiadzie (poniżej
  // −18,6 normalize() już jej nie prostuje, więc bark liczony tu zgadza się z silnikiem i w klipie pomocnika).
  const Y = -18.6;
  const UP = -19.6; // wyprost do ukłonu (normalize() prostuje go u bohatera do −19,9; u pomocnika zostaje)
  const FF = 3; // przednia stopa względem miednicy
  const FN = -2.8; // tylna stopa
  const TARCZA = [42, 0.71, -92]; // ramię w dół, przedramię poziomo w przód, tarcza pionowo przed brzuchem i piersią
  // Garda w miejscu x: klinga w górę i w przód, sztych ok. 0,5 u przed połową dystansu.
  const garda = (t, x, o = {}) => ({
    t, hip: [x + 0.5, Y], lean: 6, head: 0, footF: [x + FF, 0], footN: [x + FN, 0], footFa: 0, footNa: 0,
    sw: [70, 0.71, -63], sh: TARCZA, ...o,
  });
  // Odpoczynek i ukłon: miecz najpierw cofa się pionowo do siebie (sztychy się nie mijają), stopy dostawiają się do
  // węższej postawy (w szerokiej gardzie wyprostowana noga nie sięga ziemi), miecz schodzi sztychem w dół przed siebie,
  // skinienie głową z pochyleniem i powrót do gardy tą samą drogą.
  const uklon = () => [
    { t: 6.05, hip: [0.3, Y], lean: 3, sw: [48, 0.6, -84] },
    { t: 6.25, hip: [0.1, Y], footF: [2.4, -1], footFa: 8, sw: [30, 0.66, -50] },
    { t: 6.45, hip: [-0.1, Y], footF: [1.8, 0], footFa: 0, sw: [10, 0.78, -30] },
    { t: 6.65, hip: [-0.1, Y], footN: [-2.3, -0.9], footNa: 10 },
    { t: 7.05, hip: [0, UP], lean: 1, head: 0, footN: [-1.8, 0], footNa: 0, sw: [14, 0.97, 40], sh: [42, 0.71, -90] },
    { t: 7.4, lean: 8, head: 20 },
    { t: 7.85, lean: 8, head: 20 },
    { t: 8.2, lean: 1, head: 0 },
    { t: 8.6, hip: [-0.1, Y], lean: 2, footN: [-2.3, -0.9], footNa: 10, sw: [10, 0.78, -30] },
    { t: 8.8, hip: [0, Y], footN: [-2.8, 0], footNa: 0 },
    { t: 9, hip: [0.3, Y], footF: [2.4, -1], footFa: -8, sw: [30, 0.66, -50] },
    { t: 9.2, hip: [0.4, Y], lean: 3, footF: [3, 0], footFa: 0, sw: [48, 0.6, -84], sh: TARCZA },
    garda(9.6, 0),
    garda(10, 0),
  ];

  // Napastnik: krok i cięcie z góry, cofnięcie i zasłona przed kontrą, pchnięcie z wypadem, powrót, ukłon.
  const atak = () => [
    garda(0, 0),
    garda(0.5, 0, { hip: [0.5, -18.4], sw: [72, 0.7, -65] }),
    garda(1, 0),
    // krok: przednia stopa pierwsza, tylna dostawia
    { t: 1.25, hip: [1.3, Y], footF: [4.2, -1], footFa: -8, sw: [80, 0.76, -64], ease: 'out' },
    { t: 1.5, hip: [2, Y], footF: [5, 0], footFa: 0 },
    // zamach: miecz nad głowę, klinga w tył
    { t: 1.75, hip: [2.3, Y], lean: 2, footN: [0.6, -0.9], footNa: 14, sw: [136, 0.78, -108], sh: [50, 0.74, -96], ease: 'out' },
    { t: 1.98, hip: [2.4, Y], lean: 0, head: -4, footN: [-0.8, 0], footNa: 0, sw: [146, 0.8, -126] },
    // cięcie: klinga spada na zasłonę obrońcy przed jego głową i odbija
    { t: 2.24, hip: [2.7, -18.4], lean: 12, head: 4, sw: [98, 0.9, -38], sh: [44, 0.72, -92], ease: 'in' },
    { t: 2.42, hip: [2.8, -18.4], lean: 11, sw: [104, 0.9, -48], ease: 'out' },
    { t: 2.66, hip: [2.6, Y], lean: 7, head: 0, sw: [80, 0.78, -60] },
    // kontra obrońcy: krok w tył (przednia, potem tylna stopa) i zasłona prawie pionową klingą
    { t: 2.95, hip: [1.9, Y], lean: 4, footF: [3.8, -0.9], footFa: 10, sw: [82, 0.74, -74] },
    { t: 3.2, hip: [1.2, Y], footF: [3, 0], footFa: 0, sw: [86, 0.72, -82], ease: 'out' },
    { t: 3.42, hip: [0.7, -18.2], lean: 1, head: -4, footN: [-1.4, -0.8], footNa: 12, sw: [96, 0.8, -80], sh: [46, 0.72, -94] },
    { t: 3.62, hip: [0.5, -18.2], lean: 0, footN: [-2.8, 0], footNa: 0, sw: [94, 0.78, -80] },
    garda(4, 0),
    // pchnięcie z wypadem: przednia stopa daleko w przód, klinga poziomo na pierś obrońcy
    garda(4.3, 0, { hip: [0.2, -18.4], lean: 4, sw: [62, 0.66, -40] }),
    { t: 4.52, hip: [1.4, Y], lean: 9, footF: [4.6, -1.2], footFa: -10, sw: [76, 0.86, -10], ease: 'in' },
    { t: 4.68, hip: [2.2, -17.6], lean: 13, head: 4, footF: [5.2, 0], footFa: 0, sw: [82, 0.92, 2], sh: [40, 0.7, -90], ease: 'out' },
    // obrońca odbija klingę w górę i w bok
    { t: 4.86, sw: [84, 0.9, -6] },
    { t: 5.2, hip: [1.6, Y], lean: 9, head: 0, sw: [72, 0.8, -30], sh: TARCZA },
    { t: 5.45, hip: [1, Y], footF: [4, -1], footFa: 8, sw: [72, 0.76, -52] },
    garda(5.75, 0),
    ...uklon(),
  ];

  // Obrońca: zasłona głowy, kontra z kroku, odejście w tył i spychanie klingi przy pchnięciu, powrót, ukłon.
  const obrona = () => [
    garda(0, 0),
    garda(0.5, 0, { hip: [0.5, -18.4], sw: [72, 0.7, -65] }),
    garda(1, 0),
    garda(1.5, 0, { hip: [0.3, Y], lean: 4, sw: [86, 0.76, -64] }),
    // zasłona głowy: dłoń przed czołem, klinga skośnie w górę ku napastnikowi
    { t: 1.8, hip: [0.2, -18.3], lean: 2, head: -4, sw: [100, 0.74, -60], sh: [50, 0.74, -100], ease: 'out' },
    { t: 2.1, hip: [0, -18.2], lean: 1, sw: [104, 0.74, -52] },
    { t: 2.24, hip: [-0.1, -18.2], lean: 0, head: -6 },
    // ugięcie pod ciosem
    { t: 2.42, hip: [-0.3, -17.8], lean: 1, sw: [102, 0.72, -48], ease: 'out' },
    // kontra: zamach i cięcie z krokiem
    { t: 2.66, hip: [0.1, Y], lean: 2, head: -2, sw: [136, 0.78, -108] },
    { t: 2.95, hip: [0.4, Y], lean: 0, sw: [146, 0.8, -126], sh: [44, 0.72, -92] },
    { t: 3.2, hip: [1.3, -18.4], lean: 8, head: 2, footF: [4.4, -1], footFa: -8, sw: [130, 0.9, -80], ease: 'in' },
    { t: 3.42, hip: [1.7, -18.2], lean: 12, head: 4, footF: [5, 0], footFa: 0, sw: [100, 0.84, -40], ease: 'out' },
    { t: 3.62, hip: [1.6, -18.4], lean: 10, sw: [102, 0.8, -48] },
    { t: 3.82, hip: [1.3, Y], lean: 8, footF: [4.2, -0.9], footFa: 8, sw: [80, 0.78, -58] },
    garda(4, 0),
    // pchnięcie: krok w tył tylną nogą, ciało odchyla się, klinga z dołu zbija pchnięcie i odpycha je w górę
    garda(4.3, 0, { lean: 5 }),
    { t: 4.52, hip: [-0.6, Y], lean: 2, footN: [-3.8, -1], footNa: 12, sw: [66, 0.82, -66], ease: 'in' },
    { t: 4.68, hip: [-1.4, -18.3], lean: -3, head: -6, footN: [-4.4, 0], footNa: 0, sw: [44, 0.88, -62], sh: [36, 0.7, -88], ease: 'out' },
    { t: 4.86, hip: [-1.5, -18.3], lean: -1, sw: [52, 0.88, -56] },
    { t: 5.2, hip: [-1, Y], lean: 3, head: 0, sw: [62, 0.8, -54], sh: TARCZA },
    { t: 5.45, hip: [-0.5, Y], footN: [-3.6, -0.9], footNa: 10, sw: [72, 0.76, -50] },
    garda(5.75, 0),
    ...uklon(),
  ];

  const HALF = 10;
  const DUR = 2 * HALF;
  const shift = (list, dt) => list.map((k) => ({ ...k, t: r2(k.t + dt) }));
  // Pierwsza połowa jednej ścieżki i druga drugiej; wspólny klucz gardy w połowie występuje raz, koniec = początek.
  const sklej = (a, b) => [...a.slice(0, -1), ...shift(b, HALF).slice(0, -1), { ...a[0], t: DUR }];
  function para(name, spec, where, root) {
    const { keys, rots } = zbroj(spec);
    const k0 = root ? [{ ...keys[0], root: [root, 0] }, ...keys.slice(1)] : keys;
    const props = {
      sword: { slot: 'toolN', svg: SWORD, anim: animOf(rots.slice(0, -1), 'sword', DUR) },
      shield: { slot: 'toolF', svg: SHIELD, anim: animOf(rots.slice(0, -1), 'shield', DUR) },
    };
    const def = { act: 'drill', dur: DUR, sync: true, set: 'boxer', props, keys: k0 };
    if (root) def.selector = `.w.peltast.act-drill[data-role="${where}"][data-paired] .rig[data-v]`;
    else def.where = `[data-role="${where}"][data-paired]`;
    AR.clip(name, def);
  }
  const A = sklej(atak(), obrona());
  const B = sklej(obrona(), atak());
  para('spar-a', A, 'spar-a', 0);
  para('spar-b', B, 'spar-b', 0);
  para('spar-a-pom', A, 'spar-a', POM);
  para('spar-b-pom', B, 'spar-b', POM);
})();
