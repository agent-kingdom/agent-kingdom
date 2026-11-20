'use strict';
// Ateny: dane legendy postaci (core/legend.js): statusy, wycinki postaci i stanowiska. Na mapie kowadło, wazę, worek i stół
// rysują miejsca (places/*.js), a klipy trafiają w nie w pikselach mapy, więc w legendzie te same punkty pracy dzielimy
// przez skalę bohatera 1,45 i stawiamy prosty odpowiednik stanowiska za postacią.
(() => {
  const R = window.AtRig;
  if (!R) return;

  const K = 1.45; // skala bohatera na mapie
  const WOOD = '<linearGradient id="at-lg-wood" x1="0" x2="1"><stop offset="0" stop-color="#4a2e16"/><stop offset=".6" stop-color="#8b5a2b"/><stop offset="1" stop-color="#5e3d1f"/></linearGradient>';
  const CLAY = '<linearGradient id="at-lg-clay" x1="0" x2="1"><stop offset="0" stop-color="#8a4a22"/><stop offset=".45" stop-color="#d48a4e"/><stop offset=".8" stop-color="#bb6c3c"/><stop offset="1" stop-color="#7a3f1f"/></linearGradient>';
  const BAG = '<linearGradient id="at-lg-bag" x1="0" x2="1"><stop offset="0" stop-color="#4b2c15"/><stop offset=".34" stop-color="#76492a"/><stop offset=".7" stop-color="#a0683c"/><stop offset="1" stop-color="#5e3a1e"/></linearGradient>';
  const shadow = (x, rx) => `<ellipse cx="${x}" cy=".4" rx="${rx}" ry="1.5" fill="rgba(30,20,12,.28)"/>`;

  // Kowadło z pniakiem (malowane, parts/props): wierzch roboty w punkcie AT z clips/forge.js.
  function anvil() {
    const p = window.AT_RIG_PARTS?.props?.anvil;
    if (!p) return '';
    const px = window.AT_RIG_PARTS.px;
    const [x, y] = [21.76 / K, -15.6 / K];
    const s = -y / -p.tip[1];
    const href = `${window.KISBoot?.root || '/'}themes/ateny/rig/${p.f}`;
    return shadow(x, 6)
      + `<image href="${href}" x="${x - p.tip[0] * s - (p.ax / px) * s}" y="${-(p.ay / px) * s}" width="${(p.w / px) * s}" height="${(p.h / px) * s}"/>`;
  }

  // Krater na stojaku: brzusiec tam, gdzie klip prowadzi pędzel (21 do 25 px przed stopami, 27 do 36 px nad ziemią).
  const vase = () => `<defs>${WOOD}${CLAY}</defs>${shadow(18.6, 5.5)}<g transform="translate(18.6,0)">`
    + '<path d="M-3.4,0 L3.4,0 L2.9,-1.2 L-2.9,-1.2 Z" fill="#5e3d1f"/>'
    + '<rect x="-1.3" y="-15.6" width="2.6" height="14.5" fill="url(#at-lg-wood)" stroke="#3e2812" stroke-width=".16"/>'
    + '<path d="M-3.9,-28.4 L3.9,-28.4 C3.9,-27.5 2.9,-27.4 2.9,-26.6 C2.9,-25.9 3.6,-25.8 3.9,-25.2 C6,-23.6 5.9,-20 3.6,-18 C2.6,-17.2 1.4,-17 1.1,-16.6 L2.3,-15.6 L-2.3,-15.6 L-1.1,-16.6 C-1.4,-17 -2.6,-17.2 -3.6,-18 C-5.9,-20 -6,-23.6 -3.9,-25.2 C-3.6,-25.8 -2.9,-25.9 -2.9,-26.6 C-2.9,-27.4 -3.9,-27.5 -3.9,-28.4 Z" fill="url(#at-lg-clay)" stroke="#5a3018" stroke-width=".18"/>'
    + '<path d="M-3.9,-28.4 L3.9,-28.4 C3.9,-27.5 2.9,-27.4 2.9,-26.6 C2.9,-25.9 3.6,-25.8 3.9,-25.2 L-3.9,-25.2 C-3.6,-25.8 -2.9,-25.9 -2.9,-26.6 C-2.9,-27.4 -3.9,-27.5 -3.9,-28.4 Z" fill="#1e1712"/>'
    + '<path d="M3.6,-18 C2.6,-17.2 1.4,-17 1.1,-16.6 L2.3,-15.6 L-2.3,-15.6 L-1.1,-16.6 C-1.4,-17 -2.6,-17.2 -3.6,-18 Z" fill="#1e1712"/>'
    + '</g>';

  // Worek na szubienicy: przód 20,3 px przed stopami, trafienie 26 do 31 px nad ziemią (places/drill.js).
  const bag = () => `<defs>${WOOD}${BAG}</defs>${shadow(22, 5)}`
    + '<path d="M23.9,0 L23.9,-36.4 L16.8,-36.4" fill="none" stroke="url(#at-lg-wood)" stroke-width="1.5" stroke-linejoin="round"/>'
    + '<path d="M23.9,-30.8 L19.8,-36.4" fill="none" stroke="#5e3d1f" stroke-width=".8"/>'
    + '<g transform="translate(17.7,-36.2) scale(.69)"><path d="M0,0 V8.8" stroke="#6b5a42" stroke-width=".8"/>'
    + '<path d="M-1.3,8.4 C-2.4,10.6 -5.3,13.4 -5.3,18.8 C-5.3,23.6 -2.9,26.6 0,26.6 C2.9,26.6 5.4,23.6 5.4,18.8 C5.4,13.4 2.4,10.6 1.3,8.4 Z" fill="url(#at-lg-bag)" stroke="#3a2212" stroke-width=".3"/></g>';

  // Wysoki stół z Metroonu: blat 29 px nad ziemią, środek 21,8 px przed stopami (clips/archive.js).
  const table = () => `<defs>${WOOD}</defs>${shadow(15, 8)}`
    + '<path d="M9.4,-19 L9.4,-.4 M20.6,-19 L20.6,-.4 M16,-17.2 L16,.6" stroke="#5e3d1f" stroke-width=".9" stroke-linecap="round"/>'
    + '<path d="M8.4,-20 L14,-22.9 L21.6,-20 L16,-17.1 Z" fill="url(#at-lg-wood)" stroke="#3e2812" stroke-width=".18"/>'
    + '<path d="M8.4,-20 L16,-17.1 L16,-16.4 L8.4,-19.3 Z M16,-17.1 L21.6,-20 L21.6,-19.3 L16,-16.4 Z" fill="#4a2e16"/>';

  const STAGE = { forge: anvil, painter: vase, drill: bag, archive: table };

  R.legend = () => ({
    // Od najwyższego statusu. Wzorem jest model Claude, a pozostałe modele legenda bierze z modelInfo.
    tiers: [
      { tier: 'royal', act: 'walk', model: 'claude-fable-5-1', look: 'niosą go na lektyce; przy pracy wysiada i kieruje, a robotę robią jego tragarze w białych tunikach z barwną czapką i szarfą' },
      { tier: 'rich', act: 'stand', model: 'claude-opus-5-5', look: 'himation ze złotym meandrem, wieniec, złoty grot flagi' },
      { tier: 'modest', act: 'stand', model: 'claude-sonnet-5-5', look: 'prosty strój, skórzany pas, sandały' },
      { tier: 'poor', act: 'stand', model: 'claude-haiku-5-5', look: 'łachmany z łatami, sznurek zamiast pasa, boso' },
    ],
    // Wycinki [x, y, szerokość, wysokość] w jednostkach postaci.
    views: {
      royal: [-52, -66, 100, 72], rich: [-22, -60, 48, 65], modest: [-22, -60, 48, 65], poor: [-22, -60, 48, 65],
      forge: [-13, -49, 40, 53], painter: [-13, -46, 45, 50], archive: [-13, -46, 40, 50], drill: [-13, -46, 42, 50],
      treasury: [-13, -46, 47, 50], sail: [-33, -44, 74, 58], palace: [-14, -54, 46, 58], camp: [-48, -24, 72, 30],
      site0: [-14, -46, 54, 58], site1: [-14, -46, 54, 52],
    },
    // Warianty ruchu na karcie (data-v): dwa z czterech przy budowie, boks przy worku.
    variants: { site: [0, 1], drill: [0] },
    // Opisy tam, gdzie słowa z mapy nie mówią, co widać na postaci.
    where: {
      treasury: 'Waży monety w Mennicy',
      site: 'Na budowie kładzie cegły, kuje kamień, mierzy, podważa blok',
      palace: 'Klęczy z gałązką przed Buleuterionem',
    },
    stage: (act) => STAGE[act]?.() || '',
  });
})();
