'use strict';
// Antyk: wojownicy Sparty (hoplita i peltast) z narzędziami, łodzie zwiadowców, sztandary i flagi drużyn, rekwizyty,
// pomnik na agorze, zapasowe rysunki przyrody i dawne budowle. Dokłada się do rdzenia window.Art (core/art.js),
// razem z gradientami wojowników (W_DEFS, prefiks w-). Przyrodę malowaną nadpisuje themes/antyk/nature.js.
(() => {
  const A = window.Art;
  const { iso, n1, pts, poly, seg, at, shadow, part, shade, box, merlons, faceL, faceR, topQ, boxM, shadowBox, stairs, gableX, gableY, pyramid, column, wheel, fire, smoke } = A;

  // Wysoki drzewiec ze sztandarem drużyny (vexillum) — do placów budowy i warsztatów.
  function standard(gx, gy, z, color, h = 48) {
    const b = iso(gx, gy, z);
    const t = iso(gx, gy, z + h);
    return seg(b, t, '#5a3b1c', 2) + seg([t[0] - 11, t[1] + 2], [t[0] + 11, t[1] + 2], '#5a3b1c', 1.6)
      + at([t[0], t[1] + 2], `<g class="cloth"><path d="M-10,0 L10,0 L10,21 L0,16 L-10,21 Z" fill="${color}" stroke="${shade(color, -0.4)}" stroke-width=".7"/><path d="M-3.6,12 L0,3.5 L3.6,12" fill="none" stroke="#f3e5c4" stroke-width="1.5" stroke-linejoin="round"/></g>`)
      + `<circle cx="${n1(t[0])}" cy="${n1(t[1] - 1.5)}" r="2.3" fill="#c99a45"/>`;
  }

  function flag(gx, gy, z, color, h = 26) {
    const base = iso(gx, gy, z);
    const top = iso(gx, gy, z + h);
    return seg(base, top, '#5a3b1c', 1.5)
      + at(top, `<g class="cloth"><path d="M0,0 C6,-2 11,3 18,1 L18,12 C11,14 6,9 0,11 Z" fill="${color}" stroke="${shade(color, -0.4)}" stroke-width=".6"/><path d="M5.8,8.6 L9,2.6 L12.2,8.6" fill="none" stroke="#f3e5c4" stroke-width="1.3" stroke-linejoin="round"/></g>`);
  }

  // ---------- przyroda ----------
  function olive(gx, gy, k = 1) {
    const [x, y] = iso(gx, gy);
    return shadow([x + 3, y], 12 * k)
      + `<path d="M${n1(x - 2)},${n1(y)} C${n1(x - 1)},${n1(y - 6 * k)} ${n1(x - 3.5)},${n1(y - 9 * k)} ${n1(x - 2)},${n1(y - 14 * k)} L${n1(x + 2)},${n1(y - 14 * k)} C${n1(x + 1)},${n1(y - 8 * k)} ${n1(x + 2.6)},${n1(y - 5 * k)} ${n1(x + 2)},${n1(y)} Z" fill="#6b4c2f"/>`
      + `<circle cx="${n1(x - 6.5 * k)}" cy="${n1(y - 17 * k)}" r="${n1(7.5 * k)}" fill="#6d824a"/>`
      + `<circle cx="${n1(x + 6.5 * k)}" cy="${n1(y - 18 * k)}" r="${n1(7 * k)}" fill="#7b9156"/>`
      + `<circle cx="${n1(x)}" cy="${n1(y - 23 * k)}" r="${n1(8.5 * k)}" fill="#8aa163"/>`
      + `<circle cx="${n1(x - 3 * k)}" cy="${n1(y - 26.5 * k)}" r="${n1(3.6 * k)}" fill="#a2b97a" opacity=".75"/>`;
  }

  function cypress(gx, gy, k = 1) {
    const [x, y] = iso(gx, gy);
    const H = 48 * k;
    const W = 7.5 * k;
    return shadow([x + 4, y], 9 * k)
      + `<rect x="${n1(x - 1.3)}" y="${n1(y - 5)}" width="2.6" height="5" fill="#5a3d22"/>`
      + `<path d="M${n1(x)},${n1(y - H)} C${n1(x + W)},${n1(y - H * 0.62)} ${n1(x + W)},${n1(y - H * 0.14)} ${n1(x)},${n1(y - 3)} C${n1(x - W)},${n1(y - H * 0.14)} ${n1(x - W)},${n1(y - H * 0.62)} ${n1(x)},${n1(y - H)} Z" fill="#2c4b2e"/>`
      + `<path d="M${n1(x)},${n1(y - H)} C${n1(x - W)},${n1(y - H * 0.62)} ${n1(x - W)},${n1(y - H * 0.14)} ${n1(x - 1)},${n1(y - 4)} C${n1(x - W * 0.25)},${n1(y - H * 0.3)} ${n1(x - W * 0.25)},${n1(y - H * 0.7)} ${n1(x)},${n1(y - H)} Z" fill="#3e6a40"/>`;
  }

  function rock(gx, gy, k = 1) {
    const [x, y] = iso(gx, gy);
    return poly([[x - 9 * k, y], [x - 5 * k, y - 8 * k], [x + 2 * k, y - 10 * k], [x + 9 * k, y - 3 * k], [x + 7 * k, y + 1]], '#a19785')
      + poly([[x + 2 * k, y - 10 * k], [x + 9 * k, y - 3 * k], [x + 7 * k, y + 1], [x + 1 * k, y + 1]], '#867c6c');
  }

  function bush(gx, gy, k = 1) {
    const [x, y] = iso(gx, gy);
    return shadow([x, y], 8 * k) + `<circle cx="${n1(x - 3 * k)}" cy="${n1(y - 4 * k)}" r="${n1(5 * k)}" fill="#6f8549"/><circle cx="${n1(x + 3 * k)}" cy="${n1(y - 5 * k)}" r="${n1(5.5 * k)}" fill="#7f965a"/>`;
  }

  function mountain([x, y], w, h, lean = 0) {
    const px = x + lean * w;
    return poly([[x - w, y], [px, y - h], [px + w * 0.15, y]], '#857b67')
      + poly([[px, y - h], [x + w, y], [px + w * 0.15, y]], '#a39981')
      + poly([[px, y - h], [px - w * 0.22, y - h * 0.72], [px + w * 0.05, y - h * 0.8], [px + w * 0.25, y - h * 0.7]], '#c4bba6')
      + poly([[x - w, y], [x - w * 0.55, y - h * 0.22], [x + w * 0.5, y - h * 0.2], [x + w, y]], '#7d8a55', ' opacity=".85"');
  }

  // ---------- wojownik ----------
  // live — żywi wojownicy (gradienty materiałów z A.DEFS), marble — płaskorzeźby, bronze — posągi z patyną.
  const PALETTES = {
    live: { skin: '#d8a676', bronze: '#c99a45', bronzeD: '#8a6125', red: '#a3241f', redD: '#761611', leather: '#7b5634', dark: '#3d2716' },
    marble: { skin: '#ece6da', bronze: '#e4ddcf', bronzeD: '#bfb6a4', red: '#ddd6c6', redD: '#cfc7b6', leather: '#d6cfbf', dark: '#bdb4a2' },
    bronze: { skin: '#6f927c', bronze: '#5f836d', bronzeD: '#2e4337', red: '#587c66', redD: '#4a6b58', leather: '#55786a', dark: '#2c3f33' },
  };
  // Obrys części żywego wojownika (ciemniejszy ton materiału) — kontur jak w malowanych duszkach.
  const OUTLINE = { sk: '#7a4526', br: '#56390f', rd: '#4a0c08', rk: '#2e0605', lt: '#3a2513', tn: '#5c2a12', hm: '#4f340d' };

  const TOOLS = {
    spear: '<line x1=".3" y1="-26" x2=".3" y2="21" stroke="#6b4a2a" stroke-width="1.3"/><path d="M-.4,21 L1,21 L.3,24.2 Z" fill="#8a6125"/><path d="M.3,-32 C1.5,-30 1.9,-27.6 1.3,-25.5 L-.7,-25.5 C-1.3,-27.6 -.9,-30 .3,-32 Z" fill="url(#w-tip)" stroke="#56390f" stroke-width=".35"/>',
    thrust: '<line x1=".3" y1="-4" x2=".3" y2="30" stroke="#6b4a2a" stroke-width="1.3"/><path d="M.3,36 C1.5,34 1.9,31.6 1.3,29.5 L-.7,29.5 C-1.3,31.6 -.9,34 .3,36 Z" fill="url(#w-tip)" stroke="#56390f" stroke-width=".35"/>',
    hammer: '<line x1="0" y1="8" x2="0" y2="16.5" stroke="#6b4a2a" stroke-width="1.7"/><rect x="-3.6" y="14.6" width="7.2" height="4" rx=".8" fill="#4b4b52"/>',
    scroll: '<rect x="-4.6" y="7.4" width="9.2" height="4.8" fill="#efe1bd" stroke="#8a6b3c" stroke-width=".6"/><circle cx="-4.6" cy="9.8" r="1.7" fill="#d4bb86"/><circle cx="4.6" cy="9.8" r="1.7" fill="#d4bb86"/>',
    tablet: '<rect x="-3.2" y="7" width="6.6" height="8.4" rx=".8" fill="#8a5a2c"/><rect x="-2.4" y="7.8" width="5" height="6.8" fill="#d6ad57"/><line x1="4" y1="5.6" x2="1.2" y2="12" stroke="#2a1a0c" stroke-width=".9"/>',
    brush: '<line x1="0" y1="7.5" x2="0" y2="18.5" stroke="#7a5230" stroke-width="1.1"/><circle cx="0" cy="19.2" r="1.5" class="paint"/>',
    amphora: '<path d="M-2.2,8 L2.2,8 L1.6,10 Q4.8,13 3.5,18 Q2.4,21.6 0,22 Q-2.4,21.6 -3.5,18 Q-4.8,13 -1.6,10 Z" fill="#b5602f" stroke="#6e3417" stroke-width=".6"/><path d="M-3.1,14.2 L3.1,14.2" stroke="#2a1a0c" stroke-width=".9"/>',
    crate: '<rect x="-5.5" y="7.5" width="11" height="8.5" fill="#a8763f" stroke="#5c3a17" stroke-width=".8"/><path d="M-5.5,7.5 L5.5,16 M5.5,7.5 L-5.5,16" stroke="#5c3a17" stroke-width=".6"/>',
    sealed: '<rect x="-4.6" y="6" width="9.2" height="5" fill="#efe1bd" stroke="#8a6b3c" stroke-width=".6"/><circle cx="0" cy="13.2" r="2.6" fill="#b3201c"/>',
    none: '',
  };

  // Sztandar na plecach: wódz niesie vexillum, peltast proporczyk. Kolor = kolor drużyny (zadania),
  // na nim tylko lekkie fałdy (w-fd), żeby barwa została mocna i czytelna na całej mapie.
  function backBanner(color, hero) {
    if (!color) return '';
    const cloth = 'M-6.4,0 L6.4,0 L6.4,13.5 L0,10.4 L-6.4,13.5 Z';
    return hero
      ? `<g class="std"><line x1="-3.6" y1="-13" x2="-3.6" y2="-54" stroke="#5a3b1c" stroke-width="1.4"/><line x1="-10.5" y1="-52" x2="3.3" y2="-52" stroke="#5a3b1c" stroke-width="1.2"/><g transform="translate(-3.6,-52)"><g class="cloth"><path d="${cloth}" fill="${color}" stroke="${shade(color, -0.42)}" stroke-width=".6"/><path d="${cloth}" fill="url(#w-fd)"/><path d="M-2.3,7.6 L0,2.4 L2.3,7.6" fill="none" stroke="#f3e5c4" stroke-width="1"/></g></g><circle cx="-3.6" cy="-54.4" r="1.5" fill="url(#w-tip)" stroke="#56390f" stroke-width=".3"/></g>`
      : `<g class="std"><line x1="-3" y1="-13" x2="-3" y2="-44" stroke="#5a3b1c" stroke-width="1.2"/><g transform="translate(-3,-44)"><g class="cloth"><path d="M0,0 L12,3.6 L0,7.6 Z" fill="${color}" stroke="${shade(color, -0.42)}" stroke-width=".5"/><path d="M0,0 L12,3.6 L0,7.6 Z" fill="url(#w-fd)"/></g></g></g>`;
  }

  // Łódź zwiadowcy (sieć i przeglądarka): tył pod postacią, burta przed nią.
  const boatBack = (color) => `<g class="boatb"><ellipse class="ripple" cx="0" cy="4" rx="25" ry="5.5" fill="rgba(235,247,252,.35)"/><path d="M-19,-7 L19,-7 L17,-4 L-17,-4 Z" fill="#3f2712"/><rect x="-3" y="-9" width="6" height="2.5" fill="${color}" opacity=".9"/></g>`;
  const boatFront = (color) => `<g class="boatf"><path d="M-20,-7 L20,-7 Q18,3 8,5.5 L-10,5.5 Q-19,3 -20,-7 Z" fill="#7a4e28" stroke="#4a2e14" stroke-width="1"/><path d="M-20,-7 L20,-7 L19.2,-4.2 L-19.4,-4.2 Z" fill="${color}"/><path d="M-12,-1 L12,-1" stroke="#5c3a1c" stroke-width=".8"/><path d="M20,-7 Q25,-10 24,-14.5" fill="none" stroke="#4a2e14" stroke-width="1.8" stroke-linecap="round"/><g transform="translate(5,-6)"><g class="oar"><line x1="0" y1="0" x2="-15" y2="14" stroke="#6b4a2a" stroke-width="1.6"/><path d="M-15,14 L-19,18 L-16,19 Z" fill="#6b4a2a"/></g></g></g>`;

  // Żywy wojownik malowany jak duszek z Settlers/Anno: każda część ma gradient materiału (cień po lewej,
  // światło i odblask po prawej) i ciemniejszy obrys. Gradienty są w A.DEFS (raz dla wszystkich duszków);
  // postać odbitą w lewo (scale(-k,k)) style.css przełącza na wersje „-m”, więc światło dalej pada z prawej.
  function warrior({ shield = '#a3241f', kind = 'hero', palette = 'live', tool = '', banner = null, zzz = false } = {}) {
    const P = PALETTES[palette];
    const hero = kind === 'hero';
    const live = palette === 'live';
    const statue = palette === 'bronze';
    // Wypełnienie części: na żywo gradient materiału z obrysem; posąg z brązu — patyna oświetlona z góry; płaskorzeźba — płasko.
    const m = (k, flat) => (live ? ` class="w${k}" fill="url(#w-${k})" stroke="${OUTLINE[k]}" stroke-width=".42"`
      : statue ? ` fill="url(#w-vgv)" stroke="#22332a" stroke-width=".35"` : ` fill="${flat}"`);
    const team = /^#[0-9a-f]{6}$/i.test(shield) ? shield : '#a3241f';
    // Grzebień hełmu w kolorze drużyny (u posągów w kolorze materiału).
    const crest = live ? team : P.red;
    const shieldFill = statue ? 'url(#w-vgr)' : shield;
    const leg = (x, cls) => `<g transform="translate(${x},-11)"><g class="leg ${cls}">`
      + `<rect x="-1.5" y="0" width="3" height="11" rx="1.3"${m('sk', P.skin)}/>`
      // Wódz: nagolennik z brązu z kolanem; peltast: owijki ze skóry.
      + (hero ? `<path d="M-1.9,3.3 Q0,2.3 1.9,3.3 L1.65,9.4 L-1.65,9.4 Z"${m('br', P.bronze)}/>` : `<path d="M-1.75,6 L1.75,6 L1.9,9.7 L-1.9,9.7 Z"${m('lt', P.leather)}/>`)
      + `<rect x="-2.2" y="9.7" width="4.6" height="1.7" rx=".8" fill="${P.dark}"/></g></g>`;
    const pelta = 'M-10.5,-21.5 Q-4.8,-16.5 .8,-21.5 Q0,-10.2 -4.8,-9.6 Q-9.6,-10.2 -10.5,-21.5 Z';
    // Tarcza: barwa drużyny, kopulasty połysk (w-dm) i obręcz z brązu (w-rim) ciemna od cienia, jasna od słońca.
    const shieldSvg = hero
      ? `<circle cx="-4.6" cy="-17" r="7.8" fill="${shieldFill}"${live ? ' class="wrm" stroke="url(#w-rim)"' : ` stroke="${statue ? 'url(#w-vgv)' : P.bronze}"`} stroke-width="1.8"/>`
        + (live ? '<circle class="wdm" cx="-4.6" cy="-17" r="6.9" fill="url(#w-dm)" stroke="rgba(40,14,4,.4)" stroke-width=".45"/>' : '')
        + `<path d="M-7.3,-13.3 L-4.6,-20.7 L-1.9,-13.3" fill="none" stroke="${statue ? '#a9c0a4' : '#f3e5c4'}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`
      : `<path d="${pelta}" fill="${shieldFill}" stroke="${statue ? '#22332a' : live ? '#5a3b1c' : P.leather}" stroke-width="${live ? 1 : 1.2}"/>`
        + (live ? `<path class="wdm" d="${pelta}" fill="url(#w-dm)"/><path d="M-9.6,-20.5 Q-4.8,-15.6 0,-20.5" fill="none" stroke="#b98a3c" stroke-width=".6" opacity=".9"/>` : '');
    const head = hero
      ? `<circle cx=".8" cy="-26.6" r="4"${m('sk', P.skin)}/>`
        + `<path d="M-3.4,-26.6 C-3.6,-31.8 4.8,-32.6 5.3,-27.3 L5.3,-23.4 L3.3,-23 L3.3,-25.8 L1.1,-25.8 L-.6,-22.3 L-3.4,-23.2 Z"${m('hm', P.bronze)}/>`
        + (live ? '<path d="M1.6,-25.2 H2.9" stroke="#2a1608" stroke-width=".75" stroke-linecap="round"/>' : '')
        + `<path d="M-5.4,-29.4 C-3.4,-36.4 5.4,-36.6 7,-30 C3.6,-32.8 -1.8,-32.9 -5.4,-29.4 Z" fill="${crest}"${live ? ` stroke="${shade(crest, -0.5)}" stroke-width=".42"` : ''}/>`
        + (live ? `<path d="M-5.4,-29.4 C-3.4,-36.4 5.4,-36.6 7,-30 C3.6,-32.8 -1.8,-32.9 -5.4,-29.4 Z" fill="url(#w-cr)"/><path d="M-3.3,-31.4 L-3.9,-33.1 M-.9,-32.5 L-1.2,-34.6 M1.7,-32.7 L1.8,-34.9 M4.2,-31.9 L4.7,-33.9" stroke="${shade(crest, -0.38)}" stroke-width=".4" opacity=".75"/>` : '')
      : `<circle cx=".8" cy="-26.4" r="3.8"${m('sk', P.skin)}/>`
        + (live ? '<circle cx="3.2" cy="-26.1" r=".5" fill="#2a1608"/>' : '')
        // Peltast: filcowy pilos (stożkowa czapka) zamiast hełmu z grzebieniem.
        + `<path d="M-3.3,-27 C-3.3,-30.2 -1.3,-32.4 1,-32.8 C3.1,-32.3 4.9,-30.2 4.9,-27 Z"${m('lt', P.leather)}/>`;
    const torso = hero
      // Pancerz mięśniowy: pierś, linia brzucha, rozszerzony dół.
      ? `<path d="M-5.2,-22.7 C-2,-23.7 2,-23.7 5.2,-22.7 C5.7,-19.8 5.2,-17.2 4.4,-15.4 C4.2,-14.4 4.6,-13.1 5.5,-11.6 L-5.5,-11.6 C-4.6,-13.1 -4.2,-14.4 -4.4,-15.4 C-5.2,-17.2 -5.7,-19.8 -5.2,-22.7 Z"${m('br', P.bronze)}/>`
        + `<path d="M-3.6,-18.5 Q-1.8,-16.9 0,-18.3 Q1.8,-16.9 3.6,-18.5 M0,-18 V-13.7 M-2.6,-15.4 Q0,-14.6 2.6,-15.4" fill="none" stroke="${P.bronzeD}" stroke-width=".55" opacity=".8"/>`
      // Peltast: tunika (eksomis) z fałdami i pasem.
      : `<rect x="-4.6" y="-22.2" width="9.2" height="10.8" rx="3"${m('tn', live ? '#b9663a' : P.bronze)}/>`
        + (live ? '<path d="M-1.7,-21 L-2.2,-15.8 M1.7,-20.8 L1.9,-15.8 M-2.2,-13.8 L-2.7,-11.8 M1.6,-13.8 L2,-11.8" stroke="rgba(70,28,8,.45)" stroke-width=".45"/>' : '')
        + `<rect x="-4.55" y="-15.6" width="9.1" height="1.4" rx=".4" fill="${P.dark}"/>`;
    // Naramiennik pancerza nad ramieniem (zakrywa staw, gdy ramię się obraca).
    const pauldron = hero ? `<path d="M2.3,-23.3 Q4.7,-24.2 6.1,-21.7 L5.5,-19.9 Q4,-21.1 2.4,-20.7 Z"${m('br', P.bronze)}/>` : '';
    return `<ellipse class="shadow" cx="0" cy="0" rx="9" ry="3.4" fill="rgba(30,20,8,.32)"/>`
      + `<g class="fig">${backBanner(banner, hero)}<g class="shield">${shieldSvg}</g>`
      + `<path d="M-2.8,-23 C-8.4,-16 -8.6,-8 -7.4,-1.5 L.6,-2.5 C-.2,-10 .2,-17 1.2,-23 Z"${m('rk', P.redD)}/>`
      + (live ? '<path d="M-4.3,-18.6 C-6.1,-13 -6.3,-7.2 -5.5,-2.4 M-1.9,-17.2 C-2.6,-11.6 -2.6,-6.6 -2.2,-2.6" fill="none" stroke="rgba(28,3,2,.45)" stroke-width=".5"/>' : '')
      + leg(-2, 'l') + leg(2.2, 'r')
      + `<path d="M-5.6,-12.8 L5.6,-12.8 L7,-7.2 L-7,-7.2 Z"${m('rd', P.red)}/>`
      + (live ? '<path d="M-3.3,-12.4 L-4.1,-7.6 M-1,-12.4 L-1.3,-7.6 M1.3,-12.4 L1.5,-7.6 M3.6,-12.4 L4.3,-7.6" stroke="rgba(45,5,3,.42)" stroke-width=".45"/>' : '')
      + torso
      + `<g class="head">${head}</g>`
      + `<g transform="translate(4,-21)"><g class="arm"><rect x="-1.4" y="-.5" width="2.8" height="9.5" rx="1.4"${m('sk', P.skin)}/><g class="tool">${tool}</g>${live ? `<circle cx="0" cy="8.3" r="1.35"${m('sk', P.skin)}/>` : ''}</g></g>`
      + pauldron
      + '</g>'
      // „zzz” nad leżącym w obozie (widoczne tylko w pozie odpoczynku).
      + (zzz ? '<g class="zzz"><text x="-27" y="-12">z</text><text x="-20" y="-21">z</text><text x="-12" y="-31">Z</text></g>' : '');
  }

  // ---------- rekwizyty ----------
  function amphora(gx, gy, k = 1, c = '#b5602f') {
    const p = iso(gx, gy);
    return shadow(p, 5 * k) + at(p, `<g transform="scale(${k})"><path d="M-2.6,-17 L2.6,-17 L2,-15 Q5.8,-11 4.4,-5 Q3,-.5 0,0 Q-3,-.5 -4.4,-5 Q-5.8,-11 -2,-15 Z" fill="${c}" stroke="${shade(c, -0.45)}" stroke-width=".6"/><path d="M-2.4,-15.5 Q-5.4,-15 -4.4,-11.5 M2.4,-15.5 Q5.4,-15 4.4,-11.5" fill="none" stroke="${shade(c, -0.45)}" stroke-width="1"/><path d="M-4.6,-9.5 L4.6,-9.5" stroke="#2a1a0c" stroke-width="1.2"/></g>`);
  }

  function crate(gx, gy, s = 0.42) {
    return box(gx - s / 2, gy - s / 2, s, s, 12, '#a8763f') + seg(iso(gx - s / 2, gy + s / 2, 0), iso(gx + s / 2, gy + s / 2, 12), '#6b4520', 0.8);
  }

  function anvil(gx, gy) {
    const [x, y] = iso(gx, gy);
    return shadow([x, y], 9)
      + `<path d="M${n1(x - 4.5)},${n1(y)} L${n1(x - 3.4)},${n1(y - 8)} L${n1(x + 3.4)},${n1(y - 8)} L${n1(x + 4.5)},${n1(y)} Z" fill="#6b4a2a"/>`
      + `<path d="M${n1(x - 6)},${n1(y - 8)} L${n1(x + 5)},${n1(y - 8)} L${n1(x + 4)},${n1(y - 11)} L${n1(x + 10)},${n1(y - 13.5)} L${n1(x + 3.5)},${n1(y - 14.5)} L${n1(x - 6.5)},${n1(y - 14.5)} L${n1(x - 5)},${n1(y - 11)} Z" fill="#45464e"/>`
      + `<path d="M${n1(x - 6.5)},${n1(y - 14.5)} L${n1(x + 3.5)},${n1(y - 14.5)} L${n1(x + 10)},${n1(y - 13.5)}" fill="none" stroke="#7c7f88" stroke-width="1"/>`
      + at([x, y - 16], '<g class="sparks"><circle class="spark" r="1.1"/><circle class="spark s2" r=".9"/><circle class="spark s3" r="1"/><circle class="spark s4" r=".8"/></g>');
  }

  function dummy(gx, gy) {
    const [x, y] = iso(gx, gy);
    return shadow([x, y], 7)
      + seg([x, y], [x, y - 27], '#6b4a2a', 2.6)
      + seg([x - 9, y - 19], [x + 9, y - 19], '#6b4a2a', 2.2)
      + `<rect x="${n1(x - 5.5)}" y="${n1(y - 24)}" width="11" height="13" rx="3" fill="#b89a5e" stroke="#7d6334" stroke-width=".7"/>`
      + `<ellipse cx="${n1(x)}" cy="${n1(y - 30)}" rx="4.6" ry="5.2" fill="#cdb27a" stroke="#8a6b3c" stroke-width=".7"/>`
      + `<circle cx="${n1(x)}" cy="${n1(y - 18)}" r="2" fill="none" stroke="#9b2a1f" stroke-width="1"/>`;
  }

  function rack(gx, gy) {
    const [x, y] = iso(gx, gy);
    let s = shadow([x, y], 10) + seg([x - 9, y], [x - 9, y - 20], '#6b4a2a', 2) + seg([x + 9, y], [x + 9, y - 20], '#6b4a2a', 2) + seg([x - 11, y - 16], [x + 11, y - 16], '#6b4a2a', 2);
    for (const k of [-6, -1, 4]) s += seg([x + k, y - 1], [x + k + 4, y - 34], '#7a5532', 1.2) + poly([[x + k + 4, y - 38], [x + k + 5.6, y - 33], [x + k + 2.6, y - 33.4]], '#c99a45');
    return s + `<circle cx="${n1(x + 12)}" cy="${n1(y - 8)}" r="6.5" fill="#a3241f" stroke="#c99a45" stroke-width="1.5"/>`;
  }

  function tent(gx, gy, w, d, c) {
    const h = 28;
    const r1 = iso(gx, gy + d / 2, h);
    const r2 = iso(gx + w, gy + d / 2, h);
    const mid = iso(gx + w, gy + d / 2, 0);
    return shadow(iso(gx + w / 2, gy + d / 2), 30, 12)
      + poly([iso(gx, gy), iso(gx + w, gy), r2, r1], shade(c, 0.06))
      + poly([iso(gx, gy + d), iso(gx + w, gy + d), r2, r1], shade(c, -0.16))
      + poly([iso(gx + w, gy), iso(gx + w, gy + d), r2], shade(c, -0.04))
      + poly([[mid[0] - 3, mid[1] + 1], [mid[0] + 5, mid[1] - 3], [r2[0] + 1, r2[1] + 9]], '#3a2414')
      + seg(iso(gx, gy + d * 0.8, h * 0.4), iso(gx + w, gy + d * 0.8, h * 0.4), shade(c, -0.4), 1.6)
      + seg(r2, [r2[0], r2[1] - 8], '#5a3b1c', 1.2);
  }

  function campfire(gx, gy) {
    const [x, y] = iso(gx, gy);
    let s = '';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      s += `<ellipse cx="${n1(x + Math.cos(a) * 11)}" cy="${n1(y + Math.sin(a) * 5.5)}" rx="3" ry="2.2" fill="${i % 2 ? '#8d8473' : '#a39a88'}"/>`;
    }
    s += seg([x - 7, y + 1], [x + 7, y - 3], '#5a3b1c', 3) + seg([x - 6, y - 3], [x + 6, y + 1], '#6b4626', 3);
    return s + fire([x, y - 1], 1.15) + smoke([x, y - 22]);
  }

  function log(gx, gy) {
    const [x, y] = iso(gx, gy);
    return shadow([x, y + 1], 10) + `<rect x="${n1(x - 10)}" y="${n1(y - 5)}" width="20" height="6" rx="3" fill="#7a5230"/><ellipse cx="${n1(x + 10)}" cy="${n1(y - 2)}" rx="2" ry="3" fill="#c79a62"/>`;
  }

  const PAINTINGS = [
    // hełm koryncki
    '<rect x="-9" y="-31" width="18" height="15" fill="#e9dcbc"/><path d="M-5,-18 C-6,-27 5,-29 6,-21 L6,-18 L3,-18 L3,-21 L0,-21 L-2,-18 Z" fill="#c99a45"/><path d="M-6,-24 C-4,-31 6,-31 7,-25" fill="none" stroke="#a3241f" stroke-width="2.2"/>',
    // pejzaż
    '<rect x="-9" y="-31" width="18" height="15" fill="#9cc6d8"/><path d="M-9,-20 L-4,-25 L0,-21 L4,-26 L9,-21 L9,-16 L-9,-16 Z" fill="#7d8a55"/><circle cx="5" cy="-28" r="2.2" fill="#f2c14e"/>',
    // makieta interfejsu
    '<rect x="-9" y="-31" width="18" height="15" fill="#f1ead8"/><rect x="-7.5" y="-29.5" width="15" height="2.6" fill="#3b6f9a"/><rect x="-7.5" y="-25.6" width="5" height="8" fill="#d6c7a2"/><rect x="-1.6" y="-25.6" width="9" height="2" fill="#b98c4a"/><rect x="-1.6" y="-22.4" width="7" height="2" fill="#b98c4a"/><rect x="-1.6" y="-19.2" width="5" height="1.6" fill="#a3241f"/>',
  ];

  function easel(gx, gy, i = 0) {
    const [x, y] = iso(gx, gy);
    return shadow([x, y], 9)
      + seg([x - 7, y], [x - 1, y - 36], '#7a5230', 1.6) + seg([x + 7, y], [x + 1, y - 36], '#7a5230', 1.6) + seg([x + 1, y - 3], [x, y - 34], '#6b4626', 1.3)
      + seg([x - 9, y - 15], [x + 9, y - 15], '#6b4626', 1.6)
      + at([x, y], `${PAINTINGS[i % PAINTINGS.length]}<rect x="-9" y="-31" width="18" height="15" fill="none" stroke="#5a3b1c" stroke-width="1"/>`)
      + `<circle cx="${n1(x + 11)}" cy="${n1(y - 2)}" r="2.4" fill="#a3241f"/><circle cx="${n1(x + 14)}" cy="${n1(y)}" r="2.2" fill="#3b6f9a"/>`;
  }

  function brazier(gx, gy, z = 0) {
    const b = iso(gx, gy, z);
    const t = iso(gx, gy, z + 15);
    return seg(b, t, '#4b3a2a', 2.2) + `<ellipse cx="${n1(t[0])}" cy="${n1(t[1])}" rx="6.5" ry="2.8" fill="#8a6125"/>` + fire([t[0], t[1] - 1], 0.8);
  }

  // ---------- warsztaty ----------
  // Każda funkcja zwraca listę obiektów { d: głębokość do sortowania, s: SVG }.
  const LOCATION_ART = {
    palace({ x0, y0 }) {
      const M = '#e6dbc3';
      let s = box(x0, y0, 4, 4, 9, '#b4a382') + box(x0 + 1.3, y0 + 4, 1.4, 0.45, 5, '#b4a382') + box(x0 + 4, y0 + 1.3, 0.45, 1.4, 5, '#b4a382');
      s += box(x0 + 0.45, y0 + 0.45, 3.1, 3.1, 38, M, 9);
      for (const t of [0.6, 1.95]) {
        const X = x0 + 3.55;
        const Y0 = y0 + 0.45 + t;
        const Y1 = Y0 + 0.55;
        s += poly([iso(X, Y0, 44), iso(X, Y1, 44), iso(X, Y1, 18), iso(X, (Y0 + Y1) / 2, 23), iso(X, Y0, 18)], '#8f1a17');
        s += `<polyline points="${pts([iso(X, Y0 + 0.14, 27), iso(X, (Y0 + Y1) / 2, 39), iso(X, Y1 - 0.14, 27)])}" fill="none" stroke="#d9b25d" stroke-width="1.6"/>`;
        const Yf = y0 + 3.55;
        const X0 = x0 + 0.45 + t;
        const X1 = X0 + 0.55;
        s += poly([iso(X0, Yf, 44), iso(X1, Yf, 44), iso(X1, Yf, 18), iso((X0 + X1) / 2, Yf, 23), iso(X0, Yf, 18)], '#8f1a17');
        s += `<polyline points="${pts([iso(X0 + 0.14, Yf, 27), iso((X0 + X1) / 2, Yf, 39), iso(X1 - 0.14, Yf, 27)])}" fill="none" stroke="#d9b25d" stroke-width="1.6"/>`;
      }
      const cols = [];
      for (let i = 0; i < 5; i++) cols.push([x0 + 3.85, y0 + 0.5 + i * 0.75]);
      for (let i = 0; i < 4; i++) cols.push([x0 + 0.5 + i * 0.75, y0 + 3.85]);
      s += cols.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([gx, gy]) => column(gx, gy, 9, 38, 0.1)).join('');
      s += box(x0 + 0.3, y0 + 0.3, 3.75, 3.75, 6, '#d9ccb0', 47);
      s += gableY(x0 + 0.3, y0 + 0.3, 3.75, 3.75, 53, 26, '#a64b2a', M);
      s += flag(x0 + 2.17, y0 + 0.2, 79, '#9e1f1f', 26);
      return [
        { d: x0 + y0 + 4, s },
        { d: x0 + 4.4 + y0 + 0.3, s: brazier(x0 + 4.4, y0 + 0.3) },
        { d: x0 + 0.3 + y0 + 4.4, s: brazier(x0 + 0.3, y0 + 4.4) },
      ];
    },

    archive({ x0, y0 }) {
      const M = '#e8dfcb';
      let s = box(x0, y0, 3, 3, 4, '#b3a383') + box(x0 + 0.25, y0 + 0.25, 2.2, 2.5, 30, M, 4);
      s += poly([iso(x0 + 2.45, y0 + 0.55, 27), iso(x0 + 2.45, y0 + 2.45, 27), iso(x0 + 2.45, y0 + 2.45, 7), iso(x0 + 2.45, y0 + 0.55, 7)], '#5a3d22');
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 6; k++) {
          const [x, y] = iso(x0 + 2.45, y0 + 0.72 + k * 0.3, 11 + r * 6.5);
          s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="1.9" fill="${(k + r) % 3 ? '#efe1bd' : '#d8c08c'}"/>`;
        }
      }
      s += [0.45, 1.15, 1.85, 2.55].map((t) => column(x0 + 2.82, y0 + t, 4, 30, 0.085)).join('');
      s += gableX(x0 + 0.15, y0 + 0.15, 2.85, 2.7, 34, 16, '#b4633b', M);
      return [{ d: x0 + y0 + 3, s }];
    },

    treasury({ x0, y0, amphorae }) {
      let s = box(x0, y0, 3, 3, 4, '#a39478') + box(x0 + 0.3, y0 + 0.3, 2.4, 2.4, 32, '#cfb88d', 4);
      for (const z of [14, 24]) s += seg(iso(x0 + 0.3, y0 + 2.7, z), iso(x0 + 2.7, y0 + 2.7, z), '#a8946c', 0.8) + seg(iso(x0 + 2.7, y0 + 0.3, z), iso(x0 + 2.7, y0 + 2.7, z), '#b8a47c', 0.8);
      s += poly([iso(x0 + 1.1, y0 + 2.7, 4), iso(x0 + 1.9, y0 + 2.7, 4), iso(x0 + 1.9, y0 + 2.7, 23), iso(x0 + 1.5, y0 + 2.7, 27), iso(x0 + 1.1, y0 + 2.7, 23)], '#8a6125');
      s += seg(iso(x0 + 1.5, y0 + 2.7, 4), iso(x0 + 1.5, y0 + 2.7, 26), '#5e3f12', 0.8);
      s += pyramid(x0 + 0.2, y0 + 0.2, 2.6, 2.6, 36, 15, '#9c4a2c');
      return [{ d: x0 + y0 + 3, s }, ...amphorae.map(([gx, gy], i) => ({ d: gx + gy, s: amphora(gx, gy, 1.1, i % 2 ? '#b5602f' : '#9a4e2a') }))];
    },

    forge(L) {
      const { x0, y0 } = L;
      const W = '#948674';
      let s = box(x0, y0, 3, 3, 3, '#7d7262') + box(x0 + 0.2, y0 + 0.2, 2.6, 2.6, 26, W, 3);
      s += poly([iso(x0 + 2.8, y0 + 0.9, 3), iso(x0 + 2.8, y0 + 2.1, 3), iso(x0 + 2.8, y0 + 2.1, 15), iso(x0 + 2.8, y0 + 1.5, 21), iso(x0 + 2.8, y0 + 0.9, 15)], '#2b1a10');
      s += poly([iso(x0 + 2.8, y0 + 1.05, 4), iso(x0 + 2.8, y0 + 1.95, 4), iso(x0 + 2.8, y0 + 1.95, 13), iso(x0 + 2.8, y0 + 1.5, 18), iso(x0 + 2.8, y0 + 1.05, 13)], 'url(#gGlow)', ' class="glow"');
      s += poly([iso(x0 + 0.8, y0 + 2.8, 3), iso(x0 + 1.6, y0 + 2.8, 3), iso(x0 + 1.6, y0 + 2.8, 20), iso(x0 + 0.8, y0 + 2.8, 20)], '#4a3020');
      s += gableX(x0 + 0.05, y0 + 0.05, 2.9, 2.9, 29, 15, '#5d4a3b', W);
      s += box(x0 + 0.45, y0 + 0.45, 0.55, 0.55, 64, '#7a6d5d') + smoke(iso(x0 + 0.72, y0 + 0.72, 68));
      s += box(x0 + 3.05, y0 + 0.1, 0.35, 0.7, 10, '#6b4a2a');
      return [{ d: x0 + y0 + 3, s }, ...L.anvils.map(([gx, gy]) => ({ d: gx + gy, s: anvil(gx, gy) }))];
    },

    tower({ x0, y0 }) {
      const S = '#c2b18d';
      let s = box(x0, y0, 2, 2, 104, S);
      for (const z of [38, 72]) {
        s += poly([iso(x0 + 0.9, y0 + 2, z), iso(x0 + 1.1, y0 + 2, z), iso(x0 + 1.1, y0 + 2, z + 12), iso(x0 + 0.9, y0 + 2, z + 12)], '#3a2a1a');
        s += poly([iso(x0 + 2, y0 + 0.9, z), iso(x0 + 2, y0 + 1.1, z), iso(x0 + 2, y0 + 1.1, z + 12), iso(x0 + 2, y0 + 0.9, z + 12)], '#3a2a1a');
      }
      s += poly([iso(x0 + 0.65, y0 + 2, 0), iso(x0 + 1.35, y0 + 2, 0), iso(x0 + 1.35, y0 + 2, 18), iso(x0 + 1, y0 + 2, 23), iso(x0 + 0.65, y0 + 2, 18)], '#4a3020');
      s += merlons(x0, y0, 2, 2, 104, S, 3) + flag(x0 + 0.2, y0 + 0.2, 110, '#9e1f1f', 30);
      return [{ d: x0 + y0 + 2, s }];
    },

    scribe({ x0, y0 }) {
      const M = '#e3d9c4';
      let s = box(x0, y0, 3, 3, 4, '#b3a383') + box(x0 + 0.1, y0 + 0.1, 2.8, 0.3, 28, M, 4) + box(x0 + 0.1, y0 + 0.4, 0.3, 2.5, 28, M, 4);
      s += poly([iso(x0 + 0.6, y0 + 0.4, 25), iso(x0 + 2.6, y0 + 0.4, 25), iso(x0 + 2.6, y0 + 0.4, 9), iso(x0 + 0.6, y0 + 0.4, 9)], '#6b4626');
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 7; k++) {
          const [x, y] = iso(x0 + 0.75 + k * 0.27, y0 + 0.4, 12 + r * 5);
          s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="1.7" fill="${(k + r) % 3 ? '#efe1bd' : '#d4bb86'}"/>`;
        }
      }
      s += box(x0 + 1.1, y0 + 1.2, 0.9, 0.45, 10, '#7a5230', 4) + box(x0 + 1.25, y0 + 1.3, 0.5, 0.25, 1, '#efe1bd', 14);
      const cols = [];
      for (let i = 0; i < 4; i++) cols.push([x0 + 2.8, y0 + 0.45 + i * 0.75]);
      for (let i = 0; i < 3; i++) cols.push([x0 + 0.45 + i * 0.75, y0 + 2.8]);
      s += cols.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([gx, gy]) => column(gx, gy, 4, 28, 0.08)).join('');
      s += box(x0, y0, 3, 3, 4, '#d9cfb8', 32) + gableX(x0 + 0.05, y0 + 0.05, 2.9, 2.9, 36, 12, '#a8573a', M);
      return [{ d: x0 + y0 + 3, s }];
    },

    harbor({ x0, y0 }) {
      let s = box(x0, y0, 2, 2, 22, '#9c7447') + poly([iso(x0 + 0.6, y0 + 2, 0), iso(x0 + 1.3, y0 + 2, 0), iso(x0 + 1.3, y0 + 2, 15), iso(x0 + 0.6, y0 + 2, 15)], '#4a3020');
      s += gableX(x0 - 0.05, y0 - 0.05, 2.1, 2.1, 22, 13, '#7a4a2a', '#9c7447');
      const ship = trireme(25.9, 30.1, 8.75, -2, 14, 1, '#9e1f1f');
      return [
        { d: x0 + y0 + 2, s },
        { d: 24.4 + 6.3, s: crate(24.4, 6.3) + crate(24.85, 6.1) },
        { d: 30.6, s: amphora(24.3, 6.85, 1, '#9a4e2a') },
        { d: 28 + 8.75 + 0.6, s: `<g class="bob">${ship}</g>` },
      ];
    },

    drill(L) {
      return [
        ...L.dummies.map(([gx, gy]) => ({ d: gx + gy, s: dummy(gx, gy) })),
        { d: L.rack[0] + L.rack[1], s: rack(L.rack[0], L.rack[1]) },
      ];
    },

    camp(L) {
      const [fx, fy] = L.fire;
      return [
        { d: 23.7 + 25.6, s: tent(23, 25, 1.4, 1.15, '#e2d2ab') },
        { d: 25.9 + 25.5, s: tent(25.2, 24.9, 1.4, 1.15, '#9e2b25') },
        { d: fx + fy, s: campfire(fx, fy) },
        { d: 24.3 + 27.9, s: log(24.3, 27.9) },
        { d: 26.2 + 27.0, s: log(26.2, 27.0) },
      ];
    },

    painter(L) {
      const [hx, hy] = [14, 27];
      let s = box(hx, hy, 1.8, 1.8, 22, '#d9c7a0') + poly([iso(hx + 1.8, hy + 0.5, 6), iso(hx + 1.8, hy + 1.3, 6), iso(hx + 1.8, hy + 1.3, 15), iso(hx + 1.8, hy + 0.5, 15)], '#3b6f9a');
      s += gableX(hx - 0.05, hy - 0.05, 1.9, 1.9, 22, 11, '#a8573a', '#d9c7a0');
      const awn = [iso(hx + 1.8, hy + 1.85, 20), iso(hx + 3.0, hy + 1.85, 14), iso(hx + 3.0, hy + 3.0, 14), iso(hx + 1.8, hy + 3.0, 20)];
      return [
        { d: hx + hy + 1.8, s },
        { d: hx + hy + 4.5, s: seg(iso(hx + 3.0, hy + 3.0), awn[2], '#6b4626', 1.6) + seg(iso(hx + 3.0, hy + 1.85), awn[1], '#6b4626', 1.6) + poly(awn, '#c9b58a') + seg(awn[1], awn[2], '#a3241f', 2.2) },
        ...L.easels.map(([gx, gy], i) => ({ d: gx + gy, s: easel(gx, gy, i) })),
      ];
    },
  };

  // ---------- pomnik na agorze ----------
  // Gładki kształt kończyny wzdłuż łamanej pts o szerokościach ws (krzywe Catmulla-Roma, zaokrąglone końce).
  function tube(pts, ws) {
    const L = [];
    const R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const ny = (b[0] - a[0]) / l;
      L.push([p[0] + (nx * ws[i]) / 2, p[1] + (ny * ws[i]) / 2]);
      R.push([p[0] - (nx * ws[i]) / 2, p[1] - (ny * ws[i]) / 2]);
    });
    const f = (q) => `${n1(q[0])},${n1(q[1])}`;
    const curve = (q) => {
      let d = '';
      for (let i = 0; i < q.length - 1; i++) {
        const p0 = q[Math.max(0, i - 1)];
        const p1 = q[i];
        const p2 = q[i + 1];
        const p3 = q[Math.min(q.length - 1, i + 2)];
        d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
      }
      return d;
    };
    // Zaokrąglony koniec: krzywa do drugiego brzegu z punktem kontrolnym za końcem łamanej.
    const cap = (p, q, w, b) => {
      const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      return ` Q${f([p[0] + ((p[0] - q[0]) / l) * w * 0.8, p[1] + ((p[1] - q[1]) / l) * w * 0.8])} ${f(b)}`;
    };
    const n = pts.length - 1;
    return `M${f(L[0])}${curve(L)}${cap(pts[n], pts[n - 1], ws[n], R[n])}${curve(R.slice().reverse())}${cap(pts[0], pts[1], ws[0], L[0])} Z`;
  }

  // Bohater z brązu pokrytego patyną (w duchu posągu Leonidasa): szeroki, pewny rozkrok, włócznia wzniesiona
  // do rzutu, aspis z lambdą na lewym ramieniu, płaszcz rozwiany za plecami. Stopy w (0,0), grzebień ok. 47 w górę.
  function heroStatue() {
    const V = 'url(#w-vg)';
    const VR = 'url(#w-vgr)';
    const ol = ' stroke="#1f2e24" stroke-width=".32" stroke-linejoin="round"';
    const crease = (d, w = 0.3) => `<path d="${d}" fill="none" stroke="#1d2b22" stroke-width="${w}" stroke-linecap="round" opacity=".7"/>`;
    const lit = (d, w = 0.3) => `<path d="${d}" fill="none" stroke="#dbe6cf" stroke-width="${w}" stroke-linecap="round" opacity=".75"/>`;
    const limb = (pts, ws, fill = V) => `<path d="${tube(pts, ws)}" fill="${fill}"${ol}/>`;
    const P2 = (q) => `${n1(q[0])},${n1(q[1])}`;
    // Włócznia: pięść w H, drzewce w górę w prawo.
    const H = [8.4, -44];
    const dir = [0.84, -0.54];
    const along = (t) => [H[0] + dir[0] * t, H[1] + dir[1] * t];
    const nrm = [-dir[1], dir[0]];
    const off = (q, k) => [q[0] + nrm[0] * k, q[1] + nrm[1] * k];
    let s = '';
    // Cień kontaktowy pod stopami.
    s += '<ellipse cx="-.3" cy=".3" rx="9.6" ry="2.1" fill="rgba(20,26,20,.4)"/>';
    // Płaszcz rozwiany w lewo za plecami: widać brzeg obok tarczy i rąbek pod nią.
    s += `<path d="M3,-33.8 C-2,-35.2 -7.4,-34.4 -10.2,-31.2 C-13.6,-27.4 -16.4,-21.2 -17,-14.6 C-15.8,-13.8 -14.8,-15 -13.8,-14 C-12.8,-13.2 -11.8,-14.4 -10.6,-13.4 C-9.6,-12.6 -8.8,-13.8 -7.6,-13.2 C-6.8,-18.8 -5.2,-25.2 -3.2,-29.6 Z" fill="${V}"${ol}/>`;
    s += crease('M-12.6,-25 C-14.4,-21 -15,-17.6 -15.3,-14.6 M-10.4,-23 C-11.4,-19.4 -11.8,-16.4 -12,-13.8 M-8.6,-20 C-9,-17.4 -9.2,-15.4 -9.2,-13.4', 0.28);
    // Nogi w rozkroku: stopy, całe nogi jednym kształtem, potem krawędź nagolennika i blask na goleni.
    s += `<ellipse cx="-6.1" cy="-.9" rx="2.9" ry="1.05" transform="rotate(-8 -6.1 -.9)" fill="${V}"${ol}/>`;
    s += `<ellipse cx="5.7" cy="-.9" rx="2.7" ry="1" transform="rotate(8 5.7 -.9)" fill="${V}"${ol}/>`;
    s += limb([[-2.1, -20.2], [-3, -16], [-3.9, -11.8], [-4.6, -7.4], [-5.1, -1.9]], [5.6, 4.9, 3.7, 3.9, 2.3]);
    s += limb([[2.2, -19.8], [2.9, -15.6], [3.5, -11.4], [3.9, -7], [4.4, -1.9]], [5.4, 4.7, 3.6, 3.8, 2.2]);
    s += crease('M-5.9,-10.4 Q-4.2,-11.4 -2.3,-9.9 M1.9,-9.7 Q3.6,-10.8 5.3,-10', 0.34) + crease('M-4.9,-12.6 Q-4,-13.4 -3,-12.6 M2.7,-12.3 Q3.5,-13.1 4.4,-12.3', 0.24);
    s += lit('M-2.6,-9.4 C-3,-6.6 -3.5,-4.4 -4,-2.4', 0.34) + lit('M5.4,-9.2 C5.6,-6.6 5.6,-4.6 5.5,-2.6', 0.34) + lit('M-.4,-19.4 C-.9,-16.4 -1.6,-14.2 -2.4,-12.6', 0.26) + lit('M4.6,-19 C5,-16.4 5.2,-14.4 5.2,-12.6', 0.3);
    // Rąbek chitonu i dwa rzędy pteryg (pasy skóry), rozchylone na boki.
    s += `<path d="M-5.8,-20.2 L6,-20 L6.2,-18.4 Q5,-17.6 3.8,-18.2 Q2.6,-17.4 1.4,-18 Q.2,-17.2 -1,-17.9 Q-2.2,-17.2 -3.4,-17.9 Q-4.6,-17.4 -5.9,-18.2 Z" fill="${V}"${ol}/>`;
    const tab = (x, y, w, len, lean) => `<path d="M${n1(x)},${n1(y)} L${n1(x + w)},${n1(y)} L${n1(x + w + lean + 0.1)},${n1(y + len - 0.6)} Q${n1(x + w / 2 + lean)},${n1(y + len + 0.4)} ${n1(x + lean - 0.1)},${n1(y + len - 0.6)} Z" fill="${V}"${ol}/>`;
    for (let i = 0; i < 8; i++) s += tab(-6.3 + i * 1.6, -23.4, 1.5, 4.7, (i - 3.5) * 0.2);
    for (let i = 0; i < 7; i++) s += tab(-5.5 + i * 1.6, -24.1, 1.5, 2.9, (i - 3) * 0.14);
    // Pancerz mięśniowy: pierś, linia białą, mięśnie brzucha, rozszerzony dół.
    s += `<path d="M-5.6,-33.2 C-2.2,-34.4 2.6,-34.6 5.8,-33.6 C6.7,-30.8 6.2,-27.6 5.2,-25.6 C5,-24.8 5.7,-24.2 6.6,-23.2 L-6.5,-23.6 C-5.6,-24.4 -5.1,-25.2 -5.3,-26 C-6.2,-28 -6.7,-30.8 -5.6,-33.2 Z" fill="${V}"${ol}/>`;
    s += crease('M-4.6,-29.6 Q-2.4,-28 .1,-29.3 Q2.5,-28 4.9,-29.7', 0.34) + crease('M.1,-29 L.25,-24.4', 0.26) + crease('M-3.3,-26.9 Q.1,-26.1 3.5,-27 M-2.9,-25.2 Q.1,-24.6 3.1,-25.3', 0.24);
    s += lit('M5.2,-32.6 C6,-30.4 5.8,-28.2 5,-26.4', 0.38) + lit('M1.8,-30.6 Q3.2,-30.2 4.2,-30.9', 0.3) + lit('M2.2,-26.4 Q3,-26.2 3.6,-26.6', 0.24);
    // Prawe ramię uniesione nad głowę.
    s += limb([[4.6, -32.4], [6.9, -35.4], [8.7, -38.2], [8.8, -40.8], [8.5, -43.2]], [3.5, 3.1, 2.5, 2.4, 2]);
    s += lit('M6.6,-33.6 C8.2,-35.4 9.6,-37.4 9.8,-40.2', 0.34);
    // Włócznia (za głową): drzewce z blaskiem, grot liściowy i okucie z gołego brązu.
    const B = along(-21);
    const Tb = along(13.5);
    const T = along(17.5);
    const M2 = along(15.7);
    s += `<line x1="${n1(B[0])}" y1="${n1(B[1])}" x2="${n1(Tb[0])}" y2="${n1(Tb[1])}" stroke="#2c3f33" stroke-width="1.05" stroke-linecap="round"/>`;
    s += `<line x1="${n1(off(B, 0.28)[0])}" y1="${n1(off(B, 0.28)[1])}" x2="${n1(off(Tb, 0.28)[0])}" y2="${n1(off(Tb, 0.28)[1])}" stroke="#9fb39a" stroke-width=".3" opacity=".8"/>`;
    s += `<path d="M${P2(T)} Q${P2(off(M2, 1.35))} ${P2(off(Tb, 0.95))} L${P2(along(13))} L${P2(off(Tb, -0.95))} Q${P2(off(M2, -1.35))} ${P2(T)} Z" fill="url(#w-vb)"${ol}/>`;
    s += `<path d="M${P2(off(B, 0.6))} L${P2(along(-24))} L${P2(off(B, -0.6))} Z" fill="url(#w-vb)"${ol}/>`;
    // Szyja i głowa w hełmie korynckim.
    s += limb([[0.4, -33.2], [0.6, -34.6], [0.8, -35.4]], [2.8, 2.6, 2.5]);
    s += `<circle cx="1" cy="-38.2" r="3.9" fill="${VR}"${ol}/>`;
    s += `<path d="M-3.2,-38.2 C-3.4,-43.4 5,-44.2 5.5,-38.9 L5.5,-35 L3.5,-34.6 L3.5,-37.4 L1.3,-37.4 L-.4,-33.9 L-3.2,-34.8 Z" fill="${VR}"${ol}/>`;
    s += crease('M1.8,-36.8 H3.1', 0.5) + crease('M3.5,-37.2 V-34.9', 0.22) + lit('M2.4,-42.3 C3.8,-41.9 4.8,-40.7 5.1,-39.3', 0.36);
    // Grzebień z końskiego włosia osadzony na kopule hełmu, spływa na kark.
    s += `<path d="M4.6,-41.2 C5.6,-44.6 2.6,-47.4 -.6,-47.2 C-4,-47 -6.6,-44.6 -7.4,-41.6 C-7.9,-40 -7.8,-38.6 -7.4,-37.4 C-6.6,-38.8 -5.6,-40.2 -4.4,-41 C-3.6,-41.2 -2.9,-40.9 -2.6,-40.6 C-1.4,-41.9 .4,-42.4 1.2,-42.4 C2.6,-42.3 3.8,-41.9 4.6,-41.2 Z" fill="${V}"${ol}/>`;
    s += crease('M3.8,-42 L4.6,-44.6 M2,-42.5 L2.4,-46.4 M0,-42.5 L-.4,-46.9 M-2,-41.9 L-3,-46.2 M-3.8,-41.2 L-5.4,-44.6 M-5.2,-40.4 L-6.9,-41.6', 0.24);
    s += lit('M5,-42.6 C4.2,-45.6 1.4,-47 -1.6,-46.9', 0.32);
    // Naramiennik nad prawym barkiem i pięść na drzewcu.
    s += `<path d="M2.6,-34.8 Q5.4,-35.8 6.9,-33 L6.2,-31 Q4.5,-32.4 2.8,-32.2 Z" fill="${V}"${ol}/>`;
    s += `<ellipse cx="${n1(H[0])}" cy="${n1(H[1])}" rx="1.5" ry="1.7" fill="${VR}"${ol}/>`;
    s += `<line x1="${n1(along(-1.4)[0])}" y1="${n1(along(-1.4)[1])}" x2="${n1(along(1.4)[0])}" y2="${n1(along(1.4)[1])}" stroke="#2c3f33" stroke-width="1.05"/>`;
    // Lewe ramię i aspis pod kątem: obręcz z gołego brązu, kopuła z patyną, lambda w reliefie.
    s += limb([[-4.8, -32.4], [-6.6, -30.4], [-7.8, -28.4]], [3.5, 3.2, 2.9]);
    s += '<g transform="rotate(-8 -8 -26)">';
    s += '<ellipse cx="-7.6" cy="-25.8" rx="6.9" ry="9.5" fill="#1f2e24"/>';
    s += `<ellipse cx="-8" cy="-26" rx="6.8" ry="9.4" fill="url(#w-vb)"${ol}/>`;
    s += `<ellipse cx="-7.8" cy="-26" rx="5.6" ry="8" fill="${VR}" stroke="#1f2e24" stroke-width=".42"/>`;
    s += '<path d="M-10,-21.4 L-7.8,-30.4 L-5.6,-21.4" fill="none" stroke="#1d2b22" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" transform="translate(-.35,.35)" opacity=".65"/>';
    s += '<path d="M-10,-21.4 L-7.8,-30.4 L-5.6,-21.4" fill="none" stroke="#b9cbb0" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"/>';
    s += lit('M-4.6,-32.4 C-2.4,-29.6 -1.8,-24.6 -2.9,-20.4', 0.42);
    s += '</g>';
    return s;
  }

  function monument(x0, y0) {
    // Cień cokołu na płytach agory (w lewo, jak wszystkie cienie).
    let s = shadowBox(x0 + 0.08, y0 + 0.08, 1.84, 1.84, 44, 0.2);
    // Stopnie z marmuru, profilowana stopa, wysoki trzon z tablicą z brązu, gzyms.
    s += boxM(x0 + 0.08, y0 + 0.08, 1.84, 1.84, 5, '#cbbfa5', 0, 'stone');
    s += boxM(x0 + 0.26, y0 + 0.26, 1.48, 1.48, 5, '#d9ceb6', 5, 'stone');
    s += box(x0 + 0.42, y0 + 0.42, 1.16, 1.16, 4, '#e6ddc8', 10);
    s += boxM(x0 + 0.52, y0 + 0.52, 0.96, 0.96, 24, '#eee7d8', 14, 'stone');
    s += box(x0 + 0.46, y0 + 0.46, 1.08, 1.08, 2, '#e3d9c3', 36) + box(x0 + 0.42, y0 + 0.42, 1.16, 1.16, 3, '#ece4d3', 38);
    // Tablica z napisem na lewej ścianie trzonu i wieniec na prawej.
    const Y = y0 + 1.48;
    s += poly(faceL(Y, x0 + 0.66, x0 + 1.34, 21, 31), '#4e6a58', ' stroke="#2c3f33" stroke-width=".8"');
    for (const z of [28.4, 25.8, 23.4]) s += seg(iso(x0 + 0.76, Y, z), iso(x0 + (z > 27 ? 1.24 : 1.18), Y, z), 'rgba(205,222,196,.7)', 0.9);
    const wc = iso(x0 + 1.48, y0 + 1, 26);
    s += `<g transform="translate(${n1(wc[0])},${n1(wc[1])}) skewY(-26.565)"><ellipse cx="-.5" cy=".5" rx="4.4" ry="5.4" fill="none" stroke="#2c3f33" stroke-width="1.7" stroke-dasharray="1.5 .8" opacity=".6"/><ellipse rx="4.4" ry="5.4" fill="none" stroke="#6f927c" stroke-width="1.5" stroke-dasharray="1.5 .8"/></g>`;
    s += brazier(x0 + 0.2, y0 + 1.8, 5) + brazier(x0 + 1.8, y0 + 0.2, 5);
    // Posąg na szczycie (wypiekany do bitmapy, więc gradienty patyny nic nie kosztują w animacji).
    const p = iso(x0 + 1, y0 + 1, 41);
    // malowany Leonidas z brązu z patyną (img/bld-monument.webp, tylko sam Antyk); bez obrazu wektor heroStatue
    s += A.akSprite?.('monument', [p[0] + 3, p[1] + 2], 120, { ax: 0.47, ay: 0.95 }) || at(p, `<g transform="scale(2)">${heroStatue()}</g>`);
    return s;
  }

  // ---------- budowy ----------
  function trireme(xs, xe, yc, zk, zg, p = 1, sail = '#9e1f1f') {
    const L = xe - xs;
    const n = 14;
    const wG = (t) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(0.999, t * 0.96 + 0.02)), 0.55);
    const wK = (t) => 0.16 * Math.pow(Math.sin(Math.PI * Math.min(0.999, t * 0.96 + 0.02)), 0.6);
    const G1 = [];
    const G2 = [];
    const K = [];
    const B = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const gx = xs + t * L;
      G1.push(iso(gx, yc + wG(t), zg));
      G2.push(iso(gx, yc - wG(t), zg));
      K.push(iso(gx, yc + wK(t), zk));
      B.push(iso(gx, yc + wG(t) * 0.96, zg - 5));
    }
    const xm = xs + L * 0.48;
    let s = part(p, 0.3, poly([...G2, ...G1.slice().reverse()], '#b88a55'));
    s += part(p, 0.85, seg(iso(xm, yc, zg), iso(xm, yc, zg + 62), '#5a3b1c', 2.2));
    s += part(p, 0.95, poly([iso(xm, yc - 0.85, zg + 57), iso(xm, yc + 0.85, zg + 57), iso(xm, yc + 0.8, zg + 22), iso(xm, yc - 0.8, zg + 22)], '#efe3c6', ' stroke="#b8a37a" stroke-width=".8"')
      + `<polyline points="${pts([iso(xm, yc - 0.32, zg + 30), iso(xm, yc, zg + 49), iso(xm, yc + 0.32, zg + 30)])}" fill="none" stroke="${sail}" stroke-width="3" stroke-linejoin="round"/>`
      + seg(iso(xm, yc - 0.95, zg + 58), iso(xm, yc + 0.95, zg + 58), '#5a3b1c', 1.8));
    s += part(p, 0.15, poly([...G1, ...K.slice().reverse()], '#5b3a1d'));
    s += part(p, 0.5, `<polyline points="${pts(B)}" fill="none" stroke="#9b2a1f" stroke-width="2.6"/>`
      + `<polyline points="${pts(G1)}" fill="none" stroke="#2a2018" stroke-width="1.6"/>`
      + at(iso(xs + L * 0.9, yc + wG(0.9) * 0.97, zg - 8), '<ellipse rx="3.2" ry="2" fill="#f3e9d2"/><circle r="1.2" fill="#1d1712"/>'));
    let oars = '';
    for (let i = 3; i <= 10; i++) {
      const t = i / n;
      const gx = xs + t * L;
      oars += seg(iso(gx, yc + wG(t), zg - 3), iso(gx - 0.18, yc + wG(t) + 0.62, zk - 3), '#6b4a2a', 1.3);
    }
    s += part(p, 0.6, oars);
    s += part(p, 0.7, `<path d="M${pts([iso(xs + 0.1, yc, zg)])} Q${pts([iso(xs - 0.35, yc, zg + 14)])} ${pts([iso(xs - 0.1, yc, zg + 26)])} Q${pts([iso(xs + 0.15, yc, zg + 30)])} ${pts([iso(xs + 0.05, yc, zg + 22)])}" fill="none" stroke="#5b3a1d" stroke-width="3.2" stroke-linecap="round"/>`
      + poly([iso(xe - 0.05, yc, zk + 1), iso(xe + 0.32, yc, zk + 3), iso(xe - 0.05, yc, zk + 8)], '#c99a45'));
    return s;
  }

  const STRUCTURES = {
    fort(x0, y0, p, color) {
      const S = '#cdb78e';
      const T = '#bba57c';
      let s = box(x0, y0, 3, 3, 3, '#9d8b6c');
      s += part(p, 0.25, box(x0, y0, 0.9, 0.9, 42, T) + merlons(x0, y0, 0.9, 0.9, 42, T, 2));
      s += part(p, 0.12, box(x0 + 0.9, y0 + 0.1, 1.2, 0.4, 26, S) + box(x0 + 0.1, y0 + 0.9, 0.4, 1.2, 26, S));
      s += part(p, 0.5, box(x0 + 2.1, y0, 0.9, 0.9, 40, T) + merlons(x0 + 2.1, y0, 0.9, 0.9, 40, T, 2));
      s += part(p, 0.5, box(x0, y0 + 2.1, 0.9, 0.9, 40, T) + merlons(x0, y0 + 2.1, 0.9, 0.9, 40, T, 2));
      s += part(p, 0.4, box(x0 + 1.0, y0 + 1.0, 1.0, 1.0, 36, '#d9c7a0') + pyramid(x0 + 0.95, y0 + 0.95, 1.1, 1.1, 36, 18, '#9e4a2b'));
      s += part(p, 0.65, box(x0 + 2.6, y0 + 0.9, 0.4, 1.2, 26, S));
      s += part(p, 0.65, box(x0 + 0.9, y0 + 2.6, 1.2, 0.4, 26, S)
        + poly([iso(x0 + 1.25, y0 + 3, 0), iso(x0 + 1.25, y0 + 3, 13), iso(x0 + 1.5, y0 + 3, 18), iso(x0 + 1.75, y0 + 3, 13), iso(x0 + 1.75, y0 + 3, 0)], '#3a2a1a'));
      s += part(p, 0.8, box(x0 + 2.1, y0 + 2.1, 0.9, 0.9, 48, T) + merlons(x0 + 2.1, y0 + 2.1, 0.9, 0.9, 48, T, 2));
      if (p >= 0.92) s += flag(x0 + 2.55, y0 + 2.55, 54, color, 24);
      return s;
    },

    catapult(x0, y0, p) {
      const Wd = '#8b5a2b';
      const Wd2 = '#6b4421';
      let s = poly([iso(x0 + 0.2, y0 + 0.2), iso(x0 + 2.8, y0 + 0.2), iso(x0 + 2.8, y0 + 2.8), iso(x0 + 0.2, y0 + 2.8)], '#9a7b52');
      s += part(p, 0.15, wheel(x0 + 0.85, y0 + 0.72, 10, 0.32, Wd2) + wheel(x0 + 2.15, y0 + 0.72, 10, 0.32, Wd2));
      s += part(p, 0.25, box(x0 + 0.4, y0 + 0.8, 2.2, 0.22, 6, Wd, 7) + box(x0 + 0.4, y0 + 2.0, 2.2, 0.22, 6, Wd, 7));
      s += part(p, 0.3, box(x0 + 0.6, y0 + 0.8, 0.22, 1.42, 5, Wd2, 13) + box(x0 + 2.1, y0 + 0.8, 0.22, 1.42, 5, Wd2, 13));
      s += part(p, 0.45, box(x0 + 1.4, y0 + 0.85, 0.18, 0.18, 42, Wd, 13) + box(x0 + 1.4, y0 + 2.0, 0.18, 0.18, 42, Wd, 13) + box(x0 + 1.4, y0 + 0.85, 0.18, 1.33, 5, Wd2, 55));
      s += part(p, 0.6, seg(iso(x0 + 0.85, y0 + 1.5, 20), iso(x0 + 2.75, y0 + 1.5, 70), Wd, 5)
        + `<ellipse cx="${n1(iso(x0 + 2.8, y0 + 1.5, 72)[0])}" cy="${n1(iso(x0 + 2.8, y0 + 1.5, 72)[1])}" rx="6" ry="3.5" fill="${Wd2}"/>`
        + seg(iso(x0 + 1.5, y0 + 1.5, 58), iso(x0 + 2.1, y0 + 1.5, 52), '#c9b58a', 1));
      s += part(p, 0.75, box(x0 + 0.55, y0 + 1.25, 0.5, 0.5, 14, '#6f6458', 16));
      s += part(p, 0.85, wheel(x0 + 0.85, y0 + 2.28, 10, 0.32, Wd2) + wheel(x0 + 2.15, y0 + 2.28, 10, 0.32, Wd2));
      if (p >= 0.95) s += [[x0 + 2.75, y0 + 2.75], [x0 + 2.95, y0 + 2.6], [x0 + 2.6, y0 + 2.95]].map(([gx, gy]) => rock(gx, gy, 0.5)).join('');
      return s;
    },

    trireme(x0, y0, p, color) {
      let s = '';
      for (const t of [0.6, 1.5, 2.4]) s += box(x0 + t - 0.1, y0 + 1.3, 0.2, 0.4, 9, '#6b4a2a');
      return s + trireme(x0 + 0.15, x0 + 2.75, y0 + 1.5, 9, 28, p, color);
    },

    statue(x0, y0, p, color, id) {
      let s = box(x0 + 0.3, y0 + 0.3, 2.4, 2.4, 5, '#a8987a');
      s += part(p, 0.15, box(x0 + 0.6, y0 + 0.6, 1.8, 1.8, 7, '#d8d0bd', 5));
      s += part(p, 0.3, box(x0 + 1.0, y0 + 1.0, 1.0, 1.0, 24, '#e6dfcf', 12));
      const base = iso(x0 + 1.5, y0 + 1.5, 36);
      const fig = `<g transform="scale(2.4)">${warrior({ shield: '#e6dfd1', palette: 'marble', tool: TOOLS.spear })}</g>`;
      const f = Math.max(0, Math.min(1, (p - 0.4) / 0.55));
      const H = 112;
      s += at(base, `<g class="ghost">${fig}</g>`);
      s += `<clipPath id="cp-${id}"><rect x="${n1(base[0] - 40)}" y="${n1(base[1] + 6 - f * (H + 6))}" width="80" height="${n1(f * (H + 6) + 2)}"/></clipPath>`;
      s += `<g clip-path="url(#cp-${id})">${at(base, fig)}</g>`;
      return s;
    },

    theater(x0, y0, p, color) {
      const cx = x0 + 1.5;
      const cy = y0 + 1.4;
      const arc = (r, z, rev = false) => {
        const out = [];
        for (let i = 0; i <= 16; i++) {
          const a = ((135 + (i / 16) * 180) * Math.PI) / 180;
          out.push(iso(cx + r * Math.cos(a), cy + r * Math.sin(a), z));
        }
        return rev ? out.reverse() : out;
      };
      const ring = (r, z) => {
        const out = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          out.push(iso(cx + r * Math.cos(a), cy + r * Math.sin(a), z));
        }
        return out;
      };
      let s = poly([iso(x0 + 0.1, y0 + 0.1), iso(x0 + 2.9, y0 + 0.1), iso(x0 + 2.9, y0 + 2.9), iso(x0 + 0.1, y0 + 2.9)], '#b3a383');
      s += poly(ring(0.6, 1), '#e8dcc0', ' stroke="#bfae8a" stroke-width="1"');
      const tiers = [[1.45, 1.22, 27, 0.65], [1.22, 0.99, 20, 0.5], [0.99, 0.77, 13, 0.35], [0.77, 0.62, 6, 0.2]];
      tiers.forEach(([ro, ri, h, th], k) => {
        const hNext = tiers[k + 1]?.[2] ?? 0;
        s += part(p, th, poly([...arc(ro, h), ...arc(ri, h, true)], '#dccdaa') + poly([...arc(ri, h), ...arc(ri, hNext, true)], '#b9a582'));
      });
      s += part(p, 0.8, box(x0 + 2.45, y0 + 1.0, 0.4, 1.7, 17, '#d4c3a0') + [1.2, 1.65, 2.1, 2.55].map((t) => column(x0 + 2.9, y0 + t, 0, 17, 0.06)).join(''));
      if (p >= 0.93) s += flag(cx + 1.45 * Math.cos(Math.PI * 0.75), cy + 1.45 * Math.sin(Math.PI * 0.75), 27, color, 20) + flag(cx + 1.45 * Math.cos(-Math.PI / 4), cy + 1.45 * Math.sin(-Math.PI / 4), 27, color, 20);
      return s;
    },

    temple(x0, y0, p, color) {
      const M = '#ebe4d4';
      let s = box(x0 + 0.05, y0 + 0.05, 2.9, 2.9, 4, '#a8987a');
      s += part(p, 0.12, box(x0 + 0.2, y0 + 0.2, 2.6, 2.6, 4, '#d6cdb9', 4) + box(x0 + 0.35, y0 + 0.35, 2.3, 2.3, 4, '#e2dac8', 8));
      const back = [];
      const front = [];
      for (let i = 0; i < 5; i++) {
        const t = 0.55 + i * 0.475;
        if (i < 4) back.push([x0 + t, y0 + 0.55], [x0 + 0.55, y0 + t]);
        front.push([x0 + t, y0 + 2.45], [x0 + 2.45, y0 + t]);
      }
      const cols = (list) => [...new Map(list.map((c) => [c.join(), c])).values()].sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([gx, gy]) => column(gx, gy, 12, 30)).join('');
      s += part(p, 0.28, cols(back));
      s += part(p, 0.42, box(x0 + 0.85, y0 + 0.85, 1.3, 1.3, 30, '#ddd4c0', 12));
      s += part(p, 0.58, cols(front));
      s += part(p, 0.72, box(x0 + 0.35, y0 + 0.35, 2.3, 2.3, 7, '#e4dccb', 42)
        + seg(iso(x0 + 0.35, y0 + 2.65, 45.5), iso(x0 + 2.65, y0 + 2.65, 45.5), '#3b6f9a', 2) + seg(iso(x0 + 2.65, y0 + 0.35, 45.5), iso(x0 + 2.65, y0 + 2.65, 45.5), '#3b6f9a', 2));
      s += part(p, 0.86, gableY(x0 + 0.3, y0 + 0.3, 2.4, 2.4, 49, 22, '#b4633b', M));
      if (p >= 0.95) s += flag(x0 + 1.5, y0 + 2.75, 70, color, 16);
      return s;
    },
  };

  const STRUCT_HEIGHT = { fort: 78, catapult: 80, trireme: 96, statue: 150, theater: 50, temple: 92 };

  // Żuraw za budową i rusztowanie przed nią — tylko dopóki budowa trwa.
  function crane(x0, y0) {
    const m = [x0 + 3.25, y0 - 0.25];
    const top = iso(m[0], m[1], 118);
    const end = iso(x0 + 1.2, y0 + 1.2, 118);
    return box(m[0] - 0.08, m[1] - 0.08, 0.16, 0.16, 118, '#8a5a2c')
      + seg(top, end, '#8a5a2c', 2.6) + seg(iso(m[0], m[1], 92), [(top[0] + end[0]) / 2, (top[1] + end[1]) / 2], '#8a5a2c', 1.4)
      + seg(top, [top[0] + 14, top[1] + 4], '#8a5a2c', 2.4) + box(m[0] + 0.05, m[1] - 0.1, 0.25, 0.2, 8, '#6f6458', 108)
      + at(end, `<g class="swing"><line x1="0" y1="0" x2="0" y2="46" stroke="#4a3a2a" stroke-width="1"/><rect x="-5" y="46" width="10" height="8" fill="#cbb48a" stroke="#8a744e" stroke-width=".8"/></g>`);
  }

  function scaffold(x0, y0, p, H) {
    const h = Math.min(H * 0.8, 14 + H * Math.min(1, p + 0.2));
    const W = '#b78a52';
    const poles = [[x0 + 3.05, y0 - 0.05], [x0 + 3.05, y0 + 3.05], [x0 - 0.05, y0 + 3.05]];
    let s = '';
    for (let z = 16; z < h; z += 18) {
      s += seg(iso(poles[0][0], poles[0][1], z), iso(poles[1][0], poles[1][1], z), W, 2) + seg(iso(poles[1][0], poles[1][1], z), iso(poles[2][0], poles[2][1], z), W, 2);
    }
    s += seg(iso(poles[0][0], poles[0][1], 0), iso(poles[1][0], poles[1][1], Math.min(h, 34)), W, 1.2);
    for (const [gx, gy] of poles) s += seg(iso(gx, gy), iso(gx, gy, h), W, 2.2);
    return `<g class="scaffold">${s}</g>`;
  }

  function site(type, x0, y0, p, color, id) {
    const draw = STRUCTURES[type] || STRUCTURES.fort;
    let s = poly([iso(x0 - 0.15, y0 - 0.15), iso(x0 + 3.15, y0 - 0.15), iso(x0 + 3.15, y0 + 3.15), iso(x0 - 0.15, y0 + 3.15)], '#b39d76', ' opacity=".55"');
    if (p < 1) s += crane(x0, y0);
    s += draw(x0, y0, p, color, id);
    if (p < 0.97) s += scaffold(x0, y0, p, STRUCT_HEIGHT[type] || 80);
    s += at(iso(x0 + 2.2, y0 + 3.3), '<g class="dust"><circle r="4"/><circle class="d2" r="3"/><circle class="d3" r="5"/></g>');
    return s;
  }

  // Gradienty wojowników (prefiks w-), raz dla wszystkich duszków. Każdy kierunkowy ma bliźniaka „-m”
  // z odwróconym kierunkiem — style.css podstawia go postaciom odbitym w lewo.
  const wStops = (stops) => stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const wLin = (id, stops, [x1, y1, x2, y2] = [0, 0, 1, 0]) => `<linearGradient id="w-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${wStops(stops)}</linearGradient>`
    + `<linearGradient id="w-${id}-m" x1="${1 - x1}" y1="${y1}" x2="${1 - x2}" y2="${y2}">${wStops(stops)}</linearGradient>`;
  const wRad = (id, cx, cy, r, stops) => `<radialGradient id="w-${id}" cx="${cx}" cy="${cy}" r="${r}">${wStops(stops)}</radialGradient>`
    + `<radialGradient id="w-${id}-m" cx="${n1(1 - cx)}" cy="${cy}" r="${r}">${wStops(stops)}</radialGradient>`;
  const W_DEFS = [
    // skóra, brąz pancerza, karmazyn spódnicy, ciemny karmazyn płaszcza, skóra (rzemienie), tunika peltasty
    wLin('sk', [[0, '#9a6442'], [0.34, '#b47e55'], [0.52, '#d8a676'], [0.8, '#e6ba8a'], [1, '#f7d9ab']]),
    wLin('br', [[0, '#5a3c12'], [0.3, '#8d6326'], [0.54, '#c99a45'], [0.71, '#efcd7f'], [0.79, '#fff0c0'], [0.9, '#d4a454'], [1, '#f0cd86']]),
    wLin('rd', [[0, '#5a0f0b'], [0.36, '#7b1712'], [0.54, '#a3241f'], [0.84, '#b8352a'], [1, '#d4583f']]),
    wLin('rk', [[0, '#3a0806'], [0.4, '#540f0b'], [0.62, '#761611'], [1, '#9e2c20']]),
    wLin('lt', [[0, '#46301b'], [0.4, '#614329'], [0.58, '#7b5634'], [1, '#a98152']]),
    wLin('tn', [[0, '#7a3d20'], [0.38, '#95502c'], [0.55, '#b9663a'], [0.85, '#cd7d4b'], [1, '#e49d6a']]),
    // hełm (kopuła z połyskiem w prawym górnym rogu) i połysk tarczy na kolorze drużyny
    wRad('hm', 0.66, 0.3, 0.8, [[0, '#fff3c4'], [0.16, '#f1d084'], [0.45, '#c99a45'], [0.78, '#8a6125'], [1, '#5a3c12']]),
    wRad('dm', 0.66, 0.3, 0.82, [[0, 'rgba(255,248,226,.5)'], [0.28, 'rgba(255,248,226,.14)'], [0.52, 'rgba(255,255,255,0)'], [0.78, 'rgba(30,12,2,.1)'], [1, 'rgba(30,12,2,.38)']]),
    // obręcz tarczy (obrys gradientem): ciemny brąz w lewym dole, jasny w prawym górnym
    wLin('rim', [[0, '#5e3f14'], [0.4, '#a87a32'], [0.74, '#e9c675'], [1, '#fff1c2']], [0, 1, 1, 0]),
  ].join('')
    // grot włóczni i gałka drzewca (pionowo, więc odbicie nie ma znaczenia), fałdy sztandaru, grzebień
    + '<linearGradient id="w-tip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".35" stop-color="#e2b860"/><stop offset="1" stop-color="#7a5420"/></linearGradient>'
    + '<linearGradient id="w-fd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a0800" stop-opacity=".2"/><stop offset=".24" stop-color="#fffaeb" stop-opacity=".14"/><stop offset=".46" stop-color="#1a0800" stop-opacity=".1"/><stop offset=".72" stop-color="#fffaeb" stop-opacity=".16"/><stop offset="1" stop-color="#1a0800" stop-opacity=".24"/></linearGradient>'
    + '<linearGradient id="w-cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffecd6" stop-opacity=".36"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#190400" stop-opacity=".36"/></linearGradient>'
    // miękki cień pod stopami (zwykły i czerwony dla czekającego na rozkaz)
    + '<radialGradient id="w-shd"><stop offset="0" stop-color="#1e1408" stop-opacity=".5"/><stop offset=".55" stop-color="#1e1408" stop-opacity=".34"/><stop offset="1" stop-color="#1e1408" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="w-shd-a"><stop offset="0" stop-color="#a3201b" stop-opacity=".75"/><stop offset=".55" stop-color="#a3201b" stop-opacity=".55"/><stop offset="1" stop-color="#a3201b" stop-opacity="0"/></radialGradient>'
    // brąz z patyną (posągi): w-vg światło z prawej, w-vgr kopuła, w-vgv z góry (posągi odbijane), w-vb goły brąz na krawędziach
    + '<linearGradient id="w-vg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c4134"/><stop offset=".3" stop-color="#46624f"/><stop offset=".58" stop-color="#6e8f78"/><stop offset=".8" stop-color="#9ab39b"/><stop offset="1" stop-color="#cbdac2"/></linearGradient>'
    + '<radialGradient id="w-vgr" cx=".64" cy=".32" r=".85"><stop offset="0" stop-color="#d3e0c9"/><stop offset=".25" stop-color="#9fb59e"/><stop offset=".62" stop-color="#5c7c66"/><stop offset="1" stop-color="#2c4134"/></radialGradient>'
    + '<linearGradient id="w-vgv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7bea6"/><stop offset=".45" stop-color="#6e8f78"/><stop offset="1" stop-color="#3a5444"/></linearGradient>'
    + '<linearGradient id="w-vb" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#4a3414"/><stop offset=".45" stop-color="#8a6630"/><stop offset=".8" stop-color="#c9a15a"/><stop offset="1" stop-color="#ecd49a"/></linearGradient>';

  Object.assign(A, {
    flag, standard, brazier,
    olive, cypress, rock, bush, mountain, warrior, boatBack, boatFront, TOOLS,
    amphora, crate, anvil, dummy, rack, tent, campfire, log, easel,
    LOCATION_ART, monument, site, trireme, STRUCTURES, STRUCT_HEIGHT, crane, scaffold,
  });
  A.DEFS += W_DEFS;

  // ---------- wojownik w kanonie 7 głów (szkielet sk7) ----------
  // Żywe postacie mapy (hoplita — sesja, peltast — subagent) według .ai/postacie/SPEC.md. warrior(), TOOLS, łodzie
  // i W_DEFS zostają bajt w bajt, bo rysują posągi, płaskorzeźby i łodzie przy pomoście. Stopy w (0,0), twarz w prawo,
  // osie bioder w y −11 pod rąbkiem, bark w (1,2; −24,4), dłoń w (0; 11,2) od barku. Klęk (.kneel) i sen (.sleep) to
  // osobne rysunki, które przełącza themes/antyk/figure.css; pozy (obroty .arm, .leg, .fig) są wspólne ze style.css.
  // Próby A/B (SPEC §4.1 A12, A13, §7.5; zestawienia w raporcie postacie-antyk-w), wszystkie trzy wybrane: hełm
  // zsunięty na czoło przy pracy innej niż walka (klasa hu na .fig), peltast w skali 1,25 zamiast 1,1 (klasa p125 / p11
  // wybiera w figure.css kąty kontaktu z rekwizytami) i ciemniejszy karmazyn stroju (odcinał czerwoną drużynę i czerwony
  // chodnik Pałacu od chitonu i płaszcza; od 28.10 strój barwi się kolorem drużyny, patrz dye7, więc flagi już nie ma).
  // Drugi wariant każdej próby to zmiana jednej flagi.
  // Po przeglądzie (postacie-antyk-poprawki-w): pętla Skarbca i Przystani przełącza czynność co 1,5–2 s (treasury ↔
  // carry, harbor ↔ carry), więc hełm ma jeden stan w całej pętli. Wybrane: zsunięty także przy noszeniu (klasa hn;
  // reguła „przy pracy twarz odkryta, w marszu, na placu ćwiczeń i przed Pałacem hełm na twarzy”); helmUpLoads = false
  // daje drugi wariant: hełm opuszczony w całej pętli Skarbca i Przystani.
  const W7_AB = { helmUp: true, helmUpLoads: true, helperScale: 1.25 };

  const r2 = (v) => Math.round(v * 100) / 100;
  // Obrót (stopnie) i przesunięcie wszystkich par „x,y” w ścieżce z bezwzględnymi poleceniami M L C Q Z.
  const rotD = (d, deg, ox = 0, oy = 0) => {
    const a = (deg * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${r2(ox + x * c - y * s)},${r2(oy + x * s + y * c)}`);
  };
  // To samo wokół punktu (px, py), który ląduje w (tx, ty).
  const placeD = (d, deg, [px, py], [tx, ty]) => rotD(d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${r2(x - px)},${r2(y - py)}`), deg, tx, ty);
  // Wypełnienie gradientem materiału (klasa → zmienna CSS z bliźniakiem -m w figure.css; atrybut to zapas) i obrys.
  const fill7 = (cls, id, ol, w = 0.4) => ` class="${cls}" fill="url(#${id})" stroke="${ol}" stroke-width="${w}" stroke-linejoin="round"`;
  // Dodatkowa klasa części (ck7, pd7, fc7) w tym samym atrybucie class co klasa materiału: drugi atrybut class parser
  // HTML pomija bez komunikatu, a z nim zmienną gradientu i bliźniaka -m postaci odbitej.
  const cls7 = (c, attrs) => attrs.replace('class="', `class="${c} `);
  const line7 = (d, c, w, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
  const lum7 = (c) => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  // Seed od silnika (skrót id) bywa mały na stronach podglądu: mieszamy bity, żeby warianty się rozkładały.
  const mix7 = (v) => {
    let x = Math.imul((v >>> 0) ^ 0x9e3779b9, 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  };

  // Materiały postaci. Skóra w dwóch odcieniach (seed): kończyny mają gradient „walca” (jasny pas lekko z prawej,
  // ciemne oba brzegi — obrót ramienia nie odwraca światła), twarz gradient kierunkowy (światło z prawej).
  const SKIN7 = [
    { limb: fill7('w7sk', 'w7-sk', '#7a4526'), thin: fill7('w7sk', 'w7-sk', '#7a4526', 0.32), face: fill7('wsk', 'w-sk', '#7a4526') },
    { limb: fill7('w7sk2', 'w7-sk2', '#68391d'), thin: fill7('w7sk2', 'w7-sk2', '#68391d', 0.32), face: fill7('w7sf2', 'w7-sf2', '#68391d') },
  ];
  const HAIR7 = ['#2e1d10', '#3d2716', '#4a2e18', '#23170d'];
  const BRONZE7 = fill7('w7br', 'w7-br', '#56390f');
  const GREAVE7 = fill7('w7bc', 'w7-bc', '#56390f', 0.35);
  const HELM7 = fill7('whm', 'w-hm', '#4f340d', 0.4);
  // buty i czapka peltasta: obrys sylwetki ciemny i grubszy (SPEC §2.8), żeby nogi nie ginęły na bruku z daleka
  const LEATHER7 = fill7('wlt', 'w-lt', '#24150a', 0.42);
  const PTERYX7 = fill7('w7tn2', 'w7-tn2', '#3e2a10', 0.32);
  // Strój w kolorze projektu: chiton hoplity, eksomis peltasta i płaszcz (leżący jako koc) to wełna farbowana barwą
  // drużyny. Dawniej wszyscy hoplici mieli ten sam karmazyn, a peltaści ochrę i brąz, więc śpiący w obozie różnili się
  // tylko małą tarczą i grzebieniem (i wszyscy „niebiescy” wyglądali tak samo). Gradient wełny jest per kolor (zwykły
  // i -m dla postaci odbitej) i trafia do ukrytego <svg> przy pierwszym użyciu; postać niesie zmienne --w7tm i --w7tk
  // na .fig, a reguły w figure.css (klasy w7tm, w7tk) wybierają wariant tak jak dla gradientów stałych.
  const DYE_SEEN = new Set();
  function dyeDefs() {
    let d = document.getElementById('w7-dye');
    if (!d) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      d = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      d.id = 'w7-dye';
      svg.append(d);
      (document.body || document.documentElement).append(svg);
    }
    return d;
  }
  function dye7(team) {
    const id = team.slice(1).toLowerCase();
    // Barwy bardzo ciemne (czarna wełna) rozjaśniamy, żeby fałdy były widoczne; jasne (bielona wełna) tylko cieniujemy.
    const base = lum7(team) < 0.3 ? shade(team, 0.2) : team;
    const tm = [[0, shade(base, -0.36)], [0.38, shade(base, -0.18)], [0.55, shade(base, -0.02)], [0.85, shade(base, 0.1)], [1, shade(base, 0.16)]];
    const tk = [[0, shade(base, -0.58)], [0.4, shade(base, -0.44)], [0.62, shade(base, -0.28)], [1, shade(base, -0.1)]];
    if (!DYE_SEEN.has(id)) {
      DYE_SEEN.add(id);
      dyeDefs().insertAdjacentHTML('beforeend', w7Lin(`tm-${id}`, tm) + w7Lin(`tk-${id}`, tk));
    }
    const ol = shade(base, -0.78);
    const part = (cls, gid, mid, w) => ` class="${cls}" fill="url(#w7-${gid}-${id}) ${mid}" stroke="${ol}" stroke-width="${w}" stroke-linejoin="round"`;
    return {
      vars: `--w7tm:url(#w7-tm-${id});--w7tm-m:url(#w7-tm-${id}-m);--w7tk:url(#w7-tk-${id});--w7tk-m:url(#w7-tk-${id}-m)`,
      tm: part('w7tm', 'tm', shade(base, -0.02), 0.32),
      tk: part('w7tk', 'tk', shade(base, -0.36), 0.4),
      tunic: part('w7tm', 'tm', shade(base, -0.02), 0.46),
      fold: `${shade(base, -0.74)}`,
    };
  }

  // Głowa z profilu (czaszka 4,2 wysokości: czubek −30,4, oczy −28,4, broda −26,2), włosy i broda jedną masą.
  const FACE7 = 'M.9,-30.42 C1.95,-30.44 2.62,-29.86 2.66,-29.06 L2.79,-28.74 L2.72,-28.44 L3.26,-27.66 L2.83,-27.4 L2.88,-27.08 L2.74,-26.92 L2.84,-26.7 C2.86,-26.4 2.66,-26.18 2.36,-26.14 C1.82,-26.08 1.22,-26.24 .86,-26.58 C.42,-26.7 -.12,-26.68 -.42,-27 C-.82,-27.5 -.86,-28.6 -.62,-29.38 C-.34,-30.06 .22,-30.42 .9,-30.42 Z';
  const HAIR_LONG7 = 'M2.46,-29.86 C2.3,-30.62 1,-30.86 .18,-30.62 C-.74,-30.36 -1.2,-29.42 -1.12,-28.3 C-1.18,-27.2 -1.04,-26.2 -.9,-25.2 L-.08,-25.36 C-.3,-26.3 -.24,-27.2 .16,-27.8 C.5,-28.5 1,-29 1.4,-29.2 C1.9,-29.42 2.2,-29.56 2.46,-29.86 Z';
  const HAIR_SHORT7 = 'M2.46,-29.86 C2.3,-30.62 1,-30.86 .18,-30.62 C-.74,-30.36 -1.16,-29.42 -1.06,-28.4 C-1.02,-27.7 -.9,-27.2 -.64,-26.9 L-.2,-27.3 C-.22,-27.9 .02,-28.4 .4,-28.7 C.8,-29.1 1.3,-29.3 1.7,-29.4 C2.05,-29.5 2.3,-29.62 2.46,-29.86 Z';
  const BEARD_FULL7 = ' M1.3,-28.16 C1.74,-27.6 2.14,-27.26 2.5,-27.2 L2.95,-27.12 L2.8,-26.95 Q2.95,-26.7 2.98,-26.36 Q2.95,-25.72 2.56,-25.46 Q1.92,-25.54 1.24,-25.96 L.56,-26.6 Q.72,-27.5 1.3,-28.16 Z';
  const BEARD_SHORT7 = ' M1.3,-28.16 C1.74,-27.6 2.14,-27.26 2.5,-27.2 L2.95,-27.12 L2.8,-26.95 Q2.94,-26.66 2.9,-26.3 Q2.76,-25.92 2.4,-25.88 Q1.8,-25.86 1.2,-26.1 L.62,-26.62 Q.76,-27.5 1.3,-28.16 Z';
  const BROW_EAR7 = 'M2.04,-28.98 Q2.4,-29.12 2.7,-28.92 M1.16,-28.46 Q.74,-28.3 .8,-27.86 Q.94,-27.56 1.2,-27.6';
  // Hełm koryncki: kopuła 0,5–1 nad czaszką, nosal, wcięcie szpary w kształcie T przy ustach, policzki do brody,
  // karkówka rozchylona; migdałowy otwór oka osobno (ciemny). Grzebień osadzony na kopule spływa na kark.
  const HELMET7 = 'M-1.5,-26.3 C-1.85,-27.9 -1.7,-29.8 -.8,-30.65 C.1,-31.45 1.8,-31.45 2.65,-30.7 C3.15,-30.25 3.25,-29.5 3.1,-29 L3.4,-28.5 L3.48,-27.4 L3.12,-27.35 L3.06,-27.72 L2.74,-27.46 L3.04,-26.76 L2.9,-26 C2.2,-25.74 1.3,-25.9 .7,-26.3 C.2,-26.6 -.6,-26.5 -1.5,-26.3 Z';
  const EYEHOLE7 = 'M1.58,-28.3 Q2.2,-29.1 3.1,-28.66 Q2.52,-28.04 1.58,-28.3 Z';
  const CREST7 = [
    'M2.55,-31 C2.9,-33.2 1.6,-35.7 -.6,-35.9 C-2.6,-36 -4.2,-34.6 -4.6,-32.4 C-4.95,-30.6 -4.6,-28.9 -4.2,-27.9 C-3.6,-28.6 -3,-29.5 -2.3,-30 C-1.6,-30.5 -.6,-30.9 .3,-31.25 C1.1,-31.45 1.9,-31.35 2.55,-31 Z',
    // wysoki grzebień bez ogona (wariant z seed)
    'M2.5,-31 C2.95,-33.6 1.8,-36.5 -.4,-36.7 C-2.5,-36.8 -3.9,-35 -3.9,-32.8 C-3.9,-31.6 -3.4,-30.6 -2.7,-29.9 C-1.9,-30.4 -.8,-30.95 .3,-31.25 C1.1,-31.45 1.9,-31.35 2.5,-31 Z',
  ];
  const CREST_HAIR7 = ['M1.6,-31.5 L1.2,-34.4 M.1,-31.6 L-.6,-35 M-1.5,-31.1 L-2.6,-34.2 M-2.8,-30.2 L-4,-31.8', 'M1.6,-31.5 L1.3,-35 M.1,-31.6 L-.4,-35.6 M-1.5,-31.1 L-2.3,-34.6 M-2.6,-30.2 L-3.4,-32.4'];
  // Pilos (filcowy stożek) i alopekis (czapka z lisiej skóry z płatem na kark).
  const PILOS7 = 'M-1.12,-28.9 C-1.32,-30.6 -.42,-32.62 .7,-33.12 C1.9,-32.72 2.9,-30.9 2.86,-29.14 Q.9,-29.62 -1.12,-28.9 Z';
  const ALOPEKIS7 = 'M2.8,-29.2 Q3.06,-30.3 2.62,-31.1 Q2.42,-31.5 2,-31.56 Q1.5,-32.32 .8,-32.26 Q0,-32.62 -.4,-32.1 Q-1.2,-32 -1.46,-31 Q-1.86,-30.3 -1.62,-29.4 Q-1.96,-28.4 -1.8,-27.3 Q-2,-26.4 -1.56,-25.7 Q-1.1,-25.92 -.86,-25.6 Q-.5,-26.2 -.4,-26.9 Q-.3,-28 .5,-28.8 Q1.6,-29.42 2.8,-29.2 Z';

  // Noga w układzie biodra (oś w 0,0, podeszwa w y 11): udo pod rąbkiem, kolano y 2,7, łydka z tyłu, kostka 9,9.
  const LEG7 = tube([[0, -0.7], [0.1, 2.7], [-0.12, 5], [0.05, 7.6], [0.15, 9.9]], [3, 2.35, 2.7, 1.9, 1.3]);
  const GREAVE_D7 = tube([[0.14, 1.9], [0.06, 3], [-0.12, 5], [0.04, 7.5], [0.16, 9.4]], [2.6, 2.62, 3, 2.2, 1.6]);
  const FOOT7 = 'M-.5,9.55 C-1.05,9.9 -1.16,10.6 -.96,11 L3.15,11 C3.46,10.95 3.4,10.55 3.05,10.4 C2.2,10.14 1.4,9.85 .85,9.45 Z';
  const SOLE7 = 'M-1,10.92 L3.2,10.92';
  // Peltast: wysokie buty (embades) do pół łydki razem ze stopą, sznurowane.
  const BOOT7 = 'M-1.16,5.4 C-1.36,7 -1.06,8.6 -.92,9.7 C-1.1,10.2 -1.12,10.7 -.96,11 L3.15,11 C3.46,10.95 3.4,10.55 3.05,10.4 C2.2,10.14 1.5,9.8 1.08,9.3 C1.06,8.2 1.32,6.8 1.28,5.3 Q.06,5.06 -1.16,5.4 Z';
  const LACES7 = 'M-.9,6.4 L1.2,6.9 M-.84,7.6 L1.12,8.1 M-.82,8.8 L1.08,9.2 M-1,10.92 L3.2,10.92';

  function leg7(far, hero, sk) {
    const x = far ? -1.8 : 1.9;
    let s = `<path d="${LEG7}"${sk.limb}/>`;
    if (hero) {
      s += `<path d="${GREAVE_D7}"${GREAVE7}/><path d="${FOOT7}"${sk.thin}/>`;
      s += line7(`${SOLE7} M.5,9.78 Q.9,10.56 1.62,10.24 M-.94,2.74 Q.22,2.16 1.36,2.6`, '#3a2210', 0.34, 0.85);
    } else {
      s += `<path d="${BOOT7}"${LEATHER7}/>`;
      s += line7(LACES7, '#24150a', 0.3, 0.85);
    }
    // Dalsza noga o ton ciemniej (wspólna, półprzezroczysta nakładka zamiast drugiego kompletu gradientów).
    if (far) s += `<path d="${hero ? GREAVE_D7 : LEG7} ${hero ? FOOT7 : BOOT7}" fill="rgba(28,14,4,.24)"/>`;
    else s += `<path d="${tube([[0, -0.4], [0.08, 1.4], [0.12, 2.6]], [3, 2.6, 2.3])}" fill="url(#w7-ao)"/>`;
    return `<g transform="translate(${x},-11)"><g class="leg ${far ? 'l' : 'r'}">${s}</g></g>`;
  }

  // Klęk przed Pałacem (act-palace): ciało opada o 8,5, więc ziemia w układzie .fig jest w y −8,5. Dalsza noga:
  // udo pionowo do kolana na ziemi, goleń po ziemi do tyłu, palce wbite w ziemię. Bliższa: udo do przodu, goleń
  // pionowo, stopa płasko. Krótszy płaszcz leży na ziemi (długi jest wtedy schowany).
  function kneel7(hero, sk, cloak) {
    const g = -8.5;
    let s = cloak ? `<path d="M-1.2,-25 C-4.4,-23.3 -6.6,-17.4 -7.6,${g - 0.2} Q-5.2,${g + 0.25} -2.4,${g - 0.1} C-2.8,-13.6 -2,-19.4 .4,-24.6 Z"${cloak}/>` : '';
    const back = tube([[-1.5, -15.6], [-1.72, -12], [-1.9, g - 1.05], [-3.6, g - 0.95], [-7.4, g - 0.82]], [3.1, 2.8, 2.45, 2.35, 1.35]);
    const front = tube([[1.7, -15.7], [4.8, -15.55], [7.7, -15.2], [7.95, -12.6], [8.1, g - 1.15]], [3.1, 2.95, 2.4, 2.55, 1.35]);
    s += `<path d="${back}"${sk.limb}/>`;
    if (hero) s += `<path d="${tube([[-2.6, g - 0.98], [-4.8, g - 1.02], [-7.1, g - 0.86]], [2.45, 2.75, 1.6])}"${GREAVE7}/>`;
    else s += `<path d="${tube([[-4.4, g - 0.98], [-5.9, g - 0.94], [-7.2, g - 0.86]], [2.5, 2.2, 1.6])}"${LEATHER7}/>`;
    s += `<path d="M-6.9,${g - 1.75} Q-9.4,${g - 1.5} -9.9,${g} L-7.5,${g} Q-7.2,${g - 0.5} -6.9,${g - 1.75} Z"${hero ? sk.limb : LEATHER7}/>`;
    s += `<path d="${front}"${sk.limb}/>`;
    if (hero) s += `<path d="${tube([[7.95, -14.6], [8.25, -12.5], [8.15, g - 1.3]], [2.62, 2.9, 1.6])}"${GREAVE7}/>`;
    else s += `<path d="${tube([[8.05, -12.8], [8.1, -11], [8.15, g - 1.3]], [2.55, 2.1, 1.55])}"${LEATHER7}/>`;
    s += `<path d="M6.95,${g - 0.98} Q7.36,${g - 1.92} 8.8,${g - 1.74} Q10.6,${g - 1.22} 11.3,${g - 0.42} L11.22,${g} L6.95,${g} Z"${hero ? sk.limb : LEATHER7}/>`;
    s += line7(`M-9.9,${g - 0.06} L-7.4,${g - 0.06} M6.9,${g - 0.08} L11.3,${g - 0.08}${hero ? ` M6.7,-15 Q7.9,-15.9 9.1,-15.1` : ''}`, '#24150a', 0.34, 0.85);
    return `<g class="kneel">${s}</g>`;
  }

  // Ramię w układzie barku: ramię i przedramię jedną gładką kończyną (łokieć w 5,6, przedramię 5° do przodu),
  // narzędzie pod ramieniem, a dłoń-mitenka z kciukiem na końcu, więc obejmuje drzewce i rączki.
  const ARM7 = tube([[0, -0.4], [-0.35, 2.8], [-0.45, 5.6], [-0.16, 8.3], [0, 10.1]], [2.6, 2.4, 1.95, 1.78, 1.4]);
  const HAND7 = 'M-.76,10 C-1.16,10.6 -1.12,11.9 -.62,12.45 C-.2,12.86 .56,12.76 .86,12.26 C1.06,11.86 .96,11.4 .76,11.16 L1.16,10.86 C1.22,10.42 .86,10.04 .6,9.96 Z';
  const arm7 = (sk, tool) => `<g transform="translate(1.2,-24.4)"><g class="sh7"><g class="arm"><g class="tool">${tool}</g><path d="${ARM7}"${sk.limb}/><path d="${HAND7}"${sk.thin}/></g></g></g>`;

  // Sztandar na plecach: wódz niesie vexillum, peltast proporczyk (drzewiec i poprzeczka jedną ścieżką).
  function banner7(team, hero) {
    const dk = shade(team, -0.42);
    const cloth = 'M-6.4,0 L6.4,0 L6.4,13.5 L0,10.4 L-6.4,13.5 Z';
    return hero
      ? `<g class="std"><path d="M-3.5,-15 V-54 M-10.4,-52 H3.4" stroke="#5a3b1c" stroke-width="1.25" fill="none"/><g transform="translate(-3.5,-52)"><g class="cloth"><path d="${cloth}" fill="${team}" stroke="${dk}" stroke-width=".6"/><path d="${cloth}" fill="url(#w-fd)"/><path d="M-2.3,7.6 L0,2.4 L2.3,7.6" fill="none" stroke="#f3e5c4" stroke-width="1"/></g></g><circle cx="-3.5" cy="-54.4" r="1.4" fill="url(#w-tip)" stroke="#56390f" stroke-width=".3"/></g>`
      : `<g class="std"><path d="M-2.9,-15 V-44" stroke="#5a3b1c" stroke-width="1.1" fill="none"/><g transform="translate(-2.9,-44)"><g class="cloth"><path d="M0,0 L12,3.6 L0,7.6 Z" fill="${team}" stroke="${dk}" stroke-width=".5"/><path d="M0,0 L12,3.6 L0,7.6 Z" fill="url(#w-fd)"/></g></g></g>`;
  }

  const OAR_RE = /<g transform="translate\(5,-6\)"><g class="oar">[\s\S]*?<\/g><\/g>/;
  // Przednia burta łodzi (ten sam rysunek co A.boatFront, bez wiosła) leży w .fig tuż przed ramieniem, bo wiosło
  // jest narzędziem w dłoni i ma się malować na burcie; owijka znosi opadnięcie .fig w rejsie (style.css: 7).
  const gunwale7 = (color) => `<g transform="translate(0,-7)">${boatFront(color).replace(OAR_RE, '<g class="oar"></g>')}</g>`;

  // Śpiący w obozie (act-camp): osobny rysunek leżącego na plecach, z płaszczem jak kocem na ugiętych kolanach
  // i zdjętym nakryciem głowy obok. .fig jest wtedy obrócone (style.css), więc owijka cofa obrót: rysunek jest
  // w układzie stanowiska (głowa w lewo, ok. (−23; −5), ziemia w y 0).
  const HEAD_AT7 = [-23.2, -4.6];
  function sleep7(hero, sk, hair, beard, team, cloak, tunic, cap, capM, seed, crestD = CREST7[0]) {
    const head = (d, deg = -86) => placeD(d, deg, [1, -28.3], HEAD_AT7);
    let s = '';
    // płaszcz (koc) na ugiętych kolanach, od piersi do kostek
    const blanket = 'M-17.6,-7.2 C-13.6,-7.6 -9.6,-7.2 -6.6,-8.1 C-5.1,-9.3 -3.6,-9.6 -2.6,-8.7 C-1.4,-7.6 -.2,-5.6 1,-3.4 Q1.4,-1.6 1.1,-.2 L-17.8,-.3 Q-18.6,-3.6 -17.6,-7.2 Z';
    s += `<path d="${blanket}"${cloak}/>`;
    s += line7('M-4.2,-8.8 C-6.6,-6 -9.6,-3.6 -12.6,-1.2 M-3,-8.4 C-3.4,-5.4 -4.4,-2.8 -5.6,-.8 M-9.8,-7.3 C-11.6,-5.4 -13.6,-3.6 -15.8,-2.2', tunic.fold, 0.4, 0.6);
    // ramiona i pierś w chitonie (hoplita) albo tunice (peltast) nad kocem
    s += `<path d="M-20.4,-.4 C-20.8,-3.2 -20.4,-5.6 -19.4,-7.1 C-18.8,-7.9 -17.6,-8.1 -16.8,-7.6 L-16.4,-.3 Z"${tunic.m}/>`;
    // szyja, ramię złożone na kocu i dłoń (jedna ścieżka skóry)
    const arm = tube([[-18.4, -4.4], [-16, -3.6], [-13.6, -3.2], [-12.2, -4.6], [-10.6, -6.4]], [2.6, 2.3, 1.95, 1.8, 1.4]);
    s += `<path d="${tube([[-19.6, -4.5], [-20.6, -4.6], [-21.3, -4.7]], [2.1, 1.95, 1.9])} ${arm} M-10.9,-7.2 C-10,-7.9 -8.8,-7.8 -8.6,-7.2 C-8.5,-6.6 -9.4,-6.1 -10.5,-6 Z"${sk.limb}/>`;
    // głowa na zwiniętym płaszczu: twarz ku niebu, oko zamknięte
    s += `<path d="${head(FACE7)}"${sk.face}/>`;
    s += `<path d="${head(hair + beard)}" fill="${HAIR7[seed % 4]}" stroke="#140b05" stroke-width=".25"/>`;
    s += line7(head('M1.95,-28.36 Q2.3,-28.12 2.66,-28.36 M1.16,-28.46 Q.74,-28.3 .8,-27.86 Q.94,-27.56 1.2,-27.6'), '#2a1608', 0.3);
    // stopy spod koca (palcami w górę)
    s += `<path d="M.4,-4.8 Q1.6,-5.4 2.4,-4.6 L3.2,-1.4 Q3.2,-.4 2.4,-.3 L1,-.3 Q.2,-2.4 .4,-4.8 Z"${hero ? sk.limb : LEATHER7}/>`;
    // Broń przy posłaniu, w kolorze drużyny (z daleka śpiącego poznać po barwie, nie tylko po „zzz”): tarcza leży
    // płasko na skórze przed śpiącym, licem do góry (rzut izometryczny: elipsa 2:1), hełm albo czapka obok głowy.
    const dark = shade(team, lum7(team) > 0.55 ? -0.62 : -0.5);
    if (hero) {
      s += `<ellipse cx="-12.6" cy="3.55" rx="6.7" ry="3.15" fill="${team}" class="wrm" stroke="url(#w-rim)" stroke-width="1.25"/>`
        + '<path d="M-14.75,4.95 L-12.6,2.2 L-10.45,4.95" fill="none" stroke="#f3e5c4" stroke-width=".95" stroke-linejoin="round" stroke-linecap="round"/>';
      const at = (d) => placeD(d, 0, [1, -26], [-26.8, 5.4]);
      s += `<path d="${at(HELMET7)}"${HELM7}/><path d="${at(EYEHOLE7)}" fill="#1d0f06"/>`;
      s += `<path d="${at(crestD)}" fill="${team}" stroke="${dark}" stroke-width=".42"/>`;
    } else {
      // pelta (półksiężyc) położona płasko obok czapki
      const flat = rotD('M-9.4,-23.4 Q-4.5,-18.8 .2,-23.4 Q-.3,-13 -4.6,-12.3 Q-8.9,-13 -9.4,-23.4 Z'.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${r2(+x + 4.6)},${r2((+y + 17.85) * 0.46)}`), -8, -17.4, 4.5);
      s += `<path d="${flat}" fill="${team}" stroke="${lum7(team) > 0.55 ? '#2a1a08' : '#4a2f14'}" stroke-width=".7" stroke-linejoin="round"/>`;
      s += `<path d="${placeD(cap, -12, [0.8, -29], [-26.6, 4.6])}"${capM}/>`;
    }
    // posłanie (camp.js) ma stałą długość w px, więc mniejszy peltast leży bliżej zwiniętego płaszcza pod głową
    const dx = hero ? 2 : W7_AB.helperScale === 1.25 ? 6 : 8.5;
    return `<g class="sleep" transform="rotate(84) translate(${-5 - dx},3)">${s}</g>`;
  }

  // Płaszcz hoplity za plecami (w klęku schowany, w .kneel jest krótszy): do pół łydki albo tuż za kolano, z fałdami.
  const CLOAK_H7 = [
    'M-1.2,-25 C-4.6,-23.4 -6.6,-17 -6.5,-6 Q-5.6,-5.4 -4.7,-5.8 Q-3.8,-5.2 -2.8,-5.75 C-3,-11 -2.2,-18.5 .4,-24.6 Z',
    'M-1.2,-25 C-4.6,-23.4 -6.5,-17.4 -6.4,-8.3 Q-5.5,-7.7 -4.6,-8.1 Q-3.7,-7.5 -2.75,-8.05 C-2.95,-12.6 -2.2,-18.7 .4,-24.6 Z',
  ];
  const CLOAK_FOLD_H7 = [
    'M-4.5,-19.5 C-5.4,-15 -5.6,-10 -5.3,-6 M-3,-18 C-3.4,-13.6 -3.4,-9.4 -3.3,-6',
    'M-4.5,-19.5 C-5.3,-15.6 -5.5,-11.6 -5.3,-8.4 M-3,-18 C-3.4,-14.2 -3.4,-11 -3.3,-8.3',
  ];

  // Hoplita (sesja): pancerz mięśniowy z brązu w ¾ (pierś z prawej), pterygi, chiton i płaszcz z wełny w kolorze drużyny,
  // nagolenniki, hełm koryncki z grzebieniem w kolorze drużyny, aspis z lambdą na plecach.
  function hoplite7(team, seed, tool, front) {
    const D = dye7(team);
    const sk = SKIN7[(seed >>> 3) & 1];
    const hair = HAIR7[(seed >>> 5) & 3];
    const light = lum7(team) > 0.55;
    const crestOl = shade(team, light ? -0.62 : -0.5);
    // Warianty z seed (jedna drużyna to nie klony): grzebień wysoki albo spływający na kark, osadzony prosto, cofnięty
    // albo pochylony do przodu (obrót wokół podstawy na kopule; inną sylwetkę widać też z daleka), płaszcz do pół
    // łydki albo za kolano, pełna albo krótka broda (spod policzków hełmu); skóra i włosy wyżej. Bez nowych elementów.
    const crest = (seed >>> 7) & 1;
    const cloakLen = (seed >>> 15) & 1;
    const tilt = [0, -8, 6][(seed >>> 19) % 3];
    const onDome = (d) => (tilt ? placeD(d, tilt, [0.4, -31.2], [0.4, -31.2]) : d);
    const crestD = onDome(CREST7[crest]);
    const beard = (seed >>> 13) & 1 ? BEARD_SHORT7 : BEARD_FULL7;
    let s = `<ellipse class="shadow" cx="0" cy="0" rx="8" ry="3"/>`;
    s += `<g class="fig sk7${W7_AB.helmUp ? ` hu${W7_AB.helmUpLoads ? ' hn' : ''}` : ''}" style="${D.vars}"><rect class="hit7" x="-4.8" y="-31.5" width="9.6" height="31.5" fill="none" pointer-events="all"/>`;
    s += banner7(team, true);
    // aspis: obręcz z brązu z ciemnym obrysem, lico w kolorze drużyny, kopulasty połysk, lambda
    s += `<g class="shield"><ellipse cx="-4.2" cy="-18.3" rx="7.1" ry="7.7" fill="${team}" class="wrm" stroke="url(#w-rim)" stroke-width="1.7"/>`
      + `<ellipse cx="-4.2" cy="-18.3" rx="7.95" ry="8.55" fill="none" stroke="${light ? '#2a1a08' : '#3a2410'}" stroke-width=".42"/>`
      + `<ellipse class="wdm" cx="-4.2" cy="-18.3" rx="6.25" ry="6.85" fill="url(#w-dm)" stroke="${light ? 'rgba(30,10,2,.8)' : 'rgba(40,14,4,.45)'}" stroke-width="${light ? 0.55 : 0.42}"/>`
      + '<path d="M-6.7,-14.9 L-4.2,-21.6 L-1.7,-14.9" fill="none" stroke="#f3e5c4" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></g>';
    // płaszcz za plecami (dwie długości z seed); klasy w jednym atrybucie (drugi parser HTML gubi, a z nim bliźniaka -m)
    s += `<path d="${CLOAK_H7[cloakLen]}"${cls7('ck7', D.tk)}/>`;
    s += line7(CLOAK_FOLD_H7[cloakLen], D.fold, 0.4, 0.5).replace('<path ', '<path class="ck7" ');
    s += leg7(true, true, sk) + leg7(false, true, sk);
    s += kneel7(true, sk, D.tk);
    // chiton (len) do pół uda, rąbek zakrywa osie bioder; gęste pionowe fałdy
    s += `<path d="M-3.85,-17.3 L4.6,-17.3 C5,-15.4 5.3,-12.6 5.6,-10.75 Q4.1,-10.35 2.6,-10.6 Q1,-10.3 -.6,-10.6 Q-2.2,-10.35 -4.3,-10.7 C-4.4,-12.8 -4.25,-15.4 -3.85,-17.3 Z"${D.tm}/>`;
    s += line7('M-2.6,-16.6 L-3,-10.9 M-1.2,-16.6 L-1.4,-10.7 M.4,-16.6 L.4,-10.6 M2,-16.5 L2.3,-10.7 M3.6,-16.4 L4.2,-10.8', D.fold, 0.32, 0.5);
    // pterygi: pasy skóry pod pancerzem (jedna ścieżka, przerwy między pasami)
    let pt = '';
    for (let i = 0; i < 7; i++) {
      const x0 = -3.85 + i * 1.27;
      const lean = (i - 3) * 0.1;
      pt += `M${r2(x0)},-17.4 L${r2(x0 + 1.1)},-17.4 L${r2(x0 + 1.12 + lean)},-13.9 Q${r2(x0 + 0.56 + lean)},-13.5 ${r2(x0 + lean)},-13.9 Z `;
    }
    s += `<path d="${pt.trim()}"${PTERYX7}/>`;
    // pancerz mięśniowy w ¾: pierś wypukła z prawej (przód), plecy z lewej; linia białą i łuk żeber
    s += `<path d="M-2.7,-24.9 C-1,-25.4 2,-25.5 3.6,-24.9 C4.6,-24.2 5,-22.9 4.85,-21.6 C4.7,-20.3 4.2,-19.6 4.05,-19 C3.95,-18.3 4.25,-17.5 4.55,-16.85 L-3.75,-16.85 C-3.5,-17.6 -3.45,-18.4 -3.6,-19.2 C-3.9,-20.6 -3.95,-22.4 -3.6,-23.6 C-3.4,-24.3 -3.1,-24.7 -2.7,-24.9 Z"${BRONZE7}/>`;
    s += line7('M.2,-21.7 Q2.2,-20.3 4.5,-21.5 M2.6,-20.6 L2.8,-17.6 M.9,-19.2 Q2.7,-18.6 4.1,-19.2', '#6e4c18', 0.34, 0.8);
    // szyja, głowa: twarz, włosy i broda, oko; hełm koryncki z grzebieniem. Twarz, oko i brew (fc7) są całkiem pod
    // opuszczonym hełmem, więc figure.css ich wtedy nie maluje; spod hełmu widać tylko włosy i brodę.
    s += `<path d="${tube([[0.5, -24.4], [0.72, -25.6], [0.9, -26.6]], [2, 1.86, 1.8])}"${sk.face}/>`;
    s += `<g class="head"><path d="${FACE7}"${cls7('fc7', sk.face)}/><path d="${HAIR_LONG7}${beard}" fill="${hair}" stroke="#140b05" stroke-width=".25"/>`
      + `<ellipse class="eye7 fc7" cx="2.32" cy="-28.42" rx=".27" ry=".21" fill="#1e1006"/>` + line7(BROW_EAR7, '#3d2414', 0.28).replace('<path ', '<path class="fc7" ')
      + `<g class="hm7"><path d="${HELMET7}"${HELM7}/><path d="${EYEHOLE7}" fill="#1d0f06"/>`
      + `<path d="${crestD}" fill="${team}" stroke="${crestOl}" stroke-width="${light ? 0.5 : 0.42}"/><path d="${crestD}" fill="url(#w-cr)"/>`
      + line7(onDome(CREST_HAIR7[crest]), shade(team, light ? -0.5 : -0.38), 0.3, 0.75) + '</g></g>';
    s += front;
    s += arm7(sk, tool);
    // naramiennik pancerza nad barkiem (zakrywa staw, gdy ramię się obraca)
    s += `<path d="M-.4,-25.3 Q1.9,-26.3 3.5,-24.3 L3.05,-22.5 Q1.6,-23.6 -.2,-23.3 Z"${cls7('pd7', GREAVE7)}/>`;
    s += sleep7(true, sk, HAIR_LONG7, beard, team, D.tk, { m: D.tm, fold: D.fold }, null, null, seed >>> 5, crestD);
    return `${s}</g>`;
  }

  // Peltast (subagent): dorosły lekki piechur — eksomis spięta na lewym barku (prawy bark i pierś gołe), pas, wysokie
  // buty, pilos albo alopekis, pelta na plecach, czasem płaszcz; twarz z profilu z brodą.
  function peltast7(team, seed, tool, front) {
    const sk = SKIN7[(seed >>> 3) & 1];
    const hair = HAIR7[(seed >>> 5) & 3];
    const D = dye7(team);
    const tunic = { m: D.tunic, fold: D.fold };
    const fox = (seed >>> 2) & 1;
    const cap = fox ? ALOPEKIS7 : PILOS7;
    const capM = fox ? fill7('wtn', 'w-tn', '#5c2a12', 0.35) : LEATHER7;
    const cloak = (seed >>> 11) % 3 === 0 ? null : D.tk;
    const beard = (seed >>> 13) & 1 ? BEARD_SHORT7 : BEARD_FULL7;
    const p = W7_AB.helperScale === 1.25 ? 'p125' : 'p11';
    let s = `<ellipse class="shadow" cx="0" cy="0" rx="7.6" ry="2.9"/>`;
    s += `<g class="fig sk7 ${p}" style="${D.vars}"><rect class="hit7" x="-4.6" y="-32" width="9.2" height="32" fill="none" pointer-events="all"/>`;
    s += banner7(team, false);
    // pelta (półksiężyc z wikliny obciągniętej skórą) na plecach
    const pelta = 'M-9.4,-23.4 Q-4.5,-18.8 .2,-23.4 Q-.3,-13 -4.6,-12.3 Q-8.9,-13 -9.4,-23.4 Z';
    s += `<g class="shield"><path d="${pelta}" fill="${team}" stroke="${lum7(team) > 0.55 ? '#2a1a08' : '#4a2f14'}" stroke-width=".85" stroke-linejoin="round"/><path class="wdm" d="${pelta}" fill="url(#w-dm)"/>`
      + '<path d="M-8.6,-22.3 Q-4.5,-18 -.6,-22.3" fill="none" stroke="#b98a3c" stroke-width=".5" opacity=".9"/></g>';
    if (cloak) {
      s += `<path d="M-1,-24.8 C-4.2,-23 -5.8,-18 -5.9,-9.4 Q-4.9,-8.9 -4,-9.3 Q-3.1,-8.8 -2.3,-9.3 C-2.6,-14 -1.8,-19.6 .3,-24.4 Z"${cls7('ck7', cloak)}/>`;
      s += line7('M-4,-19.6 C-4.8,-16 -5,-12.6 -4.8,-9.6', D.fold, 0.38, 0.5).replace('<path ', '<path class="ck7" ');
    }
    s += leg7(true, false, sk) + leg7(false, false, sk);
    s += kneel7(false, sk, cloak);
    // tors: gołe prawe ramię i pierś, eksomis ukośnie od lewego barku pod prawą pachę, do pół uda; pas
    s += `<path d="M-2.6,-24.7 C-.9,-25.3 2.1,-25.4 3.5,-24.7 C4.4,-24 4.7,-22.7 4.5,-21.4 C4.3,-20.2 4,-19 3.9,-17.6 L-3.4,-17.6 C-3.6,-19.6 -3.8,-22.2 -2.6,-24.7 Z"${sk.face}/>`;
    s += `<path d="M-2.8,-24.8 C-1.6,-25.1 -.4,-25.1 .4,-24.6 C1.4,-23.2 2.8,-21.6 4.5,-20.9 C4.2,-19.6 4.1,-18.4 4.3,-17.2 C4.7,-15.2 5.1,-12.6 5.4,-10.75 Q3.9,-10.3 2.4,-10.6 Q.8,-10.3 -.7,-10.6 Q-2.3,-10.35 -4.2,-10.7 C-4.3,-13 -3.9,-15.6 -3.6,-17.6 C-3.9,-20 -3.8,-22.6 -2.8,-24.8 Z"${tunic.m}/>`;
    s += line7('M-1.6,-23.6 L-2.1,-18.2 M1,-21.8 L1.2,-18.2 M-2.6,-16.6 L-3,-10.9 M-.8,-16.6 L-1,-10.7 M1,-16.6 L1.1,-10.6 M2.8,-16.5 L3.2,-10.7', tunic.fold, 0.32, 0.5);
    s += '<path d="M-3.75,-17.95 L4.25,-17.95 L4.4,-16.85 L-3.7,-16.85 Z" fill="#3a2414" stroke="#1c1008" stroke-width=".2"/>';
    s += `<path d="${tube([[0.5, -24.4], [0.72, -25.6], [0.9, -26.6]], [1.9, 1.78, 1.72])}"${sk.face}/>`;
    s += `<g class="head"><path d="${FACE7}"${sk.face}/><path d="${HAIR_SHORT7}${beard}" fill="${hair}" stroke="#140b05" stroke-width=".25"/>`
      + `<ellipse class="eye7" cx="2.32" cy="-28.42" rx=".27" ry=".21" fill="#1e1006"/>` + line7(BROW_EAR7, '#3d2414', 0.28)
      + `<path d="${cap}"${capM}/></g>`;
    s += front;
    s += arm7(sk, tool);
    // mięsień naramienny gołego barku nad stawem
    s += `<path d="M-.5,-25.1 Q1.6,-26 3.1,-24.5 Q3.2,-23.2 2.7,-22.4 Q1.4,-23.4 -.3,-23.2 Z"${cls7('pd7', sk.thin)}/>`;
    s += sleep7(false, sk, HAIR_SHORT7, beard, team, cloak || tunic.m, tunic, cap, capM, seed >>> 5);
    return `${s}</g>`;
  }

  // Narzędzia w kanonie 7 (A.W7_TOOLS): układ ramienia (bark w 0,0, ramię zwisa w +y), dłoń w (0; 11,2). Każde
  // w <g class="t7"> bez atrybutu transform: figure.css obraca je per rodzaj albo czynność (R2), a .tool zostaje
  // dla animacji silnika (thrust, przeciwobrót w Skarbcu).
  const SHAFT7 = '#6b4a2a';
  const THRUST_BACK7 = 24;
  const T7 = (s, cls = '') => `<g class="t7${cls ? ` ${cls}` : ''}">${s}</g>`;
  const along = (d) => rotD(d, 19, 0, 11.2);
  const W7_TOOLS = {
    // włócznia (dory) w marszu: pochylona grotem w przód (na wysokości oczu przed nosem), stopka nad ziemią.
    // Peltast niesie z tego samego rysunku krótszy oszczep (ok. 28 j., stopka przy kolanie, grot tuż nad głową):
    // figure.css skraca drzewce z obu stron (stroke-dasharray) i przesuwa grot i stopkę wzdłuż drzewca.
    spear: T7(`<path class="jv7s" d="${along('M0,10.6 L0,-23.6')}" stroke="${SHAFT7}" stroke-width=".8" fill="none"/>`
      + `<path class="jv7h" d="${along('M0,-27.6 C.78,-26.5 .86,-25 .48,-23.6 L-.48,-23.6 C-.86,-25 -.78,-26.5 0,-27.6 Z')}" fill="url(#w-tip)" stroke="#56390f" stroke-width=".3"/>`
      + `<path class="jv7b" d="${along('M-.42,10.5 L.42,10.5 L0,12.1 Z')}" fill="#7a5420"/>`, 'sp7'),
    // włócznia w pchnięciu: wzdłuż ramienia (thrust przesuwa .tool o 7 wzdłuż +y); drzewce idzie pod ramieniem
    // i dalej nad barkiem do tyłu (chwyt nad barkiem, cała dory ok. 39 j.), grot w spoczynku dotyka kukły. Drzewce
    // rysowane od grotu do tyłu: peltast (oszczep ok. 25 j.) pokazuje tylko jego przednią część (figure.css, th7s).
    thrust: T7(`<path class="th7s" d="M0,12.9 L0,-${THRUST_BACK7}" stroke="${SHAFT7}" stroke-width=".8" fill="none"/>`
      + '<path d="M0,15.4 C.72,14.6 .82,13.6 .5,12.8 L-.5,12.8 C-.82,13.6 -.72,14.6 0,15.4 Z" fill="url(#w-tip)" stroke="#56390f" stroke-width=".3"/>'),
    // młot kowalski: trzonek 8,5 od dłoni do środka obucha, obuch 2,2 × 1,2
    hammer: T7(`<path d="M0,10.1 L0,19.2" stroke="${SHAFT7}" stroke-width=".7" fill="none"/>`
      + '<path d="M-1.15,19.08 Q-1.2,19.7 -1.15,20.32 L1.15,20.32 Q1.22,19.7 1.15,19.08 Z" fill="#53545c" stroke="#24252a" stroke-width=".3"/>'),
    // plan (budowa): arkusz z dwoma wałkami, dłoń przy górnej krawędzi
    scroll: T7('<path d="M-2.9,11.6 L2.9,11.6 L2.9,15.2 L-2.9,15.2 Z" fill="#efe1bd" stroke="#8a6b3c" stroke-width=".4"/>'
      + '<path d="M-3.75,11.1 Q-3.3,10.8 -2.85,11.1 L-2.85,15.7 Q-3.3,16 -3.75,15.7 Z M2.85,11.1 Q3.3,10.8 3.75,11.1 L3.75,15.7 Q3.3,16 2.85,15.7 Z M-1.9,12.7 L1.6,12.7 M-1.9,13.7 L1.9,13.7 M-1.9,14.6 L.6,14.6" fill="#d4bb86" stroke="#8a6b3c" stroke-width=".36"/>'),
    // wskaźnik do czytania (Biblioteka: zwój leży na pulpicie)
    pointer: T7('<path d="M-.1,10.4 L.42,15.9" stroke="#5a3b1c" stroke-width=".42" stroke-linecap="round" fill="none"/>'),
    // rylec (Pisarnia: tabliczka leży na pulpicie)
    stylus: T7('<path d="M-.15,10.2 L.4,14.5" stroke="#3a2a1a" stroke-width=".45" stroke-linecap="round" fill="none"/>'),
    // pędzel z farbą (kolor farby zmienia style.css przez .paint)
    brush: T7(`<path d="M0,10.4 L0,17.8" stroke="#7a5230" stroke-width=".62" fill="none"/>`
      + '<path class="paint" d="M-.48,17.6 Q-.62,18.9 0,19.9 Q.62,18.9 .48,17.6 Z"/>'),
    // amfora transportowa (10,5 j.) trzymana za szyjkę, dwa ucha; w noszeniu figure.css obraca ją za stopkę (amph7)
    amphora: T7('<path d="M-.55,10.7 L.55,10.7 L.5,11.3 L.62,12.4 C2,12.6 2.3,13.9 2.15,15.4 C2,17.4 1.1,19.4 .3,20.5 L0,21.2 L-.3,20.5 C-1.1,19.4 -2,17.4 -2.15,15.4 C-2.3,13.9 -2,12.6 -.62,12.4 L-.5,11.3 Z" fill="#a3542b" stroke="#5e2c12" stroke-width=".45"/>'
      + '<path d="M-.5,11.5 C-1.5,11.4 -1.9,12 -1.8,12.9 M.5,11.5 C1.5,11.4 1.9,12 1.8,12.9 M-2.1,15.2 Q0,15.6 2.1,15.2" fill="none" stroke="#5e2c12" stroke-width=".5"/>', 'amph7'),
    // skrzynia na głowie i barku (przystań i noszenie: ramię −165°, bark wysunięty w przód), dłoń na przedniej krawędzi
    crate: T7('<path d="M.3,6.8 L8.3,6.8 L8.3,12.9 L.3,12.9 Z" fill="#a8763f" stroke="#5c3a17" stroke-width=".5"/>'
      + '<path d="M.3,6.8 L8.3,12.9 M8.3,6.8 L.3,12.9 M.3,9.85 L8.3,9.85" fill="none" stroke="#5c3a17" stroke-width=".4"/>'),
    // zwój z pieczęcią (Pałac)
    sealed: T7('<path d="M-3.4,11.5 L3.4,11.5 Q3.9,12.4 3.4,13.3 L-3.4,13.3 Q-3.9,12.4 -3.4,11.5 Z" fill="#efe1bd" stroke="#8a6b3c" stroke-width=".45"/>'
      + '<circle cx="1.7" cy="13.9" r="1" fill="#b3201c" stroke="#5e0f0c" stroke-width=".3"/>'),
    // wiosło w dłoni: drzewce przez burtę, pióro w wodzie (łódź w rejsie)
    oar: T7(`<path d="M1.6,11.6 L-19.2,6.5" stroke="${SHAFT7}" stroke-width=".9" stroke-linecap="round" fill="none"/>`
      + '<path d="M-18.6,6.0 L-24.2,4.6 Q-24.5,5.3 -24.2,6.0 L-18.8,7.0 Z" fill="#7a5432" stroke="#4a2e14" stroke-width=".35"/>'),
    none: '',
  };

  // Gradienty postaci sk7 (prefiks w7-): kierunkowe mają bliźniaka -m, figure.css podstawia go postaciom odbitym.
  const w7Stops = (stops) => stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const w7Lin = (id, stops) => `<linearGradient id="w7-${id}" x1="0" y1="0" x2="1" y2="0">${w7Stops(stops)}</linearGradient>`
    + `<linearGradient id="w7-${id}-m" x1="1" y1="0" x2="0" y2="0">${w7Stops(stops)}</linearGradient>`;
  const W7_DEFS = [
    // skóra: kończyny (walec) w dwóch odcieniach i twarz drugiego odcienia (pierwszy ma w-sk)
    w7Lin('sk', [[0, '#a3704a'], [0.3, '#c58f62'], [0.6, '#e0ae80'], [0.8, '#cf9a6a'], [1, '#a06c46']]),
    w7Lin('sk2', [[0, '#8a5634'], [0.3, '#a8714a'], [0.6, '#c48a5c'], [0.8, '#b27b50'], [1, '#875433']]),
    w7Lin('sf2', [[0, '#7c4e30'], [0.34, '#9a663f'], [0.52, '#bb8355'], [0.8, '#cd9868'], [1, '#e0b082']]),
    // brąz matowy: nagolenniki i naramiennik (walec); chiton, eksomis i płaszcz to wełna w kolorze drużyny (dye7)
    w7Lin('bc', [[0, '#4e3410'], [0.28, '#8a6128'], [0.6, '#d0a258'], [0.76, '#b48640'], [1, '#5a3c12']]),
    // pterygi (pasy skóry pod pancerzem)
    w7Lin('tn2', [[0, '#6e4d22'], [0.38, '#8e6732'], [0.55, '#b08744'], [0.85, '#c39a55'], [1, '#d4ae6a']]),
  ].join('')
    // pancerz: połysk tylko na wypukłości piersi (prawy górny róg), maks. #e9c47a
    + '<radialGradient id="w7-br" cx=".68" cy=".3" r=".78"><stop offset="0" stop-color="#e9c47a"/><stop offset=".2" stop-color="#cfa257"/><stop offset=".48" stop-color="#a87a35"/><stop offset=".78" stop-color="#7a5422"/><stop offset="1" stop-color="#4e3410"/></radialGradient>'
    + '<radialGradient id="w7-br-m" cx=".32" cy=".3" r=".78"><stop offset="0" stop-color="#e9c47a"/><stop offset=".2" stop-color="#cfa257"/><stop offset=".48" stop-color="#a87a35"/><stop offset=".78" stop-color="#7a5422"/><stop offset="1" stop-color="#4e3410"/></radialGradient>'
    // światło z góry: cień pod rąbkiem na nodze (pionowy, więc bez bliźniaka)
    + '<linearGradient id="w7-ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0f04" stop-opacity=".5"/><stop offset="1" stop-color="#1e0f04" stop-opacity="0"/></linearGradient>';

  const ZZZ7 = '<g class="zzz"><text x="-27" y="-12">z</text><text x="-20" y="-21">z</text><text x="-12" y="-31">Z</text></g>';
  // Rysunek postaci dla silnika (THEME.figure.render): tył łodzi, postać (burta w niej, przed ramieniem), „zzz”.
  function figure7({ color, hero, toolKey, seed = 0, zzz = false, boat = true }) {
    const team = /^#[0-9a-f]{6}$/i.test(color) ? color : '#a3241f';
    const tool = W7_TOOLS[toolKey] ?? '';
    const front = boat ? gunwale7(color) : '';
    const body = hero ? hoplite7(team, mix7(seed), tool, front) : peltast7(team, mix7(seed), tool, front);
    return (boat ? boatBack(color) : '') + body + (zzz ? ZZZ7 : '');
  }

  Object.assign(A, { tube, W7_TOOLS, figure7, hoplite7, peltast7 });
  A.DEFS += W7_DEFS;
  // Postać sk7 tylko w samym Antyku: reguły póz są w themes/antyk/figure.css (html[data-theme="antyk"]), więc styl
  // pochodny bez własnej postaci (Ateny w budowie) zostaje przy dawnej postaci rdzenia.
  if (document.documentElement.dataset.theme === 'antyk') {
    // Kit rysunkowy sk7 dla lalki ze stawami (themes/antyk/rig/): części tną te same ścieżki i materiały na kości.
    A.ak7 = {
      SKIN7, HAIR7, BRONZE7, GREAVE7, HELM7, LEATHER7, PTERYX7, dye7, fill7, line7, cls7, lum7, mix7, rotD, placeD, tube, shade,
      FACE7, HAIR_LONG7, HAIR_SHORT7, BEARD_FULL7, BEARD_SHORT7, BROW_EAR7, HELMET7, EYEHOLE7, CREST7, CREST_HAIR7, PILOS7,
      ALOPEKIS7, LEG7, GREAVE_D7, FOOT7, SOLE7, BOOT7, LACES7, ARM7, HAND7, CLOAK_H7, CLOAK_FOLD_H7, W7_TOOLS,
      boatBack, boatFront,
    };
    // Postać rysuje lalka ze stawami (window.AkRig, rig/engine.js); bez niej albo z ?rig=0 (zrzuty porównawcze) — sk7.
    const rig = () => (window.AkRig?.ready ? window.AkRig : null);
    KISThemes.register('antyk', {
      figure: {
        // Lalka nigdy nie rzuca; pusty wynik (np. brak części) też kończy się rysunkiem sk7, a nie pustym miejscem.
        render: (o) => (rig()?.render(o) || figure7(o)),
        tool: (key) => (rig() ? rig().loadTool(key) : (W7_TOOLS[key] ?? '')),
        toolOf: { archive: 'pointer', scribe: 'stylus', camp: 'none', sail: 'oar' },
        scale: { helper: W7_AB.helperScale },
        sleepHead: [-28, -12], // śpiący w obozie lalki (clips/camp.js); sk7 miał [−23,5; −15]
        legend: () => rig()?.legend?.() || null,
      },
    });
  }
})();

// ---------- malowane materiały i rekwizyty budowli (img/bld-*.webp, tylko sam Antyk) ----------
// Faktury (kamień w ciosach, tynk, dachówka lakońska, deski, płyty, płótno namiotu) to nakładki RGBA z samym detalem:
// ciemne i jasne piksele z alfą na barwie i świetle bryły (box/boxM), więc każdy budynek zostaje w swoim kolorze,
// a lewe lico dalej jest ciemniejsze od prawego. Rekwizyty (kukły, tarcze, stojak, amfory, skrzynie, lwy, posąg) to
// malowane duszki. Wypiek rysuje SVG w <img>, a taki obraz nie pobiera zasobów, więc pliki czytamy raz do data URI
// i wkładamy do wzorów: materiał raz (akm-*), lica dziedziczą go przez href z własnym przekształceniem, duszek to wzór
// na prostokąt (akp-*, objectBoundingBox). Wzory idą na początek A.DEFS i #defs: to samo id co kreski rdzenia
// (stoneL, tileR…), a pierwsze wygrywa. Do czasu wczytania (i bez plików) zostają kreski rdzenia i rysunki wektorowe.
// Ateny dziedziczą ten plik i mają własne materiały, stąd strażnik.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk' || !window.fetch) return;
  const A = window.Art;
  const root = window.KISBoot?.root || document.baseURI;
  const n1 = A.n1;
  // bok kafla materiału w px mapy (obraz skalowany do kafla; wypiek ma 3 px obrazu na 1 px mapy)
  const MATS = { stone: 84, plaster: 128, tile: 100, plank: 44, pave: 192, canvas: 72 };
  // duszki: [szerokość, wysokość] pliku (proporcja)
  const SPR = {
    dummy1: [100, 150], dummy2: [98, 150], shieldB: [54, 56], shieldR: [54, 56], rack: [128, 150], helmet: [43, 52],
    amph: [37, 84], amphS: [43, 76], crate: [76, 72], sack: [50, 60], barrel: [45, 64],
    lionR: [86, 132], krater: [64, 72], statue: [88, 250], monument: [275, 460],
    // poprawki-antyk (pliki img/pa-*.webp): sowa w tympanonie Biblioteki, winorośl na pergoli Pracowni malarza
    owl: [96, 99], vine: [240, 183], vineS: [80, 104],
  };
  const FILE = { owl: 'pa-owl', vine: 'pa-vine', vineS: 'pa-vineS' }; // inne niż bld-<nazwa>
  const uri = {};
  const read = (name) => fetch(new URL(`themes/antyk/img/${FILE[name] || `bld-${name}`}.webp`, root))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }))
    .then((u) => { uri[name] = u; }, (e) => console.warn('[antyk] malowany materiał', name, e));

  // Lica pionowe: ten sam skos co faktury rdzenia (linie wzdłuż ścian w rzucie ±26.565°); wierzchy: rzut pola
  // (64 jedn. wzoru = jedno pole wzdłuż osi).
  const SKEW = { L: 'skewY(26.565)', R: 'skewY(-26.565)' };
  function defs() {
    let s = '';
    for (const [m, w] of Object.entries(MATS)) {
      if (!uri[m]) continue;
      s += `<pattern id="akm-${m}" patternUnits="userSpaceOnUse" width="${w}" height="${w}"><image href="${uri[m]}" width="${w}" height="${w}" preserveAspectRatio="none"/></pattern>`;
    }
    const face = (id, m, t) => (uri[m] ? `<pattern id="${id}" href="#akm-${m}" patternTransform="${t}"/>` : '');
    for (const side of ['L', 'R']) {
      s += face(`stone${side}`, 'stone', SKEW[side]) + face(`plaster${side}`, 'plaster', SKEW[side]) + face(`plank${side}`, 'plank', SKEW[side]);
      s += face(`tile${side}`, 'tile', `${SKEW[side]} scale(1,.8)`) + face(`akcanvas${side}`, 'canvas', SKEW[side]);
    }
    s += face('paveT', 'pave', 'matrix(.5,.25,-.5,.25,0,0)') + face('plankT', 'plank', 'matrix(1,.5,-1,.5,0,0)');
    for (const k of Object.keys(SPR)) {
      if (uri[k]) s += `<pattern id="akp-${k}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="${uri[k]}" width="1" height="1" preserveAspectRatio="none"/></pattern>`;
    }
    return s;
  }
  A.akBldReady = Promise.all([...Object.keys(MATS), ...Object.keys(SPR)].map(read)).then(() => {
    const s = defs();
    if (!s) return;
    A.DEFS = s + A.DEFS;
    document.getElementById('defs')?.insertAdjacentHTML('afterbegin', s);
  });

  // Duszek stojący stopą w punkcie p (piksele mapy), wysokość h px. o: { flip, ax (0..1, punkt zaczepienia w poziomie),
  // ay (0..1 w pionie; 1 = spód), shadow (promień cienia kontaktowego, 0 = bez), rot (stopnie wokół zaczepienia) }.
  // '' gdy obraz się nie wczytał: wtedy wołający rysuje swój wektor.
  A.akSprite = (name, p, h, o = {}) => {
    if (!uri[name]) return '';
    const [iw, ih] = SPR[name];
    const w = (h * iw) / ih;
    const ax = o.ax ?? 0.5;
    const ay = o.ay ?? 1;
    const sh = o.shadow ? `<ellipse cx="${n1(p[0] - o.shadow * 0.25)}" cy="${n1(p[1] + 0.3)}" rx="${n1(o.shadow)}" ry="${n1(o.shadow * 0.38)}" fill="rgba(35,24,10,.3)"/>` : '';
    const tr = [`translate(${n1(p[0])},${n1(p[1])})`];
    if (o.rot) tr.push(`rotate(${o.rot})`);
    if (o.flip) tr.push('scale(-1,1)');
    return `${sh}<rect transform="${tr.join(' ')}" x="${n1(-w * ax)}" y="${n1(-h * ay)}" width="${n1(w)}" height="${n1(h)}" fill="url(#akp-${name})"/>`;
  };
  A.akHas = (name) => !!uri[name];

  // Dachówka na połaci: wzór kładziemy wzdłuż krawędzi połaci (rzędy wzdłuż okapu, gąsiory w dół spadku), a nie
  // pionowo jak skos rdzenia. Każda połać dostaje mały własny wzór dziedziczący akm-tile (tylko przekształcenie).
  // Górna krawędź na ekranie to kalenica (albo wyższy brzeg dachu pulpitowego). Bez obrazu zostaje wzór rdzenia.
  let roofN = 0;
  const ROOF_RE = /<polygon points="([^"]+)" fill="url\(#tile([LR])\)"([^>]*)\/>/g;
  A.akRoof = (svg) => {
    if (!uri.tile || typeof svg !== 'string' || svg.indexOf('url(#tile') < 0) return svg;
    return svg.replace(ROOF_RE, (all, pts, side, extra) => {
      const p = pts.trim().split(/\s+/).map((q) => q.split(',').map(Number));
      if (p.length < 4 || p.some((q) => q.length !== 2 || q.some((v) => !Number.isFinite(v)))) return all;
      const top1 = (p[0][1] + p[1][1]) / 2 < (p[3][1] + p[2][1]) / 2;
      const [t0, t1, b0, b1] = top1 ? [p[0], p[1], p[3], p[2]] : [p[3], p[2], p[0], p[1]];
      let ux = t1[0] - t0[0];
      let uy = t1[1] - t0[1];
      let vx = b0[0] - t0[0];
      let vy = b0[1] - t0[1];
      // Spadek połaci: z dwóch bocznych krawędzi ta bardziej prostopadła do okapu (poprawki-antyk: przy koszu, jak dach
      // pulpitowy Placu ćwiczeń, krawędź kosza szła po przekątnej i dachówka wychodziła jak mur z cegły)
      const wx = b1[0] - t1[0];
      const wy = b1[1] - t1[1];
      const perp = (x, y) => Math.abs(ux * y - uy * x) / (Math.hypot(x, y) || 1);
      if (perp(wx, wy) > perp(vx, vy) + 0.02) { vx = wx; vy = wy; }
      const lu = Math.hypot(ux, uy);
      const lv = Math.hypot(vx, vy);
      if (lu < 2 || lv < 2) return all;
      ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      if (Math.abs(ux * vy - uy * vx) < 0.25) return all;
      const id = `akr${++roofN}`;
      // kafel 100 jedn. wzoru: 16 gąsiorów co ok. 6 px wzdłuż okapu, 7 rzędów co ok. 11 px w dół połaci
      // (poprawki-antyk: drobniej, 0,7 × 0,6 — przy z4 duże kafle czytały się jak mur z cegły)
      const ku = 0.7;
      const kv = 0.6;
      const m = [ux * ku, uy * ku, vx * kv, vy * kv, t0[0], t0[1]].map((v) => Math.round(v * 1000) / 1000).join(',');
      return `<defs><pattern id="${id}" href="#akm-tile" patternTransform="matrix(${m})"/></defs><polygon points="${pts}" fill="url(#${id})"${extra}/>`;
    });
  };

  // Rekwizyty rdzenia Antyku w wersji malowanej (ta sama sygnatura; bez obrazu zostaje wektor).
  const { amphora, crate, dummy } = A;
  A.amphora = (gx, gy, k = 1, c) => A.akSprite(((gx * 7 + gy * 3) | 0) % 3 === 1 ? 'amphS' : 'amph', A.iso(gx, gy), 21 * k, { shadow: 5 * k }) || amphora(gx, gy, k, c);
  A.crate = (gx, gy, s = 0.42) => A.akSprite('crate', [A.iso(gx, gy)[0], A.iso(gx, gy)[1] + 16 * s], s * 66, { ay: 0.97, shadow: s * 30 }) || crate(gx, gy, s);
  A.dummy = (gx, gy) => A.akSprite(((gx + gy) * 5 | 0) % 2 ? 'dummy2' : 'dummy1', A.iso(gx, gy), 33, { shadow: 7 }) || dummy(gx, gy);
})();

