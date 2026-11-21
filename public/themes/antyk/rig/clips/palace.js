'use strict';
// Antyk, lalka: Pałac (czeka na decyzję użytkownika). Spartanin klęczy na purpurowym chodniku twarzą do pałacu, hełm
// zdjął i położył na ziemi przed sobą (tarcza zostaje na plecach). Bliższa dłoń trzyma skytale — laskę gońca
// z rzemieniem nawiniętym spiralnie (bez liter): przy piersi stoi pionowo, uniesiona nad głowę leży poziomo jak
// przedstawiane pismo. W pętli unosi ją ku pałacowi, patrzy w górę, opuszcza, bije głęboki pokłon, poprawia płaszcz
// dalszą dłonią i zmienia kolano (noga przechodzi łukiem wokół biodra, miednica unosi się przy tym, jak w Atenach).
// Klasa .w.alert (czeka na Ciebie) daje ten sam klęk z żywszym gestem: skytale wyżej i częściej, krótsze pauzy,
// niespokojne spojrzenia w górę.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const S = R?.bones;
  if (!R?.clip || !S) return;
  const KR = window.KISRig;

  const rad = Math.PI / 180;
  const round = (v) => Math.round(v * 100) / 100;
  const FOOT_TOE = [3.25, 1.1]; // czubek palców względem kostki (stopa Antyku: palce 3,46 od kostki, podeszwa 1,1 niżej)
  const HEEL = 1.3; // pięta za kostką
  // Noga klęcząca: kolano w (kx, ky), palce wbite w ziemię, pięta w górze. Zwraca cel stopy (podeszwa pod kostką) i kąt.
  function tuck(kx, ky, a) {
    const ankleY = -(FOOT_TOE[0] * Math.sin(a * rad) + FOOT_TOE[1] * Math.cos(a * rad));
    const ankleX = kx - Math.sqrt(S.shin ** 2 - (ankleY - ky) ** 2);
    return [[round(ankleX - S.ankle * Math.sin(a * rad)), round(ankleY + S.ankle * Math.cos(a * rad))], a];
  }

  const HIP = [-0.9, -8.7]; // miednica w klęku: kolano 1,2 u nad ziemią (rzepka dotyka ziemi)
  const KY = HIP[1] + S.thigh;
  const TOE_A = 75;
  const [tN, tuckA] = tuck(HIP[0] + S.hipN[0], KY, TOE_A);
  const [tF] = tuck(HIP[0] + S.hipF[0], KY, TOE_A);
  // A = dalsze kolano na ziemi, bliższa stopa płasko z przodu (goleń pionowo pod kolanem); B = odwrotnie; BOTH = oba.
  const A = { hip: HIP, footN: [7.2, 0], footNa: 0, footF: tF, footFa: tuckA };
  const B = { hip: HIP, footF: [5.7, 0], footFa: 0, footN: tN, footNa: tuckA };
  const BOTH = { hip: HIP, footN: tN, footNa: tuckA, footF: tF, footFa: tuckA };

  // Przełożenie nogi między stopą płasko z przodu a klękiem (metoda ateńskiego Buleuterionu): kolano po łuku wokół
  // biodra, stopa tuż nad ziemią i stopniowo na palcach, miednica unosi się o LIFT.
  const LIFT = 0.8;
  const RISE = [-1.3, -9.3];
  const smooth = (s) => s * s * (3 - 2 * s);
  const clearOf = (a) => Math.max(FOOT_TOE[0] * Math.sin(a * rad) + FOOT_TOE[1] * Math.cos(a * rad), -HEEL * Math.sin(a * rad) + S.ankle * Math.cos(a * rad));
  function swing(t, side, t0, dur, back, front, hipFront, hipTuck, n = 6) {
    const foot = `foot${side}`;
    const hs = side === 'N' ? S.hipN : S.hipF;
    const tuckFoot = side === 'N' ? tN : tF;
    const th0 = KR.ik2([hipFront[0] + hs[0], hipFront[1] + hs[1]], [front[0], front[1] - S.ankle], S.thigh, S.shin, 1).th1;
    const out = [];
    for (let i = 0; i <= n; i++) {
      const p = back ? smooth(i / n) : 1 - smooth(i / n); // 0 = stopa z przodu, 1 = klęk
      const bump = LIFT * Math.sin(Math.PI * p);
      const hip = [round(hipFront[0] + (hipTuck[0] - hipFront[0]) * p), round(hipFront[1] + (hipTuck[1] - hipFront[1]) * p - bump)];
      const key = { t: t(t0 + (dur * i) / n), hip, ease: 'linear' };
      if (p <= 1e-6) Object.assign(key, { [foot]: front, [`${foot}a`]: 0 });
      else if (p >= 1 - 1e-6) Object.assign(key, { [foot]: tuckFoot, [`${foot}a`]: tuckA });
      else {
        const th = th0 * (1 - p);
        const a = TOE_A * p;
        const kx = hip[0] + hs[0] - S.thigh * Math.sin(th * rad);
        const ky = hip[1] + hs[1] + S.thigh * Math.cos(th * rad);
        const h = clearOf(a) + 0.2 * Math.sin(Math.PI * p);
        const sh = Math.acos(Math.max(-1, Math.min(1, (-h - ky) / S.shin)));
        const ax = kx - S.shin * Math.sin(sh);
        key[foot] = [round(ax - S.ankle * Math.sin(a * rad)), round(-h + S.ankle * Math.cos(a * rad))];
        key[`${foot}a`] = round(a);
      }
      out.push(key);
    }
    return out;
  }

  // Bark bliższy przy danym pochyleniu (miednica w klęku): dłoń jako kąt wokół barku (0° = ręka zwisa, 90° = poziomo
  // w przód) i ułamek długości ręki — liczone tu wprost do handN, żeby wszystkie klucze dłoni były tego samego rodzaju
  // (przejście między handN a handNp skakałoby).
  const shN = (lean) => {
    const w = [HIP[0] + S.torsoAt[0], HIP[1] + S.torsoAt[1]];
    const c = Math.cos(lean * rad);
    const s = Math.sin(lean * rad);
    const [x, y] = S.shoulderN;
    return [w[0] + x * c - y * s, w[1] + x * s + y * c];
  };
  const pol = (lean, ang, r) => {
    const sh = shN(lean);
    const L = (S.ua + S.fa) * r;
    return [round(sh[0] + Math.sin(ang * rad) * L), round(sh[1] + Math.cos(ang * rad) * L)];
  };
  // Bliższa dłoń: skytale pionowo przy piersi; uniesiona nad głowę (dłoń palcami w górę, laska leży poziomo).
  const CHEST = { handN: [5.0, -12.6], handNa: -92 };
  const UP = (hot, lean, more = 0) => (hot ? { handN: pol(lean, 166 + more, 0.97), handNa: -174 - more } : { handN: pol(lean, 148 + more, 0.95), handNa: -158 - more });
  const MID = (lean) => ({ handN: pol(lean, 108, 0.84), handNa: -118 });
  // Pokłon: skytale podana przed siebie nisko, na dłoni.
  const BOW = { handN: [7.4, -8.6], handNa: -70 };
  // Dalsza dłoń: na udzie / przy boku; poprawianie płaszcza przy spince na piersi.
  const FREST = { handF: [1.9, -9.8], handFa: -46 };
  const PIN = { handF: [1.6, -15.6], handFa: -170 };
  const PULL = { handF: [2.6, -12.8], handFa: -150 };
  const plain = (o) => o;

  // Zmiana kolana przez półprzysiad: miednica wstaje do 12,6 u (oba kolana nad ziemią, przednia stopa płasko),
  // klęcząca noga przechodzi do przodu dopiero, gdy druga stopa stoi już na palcach z tyłu. Wcześniej noga szła łukiem
  // przy miednicy 8,7 u nad ziemią i przez pół sekundy goleń sterczała poziomo, a stopa wisiała w powietrzu.
  // front: strona, której stopa stoi z przodu na początku ('N' w pozie A, 'F' w B).
  function swap(t, t0, front) {
    const back = front === 'N' ? 'F' : 'N';
    const FRONT = front === 'N' ? A.footN : B.footF; // stopa z przodu na początku
    const TO = back === 'N' ? A.footN : B.footF; // stopa, która wyjdzie do przodu
    const TUCK = front === 'N' ? tN : tF;
    // dalsza dłoń jedzie z miednicą (leży na udzie), inaczej przy wstawaniu nie sięga
    const k = (dt, o) => ({ t: t(t0 + dt), ease: 'inout', ...o, ...(o.hip ? { handF: [round(o.hip[0] + 2.7), round(o.hip[1] - 0.6)], handFa: -46 } : {}) });
    return [
      k(0.35, { hip: [0.2, -12.6], lean: 9, head: 4 }),
      // przednia stopa cofa się nad ziemią i staje na palcach (kolano schodzi)
      k(0.65, { hip: [0, -12.8], [`foot${front}`]: [round((FRONT[0] + TUCK[0]) / 2), -1.7], [`foot${front}a`]: 30 }),
      k(0.95, { hip: [-0.3, -11.9], lean: 7, [`foot${front}`]: TUCK, [`foot${front}a`]: tuckA }),
      // tylna (dotąd klęcząca) noga wychodzi do przodu łukiem i staje płasko
      k(1.25, { hip: [0, -12.4], [`foot${back}`]: [round((TUCK[0] + TO[0]) / 2), -1.9], [`foot${back}a`]: 18 }),
      k(1.6, { hip: [-0.5, -11.5], lean: 6, [`foot${back}`]: TO, [`foot${back}a`]: 0 }),
    ];
  }

  function keys(hot) {
    const q = hot ? 0.75 : 1;
    const t = (v) => round(v * q);
    const base = { ...A, ...plain(CHEST), ...FREST, lean: 4, head: 6 };
    const k = [
      { t: 0, ...base },
      { t: t(1.6), lean: 5, head: 8 },
      // unosi skytale ku pałacowi i prostuje się, patrzy w górę
      { t: t(2.8), ...MID(2), lean: 2, head: -4 },
      { t: t(4.0), ...UP(hot, -1), lean: -1, head: -12 },
      { t: t(5.6), lean: -1.5, head: -14 },
      { t: t(6.3), ...UP(hot, -1.5, 7), head: -15 }, // podaje wyżej
      { t: t(7.0), ...UP(hot, -1.5), head: -12 },
      { t: t(8.6), ...MID(3), lean: 3, head: -2 },
      { t: t(9.4), ...plain(CHEST), lean: 6, head: 6 },
      // głęboki pokłon, skytale podana nisko przed siebie
      { t: t(10.6), ...plain(BOW), lean: 28, head: 18 },
      { t: t(12.0), lean: 29, head: 20 },
      { t: t(13.0), ...plain(CHEST), lean: 6, head: 8 },
      // poprawia płaszcz przy spince i ściąga go w dół
      { t: t(13.8), ...PIN, head: 12 },
      { t: t(14.4), handF: [1.9, -15.0], handFa: -165 },
      { t: t(15.0), ...PULL, head: 9 },
      { t: t(15.4), ...FREST },
      // zmiana kolana A → B: bliższa noga schodzi na ziemię, dalsza wychodzi do przodu
      { t: t(15.6), ...A, ...FREST, lean: 4 },
      ...swap(t, 15.6, 'N'),
      { t: t(17.7), ...B, ...FREST, lean: 5, head: 6 },
      // na bliższym kolanie: krótsze uniesienie, dłuższe wpatrywanie się w pałac
      { t: t(19.4), ...MID(2), lean: 2, head: -6 },
      { t: t(20.6), ...UP(hot, -1), lean: -1, head: -13 },
      { t: t(23.0), ...UP(hot, -2, 4), lean: -2, head: -16 },
      { t: t(24.2), ...plain(CHEST), lean: 5, head: 4 },
      { t: t(25.6), ...plain(BOW), lean: 26, head: 18 },
      { t: t(27.0), lean: 27, head: 19 },
      { t: t(28.2), ...plain(CHEST), lean: 5, head: 6 },
      // powrót na dalsze kolano
      { t: t(29.6), ...B, ...FREST, lean: 4 },
      ...swap(t, 29.6, 'F'),
      { t: t(31.7), ...A, ...FREST, lean: 4.5, head: 6 },
      { t: t(32), ...base },
    ];
    if (hot) {
      // niespokojne spojrzenia w górę na okna pałacu między gestami
      for (const [a, b] of [[9.6, 10.2], [18.6, 19.2], [28.4, 29.0]]) k.push({ t: t(a), head: -20, lean: -2 }, { t: t(b), head: 4, lean: 4 });
    }
    return k.sort((x, y) => x.t - y.t);
  }

  // Skytale w układzie dłoni (pięść: oś laski wzdłuż +x dłoni, środek w chwycie): drewniany wałek 5 u z gałkami,
  // rzemień nawinięty spiralnie (jasne i ciemne pasy na przemian).
  function skytale() {
    // malowana laska (props.js, img/prop-skytale) obrócona wzdłuż +x dłoni; bez malunku wektor niżej
    if (R.kit?.painted?.()) return `<g transform="translate(0,.1) rotate(-90)">${R.kit.pimg('skytale', [-0.48, -3.0, 0.96, 6.0])}</g>`;
    let wrap = '';
    for (let x = -1.7; x < 1.75; x += 0.5) wrap += `M${round(x)},-.42 L${round(x + 0.32)},.42 `;
    return '<g transform="translate(0,.1)"><rect x="-2.5" y="-.36" width="5" height=".72" rx=".3" fill="#7a4e24" stroke="#3a2412" stroke-width=".12"/>'
      + '<rect x="-1.9" y="-.44" width="3.8" height=".88" rx=".2" fill="#b68a54"/>'
      + `<path d="${wrap}" stroke="#6a4420" stroke-width=".2" fill="none"/>`
      + '<circle cx="-2.55" r=".42" fill="#5e3a18"/><circle cx="2.55" r=".42" fill="#5e3a18"/>'
      + '<path d="M-1.9,-.3 L1.9,-.3" stroke="rgba(255,236,200,.35)" stroke-width=".12"/></g>';
  }
  // Hełm zdjęty i położony na ziemi przed klęczącym: ten sam hełm co na głowie (grzebień z ziarna, status), lekko
  // przechylony na policzek. Klasa ak-helm zmieniona, bo reguła Pałacu chowa hełm na głowie.
  function helmet(ctx) {
    const c = R.enrich ? R.enrich(ctx) : ctx;
    if (!c.ak7 || !R.kit?.helmetGroup) return '';
    if (c.kind === 'peltast') { // peltast: czapka obok (rysunek części w układzie głowy, spód ok. y 1; klasa zmieniona, bez reguł nakrycia)
      const cap = R.kit.peltCap ? R.kit.peltCap(c, c.tier === 'rich' ? 'bronze' : undefined) : '';
      return cap ? `<ellipse cx="13" cy=".3" rx="2.6" ry=".7" fill="rgba(30,20,8,.28)"/><g transform="translate(13,-0.9) rotate(-6)">${cap.replace(/ak-helm/g, 'ak-helm-x')}</g>` : '';
    }
    // Periojk nie nosi hełmu korynckiego: przed nim leży jego filcowy pilos (props.js helmetGround), nie hełm z grzebieniem.
    if (c.tier === 'poor' && typeof R.props?.helmetGround?.svg === 'function') {
      return `<g transform="translate(13.4,0) scale(1.15)">${R.props.helmetGround.svg(c)}</g>`;
    }
    // malowany hełm części helm (ten sam co na głowie), bez malunku wektor
    const g = (R.partSvg ? R.partSvg('helm', ctx) : R.kit.helmetGroup(c)).replace(/ak-helm/g, 'ak-helm-x');
    // Spód hełmu (krawędź policzków ok. y −25,6 w układzie postaci) kładziemy na ziemi w x 12.
    return '<ellipse cx="14.2" cy=".35" rx="3.2" ry=".8" fill="rgba(30,20,8,.3)"/>'
      + `<g transform="translate(14.2,0) rotate(-8) translate(-0.6,25.4)"><g transform="translate(0,-26.6)">${g}</g></g>`;
  }

  const props = {
    skytale: { slot: 'toolN', svg: skytale },
    helmet: { z: 'propsB', svg: helmet },
  };
  R.clip('palace', { act: 'palace', dur: 32, props, keys: keys(false) });
  R.clip('palace-alert', { act: 'palace', selector: '.w.act-palace.alert .ak-rig', dur: 24, keys: keys(true) });
})();
