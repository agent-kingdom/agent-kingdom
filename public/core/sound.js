'use strict';
// Dźwięki mapy — dwa krótkie, oszczędne sygnały:
// • gong: ktoś czeka w Pałacu na Twoją decyzję albo informację. Raz, gdy podejdzie pod pałac, i jeszcze raz
//   po 2 minutach, jeśli wciąż czeka — potem cisza. Gdy odpowiesz wcześniej, powtórka przepada, a brzmiący gong cichnie.
// • trzask ogniska: ktoś przyszedł do obozu (skończył pracę i czeka na Twoją wiadomość). Raz, cicho.
// Dzwoni tylko świeże zdarzenie: stan starszy niż FRESH_MS (np. sprzed otwarcia mapy) przechodzi bez dźwięku.
// To, co już zadzwoniło, pamiętamy w sessionStorage — przełączenie Pokaz/Na żywo ani przeładowanie nie dzwonią drugi raz.
// Kilka sygnałów naraz idzie po kolei (każdy czekający ma swoje uderzenie), a na końcu toru stoi ogranicznik.
// W pokazie (dane przykładowe) sygnały są rzadkie: najwyżej jeden danego rodzaju na DEMO_COOLDOWN_MS (też po przeładowaniu).
// Wszystko powstaje w przeglądarce (Web Audio): gong i kilka odmian trzasku liczymy do buforów przy pierwszym
// użyciu, bez plików. Dźwięk dochodzi z tej strony ekranu, po której stoi pałac albo obóz.
// Przeglądarka pozwala grać dopiero po geście użytkownika: silnik woła unlock() przy pierwszym kliknięciu,
// dotknięciu lub klawiszu, a wybór (włączony / wyłączony) jest zapamiętany.
window.SpartaSound = (() => {
  const GONG_REPEAT_MS = 120000; // powtórka gongu, jeśli nadal czeka
  const FRESH_MS = 120000; // zdarzenie starsze niż to nie dzwoni (np. czekał już przed otwarciem mapy)
  const VOLUME = 0.8;
  const STRIKE_GAP = 1.6; // s między kolejnymi gongami, gdy kilku czeka naraz
  const CRACKLE_GAP = 2.5; // s między trzaskami
  const DEMO_COOLDOWN_MS = 180000;
  const KEY = 'sparta-sound';
  const RUNG_KEY = 'sparta-rung';
  const AC = window.AudioContext || window.webkitAudioContext;
  const supported = !!AC;

  let wanted = true;
  try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* bez pamięci przeglądarki: domyślnie włączony */ }

  let ctx = null;
  let master = null;
  const gongBufs = [];
  const crackleBufs = [];
  let nextStrike = 0; // czas kontekstu, od którego wolno uderzyć kolejny gong
  let nextRepeat = 0; // to samo dla powtórek przywróconych po przeładowaniu lub zmianie trybu
  let nextCrackle = 0;
  // Co już zadzwoniło: klucz epizodu -> { since, at } (ms). Przeżywa przełączenie trybu i przeładowanie karty.
  // Tu też ostatni sygnał pokazu danego rodzaju ('demo:palace', 'demo:camp'): pokaz po przeładowaniu (zmiana stylu)
  // zaczyna się od nowa, ale limit jednego sygnału na DEMO_COOLDOWN_MS trwa dalej.
  const rung = (() => {
    let m = {};
    try { m = JSON.parse(sessionStorage.getItem(RUNG_KEY) || '{}') || {}; } catch (e) { m = {}; }
    const save = () => {
      const old = Date.now() - 15 * 60000;
      for (const k of Object.keys(m)) if (m[k].at < old) delete m[k];
      try { sessionStorage.setItem(RUNG_KEY, JSON.stringify(m)); } catch (e) { /* bez zapamiętania */ }
    };
    return {
      get: (k) => m[k],
      set(k, v) {
        m[k] = v;
        save();
      },
    };
  })();
  const eps = new Map(); // `${rodzaj}:${id sesji}` -> epizod oczekiwania (pałac) albo przyjścia do obozu

  const running = () => !!ctx && ctx.state === 'running';
  const newBuffer = (n, sr) => (ctx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, sr)).createBuffer(1, n, sr);

  // ---------- gong: brąz uderzony miękkim pobijakiem ----------
  // Niharmoniczne alikwoty z wolnym zanikiem, pary lekko rozstrojonych tonów dają falujący pogłos, ton podstawowy
  // na początku lekko opada; do tego krótki, stłumiony stuk pobijaka.
  function makeGong(sr) {
    const dur = 7.5;
    const n = Math.floor(sr * dur);
    const buf = newBuffer(n, sr);
    const d = buf.getChannelData(0);
    const f0 = 180;
    const parts = [
      [1, 1, 6.5], [1.004, 0.55, 6], [2, 0.5, 4.6], [2.012, 0.28, 4.2], [2.76, 0.34, 3.3],
      [3.42, 0.22, 2.5], [4.17, 0.15, 1.9], [5.43, 0.1, 1.3], [6.8, 0.06, 0.9],
    ];
    // Wspólne dla alikwotów: lekki spadek wysokości na początku i narastanie ataku (liczone raz, nie 9 razy).
    const bend = new Float32Array(n);
    const att = new Float32Array(n);
    for (let i = 0, e = 1, k = Math.exp(-1 / (sr * 0.15)); i < n; i++, e *= k) {
      bend[i] = 1 + 0.012 * e;
      att[i] = Math.min(1, i / (sr * 0.006));
    }
    for (const [ratio, amp, tau] of parts) {
      let ph = Math.random() * Math.PI * 2;
      const w = (2 * Math.PI * f0 * ratio) / sr;
      const k = Math.exp(-1 / (sr * tau));
      for (let i = 0, env = amp; i < n; i++, env *= k) {
        ph += w * bend[i];
        d[i] += Math.sin(ph) * env * att[i];
      }
    }
    // Stuk pobijaka: krótki, przytłumiony szum.
    let lp = 0;
    for (let i = 0; i < Math.floor(sr * 0.04); i++) {
      lp += ((Math.random() * 2 - 1) - lp) * 0.08;
      d[i] += lp * 1.6 * Math.exp(-i / (sr * 0.008));
    }
    normalize(d, 0.55);
    return buf;
  }

  // ---------- trzask ogniska: ciche buzowanie płomieni i nieregularne trzaski drewna ----------
  function makeCrackle(sr) {
    const dur = 3.4;
    const n = Math.floor(sr * dur);
    const buf = newBuffer(n, sr);
    const d = buf.getChannelData(0);
    const env = (t) => Math.min(1, t / 0.35) * (t < 2 ? 1 : Math.max(0, 1 - (t - 2) / 1.4));
    // Buzowanie: brązowy szum, mocno przytłumiony, z wolnym migotaniem.
    let br = 0;
    let lp = 0;
    let flick = 1;
    for (let i = 0; i < n; i++) {
      br = (br + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      lp += (br - lp) * 0.05;
      if (i % 600 === 0) flick = 0.6 + Math.random() * 0.8;
      d[i] += lp * 0.5 * flick * env(i / sr);
    }
    // Trzaski: zdarzenia losowe (proces Poissona), krótkie impulsy szumu przez rezonans; czasem głośniejszy strzał.
    const pop = (i0, f, q, tau, a) => {
      const w = (2 * Math.PI * f) / sr;
      const alpha = Math.sin(w) / (2 * q);
      const b0 = alpha / (1 + alpha);
      const a1 = (-2 * Math.cos(w)) / (1 + alpha);
      const a2 = (1 - alpha) / (1 + alpha);
      let x1 = 0;
      let x2 = 0;
      let y1 = 0;
      let y2 = 0;
      const len = Math.min(n - i0, Math.floor(sr * tau * 5));
      for (let k = 0; k < len; k++) {
        const x = (Math.random() * 2 - 1) * Math.exp(-k / (sr * tau));
        const y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
        x2 = x1;
        x1 = x;
        y2 = y1;
        y1 = y;
        d[i0 + k] += y * a;
      }
    };
    let t = 0.05;
    for (;;) {
      t += -Math.log(1 - Math.random()) / (10 * env(t) + 0.5);
      if (t >= dur - 0.2) break;
      const i0 = Math.floor(t * sr);
      if (Math.random() < 0.08) pop(i0, 600 + Math.random() * 500, 1.6, 0.012 + Math.random() * 0.012, 0.9 + Math.random() * 0.6);
      else pop(i0, 1500 + Math.random() * 3000, 1.2 + Math.random() * 1.4, 0.0015 + Math.random() * 0.004, 0.25 + Math.random() ** 3 * 1.4);
    }
    normalize(d, 0.32);
    return buf;
  }

  function normalize(d, peak) {
    let m = 0;
    for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m;
  }

  // ---------- odtwarzanie ----------
  function start() {
    if (ctx || !supported) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    // Ogranicznik na końcu toru: kilka dźwięków naraz nigdy nie przesteruje.
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -3;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    // Kompresor w Web Audio sam dokłada wzmocnienie po ściśnięciu — dopiero stałe ściszenie za nim trzyma sufit.
    const trim = ctx.createGain();
    trim.gain.value = 0.7;
    master = ctx.createGain();
    master.gain.value = wanted ? VOLUME : 0;
    master.connect(comp).connect(lim).connect(trim).connect(ctx.destination);
  }
  function outFor(ep) {
    if (ep.out) return ep.out;
    ep.out = ctx.createGain();
    ep.panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (ep.panner) {
      ep.panner.pan.value = ep.pan;
      ep.out.connect(ep.panner).connect(master);
    } else ep.out.connect(master);
    return ep.out;
  }
  function play(ep, buf, t) {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(outFor(ep));
    s.start(t);
  }
  // Koniec epizodu (odpowiedziałeś albo wrócił do pracy): brzmiący dźwięk szybko cichnie, zaplanowana powtórka przepada.
  function stop(ep) {
    if (!ep.out || !ctx) return;
    const out = ep.out;
    const pan = ep.panner;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => {
      out.disconnect();
      pan?.disconnect();
    }, 1500);
    ep.out = null;
    ep.panner = null;
  }

  // Przyszedł (ukląkł pod pałacem albo położył się w obozie): sygnał raz na epizod, tylko gdy zdarzenie jest świeże.
  function fire(ep) {
    if (ep.fired || !wanted || !running()) return;
    ep.fired = true;
    const now = Date.now();
    if (now - ep.since > FRESH_MS) return; // stary stan: bez dźwięku, także później
    if (ep.demo) {
      // Pokaz: dane przykładowe co chwilę kogoś wysyłają do pałacu i obozu — sygnał najwyżej raz na kilka minut.
      const last = rung.get(`demo:${ep.kind}`)?.at ?? -Infinity;
      if (now - last < DEMO_COOLDOWN_MS) return;
      rung.set(`demo:${ep.kind}`, { since: 0, at: now });
    }
    prepare();
    if (ep.kind === 'palace') {
      const t = Math.max(ctx.currentTime + 0.05, nextStrike);
      nextStrike = t + STRIKE_GAP;
      const bi = (gongBufs.turn = (gongBufs.turn || 0) + 1) % gongBufs.length;
      const buf = gongBufs[bi];
      // Zapamiętujemy prawdziwą chwilę uderzenia i odmianę gongu: przywrócona powtórka zachowa ten sam rytm.
      rung.set(ep.key, { since: ep.since, at: now + (t - ctx.currentTime) * 1000, buf: bi });
      play(ep, buf, t);
      // Powtórka zaplanowana od razu w czasie dźwięku (karta w tle budzi zegary nawet raz na minutę);
      // gdy odpowiesz wcześniej, stop() wycisza wyjście epizodu i powtórka przepada.
      if (!ep.demo) play(ep, buf, t + GONG_REPEAT_MS / 1000);
    } else {
      rung.set(ep.key, { since: ep.since, at: now });
      const t = Math.max(ctx.currentTime + 0.05, nextCrackle);
      nextCrackle = t + CRACKLE_GAP;
      play(ep, crackleBufs[Math.floor(Math.random() * crackleBufs.length)], t);
    }
  }
  // Epizod już kiedyś zadzwonił (np. przed przełączeniem trybu albo przeładowaniem): bez pierwszego gongu,
  // a jeśli powtórka jeszcze nie minęła — tylko ona, o czasie.
  function resume(ep) {
    const r = rung.get(ep.key);
    if (!r || Math.abs(r.since - ep.since) > 2000) return;
    ep.fired = true;
    ep.pendingRepeat = ep.kind === 'palace' && !ep.demo ? r.at + GONG_REPEAT_MS : 0;
    ep.repeatBuf = r.buf || 0;
  }
  function playPendingRepeat(ep) {
    if (!ep.pendingRepeat || !wanted || !running()) return;
    const wait = (ep.pendingRepeat - Date.now()) / 1000;
    ep.pendingRepeat = 0;
    if (wait <= 0.2) return; // już minęła
    prepare();
    // Zapisane chwile uderzeń są już co STRIKE_GAP; nextRepeat pilnuje odstępu także przy zbiegu z nowymi.
    const t = Math.max(ctx.currentTime + wait, nextRepeat);
    nextRepeat = t + STRIKE_GAP;
    play(ep, gongBufs[ep.repeatBuf % gongBufs.length] || gongBufs[0], t);
  }
  // Bufory liczymy raz (ok. 0,1–0,2 s pracy), najlepiej zaraz po odblokowaniu, a nie w chwili sygnału.
  // Druga odmiana gongu (równoczesne uderzenia nie zleją się w jedno) powstaje później, w wolnej chwili,
  // żeby pierwsze kliknięcie nie przycinało mapy.
  function prepare() {
    if (!ctx) return;
    if (!gongBufs.length) gongBufs.push(makeGong(ctx.sampleRate));
    while (crackleBufs.length < 3) crackleBufs.push(makeCrackle(ctx.sampleRate));
    if (gongBufs.length < 2 && !prepare.later) {
      prepare.later = true;
      const more = () => { if (gongBufs.length < 2) gongBufs.push(makeGong(ctx.sampleRate)); };
      if (window.requestIdleCallback) requestIdleCallback(more, { timeout: 4000 });
      else setTimeout(more, 1500);
    }
  }

  /**
   * Silnik podaje stan co chwilę: { palace: [...], camp: [...], demo }, każdy element { id, since, here, pan }:
   * since — kiedy sesja zaczęła czekać (ms, z danych), here — już doszedł (klęczy / leży) albo karta jest w tle,
   * pan — strona ekranu (-1..1). Sesje, których brak na liście, przestały czekać.
   */
  function update({ palace = [], camp = [], demo = false } = {}) {
    const seen = new Set();
    const now = Date.now();
    for (const [kind, list] of [['palace', palace], ['camp', camp]]) {
      for (const s of list) {
        const key = `${kind}:${s.id}`;
        seen.add(key);
        let ep = eps.get(key);
        if (!ep) {
          ep = { key, kind, id: s.id, demo, since: s.since && s.since < now ? s.since : now, fired: false, pendingRepeat: 0, out: null, panner: null, pan: 0 };
          resume(ep);
          eps.set(key, ep);
        }
        playPendingRepeat(ep);
        const pan = Math.max(-1, Math.min(1, s.pan || 0));
        if (Math.abs(pan - ep.pan) > 0.02) {
          ep.pan = pan;
          if (ep.panner && ctx) ep.panner.pan.setTargetAtTime(pan, ctx.currentTime, 0.3);
        }
        if (s.here) fire(ep);
      }
    }
    for (const [key, ep] of eps) {
      if (seen.has(key)) continue;
      stop(ep);
      eps.delete(key);
    }
  }

  // Wołane z obsługi gestu (klik, dotknięcie, klawisz), a po zmianie stylu także bez gestu (gdy dźwięk grał przed
  // przeładowaniem — przeglądarka zwykle wtedy pozwala). Jedno naraz: kilka gestów pod rząd nie zdubluje dźwięku.
  // Bez pozwolenia resume() czeka na gest w nieskończoność: czekamy najwyżej chwilę, żeby następny gest mógł spróbować.
  let unlocking = null;
  function unlock() {
    if (!wanted || !supported) return Promise.resolve();
    unlocking ||= (async () => {
      if (ctx && ctx.state === 'closed') {
        ctx = null;
        for (const ep of eps.values()) {
          ep.out = null;
          ep.panner = null;
        }
      }
      try {
        start();
        if (ctx && ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 500))]);
      } catch (e) {
        /* przeglądarka nie pozwala — przycisk pokaże, że dźwięk czeka */
      }
      if (running()) setTimeout(prepare, 30);
    })().finally(() => { unlocking = null; });
    return unlocking;
  }

  function setWanted(on) {
    wanted = !!on;
    try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (e) { /* zapamiętanie niemożliwe */ }
    if (master && ctx) master.gain.setTargetAtTime(wanted ? VOLUME : 0, ctx.currentTime, 0.05);
    if (wanted) return unlock();
    for (const ep of eps.values()) stop(ep);
    return Promise.resolve();
  }

  const state = () => ({
    supported,
    wanted,
    running: running(),
    palace: [...eps.values()].filter((e) => e.kind === 'palace').length,
    camp: [...eps.values()].filter((e) => e.kind === 'camp').length,
    fired: [...eps.values()].filter((e) => e.fired).map((e) => `${e.kind}:${e.id}`),
  });

  // Do testów: dźwięk wyrenderowany offline (bez głośników): 'gong' albo 'crackle'.
  async function renderSample(kind = 'gong') {
    const sr = 44100;
    const src = kind === 'gong' ? makeGong(sr) : makeCrackle(sr);
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const c = new OAC(1, src.length, sr);
    const s = c.createBufferSource();
    s.buffer = src;
    const g = c.createGain();
    g.gain.value = VOLUME;
    s.connect(g).connect(c.destination);
    s.start(0);
    return c.startRendering();
  }

  return { update, unlock, setWanted, state, renderSample };
})();
