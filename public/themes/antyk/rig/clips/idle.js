'use strict';
// Antyk: postój (act '*': każda czynność bez własnego klipu, a w legendzie „stoi”). Spartanin stoi swobodnie z dory
// wspartą stopką o ziemię (stopka w (5,6; 0), drzewce pionowe), aspis na plecach. Ciężar przechodzi z nogi na nogę,
// dalsza dłoń poprawia rzemień tarczy na piersi, dalsza stopa przestępuje i wraca, głowa rozgląda się. Bliższa dłoń
// trzyma drzewce bez ruchu, więc stopka nie odrywa się od ziemi. Warianty z ziarna (data-v): v2 czesze długie włosy
// (Spartanie pod Termopilami, Herodot VII 208), v3 opiera się o dory obiema dłońmi i przysypia na stojąco.
// Ten plik daje też wspólne pomocniki ruchu (AkRig.loco) dla walk.js, carry.js i harbor.js: ułożenie drzewca w dłoni
// (rekwizyty z props.js: drzewce wzdłuż +x dłoni, tip i butt w metadanych), nadgarstek dla chwytu, bark z pozy.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.clip || !R.bones) return;
  const B = R.bones;
  const RAD = Math.PI / 180;
  const rd = (v) => Math.round(v * 1000) / 1000;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  // Geometria drzewca rekwizytu z rejestru: kierunek ku grotowi (kąt w układzie rekwizytu), odległość chwytu od stopki.
  function shaftOf(name, len) {
    const q = R.props?.[name] || {};
    const tip = q.tip || [9.5, 0];
    const ang = Math.atan2(tip[1], tip[0]) / RAD;
    const tipD = Math.hypot(tip[0], tip[1]);
    const butt = q.butt ? Math.hypot(q.butt[0], q.butt[1]) : (q.len || len || 39) - tipD;
    return { ang, tipD, butt, len: tipD + butt };
  }
  // Rekwizyt z drzewcem w dłoni: dłoń pod kątem handA (kąt bezwzględny kości dłoni), drzewce ma iść pod kątem world (kąt
  // obrotu osi +x: −90 = grot pionowo w górę), dłoń trzyma je s u od stopki. Zwraca pola rekwizytu klipu (src, rot, at).
  function onShaft(name, handA, world, s, extra = {}) {
    const g = shaftOf(name);
    const rot = world - handA - g.ang;
    const d = g.butt - s; // przesuw rysunku ku grotowi, żeby chwyt wypadł s u od stopki
    const dir = rotv([1, 0], world - handA);
    return { src: name, slot: 'toolN', rot: rd(rot), at: [rd(dir[0] * d), rd(dir[1] * d)], ...extra };
  }
  // Nadgarstek, przy którym chwyt dłoni (kąt a) trafia w punkt p (układ korzenia).
  const grip = B.grip || [0, 1.1];
  const wristFor = (p, a) => { const g = rotv(grip, a); return [rd(p[0] - g[0]), rd(p[1] - g[1])]; };
  const gripOf = (w, a) => add(w, rotv(grip, a));
  // Bark (N | F) przy miednicy hip, przechyle miednicy hipa i pochyleniu lean (jak solve w core/rig.js).
  function shoulder(hip, hipa, lean, side = 'N') {
    const waist = add(hip, rotv(B.torsoAt, hipa));
    return add(waist, rotv(side === 'N' ? B.shoulderN : B.shoulderF, hipa + lean));
  }
  // Klip act '*' pokazuje rekwizyty w każdej czynności (regułą .ak-rig), więc dory postoju chowamy tam, gdzie czynność
  // albo inny wariant ma własny klip: reguła z tras wszystkich klipów, liczona przy kompilacji (AkRig.css łączy napisy).
  const IDLE = new Set(['idle', 'idle-comb', 'idle-lean']);
  R.css({
    toString() {
      const routes = R.routes;
      const out = [];
      for (const [name, sels] of routes || []) {
        for (const own of IDLE) {
          if (own === name || !R.clips.get(own)) continue;
          const props = Object.keys(R.clips.get(own).props || {});
          if (name === 'stand' || (IDLE.has(name) && own !== 'idle')) continue; // warianty postoju nie chowają się wzajemnie poza idle
          for (const sel of sels) for (const p of props) out.push(`${sel} .ak-rp-${own}-${p}`);
        }
      }
      let s = out.length ? `${out.join(',')}{display:none}` : '';
      // v2 czesze włosy: na czas czesania hełm koryncki zsuwa się na ciemię (jak przy pulpicie, rig.css), twarz się
      // odsłania. Klip postoju trafia w każdą czynność bez własnego klipu, więc reguła wyklucza czynności, które mają
      // klipy (lista z tras), a eskortę i czapki peltasta pomija.
      const acts = new Set();
      for (const [name, sels] of routes || []) {
        if (IDLE.has(name) || name === 'stand') continue;
        for (const sel of sels) for (const m of sel.matchAll(/\.act-([\w-]+)/g)) acts.add(m[1]);
      }
      const not = acts.size ? `:not(${[...acts].map((x) => `.act-${x}`).join(',')})` : '';
      const base = `html[data-theme="antyk"] .w${not} .ak-rig[data-v="2"]:not(.ak-esc)`;
      const anim = (k) => `animation:${k} var(--ak-t) linear var(--ak-d,0s) infinite`;
      s += `${base} .ak-helm:not(.ak-cap){transform-box:view-box;transform-origin:0 0}`
        + `${base} .ak-closed .fc7{display:inline;opacity:0}`
        + '@media (prefers-reduced-motion: no-preference){'
        + `${base} .ak-helm:not(.ak-cap){${anim('ak-idle-comb-helm')}}`
        + `${base} .ak-closed .fc7{${anim('ak-idle-comb-face')}}}`
        + `@keyframes ak-idle-comb-helm{0%,48.5%,69.5%,100%{transform:${HELM(0, 0, 0)}}52%,66.5%{transform:${HELM(-0.9, -1.9, -50)}}}`
        + '@keyframes ak-idle-comb-face{0%,49.5%,68.5%,100%{opacity:0}50.5%,67.5%{opacity:1}}';
      return s;
    },
  });
  // Hełm zsunięty na ciemię: obrót wokół tyłu czaszki (−0,6; −29,6) i przesuw w górę (ta sama lista funkcji co w rig.css).
  function HELM(dx, dy, a) { return `translate(${dx}px,${dy}px) translate(-0.6px,-29.6px) rotate(${a}deg) translate(0.6px,29.6px)`; }
  R.loco = { shaftOf, onShaft, wristFor, gripOf, shoulder, rotv, rd };

  // ---------- postój ----------
  // Dory: stopka w (5,6; 0), drzewce pionowe. Bliższa dłoń na drzewcu na wysokości piersi, palce w przód (−86°): chwyt
  // w (5,7; −17,1), więc drzewce stoi w x 5,7 (stopka 0,1 u od celu). Dłoń stoi w miejscu przez cały klip.
  const HN = [4.6, -17.2];
  const HNA = -86;
  const GN = gripOf(HN, HNA);
  const dory = onShaft('dory', HNA, -90, -GN[1]);
  // Rozstaw stóp nieco szerszy niż w spec (1,9 / −1,8): przy 3,7 u obie nogi w nagolennikach zlewały się w jedną kolumnę.
  const N = [2.3, 0];
  const F = [-2.1, 0];
  const hang = { handF: [-1.9, -14.6], handFa: 8 };
  const strap = { handF: [4.3, -22.6], handFa: -128 }; // przed piersią, na rzemieniu tarczy (widać zza tułowia)
  const base = (extra = []) => [
    { t: 0, hip: [-0.4, -15.6], lean: 1, head: 0, footN: N, footF: F, footNa: 0, footFa: 0, handN: HN, handNa: HNA, ...hang },
    { t: 1.8, head: -4 },
    // ciężar na bliższą nogę, dalsza dłoń poprawia rzemień tarczy na piersi
    { t: 3.0, hip: [0.5, -15.6], lean: 2, head: 1, ...strap },
    { t: 3.5, hip: [0.55, -15.62], head: 3, handF: [4.0, -21.4], handFa: -116 },
    { t: 4.0, hip: [0.6, -15.6], head: 2, handF: [4.4, -22.4], handFa: -126 },
    // dalsza stopa przestępuje (pięta w górę) i wraca bliżej
    { t: 4.32, hip: [0.65, -15.62], footF: [-2.6, -1.4], footFa: 20, ease: 'out' },
    { t: 4.64, hip: [0.55, -15.7], footF: [-1.6, -0.5], footFa: -6 },
    { t: 4.9, hip: [0.4, -15.62], footF: [-1.6, 0], footFa: 0, ease: 'in' },
    ...extra,
    { t: 6.4, hip: [0.1, -15.6], head: 0, ...hang },
    { t: 7.4, hip: [-0.3, -15.62], lean: 1.5, head: -5 },
    // dalsza stopa wraca na miejsce
    { t: 7.9, hip: [-0.45, -15.7], footF: [-2.2, -1.1], footFa: 14, ease: 'out' },
    { t: 8.2, footF: F, footFa: 0, ease: 'in' },
    { t: 9.6, hip: [-0.4, -15.6], lean: 1, head: 0, footN: N, footF: F, footNa: 0, footFa: 0, handN: HN, handNa: HNA, ...hang },
  ];
  const contacts = [{ t: 0, prop: 'dory', end: 'butt', target: [5.6, 0], unit: 'u', tol: 0.15 }];

  R.clip('idle', { act: '*', dur: 9.6, props: { dory }, keys: base(), contacts, note: 'postój, stopka dory na ziemi' });

  // v2: czesanie. Dalsza dłoń przeczesuje włosy za głową od czubka ku karkowi (dwa pociągnięcia), głowa przechyla się.
  const comb = [
    { t: 5.0, hip: [0.35, -15.62], head: 3, handF: [-3.0, -27.2], handFa: -170, ease: 'out' },
    { t: 5.5, head: 7, handF: [-3.6, -22.8], handFa: -150 },
    { t: 5.75, handF: [-3.1, -27.0], handFa: -172, ease: 'out' },
    { t: 6.2, head: 8, handF: [-3.7, -22.6], handFa: -148 },
  ];
  R.clip('idle-comb', {
    selector: '.ak-rig[data-v="2"]',
    dur: 9.6,
    props: { dory },
    keys: base(comb).map((k) => (k.t === 6.4 ? { ...k, handF: [-1.9, -14.8], handFa: 8 } : k)),
    contacts,
    note: 'v2: czesze włosy za głową dalszą dłonią',
  });

  // v3: wsparty o dory obiema dłońmi (dalsza nad bliższą), stopy szeroko i płasko (skrzyżowane z profilu zlewały się
  // w jedną nogę, a palce dalszej wchodziły pod ziemię). Przysypia: głowa powoli
  // opada, nagle się budzi (drgnięcie w górę), rozgląda się i znów zastyga. Stopka dory na ziemi przez cały czas.
  const LA = -90; // dłonie poziomo, palce w przód: chwyt 1,1 u przed nadgarstkiem
  const GL = [5.7, -20.6];
  const HL = wristFor(GL, LA);
  const HF = wristFor([5.7, -22.1], LA - 4);
  const doryL = onShaft('dory', LA, -90, -GL[1]);
  const lean0 = { t: 0, hip: [-0.9, -15.5], lean: 5, head: 2, footN: [2.6, 0], footF: [-2.5, 0], footNa: 0, footFa: 0, handN: HL, handNa: LA, handF: HF, handFa: LA - 4 };
  R.clip('idle-lean', {
    selector: '.ak-rig[data-v="3"]',
    dur: 12.8,
    props: { dory: doryL },
    keys: [
      lean0,
      { t: 2.4, hip: [-0.95, -15.55], lean: 7, head: 10 },
      { t: 4.6, hip: [-1.05, -15.6], lean: 9, head: 24, ease: 'in' },
      // budzi się: głowa w górę, ciało prostuje się z drgnięciem
      { t: 5.0, hip: [-0.8, -15.45], lean: 3.5, head: -7, ease: 'out' },
      { t: 5.3, hip: [-0.85, -15.5], lean: 4.5, head: -3 },
      { t: 6.6, head: -10 },
      { t: 8.0, head: 3 },
      { t: 9.4, hip: [-0.9, -15.5], lean: 5, head: 0 },
      { t: 11.2, head: 4 },
      { ...lean0, t: 12.8 },
    ],
    contacts: [{ t: 0, prop: 'dory', end: 'butt', target: [5.6, 0], unit: 'u', tol: 0.15 }],
    note: 'v3: wsparty o dory, przysypia i budzi się',
  });
})();
