'use strict';
// Faktury terenu: warstwa strony wspólna dla wszystkich stylów — pamięć, płótna, Workery i IndexedDB.
// Motyw podaje fabrykę generatorów (themes/<klucz>/textures.js):
//   window.Textures = KISCore.textures(factory, { db: 'kis-textures-<klucz>' });
// factory() zwraca { nazwa: (seed) → { w, h, data } } (RGBA, Uint8ClampedArray) — czysta arytmetyka bez DOM i bez
// odwołań poza siebie, bo Worker dostaje jej tekst (factory.toString()). Skrót tego tekstu to wersja pikseli
// zapisanych w IndexedDB: zmiana kodu (także wcięć) liczy faktury raz od nowa. Każdy motyw ma własną bazę.
// Wynik: Textures.nazwa(seed) → nowe płótno; Textures.prepare(nazwy = wszystkie, seed = 1) → Promise (nieprzeliczalne):
// bierze faktury z IndexedDB albo liczy je w Workerach poza wątkiem strony, potem wywołania są natychmiastowe.
window.KISCore = window.KISCore || {};
KISCore.textures = (factory, { db: DB = 'kis-textures', store: STORE = 'tex' } = {}) => {
  // ---------- warstwa strony: pamięć, płótna, przygotowanie w tle ----------
  const gens = factory();
  const NAMES = Object.keys(gens);
  const SRC = factory.toString();
  // wersja kodu (skrót źródła fabryki): zmiana kodu unieważnia faktury zapisane w IndexedDB
  let hash = 2166136261;
  for (let i = 0; i < SRC.length; i++) hash = Math.imul(hash ^ SRC.charCodeAt(i), 16777619);
  const VERSION = (hash >>> 0).toString(36);
  const memo = new Map(); // `${nazwa}|${seed}` → { w, h, data }
  const key = (name, seed) => `${name}|${seed}`;

  function pixels(name, seed) {
    const k = key(name, seed);
    let t = memo.get(k);
    if (!t) {
      t = gens[name](seed);
      memo.set(k, t);
    }
    return t;
  }
  // Każde wywołanie dostaje nowe płótno (wywołujący może po nim rysować), piksele są w pamięci.
  function toCanvas(t) {
    const cv = document.createElement('canvas');
    cv.width = t.w;
    cv.height = t.h;
    cv.getContext('2d').putImageData(new ImageData(t.data, t.w, t.h), 0, 0);
    return cv;
  }

  // ---------- Workery: te same generatory poza wątkiem strony ----------
  // Worker, który zawiódł (błąd przy starcie, np. zakaz Workerów w CSP, awaria, brak odpowiedzi przez DOG ms),
  // zwalniamy; jego zadanie i — gdy nie został żaden — reszta kolejki liczą się na miejscu. Bez tego zadania
  // wysłane do martwego Workera czekały w nieskończoność, a z nimi pierwsze malowanie mapy.
  let pool = null;
  let workerURL = null; // jeden adres blob na stronę, używany ponownie po zwolnieniu workerów
  const queue = [];
  let idleTimer = 0;
  let broken = false; // Worker padł, zanim cokolwiek oddał: nowych już nie tworzymy
  const DOG = 20000;
  function makePool() {
    if (pool) return pool;
    pool = [];
    if (broken) return pool;
    try {
      if (!workerURL) {
        const src = `'use strict';const gens=(${SRC})();self.onmessage=(e)=>{const{name,seed}=e.data;` +
          'try{const t=gens[name](seed);self.postMessage({t},[t.data.buffer]);}catch(err){self.postMessage({err:String(err)});}};';
        workerURL = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      }
      const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < n; i++) {
        const wk = { w: new Worker(workerURL), job: null, dog: 0, ok: false, dead: false };
        wk.w.onmessage = (e) => done(wk, e.data.err ? new Error(e.data.err) : null, e.data.t);
        wk.w.onerror = (e) => {
          e.preventDefault();
          drop(wk, new Error(e.message || 'worker'));
        };
        wk.w.onmessageerror = () => drop(wk, new Error('messageerror'));
        pool.push(wk);
      }
    } catch (e) {
      for (const wk of pool) wk.w.terminate();
      pool = [];
      broken = true;
    }
    return pool;
  }
  function done(wk, err, t) {
    if (wk.dead) return;
    clearTimeout(wk.dog);
    wk.ok = true;
    const job = wk.job;
    wk.job = null;
    if (job) (err ? job.reject(err) : job.resolve(t));
    pump();
  }
  function drop(wk, err) {
    if (wk.dead) return;
    wk.dead = true;
    clearTimeout(wk.dog);
    try {
      wk.w.terminate();
    } catch (e) {
      /* i tak już nie działa */
    }
    if (pool) {
      const i = pool.indexOf(wk);
      if (i >= 0) pool.splice(i, 1);
    }
    if (!wk.ok) broken = true;
    const job = wk.job;
    wk.job = null;
    if (job) job.reject(err); // ta faktura na miejscu
    pump();
  }
  function pump() {
    clearTimeout(idleTimer);
    const live = pool || [];
    // bez żywych workerów reszta kolejki liczy się na miejscu
    if (!live.length) {
      for (const job of queue.splice(0)) job.reject(new Error('brak workerów'));
      return;
    }
    for (const wk of live) {
      if (wk.job || !queue.length) continue;
      wk.job = queue.shift();
      wk.dog = setTimeout(() => drop(wk, new Error('brak odpowiedzi')), DOG);
      wk.w.postMessage({ name: wk.job.name, seed: wk.job.seed });
    }
    // bezczynne workery zwalniamy po chwili (każdy trzyma własną kopię kodu i buforów)
    if (!queue.length && live.every((wk) => !wk.job)) {
      idleTimer = setTimeout(() => {
        if (!pool || queue.length || pool.some((wk) => wk.job)) return;
        for (const wk of pool) {
          wk.dead = true;
          wk.w.terminate();
        }
        pool = null;
      }, 3000);
    }
  }
  function inWorker(name, seed) {
    if (!makePool().length) return Promise.reject(new Error('brak workerów'));
    return new Promise((resolve, reject) => {
      queue.push({ name, seed, resolve, reject });
      pump();
    });
  }

  // ---------- IndexedDB: gotowe piksele między wizytami (wersja kodu w rekordzie) ----------
  let dbP = null;
  function db() {
    if (!dbP) {
      dbP = new Promise((resolve) => {
        try {
          const r = indexedDB.open(DB, 1);
          r.onupgradeneeded = () => r.result.createObjectStore(STORE);
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => resolve(null);
          r.onblocked = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    }
    return dbP;
  }
  async function dbGet(k) {
    const d = await db();
    if (!d) return null;
    return new Promise((resolve) => {
      try {
        const r = d.transaction(STORE).objectStore(STORE).get(k);
        r.onsuccess = () => {
          const v = r.result;
          resolve(v && v.v === VERSION && v.data && v.data.length === v.w * v.h * 4 ? v : null);
        };
        r.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }
  async function dbPut(k, t) {
    const d = await db();
    if (!d) return;
    try {
      d.transaction(STORE, 'readwrite').objectStore(STORE).put({ v: VERSION, w: t.w, h: t.h, data: t.data }, k);
    } catch (e) {
      // brak miejsca albo tryb prywatny — faktura i tak jest w pamięci
    }
  }

  // Textures.prepare(nazwy = wszystkie, seed = 1) → Promise: po jego spełnieniu wywołania Textures.nazwa(seed)
  // tylko kopiują gotowe piksele do nowego płótna (ok. 1 ms zamiast kilkudziesięciu). Kolejność źródeł:
  // pamięć → IndexedDB → Worker → (gdy Workery niedostępne) liczenie na miejscu.
  const pending = new Map();
  function prepare(names = NAMES, seed = 1) {
    const list = (Array.isArray(names) ? names : [names]).filter((n) => Object.prototype.hasOwnProperty.call(gens, n));
    return Promise.all(list.map((name) => {
      const k = key(name, seed);
      if (memo.has(k)) return null;
      if (!pending.has(k)) {
        pending.set(k, (async () => {
          let t = await dbGet(k);
          if (!t) {
            try {
              t = await inWorker(name, seed);
            } catch (e) {
              t = gens[name](seed);
            }
            dbPut(k, t);
          }
          if (!memo.has(k)) memo.set(k, { w: t.w, h: t.h, data: t.data });
        })().finally(() => pending.delete(k)));
      }
      return pending.get(k);
    })).then(() => undefined);
  }

  const api = {};
  for (const name of NAMES) api[name] = (seed = 1) => toCanvas(pixels(name, seed));
  // nieprzeliczalne: Object.keys(Textures) zwraca tylko nazwy faktur
  Object.defineProperty(api, 'prepare', { value: prepare });
  return api;
};