// ---------- antyk-budowle-a: malowana architektura Pałacu, Biblioteki, Pisarni i Skarbca (img/bla-*.webp) ----------
// Elewacje (trzony i kapitele kolumn, tympanony, drzwi, okna, tablice) to obrazy rysowane wprost, prostokąt albo
// kształt z wzorem objectBoundingBox (blp-*); na ścianach przez macierz lica (onL/onR miejsc), więc obraz leży w
// płaszczyźnie ściany. Pasy belkowania, przegródki ze zwojami i inskrypcje to kafle (blm-*), każde użycie dostaje mały
// wzór z własnym przesunięciem i skalą. Wszystko wypieka się do bitmapy (zero kosztu w klatce). Bez pliku: '' i wektor.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk' || !window.fetch) return;
  const A = window.Art;
  const root = window.KISBoot?.root || document.baseURI;
  const n1 = A.n1;
  // [szerokość, wysokość] pliku (proporcja); kafle t* zaczynają się od 't' i małej litery po niej wielką
  const SPR = {
    shaftD: [68, 300], shaftI: [47, 280], capD: [96, 50], capI: [104, 53],
    tyPalace: [660, 153], tyArchive: [520, 122], tyTreasury: [560, 151], tyScribe: [340, 87],
    acroA: [35, 72], acro: [52, 80], acroB: [34, 72], antefix: [20, 36],
    doorBronze: [216, 230], winShut: [60, 100], oculus: [64, 64],
    rackTab: [134, 130], board: [218, 130], sheet1: [34, 44], sheet2: [34, 44], sheet3: [32, 44], sheet4: [31, 44],
    desk1: [101, 110], desk2: [101, 110], lectern: [74, 120], capsa: [32, 56], herm: [66, 160], louter: [68, 100], laurel: [56, 100],
    chestO: [79, 90], chestC: [85, 80], brazier: [90, 100], cypress: [48, 150], throne: [82, 120],
    tDoric: [144, 40], tCornice: [56, 28], tMeander: [26, 24], tShelf: [139, 120], tShelf2: [160, 80], tInscr: [256, 256], tAshlar: [174, 96], tPoly: [192, 192],
    mosaic: [200, 198], bench: [110, 68], hermPh: [68, 150], stele: [49, 110], tripod: [67, 110], trophy: [94, 80],
    doorTr2: [91, 180], doorNar: [34, 150], banner: [70, 200],
    tBalus: [64, 36], tLattice: [72, 36], tCarpet: [415, 64],
  };
  const isTile = (k) => /^t[A-Z]/.test(k);
  const uri = {};
  const read = (name) => fetch(new URL(`themes/antyk/img/bla-${name}.webp`, root))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }))
    .then((u) => { uri[name] = u; }, (e) => console.warn('[antyk] malowana architektura', name, e));
  // cień walca na malowanym trzonie: ciemniej z lewej, odblask z prawej (obraz jest oświetlony prawie równo)
  const SHADE = '<linearGradient id="blaColShade" x1="0" x2="1"><stop offset="0" stop-color="#2a1a0a" stop-opacity=".42"/><stop offset=".42" stop-color="#2a1a0a" stop-opacity=".04"/><stop offset=".74" stop-color="#fff2d8" stop-opacity=".14"/><stop offset="1" stop-color="#2a1a0a" stop-opacity=".14"/></linearGradient>';
  function defs() {
    let s = '';
    for (const [k, [w, h]] of Object.entries(SPR)) {
      if (!uri[k]) continue;
      s += isTile(k)
        ? `<pattern id="blm-${k}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><image href="${uri[k]}" width="${w}" height="${h}" preserveAspectRatio="none"/></pattern>`
        : `<pattern id="blp-${k}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="${uri[k]}" width="1" height="1" preserveAspectRatio="none"/></pattern>`;
    }
    return s ? s + SHADE : '';
  }
  const ready = Promise.all(Object.keys(SPR).map(read)).then(() => {
    const s = defs();
    if (!s) return;
    A.DEFS = s + A.DEFS;
    document.getElementById('defs')?.insertAdjacentHTML('afterbegin', s);
  });
  // structures.js czeka na A.akBldReady przed rysowaniem świata: doklejamy nasze pliki do tego czekania
  A.akBldReady = A.akBldReady ? Promise.all([A.akBldReady, ready]) : ready;
  A.blaHas = (k) => !!uri[k];

  // Duszek stopą w punkcie p, wysokość h (o.w: szerokość wprost, bez proporcji). o: ax, ay, flip, shadow — jak akSprite.
  A.blaSprite = (k, p, h, o = {}) => {
    if (!uri[k]) return '';
    const w = o.w ?? (h * SPR[k][0]) / SPR[k][1];
    const ax = o.ax ?? 0.5;
    const ay = o.ay ?? 1;
    const sh = o.shadow ? `<ellipse cx="${n1(p[0] - o.shadow * 0.25)}" cy="${n1(p[1] + 0.3)}" rx="${n1(o.shadow)}" ry="${n1(o.shadow * 0.38)}" fill="rgba(35,24,10,.3)"/>` : '';
    const tr = `translate(${n1(p[0])},${n1(p[1])})${o.flip ? ' scale(-1,1)' : ''}`;
    return `${sh}<rect transform="${tr}" x="${n1(-w * ax)}" y="${n1(-h * ay)}" width="${n1(w)}" height="${n1(h)}" fill="url(#blp-${k})"/>`;
  };
  // Prostokąt z obrazem w układzie lokalnym (np. na licu ściany); '' bez pliku.
  A.blaRect = (k, x, y, w, h, extra = '') => (uri[k] ? `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="url(#blp-${k})"${extra}/>` : '');
  // Dowolny kształt wypełniony obrazem rozciągniętym na jego ramkę (tympanon w trójkącie szczytu).
  A.blaShape = (k, d, extra = '') => (uri[k] ? `<path d="${d}" fill="url(#blp-${k})"${extra}/>` : '');
  // Pas z kafla: prostokąt (x, y, len, h) w układzie lokalnym, kafel przeskalowany do wysokości h, początek w x
  // (o.phase przesuwa wzór w px). o.tile: wysokość kafla w px mapy zamiast h (mur: kafel od dołu ściany).
  // o.dark: przyciemnienie (lewe lico w cieniu).
  let bandN = 0;
  A.blaBand = (k, x, y, len, h, o = {}) => {
    if (!uri[k] || len <= 0 || h <= 0) return '';
    const id = `bla${++bandN}`;
    const sc = (o.tile ?? h) / SPR[k][1];
    const r = `x="${n1(x)}" y="${n1(y)}" width="${n1(len)}" height="${n1(h)}"`;
    return `<defs><pattern id="${id}" href="#blm-${k}" patternTransform="translate(${n1(x + (o.phase || 0))},${n1(o.tile ? y + h : y)}) scale(${Math.round(sc * 1e4) / 1e4})"/></defs><rect ${r} fill="url(#${id})"/>`
      + (o.dark ? `<rect ${r} fill="rgba(36,22,8,${o.dark})"/>` : '');
  };
  // Malowany mur na dwóch widocznych licach bryły (gx, gy, w, d, h, z jak A.box): prawe w świetle, lewe przyciemnione.
  // o.tile: wysokość kafla w px mapy (domyślnie 48), o.shade: cień lewego lica, o.lit: cień prawego.
  const U = 35.78;
  A.blaWalls = (k, gx, gy, w, d, h, z = 0, o = {}) => {
    if (!uri[k]) return '';
    const t = o.tile ?? 48;
    const [rx, ry] = A.iso(gx + w, gy + d, z);
    const [lx, ly] = A.iso(gx, gy + d, z);
    return `<g transform="matrix(.894,-.447,0,1,${n1(rx)},${n1(ry)})">${A.blaBand(k, 0, -h, d * U, h, { tile: t, dark: o.lit ?? 0 })}</g>`
      + `<g transform="matrix(.894,.447,0,1,${n1(lx)},${n1(ly)})">${A.blaBand(k, 0, -h, w * U, h, { tile: t, phase: 37, dark: o.shade ?? 0.2 })}</g>`;
  };
  // g-antyk-budowle: dowolny wielokąt lica (pts, piksele mapy) wypełniony kaflem k położonym skosem ściany:
  // side 'L' — ściana wzdłuż x, 'R' — wzdłuż y; lewy górny róg kafla w punkcie o, wysokość kafla t px; dark — cień.
  let faceN = 0;
  A.blaFace = (k, pts, side, o, t, dark = 0) => {
    if (!uri[k] || !isTile(k)) return '';
    const q = t / SPR[k][1];
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    const id = `blf${++faceN}`;
    return `<defs><pattern id="${id}" href="#blm-${k}" patternTransform="matrix(${r4(0.894 * q)},${r4((side === 'L' ? 0.447 : -0.447) * q)},0,${r4(q)},${n1(o[0])},${n1(o[1])})"/></defs>${A.poly(pts, `url(#${id})`)}`
      + (dark ? A.poly(pts, `rgba(36,22,8,${dark})`) : '');
  };
  // Malowany trzon kolumny: dół (x, yb) o promieniu rb, góra yt o promieniu rt, lekka entaza; kind 'D' dorycki, 'I' joński.
  A.blaShaft = (kind, x, yb, yt, rb, rt) => {
    const k = kind === 'I' ? 'shaftI' : 'shaftD';
    if (!uri[k]) return '';
    const hs = yb - yt;
    const d = `M${n1(x - rb)},${n1(yb)} Q${n1(x - rb * 1.04)},${n1(yb - hs * 0.45)} ${n1(x - rt)},${n1(yt)} L${n1(x + rt)},${n1(yt)} Q${n1(x + rb * 1.04)},${n1(yb - hs * 0.45)} ${n1(x + rb)},${n1(yb)} A${n1(rb)},${n1(rb * 0.46)} 0 0 1 ${n1(x - rb)},${n1(yb)} Z`;
    return `<path d="${d}" fill="url(#blp-${k})"/><path d="${d}" fill="url(#blaColShade)"/>`;
  };
  // Kapitel (albo baza) jako elewacja: środek u dołu w (x, yb), szerokość w, wysokość h.
  A.blaCap = (k, x, yb, w, h) => A.blaRect(k, x - w / 2, yb - h, w, h);

  // Ciepły poros zamiast wybielonego marmuru: jasne, prawie szare barwy (r ≥ g ≥ b) przesuwamy ku ochrze, tym mocniej,
  // im mniej mają własnej barwy. Złoto, glina, purpura i srebro (b > r) zostają. Działa na gotowym rysunku kawałków.
  const W = [0.93, 0.84, 0.69];
  const warmHex = (all, hex) => {
    const v = parseInt(hex, 16);
    const r = v >> 16;
    const g = (v >> 8) & 255;
    const b = v & 255;
    if (r < g || g < b || r < 150) return all;
    const k = Math.max(0, 1 - (r - b) / 255 / 0.3) * Math.min(1, (r - 150) / 60);
    if (k <= 0) return all;
    const c = [r, g, b].map((q, i) => Math.round(q * (1 - k * (1 - W[i]))));
    return `#${((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1)}`;
  };
  const HEX = /#([0-9a-fA-F]{6})(?![0-9a-zA-Z_-])/g;
  A.blaWarm = (pieces) => {
    for (const p of pieces) if (p && typeof p.s === 'string') p.s = p.s.replace(HEX, warmHex);
    return pieces;
  };
})();

