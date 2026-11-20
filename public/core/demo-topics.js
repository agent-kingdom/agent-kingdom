'use strict';
// Pokaz panelu „Tematy”: przykładowa odpowiedź GET /api/topics (neutralne projekty open-source, PL / EN).
window.DemoTopics = (() => {
  const MIN = 60e3;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const ROOT = '/home/demo/projects';
  const SHOP = `${ROOT}/shopflow`;
  const WT = `${ROOT}/shopflow-worktrees`;
  const STUDIO = `${ROOT}/studiopro`;
  const DOCS = '/home/demo/Documents/studiopro-marketing';

  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);

  const S = (id, titlePl, titleEn, cwd, branch = null) => ({ id, title: tr(titlePl, titleEn), status: 'busy', alert: false, cwd, branch });

  const pad = (n) => String(n).padStart(2, '0');
  function day(ts, now) {
    const d = new Date(ts);
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const midnight = new Date(now).setHours(0, 0, 0, 0);
    if (ts >= midnight) return `${tr('dziś', 'today')} ${hm}`;
    if (ts >= midnight - DAY) return `${tr('wczoraj', 'yesterday')} ${hm}`;
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${hm}`;
  }

  function data(now = Date.now()) {
    const t = (ms) => now - ms;
    const S1 = S('demo-1', 'Harmonogramy 2.0 — widok tygodnia', 'Schedules 2.0 — week view', `${WT}/week-view-8092`, 'feature/week-view-drag');
    const S2 = S('demo-2', 'Post na LinkedIn: premiera StudioPRO 3.0', 'LinkedIn post: StudioPRO 3.0 launch', DOCS);
    const S3 = S('demo-3', 'Baner kampanii jesiennej', 'Autumn campaign banner', `${ROOT}/design-system/campaigns`);
    const S4 = S('demo-4', 'Raport płatności za wrzesień', 'September payments report', `${WT}/pay-report[8089]`, 'feature/pay-report');
    const S5 = S('demo-5', 'Wdrożenie VoiceBot 1.2', 'VoiceBot 1.2 release', `${ROOT}/voicebot`, 'release/1.2');
    const S6 = S('demo-6', 'Naprawa eksportu faktur do PDF', 'Fix invoice PDF export', `${ROOT}/automations`, 'fix/pdf-last-page');
    const S7 = S('demo-7', 'Research konkurencji — cenniki', 'Competitor pricing research', DOCS);

    const br = (name, order, state, x = {}) => ({
      name, order, local: state === 'local-agreed', note: null, exists: state !== 'missing',
      tip: null, at: null, state,
      upstream: state === 'server' || state === 'merged' || state === 'unpushed' ? `origin/${name}` : null,
      ahead: 0, behind: 0, unpushed: 0, merged: state === 'merged', worktree: null, onRemote: state === 'server', ...x,
    });
    const co = (path, x = {}) => ({
      path, main: false, port: null, portUp: null, portCheckedAt: null, branch: null, detached: false, head: null, state: 'server',
      ahead: 0, behind: 0, unpushed: 0, local: false, onRemote: true, dirty: null, topic: null, sessions: [], ...x,
    });
    const topic = (x) => ({
      name: '', project: '', status: 'odlozony', goal: null, clickup: null, next: null, who: null, waitingFor: null, stack: null, note: null,
      materials: [], startedAt: null, changedAt: null, lastActivityAt: null, repo: null, worktree: null,
      branches: [], sessions: [], warnings: [], ...x,
    });

    const weekWt = `${WT}/week-view-8092`;
    const payWt = `${WT}/pay-report[8089]`;
    const pinsWt = `${WT}/mobile-pins-8086`;
    const stripeWt = `${ROOT}/studiopro-worktrees/stripe-8087`;

    const topics = [
      topic({
        id: 'schedules-week',
        name: tr('Harmonogramy 2.0 · widok tygodnia', 'Schedules 2.0 · week view'),
        project: 'ShopFlow', status: 'w-pracy',
        goal: tr('Gotowy widok tygodnia z przeciąganiem zadań między dniami i scaleniem obu gałęzi do main.', 'Complete week view with cross-day drag-and-drop and merge both branches to main.'),
        clickup: { id: 'CU-869week20', url: 'https://app.clickup.com/t/869week20', status: tr('w pracy', 'in progress'), label: tr('Widok tygodnia', 'Week view') },
        next: tr('dokończyć przeciąganie zadań między dniami', 'finish dragging tasks between days'), who: 'claude',
        stack: tr('siatka tygodnia → przeciąganie zadań → widok razem', 'week grid → task drag → combined view'),
        materials: [
          { label: tr('makieta widoku tygodnia', 'week view mockup'), href: 'https://example.com/mockups/week-view', path: null },
          { label: tr('plan zadania', 'task plan'), href: null, path: `${SHOP}/.ai/tasks/week-view/plan.md` },
        ],
        startedAt: t(3 * DAY), changedAt: t(2 * HOUR), lastActivityAt: t(25 * MIN), repo: SHOP,
        worktree: { path: weekWt, port: 8092, portUp: true, portCheckedAt: now, exists: true, branch: 'feature/week-view-drag', dirty: { files: 3, lastChangeAt: t(25 * MIN) } },
        branches: [
          br('feature/week-grid', 0, 'server', { tip: '4e1c9a2', at: t(2 * DAY) }),
          br('feature/week-view-drag', 1, 'unpushed', { tip: 'b07d3f1', at: t(40 * MIN), ahead: 2, unpushed: 2, note: tr('scalać po week-grid', 'merge after week-grid'), worktree: weekWt }),
          br('feature/week-combined', 2, 'local-agreed', { tip: '91aa0c4', at: t(1 * DAY), unpushed: 5, note: tr('do testów obu gałęzi naraz', 'for testing both branches together') }),
          br('feature/week-preview', 3, 'server', { tip: '2d9e6b1', at: t(5 * HOUR), local: true, note: tr('tylko lokalnie — umówione', 'local only — agreed') }),
        ],
        sessions: [S1],
        warnings: [
          { kind: 'uncommitted', severity: 'warn', text: tr(`niezatwierdzone zmiany: 3 pliki, ${day(t(25 * MIN), now)}`, `uncommitted changes: 3 files, ${day(t(25 * MIN), now)}`) },
          { kind: 'unpushed-unmarked', severity: 'warn', text: tr('week-view-drag: 2 commity poza serwerem — wypchnij albo oznacz jako lokalną', 'week-view-drag: 2 unpushed commits — push or mark as local-only'), branch: 'feature/week-view-drag' },
          { kind: 'local-pushed', severity: 'warn', text: tr('week-preview: miała zostać tylko lokalnie, a jest na serwerze', 'week-preview: marked local-only, but pushed to remote'), branch: 'feature/week-preview' },
        ],
      }),
      topic({
        id: 'payment-report',
        name: tr('Raport płatności za wrzesień', 'September payments report'),
        project: 'ShopFlow', status: 'w-pracy',
        next: tr('podsumowanie i wykres opóźnień', 'summary and delay chart'), who: 'claude',
        materials: [{ label: tr('zapytanie SQL', 'SQL query'), href: null, path: `${payWt}/.ai/tasks/payment-report/query.sql` }],
        startedAt: t(1 * DAY), changedAt: t(5 * HOUR), lastActivityAt: t(6 * MIN), repo: SHOP,
        worktree: { path: payWt, port: 8089, portUp: false, portCheckedAt: now, exists: true, branch: 'feature/pay-report', dirty: null },
        branches: [br('feature/pay-report', 0, 'server', { tip: '7c2e810', at: t(6 * MIN), worktree: payWt })],
        sessions: [S4],
      }),
      topic({
        id: 'mobile-pins',
        name: tr('Komentarze na telefonie · etap 4: pinezki', 'Mobile comments · stage 4: pins'),
        project: 'ShopFlow', status: 'w-pracy',
        next: tr('Twoje QA na prawdziwym telefonie', 'Your QA on a mobile device'), who: 'ty',
        stack: tr('etap 3 → widok klienta → pinezki PDF', 'stage 3 → client view → PDF pins'),
        materials: [{ label: tr('makieta pinezek', 'pins mockup'), href: 'https://example.com/mockups/pins', path: null }],
        startedAt: t(2 * DAY), changedAt: t(14 * HOUR), lastActivityAt: t(3 * HOUR), repo: SHOP,
        worktree: { path: pinsWt, port: 8086, portUp: true, portCheckedAt: now, exists: true, branch: 'feature/mobile-pins', dirty: { files: 1, lastChangeAt: t(3 * HOUR) } },
        branches: [
          br('feature/mobile-client-view', 0, 'merged', { tip: '1f0b6d9', at: t(4 * DAY) }),
          br('feature/mobile-pdf-pins', 1, 'server', { tip: 'e5d3a07', at: t(1 * DAY) }),
          br('feature/mobile-pins', 2, 'server', { tip: '0c9be44', at: t(3 * HOUR), note: tr('scalać po etapie 3', 'merge after stage 3'), worktree: pinsWt }),
        ],
        warnings: [
          { kind: 'uncommitted', severity: 'warn', text: tr(`niezatwierdzone zmiany: 1 plik, ${day(t(3 * HOUR), now)}`, `uncommitted changes: 1 file, ${day(t(3 * HOUR), now)}`) },
          { kind: 'stack-order', severity: 'info', text: tr('mobile-pins na serwerze przed scaleniem mobile-pdf-pins do main — scalać po kolei', 'mobile-pins on remote before mobile-pdf-pins merged to main — merge in order'), branch: 'feature/mobile-pins' },
        ],
      }),
      topic({
        id: 'pdf-invoices',
        name: tr('Naprawa eksportu faktur do PDF', 'Fix invoice PDF export'),
        project: '10x Automations', status: 'w-pracy',
        next: tr('testy eksportu na trzech próbkach', 'export tests on three sample invoices'), who: 'claude',
        startedAt: t(5 * HOUR), changedAt: t(5 * HOUR), lastActivityAt: t(4 * MIN), repo: `${ROOT}/automations`,
        branches: [br('fix/pdf-last-page', 0, 'server', { tip: '3ab95f0', at: t(50 * MIN) })],
        sessions: [S6],
      }),
      topic({
        id: 'voicebot-release',
        name: tr('Wydanie VoiceBot 1.2', 'VoiceBot 1.2 release'),
        project: 'VoiceBot', status: 'czeka-na-ciebie',
        next: tr('Twoja zgoda na wypchnięcie tagu v1.2.0', 'Your approval to push tag v1.2.0'), who: 'ty',
        startedAt: t(1 * DAY), changedAt: t(20 * MIN), lastActivityAt: t(20 * MIN), repo: `${ROOT}/voicebot`,
        branches: [br('release/1.2', 0, 'server', { tip: '5d71c02', at: t(30 * MIN), note: tr('tag v1.2.0 czeka na zgodę', 'tag v1.2.0 awaiting approval') })],
        sessions: [S5],
      }),
      topic({
        id: 'payments-stripe',
        name: tr('Płatności — integracja ze Stripe', 'Payments — Stripe integration'),
        project: 'StudioPRO', status: 'czeka-na-kogos',
        next: tr('wdrożenie, gdy dane testowe będą poprawione', 'deploy once Stripe test fixtures are updated'), who: 'alex', waitingFor: tr('poprawki danych testowych Stripe', 'Stripe test data fixes'),
        stack: tr('widok płatności → integracja', 'payments view → integration'),
        note: tr('Ręczne rozstrzygnięcia konfliktów są tylko w gałęzi integracji.', 'Manual conflict resolutions live only in the integration branch.'),
        startedAt: t(9 * DAY), changedAt: t(2 * DAY), lastActivityAt: t(2 * DAY), repo: STUDIO,
        worktree: { path: stripeWt, port: 8087, portUp: null, portCheckedAt: null, exists: true, branch: 'feature/stripe-integration', dirty: null },
        branches: [
          br('feature/payments-view', 0, 'server', { tip: 'aa41e7b', at: t(3 * DAY), note: tr('zawiera wybór metody płatności', 'includes payment method selector') }),
          br('feature/stripe-integration', 1, 'local-agreed', { tip: 'c3f8d15', at: t(2 * DAY), unpushed: 6, note: tr('rozstrzygnięcia konfliktów tylko tu', 'conflict resolutions only here'), worktree: stripeWt }),
        ],
      }),
      topic({ id: 'voicebot-toast', name: tr('VoiceBot: komunikat „Zapisano” po edycji', 'VoiceBot: "Saved" toast after edit'), project: 'VoiceBot', next: tr('sprawdzić, gdzie znika komunikat', 'check why toast disappears'), who: 'claude', startedAt: t(6 * DAY), changedAt: t(5 * DAY) }),
      topic({ id: 'gantt', name: tr('Wykres Gantta w harmonogramach', 'Gantt chart in schedules'), project: 'ShopFlow', note: tr('po Harmonogramach 2.0', 'after Schedules 2.0'), startedAt: t(14 * DAY), changedAt: t(12 * DAY) }),
      topic({ id: 'export-csv', name: tr('Eksport klientów do CSV', 'Export customers to CSV'), project: 'ShopFlow', startedAt: t(8 * DAY), changedAt: t(8 * DAY) }),
      topic({ id: 'dark-mode', name: tr('Ciemny motyw StudioPRO', 'StudioPRO dark theme'), project: 'StudioPRO', startedAt: t(30 * DAY), changedAt: t(30 * DAY) }),
      topic({
        id: 'pdf-preview', name: tr('Podgląd PDF w komentarzach', 'PDF preview in comments'), project: 'ShopFlow', status: 'zakonczony',
        startedAt: t(15 * DAY), changedAt: t(4 * DAY), repo: SHOP,
        branches: [br('feature/pdf-preview', 0, 'merged', { tip: '8b20e5a', at: t(4 * DAY) })],
      }),
    ];

    const projects = [
      {
        name: 'ShopFlow', color: '#3b82f6',
        repos: [{
          root: SHOP, commonDir: `${SHOP}/.git`, mainBranch: 'main', remote: 'origin', lastFetchAt: t(3 * HOUR), branchCount: 84, error: null,
          checkouts: [
            co(SHOP, { main: true, branch: 'main', head: 'c45db38', behind: 3 }),
            co(weekWt, { port: 8092, portUp: true, portCheckedAt: now, branch: 'feature/week-view-drag', head: 'b07d3f1', state: 'unpushed', ahead: 2, unpushed: 2, dirty: { files: 3, lastChangeAt: t(25 * MIN) }, topic: 'schedules-week', sessions: [S1] }),
            co(payWt, { port: 8089, portUp: false, portCheckedAt: now, branch: 'feature/pay-report', head: '7c2e810', topic: 'payment-report', sessions: [S4] }),
            co(pinsWt, { port: 8086, portUp: true, portCheckedAt: now, branch: 'feature/mobile-pins', head: '0c9be44', dirty: { files: 1, lastChangeAt: t(3 * HOUR) }, topic: 'mobile-pins' }),
            co(`${WT}/ai-search`, { branch: 'feature/ai-search', head: 'f00d5e1', state: 'unpushed', ahead: null, unpushed: 4, onRemote: false }),
          ],
          orphans: [
            { name: 'feature/ai-search', unpushed: 4, at: t(9 * DAY) },
            { name: 'feature/tooltip-try', unpushed: 2, at: t(16 * DAY) },
            { name: 'feature/print-css', unpushed: 1, at: t(25 * DAY) },
          ],
        }],
        folders: [],
      },
      {
        name: 'StudioPRO', color: '#a855f7',
        repos: [{
          root: STUDIO, commonDir: `${STUDIO}/.git`, mainBranch: 'main', remote: 'origin', lastFetchAt: t(2 * DAY), branchCount: 37, error: null,
          checkouts: [
            co(STUDIO, { main: true, branch: 'feature/payments-view', head: 'aa41e7b' }),
            co(stripeWt, { port: 8087, portUp: null, portCheckedAt: null, branch: 'feature/stripe-integration', head: 'c3f8d15', state: 'local-agreed', ahead: null, unpushed: 6, local: true, onRemote: false, topic: 'payments-stripe' }),
          ],
          orphans: [],
        }],
        folders: [{ path: DOCS, label: 'studiopro-marketing', sessions: [S2, S7] }],
      },
      {
        name: 'VoiceBot', color: '#14b8a6',
        repos: [{
          root: `${ROOT}/voicebot`, commonDir: `${ROOT}/voicebot/.git`, mainBranch: 'main', remote: 'origin', lastFetchAt: t(1 * HOUR), branchCount: 18, error: null,
          checkouts: [co(`${ROOT}/voicebot`, { main: true, branch: 'release/1.2', head: '5d71c02', topic: 'voicebot-release', sessions: [S5] })],
          orphans: [],
        }],
        folders: [],
      },
      {
        name: '10x Automations', color: '#22c55e',
        repos: [{
          root: `${ROOT}/automations`, commonDir: `${ROOT}/automations/.git`, mainBranch: 'main', remote: 'origin', lastFetchAt: t(6 * DAY), branchCount: 9, error: null,
          checkouts: [co(`${ROOT}/automations`, { main: true, branch: 'fix/pdf-last-page', head: '3ab95f0', dirty: { files: 2, lastChangeAt: t(4 * MIN) }, topic: 'pdf-invoices', sessions: [S6] })],
          orphans: [],
        }],
        folders: [],
      },
      { name: 'Design System', color: '#f43f5e', repos: [], folders: [{ path: `${ROOT}/design-system/campaigns`, label: 'design-system/campaigns', sessions: [S3] }] },
    ];

    const warnings = [
      { kind: 'wip-limit', severity: 'info', text: tr('4 tematy w pracy — zalecane najwyżej 3; może któryś odłożyć?', '4 topics in progress — recommended max is 3; park one?'), topic: null, repo: null, path: null },
      { kind: 'orphans', severity: 'warn', text: tr('3 gałęzie z commitami poza serwerem nie należą do żadnego tematu', '3 branches with unpushed commits do not belong to any topic'), topic: null, repo: SHOP, path: null },
    ];
    const count = (st) => topics.filter((x) => x.status === st).length;
    return {
      at: now,
      registry: { path: '~/.claude/stan-repo/tematy.json', found: true, draft: false, error: null, updatedAt: t(2 * HOUR), wipLimit: 3 },
      summary: {
        inProgress: count('w-pracy'), waitingYou: count('czeka-na-ciebie'), waitingOthers: count('czeka-na-kogos'),
        parked: count('odlozony'), done: count('zakonczony'),
        warnings: warnings.length + topics.reduce((n, x) => n + x.warnings.length, 0),
      },
      topics,
      projects,
      ports: { checkedAt: now, method: 'proc', up: { 8086: true, 8087: null, 8089: false, 8092: true } },
      warnings,
    };
  }

  return { data };
})();
