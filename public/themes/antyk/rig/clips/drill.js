'use strict';
// Antyk, plac ćwiczeń (act-drill). Trzy rodzaje stanowisk (role z places/drill.js):
// - dummy: obwód przy kukle (24 s, 4 warianty po data-v, osobno hoplita i peltast). Bloki: T seria pchnięć dory nad
//   obręczą tarczy w kukłę, S uderzenia tarczą, G garda i praca nóg (krok w przód, w tył, przysiad za tarczą),
//   P (hoplita) pyrrhiche — taniec wojenny z wyskokiem, J (peltast) rzut oszczepem w kukłę i nowy oszczep zza pelty.
//   Między blokami odpoczynek: dory wsparta stopką o ziemię, tarcza opuszczona, oddech; albo oględziny grotu.
// - spar-a / spar-b bez partnera (brak data-paired): lekkoatletyka bez kukły (strój athlete, 16 s): dysk, oszczep
//   z rzemieniem (ankyle), skok w dal z halterami, zapasy (postawa, wejście w nogi, sprawl).
// - bez roli (legenda, stare dane): sama seria pchnięć, 2,7 s.
// Para na stanowiskach spar-a i spar-b (data-paired) ma klipy w spar.js; wspólny zestaw narzędzi (rozwiązanie ręki z bronią
// i tarczą, kroki, animacja obrotu rekwizytu) jest tu i trafia do spar.js przez AkRig.drillKit.
//
// Układ: postać patrzy w +x, stopy w (0,0), y w dół, u lalki. Kukły stoją w stałym miejscu mapy, więc w u wypadają inaczej
// dla hoplity (k 1,45) i peltasta (k 1,25): cele podajemy w px mapy (przed, w górę) i dzielimy przez k.
// Kąty: kość i dłoń jak w silniku (0 — w dół, −90 — w przód); kąt rekwizytu b to kierunek drzewca [cos b, sin b]
// (0 — w przód, dodatni — w dół); tarcza: s to pochylenie (0 — pionowo, ujemne — górą w przód).
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const R = window.AkRig;
  const S = R?.skeleton;
  if (!R?.clip || !S) return;

  const RAD = Math.PI / 180;
  const n2 = (v) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? 0 : r; };
  const n3 = (v) => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? 0 : r; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = (a) => a - 360 * Math.round(a / 360);
  const near = (a, ref) => a - 360 * Math.round((a - ref) / 360);
  const dirB = (b) => [Math.cos(b * RAD), Math.sin(b * RAD)]; // kierunek drzewca o kącie b
  const ARM = S.ua + S.fa;
  const LEG = S.thigh + S.shin;
  const GRIP = S.palm; // chwyt w układzie dłoni (0; 1,1)
  const TOE = 3.25; // czubek stopy przed kostką (pięta 1,3 + śródstopie 2,2 − kostka; AkRig.foot)
  const STAND_EASE = 1.4; // jak w silniku: płytkie zniżenie miednicy klipu bez selector jest prostowane
  const BEND = 42; // największe zgięcie nadgarstka względem przedramienia (dłoń z drzewcem)
  const EL = -1; // strona łokcia ręki z dory (próba)

  // ---------- rekwizyty (układ chwytu: początek w chwycie, +x wzdłuż drzewca ku grotowi, +y wzdłuż palców) ----------
  // Dory: 39 u, grot 9,5 u przed chwytem (tip), stopka (sauroter) 29,5 u za chwytem. Rysunek własny, prosty
  // (3 elementy), bo te same rekwizyty są w każdej lalce; materiały jak W7_TOOLS (drzewce #6b4a2a, grot url(#w-tip)).
  const SHAFT = '#6b4a2a';
  const spear = (len, back, w = 0.8) => `<path d="M${n2(-back)},0 L${n2(len - 2.9)},0" stroke="${SHAFT}" stroke-width="${w}" stroke-linecap="round"/>`
    + `<path d="M${n2(len)},0 C${n2(len - 1.1)},-.8 ${n2(len - 2.5)},-.86 ${n2(len - 3.1)},-.46 L${n2(len - 3.1)},.46 C${n2(len - 2.5)},.86 ${n2(len - 1.1)},.8 ${n2(len)},0 Z" fill="url(#w-tip)" stroke="#56390f" stroke-width=".28"/>`;
  const DORY = `${spear(9.5, 29.5)}<path d="M-29.5,-.42 L-29.5,.42 L-31.2,0 Z" fill="#7a5420"/>`;
  // Oszczep peltasta: 26 u (chwyt 9,5 za grotem), z pętlą rzemienia (ankyle) przy chwycie.
  const JAV = `${spear(9.5, 16.5, 0.62)}<path d="M-.9,-.3 Q-.5,1.6 .7,.3" fill="none" stroke="#3e2a14" stroke-width=".26"/>`;
  // Aspis na ramieniu, widziana prawie z boku: brzeg czaszy z brązu, lico w barwie drużyny po stronie +x, połysk.
  // Środek tarczy w układzie chwytu: C_ASPIS (dłoń trzyma antilabe przy brzegu, przedramię w porpaksie).
  const C_ASPIS = [1.0, 2.6];
  const RX_ASPIS = 3.2; // półoś pozioma (lico do przodu), pionowa 7,9
  const aspisSvg = (c) => {
    const [x, y] = C_ASPIS;
    return `<ellipse cx="${x}" cy="${y}" rx="${RX_ASPIS}" ry="7.9" fill="#7a5520" stroke="url(#w-rim)" stroke-width="1.1"/>`
      + `<ellipse cx="${n2(x + 1.05)}" cy="${y}" rx="1.85" ry="7.15" fill="${c.team}" stroke="rgba(30,14,2,.55)" stroke-width=".3"/>`
      + `<path d="M${n2(x + 1.9)},${n2(y - 5.6)} Q${n2(x + 2.7)},${y} ${n2(x + 1.9)},${n2(y + 5.6)}" fill="none" stroke="rgba(255,236,190,.42)" stroke-width=".45"/>`;
  };
  // Pelta peltasta: lekka, plecionka obciągnięta skórą, półksiężyc (wcięcie u góry), z boku węższa i krótsza.
  const C_PELTA = [0.9, 2.2];
  const RX_PELTA = 2.5;
  const peltaSvg = (c) => {
    const [x, y] = C_PELTA;
    return `<path d="M${n2(x - 1.6)},${n2(y - 6.2)} Q${n2(x + 0.4)},${n2(y - 4.6)} ${n2(x + 2.3)},${n2(y - 6.2)} Q${n2(x + 3.1)},${y} ${n2(x + 1.6)},${n2(y + 6.1)} Q${n2(x - 0.4)},${n2(y + 6.6)} ${n2(x - 2.4)},${n2(y + 5.6)} Q${n2(x - 2.9)},${y} ${n2(x - 1.6)},${n2(y - 6.2)} Z" fill="#8a6234" stroke="#3e2810" stroke-width=".4"/>`
      + `<path d="M${n2(x - 0.2)},${n2(y - 5.2)} Q${n2(x + 0.9)},${n2(y - 4.3)} ${n2(x + 1.8)},${n2(y - 5.3)} Q${n2(x + 2.4)},${y} ${n2(x + 1.2)},${n2(y + 5.2)} Q${n2(x + 0.2)},${n2(y + 5.3)} ${n2(x - 0.6)},${n2(y + 4.8)} Q${n2(x + 0.6)},${y} ${n2(x - 0.2)},${n2(y - 5.2)} Z" fill="${c.team}"/>`;
  };
  // Malunki z props.js (img/prop-*): dory (u króla złocona), oszczep, aspis i pelta z ukosa w barwie drużyny, u ubogiego
  // pleciona tarcza. Ramki w tym samym układzie chwytu co wektor; bez malunku (?paint=0) zostaje wektor.
  const PK = R.kit || {};
  const pnt = () => PK.painted?.();
  const doryP = (c) => (pnt() ? PK.pimg(c?.tier === 'royal' ? 'doryR' : 'dory', [-31.2, -0.93, 40.7, 2.035]) : DORY);
  const javP = () => (pnt() ? PK.pimg('javelin', [-16.5, -0.753, 26, 3.07]) : JAV);
  const aspisP = (c) => {
    if (!pnt()) return aspisSvg(c);
    const [x, y] = C_ASPIS;
    if (c?.tier === 'poor') return PK.pimg('wickerSide', [n2(x - 2.9), n2(y - 7.0), 5.8, 14]) + `<ellipse cx="${n2(x + 0.7)}" cy="${y}" rx=".8" ry="1.5" fill="${c.team}" opacity=".9"/>`;
    return PK.pimg(c?.tier === 'royal' ? 'aspisSideR' : 'aspisSide', [n2(x - 3.5), n2(y - 8.7), 7.0, 17.4], c);
  };
  const peltaP = (c) => (pnt() ? PK.pimg('peltaSide', [n2(C_PELTA[0] - 2.75), n2(C_PELTA[1] - 6.2), 5.5, 12.4], c) : peltaSvg(c));
  const shieldOf = (hero) => (hero ? { C: C_ASPIS, RX: RX_ASPIS, svg: aspisP } : { C: C_PELTA, RX: RX_PELTA, svg: peltaP });

  // ---------- krzywe czasu (jak w silniku, żeby obrót rekwizytu szedł razem z dłonią) ----------
  function bezier(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2;
        if (c(x1, x2, m) < x) lo = m;
        else hi = m;
      }
      return c(y1, y2, (lo + hi) / 2);
    };
  }
  const EASE = { linear: (x) => x, in: bezier(0.42, 0, 1, 1), out: bezier(0, 0, 0.58, 1), inout: bezier(0.42, 0, 0.58, 1) };

  // ---------- poza ----------
  // Stan autora: { t, hip, lean, head, fN, fF (podeszwy), aN, aF (kąty stóp), N, F (ręce), ease, show, hide }.
  // Ręka: { tip, b, g } grot w punkcie tip, drzewce pod kątem b, chwyt g u za grotem; { w, b } nadgarstek w punkcie w;
  // { c, s } środek tarczy w c, pochylenie s; { p: [kąt, wyprost], b|s } nadgarstek biegunowo wokół barku (jak handNp).
  // Pominięte pole przechodzi z poprzedniego klucza. Każdy klucz zamieniamy na pełny klucz silnika.
  const FIELDS = ['hip', 'lean', 'head', 'fN', 'fF', 'aN', 'aF', 'N', 'F', 'elbowN', 'elbowF', 'root'];
  const prostuj = (y) => { const d = y - S.stand; return d > 0 && d < STAND_EASE ? S.stand + (d * d) / STAND_EASE : y; };
  const wstecz = (y) => { const d = y - S.stand; return d > 0 && d < STAND_EASE ? S.stand + Math.sqrt(d * STAND_EASE) : y; };
  const shoulder = (hip, lean, side) => add(add(hip, S.waist), rotv(S[`shoulder${side}`], lean));
  const ankleOf = (foot, a) => add(foot, rotv([0, -S.ankle], a || 0));
  // Miednica nie wyżej, niż sięgają nogi (zapas 0,12 u), inaczej silnik odrywa stopę od ziemi.
  function reachHip(st) {
    let y = st.hip[1];
    const L = LEG - 0.12;
    for (const s of ['N', 'F']) {
      const j = add(st.hip, S[`hip${s}`]);
      const ank = ankleOf(st[`f${s}`], st[`a${s}`]);
      const dx = ank[0] - j[0];
      if (Math.abs(dx) >= L) continue;
      const need = ank[1] - Math.sqrt(L * L - dx * dx);
      if (need > y) y = need;
    }
    return y;
  }
  // Ręka: nadgarstek W, kąt dłoni h (za przedramieniem, zgięty najwyżej o bend ku żądanemu kątowi) i obrót rekwizytu rot.
  function solveArm(sh, a, side, kind) {
    const el = a.elbow ?? kind.el?.[side] ?? -1;
    const kindDef = kind[side];
    const g = a.g ?? kindDef?.g ?? 9.5;
    const want = (th2, ang) => th2 + clamp(wrap(ang - th2), -(a.bend ?? BEND), a.bend ?? BEND);
    let W = a.w ? a.w.slice() : null;
    if (a.p) W = add(sh, [Math.sin(a.p[0] * RAD) * ARM * a.p[1], Math.cos(a.p[0] * RAD) * ARM * a.p[1]]);
    let h = 0;
    let ang = a.b ?? a.s ?? 0;
    const shield = a.c || a.s != null;
    if (!W) {
      // cel: grot (tip) albo środek tarczy (c); kilka przybliżeń, bo kąt dłoni zależy od przedramienia
      W = a.tip ? sub(a.tip, mul(dirB(ang), g)) : sub(a.c, rotv(kind.shield.C, ang));
      for (let i = 0; i < 12; i++) {
        const { th2 } = R.ik2(sh, W, S.ua, S.fa, el);
        h = shield ? th2 + clamp(wrap(ang + (a.hb ?? 0) - th2), -12, 12) : want(th2, ang + (a.pref ?? 0));
        const gripW = a.tip ? sub(a.tip, mul(dirB(ang), g)) : sub(a.c, rotv(kind.shield.C, ang - 0));
        // shield: chwyt to środek tarczy minus jej przesunięcie w układzie obróconym o s; dłoń w linii przedramienia
        W = sub(gripW, rotv(GRIP, h));
      }
    }
    const ik = R.ik2(sh, W, S.ua, S.fa, el);
    if (a.w || a.p) h = shield ? ik.th2 + clamp(wrap(ang + (a.hb ?? 0) - ik.th2), -12, 12) : want(ik.th2, ang + (a.pref ?? 0));
    if (a.h != null) h = a.h; // kąt dłoni wprost (dłoń bez rekwizytu)
    const v = sub(W, sh);
    const reach = Math.hypot(v[0], v[1]) / ARM;
    return { el, W, h, rot: ang - h, slide: g - (kindDef?.g0 ?? 9.5), p: [n2(Math.atan2(v[0], v[1]) / RAD), n3(Math.min(reach, 0.985))], over: ik.over, reach, ang };
  }
  // Punkt rekwizytu w układzie korzenia (grot, brzeg tarczy) dla rozwiązanej ręki.
  const tipOf = (r, g = 9.5) => add(add(r.W, rotv(GRIP, r.h)), mul(dirB(r.ang), g));
  const rimOf = (r, kind) => add(add(r.W, rotv(GRIP, r.h)), rotv(add(kind.shield.C, [kind.shield.RX, 0]), r.ang));

  // Lista kluczy autora → klucze silnika + obroty rekwizytów (anim). kind: { hero, sel, N: {g0}, F, shield }.
  // Klucze dostają też uchwyty sprawdzające (nie trafiają do silnika): _tip, _rim.
  function build(spec, kind, { selector = false } = {}) {
    let st = { root: [0, 0], lean: 0, head: 0, aN: 0, aF: 0, elbowN: -1, elbowF: -1 };
    const keys = [];
    const rots = [];
    const probes = [];
    let prev = { N: null, F: null };
    const states = [];
    for (const k of [...spec].sort((x, y) => x.t - y.t)) {
      st = { ...st };
      for (const f of FIELDS) if (k[f] !== undefined) st[f] = k[f];
      states.push({ st, k });
    }
    for (const { st, k } of gesto(states, kind, selector)) {
      // miednica: zasięg nóg na wartości, którą zobaczy silnik
      let yEff = selector ? st.hip[1] : prostuj(st.hip[1]);
      yEff = Math.max(yEff, reachHip({ ...st, hip: [st.hip[0], yEff] }));
      const hipEff = [st.hip[0], yEff];
      const hipOut = [n2(st.hip[0]), n3(selector ? yEff : wstecz(yEff))];
      const out = { t: n3(k.t), hip: hipOut, lean: n2(st.lean), head: n2(st.head), footN: st.fN.map(n2), footF: st.fF.map(n2), footNa: n2(st.aN), footFa: n2(st.aF) };
      if (k.root !== undefined) out.root = k.root;
      const rk = { t: k.t, ease: k.ease };
      for (const s of ['N', 'F']) {
        const a = st[s];
        if (!a) continue;
        const r = solveArm(shoulder(hipEff, st.lean, s), a, s, kind);
        // nadgarstek wprost (handN): prosta między kluczami, bez obrotu wokół barku, który przy dłoni blisko barku
        // przeskakiwał na drugą stronę; łuk (handNp) tylko w kluczach z polem arc
        const arc = !!a.arc || !keys.length; // pierwszy klucz zawsze w obu zapisach (silnik przenosi handNp wstecz)
        out[`hand${s}`] = r.W.map(n2);
        out[`hand${s}p`] = arc ? r.p : null;
        (out._arc ||= {})[s] = arc;
        out[`hand${s}a`] = n2(r.h);
        out[`elbow${s}`] = r.el;
        // ciągłe kąty dłoni i rekwizytu (bez skoków o 360), obrót rekwizytu = kąt rekwizytu − kąt dłoni
        const pr = prev[s];
        const hc = pr ? pr.h + wrap(r.h - pr.h) : r.h;
        const bc = pr ? pr.b + wrap(r.ang - pr.b) : r.ang;
        prev[s] = { h: hc, b: bc };
        rk[s] = { rot: bc - hc, slide: r.slide };
        if (r.over > 0.05 || r.reach > 0.985 || r.reach < 0.15) probes.push(`${k.t}s ${s}: zasięg ${r.reach.toFixed(3)} over ${r.over.toFixed(2)}`);
        out[`_r${s}`] = r;
      }
      if (k.ease) out.ease = k.ease;
      if (k.show) out.show = k.show;
      if (k.hide) out.hide = k.hide;
      keys.push(out);
      rots.push(rk);
    }
    return { keys: nadZiemia(przelacz(keys)), rots, probes };
  }
  // Zagęszczenie: między kluczami, w których przedramię albo dłoń obraca się o więcej niż 40°, wstawiamy klucze pośrednie
  // (położenia według ease odcinka, odcinki pośrednie liniowe). Bez nich obrót rekwizytu (anim, liczony w kluczach)
  // rozchodził się z dłonią silnika w środku odcinka i drzewce mignęło w bok.
  function gesto(states, kind, selector) {
    const hipE = (st) => { let y = selector ? st.hip[1] : prostuj(st.hip[1]); y = Math.max(y, reachHip({ ...st, hip: [st.hip[0], y] })); return [st.hip[0], y]; };
    const arm = (st, s) => (st[s] ? solveArm(shoulder(hipE(st), st.lean, s), st[s], s, kind) : null);
    const L = (x, y, u) => x + (y - x) * u;
    const LV = (x, y, u) => x.map((v, i) => L(v, y[i], u));
    const out = [];
    for (let i = 0; i < states.length; i++) {
      const A = states[i];
      out.push(A);
      const B = states[i + 1];
      if (!B || B.k.t - A.k.t < 0.06) continue;
      let need = 1;
      const ra = {};
      const rb = {};
      for (const s of ['N', 'F']) {
        ra[s] = arm(A.st, s);
        rb[s] = arm(B.st, s);
        if (!ra[s] || !rb[s]) continue;
        const thA = R.ik2(shoulder(hipE(A.st), A.st.lean, s), ra[s].W, S.ua, S.fa, ra[s].el).th2;
        const thB = R.ik2(shoulder(hipE(B.st), B.st.lean, s), rb[s].W, S.ua, S.fa, rb[s].el).th2;
        const d = Math.max(Math.abs(wrap(thB - thA)), Math.abs(wrap(rb[s].h - ra[s].h)), Math.abs(wrap(rb[s].ang - ra[s].ang)));
        need = Math.max(need, Math.ceil(d / 40));
      }
      if (need < 2) continue;
      const e = EASE[A.k.ease || 'inout'] || EASE.inout;
      A.k = { ...A.k, ease: 'linear' };
      for (let j = 1; j < need; j++) {
        const u = e(j / need);
        const st = { ...B.st, hip: LV(A.st.hip, B.st.hip, u), lean: L(A.st.lean, B.st.lean, u), head: L(A.st.head, B.st.head, u),
          fN: LV(A.st.fN, B.st.fN, u), fF: LV(A.st.fF, B.st.fF, u), aN: L(A.st.aN, B.st.aN, u), aF: L(A.st.aF, B.st.aF, u) };
        for (const s of ['N', 'F']) {
          if (!ra[s] || !rb[s]) continue;
          const sa = A.st[s];
          const sb = B.st[s];
          const ang = ra[s].ang + wrap(rb[s].ang - ra[s].ang) * u;
          const key = sa.c || sa.s != null ? 's' : 'b';
          const g = L(sa.g ?? kind[s]?.g ?? 9.5, sb.g ?? kind[s]?.g ?? 9.5, u);
          const base = { [key]: ang, g, pref: L(sa.pref ?? 0, sb.pref ?? 0, u) };
          if (sb.h != null && sa.h != null) base.h = sa.h + wrap(sb.h - sa.h) * u;
          if (sa.arc && sb.arc) st[s] = { ...base, arc: 1, p: [L(ra[s].p[0], rb[s].p[0], u), L(ra[s].p[1], rb[s].p[1], u)] };
          else st[s] = { ...base, w: LV(ra[s].W, rb[s].W, u) };
        }
        out.push({ st, k: { t: n3(L(A.k.t, B.k.t, j / need)), ease: 'linear', ...(B.k.root !== undefined ? {} : {}) } });
      }
    }
    return out;
  }
  // Zmiana zapisu ręki (łuk handNp ↔ punkt handN) między kluczami: silnik nie przechodzi płynnie między nimi, więc
  // w chwili zmiany wstawiamy klucz bliźniaczy (ten sam czas, zerowy odcinek) w zapisie punktowym (jak drill.js Aten).
  function przelacz(keys) {
    const out = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const p = keys[i - 1];
      if (p) {
        const off = {};
        const on = {};
        for (const s of ['N', 'F']) {
          if (!p._arc || !k._arc || p._arc[s] == null || k._arc[s] == null) continue;
          if (p._arc[s] && !k._arc[s]) Object.assign(off, { [`hand${s}p`]: null, [`hand${s}`]: p[`hand${s}`] });
          if (!p._arc[s] && k._arc[s]) Object.assign(on, { [`hand${s}p`]: null });
        }
        if (Object.keys(off).length) out.push({ t: p.t, ease: p.ease, ...off });
        if (Object.keys(on).length) {
          const { show, hide, ...rest } = k;
          out.push({ ...rest, ...on });
        }
      }
      out.push(k);
    }
    return out;
  }
  // Stopa uniesiona tak, żeby ani palce, ani pięta nie wchodziły pod ziemię.
  function nadZiemia(keys) {
    return keys.map((k) => {
      const o = { ...k };
      for (const s of ['N', 'F']) {
        const f = o[`foot${s}`];
        const a = o[`foot${s}a`];
        if (!f || !a || f[1] === 0) continue;
        const need = a > 0 ? -TOE * Math.sin(a * RAD) : 1.3 * Math.sin(a * RAD);
        if (f[1] > need) o[`foot${s}`] = [f[0], n2(need)];
      }
      return o;
    });
  }
  // Stopa wsparta na palcach: czubek stoi, pięta uniesiona o kąt a.
  const palce = (x, a) => [n2(x + TOE * (1 - Math.cos(a * RAD))), n2(-TOE * Math.sin(a * RAD))];

  // Obrót (i przesuw wzdłuż drzewca) rekwizytu jako @keyframes, próbkowany między kluczami ich ease.
  // Wynik: { rot, anim } — rot to obrót w t = 0 (atrybut transform rekwizytu, widoczny też przy ograniczonym ruchu),
  // anim to obrót względem niego.
  function animOf(rots, side, dur, withSlide) {
    const out = {};
    const pc = (t) => `${n3((t / dur) * 100)}%`;
    const base = n2(rots.find((r) => r[side])?.[side].rot ?? 0);
    const tr = (o) => `rotate(${n2(o.rot - base)}deg)${withSlide ? ` translate(${n2(o.slide)}px,0)` : ''}`;
    const list = rots.filter((r) => r[side]);
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      const e = EASE[a.ease || 'inout'] || EASE.inout;
      const dA = Math.max(Math.abs(b[side].rot - a[side].rot), Math.abs(b[side].slide - a[side].slide) * 4);
      const n = b.t - a.t < 0.05 ? 1 : Math.min(6, Math.max(1, Math.ceil(dA / 7)));
      for (let j = 0; j < n; j++) {
        const u = j / n;
        const w = e(u);
        out[pc(a.t + (b.t - a.t) * u)] = tr({ rot: a[side].rot + (b[side].rot - a[side].rot) * w, slide: a[side].slide + (b[side].slide - a[side].slide) * w });
      }
    }
    out['100%'] = tr(list[list.length - 1][side]);
    return { rot: base, anim: out };
  }
  // Klucze dla silnika: bez uchwytów sprawdzających.
  const clean = (keys) => keys.map((k) => { const o = {}; for (const [f, v] of Object.entries(k)) if (f[0] !== '_') o[f] = v; return o; });

  // Metadane styku (testy, docs §G.3): klucze z polem hit → { t, hand, prop, tip (punkt w układzie rekwizytu), target
  // [px przed stopami, px nad ziemią], k }. Rekwizyt N: grot dory/oszczepu; F: przód obręczy tarczy.
  function contactsOf(spec, K, rootX = 0) {
    const out = [];
    for (const k of spec) {
      for (const [s, pt] of Object.entries(k.hit || {})) {
        const tip = s === 'N' ? [9.5, 0] : [K.shield.C[0] + K.shield.RX, K.shield.C[1]];
        out.push({ t: k.t, hand: s, prop: s === 'N' ? (K.hero ? 'dory' : 'jav') : 'tarcza', tip, target: [n2((pt[0] + rootX) * K.k), n2(-pt[1] * K.k)], k: K.k, tol: 1 });
      }
    }
    return out;
  }
  // Wspólne narzędzia dla spar.js.
  const kit = { contactsOf, n2, n3, add, sub, mul, rotv, dirB, near, wrap, palce, build, animOf, clean, tipOf, rimOf, shieldOf, DORY: doryP, JAV: javP, EASE, TOE, solveArm, shoulder }; // DORY i JAV: malunek albo wektor
  Object.defineProperty(R, 'drillKit', { value: kit, configurable: true });

  // ---------- rodzaje ----------
  // Cele na kukle w px mapy (przed stopami, nad ziemią), wspólne dla trzech kukieł (C.0 specyfikacji): pchnięcie trafia
  // w słomiany tułów (przód 16,3–18,2 px przed, tył o 14,9 px dalej; wysokość 15,2–33,7 px), uderzenie tarczą w jego przód.
  const PX = { thrust: [[25.2, 27.4], [24.2, 24.8], [26.0, 28.0]], bash: [17.2, 24.4], jav: [23.7, 26.6] };
  function kindOf(hero) {
    const k = hero ? 1.45 : 1.25;
    const u = ([a, b]) => [n2(a / k), n2(-b / k)];
    return {
      hero, k, sel: !hero, el: { N: EL, F: -1 },
      N: { g: 9.5, g0: 9.5 },
      F: {},
      shield: shieldOf(hero),
      thrust: PX.thrust.map(u),
      bash: u(PX.bash),
      jav: u(PX.jav),
    };
  }

  // ---------- bloki obwodu ----------
  // Każdy blok zaczyna się i kończy w gardzie G (ten sam pełny stan), więc obwód skleja się bez przejść i pętla się domyka.
  // X: miejsce postawy (stopa przednia F w X + 3,1, tylna N w X − 3,0), kilka u za środkiem stanowiska: dory sięga 9,5 u
  // przed chwyt, więc z postawy tuż przy kukle grot stałby w słomie już w gardzie, a dłoń przy barku (ręka bez zasięgu).
  // Garda: dory poziomo na wysokości piersi, grot tuż przed kukłą; tarcza przed piersią. Dłoń z dory trzymamy zawsze
  // co najmniej 3 u od barku (bliżej ręka przeskakuje łokciem na drugą stronę).
  function guard(K, X) {
    return {
      hip: [X + 0.1, -15.05], lean: 7, head: -6, fN: [X - 3.0, 0], fF: [X + 3.1, 0], aN: 0, aF: 0,
      N: { tip: [X + 14.6, -22.4], b: -6 },
      F: { c: [X + 5.0, -21.4], s: -3 },
    };
  }
  const G0 = (K, X, t, o = {}) => ({ t, ...guard(K, X), ...o });

  // T: seria trzech pchnięć (0,84 s każde): wykrok przednią stopą, potem każde pchnięcie z napięcia (dłoń cofa się
  // do biodra), biodro i bark idą za grotem, tylna pięta odchodzi od ziemi; po trafieniu krótkie zatrzymanie w słomie,
  // powrót; na końcu dostawienie stopy.
  function blokT(K, X) {
    const g = guard(K, X);
    const step = 2.2;
    const fF2 = [g.fF[0] + step, 0];
    const keys = [G0(K, X, 0)];
    keys.push({ t: 0.16, hip: [X + 0.7, -14.95], fF: [g.fF[0] + step * 0.55, -1.1], aF: -8, N: { tip: [X + 14.2, -21.8], b: -7 }, ease: 'out' });
    let t = 0.32;
    K.thrust.forEach((hit, i) => {
      // napięcie: dłoń do biodra, grot cofa się przed tarczą, ciężar na tylnej nodze
      keys.push({ t, hip: [X + 1.0, -14.8], lean: 4, head: -6, fF: fF2, aF: 0, aN: 0, fN: g.fN, N: { tip: [X + 13.6 - i * 0.3, -20.6 - i * 0.4], b: -9 }, F: { c: [X + 5.8, -21.4], s: -4 }, ease: 'inout' });
      // pchnięcie: biodro i bark w przód, tylna pięta w górę, grot w kukle
      keys.push({ t: n3(t + 0.24), hip: [X + 2.9, -14.3], lean: 15, head: -12, fN: palce(g.fN[0], 22), aN: 22, N: { tip: hit, b: 3 + i * 2 }, F: { c: [X + 7.6, -20.4], s: -8 }, ease: 'in', hit: { N: hit } });
      keys.push({ t: n3(t + 0.34), hip: [X + 3.0, -14.25], lean: 16, N: { tip: [hit[0] + 0.2, hit[1] + 0.05], b: 3 + i * 2 }, ease: 'out' });
      t = n3(t + 0.84);
    });
    // wyrwanie grotu, powrót i dostawienie stopy
    keys.push({ t: n3(t - 0.1), hip: [X + 1.2, -14.8], lean: 8, head: -7, fN: g.fN, aN: 0, N: { tip: [X + 15.6, -22.2], b: -5 }, F: g.F, ease: 'inout' });
    keys.push({ t: n3(t + 0.1), hip: [X + 0.6, -14.95], fF: [g.fF[0] + step * 0.45, -1.0], aF: 8, N: { tip: [X + 15.0, -22.3], b: -6 } });
    keys.push(G0(K, X, n3(t + 0.28)));
    return keys;
  }

  // S: szarża z tarczą: dwa kroki do kukły (dory opuszczona grotem w przód przy biodrze), dwa uderzenia tarczą co 1,6 s
  // — całe ciało za tarczą, przód obręczy w przód kukły — odbicie i dwa kroki w tył.
  function blokS(K, X) {
    const g = guard(K, X);
    const RX = K.shield.RX;
    const d = 2.6; // długość kroku
    const cHit = (s) => sub(sub(K.bash, rotv([RX, 0], s)), rotv([0, 0], s)); // środek tarczy, gdy przód obręczy w kukle
    const low = (x) => ({ tip: [x + 12.4, -18.4], b: 4 }); // dory nisko przy biodrze
    const keys = [G0(K, X, 0)];
    keys.push({ t: 0.22, hip: [X + 0.6, -14.95], lean: 9, fF: [g.fF[0] + d * 0.55, -1.2], aF: -8, N: low(X + 0.4), F: { c: [X + 5.6, -21.6], s: -2 }, ease: 'out' });
    keys.push({ t: 0.4, hip: [X + 1.4, -15.0], fF: [g.fF[0] + d, 0], aF: 0, N: low(X + 1.3) });
    keys.push({ t: 0.58, hip: [X + 2.2, -14.95], fN: [g.fN[0] + d * 0.55, -1.1], aN: 10, N: low(X + 2.0) });
    keys.push({ t: 0.76, hip: [X + 2.6, -15.0], fN: [g.fN[0] + d, 0], aN: 0, N: low(X + 2.6), F: { c: [X + 7.4, -21.2], s: 0 } });
    const fNb = g.fN[0] + d;
    for (const [i, t0] of [[0, 0.76], [1, 2.36]]) {
      const s = -4 - i * 2;
      // napięcie: ciężar w tył, tarcza do siebie
      keys.push({ t: n3(t0 + 0.24), hip: [X + 2.0, -14.8], lean: 4, head: -5, N: low(X + 1.8), F: { c: [X + 6.6, -21.0], s: 2 } });
      // uderzenie: biodro w przód, pochylenie, tylna pięta w górę
      keys.push({ t: n3(t0 + 0.46), hip: [X + 5.2, -14.3], lean: 17, head: -14, fN: palce(fNb, 24), aN: 24, N: low(X + 4.6), F: { c: cHit(s), s }, ease: 'in', hit: { F: K.bash } });
      keys.push({ t: n3(t0 + 0.58), hip: [X + 4.8, -14.35], lean: 15, F: { c: add(cHit(s), [-0.5, 0.1]), s: s + 2 }, ease: 'out' });
      keys.push({ t: n3(t0 + 0.98), hip: [X + 2.8, -14.8], lean: 6, head: -6, fN: [fNb, 0], aN: 0, N: low(X + 2.6), F: { c: [X + 7.2, -21.0], s: 1 } });
    }
    keys.push({ t: 3.6, hip: [X + 2.0, -14.95], fN: [g.fN[0] + d * 0.45, -1.0], aN: 8, N: low(X + 1.6), ease: 'out' });
    keys.push({ t: 3.78, hip: [X + 1.3, -15.0], fN: g.fN, aN: 0 });
    keys.push({ t: 3.96, hip: [X + 0.6, -14.95], fF: [g.fF[0] + d * 0.45, -1.0], aF: 8 });
    keys.push({ t: 4.14, hip: [X + 0.1, -15.05], fF: g.fF, aF: 0, N: { tip: [X + 14.0, -21.4], b: -4 } });
    keys.push(G0(K, X, 4.4));
    return keys;
  }

  // G: garda i praca nóg: krok w przód (przednia, potem tylna stopa), zwód grotem, krok w tył, przysiad za tarczą
  // (głowa za obręczą), wyprost.
  function blokG(K, X) {
    const g = guard(K, X);
    const d = 1.6;
    const sp = (dx, dy = 0, b = -6) => ({ tip: [X + 14.6 + dx, -22.4 + dy], b });
    const keys = [G0(K, X, 0)];
    keys.push({ t: 0.2, hip: [X + 0.6, -14.95], fF: [g.fF[0] + d * 0.55, -1.1], aF: -8, N: sp(0.5), ease: 'out' });
    keys.push({ t: 0.38, hip: [X + 1.1, -15.0], fF: [g.fF[0] + d, 0], aF: 0, N: sp(1.0) });
    keys.push({ t: 0.56, hip: [X + 1.5, -15.0], fN: [g.fN[0] + d * 0.55, -1.0], aN: 10, N: sp(1.3) });
    keys.push({ t: 0.74, hip: [X + 1.7, -15.05], fN: [g.fN[0] + d, 0], aN: 0, N: sp(1.6), F: { c: [X + 6.6, -21.4], s: -3 } });
    // zwód: grot szarpie w przód i wraca
    keys.push({ t: 0.9, lean: 12, head: -10, N: sp(3.0, 1.0, 0), ease: 'out' });
    keys.push({ t: 1.08, lean: 7, head: -6, N: sp(1.5) });
    // krok w tył: tylna stopa pierwsza
    keys.push({ t: 1.28, hip: [X + 1.2, -14.95], fN: [g.fN[0] + d * 0.45, -1.0], aN: 8, N: sp(1.1), ease: 'out' });
    keys.push({ t: 1.46, hip: [X + 0.8, -15.0], fN: g.fN, aN: 0, N: sp(0.6), F: g.F });
    keys.push({ t: 1.64, hip: [X + 0.4, -14.95], fF: [g.fF[0] + d * 0.45, -1.0], aF: 8, N: sp(0.2) });
    keys.push({ t: 1.82, hip: [X + 0.1, -15.05], fF: g.fF, aF: 0, N: sp(0) });
    // przysiad za tarczą: głowa schodzi za obręcz, grot nisko nad ziemią przed tarczą
    keys.push({ t: 2.2, hip: [X - 0.4, -12.6], lean: 16, head: -14, N: { tip: [X + 14.0, -18.4], b: -2 }, F: { c: [X + 5.6, -19.8], s: -6 }, ease: 'out' });
    keys.push({ t: 2.62, hip: [X - 0.3, -12.7], lean: 15, head: -12 });
    keys.push(G0(K, X, 3.1));
    return keys;
  }

  // P (hoplita): pyrrhiche. Przysiad, wyskok obunóż (stopy 1,8 u nad ziemią przez 0,3 s), tarcza wysoko, dory uniesiona
  // nad głowę, lądowanie w przysiadzie, unik za tarczą, wyprost z pchnięciem w powietrze i tupnięcie.
  function blokP(K, X) {
    const g = guard(K, X);
    const up = (x, y) => ({ tip: [x + 9.0, y - 3.0], b: -18 }); // dory nad głową, grot w przód i w górę
    const keys = [G0(K, X, 0)];
    keys.push({ t: 0.36, hip: [X - 0.2, -13.0], lean: 12, head: -10, N: { tip: [X + 13.6, -19.6], b: -4 }, F: { c: [X + 4.8, -20.4], s: -4 }, ease: 'in' });
    // odbicie: pięty w górę, dory w górę
    keys.push({ t: 0.55, hip: [X + 0.6, -15.3], lean: 4, head: -6, fN: palce(g.fN[0], 30), aN: 30, fF: palce(g.fF[0], 30), aF: 30, N: up(X + 4.6, -29.4), F: { c: [X + 4.6, -24.4], s: -10 } });
    // lot: obie stopy 1,8 u nad ziemią
    keys.push({ t: 0.7, hip: [X + 1.0, -17.3], lean: 2, head: -4, fN: [g.fN[0] + 0.6, -1.8], aN: 18, fF: [g.fF[0] + 0.2, -1.8], aF: 12, N: up(X + 5.6, -32.0), F: { c: [X + 4.8, -26.0], s: -12 }, ease: 'out' });
    keys.push({ t: 0.85, hip: [X + 1.2, -17.1], fN: [g.fN[0] + 1.0, -1.8], fF: [g.fF[0] + 0.6, -1.8], N: up(X + 5.8, -31.6) });
    // lądowanie w przysiadzie (stopy o 1 u dalej)
    keys.push({ t: 1.0, hip: [X + 1.2, -14.4], lean: 8, head: -8, fN: [g.fN[0] + 1.0, 0], aN: 0, fF: [g.fF[0] + 1.0, 0], aF: 0, N: up(X + 5.6, -29.0), F: { c: [X + 5.6, -22.4], s: -6 } });
    keys.push({ t: 1.2, hip: [X + 1.0, -12.8], lean: 14, head: -12, N: { tip: [X + 17.2, -19.6], b: -4 }, ease: 'out' });
    // unik za tarczą: tarcza wysoko, głowa w dół, grot nisko
    keys.push({ t: 1.65, hip: [X + 0.6, -12.6], lean: 20, head: -16, N: { tip: [X + 16.6, -17.4], b: 2 }, F: { c: [X + 6.4, -19.6], s: -14 } });
    keys.push({ t: 1.95, hip: [X + 0.8, -12.8], lean: 18, head: -12 });
    // wyprost z pchnięciem w powietrze nad kukłą
    keys.push({ t: 2.25, hip: [X + 2.2, -14.6], lean: 12, head: -10, fN: palce(g.fN[0] + 1.0, 20), aN: 20, N: { tip: [X + 21.0, -27.6], b: -8 }, F: { c: [X + 6.8, -21.2], s: -6 }, ease: 'out' });
    keys.push({ t: 2.5, hip: [X + 1.4, -14.9], lean: 8, head: -7, fN: [g.fN[0] + 1.0, 0], aN: 0, N: { tip: [X + 15.6, -22.4], b: -6 } });
    // tupnięcie przednią nogą i powrót na miejsce (tylna stopa cofa się pierwsza)
    keys.push({ t: 2.7, hip: [X + 1.0, -15.0], fF: [g.fF[0] + 0.8, -1.6], aF: -6, ease: 'out' });
    keys.push({ t: 2.84, hip: [X + 1.0, -14.6], fF: [g.fF[0] + 1.0, 0], aF: 0, ease: 'in' });
    keys.push({ t: 3.08, hip: [X + 0.6, -14.95], fN: [g.fN[0] + 0.5, -1.0], aN: 8 });
    keys.push({ t: 3.26, hip: [X + 0.4, -15.0], fN: g.fN, aN: 0 });
    keys.push({ t: 3.44, hip: [X + 0.2, -14.95], fF: [g.fF[0] + 0.5, -1.0], aF: 8 });
    keys.push(G0(K, X, 3.62));
    return keys;
  }

  // J (peltast): rzut oszczepem w kukłę. Oszczep nad bark, zamach (ramię w tył, ciężar na tylnej nodze), krok, rzut
  // łukiem nad barkiem; oszczep w dłoni znika, lecący (javLot) wbija się w kukłę i tkwi w niej do końca bloku; peltast
  // dostawia nogę i dobywa drugi oszczep zza pelty.
  const RELEASE = 1.0;
  function blokJ(K, X) {
    const g = guard(K, X);
    const keys = [G0(K, X, 0)];
    // oszczep nad bark: dłoń przy uchu, grot w przód
    keys.push({ t: 0.3, hip: [X - 0.2, -15.0], lean: 2, head: -6, N: { p: [165, 0.6], b: -6, arc: 1 }, F: { c: [X + 5.6, -22.6], s: -6 }, ease: 'inout' });
    keys.push({ t: 0.56, hip: [X - 0.9, -15.0], lean: -8, head: -4, N: { p: [236, 0.95], b: -14, arc: 1 }, F: { c: [X + 6.2, -23.0], s: -8 } });
    keys.push({ t: 0.74, hip: [X - 0.2, -14.9], fF: [g.fF[0] + 1.2, -1.2], aF: -8, N: { p: [233, 0.95], b: -12, arc: 1 }, ease: 'out' });
    keys.push({ t: 0.88, hip: [X + 0.6, -14.8], lean: -4, fF: [g.fF[0] + 2.4, 0], aF: 0, N: { p: [212, 0.9], b: -8, arc: 1 }, F: { c: [X + 7.2, -23.2], s: -10 } });
    // rzut: łokieć prowadzi, ramię wylatuje w przód nad barkiem
    keys.push({ t: RELEASE, hip: [X + 1.8, -14.6], lean: 10, head: -10, fN: palce(g.fN[0], 24), aN: 24, N: { p: [150, 0.95], b: -2, arc: 1 }, F: { c: [X + 4.6, -20.0], s: 4 }, ease: 'in', hide: ['jav'], show: ['javLot'] });
    keys.push({ t: 1.14, hip: [X + 2.8, -14.2], lean: 22, head: -12, N: { p: [96, 0.95], b: 30, arc: 1 }, F: { c: [X + 3.2, -18.0], s: 10 }, ease: 'out' });
    keys.push({ t: 1.6, hip: [X + 2.2, -14.7], lean: 10, head: -8, fN: g.fN, aN: 0, N: { p: [32, 0.94], b: 60, arc: 1 }, F: { c: [X + 6.4, -21.6], s: -2 } });
    // dostawienie: przednia noga wraca
    keys.push({ t: 1.84, hip: [X + 1.2, -14.9], fF: [g.fF[0] + 1.2, -1.1], aF: 8, N: { p: [28, 0.94], b: 60, arc: 1 } });
    keys.push({ t: 2.02, hip: [X + 0.3, -15.05], lean: 6, fF: g.fF, aF: 0, N: { p: [36, 0.8], b: 40, arc: 1 } });
    // dobycie drugiego oszczepu zza pelty: bliższa dłoń sięga za tarczę (oszczep pionowo grotem w górę)
    keys.push({ t: 2.42, lean: 9, head: -2, N: { p: [70, 0.55], b: -84, arc: 1 }, F: { c: [X + 5.2, -21.0], s: -2 } });
    keys.push({ t: 2.6, N: { p: [72, 0.55], b: -84, arc: 1 }, show: ['jav'] });
    keys.push({ t: 2.98, lean: 7, head: -6, N: { p: [92, 0.6], b: -30, arc: 1 } });
    keys.push(G0(K, X, 3.4));
    return keys;
  }

  // Odpoczynek (wypełnia obwód do 24 s): dory opuszczona stopką na ziemię (dłoń zsuwa się po drzewcu), tarcza
  // opuszczona przy nodze, dwa oddechy, spojrzenie na kukłę; dur rozciąga oddechy.
  function blokB(K, X, dur = 4.0) {
    const g = guard(K, X);
    const butt = X + 5.6;
    const gr = K.hero ? 9.5 + 31.2 : 9.5 + 16.5; // od stopki do grotu
    // drzewce wsparte stopką o ziemię w punkcie x pod kątem b, dłoń na wysokości y: grot, kąt i chwyt (g od grotu)
    const wsparta = (x, y, b) => {
      const dir = dirB(b);
      const dist = y / dir[1];
      return { tip: [x + dir[0] * gr, dir[1] * gr], b, g: gr - dist, pref: 80 };
    };
    const rest = (y, lean, head, t, o = {}) => ({ t, hip: [X + 0.1, y], lean, head, N: wsparta(butt, -21.0, -90), F: { c: [X + 4.4, -12.4], s: 4 }, ...o });
    const keys = [G0(K, X, 0)];
    keys.push({ t: 0.5, hip: [X + 0.1, -15.2], lean: 4, head: -4, N: wsparta(butt + 0.6, -21.6, -82), F: { c: [X + 4.8, -16.0], s: 2 }, ease: 'inout' });
    keys.push(rest(-15.4, 1, 0, 0.9));
    const br = Math.max(0.4, (dur - 2.2) / 2);
    keys.push(rest(-15.65, -1, -6, n3(0.9 + br * 0.5), { ease: 'inout' }));
    keys.push(rest(-15.35, 2, 4, n3(0.9 + br)));
    keys.push(rest(-15.65, -1, -2, n3(0.9 + br * 1.5)));
    keys.push(rest(-15.4, 1, 2, n3(0.9 + br * 2)));
    // dory podniesiona ukośnie (dłoń zsuwa się do chwytu bojowego), potem grot opada do gardy — stopka nie szoruje ziemi
    const lift = (y, b, gg) => ({ tip: add([X + 5.4, y], mul(dirB(b), gg)), b, g: gg });
    keys.push({ t: n3(dur - 0.95), hip: [X + 0.1, -15.3], lean: 3, head: -4, N: lift(-25.0, -62, K.hero ? 15 : 9.5), F: { c: [X + 4.6, -16.0], s: 0 } });
    keys.push({ t: n3(dur - 0.45), hip: [X + 0.1, -15.2], lean: 5, head: -5, N: lift(-22.6, -30, 9.5), F: { c: [X + 4.8, -19.0], s: -2 } });
    keys.push(G0(K, X, dur));
    return keys.map((k) => ({ ...k, fN: g.fN, fF: g.fF, aN: 0, aF: 0 }));
  }
  // Oględziny grotu: dory pionowo przed twarzą, głowa w górę, obrót drzewca w dłoni.
  function blokI(K, X, dur = 3.0) {
    const keys = [G0(K, X, 0)];
    const v = (dx, dy, b) => ({ tip: [X + 5.6 + dx, -43.2 + dy], b, pref: 70 });
    keys.push({ t: 0.3, lean: 3, head: -10, hip: [X + 0.1, -15.2], N: { tip: add([X + 5.6, -27.4], mul(dirB(-48), 9.5)), b: -48 }, ease: 'in' });
    keys.push({ t: 0.62, lean: 0, head: -18, hip: [X + 0.1, -15.3], N: v(0, 0, -82), F: { c: [X + 4.6, -19.4], s: 0 }, ease: 'out' });
    keys.push({ t: 1.2, head: -24, N: v(0.4, -0.4, -80) });
    keys.push({ t: 1.8, head: -20, N: v(-0.4, -0.2, -86) });
    keys.push({ t: n3(dur - 0.7), head: -14, lean: 3, N: { tip: add([X + 5.6, -27.4], mul(dirB(-48), 9.5)), b: -48 } });
    keys.push(G0(K, X, dur));
    return keys;
  }
  // Sklejenie bloków (każdy od gardy do gardy) w pętlę o długości total; ostatni odpoczynek wypełnia resztę.
  function obwod(K, X, plan, total = 24) {
    const fixed = plan.filter((p) => p !== 'B' && p !== 'I');
    const BLOK = { T: blokT, S: blokS, G: blokG, P: blokP, J: blokJ };
    const lenOf = (p) => { const k = BLOK[p](K, X); return k[k.length - 1].t; };
    const used = fixed.reduce((s, p) => s + lenOf(p), 0);
    const nRest = plan.length - fixed.length;
    const restDur = (total - used) / nRest;
    const out = [];
    let t = 0;
    for (const p of plan) {
      const keys = BLOK[p] ? BLOK[p](K, X) : p === 'I' ? blokI(K, X, n3(restDur)) : blokB(K, X, n3(restDur));
      const last = keys[keys.length - 1].t;
      for (const k of (out.length ? keys.slice(1) : keys)) out.push({ ...k, t: n3(k.t + t) });
      t = n3(t + last);
    }
    return { spec: out, dur: t };
  }

  // Miejsce postawy: hoplita 1,6 u za środkiem stanowiska, peltast przesunięty tak, jak przesunięta jest dla niego kukła.
  const XH = -4.2;
  const stanceX = (K) => n2(XH + (K.thrust[0][0] - kindOf(true).thrust[0][0]));
  const PLANS = [
    ['T', 'B', 'G', 'T', 'I', 'S', 'B'],
    ['G', 'B', 'T', 'S', 'I', 'T', 'B'],
    ['T', 'S', 'B', 'G', 'X', 'I'],
    ['X', 'B', 'T', 'G', 'I', 'T'],
  ];
  // props: dory/oszczep w bliższej dłoni, tarcza w dalszej (za dłonią); obroty z animOf.
  function register(name, K, keysSpec, dur, extra = {}) {
    const sel = !!extra.selector;
    const { keys, rots, probes } = build(keysSpec, K, { selector: sel });
    const contacts = contactsOf(keysSpec, K, extra.rootX || 0);
    // Sondy zasięgu (ręka prawie prosta albo złożona przy barku) to wskazówki dla autora klipu: tylko na stronach dev/,
    // na mapie konsola zostaje czysta (prawdziwe przekroczenia zgłasza kompilator rdzenia).
    if (probes.length && /\/dev\//.test(location.pathname || '')) console.warn(`[AkRig] ${name}: ${probes.slice(0, 4).join('; ')}`);
    const props = {
      [K.hero ? 'dory' : 'jav']: { slot: 'toolN', svg: K.hero ? doryP : javP, ...animOf(rots, 'N', dur, true) },
      tarcza: { slot: 'toolF', svg: K.shield.svg, ...animOf(rots, 'F', dur, false) },
      ...(extra.props || {}),
    };
    const { rootX, ...ext } = extra;
    const def = { act: 'drill', dur, set: 'panoply', props, keys: clean(keys), contacts, ...ext, props };
    R.clip(name, def);
    return { keys, rots };
  }

  // Lecący oszczep (J): od dłoni w chwili wyrzutu do kukły (grot w słomie), chwila w kukle, potem wypada i leży na piasku
  // przed kukłą do końca bloku (propsF, układ korzenia: początek rysunku w chwycie, grot 9,5 u dalej).
  function javFlight(K, t0, dur, keys) {
    const k0 = keys.find((k) => Math.abs(k.t - t0) < 1e-3);
    if (!k0) return null;
    const r = k0._rN;
    const from = add(r.W, rotv(GRIP, r.h)); // chwyt w chwili wyrzutu
    const b1 = 14; // wbity lekko w dół
    const grip1 = sub(K.jav, mul(dirB(b1), 9.5 - 2.0)); // 2 u grotu w słomie
    const pc = (t) => `${n3((t / dur) * 100)}%`;
    const tr = (p, b) => `translate(${n2(p[0])}px,${n2(p[1])}px) rotate(${n2(b)}deg)`;
    const anim = {};
    const T = 0.22;
    for (let i = 0; i <= 5; i++) {
      const u = i / 5;
      const p = [from[0] + (grip1[0] - from[0]) * u, from[1] + (grip1[1] - from[1]) * u - Math.sin(u * Math.PI) * 1.4];
      anim[pc(t0 + T * u)] = tr(p, r.ang + (b1 - r.ang) * u);
    }
    // drgnięcie w słomie i wypadnięcie: obrót wokół grotu w dół, potem leży (grot 2 u dalej niż kukła, drzewce w przód)
    const tipAt = (g, b) => add(g, mul(dirB(b), 9.5));
    const tip1 = tipAt(grip1, b1);
    anim[pc(t0 + T + 0.12)] = tr(sub(tip1, mul(dirB(b1 + 5), 9.5)), b1 + 5);
    anim[pc(t0 + T + 0.24)] = tr(grip1, b1);
    anim[pc(t0 + T + 0.36)] = tr(grip1, b1);
    const lieTip = [tip1[0] + 15, -0.35];
    anim[pc(t0 + T + 0.56)] = tr(sub([tip1[0] + 8, -5], mul(dirB(36), 9.5)), 36);
    anim[pc(t0 + T + 0.72)] = tr(sub(lieTip, mul(dirB(0), 9.5)), 0);
    anim['0%'] = tr(from, r.ang);
    anim['100%'] = tr(sub(lieTip, mul(dirB(0), 9.5)), 0);
    const sorted = Object.fromEntries(Object.entries(anim).sort((a, b) => parseFloat(a[0]) - parseFloat(b[0])));
    return { z: 'propsF', svg: javP, anim: sorted };
  }

  // ---------- obwody przy kukle ----------
  for (const hero of [true, false]) {
    const K = kindOf(hero);
    const X = stanceX(K);
    for (let v = 0; v < 4; v++) {
      const plan = PLANS[v].map((p) => (p === 'X' ? (hero ? 'P' : 'J') : p));
      const { spec, dur } = obwod(K, X, plan);
      const name = `drill-${hero ? 'hop' : 'pel'}-${v}`;
      const extra = hero ? { v, where: '.hero[data-role="dummy"]' } : { selector: `.w.peltast.act-drill[data-role="dummy"] .ak-rig[data-v="${v}"]` };
      if (!hero && plan.includes('J')) {
        // czasy wyrzutu w obwodzie: blok J zaczyna się tam, gdzie poprzednie się skończyły
        const { keys } = build(spec, K, { selector: true });
        const rel = spec.filter((k) => k.hide?.includes('jav')).map((k) => k.t);
        const show = spec.filter((k) => k.show?.includes('jav')).map((k) => k.t);
        const fl = javFlight(K, rel[0], dur, keys);
        // leżący oszczep znika w kluczu, w którym peltast z nowym oszczepem wraca do gardy (koniec bloku J)
        const endJ = spec.find((k) => k.t >= show[0] + 0.75)?.t;
        const sp2 = spec.map((k) => (k.t === endJ ? { ...k, hide: [...(k.hide || []), 'javLot'] } : k));
        // pierwszy klucz: lecący schowany, oszczep w dłoni widoczny
        sp2[0] = { ...sp2[0], hide: ['javLot'], show: ['jav'] };
        register(name, K, sp2.sort((a, b) => a.t - b.t), dur, { ...extra, props: { javLot: fl } });
      } else register(name, K, spec, dur, extra);
    }
  }

  // ---------- bez roli (legenda, stare dane): pełny obwód v0 bohatera ----------
  // Dawniej sama seria pchnięć (2,7 s w kółko); teraz ten sam wielotaktowy obwód co przy kukle (pchnięcia, garda
  // z krokami, uderzenie tarczą, przerwa), żeby legenda i stanowiska bez roli nie pokazywały jednego taktu.
  {
    const K = kindOf(true);
    const X = stanceX(K);
    const plan = PLANS[0].map((p) => (p === 'X' ? 'P' : p));
    const { spec, dur } = obwod(K, X, plan);
    register('drill', K, spec, dur, { where: ':not([data-role])' });
  }

  // ---------- lekkoatletyka: samotny na stanowisku pary (bez partnera), strój athlete, 16 s ----------
  // Bez kukły i bez styku z miejscem. Układ ruchów jak w palestrze Aten (dysk, oszczep, skok z halterami), przeliczony
  // na kanon Antyku: położenia miednicy i stóp × SK (stosunek długości nóg 16,0 / 20,35), ręce biegunowo wokół barku
  // (kąt i wyprost) bez zmian. Zapasy są własne.
  const SK = 0.786;
  const TOE_A = 4.7; // czubek stopy w kanonie Aten (palce liczone tam, potem skalowane)
  const P = (t, hip, lean, head, aN, aF, o = {}) => ({ t, hip, lean, head, handNp: [aN[0], aN[1] ?? 0.97], handFp: [aF[0], aF[1] ?? 0.97], ...o });
  const palceA = (x, a) => [x + TOE_A * (1 - Math.cos(a * RAD)), -TOE_A * Math.sin(a * RAD)];
  const skala = (keys) => nadZiemia(keys.map((k) => {
    const o = { ...k };
    for (const f of ['hip', 'footN', 'footF']) if (o[f]) o[f] = [n2(o[f][0] * SK), n2(o[f][1] * SK)];
    if (o.hip) o.hip[1] = n2(Math.min(o.hip[1], -11)); // głębokie przysiady Aten w kanonie Antyku nie schodzą niżej
    return o;
  }));
  // Miednica nie wyżej, niż sięgają nogi (stan pełny: brakujące stopy z poprzednich kluczy).
  const sieg = (keys) => {
    let st = { fN: [-1.2, 0], fF: [1.35, 0], aN: 0, aF: 0, hip: [0, -15.4] };
    return keys.map((k) => {
      st = { ...st, ...(k.footN ? { fN: k.footN } : {}), ...(k.footF ? { fF: k.footF } : {}), ...(k.footNa != null ? { aN: k.footNa } : {}), ...(k.footFa != null ? { aF: k.footFa } : {}), ...(k.hip ? { hip: k.hip } : {}) };
      const y = reachHip({ ...st, hip: [st.hip[0], prostuj(st.hip[1])] });
      return k.hip ? { ...k, hip: [k.hip[0], n3(wstecz(Math.max(prostuj(k.hip[1]), y)))] } : k;
    });
  };
  const DISC = '<g transform="translate(.2,.7)"><ellipse rx="1.95" ry="1.95" fill="#7a5a2a" stroke="#3f2b12" stroke-width=".18"/>'
    + '<ellipse rx="1.68" ry="1.68" fill="#a8823e"/><ellipse cx="-.5" cy="-.55" rx=".5" ry=".4" fill="rgba(255,238,196,.55)"/></g>';
  const HALTER = '<g transform="translate(.1,.35) scale(.56)"><path d="M-3.2,-.9 Q-3.5,-1.9 -2.2,-1.8 Q-1.2,-1.7 -.9,-1 L.9,-1 Q1.2,-1.7 2.3,-1.8 Q3.6,-1.8 3.3,-.7 L3.2,.9 Q3.3,1.8 2.2,1.7 Q1.2,1.6 .9,1 L-.9,1 Q-1.2,1.6 -2.2,1.7 Q-3.4,1.7 -3.2,.8 Z" fill="#8a8173" stroke="#4e483e" stroke-width=".3"/></g>';
  const STOI = (t, x = 0, o = {}) => P(t, [x + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], o);
  const STOPY = (x) => ({ footN: [x - 1.5, 0], footF: [x + 1.7, 0], footNa: 0, footFa: 0 });
  // Oddech i rozciąganie między próbami (wypełnia do 16 s): ręce na biodrach, skłon w bok, potrząśnięcie ramionami.
  const odpocznij = (t0, t1, x = 0) => {
    const d = t1 - t0;
    const k = [];
    k.push(P(t0 + d * 0.15, [x + 0.2, -19.7], 0, -4, [30, 0.55], [34, 0.55], { ease: 'inout' }));
    k.push(P(t0 + d * 0.35, [x + 0.2, -19.9], -3, -8, [32, 0.55], [36, 0.55]));
    k.push(P(t0 + d * 0.55, [x + 0.2, -19.6], 4, 4, [30, 0.55], [34, 0.55]));
    k.push(P(t0 + d * 0.7, [x + 0.2, -19.7], 2, 0, [10, 0.97], [18, 0.97]));
    k.push(P(t0 + d * 0.78, [x + 0.2, -19.6], 2, 0, [-6, 0.97], [4, 0.97], { ease: 'linear' }));
    k.push(P(t0 + d * 0.86, [x + 0.2, -19.7], 2, 0, [14, 0.97], [22, 0.97], { ease: 'linear' }));
    k.push(P(t0 + d * 0.93, [x + 0.2, -19.6], 2, 0, [0, 0.97], [8, 0.97]));
    return k;
  };

  // v0 dysk: dysk do piersi, dwa wahadła, zamach jak dyskobol Myrona, wyrzut bez puszczania, krok, powrót, przetarcie.
  const R0 = [-0.2, -19.2];
  const DYSK = [
    P(0, R0, 2, 0, [5, 0.97], [24, 0.9], { footF: [3.2, 0], footN: [-3.6, 0], footFa: 0, footNa: 0 }),
    P(0.8, [0.2, -19], 5, 2, [66, 0.6], [62, 0.62]),
    P(1.2, [-0.3, -18.8], 8, 0, [22, 0.97], [66, 0.75]),
    P(1.55, [-1.2, -18.2], 16, -8, [-46, 0.97], [62, 0.92], { ease: 'out' }),
    P(1.9, [-0.5, -18.6], 9, -3, [14, 0.97], [66, 0.82]),
    P(2.25, [0.3, -19], 5, 0, [72, 0.8], [66, 0.7], { ease: 'out' }),
    P(2.62, [-0.4, -18.6], 10, -3, [22, 0.97], [62, 0.8]),
    P(3, [-1.6, -16.9], 21, -13, [-46, 0.97], [36, 0.92]),
    P(3.32, [-2.5, -15.7], 30, -22, [-98, 0.97], [4, 0.97], { ease: 'out' }),
    P(3.74, [-2.6, -15.5], 31, -23, [-101, 0.97], [3, 0.97]),
    P(3.96, [0.2, -16.9], 18, -10, [-62, 0.97], [34, 0.9], { footN: palceA(-3.6, 16), footNa: 16 }),
    P(4.08, [2, -18], 6, -4, [-6, 0.97], [20, 0.8], { footN: palceA(-3.6, 30), footNa: 30 }),
    P(4.2, [3, -19.2], -6, -4, [80, 0.98], [-14, 0.85], { footN: palceA(-3.6, 44), footNa: 44, ease: 'out' }),
    P(4.44, [3.6, -19.4], -3, -2, [112, 0.98], [-20, 0.85], { footN: [0.4, -2.8], footNa: 22 }),
    P(4.66, [4.1, -19], 4, 0, [98, 0.97], [-6, 0.85], { footN: [4.6, -1], footNa: -4 }),
    P(4.84, [4.3, -18.8], 8, 0, [82, 0.97], [4, 0.85], { footN: [6.2, 0], footNa: 0 }),
    P(5.5, [4.3, -19.2], 3, -6, [16, 0.97], [30, 0.85]),
    P(6.1, [4, -19.3], 3, 0, [12, 0.97], [26, 0.85]),
    P(6.45, [3.2, -19.5], 3, 0, [10, 0.97], [24, 0.85], { footF: [2.2, -1.3], footFa: 10 }),
    P(6.8, [2, -19.2], 3, 0, [8, 0.97], [24, 0.85], { footF: [0.8, 0], footFa: 0 }),
    P(7.15, [1.2, -19.5], 3, 0, [7, 0.97], [24, 0.85], { footN: [2.6, -1.4], footNa: 8 }),
    P(7.5, [0.4, -19.2], 3, 0, [6, 0.97], [24, 0.85], { footN: [-1, 0], footNa: 0 }),
    P(7.85, [0.9, -19.5], 3, 0, [6, 0.97], [24, 0.85], { footF: [2, -1.2], footFa: -6 }),
    P(8.15, [1, -19.2], 3, 0, [5, 0.97], [24, 0.85], { footF: [3.2, 0], footFa: 0 }),
    P(8.5, [0.2, -19.5], 3, 0, [5, 0.97], [24, 0.85], { footN: [-2.4, -1.2], footNa: 8 }),
    P(8.8, R0, 3, 0, [60, 0.62], [58, 0.62], { footN: [-3.6, 0], footNa: 0 }),
    P(9.15, R0, 7, 9, [62, 0.62], [68, 0.72]),
    P(9.45, R0, 7, 9, [62, 0.62], [52, 0.6]),
    P(9.75, R0, 7, 9, [62, 0.62], [68, 0.72]),
    P(10.05, R0, 7, 9, [62, 0.62], [52, 0.6]),
    P(11, R0, 2, 0, [5, 0.97], [24, 0.9]),
    // drugi zamach bez wyrzutu (wahadło i zatrzymanie w pozie Myrona), powrót
    P(11.8, [-0.4, -18.6], 10, -3, [22, 0.97], [62, 0.8]),
    P(12.3, [-1.6, -16.9], 21, -13, [-46, 0.97], [36, 0.92]),
    P(12.7, [-2.5, -15.7], 30, -22, [-98, 0.97], [4, 0.97], { ease: 'out' }),
    P(13.9, [-2.6, -15.5], 31, -23, [-101, 0.97], [3, 0.97]),
    P(14.6, [-0.4, -18.6], 10, -3, [22, 0.97], [62, 0.8]),
    P(15.3, [0.2, -19], 5, 2, [66, 0.6], [62, 0.62]),
    P(16, R0, 2, 0, [5, 0.97], [24, 0.9]),
  ];

  // v1 oszczep z rzemieniem: oszczep nad barkiem, trzy kroki w miejscu (rozbieg), krok skrzyżny, wbicie przedniej nogi,
  // rzut bez puszczania (palce w pętli rzemienia), wybieg, powrót tyłem drobnymi krokami.
  const OSZCZEP = [
    P(0, [0.2, -19.6], 2, -2, [-128, 0.52], [30, 0.9], STOPY(0)),
    P(0.6, [0.2, -19.7], 1, -4, [-128, 0.52], [34, 0.9]),
    // trzy kroki w miejscu: kolana w górę, ramię z oszczepem nieruchome
    ...[0, 1, 2].flatMap((i) => [
      P(1.0 + i * 0.6, [0.4, -19.9], 3, -2, [-127, 0.53], [40, 0.9], { footN: [-1.0, -2.6], footNa: 12, ease: 'out' }),
      P(1.3 + i * 0.6, [0.2, -19.5], 3, -2, [-127, 0.53], [24, 0.9], { footN: [-1.5, 0], footNa: 0, footF: [1.9, -2.4], footFa: 12 }),
      P(1.6 + i * 0.6, [0.2, -19.6], 3, -2, [-128, 0.52], [34, 0.9], { footF: [1.7, 0], footFa: 0 }),
    ]),
    P(3.05, [1.6, -19.2], 4, -2, [-122, 0.7], [50, 0.9], { footN: [3.4, -1.4], footNa: 10 }),
    P(3.35, [3.2, -19.5], 0, -4, [-120, 0.92], [70, 0.9], { footN: [4.9, 0], footNa: 0 }),
    P(3.62, [4.8, -19.2], -6, -5, [-98, 0.97], [84, 0.92], { footF: [6.5, -1.4], footFa: 10 }),
    P(3.9, [6.4, -19.4], -12, -6, [-95, 0.97], [88, 0.92], { footF: [8.1, 0], footFa: 0 }),
    P(4.08, [7.6, -18.4], -14, -6, [-96, 0.97], [80, 0.92], { footN: [9.0, -1.6], footNa: 6 }),
    P(4.24, [8.6, -17.8], -12, -5, [-100, 0.97], [70, 0.92], { footN: [10.4, 0], footNa: 0 }),
    P(4.36, [9.8, -18.4], -2, -4, [-148, 0.8], [36, 0.9], { footN: palceA(10.4, 20), footNa: 20 }),
    P(4.48, [10.6, -19], 10, -2, [-200, 0.7], [-6, 0.88], { footN: palceA(10.4, 34), footNa: 34 }),
    P(4.6, [11.3, -19.2], 20, 0, [-248, 0.97], [-24, 0.9], { ease: 'out' }),
    P(4.78, [11.8, -19], 26, 2, [-294, 0.97], [-16, 0.9]),
    P(5.02, [12.6, -19.2], 18, 0, [-326, 0.97], [0, 0.92], { footN: [12.4, -1.6], footNa: 10 }),
    P(5.28, [13.6, -19.4], 8, -4, [-346, 0.97], [10, 0.95], { footN: [15.2, 0], footNa: 0 }),
    P(6.2, [13.8, -19.6], 2, -8, [-354, 0.97], [12, 0.97]),
    P(6.8, [13.8, -19.6], 2, 0, [-360, 0.97], [12, 0.97], { footF: [8.1, 0] }),
    // powrót tyłem: przednia (F) stoi w 8,1, tylna (N) w 15,2 — najpierw dostawienie, potem kroki
    P(7.15, [11.0, -19.4], 2, 0, [-356, 0.97], [12, 0.97], { footN: [11.5, -1.3], footNa: 8 }),
    P(7.45, [9.8, -19.6], 2, 0, [-354, 0.97], [12, 0.97], { footN: [8.4, 0], footNa: 0 }),
    ...[0, 1, 2, 3].flatMap((i) => {
      const a = 9.9 - i * 2.475;
      const b = a - 2.475;
      const t = 7.8 + i * 1.05;
      return [
        P(t, [a - 0.3, -19.6], 2, 0, [-354, 0.97], [12, 0.97], { footN: [(a + b) / 2 - 1.5, -1.2], footNa: 8 }),
        P(t + 0.26, [b + 0.6, -19.2], 2, 0, [-354, 0.97], [12, 0.97], { footN: [b - 1.5, 0], footNa: 0 }),
        P(t + 0.52, [b + 0.2, -19.6], 2, 0, [-354, 0.97], [12, 0.97], { footF: [(a + b) / 2 + 1.7 + (i === 0 ? -0.8 : 0), -1.1], footFa: 10 }),
        P(t + 0.78, [b + 0.2, -19.6], 2, 0, [-354, 0.97], [12, 0.97], { footF: [b + 1.7, 0], footFa: 0 }),
      ];
    }),
    // oszczep z powrotem nad bark (ramię w przód i w górę, dłoń za głowę), oddech
    P(12.4, [0.2, -19.6], 2, -2, [-264, 0.8], [24, 0.9]),
    P(13.0, [0.2, -19.7], 1, -6, [-180, 0.6], [28, 0.9]),
    P(13.6, [0.2, -19.6], 2, -2, [-128, 0.52], [30, 0.9]),
    P(14.6, [0.2, -19.8], 0, -4, [-128, 0.52], [24, 0.9]),
    P(16, [0.2, -19.6], 2, -2, [-128, 0.52], [30, 0.9], STOPY(0)),
  ];

  // v2 skok w dal z halterami: dwa wymachy, przysiad, odbicie, lot ze zgiętymi kolanami, lądowanie 3 u dalej, powrót.
  const J0 = -4;
  const L0 = J0 + 3.0 / SK;
  const SKOK = [
    STOI(0, J0, STOPY(J0)),
    P(0.5, [J0 + 0.3, -19.7], 0, -1, [92, 0.98], [96, 0.98], { ease: 'out' }),
    P(1, [J0 - 1.4, -15], 16, -11, [-40, 0.97], [-36, 0.97]),
    P(1.5, [J0 + 0.2, -19], 3, -3, [96, 0.98], [100, 0.98], { ease: 'inout' }),
    P(2.1, [J0 - 3.4, -11.6], 28, -22, [-50, 0.97], [-46, 0.97]),
    P(2.34, [J0 - 3.5, -11.4], 28, -22, [-52, 0.97], [-48, 0.97]),
    P(2.56, [J0 - 0.8, -15], 22, -14, [20, 0.97], [24, 0.97], { ease: 'in' }),
    P(2.7, [J0 + 1.2, -19.1], 12, -8, [104, 0.98], [108, 0.98], { footN: palceA(J0 - 1.5, 42), footF: palceA(J0 + 1.7, 42), footNa: 42, footFa: 42 }),
    P(2.88, [J0 + 2.6, -21.4], 8, -6, [120, 0.98], [124, 0.98], { footN: [J0 + 1.2, -3.2], footF: [J0 + 3.6, -3.4], footNa: 22, footFa: 22, ease: 'out' }),
    P(3.05, [L0 - 0.6, -19.4], 12, -8, [60, 0.98], [64, 0.98], { footN: [L0 - 0.8, -2.6], footF: [L0 + 2.4, -2.8], footNa: -10, footFa: -10 }),
    P(3.16, [L0 - 1.0, -17.6], 18, -10, [10, 0.98], [14, 0.98], { footN: [L0 - 1.5, -0.8], footF: [L0 + 1.7, -0.9], footNa: -10, footFa: -10 }),
    P(3.26, [L0 - 1.6, -14.2], 22, -15, [34, 0.97], [38, 0.97], { ...STOPY(L0), ease: 'out' }),
    P(3.5, [L0 - 3.4, -11.6], 30, -24, [78, 0.97], [82, 0.97], { ease: 'out' }),
    P(3.85, [L0 - 3.3, -11.8], 28, -22, [74, 0.97], [78, 0.97]),
    STOI(4.6, L0),
    P(5.2, [L0 + 0.2, -19.8], 0, -3, [9, 0.97], [15, 0.97]),
    STOI(5.7, L0),
    ...[1, 2].flatMap((i) => {
      const a = L0 + ((J0 - L0) * (i - 1)) / 2;
      const b = L0 + ((J0 - L0) * i) / 2;
      const t = 5.9 + (i - 1) * 1.1;
      return [
        P(t + 0.26, [a - 0.3, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footN: [(a + b) / 2 - 1.5, -1.2], footNa: 8 }),
        P(t + 0.52, [b + 0.8, -19.2], 2, 0, [6, 0.97], [12, 0.97], { footN: [b - 1.5, 0], footNa: 0 }),
        P(t + 0.78, [b + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footF: [(a + b) / 2 + 1.7, -1.1], footFa: 10 }),
        P(t + 1.04, [b + 0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footF: [b + 1.7, 0], footFa: 0 }),
      ];
    }),
    STOI(8.4, J0),
    ...odpocznij(8.4, 10.6, J0),
    // przysiady z halterami: ciężarki w tył przy zginaniu kolan, w przód przy wstawaniu
    ...[0, 1].flatMap((i) => {
      const t = 10.6 + i * 2.3;
      return [
        P(t + 0.45, [J0 - 1.5, -15.6], 12, -8, [-26, 0.97], [-22, 0.97], { ease: 'in' }),
        P(t + 0.9, [J0 - 3.4, -11.6], 27, -22, [-44, 0.97], [-40, 0.97], { ease: 'out' }),
        P(t + 1.1, [J0 - 3.4, -11.6], 28, -23, [-46, 0.97], [-42, 0.97]),
        P(t + 1.6, [J0 + 0.4, -19.7], 0, -2, [96, 0.98], [100, 0.98], { ease: 'out' }),
        STOI(t + 2.3, J0),
      ];
    }),
    STOI(16, J0, STOPY(J0)),
  ];

  // v3 zapasy (pale): postawa nisko, krążenie, wejście w nogi (głęboki wykrok, ręce nisko w przód), powrót, sprawl
  // (biodra w dół i w tył, nogi odchodzą w tył krokami, dłonie w dół), wstanie; dwa razy, z oddechem.
  const ST = (t, x, o = {}) => P(t, [x - 0.2, -16.6], 26, -20, [64, 0.62], [70, 0.66], o);
  const ZAP = [
    STOI(0, 0, STOPY(0)),
    ST(0.6, 0, { footN: [-3.2, 0], footF: [2.6, 0] }),
    // krążenie: dwa drobne kroki w przód i w tył
    ST(1.0, 0.6, { footF: [3.6, -1.2], footFa: -6 }),
    ST(1.2, 0.9, { footF: [3.8, 0], footFa: 0 }),
    ST(1.45, 1.1, { footN: [-2.4, -1.0], footNa: 10 }),
    ST(1.65, 1.0, { footN: [-2.0, 0], footNa: 0 }),
    P(1.9, [0.8, -16.2], 28, -22, [72, 0.7], [56, 0.6]),
    P(2.15, [1.0, -16.6], 24, -18, [58, 0.6], [74, 0.7]),
    // wejście w nogi: głęboki wykrok przednią, kolano tylnej nisko, ręce wyciągnięte nisko
    P(2.45, [2.8, -12.8], 38, -30, [84, 0.92], [80, 0.92], { footF: [6.4, -1.6], footFa: -10, ease: 'in' }),
    P(2.62, [4.4, -10.6], 42, -32, [86, 0.95], [82, 0.95], { footF: [7.4, 0], footFa: 0, footN: palceA(-2.0, 50), footNa: 50 }),
    P(3.1, [4.2, -10.8], 40, -30, [70, 0.7], [66, 0.7]),
    // powrót do postawy
    P(3.5, [2.2, -14.4], 30, -24, [64, 0.62], [70, 0.66], { footN: [-2.0, 0], footNa: 0 }),
    ST(3.8, 1.2, { footF: [4.6, -1.2], footFa: 8 }),
    ST(4.0, 1.0, { footF: [3.8, 0], footFa: 0 }),
    // sprawl: biodra w dół i w tył, nogi krokami w tył, dłonie w dół przed sobą
    P(4.4, [-0.6, -13.6], 46, -34, [40, 0.9], [36, 0.9], { footN: [-3.6, -1.6], footNa: 12, ease: 'out' }),
    P(4.6, [-1.6, -12.0], 54, -38, [30, 0.92], [26, 0.92], { footN: [-5.4, 0], footNa: 0 }),
    P(4.8, [-1.8, -11.6], 56, -40, [28, 0.92], [24, 0.92], { footF: [1.4, -1.5], footFa: 10 }),
    P(5.0, [-2.0, -11.2], 58, -40, [26, 0.92], [22, 0.92], { footF: [0.4, 0], footFa: 0 }),
    P(5.6, [-2.0, -11.4], 56, -38, [28, 0.92], [24, 0.92]),
    // wstaje: nogi wracają pod siebie
    P(6.0, [-1.0, -14.0], 34, -26, [60, 0.6], [66, 0.62], { footN: [-3.6, -1.2], footNa: 8 }),
    P(6.25, [0, -15.6], 26, -20, [64, 0.62], [70, 0.66], { footN: [-2.0, 0], footNa: 0 }),
    P(6.5, [0.6, -15.8], 26, -20, [64, 0.62], [70, 0.66], { footF: [2.4, -1.1], footFa: 8 }),
    ST(6.7, 0.4, { footF: [3.2, 0], footFa: 0 }),
    // drugie wejście, krótsze, i powrót
    P(7.2, [2.6, -12.8], 38, -30, [84, 0.92], [80, 0.92], { footF: [6.2, -1.6], footFa: -10, ease: 'in' }),
    P(7.38, [4.0, -10.8], 42, -32, [86, 0.95], [82, 0.95], { footF: [7.2, 0], footFa: 0, footN: palceA(-2.0, 50), footNa: 50 }),
    P(7.8, [2.2, -14.4], 30, -24, [64, 0.62], [70, 0.66], { footN: [-2.0, 0], footNa: 0 }),
    ST(8.1, 1.2, { footF: [4.6, -1.2], footFa: 8 }),
    ST(8.3, 0.4, { footF: [3.2, 0], footFa: 0 }),
    // wyprost i oddech, potrząśnięcie ramion, powrót stóp do postawy stojącej
    P(8.9, [0.2, -19.4], 4, -2, [10, 0.97], [16, 0.97], { footN: [-2.4, -1.0], footNa: 8 }),
    P(9.2, [0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footN: [-1.5, 0], footNa: 0 }),
    P(9.5, [0.2, -19.6], 2, 0, [6, 0.97], [12, 0.97], { footF: [2.4, -1.0], footFa: 8 }),
    STOI(9.8, 0, STOPY(0)),
    ...odpocznij(9.8, 12.4, 0),
    STOI(12.4, 0),
    // rozgrzewka karku i bioder przed kolejną serią
    P(13.0, [0.2, -19.6], 0, -16, [30, 0.55], [34, 0.55]),
    P(13.6, [0.2, -19.6], 0, 14, [30, 0.55], [34, 0.55]),
    P(14.2, [0.6, -19.4], 6, 0, [30, 0.55], [34, 0.55]),
    P(14.8, [-0.4, -19.4], -4, 0, [30, 0.55], [34, 0.55]),
    P(15.4, [0.2, -19.6], 2, 0, [10, 0.97], [16, 0.97]),
    STOI(16, 0, STOPY(0)),
  ];

  const SOLO = '[data-role^="spar-"]:not([data-paired])';
  const ath = (v, keys, props, post = (k) => k, raw = keys) => R.clip(`drill-ath-${v}`, { act: 'drill', v, where: SOLO, dur: 16, set: 'athlete', props, keys: post(sieg(skala(raw))) });
  const discP = () => (pnt() ? PK.pimg('discus', [-1.75, -1.07, 3.9, 3.53]) : DISC);
  const halterP = () => (pnt() ? PK.pimg('halteres', [-1.86, -0.71, 3.98, 2.07]) : HALTER);
  ath(0, DYSK, { dysk: { slot: 'toolN', svg: discP } });
  // Oszczep w dłoni: w rozbiegu i rzucie dłoń idzie za przedramieniem, w powrocie (5,3–12,4 s) trzyma oszczep poziomo
  // przy biodrze (kąt dłoni wprost). Silnik przenosi kąt dłoni na wszystkie klucze, więc podajemy go w każdym kluczu.
  const dlon = (keys, rot) => keys.map((k) => {
    const hip = [k.hip[0], prostuj(k.hip[1])];
    const sh = shoulder(hip, k.lean, 'N');
    const W = add(sh, [Math.sin(k.handNp[0] * RAD) * ARM * k.handNp[1], Math.cos(k.handNp[0] * RAD) * ARM * k.handNp[1]]);
    const th2 = R.ik2(sh, W, S.ua, S.fa, -1).th2;
    const flat = k.t > 4.9 && k.t < 12.9;
    return { ...k, handNa: n2(flat ? th2 + clamp(wrap(-6 - rot - th2), -85, 85) : th2) };
  });
  ath(1, null, { oszczep: { slot: 'toolN', svg: javP, rot: -90 } }, (k) => dlon(k, -90), OSZCZEP);
  ath(2, SKOK, { halN: { slot: 'toolN', svg: halterP }, halF: { slot: 'toolF', svg: halterP } });
  ath(3, ZAP, {});

  // Tarcza z pleców w obwodzie i pchnięciach jest na ramieniu (strój panoply w parts/roles.js chowa ją z torsoB);
  // zabezpieczenie na czas bez stroju: aspis na plecach znika w tych klipach.
  // Ubogi zostaje we własnym stroju (poorKeeps), więc jego tarcza z pleców (gerron, pelta helota) też znika tu wprost.
  const BACK = ['.ak-aspis', '.ak-pelta', '.ak-gerron'];
  R.css(`${BACK.map((b) => `html[data-theme="antyk"] .w.act-drill:not([data-role^="spar-"]) .ak-rig:not(.ak-esc) ${b},`
    + `html[data-theme="antyk"] .w.act-drill[data-paired] .ak-rig:not(.ak-esc) ${b}`).join(',')}{display:none}`);
})();
