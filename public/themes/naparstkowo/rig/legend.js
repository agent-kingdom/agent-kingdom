'use strict';
// Naparstkowo: dane legendy postaci (NapRig.legend → figure.legend(), core/legend.js; spec §E). Statusy według modelu,
// wycinki postaci, opisy i stanowiska za postacią. Na mapie kozioł, sztalugę, stojak, biurko z pudełka zapałek i wagę
// rysują miejsca (places/*.js), a klipy trafiają w nie w pikselach mapy względem stóp skrzata. Tu rysujemy te same bryły
// tym samym zestawem miejsc (NapKit), w tym samym punkcie stanowiska (pole +0,32; −0,36 od stóp, CONTRACT §4.2), i całość
// dzielimy przez skalę projektanta 1,45: narzędzie z klipu trafia w legendzie tam, gdzie na mapie.
//
// Części miejsca, które klip rysuje sam (manekin w Przymierzalni, belka wagi w Pasmanterii, handoff z view.js), na mapie
// przejmuje rola stanowiska (data-role). Legenda nie daje ról (data-role ukryłby część miejsca na mapie), więc korzysta
// z wariantu: gdy klip obsługuje data-v="form" / data-v="scale", karta dostaje ten wariant i stanowisko bez tej części;
// gdy nie, stanowisko rysuje część samo (statycznie), a postać gra klip bez roli.
//
// Słownik motywów dostawców (spec §D: „legenda tłumaczy, który motyw oznacza którego dostawcę”) rdzeń legendy wyświetla
// tylko jako ogólną notkę o fladze, więc tuż po otwarciu panelu dopisujemy pod nią własny wiersz z próbkami ściegów
// (bez liter w rysunku; nazwy dostawców są zwykłym tekstem interfejsu).
(() => {
  const R = window.NapRig;
  const D = window.NpDraw;
  if (!R || !D) return;
  const SCOPE = R.SCOPE || 'html:is([data-theme="naparstkowo"], [data-theme-base~="naparstkowo"])';

  const K = (R.K && R.K.hero) || 1.45; // skala projektanta na mapie (px mapy na u)
  const G = [0.32, -0.36]; // punkt stanowiska w polach siatki od stóp (CONTRACT §4.2: [21,76; −0,64] px)
  const isEn = () => window.KISI18n?.lang === 'en';
  const r2 = (v) => Math.round(v * 100) / 100;

  // Zestaw rysunkowy miejsc w układzie stóp skrzata (pole 0,0 = stopy). Gdy go nie ma (strona bez miejsc), stanowisk brak.
  const kitOf = () => {
    const NK = window.NapKit;
    const A = window.Art;
    if (!NK || typeof NK.kit !== 'function' || !A || typeof A.iso !== 'function') return null;
    try { return { k: NK.kit(0, 0, A), C: NK.C, A }; } catch (e) { return null; }
  };
  // Rysunek w px mapy → u postaci; gradienty zestawu (nap-kit-*) raz na kartę, ta sama treść co na mapie.
  const inU = (inner) => `<g class="np-lg-stage" transform="scale(${r2(1 / K * 1000) / 1000})">${inner}</g>`;
  const defs = () => window.NapKit?.DEFS || '';

  // Czy jakiś klip czynności act obsługuje wariant v (data-v na korzeniu lalki): wtedy klip sam rysuje część miejsca.
  const routed = (act, v) => {
    try {
      for (const sels of R.routes.values()) for (const s of sels) if (s.includes(`act-${act}`) && s.includes(`data-v="${v}"`)) return true;
    } catch (e) { /* bez tras: brak wariantu */ }
    return false;
  };

  // ---------- stanowiska (te same bryły co places/*.js, uproszczone o efekty pracy) ----------
  // Szwalnia: kozioł z obitym siedziskiem i rządem mosiężnych pinezek; przednia krawędź obicia to punkt W [13,0; −17,0] px.
  function trestle() {
    const T = kitOf();
    if (!T) return '';
    const { k, C } = T;
    const { P, seg } = k;
    const [gx, gy] = G;
    const fab = '#c98f8f';
    let t = k.ao(gx, gy, 16, 6, 0.3);
    for (const d of [-0.15, 0.15]) {
      const top = P(gx + d, gy, 10);
      t += seg(P(gx + d, gy - 0.12), top, C.walnutS, 1.4) + seg(P(gx + d, gy + 0.12), top, C.walnut, 1.4);
    }
    t += seg(P(gx - 0.17, gy, 10), P(gx + 0.17, gy, 10), C.walnutL, 2);
    t += k.box(gx - 0.2, gy - 0.18, 0.4, 0.36, 2, C.walnutL, 10, { lw: 0.6, iw: 0.3 });
    t += k.slab(gx - 0.19, gy - 0.17, 0.38, 0.34, 4.5, fab, 12, 0.1, { lw: 0.8, iw: 0.4, ink: C.ink });
    for (let i = 0; i < 5; i++) {
      for (const [x, y] of [P(gx - 0.16 + i * 0.08, gy + 0.17, 13.6), P(gx + 0.19, gy - 0.14 + i * 0.07, 13.6)]) {
        t += `<circle cx="${r2(x)}" cy="${r2(y)}" r=".9" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".3"/>`;
      }
    }
    // pudełko pinezek obok kozła
    t += k.box(gx + 0.22, gy + 0.12, 0.12, 0.1, 3, C.card, 0, { lw: 0.4 });
    return defs() + inU(t);
  }

  // Przymierzalnia: manekin krawiecki (NpDraw.mannequin), stopa [23,68; −0,32] px, skala 1,35 jak w places/drill.js.
  // Tylko gdy klip nie rysuje go sam w wariancie „form”.
  function form() {
    if (routed('drill', 'form') || typeof D.mannequin !== 'function') return '';
    return `<ellipse cx="${r2(23.68 / K)}" cy="0" rx="${r2(9 / K)}" ry="${r2(2.6 / K)}" fill="rgba(70,50,80,.18)"/>`
      + inU(`<g transform="translate(23.68,-0.32) scale(1.35)">${D.mannequin('#a9b496')}</g>`);
  }

  // Pracownia: sztaluga z tablicą zwróconą do rysującego (płaszczyzna jak w C.12: lewy górny róg [8,64; −47,6] px)
  // i szkicem pokoju z fotelem; paleta i kubek z ołówkami u stóp.
  function easel() {
    const T = kitOf();
    if (!T) return '';
    const { k, C } = T;
    const { P, seg } = k;
    const [gx, gy] = G;
    const W = 26;
    const H = 22;
    let b = `<rect x="-1.5" y="-1.5" width="${W + 3}" height="${H + 3}" rx="1" fill="${C.walnut}"/><rect x="0" y="0" width="${W}" height="${H}" fill="${C.paper}" stroke="${C.line}" stroke-width=".5"/>`;
    b += `<path d="M2,18 L24,18 M2,18 L6,6 L20,6 L24,18" fill="none" stroke="${C.line}" stroke-width=".55"/><path d="M13,0 V5" stroke="${C.line}" stroke-width=".5"/><path d="M10,8 Q13,4 16,8 Z" fill="#f48270" stroke="${C.line}" stroke-width=".5"/>`;
    b += `<path d="M17,16 h5 v-4 h-5 Z" fill="none" stroke="${C.line}" stroke-width=".5"/><path d="M2,20 h22" stroke="#a9b496" stroke-width="2.2" stroke-opacity=".5"/>`;
    let s = k.ao(gx, gy, 14, 5, 0.28);
    const [x, y] = P(gx, gy);
    s += seg([x - 8, y + 2], [x - 1, y - 43], C.walnut, 1.7) + seg([x + 7, y + 2], [x + 1, y - 43], C.walnutL, 1.7) + seg([x + 1, y + 4], [x, y - 30], C.walnutS, 1.4);
    s += seg([x - 6, y - 12], [x + 6, y - 12], C.walnutS, 1.6);
    s += k.onL(gy + 0.05, gx - 0.36, 42, b);
    s += k.onT(gx + 0.12, gy + 0.05, 0.6, `<path d="M0,0 C6,-3 14,-1 14,4 C14,9 6,10 3,8 C1,7 2,5 0,5 C-2,5 -2,1 0,0 Z" fill="${C.walnutL}" stroke="${C.line}" stroke-width=".45"/><circle cx="5" cy="1.4" r="1.2" fill="#f48270"/><circle cx="9" cy="2" r="1.2" fill="#7f549e"/><circle cx="10.4" cy="5.4" r="1.2" fill="#a9b496"/><circle cx="6" cy="6" r="1.1" fill="#d1a031"/>`);
    return defs() + inU(s);
  }

  // Biblioteka Wzorników: stojak z otwartym wzornikiem (dwie strony po cztery próbki), strony od −25,4 do −9,6 px.
  function stand() {
    const T = kitOf();
    if (!T) return '';
    const { k, C } = T;
    const { P, seg } = k;
    const SW = ['#e9ddc6', '#d9a9a0', '#4a4f6a', '#7d5c7a', '#a9b496', '#e6d8bf', '#c98f8f', '#8c7a9a'];
    const [x, y] = P(G[0], G[1]);
    let t = k.ao(G[0], G[1], 8, 3, 0.3);
    t += seg([x - 5, y + 1], [x - 1, y - 20], C.walnutS, 1.3) + seg([x + 4, y + 1.5], [x + 1, y - 20], C.walnut, 1.3) + seg([x + 1, y + 2], [x, y - 14], C.walnutS, 1.1);
    const page = (sx) => `<g transform="translate(${r2(x)},${r2(y - 21)}) skewY(${-14 * sx})"><rect x="${sx < 0 ? -11 : 0}" y="-1" width="11" height="13" rx="1" fill="${C.paper}" stroke="${C.line}" stroke-width=".5"/>`
      + [0, 1, 2, 3].map((i) => `<rect x="${(sx < 0 ? -10 : 1) + (i % 2) * 5}" y="${0.5 + Math.floor(i / 2) * 6}" width="4.2" height="5" fill="${SW[(i + (sx < 0 ? 1 : 4)) % SW.length]}"/>`).join('') + '</g>';
    t += page(-1) + page(1) + `<path d="M${r2(x)},${r2(y - 22)} V${r2(y - 9)}" stroke="${C.line}" stroke-width=".6"/>`;
    return defs() + inU(t);
  }

  // Pisarnia: biurko z pudełka zapałek (15 px) z draską, uchyloną szufladką i otwartym notesem w linie
  // (początek notesu O = [19,52; −21,12] px, ten sam co w klipie scribe).
  function desk() {
    const T = kitOf();
    if (!T) return '';
    const { k, C, A } = T;
    const { P } = k;
    const [gx, gy] = G;
    let t = k.ao(gx, gy, 16, 6, 0.3);
    t += k.box(gx - 0.24, gy - 0.17, 0.48, 0.34, 15, C.kraft, 0, { lw: 0.9, iw: 0.4, ink: C.ink });
    t += A.poly(k.fR(gx + 0.24, gy - 0.15, gy + 0.15, 4, 11), '#8a5a3a') + A.poly(k.fL(gy + 0.17, gx - 0.22, gx + 0.22, 1.5, 4.5), A.shade(C.kraft, -0.3));
    t += k.onT(gx - 0.2, gy - 0.13, 15.2, `<path d="M0,0 L8,-0.6 L8,10.4 L0,11 Z" fill="${C.paper}" stroke="${C.line2}" stroke-width=".45"/><path d="M8,-0.6 L16,0 L16,11 L8,10.4 Z" fill="${C.paperS}" stroke="${C.line2}" stroke-width=".45"/>`
      + [2.5, 4.5, 6.5, 8.5].map((yy) => `<path d="M1,${yy} H7 M9,${yy} H15" stroke="#b9c6cf" stroke-width=".35"/>`).join('') + `<path d="M8,-0.6 V10.4" stroke="${C.line}" stroke-width=".5"/>`);
    t += k.button(P(gx - 0.12, gy + 0.08, 15.4), 1.6, C.coral);
    return defs() + inU(t);
  }

  // Pasmanteria: mosiężna waga, oś belki B = [21,76; −27,64] px. Słupek z podstawką zawsze; belkę z szalkami tylko wtedy,
  // gdy klip nie rysuje jej sam (wariant „scale”).
  function scale() {
    const T = kitOf();
    if (!T) return '';
    const { k, C } = T;
    const [gx, gy] = G;
    const [bx, by] = k.P(gx, gy);
    let t = k.ao(gx, gy, 14, 5, 0.3) + k.cyl(gx, gy, 0.22, 3, C.walnut, 0, { lw: 0.7 }) + k.cyl(gx, gy, 0.12, 2, C.brass, 3, { lw: 0.5 });
    t += `<path d="M${r2(bx)},${r2(by - 5)} V${r2(by - 26)}" stroke="${C.brassS}" stroke-width="2.2"/><path d="M${r2(bx + 0.5)},${r2(by - 5)} V${r2(by - 25)}" stroke="${C.brassL}" stroke-width=".6"/>`;
    if (!routed('treasury', 'scale')) {
      const pan = (dx) => `<path d="M${dx},0 L${dx - 4},12 M${dx},0 L${dx + 4},12" stroke="${C.brassS}" stroke-width=".5"/>`
        + `<path d="M${dx - 6},12 Q${dx},16.5 ${dx + 6},12 Z" fill="url(#nap-kit-brass)" stroke="${C.brassD}" stroke-width=".5"/>`
        + `<ellipse cx="${dx}" cy="12" rx="6" ry="1.6" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".4"/>`
        + `<circle cx="${dx - 1.8}" cy="10.8" r="1.6" fill="${dx < 0 ? C.coral : C.violet}"/><circle cx="${dx + 1.6}" cy="11" r="1.5" fill="${dx < 0 ? '#e6d8bf' : C.rasp}"/>`;
      t += `<g transform="translate(${r2(bx)},${r2(by - 27)})"><path d="M-12,0 H12" stroke="${C.brassS}" stroke-width="1.8" stroke-linecap="round"/><circle r="1.8" fill="${C.brassL}" stroke="${C.brassD}" stroke-width=".5"/>${pan(-11)}${pan(11)}</g>`;
    }
    return defs() + inU(t);
  }

  const STAGE = { forge: trestle, drill: form, painter: easel, archive: stand, scribe: desk, treasury: scale };

  // ---------- motywy dostawców (wiersz pod notką o fladze) ----------
  const VENDOR = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', antigravity: 'Antigravity', grok: 'Grok', deepseek: 'DeepSeek', mistral: 'Mistral', llama: 'Llama', qwen: 'Qwen' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Próbka w barwie pierwszej drużyny stylu, ząbkowany brzeg z prawej i u dołu jak na fladze, motyw kremową nicią.
  function swatch(key, team) {
    const cloth = `M-3.6,-3.6 L3.6,-3.6 L${D.L(D.pinked([3.6, -3.6], [3.6, 3.6], 1.2, -0.6))} L${D.L(D.pinked([3.6, 3.6], [-3.6, 3.6], 1.2, -0.6))} Z`;
    const dark = D.shade(team, -0.42);
    return `<svg class="np-lg-sw" viewBox="-4.6 -4.6 9.2 9.2" aria-hidden="true"><path d="${cloth}" fill="${team}" stroke="${dark}" stroke-width=".5" stroke-linejoin="round"/>`
      + `${R.flagMotif(key, 2.3, 0.4)}</svg>`;
  }
  function motifRow() {
    const list = R.FLAG_MOTIFS;
    if (!Array.isArray(list) || typeof R.flagMotif !== 'function') return '';
    const en = isEn();
    const team = window.KISThemes?.resolve?.()?.team?.[0] || D.TEAM0 || '#2563eb';
    const items = list.map((m) => {
      const who = VENDOR[m.key] || (en ? 'other vendor' : 'inny dostawca');
      const what = m.key === 'other' ? (en ? 'cross stitch' : 'krzyżyki') : (en ? m.en : m.pl);
      return `<span class="np-lg-mo">${swatch(m.key, team)}<span><b>${esc(who)}</b> ${esc(what)}</span></span>`;
    }).join('');
    return `<li class="np-lg-motifs"><b>${en ? 'Vendor emblem on the banner swatch (embroidered stitch):' : 'Znak dostawcy na próbce flagi (wyszyty ścieg):'}</b><span class="np-lg-mos">${items}</span></li>`;
  }
  // Rdzeń wywołuje figure.legend() tuż przed wpisaniem panelu, synchronicznie; mikrozadanie trafia więc w gotowy panel.
  function appendMotifs() {
    const run = () => {
      const panel = document.getElementById('legendPanel');
      const notes = panel?.querySelector('.lg-notes');
      if (!notes || notes.querySelector('.np-lg-motifs')) return;
      const row = motifRow();
      if (row) notes.insertAdjacentHTML('beforeend', row);
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else Promise.resolve().then(run);
  }

  // Stałe reguły panelu legendy (tylko w tym stylu): flaga wbita nie zasłania stanowisk w kartach czynności (jak
  // .rig-banner w style.css), wiersz motywów na całą szerokość.
  if (typeof document !== 'undefined' && document.head && !document.getElementById('np-legend-css')) {
    const st = document.createElement('style');
    st.id = 'np-legend-css';
    st.textContent = `${SCOPE} .lg-fig.lg-work .np-banner{display:none}`
      + `${SCOPE} .lg-notes .np-lg-motifs{grid-column:1/-1}`
      + `${SCOPE} .np-lg-mos{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px}`
      + `${SCOPE} .np-lg-mo{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}`
      + `${SCOPE} .np-lg-sw{width:22px;height:22px;flex:none}`;
    document.head.append(st);
  }

  R.legend = () => {
    appendMotifs();
    const en = isEn();
    // Bez palankinu (rig/palanquin.js) dostojnik idzie pieszo w częściach royal: wtedy zwykły wycinek postaci.
    const litter = typeof R.palanquin === 'function';
    const variants = { site: [0, 1] };
    if (routed('drill', 'form')) variants.drill = ['form'];
    if (routed('treasury', 'scale')) variants.treasury = ['scale'];
    return {
      // Od najwyższego statusu. Wzorem jest model Claude, a pozostałe modele legenda bierze z modelInfo.
      tiers: [
        { tier: 'royal', act: 'walk', model: 'claude-fable-5-1', look: en ? 'carried on a pincushion slung on knitting needles by four helpers in cream aprons, under a doily parasol; at work steps down and directs while one bearer does the job' : 'niosą go na poduszce na szpilki, na drutach do dziergania, czterech pomocników w kremowych fartuchach; nad nim parasol z serwetki; przy pracy wysiada i kieruje, a robotę robi jeden z tragarzy' },
        { tier: 'rich', act: 'stand', model: 'claude-opus-5-5', look: en ? 'polished thimble with a team-colour band, velvet waistcoat with mother-of-pearl buttons, tape-measure scarf, swatch edged in gold thread' : 'polerowany naparstek z paskiem w barwie drużyny, kamizelka z guzikami z masy perłowej, szal z centymetra, próbka obszyta złotą nicią' },
        { tier: 'modest', act: 'stand', model: 'claude-sonnet-5-5', look: en ? 'brass thimble, linen apron, felt booties, pinked swatch with tacking' : 'mosiężny naparstek, lniany fartuch, filcowe buciki, ząbkowana próbka z fastrygą' },
        { tier: 'poor', act: 'stand', model: 'claude-haiku-5-5', look: en ? 'dented tin thimble, patched apron, string for a belt, woollen socks, frayed swatch' : 'blaszany, wgnieciony naparstek, łatany fartuch, sznurek zamiast paska, wełniane skarpety, postrzępiona próbka' },
      ],
      // Wycinki [x, y, szerokość, wysokość] w u postaci (flaga wbita: x −8,5, główka szpilki ok. 58 u nad ziemią).
      views: {
        royal: litter ? [-48, -74, 96, 80] : [-17, -67, 38, 72],
        rich: [-17, -67, 38, 72], modest: [-17, -67, 38, 72], poor: [-17, -67, 38, 72],
        // peleryna sięga ok. 15 u za stopy, więc wycinki czynności zaczynają się od x −16
        walk: [-16, -62, 38, 67],
        forge: [-16, -46, 44, 50], drill: [-16, -50, 44, 54], painter: [-16, -50, 42, 54], archive: [-16, -46, 44, 50],
        scribe: [-16, -46, 44, 50], treasury: [-16, -48, 44, 52], harbor: [-16, -46, 40, 50], sail: [-26, -48, 56, 58],
        palace: [-16, -46, 36, 50], camp: [-44, -22, 60, 28], site0: [-16, -46, 44, 50], site1: [-16, -46, 44, 50],
      },
      variants,
      // Opisy tam, gdzie słowa z mapy nie mówią, co widać na postaci (tylko po polsku; po angielsku słowa czynności).
      where: {
        forge: 'Wbija pinezki w obicie w Szwalni',
        drill: 'Wpina szpilki w manekin w Przymierzalni',
        treasury: 'Waży guziki w Pasmanterii',
        painter: 'Szkicuje fotel w Pracowni',
        archive: 'Kartkuje wzornik tkanin w Bibliotece Wzorników',
        scribe: 'Pisze w notesie na pudełku zapałek w Pisarni',
        site: 'Na budowie mierzy centymetrem, upina wykrój, kreśli kredą, podważa guzik',
        palace: 'Klęczy z kartą wyboru przed Fotelem Klienta',
      },
      stage: (act) => {
        try { return STAGE[act]?.() || ''; } catch (e) { console.error('[NapRig] legenda: stanowisko', act, e); return ''; }
      },
      prune: '.np-rp, .np-rs',
    };
  };
})();
