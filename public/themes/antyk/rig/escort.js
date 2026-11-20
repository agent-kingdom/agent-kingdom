'use strict';
// Antyk: eskorta króla (status royal) — odpowiedź Sparty na lektykę Aten. Król (bohater) maszeruje z dwoma hippeis:
// hoplitami straży przybocznej w skromnym rynsztunku (przygaszony grzebień, matowy brąz, skala 0,86, więc
// król czyta się pierwszy). Sztandar straży ma dłuższe drzewce (tall), żeby tabliczka wisiała nad grzebieniami. Hippeus A (dalszy) niesie sztandar króla, hippeus B (bliższy) — tylko dory. Książę
// (pomocnik royal) ma jednego helotę (strój peltast.poor, skala 0,92), który dźwiga za nim wielką aspis.
//
// Znacznik (AkRig.escort, woła go engine.render dla tier === 'royal'):
//   <g class="ak-royal ak-royal-king" style="--ak-d;--ak-s">        faza i tempo króla (eskorta dziedziczy tempo)
//     <g class="ak-esc-slot ak-esc-a"><g transform="scale(.94)"><g class="ak-rig ak-esc …">…</g></g></g>  dalszy (pierwszy)
//     <g class="rig ak-rig ak-t-royal …">…król…</g>
//     <g class="ak-esc-slot ak-esc-b">…bliższy (ostatni)…</g>
//   </g>
// Lalki eskorty nie mają klasy .rig (legenda i app.js szukają pierwszego .rig i .tool — to ma być król), a ich slot
// ładunku nazywa się .ak-esc-tool. Rekwizyty eskorty dają tylko klipy esc-* (engine: skipProps), więc nikt ze straży
// nie trzyma młota ani rylca; stroje czynności (smith, porter…) i ich podmiany części są dla eskorty wyłączone niżej.
//
// Postój: slot eskorty przesuwa się skokowo (transform CSS per czynność, jak zmiana pozy w silniku). Animacji ani
// przejść tu nie ma, bo app.js przy każdej zmianie klasy .w (hover, sel, dim, alert, ak-off) wstawia węzeł na nowo,
// co restartuje animacje i gubi przejścia — opóźnione odstawienie skakałoby przy każdym najechaniu myszą. Dlatego
// pozycje marszu i postoju różnią się niewiele (ok. 1 u), a tragarze pętli (1,4 s w czynności) nie skaczą.
// Klipy eskorty: rig/clips/escort.js.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.css || !R.seedVars) return;

  // Skale i miejsca eskorty w u króla (układ lalki: stopy króla w (0,0), twarz w +x; odbicie robi .w).
  // Straż mniejsza (0,86) i w matowym, ciemniejszym brązie (gradienty ak-esc-*, niżej), więc król czyta się pierwszy.
  const SCALE = { hippeus: 0.86, helot: 0.92 };
  // [x, y] slotu: y > 0 bliżej widza. A stoi dalej (rysowany pod królem), B bliżej (nad królem).
  const SPOTS = {
    march: { a: [-30.0, -2.6], b: [-16.0, 2.6] }, // marsz i noszenie: B tuż za królem bliżej widza, A z tyłu dalej
    work: { a: [-31.0, -2.6], b: [-17.5, 2.6] }, // straż przy pracy: za plecami pracującego, poza zamachem narzędzia
    palace: { a: [-33.0, -2.4], b: [-19.0, 2.4] }, // klęczą za klęczącym królem
    camp: { a: [7.0, -2.6] }, // na warcie u stóp śpiącego; B odpoczywa poza obozem (schowany)
  };
  // Helota księcia (slot a) idzie bliżej pana niż hippeus A: jest jeden i mniejszy.
  const HELOT = { march: [-15.5, -2.4], work: [-17.0, -2.4], palace: [-17.5, -2.2] };
  const POLE = { work: 5.6, kneel: 8.4 }; // x drzewca (sztandar A, dory B) w u strażnika — klipy liczą z tego chwyt dłoni
  const H = 'html[data-theme="antyk"]';
  const WORK = '.w:not(.act-walk,.act-carry,.act-sail,.act-camp,.act-palace)';
  const tr = ([x, y]) => `transform:translate(${x}px,${y}px)`;
  const slot = (s) => `${H} .ak-royal > .ak-esc-slot.ak-esc-${s}`;
  let css = '';
  css += `${slot('a')}{${tr(SPOTS.march.a)}}${slot('b')}{${tr(SPOTS.march.b)}}`;
  css += `${H} ${WORK} .ak-royal > .ak-esc-slot.ak-esc-a{${tr(SPOTS.work.a)}}${H} ${WORK} .ak-royal > .ak-esc-slot.ak-esc-b{${tr(SPOTS.work.b)}}`;
  css += `${H} .w.act-palace .ak-royal > .ak-esc-slot.ak-esc-a{${tr(SPOTS.palace.a)}}${H} .w.act-palace .ak-royal > .ak-esc-slot.ak-esc-b{${tr(SPOTS.palace.b)}}`;
  css += `${H} .w.act-camp .ak-royal > .ak-esc-slot.ak-esc-a{${tr(SPOTS.camp.a)}}${H} .w.act-camp .ak-royal > .ak-esc-slot.ak-esc-b{display:none}`;
  const pr = (sel) => `${H} ${sel} .ak-royal-prince > .ak-esc-slot.ak-esc-a.ak-esc-a`;
  css += `${pr('.w:not(.act-camp)')}{${tr(HELOT.march)}}${pr(WORK)}{${tr(HELOT.work)}}${pr('.w.act-palace')}{${tr(HELOT.palace)}}`;
  // Rejs: król wiosłuje sam (łódź jest jednoosobowa), straż czeka na brzegu; sztandar króla stoi wtedy na rufie jego łodzi.
  css += `${H} .w.act-sail .ak-royal > .ak-esc-slot{display:none}`;
  css += `${H} .w:not(.act-sail) .ak-royal-king > .rig > .ak-std{display:none}`;
  // Stroje czynności nie dotyczą eskorty: jej części stroju chowamy, części statusu zostają (selektor mocniejszy od
  // reguł set klipów: .w.act-X[…] .ak-rig[data-v] .ak-rs-…).
  const ESC = `${H} .w.w .ak-royal > .ak-esc-slot > g > .ak-rig.ak-esc.ak-esc`;
  css += `${ESC} .ak-rs{display:none}${ESC} [class*="ak-rb-"]{display:inline}`;
  // Hełm zostaje na głowie i zamknięty (rig.css zsuwa go tylko postaciom bez .ak-esc; to samo dla twarzy).
  css += `${ESC} .ak-helm{display:inline}${ESC} .ak-closed .fc7{display:none}${ESC} .r-helm{display:inline}${ESC} .r-helmUp{display:none}`;
  // Bliższy hippeus na posterunku (warianty parzyste, klip esc-guard-b) opiera aspis o nogi: tarcza z pleców znika.
  css += `${H} ${WORK} .ak-royal > .ak-esc-b .ak-rig.ak-esc.ak-hoplite:is([data-v="0"],[data-v="2"]) .ak-aspis{display:none}`;
  // Sztandar króla niesie hippeus A. Przy pracy i przed Pałacem drzewce stoi pionowo, stopką w ziemi tuż przed nim
  // (A trzyma je bliższą dłonią, klipy esc-guard-a, esc-kneel-a); w marszu standard.js prowadzi je przez dalszą dłoń
  // jak u każdej postaci. Ta sama lista funkcji transform co w standard.js (wbity: translate · rotate · translate · scale),
  // bez opóźnienia wbicia: A wbija drzewce w chwili postoju, razem ze zmianą pozy. Zagłębienie stopki jak w standard.js.
  const MAST = `${H} .w.w .ak-royal > .ak-esc-slot.ak-esc-a > g > .ak-rig.ak-esc.ak-esc > .ak-std .ak-sg-mast`;
  const plant = (x) => `{transform:translate(${x}px,1.5px) rotate(0deg) translate(0px,0px) scale(1);transition:none}`;
  // Kopczyk przy stopce (.ak-sg-foot, położenie w atrybucie transform) idzie za drzewcem.
  const FOOT = MAST.replace('.ak-sg-mast', '.ak-sg-foot');
  for (const [act, x] of [[`.w.w${WORK.slice(2)}`, POLE.work], ['.w.w.act-palace', POLE.kneel]]) {
    css += MAST.replace('.w.w', act) + plant(x);
    css += `${FOOT.replace('.w.w', act)}{transform:translate(${x}px,0px)}`;
  }
  // Matowy brąz straży: ciemniejsze gradienty pancerza, nagolenników i hełmu (bez jasnego odblasku), z bliźniakami -m
  // dla postaci odbitej (jak w7-* w figure.css). Zmienne nadpisują te z .w na korzeniu lalki strażnika.
  const dull = (id, cx, stops) => `<radialGradient id="${id}" cx="${cx}" cy=".3" r=".8">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const BR = [[0, '#a4844e'], [0.3, '#8a6a36'], [0.65, '#6a4e24'], [1, '#3e2c10']];
  const HM = [[0, '#b08c52'], [0.35, '#8e6c38'], [0.7, '#664a22'], [1, '#3a2a10']];
  R.defs?.(dull('ak-esc-br', '.68', BR) + dull('ak-esc-br-m', '.32', BR) + dull('ak-esc-hm', '.68', HM) + dull('ak-esc-hm-m', '.32', HM));
  css += `${H} .w .ak-rig.ak-hippeus{--w7br:url(#ak-esc-br);--w7bc:url(#ak-esc-br);--whm:url(#ak-esc-hm)}`
    + `${H} .w[transform*="scale(-"] .ak-rig.ak-hippeus{--w7br:url(#ak-esc-br-m);--w7bc:url(#ak-esc-br-m);--whm:url(#ak-esc-hm-m)}`;
  R.css(css);

  const rnd = (seed, k) => { // ziarno strażnika k z ziarna króla (mieszanie jak w murmur3: wariant zależy od wszystkich bitów)
    let h = Math.imul((seed >>> 0) ^ Math.imul(k, 0x9e3779b1), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  };

  // Lalka eskorty z figure() silnika: bez .rig (pierwszy .rig to król), slot ładunku pod inną klasą, faza względem króla.
  function guard(figure, o, { kind, tier, seed, cls, banner = '' }) {
    let s = figure({
      color: o.color, vendor: o.vendor, model: o.model, effort: o.effort,
      kind, hero: kind === 'hoplite', tier, seed, escort: true, banner: false, boat: false, cls,
    });
    if (!s) return '';
    const off = R.seedVars(seed).d; // własna faza: straż nie idzie w nogę z królem ani ze sobą
    s = s.replace('<g class="rig ak-rig ', '<g class="ak-rig ')
      .replace(/<g class="tool">/g, '<g class="ak-esc-tool">')
      .replace(/--ak-d:[^;"]+;--ak-s:[\d.]+/, `--ak-d:calc(var(--ak-e, 0s) + ${off}s)`);
    if (banner) s = s.replace('<g class="rig-banner ak-std"></g>', `<g class="rig-banner ak-std">${banner}</g>`);
    return s;
  }
  const wrapSlot = (side, scale, body) => (body
    ? `<g class="ak-esc-slot ak-esc-${side}" style="--ak-e:var(--ak-d)"><g transform="scale(${scale})">${body}</g></g>` : '');

  // render dla royal: król (bohater) z dwoma hippeis albo książę (pomocnik) z helotą. null = zwykła postać.
  // o.escort === false (legenda, podglądy bez straży) wyłącza eskortę.
  function escort(o, { figure }) {
    if (o.escort === false || o.escort === true) return null;
    const seed = o.seed >>> 0;
    const hero = o.hero !== false;
    // Król ma własny sztandar zawsze; widać go tylko w rejsie (straż czeka na brzegu, a sztandar stoi w gnieździe na rufie
    // łodzi króla jak u innych). Poza rejsem sztandar niesie i wbija hippeus A (reguła .ak-royal-king niżej).
    const king = figure({ ...o, escort: false, banner: true });
    if (!king) return null;
    // Faza i tempo króla idą na owijkę (eskorta liczy od nich swoją fazę); król je dziedziczy.
    const m = king.match(/--ak-d:([^;"]+);--ak-s:([\d.]+)/);
    const vars = m ? `--ak-d:${m[1]};--ak-s:${m[2]}` : '';
    const body = m ? king.replace(m[0], '') .replace('style=";', 'style="') : king;
    if (hero) {
      let banner = '';
      try {
        banner = R.banner?.({ color: o.color, vendor: o.vendor, model: o.model, effort: o.effort, tier: 'royal', hero: true, tall: true }) || '';
      } catch (e) { banner = ''; }
      const a = guard(figure, o, { kind: 'hoplite', tier: 'modest', seed: rnd(seed, 1), cls: 'ak-hippeus ak-esc-std', banner });
      const b = guard(figure, o, { kind: 'hoplite', tier: 'modest', seed: rnd(seed, 2), cls: 'ak-hippeus' });
      return `<g class="ak-royal ak-royal-king" style="${vars}">${wrapSlot('a', SCALE.hippeus, a)}${body}${wrapSlot('b', SCALE.hippeus, b)}</g>`;
    }
    const h = guard(figure, o, { kind: 'peltast', tier: 'poor', seed: rnd(seed, 3), cls: 'ak-helot' });
    return `<g class="ak-royal ak-royal-prince" style="${vars}">${wrapSlot('a', SCALE.helot, h)}${body}</g>`;
  }

  R.escort = escort;
  R.escortGeo = { SCALE, SPOTS, POLE };
})();
