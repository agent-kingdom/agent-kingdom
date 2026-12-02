'use strict';
// Dane przykładowe: jak wygląda mapa, gdy agenci naraz budują funkcje, piszą posty, malują grafiki i wdrażają.
window.AgentDemo = (() => {
  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);

  const P = {
    shop: { name: 'ShopFlow', color: '#3b82f6' },
    studio: { name: 'StudioPRO', color: '#a855f7' },
    ds: { name: 'Design System', color: '#f43f5e' },
    auto: { name: '10x Automations', color: '#22c55e' },
    voice: { name: 'VoiceBot', color: '#14b8a6' },
  };
  const T = () => ({
    feature: { id: 'feature', label: tr('Funkcjonalność', 'Feature') },
    content: { id: 'content', label: tr('Treść', 'Content') },
    design: { id: 'design', label: tr('Grafika / UI', 'Design / UI') },
    data: { id: 'data', label: tr('Dane / raport', 'Data / Report') },
    ship: { id: 'ship', label: tr('Wdrożenie', 'Release') },
    bug: { id: 'bug', label: tr('Naprawa', 'Bugfix') },
    research: { id: 'research', label: 'Research' },
  });

  const FABLE = 'claude-fable-5-1';
  const OPUS = 'claude-opus-5-5';
  const SONNET = 'claude-sonnet-5-5';
  const HAIKU = 'claude-haiku-5-5';
  const WANDER_TICKS = 4;

  function buildCast() {
    const tasks = T();
    return [
      {
        id: 'demo-1', name: 'shopflow-7',
        title: tr('Harmonogramy 2.0 — widok tygodnia', 'Schedules 2.0 — week view'),
        product: P.shop, feature: 'schedules-2', task: tasks.feature, app: 'claude-vscode', model: FABLE, wander: true, tools: 900, team: 1800,
        prompt: tr('Dodaj widok tygodnia do modułu harmonogramu, z przeciąganiem zadań między dniami.', 'Add a week view to the schedule module with drag-and-drop between days.'),
        steps: [
          ['research', tr('Czyta ScheduleController.ts', 'Reads ScheduleController.ts')],
          ['research', tr('Szuka „weekView”', 'Searches for "weekView"')],
          ['code', tr('Edytuje ScheduleWeek.vue', 'Edits ScheduleWeek.vue')],
          ['code', tr('Edytuje useDragTasks.ts', 'Edits useDragTasks.ts')],
          ['design', tr('Edytuje schedule-week.scss', 'Edits schedule-week.scss')],
          ['terminal', tr('Uruchamia testy jednostkowe', 'Runs unit tests')],
          ['research', tr('Sprawdza widok w przeglądarce', 'Checks view in browser')],
          ['code', tr('Poprawia ScheduleWeek.vue', 'Fixes ScheduleWeek.vue')],
          ['brief', tr('Myśli…', 'Thinking…')],
          ['ship', tr('Commit: widok tygodnia', 'Commit: week view')],
        ],
        subs: [
          { name: 'explore:schedule-api', type: 'Explore', model: HAIKU, steps: [['research', tr('Czyta ScheduleRepository.ts', 'Reads ScheduleRepository.ts')], ['research', tr('Szuka „findByWeek”', 'Searches "findByWeek"')], ['data', tr('Sprawdza schemat tabeli schedule', 'Checks schedule table schema')], ['research', tr('Czyta testy API', 'Reads API tests')]] },
          { name: 'explore:drag-and-drop', type: 'Explore', model: HAIKU, steps: [['research', tr('Przegląda **/*.vue', 'Scans **/*.vue')], ['browser', tr('Czyta docs vuedraggable', 'Reads vuedraggable docs')], ['research', tr('Czyta TaskCard.vue', 'Reads TaskCard.vue')]] },
          { name: 'impl:week-grid', type: 'general-purpose', model: SONNET, steps: [['code', tr('Edytuje WeekGrid.vue', 'Edits WeekGrid.vue')], ['code', tr('Edytuje useWeekRange.ts', 'Edits useWeekRange.ts')], ['terminal', tr('Uruchamia vitest', 'Runs vitest')]] },
        ],
      },
      {
        id: 'demo-2', name: 'studiopro-3',
        title: tr('Post na LinkedIn: premiera StudioPRO 3.0', 'LinkedIn post: StudioPRO 3.0 launch'),
        product: P.studio, task: tasks.content, app: 'claude-desktop', model: OPUS, tools: 90, team: 0,
        prompt: tr('Napisz post na LinkedIn o premierze StudioPRO 3.0 — konkretnie, bez lania wody, z jedną grafiką.', 'Write a concise LinkedIn post announcing StudioPRO 3.0 with one hero graphic.'),
        steps: [
          ['research', tr('Czyta notatki z wydania', 'Reads release notes')],
          ['browser', tr('Szuka w sieci: posty B2B SaaS', 'Web search: B2B SaaS launch posts')],
          ['writing', tr('Pisze szkic posta', 'Drafts post copy')],
          ['design', tr('Generuje grafikę 1200×628', 'Generates 1200×628 graphic')],
          ['writing', tr('Skraca do 1300 znaków', 'Trims to 1300 chars')],
          ['writing', tr('Dopisuje CTA i hashtagi', 'Adds CTA and hashtags')],
        ],
        idleEvery: 16,
      },
      {
        id: 'demo-3', name: 'design-system-2',
        title: tr('Baner kampanii jesiennej', 'Autumn campaign banner'),
        product: P.ds, task: tasks.design, app: 'claude-desktop', model: FABLE, tools: 150, team: 110,
        prompt: tr('Przygotuj baner na kampanię jesienną w trzech formatach, zgodny z design systemem.', 'Prepare the autumn campaign banner in three formats matching our design system.'),
        steps: [
          ['design', tr('Szkicuje układ banera', 'Sketches banner layout')],
          ['design', tr('Edytuje banner-autumn.svg', 'Edits banner-autumn.svg')],
          ['design', tr('Podgląd w przeglądarce', 'Previews in browser')],
          ['design', tr('Eksportuje PNG w 3 formatach', 'Exports PNG in 3 sizes')],
          ['design', tr('Poprawia kontrast tekstu', 'Improves text contrast')],
        ],
        subs: [{ name: 'export:formats', type: 'general-purpose', model: 'claude-opus-5', steps: [['design', tr('Eksportuje baner 1200×628', 'Exports 1200×628 banner')], ['design', tr('Eksportuje baner 1080×1080', 'Exports 1080×1080 banner')], ['terminal', tr('Kompresuje pliki PNG', 'Compresses PNG files')]] }],
      },
      {
        id: 'demo-4', name: 'shopflow-9',
        title: tr('Raport płatności za wrzesień', 'September payments report'),
        product: P.shop, feature: 'payment-report', task: tasks.data, app: 'Codex', vendor: 'codex', model: 'gpt-5.6-sol', tools: 700, team: 600,
        prompt: tr('Zrób raport płatności za wrzesień: kwoty, opóźnienia, top 10 klientów.', 'Build the September payments report: totals, delays, and top 10 customers.'),
        steps: [
          ['data', 'SELECT … FROM payments'],
          ['data', tr('Agreguje wg klientów', 'Aggregates by customer')],
          ['data', tr('Liczy średnie opóźnienie', 'Computes average delay')],
          ['design', tr('Rysuje wykres opóźnień', 'Draws delay chart')],
          ['writing', tr('Pisze podsumowanie raportu', 'Writes report summary')],
        ],
      },
      {
        id: 'demo-5', name: 'voicebot-1',
        title: tr('Wdrożenie VoiceBot 1.2', 'VoiceBot 1.2 release'),
        product: P.voice, feature: 'release-1.2', task: tasks.ship, app: 'claude-vscode', model: SONNET, tools: 1900, team: 1600,
        prompt: tr('Przygotuj release 1.2: changelog, tag, wdrożenie na produkcję.', 'Prepare release 1.2: changelog, git tag, and production deploy.'),
        steps: [
          ['writing', tr('Pisze CHANGELOG.md', 'Writes CHANGELOG.md')],
          ['terminal', tr('Buduje paczkę produkcyjną', 'Builds production bundle')],
          ['ship', 'git tag v1.2.0'],
          ['ship', tr('Wdraża na produkcję', 'Deploys to production')],
        ],
        waitEvery: 6, waitLabel: tr('Czeka na zgodę: $ git push origin main --tags', 'Waiting for approval: $ git push origin main --tags'),
      },
      {
        id: 'demo-6', name: 'automations-4',
        title: tr('Naprawa eksportu faktur do PDF', 'Fix invoice PDF export'),
        product: P.auto, feature: 'fix-pdf-export', task: tasks.bug, app: 'Antigravity', vendor: 'antigravity', model: 'gemini-3.8-flash-high', tools: 380, team: 0,
        prompt: tr('Eksport faktur do PDF ucina ostatnią stronę. Znajdź przyczynę i napraw.', 'Invoice PDF export cuts off the last page. Find the root cause and fix it.'),
        steps: [
          ['research', tr('Czyta InvoicePdfRenderer.ts', 'Reads InvoicePdfRenderer.ts')],
          ['terminal', tr('Odtwarza błąd na próbce', 'Reproduces bug on sample')],
          ['code', tr('Edytuje InvoicePdfRenderer.ts', 'Edits InvoicePdfRenderer.ts')],
          ['terminal', tr('Uruchamia testy eksportu', 'Runs export tests')],
        ],
        idleEvery: 10,
      },
      {
        id: 'demo-7', name: 'studiopro-5',
        title: tr('Research konkurencji — cenniki', 'Competitor pricing research'),
        product: P.studio, task: tasks.research, app: 'claude-desktop', model: HAIKU, tools: 30, team: 120,
        prompt: tr('Porównaj cenniki 5 konkurentów i przygotuj tabelę z rekomendacją.', 'Compare 5 competitor pricing tiers and prepare a recommendation table.'),
        steps: [
          ['browser', tr('Czyta competitor-a.com/pricing', 'Reads competitor-a.com/pricing')],
          ['research', tr('Porównuje plany', 'Compares plans')],
          ['writing', tr('Uzupełnia tabelę porównawczą', 'Updates comparison table')],
          ['brief', tr('Myśli…', 'Thinking…')],
        ],
        waitEvery: 11, waitLabel: tr('Czeka na zgodę: dostęp do competitor-c.com', 'Waiting for approval: access competitor-c.com'),
        subs: [{ name: 'web:competitor-b', type: 'general-purpose', model: HAIKU, steps: [['browser', tr('Czyta competitor-b.com', 'Reads competitor-b.com')], ['browser', tr('Szuka w sieci: opinie o competitor-b', 'Searches reviews for competitor-b')]] }],
      },
    ];
  }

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

  function newSub(def, now, lead) {
    const tools = 5 + Math.floor(Math.random() * 30);
    if (lead) lead.team += tools;
    return { id: `demo-sub-${++subCounter}`, def, actions: history(def.steps, now), ttl: 7 + Math.floor(Math.random() * 10), tools };
  }

  function advance(a, steps, now, lead) {
    const [zone, label] = pick(steps);
    a.actions.push({ ts: now, zone, label });
    if (a.actions.length > 24) a.actions.shift();
    a.tools += 1;
    if (lead) lead.team += 1;
  }

  function init() {
    const now = Date.now();
    const cast = buildCast();
    agents = cast.map((c, i) => ({
      c, status: 'busy', ticks: 0, tools: c.tools, team: c.team || 0, startedAt: now - (cast.length - i) * 600000,
      actions: history(c.steps, now),
      subs: [],
    }));
    for (const a of agents) a.subs = (a.c.subs || []).map((d) => newSub(d, now, a));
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
        else if (a.status === 'waiting' && a.ticks > 7) { a.status = 'busy'; a.ticks = 0; }
      }
      if (a.status === 'busy') {
        if (!c.wander) { if (Math.random() < 0.4) advance(a, c.steps, now); }
        else if (a.ticks % WANDER_TICKS === 0) advance(a, c.steps.filter(([zone]) => zone !== a.actions.at(-1).zone), now);
      }

      if (a.status !== 'busy') { a.subs = []; continue; }
      for (const s of a.subs) {
        s.ttl -= 1;
        if (Math.random() < 0.45) advance(s, s.def.steps, now, a);
      }
      a.subs = a.subs.filter((s) => s.ttl > 0);
      for (const d of c.subs || []) {
        if (!a.subs.some((s) => s.def === d) && Math.random() < 0.2) a.subs.push(newSub(d, now, a));
      }
    }
    emit(snapshot());
  }

  function snapshot() {
    const out = [];
    for (const a of agents) {
      const c = a.c;
      const last = a.actions.at(-1);
      const busy = a.status === 'busy';
      out.push({
        id: c.id, vendor: c.vendor || 'claude', model: c.model, kind: 'session', parentId: null, name: c.name, title: c.title, prompt: c.prompt,
        product: c.product, feature: c.feature || null, branch: null, app: c.app, task: c.task,
        status: a.status, alert: a.status === 'waiting',
        zone: busy ? last.zone : 'lounge',
        bubble: busy ? last.label : a.status === 'waiting' ? c.waitLabel : tr('Czeka na Twoją wiadomość', 'Waiting for your message'),
        startedAt: a.startedAt, lastTs: last.ts, toolUses: a.tools, teamToolUses: a.team, actions: a.actions.slice(),
      });
      for (const s of a.subs) {
        const sl = s.actions.at(-1);
        out.push({
          id: s.id, vendor: c.vendor || 'claude', model: s.def.model, kind: 'subagent', parentId: c.id, name: s.def.name, title: s.def.name, agentType: s.def.type,
          prompt: null, product: c.product, feature: c.feature || null, task: c.task,
          status: 'busy', alert: false, zone: sl.zone, bubble: sl.label, lastTs: sl.ts, toolUses: s.tools, actions: s.actions.slice(),
        });
      }
    }
    return { at: Date.now(), agents: out, treasury: treasury() };
  }

  // Skarbiec w pokazie: przykładowe limity trzech dostawców i udział sesji Claude w wydatkach (wg liczby narzędzi).
  function treasury() {
    const now = Date.now();
    const H = 3600_000;
    const claude = agents.filter((a) => (a.c.vendor || 'claude') === 'claude');
    const total = claude.reduce((n, a) => n + 1 + a.tools, 0) || 1;
    const sessions = Object.fromEntries(claude.map((a) => [a.c.id, { share: (1 + a.tools) / total, tokens: (1 + a.tools + (a.team || 0)) * 12_000 }]));
    return {
      claude: { at: now - 4 * 60_000, windows: [{ key: '5h', left: 62, resetsAt: now + 2.4 * H }, { key: 'week', left: 74, resetsAt: now + 77 * H }] },
      codex: { at: now, plan: 'plus', windows: [{ key: '5h', left: 81, resetsAt: now + 3.1 * H }, { key: 'week', left: 66, resetsAt: now + 101 * H }] },
      antigravity: { at: now, plan: 'Pro', windows: [{ key: 'gemini', label: 'Gemini', left: 88, resetsAt: now + 4 * H }, { key: 'claude+gpt-oss', label: 'Claude · GPT-OSS', left: 45, resetsAt: now + 4 * H }] },
      sessions,
    };
  }

  return {
    start(onSnapshot) {
      this.stop();
      emit = onSnapshot;
      init();
      emit(snapshot());
      timer = setInterval(tick, 1800);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
})();
