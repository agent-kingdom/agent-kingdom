'use strict';
// Dane przykładowe: jak wygląda biuro, gdy agenci naraz piszą kod, posty, grafiki i raporty.
window.AgentDemo = (() => {
  const P = {
    kis: { name: 'KIS List', color: '#3b82f6' },
    kiser: { name: 'KISer', color: '#a855f7' },
    ds: { name: 'Design System', color: '#f43f5e' },
    auto: { name: '10x Automatyka', color: '#22c55e' },
    kisaya: { name: 'KISaya', color: '#14b8a6' },
  };
  const T = {
    feature: { id: 'feature', label: '✨ Funkcjonalność' },
    content: { id: 'content', label: '✍️ Treść' },
    design: { id: 'design', label: '🎨 Grafika / UI' },
    data: { id: 'data', label: '📊 Dane / raport' },
    ship: { id: 'ship', label: '🚀 Wdrożenie' },
    research: { id: 'research', label: '🔎 Research' },
  };

  const CAST = [
    {
      id: 'demo-1', title: 'Harmonogramy 2.0 — widok tygodnia', product: P.kis, feature: 'harmonogramy-2', task: T.feature, app: 'claude-vscode',
      prompt: 'Dodaj widok tygodnia do modułu harmonogramu, z przeciąganiem zadań między dniami.',
      steps: [['research', 'Czyta ScheduleController.php'], ['research', 'Szuka „weekView”'], ['code', 'Edytuje ScheduleWeek.vue'], ['code', 'Edytuje useDragTasks.ts'], ['design', 'Edytuje schedule-week.scss'], ['terminal', 'Uruchamia testy jednostkowe'], ['browser', 'Sprawdza widok w przeglądarce'], ['code', 'Poprawia ScheduleWeek.vue'], ['ship', 'Commit: widok tygodnia']],
      subs: [
        { name: 'explore:schedule-api', type: 'Explore', steps: [['research', 'Czyta ScheduleRepository.php'], ['research', 'Szuka „findByWeek”'], ['data', 'Sprawdza schemat tabeli schedule'], ['research', 'Czyta testy API']] },
        { name: 'explore:drag-and-drop', type: 'Explore', steps: [['research', 'Przegląda **/*.vue'], ['browser', 'Czyta docs vuedraggable'], ['research', 'Czyta TaskCard.vue']] },
      ],
    },
    {
      id: 'demo-2', title: 'Post na LinkedIn: premiera KISer 3.0', product: P.kiser, task: T.content, app: 'claude-desktop',
      prompt: 'Napisz post na LinkedIn o premierze KISer 3.0 — konkretnie, bez lania wody, z jedną grafiką.',
      steps: [['research', 'Czyta notatki z wydania'], ['browser', 'Szuka w sieci: posty B2B SaaS'], ['writing', 'Pisze szkic posta'], ['design', 'Generuje grafikę 1200×628'], ['writing', 'Skraca do 1300 znaków'], ['writing', 'Dopisuje CTA i hashtagi']],
    },
    {
      id: 'demo-3', title: 'Baner kampanii jesiennej', product: P.ds, task: T.design, app: 'claude-desktop',
      prompt: 'Przygotuj baner na kampanię jesienną w trzech formatach, zgodny z design systemem.',
      steps: [['design', 'Szkicuje układ banera'], ['design', 'Edytuje banner-autumn.svg'], ['browser', 'Podgląd w przeglądarce'], ['design', 'Eksportuje PNG w 3 formatach'], ['design', 'Poprawia kontrast tekstu']],
    },
    {
      id: 'demo-4', title: 'Raport płatności za wrzesień', product: P.kis, feature: 'raport-platnosci', task: T.data, app: 'claude-vscode',
      prompt: 'Zrób raport płatności za wrzesień: kwoty, opóźnienia, top 10 klientów.',
      steps: [['data', 'SELECT … FROM payments'], ['data', 'Agreguje wg klientów'], ['data', 'Liczy średnie opóźnienie'], ['design', 'Rysuje wykres opóźnień'], ['writing', 'Pisze podsumowanie raportu']],
    },
    {
      id: 'demo-5', title: 'Wdrożenie KISaya 1.2', product: P.kisaya, feature: 'release-1.2', task: T.ship, app: 'claude-vscode',
      prompt: 'Przygotuj release 1.2: changelog, tag, wdrożenie na produkcję.',
      steps: [['writing', 'Pisze CHANGELOG.md'], ['terminal', 'Buduje paczkę produkcyjną'], ['ship', 'git tag v1.2.0'], ['ship', 'Wdraża na produkcję']],
      waitEvery: 6, waitLabel: 'Czeka na zgodę: $ git push origin main --tags',
    },
    {
      id: 'demo-6', title: 'Automatyzacja faktur z maila', product: P.auto, task: T.feature, app: 'claude-vscode',
      prompt: 'Zrób automat, który wyciąga faktury z maila i wrzuca je do księgowości.',
      steps: [['research', 'Czyta dokumentację API poczty'], ['code', 'Edytuje invoice-parser.ts'], ['terminal', 'Uruchamia parser na próbkach']],
      idleEvery: 10,
    },
    {
      id: 'demo-7', title: 'Research konkurencji — cenniki', product: P.kiser, task: T.research, app: 'claude-desktop',
      prompt: 'Porównaj cenniki 5 konkurentów i przygotuj tabelę z rekomendacją.',
      steps: [['browser', 'Czyta competitor-a.com/pricing'], ['research', 'Porównuje plany'], ['writing', 'Uzupełnia tabelę porównawczą'], ['brief', 'Myśli…']],
      subs: [{ name: 'web:competitor-b', type: 'general-purpose', steps: [['browser', 'Czyta competitor-b.com'], ['browser', 'Szuka w sieci: opinie o competitor-b']] }],
    },
  ];

  let timer = null;
  let agents = [];
  let subCounter = 0;
  let emit = () => {};

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function history(steps, now) {
    return Array.from({ length: 14 }, (_, k) => {
      const [zone, label] = pick(steps);
      return { ts: now - (14 - k) * 9000, zone, label };
    });
  }

  function newSub(def, now) {
    return { id: `demo-sub-${++subCounter}`, def, actions: history(def.steps, now), ttl: 6 + Math.floor(Math.random() * 10) };
  }

  function advance(a, steps, now) {
    const [zone, label] = pick(steps);
    a.actions.push({ ts: now, zone, label });
    if (a.actions.length > 24) a.actions.shift();
  }

  function init() {
    const now = Date.now();
    agents = CAST.map((c) => ({
      c, status: 'busy', ticks: 0,
      actions: history(c.steps, now),
      subs: (c.subs || []).map((d) => newSub(d, now)),
    }));
  }

  function tick() {
    const now = Date.now();
    for (const a of agents) {
      const c = a.c;
      a.ticks += 1;
      if (c.idleEvery) {
        if (a.status === 'busy' && a.ticks > c.idleEvery) { a.status = 'idle'; a.ticks = 0; }
        else if (a.status === 'idle' && a.ticks > 7) { a.status = 'busy'; a.ticks = 0; }
      }
      if (c.waitEvery) {
        if (a.status === 'busy' && a.ticks > c.waitEvery) { a.status = 'waiting'; a.ticks = 0; }
        else if (a.status === 'waiting' && a.ticks > 6) { a.status = 'busy'; a.ticks = 0; }
      }
      if (a.status === 'busy' && Math.random() < 0.45) advance(a, c.steps, now);

      if (a.status !== 'busy') { a.subs = []; continue; }
      for (const s of a.subs) {
        s.ttl -= 1;
        if (Math.random() < 0.5) advance(s, s.def.steps, now);
      }
      a.subs = a.subs.filter((s) => s.ttl > 0);
      for (const d of c.subs || []) {
        if (!a.subs.some((s) => s.def === d) && Math.random() < 0.2) a.subs.push(newSub(d, now));
      }
    }
    emit(snapshot(now));
  }

  function snapshot(now) {
    const out = [];
    for (const a of agents) {
      const c = a.c;
      const last = a.actions.at(-1);
      const busy = a.status === 'busy';
      out.push({
        id: c.id, kind: 'session', parentId: null, name: c.id, title: c.title, prompt: c.prompt,
        product: c.product, feature: c.feature || null, branch: null, app: c.app, task: c.task,
        status: a.status, alert: a.status === 'waiting',
        zone: busy ? last.zone : 'lounge',
        bubble: busy ? last.label : a.status === 'waiting' ? c.waitLabel : 'Czeka na Twoją wiadomość',
        lastTs: last.ts, actions: a.actions.slice(),
      });
      for (const s of a.subs) {
        const sl = s.actions.at(-1);
        out.push({
          id: s.id, kind: 'subagent', parentId: c.id, name: s.def.name, title: s.def.name, agentType: s.def.type,
          prompt: null, product: c.product, feature: c.feature || null, task: c.task,
          status: 'busy', alert: false, zone: sl.zone, bubble: sl.label, lastTs: sl.ts, actions: s.actions.slice(),
        });
      }
    }
    return { at: now, agents: out };
  }

  return {
    start(onSnapshot) {
      this.stop();
      emit = onSnapshot;
      init();
      emit(snapshot(Date.now()));
      timer = setInterval(tick, 1800);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
})();
