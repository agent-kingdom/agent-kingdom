'use strict';
// Plany do pokazu: plan.md, lista zadań Claude Code (TodoWrite) i workflowy przykładowych sesji z demo.js.
window.DemoPlans = (() => {
  const MIN = 60000;
  let t0 = Date.now();
  const since = () => Date.now() - t0;
  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);

  const HARM_MD_PL = `# Plan: schedules-2 — widok tygodnia w harmonogramie

Wymaganie: \`requirements/schedules-2.md\`, rozdział „Widok tygodnia”.
Gałąź: \`feature/week-view-drag\` w \`~/projects/shopflow-worktrees/week-view-8092\`, baza \`origin/main\` 4f2a91c07.

**Stan: w realizacji**. S0–S2 zatwierdzone, S3 w toku: zapis przeniesienia działa, brakuje cofania po błędzie API.

## Cel biznesowy

Użytkownik widzi cały tydzień naraz i przeciąga zadania między dniami, zamiast otwierać każdy dzień osobno.

## Decyzje

- **D1** (zakres): „Najpierw tydzień, miesiąc zrobimy później. Ważne, żeby przeciąganie było wygodne na tablecie.”
- **D2** (biblioteka): \`vuedraggable\` 4.1.0.
- **D3** (weekendy): „Sobota i niedziela zwinięte, ale da się je rozwinąć jednym kliknięciem.”

## Etapy

| Etap | Zakres | Kryterium przyjęcia | Stan |
| --- | --- | --- | --- |
| S0 | decyzje D1–D3, worktree, podgląd, \`plan.md\` | podgląd działa; zatwierdzony zakres | OK |
| S1 | testy \`ScheduleController\` i \`ScheduleRepository.findByWeek()\` | przechodzą na niezmienionym kodzie | OK, commit \`9c41e0a2b\` |
| S2 | \`ScheduleWeek.vue\`: siatka 7 dni, zwijane weekendy | Vitest zielony; zrzuty 1440 i 400 px | OK, commit \`1d7f3b5e0\` |
| S3 | przeciąganie zadań między dniami (\`useDragTasks.ts\`) | przypadki P1–P6; brak podwójnego zapisu | w toku: cofanie po błędzie API do zrobienia |
| S4 | widok tylko do odczytu dla gościa | gość nie może przeciągać (test e2e) | — |
| S5 | tablet i dostępność: dotyk, klawiatura | sprawdzenie na tablecie | — |
`;

  const HARM_MD_EN = `# Plan: schedules-2 — week view in schedule module

Requirement: \`requirements/schedules-2.md\`, section "Week view".
Branch: \`feature/week-view-drag\` in \`~/projects/shopflow-worktrees/week-view-8092\`, base \`origin/main\` 4f2a91c07.

**Status: in progress**. S0–S2 approved, S3 active: drag-and-drop save works, rollback on API error remaining.

## Business goal

Users see the entire week at once and drag tasks across days instead of opening each day separately.

## Stages

| Stage | Scope | Acceptance criteria | Status |
| --- | --- | --- | --- |
| S0 | decisions D1–D3, worktree, preview, \`plan.md\` | preview responds; scope approved | OK |
| S1 | tests for \`ScheduleController\` and \`ScheduleRepository.findByWeek()\` | green on unchanged code | OK, commit \`9c41e0a2b\` |
| S2 | \`ScheduleWeek.vue\`: 7-day grid, collapsible weekends | Vitest green; 1440 & 400 px screenshots | OK, commit \`1d7f3b5e0\` |
| S3 | drag tasks between days (\`useDragTasks.ts\`) | cases P1–P6; no duplicate saves | active: rollback on API error left |
| S4 | read-only guest view | guest cannot drag (e2e test) | — |
| S5 | tablet & accessibility: touch, keyboard | manual tablet verification | — |
`;

  const harmStages = () => [
    ['S0', tr('decyzje D1–D3, worktree, podgląd, `plan.md`', 'decisions D1–D3, worktree, preview, `plan.md`'), 'done', 'OK'],
    ['S1', tr('testy `ScheduleController` i `ScheduleRepository`', 'tests for `ScheduleController` & `ScheduleRepository`'), 'done', 'OK, commit `9c41e0a2b`'],
    ['S2', tr('`ScheduleWeek.vue`: siatka 7 dni, zwijane weekendy', '`ScheduleWeek.vue`: 7-day grid, collapsible weekends'), 'done', 'OK, commit `1d7f3b5e0`'],
    ['S3', tr('przeciąganie zadań między dniami (`useDragTasks.ts`)', 'drag tasks across days (`useDragTasks.ts`)'), 'active', tr('w toku: cofanie po błędzie API do zrobienia', 'active: rollback on API error left')],
    ['S4', tr('widok tylko do odczytu dla gościa', 'read-only guest view'), 'todo', ''],
    ['S5', tr('tablet i dostępność: dotyk, klawiatura', 'tablet & accessibility: touch, keyboard'), 'todo', ''],
  ];

  const raportStagesDef = () => [
    ['1', tr('zapytania i dane źródłowe', 'queries and source data'), tr('gotowe', 'done')],
    ['2', tr('agregaty i opóźnienia', 'aggregates and delays'), tr('gotowe', 'done')],
    ['3', tr('wykres opóźnień', 'delay chart'), tr('gotowe', 'done')],
    ['4', tr('podsumowanie i top 10 klientów', 'summary and top 10 customers'), tr('tabela top 10 gotowa, brakuje komentarza', 'top 10 table ready, commentary remaining')],
    ['5', tr('przegląd i wysyłka', 'review and delivery'), tr('przegląd liczb drugim zapytaniem', 'cross-check numbers with second query')],
  ];
  const raportDone = () => (since() < 50000 ? 3 : 4);
  function raportMd() {
    const k = raportDone();
    if (isEn()) {
      return `# Plan: September 2026 payments report\n\n**Status:** stages 1–${k} done, stage ${k + 1} in progress.\n\n## Goal\n\nOne-page summary of September revenue, payment delays, and top 10 customers.\n`;
    }
    return `# Plan: raport płatności za wrzesień 2026\n\n**Stan:** etapy 1–${k} gotowe, etap ${k + 1} w toku.\n\n## Cel\n\nJednostronicowe podsumowanie przychodów, opóźnień i top 10 klientów za wrzesień.\n`;
  }

  const POST_MD_PL = `# Post na LinkedIn: premiera StudioPRO 3.0\n\n## Krok 1 — materiały z wydania\n## Krok 2 — szkic posta\n## Krok 3 — grafika 1200×628\n## Krok 4 — skrót i CTA\n`;
  const POST_MD_EN = `# LinkedIn post: StudioPRO 3.0 launch\n\n## Step 1 — release notes\n## Step 2 — draft copy\n## Step 3 — 1200×628 graphic\n## Step 4 — trim & CTA\n`;

  const todo = (rows, k) => {
    const items = rows.map(([text], i) => ({ text, state: i < k ? 'done' : i === k ? 'active' : 'todo' }));
    return { items, done: Math.min(k, rows.length), total: rows.length, current: rows[k]?.[1] || null };
  };

  const stage = ([id, name, state, note]) => ({ id, name, state, ...(note ? { note } : {}) });
  const summary = (stages) => {
    const cur = stages.find((s) => s.state === 'active');
    return { done: stages.filter((s) => s.state === 'done').length, total: stages.length, current: cur ? `${cur.id} ${cur.name}` : null };
  };

  function plans() {
    const hs = harmStages().map(stage);
    const k = raportDone();
    const rsDef = raportStagesDef();
    const raportStages = rsDef.map(([id, name, note], i) => ({ id, name, state: i < k ? 'done' : i === k ? 'active' : 'todo', ...(i <= k ? { note: i < k ? note : `${tr('w toku', 'active')} — ${note}` } : {}) }));
    const research = Math.min(5, 2 + Math.floor(since() / 40000));
    const postStages = [
      ['1', tr('materiały z wydania', 'release materials')],
      ['2', tr('szkic posta', 'draft copy')],
      ['3', tr('grafika 1200×628', '1200×628 graphic')],
      ['4', tr('skrót i wezwanie do działania', 'trim and CTA')],
    ];
    const harmTodos = [
      [tr('Przeczytaj useDragTasks.ts i testy API', 'Read useDragTasks.ts and API tests'), tr('Czytam useDragTasks.ts', 'Reading useDragTasks.ts')],
      [tr('Dodaj zapis przeniesienia zadania przez API', 'Add task move API persistence'), tr('Dodaję zapis przez API', 'Adding API persistence')],
      [tr('Dopisz cofanie przeniesienia po błędzie API', 'Add rollback on API error'), tr('Dopisuję cofanie po błędzie API', 'Adding rollback on API error')],
      [tr('Uruchom Vitest, ESLint i tsc', 'Run Vitest, ESLint, and tsc'), tr('Uruchamiam Vitest', 'Running Vitest')],
    ];
    const releaseTodos = [
      [tr('Zaktualizuj CHANGELOG.md', 'Update CHANGELOG.md'), tr('Aktualizuję CHANGELOG.md', 'Updating CHANGELOG.md')],
      [tr('Zbuduj paczkę produkcyjną', 'Build production bundle'), tr('Buduję paczkę', 'Building bundle')],
      [tr('Uruchom testy dymne na stagingu', 'Run staging smoke tests'), tr('Uruchamiam testy na stagingu', 'Running smoke tests')],
      [tr('Oznacz wydanie tagiem v1.2.0', 'Tag release v1.2.0'), tr('Oznaczam wydanie v1.2.0', 'Tagging v1.2.0')],
      [tr('Wypchnij tag i wdróż na produkcję', 'Push tag and deploy to production'), tr('Wdrażam na produkcję', 'Deploying to production')],
    ];
    const fixTodos = [
      [tr('Odtwórz błąd na próbnej fakturze', 'Reproduce bug on sample invoice'), tr('Odtwarzam błąd', 'Reproducing bug')],
      [tr('Znajdź przyczynę ucinania ostatniej strony', 'Find root cause of page cutoff'), tr('Szukam przyczyny', 'Finding root cause')],
      [tr('Popraw podział stron w InvoicePdfRenderer.ts', 'Fix pagination in InvoicePdfRenderer.ts'), tr('Poprawiam InvoicePdfRenderer.ts', 'Fixing InvoicePdfRenderer.ts')],
      [tr('Uruchom testy eksportu', 'Run export tests'), tr('Uruchamiam testy', 'Running tests')],
    ];

    return {
      'demo-1': {
        doc: () => (isEn() ? HARM_MD_EN : HARM_MD_PL),
        plan: { file: '~/projects/shopflow-worktrees/week-view-8092/.ai/tasks/schedules-2/plan.md', title: tr('Plan: schedules-2 — widok tygodnia w harmonogramie', 'Plan: schedules-2 — week view in schedule module'), mtime: t0 - 12 * MIN, stages: hs, ...summary(hs) },
        todos: todo(harmTodos, 2),
        flows: [{ name: 'schedules-s3-review', phase: tr('Przegląd zmian', 'Code review'), done: 4, running: 2, total: 7 }],
      },
      'demo-2': {
        doc: () => (isEn() ? POST_MD_EN : POST_MD_PL),
        plan: { file: '~/.claude/plans/linkedin-post-studiopro-3.md', title: tr('Post na LinkedIn: premiera StudioPRO 3.0', 'LinkedIn post: StudioPRO 3.0 launch'), mtime: t0 - 34 * MIN, static: true, stages: postStages.map(([id, name]) => stage([id, name, 'todo'])), done: 0, total: postStages.length, current: null },
        todos: null,
        flows: [],
      },
      'demo-4': {
        doc: raportMd,
        plan: { file: '~/projects/shopflow-worktrees/pay-report/.ai/tasks/payment-report/plan.md', title: tr('Plan: raport płatności za wrzesień 2026', 'Plan: September 2026 payments report'), mtime: k === 3 ? t0 - 26 * MIN : t0 + 50000, stages: raportStages, ...summary(raportStages) },
        todos: null,
        flows: [],
      },
      'demo-5': { plan: null, todos: todo(releaseTodos, 3), flows: [] },
      'demo-6': { plan: null, todos: todo(fixTodos, Math.min(fixTodos.length, 1 + Math.floor(since() / 30000))), flows: [] },
      'demo-7': {
        plan: null,
        todos: null,
        flows: [{ name: 'competitor-pricing', phase: research < 5 ? tr('Zbieranie cenników', 'Collecting pricing') : tr('Porównanie planów', 'Comparing tiers'), done: research, running: research < 5 ? Math.min(3, 5 - research) : 1, total: 5 }],
      },
    };
  }

  return {
    reset() { t0 = Date.now(); },
    decorate(snap) {
      const P = plans();
      for (const a of snap.agents || []) {
        if (a.kind !== 'session') continue;
        const p = P[a.id];
        a.plan = p?.plan || null;
        a.todos = p?.todos || null;
        a.flows = p?.flows || [];
      }
      return snap;
    },
    doc(id) {
      const p = plans()[id];
      if (!p?.plan || !p.doc) return null;
      return { file: p.plan.file, title: p.plan.title, mtime: p.plan.mtime, markdown: p.doc() };
    },
  };
})();
