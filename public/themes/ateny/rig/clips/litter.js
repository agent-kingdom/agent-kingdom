'use strict';
// Lektyka (status royal): marsz i postój czterech tragarzy, gesty dostojnika w lektyce i poza nią. Etapy postoju
// (data-park: hold, set) opisuje rig/litter.js. W hold tragarze trzymają lektykę na barkach, a dostojnik dyktuje z kline;
// w set przy pracy lektyka stoi odstawiona, dostojnik stoi obok i wskazuje robotę (litter-direct), parasolnik trzyma nad
// nim parasol (litter-aide), a robotnik pracuje zwykłym klipem czynności. W Buleuterionie dostojnik klęczy sam
// (kopie klipów palace). Klipy mają własne selektory (docs/RIG.md §Klipy, selector); `.w.w` zostaje w selektorze, bo
// rig.js podstawia w nim klasę hero albo peltast dla osobnego tempa marszu. Układ: stopy tragarza w (0,0), pasażer
// w układzie lektyki (rig/litter.js); stojący dostojnik i parasolnik mają stopy w (0,0) własnej grupy.
(() => {
  const G = window.AtGait;
  const L = window.AtLitterArt;
  if (!window.AtRig || !G || !L) return;
  const { POLE, DROP, LIT } = L;
  const GO = '.w.w:is(.act-walk,.act-carry)';
  const STAY = '.w.w:not(.act-walk,.act-carry,.act-sail)';
  const HOLD = `${STAY} .rig-litter:not([data-park="set"])`;
  const DOWN = `${STAY} .rig-litter[data-park="set"]`;
  // Odstawiona przy pracy (set) i gasnąca po ruszeniu (leave): ekipa trzyma pozy do końca gaśnięcia.
  const LEAVE = '.w.w .rig-litter[data-park="leave"]';
  const CAMP = '.w.w.act-camp .rig-litter[data-park="set"]';
  const PARKED = `:is(.w.w:not(.act-walk,.act-carry,.act-sail,.act-camp) .rig-litter[data-park="set"], ${LEAVE})`;
  const WORK = `:is(.w.w:not(.act-walk,.act-carry,.act-sail,.act-camp,.act-palace) .rig-litter[data-park="set"], ${LEAVE}:not([data-at="palace"]))`;

  // Marsz tragarzy: krótszy krok niż wolny chód (ciężar na barku, kolana ugięte), dłoń trzyma drąg przy piersi.
  const STRIDE = 31;
  const durHero = G.rd(G.cycle(STRIDE, 1, G.K.hero * LIT));
  const durHelper = G.rd(G.cycle(STRIDE, G.M.factor.helper, G.K.helper * LIT));
  const T = durHero;
  const walk = G.keys({
    T,
    stride: STRIDE,
    hipX: 0.2,
    hipY: -18.2,
    bob: 0.2,
    sway: 0.1,
    lean: 5,
    nod: -0.3,
    head: -2,
    headKeep: 0.7,
    lift: 1.8,
    pose(ph, { dbl }) {
      // Dłonie na drągu kawałek przed barkiem: tuż przy barku łokieć dalszej ręki składał się o ponad 150°.
      const y = POLE + 2.2 - dbl * 0.12; // dłoń na drągu idzie za jego ugięciem
      return { handN: [G.rd(4.6 + 0.15 * Math.sin(G.TAU * ph)), G.rd(y)], handF: [G.rd(5.8 + 0.15 * Math.sin(G.TAU * ph)), G.rd(y + 0.3)] };
    },
  });
  AtRig.clip('litter-march', { selector: `${GO} .lit-bearer`, dur: T, durHero, durHelper, keys: walk });
  // Kołysanie ramy i ugięcie drągów (rig/litter.js) idą w tym samym tempie co krok.
  const tempo = document.createElement('style');
  tempo.textContent = `.w.hero .rig-litter{--lit-t:${durHero}s}.w.peltast .rig-litter{--lit-t:${durHelper}s}`;
  document.head.append(tempo);

  // Krótki postój z lektyką na barkach (hold): dłonie na drągu jak w marszu, stopy płasko, ciężar przechodzi z nogi na nogę.
  const holdBase = { hip: [0.2, -18.6], lean: 4, head: -2, footN: [3, 0], footF: [-2.4, 0], handN: [4.6, POLE + 2.2], handF: [5.8, POLE + 2.5] };
  AtRig.clip('litter-hold', {
    selector: `${HOLD} .lit-bearer`,
    dur: 3.6,
    keys: [
      { t: 0, ...holdBase },
      { t: 1.8, hip: [0.5, -18.5], head: 1 },
      { t: 3.6, ...holdBase },
    ],
  });

  // Postój: stojący trzyma dłoń na drągu, przenosi ciężar, ociera czoło. Miednica nisko (kolana lekko ugięte), bo drąg
  // leży nisko na nóżkach: przy wyprostowanej postaci ręka nie sięgała drąga i dłoń odrywała się od niego o 0,8 u.
  // Czoło ociera palcami: nadgarstek przed twarzą, dłoń w górę i w tył, a nie pięść nad głową.
  const poleY = POLE + DROP;
  const onPole = { handN: [2.6, poleY - 1.7], handNa: -20 };
  const standKeys = [
    { t: 0, hip: [0.2, -19], lean: 9, head: -4, footN: [3, 0], footF: [-2.4, 0], ...onPole, handF: [3.4, poleY - 1.8] },
    { t: 1.6, hip: [0.9, -19.1], lean: 8, head: -2 },
    { t: 3.2, hip: [0.9, -19.1], lean: 8, head: 4 },
    { t: 4.2, hip: [-0.2, -18.9], lean: 8, head: 0 },
    { t: 4.9, footN: [3, -1], ease: 'out' },
    { t: 5.3, footN: [3.9, 0], ease: 'in' },
    { t: 6.4, hip: [0.2, -19.3], lean: 3, head: -9, handN: [5.1, -33.8], handNa: 140, ease: 'inout' },
    { t: 6.9, handN: [4, -34.5], handNa: 152, head: -11 },
    { t: 7.4, handN: [5.1, -33.8], handNa: 140, head: -9 },
    { t: 8.4, ...onPole, hip: [0.2, -19], lean: 7, head: -4 },
    { t: 9.6, footN: [3.9, -0.9], ease: 'out' },
    { t: 10, footN: [3, 0], ease: 'in' },
    { t: 11, hip: [0.2, -19], lean: 9, head: -4 },
  ];
  AtRig.clip('litter-stand', { selector: `${CAMP} :is(.lit-c0,.lit-c2)`, dur: 11, keys: standKeys });

  // Czekanie przy odstawionej lektyce: tragarz stoi w skali 1 (litter.js odwraca skalę lektyki), więc dłoń nie trafiłaby
  // w drąg; stoi więc swobodnie z rękami wzdłuż ciała, przenosi ciężar, patrzy na robotę i ociera czoło jak w litter-stand.
  const atEase = { hip: [0.2, -19.7], lean: 2, head: -2, footN: [2.4, 0], footF: [-2, 0], footNa: 0, footFa: 0, handN: [0.4, -19.6], handNa: -10, handF: [-0.6, -19.8], handFa: -6 };
  AtRig.clip('litter-wait', {
    selector: `${PARKED} :is(.lit-c0,.lit-c2)`,
    dur: 12,
    keys: [
      { t: 0, ...atEase },
      { t: 2, hip: [0.7, -19.7], head: 3 },
      { t: 4.2, hip: [0.7, -19.7], head: 6 },
      { t: 5.4, hip: [-0.1, -19.7], head: 0 },
      { t: 6.6, hip: [0.2, -19.5], lean: 3, head: -9, handN: [5.1, -33.8], handNa: 140, ease: 'inout' },
      { t: 7.1, handN: [4, -34.5], handNa: 152, head: -11 },
      { t: 7.6, handN: [5.1, -33.8], handNa: 140, head: -9 },
      { t: 8.8, ...atEase },
      { t: 10, footN: [3.1, -0.9], ease: 'out' },
      { t: 10.4, footN: [2.4, 0], ease: 'in' },
      { t: 12, ...atEase },
    ],
  });

  // Kucki: pośladki nad piętami, przedramiona na kolanach, spokojny oddech, od czasu do czasu podpiera brodę pięścią
  // z łokciem na kolanie. Dawniej „masował bark” celem liczonym dla stojącego: ręka szła prosto nad głowę.
  const squatKeys = [
    { t: 0, hip: [-2.4, -8.6], lean: 26, head: -6, footN: [3.2, 0], footF: [0.6, 0], footNa: 0, handN: [5.1, -13.8], handNa: -95, handF: [6.2, -13.4], skirt: -46 },
    { t: 2.4, hip: [-2.4, -8.9], lean: 24, head: -12 },
    { t: 4.8, hip: [-2.4, -8.6], lean: 26, head: -6 },
    { t: 6, handN: [4.8, -19.4], handNa: 178, lean: 30, head: -14 },
    { t: 7.4, handN: [4.7, -19.6], handNa: 176, lean: 31, head: -16 },
    { t: 8.6, handN: [5.1, -13.8], handNa: -95, lean: 26, head: -6 },
    { t: 10, hip: [-2.4, -8.6] },
  ];
  AtRig.clip('litter-squat', { selector: `:is(${DOWN}, ${LEAVE}) :is(.lit-c1,.lit-c3)`, dur: 10, keys: squatKeys });

  // Dostojnik: siedzi na kline oparty o poduszki, nogi na materacu.
  const SIT = { hip: [-2.6, -36.5], lean: -23, head: 18, skirt: -60, footN: [9.2, -35.7], footF: [12.7, -35.6], footFa: 12, kneeN: 1, kneeF: 1 };
  const rest = { handN: [1.4, -40.4], handNa: -68, handF: [-8.2, -40.4] };
  const cup = '<g transform="translate(0,1)"><path d="M-1.5,-.9H1.5C1.5,.3 .7,.9 .25,1V2.1H.9V2.5H-.9V2.1H-.25V1C-.7,.9 -1.5,.3 -1.5,-.9Z" fill="url(#lt-gv)" stroke="#6b4310" stroke-width=".1"/><ellipse cy="-.9" rx="1.5" ry=".3" fill="#4b0f14" stroke="#e8c468" stroke-width=".1"/></g>';

  AtRig.clip('litter-ride', {
    selector: `${GO} .lit-rider`,
    dur: 12,
    keys: [
      { t: 0, ...SIT, ...rest },
      { t: 2.2, head: 12 },
      { t: 3.8, head: 25 },
      { t: 5.4, head: 13, handN: [1.4, -40.4], handNa: -68 },
      { t: 6.4, handN: [3, -48.6], handNa: -150, lean: -19, head: 14 },
      { t: 7.6, handN: [3.2, -49], handNa: -160 },
      { t: 8.8, handN: [1.4, -40.4], handNa: -68, lean: -23, head: 18 },
      { t: 12, head: 18 },
    ],
  });

  // Praca dyktowana: mówi z uniesioną dłonią (akcent ręką), wskazuje robotę, sięga po puchar, pije, wraca do dyktowania.
  AtRig.clip('litter-dictate', {
    selector: `${STAY}:not(.act-camp) .lit-rider`,
    dur: 18,
    props: { cup: { slot: 'toolN', front: true, svg: cup } },
    keys: [
      { t: 0, ...SIT, ...rest, hide: ['cup'] },
      { t: 0.9, handN: [2.6, -48.4], handNa: -140, lean: -19, head: 10 },
      { t: 1.4, handN: [3.2, -47], handNa: -112, ease: 'in' },
      { t: 1.8, handN: [2.8, -48.6], handNa: -146, ease: 'out' },
      { t: 2.3, handN: [3.4, -46.9], handNa: -110, ease: 'in' },
      { t: 2.7, handN: [2.8, -48.6], handNa: -146, ease: 'out' },
      { t: 3.2, handN: [3.3, -47.1], handNa: -116, head: 21, ease: 'in' },
      { t: 3.7, handN: [2.7, -48.2] },
      { t: 4.8, handN: [4.2, -49.4], handNa: -104, lean: -13, head: 9 },
      { t: 6.2, handN: [4.4, -49.8], handNa: -102 },
      { t: 6.8, handN: [4, -49], handNa: -108 },
      { t: 7.3, handN: [4.4, -49.7], handNa: -102 },
      { t: 8.4, handN: [1.4, -40.4], handNa: -68, lean: -23, head: 18 },
      { t: 9.3, handN: [3.8, -41.6], handNa: -60, show: ['cup'] }, // w zasięgu: dawniej ręka prostowała się do oporu
      { t: 10.6, handN: [-3.2, -47.8], handNa: -150, lean: -24, head: 8 },
      { t: 11.5, handN: [-4, -48.8], handNa: -168, lean: -27, head: 2 },
      { t: 12.3, handN: [-3.2, -47.6], handNa: -150, lean: -24, head: 10 },
      { t: 13.5, handN: [1.4, -40.4], handNa: -68, lean: -23, head: 18 },
      { t: 14.2, hide: ['cup'] },
      { t: 15.4, handF: [-8.6, -40.8], head: 25 },
      { t: 16.8, head: 13 },
      { t: 18, head: 18, handF: [-8.2, -40.4] },
    ],
  });

  // Obóz: dostojnik śpi oparty o poduszki, głowa opada na bok.
  AtRig.clip('litter-sleep', {
    selector: '.w.w.act-camp .lit-rider',
    dur: 8,
    keys: [
      { t: 0, ...SIT, ...rest, hip: [-2.6, -36.4], lean: -31, head: 34 },
      { t: 4, hip: [-2.6, -36.5], lean: -30 },
      { t: 8, hip: [-2.6, -36.4], lean: -31, head: 34 },
    ],
  });

  // ---------- poza lektyką ----------
  // Dostojnik wysiadł i kieruje robotą: stoi przy odstawionej lektyce z berłem w dalszej dłoni, robota jest ok. 26 u
  // przed nim. Wskazuje ją wyprostowaną ręką z akcentami, pokazuje otwartą dłonią „tak”, kiwa głową, zagląda w zwój
  // z planem. Dalsza dłoń z berłem stoi w miejscu przez całą pętlę (berło pionowo, wbite w ziemię), więc nadgarstek się
  // nie zgina; berło obraca się w dłoni o -handFa (rot). Stopy blisko siebie: miednica tuż pod pełnym wyprostem.
  const STAFF_A = -30;
  const staff = '<rect x="-.32" y="-16.2" width=".64" height="35.8" rx=".3" fill="url(#lt-wv)" stroke="#1a0d05" stroke-width=".08"/>'
    + '<rect x="-.5" y="-15.9" width="1" height=".55" rx=".2" fill="url(#lt-gh)" stroke="#6b4310" stroke-width=".06"/>'
    + '<circle cy="-16.9" r=".95" fill="url(#lt-gr)" stroke="#6b4310" stroke-width=".1"/>'
    + '<rect x="-.42" y="18.6" width=".84" height="1" rx=".2" fill="url(#lt-gh)" stroke="#6b4310" stroke-width=".06"/>';
  const stand = { hip: [0.3, -19.9], lean: 2, head: 0, footN: [1.8, 0], footF: [-1.8, 0], footNa: 0, footFa: 0, handF: [4, -22], handFa: STAFF_A };
  const side = { handN: [-0.2, -19.8], handNa: -12 };
  const point = { handN: [8.4, -32.6], handNa: -102 };
  const beat = { handN: [8, -31.6], handNa: -96 };
  AtRig.clip('litter-direct', {
    selector: `${WORK} .lit-boss`,
    dur: 16,
    props: {
      staff: { slot: 'toolF', rot: -STAFF_A, svg: staff },
      scroll: { slot: 'toolN', front: true, src: 'scroll', rot: 0, scale: 0.78 },
    },
    keys: [
      { t: 0, ...stand, ...side, hide: ['scroll'] },
      { t: 1.4, ...point, lean: 3, head: -4 },
      { t: 2, ...beat, ease: 'in' },
      { t: 2.5, ...point, ease: 'out' },
      { t: 3, ...beat, ease: 'in' },
      { t: 3.5, ...point, ease: 'out' },
      { t: 4.4, handN: [6.6, -25.6], handNa: -70, lean: 2, head: 2 },
      { t: 5.2, handN: [7.4, -24.4], handNa: -62 },
      { t: 6, handN: [6.6, -25.6], handNa: -70 },
      { t: 7.2, ...side, head: 5 },
      { t: 8, hip: [0.6, -19.9], head: -2 },
      { t: 8.8, head: 5 },
      { t: 9.4, hip: [0.3, -19.9], head: 2, show: ['scroll'] },
      { t: 10.4, handN: [3.4, -26.8], handNa: -126, head: 12, lean: 3 },
      { t: 12.2, handN: [3.6, -26.6], handNa: -128, head: 13 },
      { t: 13, ...side, head: 2, lean: 2 },
      { t: 13.1, hide: ['scroll'] },
      { t: 14, ...point, head: -4 },
      { t: 14.9, ...side, head: 0 },
      { t: 16, ...stand, ...side },
    ],
  });

  // Parasolnik: bliższa dłoń trzyma drzewce przed piersią w stałym kącie (litter.js obraca parasol o -AIDE_HAND_A, więc
  // drzewce stoi pionowo), dalsza ręka zwisa. Rusza się tylko głowa i ciężar ciała.
  const aideBase = { hip: [0.2, -19.9], lean: 1, head: 0, footN: [1.8, 0], footF: [-1.6, 0], handN: [4.2, -27], handNa: L.AIDE_HAND_A };
  AtRig.clip('litter-aide', {
    selector: `:is(${DOWN}, ${LEAVE}) .lit-aide`,
    dur: 9,
    keys: [
      { t: 0, ...aideBase },
      { t: 2.2, head: -5, lean: 0 },
      { t: 4, hip: [0.5, -19.9], head: -3 },
      { t: 5.6, head: 4, lean: 1.5 },
      { t: 7.4, hip: [0.2, -19.9], head: 1 },
      { t: 9, ...aideBase },
    ],
  });

  // Buleuterion: dostojnik sam klęczy z gałązką przed schodami (te same klucze i rekwizyt co zwykły proszący).
  // Kopie powstają po wczytaniu palace.js (kolejność w manifeście); rekwizyty dostają klasy rp-litter-palace-*.
  const PAL = '.w.w.act-palace .rig-litter[data-park="set"] .lit-boss';
  // (W leave z Buleuterionu klęczący gaśnie w pozie spoczynkowej: 0,3 s, bez osobnego klipu.)
  const pal = AtRig.clips.get('palace');
  if (pal) AtRig.clip('litter-palace', { dur: pal.dur, keys: pal.keys, props: pal.props, selector: PAL });
  const palA = AtRig.clips.get('palace-alert');
  if (palA) AtRig.clip('litter-palace-alert', { dur: palA.dur, keys: palA.keys, selector: PAL.replace('.act-palace', '.act-palace.alert') });
})();
