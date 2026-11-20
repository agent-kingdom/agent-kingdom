'use strict';
// Malowanie dużych obrazów (tło za mapą, góry) poza wątkiem strony — część wspólna dla stylów, żeby motyw nie kopiował
// infrastruktury: pamięć gotowych obrazów między wizytami (IndexedDB) i Workery malarzy. Motyw daje kod malarza
// i decyduje, co namalować i co z wynikiem (w tym malowanie na stronie, gdy Workerów brak); rdzeń pilnuje bazy,
// Workerów, zegarów i kolejki.
window.KISCore = window.KISCore || {};

// KISCore.imageCache({ db, store = 'img', version, wait = 600 }) → { get(k), put(k, v), whenReady(fn) }
// Obrazy (zwykle Bloby webp) leżą pod kluczem `${version}|${k}`. Przy otwarciu wczytujemy do pamięci wszystkie obrazy
// tej wersji, a obrazy innych wersji kasujemy (wersja = skrót kodu, który maluje: zmiana rysunku unieważnia stare).
// Każdy motyw ma własną bazę (db). whenReady(fn): po wczytaniu bazy — albo po wait ms, gdy baza nie odpowiada
// (tryb prywatny, plik lokalny): wtedy malujemy od nowa, bez czekania.
KISCore.imageCache = ({ db: NAME, store: STORE = 'img', version, wait = 600 }) => {
  const map = new Map();
  const pre = `${version}|`;
  let db = null;
  let done = false;
  const waiting = [];
  const ready = () => {
    if (done) return;
    done = true;
    for (const fn of waiting.splice(0)) fn();
  };
  try {
    const rq = window.indexedDB && indexedDB.open(NAME, 1);
    if (rq) {
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
      rq.onerror = ready;
      rq.onblocked = ready;
      rq.onsuccess = () => {
        db = rq.result;
        try {
          const tx = db.transaction(STORE, 'readonly');
          const st = tx.objectStore(STORE);
          const ks = st.getAllKeys();
          const vs = st.getAll();
          tx.oncomplete = () => {
            const old = [];
            ks.result.forEach((k, i) => {
              const key = String(k);
              if (key.startsWith(pre)) map.set(key.slice(pre.length), vs.result[i]);
              else old.push(k);
            });
            if (old.length) {
              // obrazy ze starszej wersji kodu
              try {
                const s2 = db.transaction(STORE, 'readwrite').objectStore(STORE);
                for (const k of old) s2.delete(k);
              } catch (e) {
                /* zostaną do następnego razu */
              }
            }
            ready();
          };
          tx.onerror = ready;
          tx.onabort = ready;
        } catch (e) {
          ready();
        }
      };
    } else ready();
  } catch (e) {
    /* bez IndexedDB: każdy obraz liczony od nowa */
    ready();
  }
  setTimeout(ready, wait);
  return {
    get: (k) => map.get(k),
    put(k, v) {
      map.set(k, v);
      if (!db) return;
      try {
        db.transaction(STORE, 'readwrite').objectStore(STORE).put(v, pre + k);
      } catch (e) {
        /* pełny dysk albo zamknięta baza: następnym razem namalujemy od nowa */
      }
    },
    whenReady(fn) {
      if (done) fn();
      else waiting.push(fn);
    },
  };
};

// KISCore.workerPool({ src, size, dog = 20000, idle = 3000, needs = [] }) → { run(task), queued, busy }
// src: kod Workera jako tekst (self.onmessage odbiera wiadomość zadania i odsyła odpowiedź). Workery powstają przy
// pierwszym zadaniu (najwyżej size, domyślnie liczba rdzeni − 1, nie więcej niż 4), a bezczynne zwalniamy po idle ms
// (każdy trzyma własną kopię kodu i buforów). needs: nazwy globali, bez których Workery nie mają sensu (np.
// 'OffscreenCanvas') — gdy którejś brak, pula jest pusta.
// run({ msg, ok, fail, front }): zadanie trafia do kolejki (front — na jej początek) i do pierwszego wolnego Workera.
//   msg: wiadomość do Workera albo funkcja, która ją zwraca w chwili wysłania;
//   ok(data): odpowiedź Workera;
//   fail(why, retry): Worker padł (błąd, wiadomość nie do odczytania) albo nie odpowiedział przez dog ms — zwalniamy go,
//     a zadanie wraca do kolejki (na początek), jeśli fail wywoła retry(); bez tego zadanie przepada (motyw maluje je
//     wtedy na stronie). Gdy Workerów nie ma (brak, zakaz w CSP, wszystkie padły) — fail(powód, null) od razu
//     (powód: 'brak workerów' albo błąd, z którym nie dało się ich utworzyć).
// Worker, który padł, zanim cokolwiek oddał, wyłącza tworzenie nowych na resztę wizyty.
KISCore.workerPool = ({ src, size = 0, dog = 20000, idle = 3000, needs = [] }) => {
  let url = null;
  let pool = null;
  let broken = false;
  let why0 = 'brak workerów';
  let idleTimer = 0;
  const queue = [];
  const n = () => Math.max(1, Math.min(size || 4, (navigator.hardwareConcurrency || 2) - 1));
  function make() {
    if (pool) return pool;
    pool = [];
    if (broken) return pool;
    try {
      if (typeof Worker !== 'function' || needs.some((g) => typeof window[g] !== 'function')) return pool;
      url ||= URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      for (let i = n(); i > 0; i--) {
        const wk = { w: new Worker(url), task: null, dog: 0, ok: false, dead: false };
        wk.w.onmessage = (e) => back(wk, e.data);
        wk.w.onerror = (e) => {
          e.preventDefault();
          drop(wk, e.message || 'błąd');
        };
        wk.w.onmessageerror = () => drop(wk, 'messageerror');
        pool.push(wk);
      }
    } catch (e) {
      for (const wk of pool) wk.w.terminate();
      pool = [];
      broken = true;
      why0 = (e && e.message) || String(e);
    }
    return pool;
  }
  function drop(wk, why) {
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
    const t = wk.task;
    wk.task = null;
    if (t) t.fail?.(why, () => queue.unshift(t));
    pump();
  }
  function back(wk, data) {
    if (wk.dead) return;
    clearTimeout(wk.dog);
    wk.ok = true;
    const t = wk.task;
    wk.task = null;
    if (t) t.ok?.(data || {});
    pump();
  }
  function pump() {
    clearTimeout(idleTimer);
    const live = pool || [];
    if (!live.length) {
      for (const t of queue.splice(0)) t.fail?.(why0, null);
      return;
    }
    for (const wk of live) {
      if (wk.task || !queue.length) continue;
      const t = queue.shift();
      wk.task = t;
      wk.dog = setTimeout(() => drop(wk, `brak odpowiedzi przez ${dog / 1000} s`), dog);
      wk.w.postMessage(typeof t.msg === 'function' ? t.msg() : t.msg);
    }
    if (!queue.length && live.every((wk) => !wk.task)) {
      idleTimer = setTimeout(() => {
        if (!pool || queue.length || pool.some((wk) => wk.task)) return;
        for (const wk of pool) {
          wk.dead = true;
          wk.w.terminate();
        }
        pool = null;
      }, idle);
    }
  }
  return {
    run(task) {
      make();
      if (task.front) queue.unshift(task);
      else queue.push(task);
      pump();
    },
    get queued() { return queue.length; },
    get busy() { return (pool || []).filter((wk) => wk.task).length; },
  };
};
