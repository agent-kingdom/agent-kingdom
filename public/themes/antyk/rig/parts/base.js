'use strict';
// Antyk: anatomia wspólna lalki (zestaw 'base' — zapas każdego rodzaju, statusu i stroju) oraz pomocniki rysunku
// części na AkRig.kit. Kończyny to te same „walce” sk7 (art.js: ARM7, LEG7, HAND7, FOOT7) pocięte na kości: każda
// część leży w układzie swojej kości (staw w (0,0), kość w +y). Dalsza strona (c.far) dostaje ciemniejszą nakładkę.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  if (!R?.part) return;
  const P = R.pivots;
  const n2 = (v) => Math.round(v * 100) / 100;

  // ---------- pomocniki (AkRig.kit) ----------
  // Ścieżka w bezwzględnych u pozy stojącej przeniesiona do układu kości o punkcie obrotu pv.
  const at = (pv, svg) => `<g transform="translate(${n2(-pv[0])},${n2(-pv[1])})">${svg}</g>`;
  const tube = (pts, ws) => window.Art.ak7.tube(pts, ws);
  // Walec kończyny z materiałem (atrybuty fill7/dye7, np. c.sk.limb).
  const limbTube = (pts, ws, mat) => `<path d="${tube(pts, ws)}"${mat}/>`;
  // Dalsza strona o ton ciemniej: wspólna półprzezroczysta nakładka zamiast drugiego kompletu gradientów (jak leg7).
  const farShade = (d, op = 0.24) => `<path d="${d}" fill="rgba(28,14,4,${op})"/>`;
  // Skóra postaci (dwa odcienie z ziarna) — { limb, thin, face }.
  const skinFor = (c) => c.sk || c.ak7.SKIN7[(c.mix >>> 3) & 1];
  // Kończyna: walec skóry (albo podanego materiału) + nakładka dalszej strony.
  const limb = (c, pts, ws, mat) => {
    const d = tube(pts, ws);
    return `<path d="${d}"${mat || skinFor(c).limb}/>${c.far ? farShade(d) : ''}`;
  };
  // Warianty hoplity z ziarna (te same bity co hoplite7): grzebień wysoki albo spływający, pochylenie grzebienia,
  // długość płaszcza, broda.
  const looks = (c) => ({
    crest: (c.mix >>> 7) & 1,
    cloakLen: (c.mix >>> 15) & 1,
    tilt: [0, -8, 6][(c.mix >>> 19) % 3],
  });
  // Hełm koryncki z grzebieniem w barwie drużyny, w układzie GŁOWY. variant: { crest, tilt } (domyślnie z ziarna),
  // { gild: true } złocony, { double: true } dwa grzebienie, { transverse: true } grzebień poprzeczny (lochagos),
  // { plain: true } bez włosia na grzebieniu, { tall: [sx, sy] } grzebień powiększony od nasady (król).
  // Grupa .ak-helm.hm7: rig.css zsuwa ją na ciemię albo chowa.
  function helmetGroup(c, variant = {}) {
    const A = c.ak7;
    const L = { ...looks(c), ...variant };
    const ras = sprHelm(c, L);
    if (ras) return at(P.neck, `<g class="ak-helm hm7">${ras}</g>`);
    // { dull: true } — straż króla: grzebień przygaszony (ciemniejsza barwa drużyny, bez włosia), żeby król czytał się pierwszy.
    const crestFill = L.dull ? A.shade(c.team, -0.34) : c.team;
    const crestOl = A.shade(c.team, c.light ? -0.62 : -0.5);
    const onDome = (d) => (L.tilt ? A.placeD(d, L.tilt, [0.4, -31.2], [0.4, -31.2]) : d);
    const mat = L.gild ? A.fill7('ak-gild', 'ak-gild', '#5a3c0c', 0.4) : A.HELM7;
    let crest = '';
    if (L.transverse) {
      // poprzeczny: wąski, wysoki wachlarz w poprzek kopuły (z profilu 2,4 głęboki, 6,2 wysoki) na uchwycie z brązu
      const fan = 'M-.55,-31.2 C-1.6,-33 -1.7,-35.6 -.9,-37.4 Q.25,-37.9 1.4,-37.4 C2.2,-35.6 2.1,-33 1.05,-31.2 Z';
      crest = `<path d="M-.2,-30.9 L.75,-30.9 L.6,-31.7 L-.05,-31.7 Z" fill="#8a6128" stroke="#4f340d" stroke-width=".2"/>`
        + `<path d="${fan}" fill="${crestFill}" stroke="${crestOl}" stroke-width=".42"/><path d="${fan}" fill="url(#w-cr)"/>`
        + A.line7('M-.6,-32 L-1.3,-36.6 M.25,-31.9 L.25,-37.4 M1.1,-32 L1.75,-36.6', A.shade(c.team, c.light ? -0.5 : -0.38), 0.28, 0.75);
    } else {
      const grow = (d) => (L.tall ? d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_, x, y) => `${n2(0.4 + (x - 0.4) * L.tall[0])},${n2(-31.2 + (+y + 31.2) * L.tall[1])}`) : d);
      const crestD = onDome(grow(A.CREST7[L.crest]));
      const one = (d, hairD, dy = 0) => {
        const dd = dy ? A.rotD(d, 0, 0, dy) : d;
        const hh = dy ? A.rotD(hairD, 0, 0, dy) : hairD;
        return `<path d="${dd}" fill="${crestFill}" stroke="${crestOl}" stroke-width="${c.light ? 0.5 : 0.42}"/><path d="${dd}" fill="url(#w-cr)"/>`
          + (L.plain || L.dull ? '' : A.line7(hh, A.shade(c.team, c.light ? -0.5 : -0.38), 0.3, 0.75));
      };
      const hairD = onDome(grow(A.CREST_HAIR7[L.crest]));
      crest = L.double ? one(crestD, hairD, -1.6) + one(crestD, hairD) : one(crestD, hairD);
    }
    return at(P.neck, `<g class="ak-helm hm7"><path d="${A.HELMET7}"${mat}/><path d="${A.EYEHOLE7}" fill="#1d0f06"/>${crest}</g>`);
  }
  // Twarz z profilu: skóra, włosy i broda, oko, brew i ucho (klasa fc7 — zasłonięta zamkniętym hełmem).
  function face(c, hairD) {
    const A = c.ak7;
    const sk = skinFor(c);
    return at(P.neck, `<path d="${A.FACE7}"${A.cls7('fc7', sk.face)}/><path d="${hairD}${c.beard}" fill="${c.hair}" stroke="#140b05" stroke-width=".25"/>`
      + '<ellipse class="eye7 fc7" cx="2.32" cy="-28.42" rx=".27" ry=".21" fill="#1e1006"/>'
      + A.line7(A.BROW_EAR7, '#3d2414', 0.28).replace('<path ', '<path class="fc7" '));
  }
  // Szyja w układzie pasa (przedłużona o 0,4 w górę, żeby obrót głowy nie odsłaniał szpary).
  const neck = (c, w = [2, 1.86, 1.8]) => at(P.waist, `<path d="${tube([[0.5, -24.4], [0.72, -25.6], [0.9, -26.6], [0.98, -27.0]], [...w, w[2]])}"${skinFor(c).face}/>`);

  // Znak na licu aspis (episema): maczuga Heraklesa — Agiadzi i Eurypontydzi wywodzili ród od Heraklesa. Zastępuje
  // lambdę, bo w rysunkach postaci nie ma liter (jedyny wyjątek to tabliczka modelu na sztandarze). Kształt jest
  // symetryczny względem osi pionowej, więc odbicie postaci go nie psuje. Środek (cx, cy), skala sx × sy, wys. ok. 7 u.
  const episema = (cx, cy, sx = 1, sy = 1, fill = '#f3e5c4', ol = 'rgba(40,16,4,.55)') => {
    const P = (x, y) => `${n2(cx + x * sx)},${n2(cy + y * sy)}`;
    const d = `M${P(-0.42, 3.45)} L${P(-0.95, -1.6)} Q${P(-1.35, -3.3)} ${P(0, -3.5)} Q${P(1.35, -3.3)} ${P(0.95, -1.6)} L${P(0.42, 3.45)} Q${P(0, 3.75)} ${P(-0.42, 3.45)} Z`;
    const knob = (x, y) => `<ellipse cx="${n2(cx + x * sx)}" cy="${n2(cy + y * sy)}" rx="${n2(0.34 * sx)}" ry="${n2(0.3 * sy)}" fill="${fill}" stroke="${ol}" stroke-width=".14"/>`;
    return `<path d="${d}" fill="${fill}" stroke="${ol}" stroke-width=".16" stroke-linejoin="round"/>${knob(-1.05, -1.9)}${knob(1.05, -1.9)}${knob(-0.8, 0.2)}${knob(0.8, 0.2)}`;
  };
  // ---------- malowane części rastrowe ----------
  // Kończyny, nagolenniki i buty malowane jak w Atenach (arkusz gpt-image-2 z obrysów części Aten, cięcie
  // tools/rig/costume_antyk.py): ciągła anatomia zamiast walców sk7. Wpis: plik (f, f2 — ciemniejsza skóra SKIN7[1]),
  // dalsza strona (far, far2) i ramka w u kości. Przy wypieku (KISRig.collecting) i ?paint=0 część zostaje wektorem.
  // <sprites> generuje tools/rig/costume_antyk.py, nie edytuj ręcznie
  const SPRITES = {"ua":{"x":-1.229,"y":-1.599,"w":2.9,"h":7.95,"f":"themes/antyk/rig/parts/sprites/ua.webp","far":"themes/antyk/rig/parts/sprites/ua_far.webp","f2":"themes/antyk/rig/parts/sprites/ua2.webp","far2":"themes/antyk/rig/parts/sprites/ua2_far.webp"},"fa":{"x":-0.734,"y":-0.741,"w":1.75,"h":5.8,"f":"themes/antyk/rig/parts/sprites/fa.webp","far":"themes/antyk/rig/parts/sprites/fa_far.webp","f2":"themes/antyk/rig/parts/sprites/fa2.webp","far2":"themes/antyk/rig/parts/sprites/fa2_far.webp"},"thigh":{"x":-1.941,"y":-1.48,"w":3.5,"h":9.75,"f":"themes/antyk/rig/parts/sprites/thigh.webp","far":"themes/antyk/rig/parts/sprites/thigh_far.webp","f2":"themes/antyk/rig/parts/sprites/thigh2.webp","far2":"themes/antyk/rig/parts/sprites/thigh2_far.webp"},"shin":{"x":-1.378,"y":-1.008,"w":2.5,"h":9.15,"f":"themes/antyk/rig/parts/sprites/shin.webp","far":"themes/antyk/rig/parts/sprites/shin_far.webp","f2":"themes/antyk/rig/parts/sprites/shin2.webp","far2":"themes/antyk/rig/parts/sprites/shin2_far.webp"},"hand":{"x":-0.903,"y":-1.411,"w":2.0,"h":3.35,"f":"themes/antyk/rig/parts/sprites/hand.webp","far":"themes/antyk/rig/parts/sprites/hand_far.webp","f2":"themes/antyk/rig/parts/sprites/hand2.webp","far2":"themes/antyk/rig/parts/sprites/hand2_far.webp"},"foot":{"x":-1.101,"y":-1.566,"w":5.15,"h":3.05,"f":"themes/antyk/rig/parts/sprites/foot.webp","far":"themes/antyk/rig/parts/sprites/foot_far.webp","f2":"themes/antyk/rig/parts/sprites/foot2.webp","far2":"themes/antyk/rig/parts/sprites/foot2_far.webp"},"bootfoot":{"x":-1.051,"y":-1.816,"w":5.15,"h":3.05,"f":"themes/antyk/rig/parts/sprites/bootfoot.webp","far":"themes/antyk/rig/parts/sprites/bootfoot_far.webp","f2":"themes/antyk/rig/parts/sprites/bootfoot2.webp","far2":"themes/antyk/rig/parts/sprites/bootfoot2_far.webp"},"greave":{"x":-1.378,"y":-0.958,"w":2.55,"h":9.05,"f":"themes/antyk/rig/parts/sprites/greave.webp","far":"themes/antyk/rig/parts/sprites/greave_far.webp","f2":"themes/antyk/rig/parts/sprites/greave2.webp","far2":"themes/antyk/rig/parts/sprites/greave2_far.webp"},"greave2":{"x":-1.378,"y":-0.958,"w":2.55,"h":9.05,"f":"themes/antyk/rig/parts/sprites/greave2.webp","far":"themes/antyk/rig/parts/sprites/greave2_far.webp","f2":"themes/antyk/rig/parts/sprites/greave22.webp","far2":"themes/antyk/rig/parts/sprites/greave22_far.webp"},"boot":{"x":-1.378,"y":-0.958,"w":2.5,"h":9.05,"f":"themes/antyk/rig/parts/sprites/boot.webp","far":"themes/antyk/rig/parts/sprites/boot_far.webp","f2":"themes/antyk/rig/parts/sprites/boot2.webp","far2":"themes/antyk/rig/parts/sprites/boot2_far.webp"},"crestflow":{"x":-4.862,"y":-35.191,"w":7.6,"h":7.45,"f":"themes/antyk/rig/parts/sprites/crestflow.webp","m":"themes/antyk/rig/parts/sprites/crestflow-m.webp"},"cresthigh":{"x":-3.697,"y":-35.89,"w":6.35,"h":6.05,"f":"themes/antyk/rig/parts/sprites/cresthigh.webp","m":"themes/antyk/rig/parts/sprites/cresthigh-m.webp"},"helm":{"x":-1.801,"y":-31.333,"w":5.4,"h":5.8,"f":"themes/antyk/rig/parts/sprites/helm.webp"},"crestroyal":{"x":-4.137,"y":-36.741,"w":7.05,"h":7.6,"f":"themes/antyk/rig/parts/sprites/crestroyal.webp","m":"themes/antyk/rig/parts/sprites/crestroyal-m.webp"},"helmgold":{"x":-1.651,"y":-31.433,"w":5.2,"h":5.85,"f":"themes/antyk/rig/parts/sprites/helmgold.webp"},"cresttrans":{"x":-2.056,"y":-37.307,"w":4.65,"h":6.5,"f":"themes/antyk/rig/parts/sprites/cresttrans.webp","m":"themes/antyk/rig/parts/sprites/cresttrans-m.webp"}};
  // </sprites>
  const n3 = (v) => Math.round(v * 1000) / 1000;
  function spr(name, c) {
    const it = SPRITES[name];
    if (!it || !R.paintOn?.()) return '';
    const two = (c.mix >>> 3) & 1 && it.f2;
    const f = c.far ? (two ? it.far2 : it.far) || it.far || it.f : two ? it.f2 : it.f;
    return `<image href="${R.paintUrl(f)}" x="${n3(it.x)}" y="${n3(it.y)}" width="${n3(it.w)}" height="${n3(it.h)}" preserveAspectRatio="none"/>`;
  }
  // Hełm malowany: dzwon z brązu (król: złoto) i grzebień z włosia w barwie drużyny (maska wełny, barwienie engine.js
  // jak malowane części); pochylenie grzebienia z ziarna jak w wektorze. Straż króla: grzebień przygaszony.
  const pic = (it, extra = '') => `<image href="${R.paintUrl(it.f)}" x="${n3(it.x)}" y="${n3(it.y)}" width="${n3(it.w)}" height="${n3(it.h)}" preserveAspectRatio="none"${extra}/>`;
  function sprHelm(c, L) {
    const hm = SPRITES[L.gild ? 'helmgold' : 'helm'];
    const cr = SPRITES[L.transverse ? 'cresttrans' : L.tall ? 'crestroyal' : L.crest ? 'cresthigh' : 'crestflow'];
    if (!hm || !cr || !R.paintOn?.()) return '';
    const team = /^#[0-9a-f]{6}$/i.test(c.team || '') ? c.team.toLowerCase() : '#a3241f';
    const tc = L.dull ? c.ak7.shade(team, -0.34).toLowerCase() : team;
    const key = `spr-${cr.f.replace(/^.*\//, '').replace('.webp', '')}`;
    const href = cr.m && R.tintHref ? R.tintHref(cr, key, tc) : '';
    const crest = `<image href="${href || R.paintUrl(cr.f)}" x="${n3(cr.x)}" y="${n3(cr.y)}" width="${n3(cr.w)}" height="${n3(cr.h)}" preserveAspectRatio="none"${cr.m ? ` data-akp="${key}" data-tc="${tc}"` : ''}/>`;
    const tilt = L.transverse ? 0 : L.tilt;
    return pic(hm) + (tilt ? `<g transform="rotate(${tilt},0.4,-31.2)">${crest}</g>` : crest);
  }
  Object.assign(R.kit, { at, tube, limbTube, farShade, skinFor, limb, looks, helmetGroup, face, neck, episema, spr, sprites: SPRITES, sprHelm });

  // ---------- zestaw base ----------
  // Ramię (bark → łokieć 5,6): naramienny i biceps wypukłe, łokieć zwęża się; krążek łokcia pod walcem (zaokrągla
  // koniec przy zgięciu, bez widocznego pierścienia). Przedramię (→ nadgarstek 4,5) grube przy łokciu, wąskie w nadgarstku.
  // Dłoń: pięść z kciukiem z przodu i szparami palców (malarz maluje z nich palce). Obrys ramion cieńszy niż reszty.
  const UA = [[[0, -0.4], [-0.15, 1.7], [-0.1, 3.6], [0, 5.6]], [2.6, 2.8, 2.4, 1.9]];
  const FA = [[[0, -0.3], [0.22, 1.4], [0.12, 3.0], [0, 4.5]], [1.95, 2.2, 1.72, 1.38]];
  const armMat = (c) => skinFor(c).limb.replace('stroke-width="0.4"', 'stroke-width=".28"');
  const ELBOW = '<circle cx="0" cy="5.45" r=".95"';
  R.part('base', 'ua', (c) => spr('ua', c) || `${ELBOW}${armMat(c)}/>${c.far ? `${ELBOW} fill="rgba(28,14,4,.24)"/>` : ''}` + limb(c, ...UA, armMat(c)));
  R.part('base', 'fa', (c) => spr('fa', c) || limb(c, ...FA, armMat(c)));
  const FINGERS = 'M.12,1.42 Q.55,1.36 .98,1.5 M.08,1.86 Q.52,1.82 .9,1.96 M.1,2.27 Q.45,2.26 .72,2.38 M.74,1.06 Q.35,.86 .02,.98';
  const fist = (c) => {
    const im = spr('hand', c);
    if (im) return im;
    const d = c.ak7.rotD(c.ak7.HAND7, 0, 0, -10.1);
    return `<path d="${d}"${skinFor(c).thin.replace('stroke-width="0.32"', 'stroke-width=".24"')}/>`
      + c.ak7.line7(FINGERS, '#4a240f', 0.11, c.far ? 0.5 : 0.7) + (c.far ? farShade(d) : '');
  };
  R.part('base', 'hand', fist);
  R.kit.fist = fist;
  // Udo od stawu biodrowego do kolana (7,5) z rzepką; cień spod rąbka (bliższa noga) jedzie z udem.
  const THIGH = [[[0, -0.9], [0.15, 2.4], [0.15, 5.2], [0.05, 7.5]], [3.4, 3.2, 2.8, 2.45]];
  R.part('base', 'thigh', (c) => spr('thigh', c) || limb(c, ...THIGH) + `<circle cx=".05" cy="7.5" r="1.2"${skinFor(c).limb}/>`
    + (c.far ? '<circle cx=".05" cy="7.5" r="1.2" fill="rgba(28,14,4,.24)"/>' : `<path d="${tube([[0.1, 4.7], [0.14, 6.2], [0.12, 7.4]], [3, 2.6, 2.3])}" fill="url(#w7-ao)"/>`));
  // Goleń (kolano → kostka 7,4) z łydką z tyłu.
  const SHIN = [[[0.1, -0.3], [-0.12, 2.36], [0.05, 5.03], [0.15, 7.4]], [2.45, 2.7, 1.9, 1.3]];
  R.part('base', 'shin', (c) => spr('shin', c) || limb(c, ...SHIN));
  // Bosa stopa w układzie kostki (podeszwa w y 1,1), palce w +x.
  R.part('base', 'foot', (c) => {
    const im = spr('foot', c);
    if (im) return im;
    const A = c.ak7;
    const d = A.rotD(A.FOOT7, 0, -0.15, -9.9);
    return `<path d="${d}"${skinFor(c).thin}/>`
      + A.line7(A.rotD(`${A.SOLE7} M.5,9.78 Q.9,10.56 1.62,10.24`, 0, -0.15, -9.9), '#3a2210', 0.34, 0.85)
      + (c.far ? farShade(d) : '');
  });
  // Tułów zapasowy: gołe prawe ramię, eksomis w barwie drużyny od lewego barku, pas; szyja.
  const CHEST = 'M-2.6,-24.7 C-.9,-25.3 2.1,-25.4 3.5,-24.7 C4.4,-24 4.7,-22.7 4.5,-21.4 C4.3,-20.2 4,-19 3.9,-17.0 L-3.4,-17.0 C-3.6,-19.6 -3.8,-22.2 -2.6,-24.7 Z';
  const EXO_UP = 'M-2.8,-24.8 C-1.6,-25.1 -.4,-25.1 .4,-24.6 C1.4,-23.2 2.8,-21.6 4.5,-20.9 C4.2,-19.6 4.1,-18.4 4.3,-17.0 L-3.6,-17.0 C-3.9,-20 -3.8,-22.6 -2.8,-24.8 Z';
  const EXO_LOW = 'M-3.7,-17.8 L4.25,-17.8 C4.7,-15.2 5.1,-12.6 5.4,-10.75 Q3.9,-10.3 2.4,-10.6 Q.8,-10.3 -.7,-10.6 Q-2.3,-10.35 -4.2,-10.7 C-4.3,-13 -3.9,-15.6 -3.7,-17.8 Z';
  const BELT = 'M-3.75,-17.95 L4.25,-17.95 L4.4,-16.85 L-3.7,-16.85 Z';
  R.part('base', 'torso', (c) => {
    const A = c.ak7;
    return neck(c, [1.9, 1.78, 1.72]) + at(P.waist, `<path d="${CHEST}"${skinFor(c).face}/><path d="${EXO_UP}"${c.D.tunic}/>`
      + A.line7('M-1.6,-23.6 L-2.1,-18.2 M1,-21.8 L1.2,-18.2', c.D.fold, 0.32, 0.5)
      + `<path d="${BELT}" fill="#3a2414" stroke="#1c1008" stroke-width=".2"/>`);
  });
  R.part('base', 'skirt', (c) => at(P.hip, `<path d="${EXO_LOW}"${c.D.tunic}/>`
    + c.ak7.line7('M-2.6,-16.6 L-3,-10.9 M-.8,-16.6 L-1,-10.7 M1,-16.6 L1.1,-10.6 M2.8,-16.5 L3.2,-10.7', c.D.fold, 0.32, 0.5)));
  // Mięsień naramienny gołego barku nad stawem (warstwa nad bliższym ramieniem).
  R.part('base', 'torsoF', (c) => (spr('ua', c) ? '' : at(P.waist, `<path d="M-.5,-25.1 Q1.6,-26 3.1,-24.5 Q3.2,-23.2 2.7,-22.4 Q1.4,-23.4 -.3,-23.2 Z"${c.ak7.cls7('pd7', skinFor(c).thin)}/>`)));
  // Głowa zapasowa: krótkie włosy i broda, bez nakrycia.
  R.part('base', 'head', (c) => face(c, c.ak7.HAIR_SHORT7));
})();