// ---------- antyk-budowle-b: malowane rekwizyty i faktury Kuźni, Pracowni malarza, Przystani, Przystani łodzi,
// Obozowiska i Placu ćwiczeń (img/blb-*.webp) ----------
// Duszki (blb-<nazwa>) to wzory objectBoundingBox na prostokąt, jak akSprite. Faktury: glina pod wapnem w miejsce
// fabrycznej cegły rdzenia (brickL/R), mocniejsze deski przystani i gruby splot płótna (podmieniają akm-plank
// i akm-canvas, więc lica plankL/R i akcanvasL/R biorą nowe), zwietrzała dachówka (akm-tileW) i rząd gąsiorów na
// kalenicy każdej połaci (Art.akRoof). Nasze wzory idą na początek defs PO wzorach bloku bld-* (pierwszy wygrywa).
// Wszystko się wypieka (zero kosztu w klatce). Bez pliku: '' i wektor.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk' || !window.fetch) return;
  const A = window.Art;
  const root = window.KISBoot?.root || document.baseURI;
  const n1 = A.n1;
  // [szerokość, wysokość] pliku (proporcja)
  const SPR = {
    kiln: [305, 380], bellows: [173, 150], anvil: [88, 110], coal: [163, 90], ore: [74, 72], logs: [129, 100], bars: [115, 72], tools: [156, 120],
    aspis1: [51, 64], aspis2: [51, 64], aspis3: [51, 64], aspis4: [51, 64], aspis5: [51, 64],
    pavilion: [754, 520], tentR: [414, 300], tentW: [421, 300],
    tripod: [104, 130], spears: [123, 190], chest: [90, 90], skin: [56, 80], jug: [42, 70],
    hullup: [270, 260], beached: [289, 200], oars: [83, 190], rope: [94, 70], basket: [68, 70], net: [177, 90], pitch: [80, 90], anchor: [59, 72], winch: [125, 110],
    cart: [178, 150], timber: [165, 130], bales: [113, 120], arack: [213, 120], bollard: [60, 80], rope2: [94, 70], sign: [87, 110], table: [138, 140],
    ptable: [162, 150], shelf: [147, 240], bust: [109, 210], kore: [62, 150], panels: [96, 110], bucket: [65, 80], flowers: [75, 90],
    discus: [67, 50], bench: [149, 110], trough: [145, 110], herm: [76, 200], rake: [110, 110], roller: [120, 110], obasket: [111, 80],
    armour: [85, 190], grind: [102, 110], barrel2: [68, 90], srack: [112, 220], scrate: [92, 80], greaves: [90, 80], stump: [59, 90],
    easel1: [92, 160], easel2: [93, 160], easel3: [94, 160], palette: [67, 56], boards: [77, 80], hydria: [60, 90],
    trireme: [763, 600],
    boatF: [115, 130], medT: [70, 72], medD: [69, 72], medP: [70, 72],
    crane: [312, 300], pherm: [90, 190], pillar: [70, 180], fishes: [185, 110],
    floats: [73, 60], // g-antyk-budowle: korki sieci; hullup i anchor przemalowane (bez oka, kamień z otworem)
  };
  // faktury: bok kafla w px mapy (plank i canvas jak w bloku bld-*, żeby skala lic się nie zmieniła)
  const MAT = { brick: 84, tileW: 100, plank: 44, canvas: 72 };
  const RIDGE = [256, 98];
  // obrazy spoza blb-*: łódź z klipu rejsu (rig/clips/sail.js), żeby łodzie przycumowane wyglądały jak te w rejsie
  const FILE = { mboat: 'prop-boat' };
  const uri = {};
  const read = (name) => fetch(new URL(`themes/antyk/img/${FILE[name] || `blb-${name}`}.webp`, root))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((b) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }))
    .then((u) => { uri[name] = u; }, (e) => console.warn('[antyk] malowane rekwizyty', name, e));
  const SKEW = { L: 'skewY(26.565)', R: 'skewY(-26.565)' };
  function defs() {
    let s = '';
    for (const [m, w] of Object.entries(MAT)) {
      if (uri[m]) s += `<pattern id="akm-${m}" patternUnits="userSpaceOnUse" width="${w}" height="${w}"><image href="${uri[m]}" width="${w}" height="${w}" preserveAspectRatio="none"/></pattern>`;
    }
    // cegła rdzenia (kreski) -> glina pod łuszczącym się wapnem, lica jak kamień
    if (uri.brick) for (const side of ['L', 'R']) s += `<pattern id="brick${side}" href="#akm-brick" patternTransform="${SKEW[side]}"/>`;
    if (uri.ridge) s += `<pattern id="akb-ridge" patternUnits="userSpaceOnUse" width="${RIDGE[0]}" height="${RIDGE[1]}"><image href="${uri.ridge}" width="${RIDGE[0]}" height="${RIDGE[1]}" preserveAspectRatio="none"/></pattern>`;
    for (const k of Object.keys(SPR)) {
      if (uri[k]) s += `<pattern id="akb-${k}" patternContentUnits="objectBoundingBox" width="1" height="1"><image href="${uri[k]}" width="1" height="1" preserveAspectRatio="none"/></pattern>`;
    }
    return s;
  }
  const loads = Promise.all([...Object.keys(SPR), ...Object.keys(MAT), 'ridge', ...Object.keys(FILE)].map(read));
  // po bloku bld-* (jego wzory akm-plank i akm-canvas muszą stać za naszymi)
  const ready = Promise.all([A.akBldReady, loads]).then(() => {
    const s = defs();
    if (!s) return;
    A.DEFS = s + A.DEFS;
    document.getElementById('defs')?.insertAdjacentHTML('afterbegin', s);
  });
  A.akBldReady = ready;
  A.blbReady = ready;
  A.blbHas = (k) => !!uri[k];

  // Duszek stopą w punkcie p, wysokość h. o: ax, ay (0..1), flip, shadow (promień cienia), w (szerokość wprost).
  A.blb = (k, p, h, o = {}) => {
    if (!uri[k]) return '';
    const w = o.w ?? (h * SPR[k][0]) / SPR[k][1];
    const ax = o.ax ?? 0.5;
    const ay = o.ay ?? 1;
    const sh = o.shadow ? `<ellipse cx="${n1(p[0] - o.shadow * 0.25)}" cy="${n1(p[1] + 0.3)}" rx="${n1(o.shadow)}" ry="${n1(o.shadow * 0.38)}" fill="rgba(35,24,10,.3)"/>` : '';
    const tr = `translate(${n1(p[0])},${n1(p[1])})${o.flip ? ' scale(-1,1)' : ''}`;
    return `${sh}<rect transform="${tr}" x="${n1(-w * ax)}" y="${n1(-h * ay)}" width="${n1(w)}" height="${n1(h)}" fill="url(#akb-${k})"/>`;
  };
  // Obraz wprost (<image>, bez wzoru) — dla części, które się ruszają i zostają w DOM poza wypiekiem (kołysząca się
  // trirema): przeglądarka rysuje gotową bitmapę zamiast wzoru przy każdej klatce. x, y — lewy górny róg.
  A.blbImage = (k, x, y, w, h) => (uri[k] ? `<image href="${uri[k]}" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" preserveAspectRatio="none"/>` : '');
  // Płaski duszek w płaszczyźnie ściany (tarcza na kołku, szyld, stojak z narzędziami): c — środek, side 'L' (lico ku +y)
  // albo 'R' (ku +x). o.ay jak wyżej (domyślnie środek).
  A.blbWall = (k, c, h, side, o = {}) => (uri[k]
    ? `<g transform="translate(${n1(c[0])},${n1(c[1])}) ${SKEW[side]}">${A.blb(k, [0, 0], h, { ay: 0.5, ...o })}</g>` : '');

  // Dachy: połać z data-akw (miejsca warsztatowe) dostaje zwietrzałą dachówkę, każda połać — rząd gąsiorów wzdłuż
  // górnej krawędzi (kalenica albo styk ze ścianą) i ciemniejszy pas okapu. Działa na wyniku Art.akRoof.
  const roof = A.akRoof;
  const OUT_RE = /<defs><pattern id="(akr\d+)" href="#akm-tile" patternTransform="matrix\(([^)]+)\)"\/><\/defs><polygon points="([^"]+)" fill="url\(#akr\d+\)"([^>]*)\/>/g;
  let ridgeN = 0;
  A.akRoof = (svg) => {
    const out = roof(svg);
    if (typeof out !== 'string' || out.indexOf('href="#akm-tile"') < 0) return out;
    return out.replace(OUT_RE, (all, id, mtx, pts, extra) => {
      let s = all;
      if (uri.tileW && extra.indexOf('data-akw') >= 0) s = s.replace('href="#akm-tile"', 'href="#akm-tileW"');
      if (!uri.ridge) return s;
      const p = pts.trim().split(/\s+/).map((q) => q.split(',').map(Number));
      if (p.length !== 4) return s;
      const top1 = (p[0][1] + p[1][1]) / 2 < (p[3][1] + p[2][1]) / 2;
      const [t0, t1, b0, b1] = top1 ? [p[0], p[1], p[3], p[2]] : [p[3], p[2], p[0], p[1]];
      const ux = t1[0] - t0[0];
      const uy = t1[1] - t0[1];
      const lu = Math.hypot(ux, uy);
      // kierunek w dół połaci: z macierzy wzoru dachówki (kolumna v), czyli ten sam spadek co rzędy
      const m = mtx.split(',').map(Number);
      const lv = Math.hypot(m[2], m[3]);
      if (lu < 6 || !lv) return s;
      const vx = m[2] / lv;
      const vy = m[3] / lv;
      const wR = 4.6; // szerokość rzędu gąsiorów (px wzdłuż spadku)
      const q = (a, t) => `${n1(a[0] + vx * t)},${n1(a[1] + vy * t)}`;
      const ku = 48 / RIDGE[0]; // 8 gąsiorów na 48 px
      const kv = wR / RIDGE[1];
      const r = `akk${++ridgeN}`;
      const M = [(ux / lu) * ku, (uy / lu) * ku, vx * kv, vy * kv, t0[0], t0[1]].map((v) => Math.round(v * 1000) / 1000).join(',');
      s += `<polygon points="${n1(b0[0])},${n1(b0[1])} ${n1(b1[0])},${n1(b1[1])} ${q(b1, -2.2)} ${q(b0, -2.2)}" fill="rgba(48,22,10,.22)"/>`;
      s += `<defs><pattern id="${r}" href="#akb-ridge" patternTransform="matrix(${M})"/></defs><polygon points="${n1(t0[0])},${n1(t0[1])} ${n1(t1[0])},${n1(t1[1])} ${q(t1, wR)} ${q(t0, wR)}" fill="url(#${r})"/>`;
      return s;
    });
  };
  // Znacznik połaci warsztatowych (zwietrzała dachówka) — wołają go miejsca na swoim rysunku przed Art.akRoof.
  A.blbWeather = (s) => (typeof s === 'string' ? s.replace(/fill="url\(#tile([LR])\)"/g, 'fill="url(#tile$1)" data-akw="1"') : s);
})();
