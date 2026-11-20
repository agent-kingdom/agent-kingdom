'use strict';
// Buleuterion: proszący klęczy przed schodami z gałązką oliwną i czeka na decyzję użytkownika. Klęk jest prawdziwy:
// udo w dół, podudzie po ziemi, palce wbite w ziemię; drugie udo poziomo, stopa płasko. W pętli unosi gałązkę, spogląda
// na budynek, pochyla głowę, poprawia szatę i zmienia kolano. Klasa .w.alert daje żywszy gest tą samą pozą.
(() => {
  const R = window.AtRig;
  const S = R?.skeleton;
  if (!S) return;

  const rad = Math.PI / 180;
  const FOOT_TOE = [4.97, 2.41]; // czubek palców względem kostki (część foot, u)
  const round = (v) => Math.round(v * 100) / 100;
  // Noga klęcząca: kolano w (kx, ky), palce wbite w ziemię, pięta w górze. Zwraca cel stopy (podeszwa pod kostką) i kąt.
  function tuck(kx, ky, a) {
    const ankleY = -(FOOT_TOE[0] * Math.sin(a * rad) + FOOT_TOE[1] * Math.cos(a * rad));
    const ankleX = kx - Math.sqrt(S.shin ** 2 - (ankleY - ky) ** 2);
    return [[round(ankleX - S.ankle * Math.sin(a * rad)), round(ankleY + S.ankle * Math.cos(a * rad))], a];
  }

  const HIP = [-1.2, -10.1];
  const KY = HIP[1] + S.thigh; // kolano na ziemi pod biodrem
  const TOE_A = 75; // kąt stopy wbitej palcami
  const [tN, tuckA] = tuck(HIP[0] + S.hipN[0], KY, TOE_A);
  const [tF] = tuck(HIP[0] + S.hipF[0], KY, TOE_A);
  // Pozy nóg: A = dalsze kolano na ziemi, B = bliższe, BOTH = oba (chwila przy zmianie kolana).
  const A = { hip: HIP, footN: [7.8, 0], footNa: 0, footF: tF, footFa: tuckA };
  const B = { hip: HIP, footF: [6.8, 0], footFa: 0, footN: tN, footNa: tuckA };
  const BOTH = { hip: [-1.2, -10.1], footN: tN, footNa: tuckA, footF: tF, footFa: tuckA };

  // Przełożenie nogi między stopą płasko z przodu a klękiem. Kolano idzie łukiem wokół biodra z udem od poziomu do
  // pionu, a stopa przez cały czas jest tuż nad ziemią i stopniowo staje na palcach. Dawne klucze prowadziły stopę cięciwą
  // pod biodrem, wysoko nad ziemią, więc kolano składało się o 150° i podudzie chowało się za udem; teraz najwyżej ok. 135°.
  // Miednica unosi się przy tym o LIFT (przenosi ciężar na kolano), co daje kolanu wysokość i jeszcze prostuje podudzie.
  const HEEL = 1.25; // pięta za kostką (część foot, u)
  const LIFT = 0.8;
  const RISE = [-1.6, -10.7]; // miednica przy stopie z przodu tuż przed przełożeniem i tuż po nim
  const smooth = (s) => s * s * (3 - 2 * s);
  // Wysokość kostki, przy której palce i pięta stopy w kącie a są nad ziemią.
  const clearOf = (a) => Math.max(FOOT_TOE[0] * Math.sin(a * rad) + FOOT_TOE[1] * Math.cos(a * rad), -HEEL * Math.sin(a * rad) + S.ankle * Math.cos(a * rad));
  // side 'N' albo 'F'; back: z przodu do klęku (inaczej odwrotnie); front: cel stopy płasko z przodu; hipFront i hipTuck:
  // miednica przy stopie z przodu i w klęku. Zwraca klucze od t0 do t0 + dur (pierwszy i ostatni to pozy krańcowe).
  function swing(t, side, t0, dur, back, front, hipFront, hipTuck, n = 6) {
    const foot = `foot${side}`;
    const hs = side === 'N' ? S.hipN : S.hipF;
    const tuckFoot = side === 'N' ? tN : tF;
    const th0 = R.ik2([hipFront[0] + hs[0], hipFront[1] + hs[1]], [front[0], front[1] - S.ankle], S.thigh, S.shin, 1).th1;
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

  // Gałązka trzymana dalszą ręką (jak na malunku): ramię wychodzi przed pierś, bliższa dłoń zostaje na udzie albo piersi.
  const LOW = { handF: [8.6, -18.2], handFa: -158 };
  const HIGH = { handF: [8.8, -25.4], handFa: -168 };
  const THIGH = { handN: [3.5, -13], handNa: -80 }; // dłoń leży na udzie, nie nad nim
  // Pięść przyciśnięta nisko do mostka: przy nadgarstku 5 u od barku łokieć składał się o 128 do 131°, teraz ok. 115°;
  // nadgarstek tuż przy szacie, bo przy wyprostowanym tułowiu (lean 2) pięść wisiała przed piersią.
  const CHEST = { handN: [1.3, -15.4], handNa: -135 };

  // t w sekundach; hot = wersja dla .w.alert: gałązka wyżej, krótsze pauzy.
  function keys(hot) {
    const up = hot ? -0.8 : 0;
    const q = hot ? 0.75 : 1; // skrócenie pauz
    const t = (v) => round(v * q);
    return [
      { t: 0, ...A, ...LOW, ...THIGH, lean: 6, head: 12 },
      { t: t(2.2), lean: 5, head: 10 },
      // unosi gałązkę, prostuje się i patrzy na budynek
      { t: t(3.6), lean: 4, head: 2, handF: [9.2, -21.5 + up] },
      { t: t(5), lean: 2, head: -13, ...HIGH, handF: [8.8, -25.4 + up] },
      { t: t(6.4), lean: 1.5, head: -15 },
      { t: t(7), handF: [9, -24.8 + up] },
      { t: t(7.6), handF: [8.8, -25.6 + up] },
      { t: t(8.8), lean: 6, head: 6, handF: [9.2, -21] },
      // głęboki pokłon z opuszczoną gałązką
      { t: t(10), lean: 15, head: 16, ...LOW, handF: [9.4, -15.8] },
      { t: t(12.5), lean: 16, head: 18 },
      { t: t(13.8), lean: 6, head: 8, ...LOW },
      // poprawia szatę pod szyją i ściąga ją w dół; dłoń na samym barku składała łokieć o 160°, a chwyt [0,9; −18] jeszcze
      // o 140°, więc chwyt jest na piersi niżej i dalej od barku (ok. 130°), a ściągnięcie kończy się na mostku
      { t: t(14.8), handN: [1.5, -17.4], handNa: -168, head: 14 },
      { t: t(15.6), handN: [1.8, -16.2], handNa: -150 },
      { t: t(16.4), ...CHEST },
      { t: t(17.2), ...THIGH, head: 10 },
      // zmiana kolana: bliższa noga schodzi na ziemię, potem dalsza wychodzi do przodu
      { t: t(18.2), hip: RISE, lean: 3, ...CHEST, ease: 'linear' },
      ...swing(t, 'N', 18.2, 1.5, true, A.footN, RISE, HIP).slice(1, -1),
      { t: t(19.7), ...BOTH, lean: 5 },
      { t: t(20.6), lean: 7, head: 14 },
      { t: t(21.1), lean: 9, ease: 'linear' },
      ...swing(t, 'F', 21.1, 1.5, false, B.footF, RISE, HIP).slice(1, -1),
      { t: t(22.6), ...B, lean: 5, head: 8 },
      // na bliższym kolanie: gałązka w górę i spojrzenie na budynek
      { t: t(24), lean: 3, head: -6, handF: [9.2, -21.5 + up] },
      { t: t(25.4), lean: 2, head: -13, ...HIGH, handF: [8.8, -25.4 + up] },
      { t: t(26.8), lean: 6, head: 10, ...LOW },
      // powrót na dalsze kolano
      { t: t(27.8), hip: RISE, lean: 3, ease: 'linear' },
      ...swing(t, 'F', 27.8, 1.5, true, B.footF, RISE, HIP).slice(1, -1),
      { t: t(29.3), ...BOTH, lean: 5 },
      { t: t(30), lean: 9, ease: 'linear' },
      ...swing(t, 'N', 30, 1.5, false, A.footN, RISE, HIP).slice(1, -1),
      { t: t(31.5), ...A, ...THIGH, lean: 6, head: 12 },
      { t: t(32), ...A, ...LOW, ...THIGH, lean: 6, head: 12 },
    ];
  }

  // Gałązka oliwna owinięta wełną; oś biegnie wzdłuż dłoni (+y od palców), ogon wełny poniżej chwytu.
  function branch() {
    const leaf = (y, s, len) => `M0,${y} Q${s * 0.9},${y + 0.35} ${s * 1.25},${y + len} Q${s * 0.35},${y + len * 0.7} 0,${y} Z `;
    let lite = 'M0,15.4 Q.5,16.3 .1,17.7 Q-.35,16.4 0,15.4 Z ';
    let dark = '';
    [[2.8, 2.4], [5.4, 2.5], [8, 2.4], [10.6, 2.3], [13.1, 2.1]].forEach(([y, len]) => {
      lite += leaf(y, 1, len);
      dark += leaf(y + 0.5, -1, len * 0.95);
    });
    return '<path d="M0,-1.6 L0,15.8" stroke="#6b5232" stroke-width=".5" stroke-linecap="round"/>'
      + `<path d="${dark}" fill="#5f7040"/><path d="${lite}" fill="#7d8f55"/>`
      + '<path d="M-.8,3.7 Q.1,3.3 .85,3.95 Q.95,4.45 .1,4.55 Q-.75,4.45 -.8,3.7 Z M-.8,6.3 Q.1,5.9 .85,6.55 Q.95,7.05 .1,7.15 Q-.75,7.05 -.8,6.3 Z M.55,4.4 Q1.1,5.7 .75,6.8 L.45,6.75 Q.7,5.7 .3,4.55 Z" fill="#f4efe2" stroke="#b5aa90" stroke-width=".16"/>'
      + '<path d="M.1,-.4 Q.7,-2.4 .2,-4.4 Q-.1,-2.4 -.5,-.4 Z" fill="#efe9da" stroke="#b5aa90" stroke-width=".14"/>';
  }

  R.clip('palace', { act: 'palace', dur: 32, props: { hiketeria: { slot: 'toolF', svg: branch } }, keys: keys(false) });
  R.clip('palace-alert', { selector: '.w.act-palace.alert .rig', dur: 24, keys: keys(true) });

  // Flaga wbita za plecami: klęczący sięga stopą dalej niż stojący, więc odsuwamy ją, żeby stopa nie weszła na podstawę.
  const css = document.createElement('style');
  css.textContent = '.w.act-palace .rig-banner{transform:translateX(-4.5px)}';
  document.head.append(css);
})();
