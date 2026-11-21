'use strict';
// Naparstkowo: części statusu rich (Opus, o*, Gemini Pro; NP_RIG_PARTS.sets.rich; spec §B.1). Brakujący klucz bierze base.
//   naparstek  polerowany mosiądz (n-br2), gęstsze radełko, grawerowany pasek 1,2 u nad rantem w kolorze drużyny
//              z kremową falką; projektant: lampka z kloszem w paski, pomocnik: szpilka ze złotą główką
//   tułów      len + kamizelka ze śliwkowego aksamitu (#5a3b5e) z trzema guzikami z masy perłowej (n-mop), złota sprzączka
//   szyja      szal z centymetra owinięty dwa razy, końce do kolan z mosiężnymi okuciami (koralowe kreski, bez cyfr)
//   nadgarstek poduszeczka na szpilki (pomidorek z trzema główkami) na dalszym nadgarstku
//   stopy      filcowe buciki z mosiężną sprzączką zamiast kokardki
(() => {
  const D = window.NpDraw;
  const P = window.NP_RIG_PARTS;
  const kit = P?.kit;
  if (!D || !kit) return;
  const { ell, r2, OV, INK, olX } = D;
  const { W, T, TM, far, svgOf, tapeScarf } = kit;

  // ---------- tułów: len, kamizelka, złoty pasek, szal z centymetra ----------
  const TORSO = W(D.torsoD);
  const TORSO_LINES = W('M-1.7,-22.4 C-2.05,-20.3 -2.3,-18.2 -2.5,-16');
  // kamizelka: obrys napierśnika z wycięciem w serek do środka piersi (x ≈ 1,5)
  const VEST = W('M-4.4,-23 C-3.6,-23.4 -2.9,-23.7 -2.2,-23.9 L.95,-18.4 L3.4,-23.95 C4.1,-23.65 4.7,-23.3 5.2,-23 C5.8,-19.8 6.4,-16.6 6.62,-14 L2.9,-14 L1.95,-13.2 L1,-14 L-5.67,-14 C-5.3,-17 -4.9,-20 -4.4,-23 Z');
  const VEST_EDGE = W('M-2.2,-23.9 L.95,-18.4 L1.95,-13.25 M.95,-18.4 L3.4,-23.95');
  const VEST_POCKET = W('M-4.3,-17.6 L-2.1,-17.75 M3.5,-17.8 L5.5,-17.65');
  const BUTTONS = [-17.85, -16.95, -16.05].map((y) => {
    const [bx, by] = [1.05 + (y + 17.85) * 0.19 - 0.3, y + 15];
    return `<circle class="nmop" cx="${r2(bx)}" cy="${r2(by)}" r=".45" fill="url(#n-mop)" stroke="#2e1c31" stroke-width=".16"/><circle cx="${r2(bx + 0.12)}" cy="${r2(by - 0.13)}" r=".13" fill="#fff"/>`;
  }).join('');
  const BELT = W('M-5.25,-15.7 L6.05,-15.7 L6.15,-14.2 L-5.35,-14.2 Z');
  const BUCKLE = W('M.6,-15.9 h1.1 q.3,0 .3,.3 v1.3 q0,.3 -.3,.3 h-1.1 q-.3,0 -.3,-.3 v-1.3 q0,-.3 .3,-.3 Z');
  const CHIN = W(D.pathT('M-2.7,-22.95 Q1.3,-19.5 5.15,-22.7 Q1.3,-21.15 -2.7,-22.95 Z', D.HEAD_M));
  const SC = { true: tapeScarf(true), false: tapeScarf(false) };
  // Kamizelka w jednym z czterech kolorów z ziarna (look.cloth): śliwkowa (dawny znacznik), morska, wiśniowa, oliwkowa.
  const VEST_C = [['#5a3b5e', '#8a6a94'], ['#2f5658', '#6a9294'], ['#6a2f3a', '#a2646e'], ['#6e6230', '#a69a62']];
  const vestOf = (c) => VEST_C[c.tier === 'rich' ? (c.look.cloth || 0) % VEST_C.length : 0];
  const torso = {
    ol: (c) => `${TORSO} ${SC[!!c.hero].ol}`,
    svg: (c) => `<path class="nln" d="${TORSO}" fill="url(#n-ln)" stroke="${INK}" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"/><path d="${TORSO}"${OV} fill-opacity=".6"/>`
      + `<path d="${TORSO_LINES}" fill="none" stroke="#b39b78" stroke-width=".38" stroke-opacity=".7" stroke-linecap="round"/>`
      + `<path d="${VEST}" fill="${vestOf(c)[0]}" stroke="#2e1c31" stroke-width=".42" stroke-linejoin="round"/><path d="${VEST}"${OV} fill-opacity=".85"/>`
      + `<path d="${VEST_EDGE}" fill="none" stroke="${vestOf(c)[1]}" stroke-width=".3" stroke-linecap="round"/><path d="${VEST_POCKET}" stroke="#2e1c31" stroke-width=".36" stroke-linecap="round"/>`
      + BUTTONS
      + `<path d="${BELT}" fill="#7a5236" stroke="#4e321f" stroke-width=".3"/><path d="${BUCKLE}" fill="none" stroke="#f3cf6e" stroke-width=".5"/>`
      + `<path d="${CHIN}" fill="#3a2440" fill-opacity=".17"/>`
      + SC[!!c.hero].svg,
  };

  // ---------- naparstek z polerowanego mosiądzu, grawerowany pasek drużyny ----------
  const BR2 = { body: 'url(#n-br2)', cls: 'nbr2', rim: '#f3cf6e', rimCls: '', stroke: '#3a260e' };
  // gęstsze radełko: rząd dołków między rzędami bazowymi (nad paskiem)
  const extraPits = (cx, rimY, w, h) => {
    const out = [];
    for (let j = 2; j < 9; j++) {
      const hj = 1.93 + j * 0.86;
      if (hj > h - 0.9) break;
      const Rj = (w / 2) * (1 - 0.26 * (hj / h)) - 0.5;
      const bj = 1.3 * (1 - 0.3 * (hj / h));
      for (let k = -6; k <= 6; k++) {
        const phi = ((k + 0.25 + (j % 2 ? 0.5 : 0)) * 16.5 * Math.PI) / 180;
        if (Math.abs(phi) > 1.25) continue;
        const cc = Math.cos(phi);
        out.push([cx + Rj * Math.sin(phi), rimY - hj + bj * cc * 0.85, 0.18 * (0.4 + 0.6 * cc), 0.16 * (0.55 + 0.45 * cc)]);
      }
    }
    return out;
  };
  // pasek: łuk przy rancie (ten sam wybrzuszony kształt co rant), fala z kremowej nici
  function bandOf(cx, rimY, w, h, c) {
    const yA = rimY - 1.1;
    const yB = rimY - 2.3;
    const R = (hj) => (w / 2) * (1 - 0.26 * (hj / h)) + 0.05;
    const ra = R(1.1);
    const rb = R(2.3);
    const d = `M${r2(cx - ra)},${r2(yA)} Q${r2(cx)},${r2(yA + 1.3)} ${r2(cx + ra)},${r2(yA)} L${r2(cx + rb)},${r2(yB)} Q${r2(cx)},${r2(yB + 1.22)} ${r2(cx - rb)},${r2(yB)} Z`;
    let wave = '';
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const u = -1 + (2 * i) / n;
      const x = cx + u * (ra + rb) / 2 * 0.92;
      const yc = (yA + yB) / 2 + 0.63 * (1 - u * u) + Math.sin(i * 1.7) * 0.26;
      wave += `${i ? ' L' : 'M'}${r2(x)},${r2(yc)}`;
    }
    return `<path d="${T(d)}" fill="${c.team}" stroke="${c.teamD}" stroke-width=".3" stroke-linejoin="round"/><path d="${T(wave)}" fill="none" stroke="#fbf1d8" stroke-width=".3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const TH_H = D.thimble(1, -30.6, 9.6, 7, TM, extraPits(1, -30.6, 9.6, 7), [[4.65, -38.25, 1.3, 0.5], [3.6, -33.5, 0.35, 1.6]], BR2);
  const TH_P = D.thimble(1, -30.6, 9, 6.4, TM, [[-2.15, -34.95, 0.24], ...extraPits(1, -30.6, 9, 6.4)], [[3.5, -33.4, 0.3, 1.4]], BR2);
  // lampka z kloszem w paski (koral i krem), złoty frędzel
  const shadeTop = (x) => -38.3 - 2.6 * Math.sqrt(Math.max(0, 1 - ((x - 4.65) / 2.25) ** 2));
  let stripes = '';
  for (const x0 of [2.75, 3.75, 4.75, 5.75]) {
    const x1 = x0 + 0.5;
    stripes += `M${r2(x0)},-38.25 L${r2(x0)},${r2(shadeTop(x0) + 0.15)} L${r2(x1)},${r2(shadeTop(x1) + 0.15)} L${r2(x1)},-38.25 Z `;
  }
  const LAMP = `<path class="nlamp" d="${T(ell([[4.65, -37.8, 5, 3.6]]))}" fill="url(#n-lamp)"/>`
    + `<path d="${T('M1.4,-37.9 L1.3,-40.55 L4.55,-41.5 L4.65,-40.95 M.9,-40.55 a.4,.4 0 1,0 .8,0 a.4,.4 0 1,0 -.8,0')}" fill="none" stroke="#b07f35" stroke-width=".6" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<path class="nlp" d="${T('M2.45,-38.3 Q2.55,-40.9 4.65,-40.9 Q6.75,-40.9 6.85,-38.3 Z')}" fill="url(#n-lp)" stroke="#8e3a2b" stroke-width=".5" stroke-linejoin="round" paint-order="stroke"/>`
    + `<path d="${T(stripes)}" fill="#fbecd6" fill-opacity=".9"/>`
    + `<path d="${T('M2.4,-38.3 L6.9,-38.3')}" stroke="#d6a64c" stroke-width=".55" stroke-linecap="round"/>`
    + `<path d="${T('M2.9,-38.1 l0,.7 M3.8,-38.1 l0,.8 M4.7,-38.1 l0,.7 M5.6,-38.1 l0,.8 M6.5,-38.1 l0,.7')}" stroke="#d6a64c" stroke-width=".26" stroke-linecap="round"/>`;
  const [px, py] = D.mPt(TM, [-5.05, -38.95]);
  const PIN = `<circle class="nlamp" cx="${r2(px)}" cy="${r2(py)}" r="${r2(3.2 * 0.92)}" fill="url(#n-lamp)"/>`
    + `<path d="${T('M-2.1,-35 L-4.8,-38.6')}" stroke="#8f8b82" stroke-width=".52" stroke-linecap="round"/>`
    + `<circle class="npinb" cx="${r2(px)}" cy="${r2(py)}" r="1" fill="url(#n-pinb)" stroke="#6b4a1e" stroke-width=".28"/>`;
  const thimble = {
    ol: (c) => (c.hero ? TH_H : TH_P).ol,
    svg: (c) => `<g class="hat">${c.hero ? TH_H.fill + bandOf(1, -30.6, 9.6, 7, c) + LAMP : TH_P.fill + bandOf(1, -30.6, 9, 6.4, c) + PIN}</g>`,
  };

  // ---------- poduszeczka na szpilki na dalszym nadgarstku ----------
  const CUSH_AT = [0.95, 3.1];
  const cushion = (r = 1.2) => {
    const [x, y] = CUSH_AT;
    return `<path d="M${r2(x - 0.6)},${r2(y - 0.2)} h1.2" stroke="#7a5236" stroke-width=".7" stroke-linecap="round"/>`
      + `<circle cx="${x}" cy="${y}" r="${r}" fill="#d8473a" stroke="#7a2219" stroke-width=".3"/><circle cx="${x}" cy="${y}" r="${r}"${OV}/>`
      + `<path d="M${r2(x - r * 0.55)},${r2(y - r * 0.8)} Q${r2(x - r * 0.75)},${y} ${r2(x - r * 0.5)},${r2(y + r * 0.85)} M${r2(x + r * 0.3)},${r2(y - r * 0.9)} Q${r2(x + r * 0.5)},${y} ${r2(x + r * 0.3)},${r2(y + r * 0.9)}" fill="none" stroke="#9c2f24" stroke-width=".18"/>`
      + `<path d="M${r2(x - 0.55)},${r2(y - r + 0.05)} L${x},${r2(y - r - 0.35)} L${r2(x + 0.55)},${r2(y - r + 0.05)}" fill="#6f8a4a" stroke="#3e5226" stroke-width=".15"/>`
      + `<path d="M${r2(x - 0.4)},${r2(y - 0.3)} l-.9,-1.2 M${r2(x + 0.3)},${r2(y - 0.5)} l.4,-1.4 M${r2(x + 0.7)},${r2(y + 0.1)} l1.2,-.7" stroke="#8f8b82" stroke-width=".2"/>`
      + `<circle cx="${r2(x - 1.35)}" cy="${r2(y - 1.55)}" r=".36" fill="#f6927f"/><circle cx="${r2(x + 0.72)}" cy="${r2(y - 1.95)}" r=".36" fill="#8f6fc0"/><circle cx="${r2(x + 1.95)}" cy="${r2(y - 0.65)}" r=".36" fill="#e4bd72"/>`;
  };
  const fa = {
    ol: (c) => (far(c) ? `${D.FOREARM} ${ell([[CUSH_AT[0], CUSH_AT[1], 1.3]])}` : D.FOREARM),
    svg: (c) => svgOf(P.sets.base.fa, c) + (far(c) ? cushion() : ''),
  };

  // ---------- buciki z mosiężną sprzączką ----------
  const BUCK = 'M.75,-1.5 h1.55 q.25,0 .25,.25 v1.05 q0,.25 -.25,.25 h-1.55 q-.25,0 -.25,-.25 v-1.05 q0,-.25 .25,-.25 Z';
  const STRAP = 'M.15,-1.35 Q1.6,-1.15 3,-.6 L2.9,-.1 Q1.5,-.6 .1,-.75 Z';
  const foot = {
    ol: D.SHOE,
    svg: (c) => (far(c) ? '' : olX(D.SHOE))
      + `<path d="${D.SHOE}" fill="${far(c) ? '#6f5a49' : '#82694f'}" stroke="#3f3024" stroke-width=".9" stroke-linejoin="round" paint-order="stroke"/><path d="${D.SHOE}"${OV} fill-opacity=".7"/>`
      + `<path d="${D.SOLE}" fill="#4a3828"/><path d="${STRAP}" fill="#4e3a2a"/>`
      + `<path d="${BUCK}" fill="none" stroke="#f3cf6e" stroke-width=".42"/><path d="M1.5,-1.3 v.95" stroke="#c99a45" stroke-width=".22"/>`,
  };

  // dół szala: końce od paska do kolan wiszą na fartuchu
  const apron = {
    ol: (c) => `${kit.olOf(P.sets.base.apron, c)} ${SC[!!c.hero].low.ol}`,
    svg: (c) => svgOf(P.sets.base.apron, c) + SC[!!c.hero].low.svg,
  };

  P.sets.rich = { ...(P.sets.rich || {}), torso, apron, thimble, fa, foot };
})();
