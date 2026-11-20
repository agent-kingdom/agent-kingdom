// Testy panelu „Tematy”: node --test lib/topics.test.mjs
// Wszystko na repozytoriach tymczasowych: zdalne „bare” jako origin, gałęzie w każdym stanie z kontraktu, worktree
// założone plikami (bez polecenia `git worktree`) i rejestr testowy. Dozwolony korzeń to tylko katalog testu, więc
// prawdziwych repozytoriów moduł nie dotknie. Git idzie przez skrypt, który zapisuje każde wywołanie — sprawdzamy,
// że moduł używa wyłącznie poleceń tylko do odczytu, zawsze z --no-optional-locks.
// Porty (portUp): serwery testowe na 127.0.0.1 z portem od systemu (listen 0); zamknięty port to taki, który przed
// chwilą był wolny.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createTopics, _test } from './topics.mjs';

const DAY = 24 * 3600_000;
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-kingdom-tematy-')));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// Przygotowanie repozytoriów: bez globalnej konfiguracji gita użytkownika (podpisy, szablony, hooki).
const ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C',
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
};
const git = (cwd, args, env = {}) => execFileSync('git', args, { cwd, env: { ...ENV, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
let seq = 0;
function commit(dir, msg, when = Date.now()) {
  fs.writeFileSync(path.join(dir, `plik-${++seq}.txt`), `${msg}\n`);
  git(dir, ['add', '-A']);
  const date = `${Math.floor(when / 1000)} +0000`;
  git(dir, ['commit', '-q', '-m', msg], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  return git(dir, ['rev-parse', 'HEAD']);
}
// Worktree tak, jak zakłada je git: wpis <commonDir>/worktrees/<nazwa> (HEAD, commondir, gitdir) i plik .git.
function addWorktree(repo, dir, name, head) {
  const admin = path.join(repo, '.git', 'worktrees', name);
  fs.mkdirSync(admin, { recursive: true });
  fs.writeFileSync(path.join(admin, 'HEAD'), `${head}\n`);
  fs.writeFileSync(path.join(admin, 'commondir'), '../..\n');
  fs.writeFileSync(path.join(admin, 'gitdir'), `${path.join(dir, '.git')}\n`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.git'), `gitdir: ${admin}\n`);
  git(dir, ['reset', '-q', '--hard']);
}
const secs = (ms) => Math.floor(ms / 1000) * 1000; // pełne sekundy: tyle zapamięta utimes

const remote = path.join(tmp, 'serwer.git');
const work = path.join(tmp, 'work');
git(tmp, ['init', '-q', '--bare', '-b', 'master', remote]);
git(tmp, ['init', '-q', '-b', 'master', work]);
git(work, ['remote', 'add', 'origin', remote]);
commit(work, 'start', Date.now() - 30 * DAY);
git(work, ['push', '-q', 'origin', 'master']);
git(work, ['remote', 'set-head', 'origin', 'master']);
const branch = (name, from = 'master') => git(work, ['checkout', '-q', '-b', name, from]);
branch('pushed'); // na serwerze, z upstream
const shaPushed = commit(work, 'B');
git(work, ['push', '-q', '-u', 'origin', 'pushed']);
branch('stack-low'); // zawarta w wyższej gałęzi stosu, wypchniętej
commit(work, 'C');
branch('stack-high', 'stack-low');
commit(work, 'D');
git(work, ['push', '-q', '-u', 'origin', 'stack-high']);
branch('razem', 'stack-high'); // umówiona jako tylko lokalna, a jednak wypchnięta
commit(work, 'R');
git(work, ['push', '-q', '-u', 'origin', 'razem']);
branch('agreed'); // tylko lokalnie — umówione
commit(work, 'E');
branch('unpushed'); // dwa commity poza serwerem, nieumówione
commit(work, 'F');
commit(work, 'G');
branch('done'); // scalona do master na serwerze
commit(work, 'H');
git(work, ['checkout', '-q', 'master']);
git(work, ['merge', '-q', '--ff-only', 'done']);
git(work, ['push', '-q', 'origin', 'master']);
branch('orphan'); // poza serwerem, w żadnym temacie
commit(work, 'I');
branch('old'); // ostatni commit 10 dni temu
commit(work, 'J', Date.now() - 10 * DAY);
git(work, ['push', '-q', '-u', 'origin', 'old']);
branch('wt'); // gałąź worktree tematu
commit(work, 'K');
git(work, ['push', '-q', '-u', 'origin', 'wt']);
git(work, ['checkout', '-q', 'master']);

// Worktree tematu (port z nazwy) z niezatwierdzonymi zmianami: zmieniony plik śledzony i nowy plik.
const wt = path.join(tmp, 'wt-8086');
addWorktree(work, wt, 'wt-8086', 'ref: refs/heads/wt');
fs.mkdirSync(path.join(wt, 'pod'));
const T1 = secs(Date.now() - 3 * 60_000);
const T2 = secs(Date.now() - 60_000);
fs.writeFileSync(path.join(wt, 'plik-1.txt'), 'zmiana\n');
fs.writeFileSync(path.join(wt, 'nowy.txt'), 'nowy\n');
fs.utimesSync(path.join(wt, 'plik-1.txt'), T1 / 1000, T1 / 1000);
fs.utimesSync(path.join(wt, 'nowy.txt'), T2 / 1000, T2 / 1000);
// Worktree zagnieżdżony w głównym checkoucie, z odłączonym HEAD i portem w nawiasach.
const flow = path.join(work, 'flow[8089]');
fs.mkdirSync(path.join(work, '.git', 'info'), { recursive: true });
fs.appendFileSync(path.join(work, '.git', 'info', 'exclude'), '/flow*\n');
addWorktree(work, flow, 'flow', shaPushed);
const T3 = secs(Date.now() - 5 * 60_000); // nowy plik w worktree spoza tematów
fs.writeFileSync(path.join(flow, 'szkic.txt'), 'szkic\n');
fs.utimesSync(path.join(flow, 'szkic.txt'), T3 / 1000, T3 / 1000);
// Ostatni fetch: z worktree (nowszy) i z głównego checkoutu.
const FETCH = secs(Date.now() - 2 * 3600_000);
fs.writeFileSync(path.join(work, '.git', 'FETCH_HEAD'), '');
fs.utimesSync(path.join(work, '.git', 'FETCH_HEAD'), (FETCH - DAY) / 1000, (FETCH - DAY) / 1000);
fs.writeFileSync(path.join(work, '.git', 'worktrees', 'wt-8086', 'FETCH_HEAD'), '');
fs.utimesSync(path.join(work, '.git', 'worktrees', 'wt-8086', 'FETCH_HEAD'), FETCH / 1000, FETCH / 1000);

// Repozytorium bez zdalnego, znane tylko z pliku sesji, i stare, którego plik sesji ma ponad 14 dni.
const other = path.join(tmp, 'inne-repo');
git(tmp, ['init', '-q', '-b', 'main', other]);
commit(other, 'x');
const ancient = path.join(tmp, 'stare-repo');
git(tmp, ['init', '-q', '-b', 'main', ancient]);
commit(ancient, 'y');
const notes = path.join(tmp, 'notatki'); // folder bez gita z żywą sesją
fs.mkdirSync(notes);

const claudeDir = path.join(tmp, 'claude');
fs.mkdirSync(path.join(claudeDir, 'stan-repo', 'sesje'), { recursive: true });
fs.writeFileSync(path.join(claudeDir, 'stan-repo', 'sesje', 'a.json'), JSON.stringify({ toplevel: other, commonDir: path.join(other, '.git') }));
const oldFile = path.join(claudeDir, 'stan-repo', 'sesje', 'b.json');
fs.writeFileSync(oldFile, JSON.stringify({ toplevel: ancient, commonDir: path.join(ancient, '.git') }));
fs.utimesSync(oldFile, (Date.now() - 20 * DAY) / 1000, (Date.now() - 20 * DAY) / 1000);
fs.writeFileSync(path.join(claudeDir, 'stan-repo', 'sesje', 'zepsuty.json'), '{"toplevel": ');

const iso = (ms) => new Date(ms).toISOString();
const registry = {
  wersja: 1,
  szkic: true,
  zaktualizowano: iso(Date.now() - 3600_000),
  limitWPracy: 3,
  tematy: [
    {
      id: 'glowny', nazwa: 'Główny temat', projekt: 'Test', repo: work, status: 'w-pracy',
      galezie: [
        { nazwa: 'done' }, { nazwa: 'pushed' },
        { nazwa: 'agreed', lokalnie: true, uwaga: 'tylko lokalnie — umówione' },
        { nazwa: 'unpushed' }, { nazwa: 'brak-takiej' },
      ],
      worktree: wt, stoiNa: 'etap 3 → etap 4', nastepnyKrok: 'QA', ktoRobi: 'ty',
      materialy: [{ opis: 'makieta', adres: 'https://example.com/m' }, { opis: 'lokalny', adres: 'file:///etc/passwd' }],
      od: '2026-10-18', zmieniono: iso(Date.now() - 2 * DAY), przyszlePole: 'zostaje',
    },
    { id: 'stos', nazwa: 'Stos', repo: work, status: 'czeka-na-ciebie', galezie: [{ nazwa: 'stack-low' }, { nazwa: 'stack-high' }, { nazwa: 'razem', lokalnie: true }] },
    { id: 'stary', nazwa: 'Stary', repo: work, status: 'w-pracy', galezie: [{ nazwa: 'old' }], zmieniono: iso(Date.now() - 11 * DAY) },
    { id: 'czwarty', nazwa: 'Czwarty', status: 'w-pracy' },
    { id: 'dziwny', nazwa: 'Dziwny status', status: 'w trakcie' },
    { id: 'pomysl', nazwa: 'Pomysł', status: 'odłożony' },
    { id: 'pomysl', nazwa: 'Drugi pomysł', status: 'odlozony' },
    { id: 'zgadnij', nazwa: 'Bez repo', status: 'zakonczony', galezie: ['pushed'] },
    { id: 'poza', nazwa: 'Poza korzeniami', status: 'czeka-na-kogos', repo: '/etc', galezie: [{ nazwa: 'master' }] },
    { id: 'folder', nazwa: 'Projekt bez gita', status: 'czeka-na-ciebie', worktree: notes, port: null },
    'nie-obiekt',
  ],
};
fs.writeFileSync(path.join(claudeDir, 'stan-repo', 'tematy.json'), JSON.stringify(registry, null, 2));

const snapshot = {
  at: Date.now(),
  agents: [
    { id: 's-wt', kind: 'session', title: 'Sesja w worktree', status: 'busy', alert: false, cwd: path.join(wt, 'pod'), branch: 'wt' },
    { id: 's-main', kind: 'session', title: 'Sesja w głównym', status: 'idle', alert: false, cwd: work, branch: 'master' },
    { id: 's-flow', kind: 'session', title: 'Sesja w zagnieżdżonym', status: 'waiting', alert: true, cwd: flow, branch: null },
    { id: 's-notes', kind: 'session', title: 'Notatki', status: 'idle', alert: false, cwd: notes, branch: null },
    { id: 'sub-1', kind: 'subagent', parentId: 's-wt', cwd: wt },
  ],
};
const products = [{ match: '/work$', name: 'Test', color: '#123456' }];
const config = { topics: { roots: [tmp] } };

// Git przez skrypt z dziennikiem: zmienne środowiska i argumenty każdego wywołania (separator \037).
const gitLog = path.join(tmp, 'git.log');
const gitBin = path.join(tmp, 'git-z-dziennikiem');
fs.writeFileSync(gitBin, `#!/bin/sh
{ printf 'OPT=%s PROMPT=%s LC=%s\\037' "$GIT_OPTIONAL_LOCKS" "$GIT_TERMINAL_PROMPT" "$LC_ALL"; for a in "$@"; do printf '%s\\037' "$a"; done; printf '\\n'; } >> '${gitLog}'
exec git "$@"
`, { mode: 0o755 });
const calls = () => (fs.existsSync(gitLog) ? fs.readFileSync(gitLog, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\x1f').slice(0, -1)) : []);

const make = (over = {}) => createTopics({ claudeDir, products, config, getSnapshot: () => snapshot, gitBin, ...over });
const indexStat = (p) => {
  const st = fs.statSync(p);
  return [st.mtimeMs, st.ctimeMs, st.size];
};

// Serwer TCP na 127.0.0.1 (port 0: wybiera system); połączenia próbne od razu zamyka.
const listen = (port = 0, host = '127.0.0.1') => new Promise((resolve, reject) => {
  const s = net.createServer((c) => c.destroy());
  s.once('error', reject);
  s.listen({ port, host, exclusive: true }, () => resolve(s));
});
const close = (s) => new Promise((resolve) => s.close(() => resolve()));
const freePort = async () => {
  const s = await listen();
  const { port } = s.address();
  await close(s);
  return port;
};
const methods = process.platform === 'linux' ? ['proc', 'connect'] : ['connect'];
// Rejestr testowy w osobnym katalogu claude (bez plików sesji).
function registryDir(name, tematy) {
  const dir = path.join(tmp, name);
  fs.mkdirSync(path.join(dir, 'stan-repo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'stan-repo', 'tematy.json'), JSON.stringify({ tematy }));
  return dir;
}
// Podgląd net.connect: kto i z jakim hostem się łączy (moduł woła net.connect z tego samego obiektu node:net).
function spyConnect(fake = null) {
  const orig = net.connect;
  const hosts = [];
  net.connect = (opts, ...rest) => {
    hosts.push(opts?.host);
    return fake ? fake(opts) : orig.call(net, opts, ...rest);
  };
  return { hosts, restore: () => { net.connect = orig; } };
}

test('stany gałęzi, worktree, sesje, projekty i ostrzeżenia', async () => {
  const indexes = [path.join(work, '.git', 'index'), path.join(work, '.git', 'worktrees', 'wt-8086', 'index')];
  const before = indexes.map(indexStat);
  const res = await make().get();
  assert.deepEqual(indexes.map(indexStat), before, 'git nie może zapisać indeksu');
  assert.equal(res.gitError, null);

  assert.equal(res.registry.found, true);
  assert.equal(res.registry.draft, true);
  assert.equal(res.registry.error, null);
  assert.equal(res.registry.wipLimit, 3);
  assert.deepEqual(res.summary, { inProgress: 4, waitingYou: 2, waitingOthers: 1, parked: 2, done: 1, warnings: res.warnings.length });
  assert.deepEqual(res.topics.map((t) => t.id), ['glowny', 'stos', 'stary', 'czwarty', 'dziwny', 'pomysl', 'pomysl-2', 'zgadnij', 'poza', 'folder']);

  const top = Object.fromEntries(res.topics.map((t) => [t.id, t]));
  const g = top.glowny;
  assert.equal(g.project, 'Test');
  assert.equal(g.color, '#123456');
  assert.equal(g.repo, work);
  assert.equal(g.error, null);
  assert.equal(g.stack, 'etap 3 → etap 4');
  assert.equal(g.startedAt, new Date(2026, 9, 18).getTime());
  assert.deepEqual(g.materials, [{ label: 'makieta', href: 'https://example.com/m', path: null }, { label: 'lokalny', href: null, path: 'file:///etc/passwd' }]);
  const st = Object.fromEntries(g.branches.map((b) => [b.name, b]));
  assert.deepEqual(g.branches.map((b) => [b.name, b.order, b.state]), [
    ['done', 0, 'merged'], ['pushed', 1, 'server'], ['agreed', 2, 'local-agreed'], ['unpushed', 3, 'unpushed'], ['brak-takiej', 4, 'missing'],
  ]);
  assert.equal(st.done.merged, true);
  assert.equal(st.pushed.upstream, 'origin/pushed');
  assert.deepEqual([st.pushed.ahead, st.pushed.behind, st.pushed.unpushed], [0, 0, 0]);
  assert.deepEqual(g.branches.map((b) => b.onRemote), [false, true, false, false, false]);
  assert.equal(st.pushed.tip, shaPushed.slice(0, st.pushed.tip.length));
  assert.deepEqual([st.agreed.local, st.agreed.unpushed, st.agreed.note], [true, 1, 'tylko lokalnie — umówione']);
  assert.deepEqual([st.unpushed.unpushed, st.unpushed.ahead, st.unpushed.upstream], [2, null, null]);
  assert.deepEqual([st['brak-takiej'].exists, st['brak-takiej'].tip, st['brak-takiej'].at], [false, null, null]);
  // Stan portu 8086 zależy od komputera (prawdziwy podgląd może działać): tu tylko kształt i zgodność z res.ports.
  const { portUp, portCheckedAt, ...wtRest } = g.worktree;
  assert.deepEqual(wtRest.dirty.list.map((e) => e.f).sort(), ['nowy.txt', 'plik-1.txt']);
  assert.equal(wtRest.dirty.more, 0);
  delete wtRest.dirty.list; delete wtRest.dirty.more;
  assert.deepEqual(wtRest, { path: wt, port: 8086, exists: true, branch: 'wt', detached: false, head: g.worktree.head, dirty: { files: 2, lastChangeAt: T2 } });
  assert.equal(typeof portUp, 'boolean');
  assert.deepEqual([portUp, portCheckedAt], [res.ports.up[8086], res.ports.checkedAt]);
  assert.deepEqual(Object.keys(res.ports.up).map(Number), [8086, 8089]);
  assert.equal(res.ports.method, process.platform === 'linux' ? 'proc' : 'connect');
  assert.ok(Math.abs(res.ports.checkedAt - Date.now()) < 60_000);
  assert.deepEqual(g.sessions.map((s) => s.id), ['s-wt']);
  assert.ok(g.lastActivityAt >= T2);
  assert.deepEqual(g.warnings.map((w) => w.kind), ['uncommitted', 'unpushed-unmarked']);
  assert.match(g.warnings[0].text, /^niezatwierdzone zmiany: 2 pliki, (dziś|wczoraj) \d{1,2}:\d{2}$/);
  assert.equal(g.warnings[0].path, wt);
  assert.equal(g.warnings[1].text, 'unpushed: 2 commity poza serwerem — wypchnij albo oznacz jako lokalną');
  assert.deepEqual([g.warnings[1].topic, g.warnings[1].repo, g.warnings[1].branch], ['glowny', work, 'unpushed']);

  // Umówiona jako lokalna, a na serwerze pod swoją nazwą: stan „server” przy local, ostrzeżenie local-pushed;
  // w kolejności scalania się nie liczy (stack-order dalej wskazuje stack-high).
  assert.deepEqual(top.stos.branches.map((b) => [b.name, b.state, b.unpushed, b.local, b.onRemote]),
    [['stack-low', 'in-other-server-branch', 0, false, false], ['stack-high', 'server', 0, false, true], ['razem', 'server', 0, true, true]]);
  assert.deepEqual(top.stos.warnings.map((w) => [w.kind, w.severity, w.text, w.branch]), [
    ['local-pushed', 'warn', 'razem: miała zostać tylko lokalnie, a jest na serwerze', 'razem'],
    ['stack-order', 'info', 'stack-high na serwerze przed scaleniem stack-low do master — scalać po kolei', 'stack-high'],
  ]);
  assert.deepEqual(top.stary.warnings.map((w) => [w.kind, w.text]), [['stale', 'bez ruchu od 10 dni']]);
  assert.deepEqual(top.czwarty.warnings, []);
  assert.deepEqual([top.dziwny.status, top.dziwny.statusRaw], ['w-pracy', 'w trakcie']);
  assert.deepEqual([top.pomysl.status, top['pomysl-2'].name], ['odlozony', 'Drugi pomysł']);
  assert.deepEqual([top.pomysl.repo, top.pomysl.error, top.pomysl.worktree, top.pomysl.branches], [null, null, null, []]);
  // Bez „repo” w rejestrze: jedyne repozytorium z gałęzią tematu.
  assert.deepEqual([top.zgadnij.repo, top.zgadnij.branches[0].state], [work, 'server']);
  // Ścieżka spoza dozwolonych korzeni: błąd tematu, żadnego gita w /etc.
  assert.equal(top.poza.error, 'nie znaleziono repozytorium git: /etc');
  assert.deepEqual(top.poza.branches.map((b) => [b.state, b.exists]), [[null, false]]);
  // Worktree tematu to zwykły folder: bez gita, ale z sesjami w nim.
  assert.deepEqual(top.folder.worktree, { path: notes, port: null, portUp: null, portCheckedAt: null, exists: true, branch: null, detached: false, head: null, dirty: null });
  assert.deepEqual([top.folder.repo, top.folder.error, top.folder.sessions.map((s) => s.id)], [null, null, ['s-notes']]);

  // Projekty: repozytorium z checkoutami, repozytorium bez zdalnego (z pliku sesji) i folder bez gita.
  assert.deepEqual(res.projects.map((p) => p.name), ['Test', 'inne-repo', 'notatki']);
  const repo = res.projects[0].repos[0];
  assert.deepEqual([repo.root, repo.commonDir, repo.mainBranch, repo.remote, repo.branchCount, repo.error, repo.lastFetchAt],
    [work, path.join(work, '.git'), 'master', 'origin', 11, null, FETCH]);
  const co = Object.fromEntries(repo.checkouts.map((c) => [c.path, c]));
  assert.equal(repo.checkouts[0].path, work);
  assert.deepEqual(Object.keys(co).sort(), [flow, work, wt].sort());
  assert.deepEqual([co[work].main, co[work].branch, co[work].state, co[work].dirty, co[work].port, co[work].local, co[work].onRemote],
    [true, 'master', 'server', null, null, false, true]);
  assert.deepEqual([co[work].portUp, co[work].portCheckedAt], [null, null], 'bez portu: nie sprawdzono');
  assert.deepEqual([co[wt].portUp, co[flow].portUp], [res.ports.up[8086], res.ports.up[8089]]);
  assert.deepEqual(co[work].sessions.map((s) => s.id), ['s-main']);
  assert.deepEqual([co[flow].detached, co[flow].branch, co[flow].head, co[flow].state, co[flow].unpushed, co[flow].port, co[flow].topic],
    [true, null, shaPushed.slice(0, 7), 'in-other-server-branch', 0, 8089, null]);
  assert.equal(co[flow].dirty.list.length, 1);
  delete co[flow].dirty.list; delete co[flow].dirty.more;
  assert.deepEqual(co[flow].dirty, { files: 1, lastChangeAt: T3 });
  assert.deepEqual(co[flow].sessions.map((s) => [s.id, s.status, s.alert]), [['s-flow', 'waiting', true]]); // najdłuższy prefiks
  assert.deepEqual([co[wt].branch, co[wt].state, co[wt].topic, co[wt].port, co[wt].dirty.files], ['wt', 'server', 'glowny', 8086, 2]);
  assert.deepEqual(co[wt].sessions.map((s) => s.id), ['s-wt']);
  assert.deepEqual(repo.orphans.map((o) => [o.name, o.unpushed]), [['orphan', 1]]);

  const bare = res.projects[1].repos[0];
  assert.deepEqual([bare.root, bare.remote, bare.mainBranch, bare.orphans], [other, null, null, []]);
  assert.deepEqual([bare.checkouts[0].branch, bare.checkouts[0].state, bare.checkouts[0].unpushed], ['main', 'local-agreed', null]);
  // Folder bez gita: bez wzorca produktu etykieta to cała ścieżka (spoza $HOME — bez „~”).
  assert.deepEqual(res.projects[2].folders, [{ path: notes, label: notes, sessions: [snapshot.agents[3]].map(({ id, title, status, alert, cwd, branch }) => ({ id, title, status, alert, cwd, branch })) }]);
  assert.ok(!JSON.stringify(res).includes(ancient), 'plik sesji sprzed 14 dni nie wskazuje repozytorium');

  // Ostrzeżenia całości: limit, tematy po kolei, niezatwierdzone zmiany spoza tematów, osierocone gałęzie;
  // tematowe takie same jak w tematach.
  assert.deepEqual(res.warnings.map((w) => [w.kind, w.topic]), [
    ['wip-limit', null], ['uncommitted', 'glowny'], ['unpushed-unmarked', 'glowny'], ['local-pushed', 'stos'], ['stack-order', 'stos'],
    ['stale', 'stary'], ['uncommitted', null], ['orphans', null],
  ]);
  assert.equal(res.warnings[0].text, '4 tematy w pracy, a limit to 3 — który odkładamy?');
  assert.match(res.warnings[6].text, /^niezatwierdzone zmiany w flow\[8089\]: 1 plik, (dziś|wczoraj) \d{1,2}:\d{2}$/);
  assert.deepEqual([res.warnings[6].repo, res.warnings[6].path], [work, flow]);
  assert.deepEqual(res.warnings[7], { kind: 'orphans', severity: 'warn', text: '1 gałąź z commitami poza serwerem nie należy do żadnego tematu', topic: null, repo: work, path: null });
  assert.deepEqual(res.warnings.filter((w) => w.topic === 'glowny'), g.warnings);

  // Tylko polecenia do odczytu, zawsze --no-optional-locks -C <katalog testu>, środowisko bez blokad i pytań.
  const log = calls();
  assert.ok(log.length > 10);
  for (const [env, ...args] of log) {
    assert.equal(env, 'OPT=0 PROMPT=0 LC=C');
    assert.deepEqual(args.slice(0, 4), ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-C']);
    assert.ok(path.isAbsolute(args[4]) && args[4].startsWith(tmp + path.sep), args[4]);
    assert.ok(['rev-parse', 'for-each-ref', 'rev-list', 'status', 'log', 'config'].includes(args[5]), args.join(' '));
    if (args[5] === 'status') assert.ok(args.includes('--porcelain=v2'));
    if (args[5] === 'config') assert.ok(['user.email', 'user.name'].includes(args[6]) && args.length === 7, 'config tylko do odczytu');
  }
  assert.ok(!log.some((a) => a.includes('/etc')));
  assert.equal(log.filter(([, ...args]) => args[5] === 'status').length, 4, 'status dla 3 checkoutów work i 1 inne-repo');
});

test('pamięć 20 s i jedno liczenie naraz', async () => {
  const t = make();
  const [a, b] = await Promise.all([t.get(), t.get()]);
  assert.equal(a, b);
  const n = calls().length;
  assert.equal(await t.get(), a);
  assert.equal(calls().length, n, 'z pamięci bez gita');
});

test('brak rejestru: found=false i ostrzeżenie registry', async () => {
  const dir = path.join(tmp, 'claude-bez-rejestru');
  fs.mkdirSync(dir);
  const res = await make({ claudeDir: dir }).get();
  assert.deepEqual([res.registry.found, res.registry.error, res.topics], [false, null, []]);
  assert.deepEqual(res.warnings[0], { kind: 'registry', severity: 'warn', text: `brak rejestru tematów (${path.join(dir, 'stan-repo', 'tematy.json')})`, topic: null, repo: null, path: null });
  assert.ok(res.projects.some((p) => p.repos.some((r) => r.root === work)), 'repozytoria z sesji i tak są');
});

test('zepsuty rejestr: error bez cytatu z pliku', async () => {
  const dir = path.join(tmp, 'claude-zepsuty');
  fs.mkdirSync(path.join(dir, 'stan-repo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'stan-repo', 'tematy.json'), '{"tematy": [{"id": "x", "notatka": "tajne-haslo-123" ]}');
  const res = await make({ claudeDir: dir }).get();
  assert.equal(res.registry.found, true);
  assert.match(res.registry.error, /^zepsuty JSON/);
  assert.ok(!JSON.stringify(res).includes('tajne-haslo'));
  assert.equal(res.warnings[0].kind, 'registry');
  assert.deepEqual(res.topics, []);
});

test('rejestr z BOM (zapis z edytora) czyta się normalnie', async () => {
  const dir = path.join(tmp, 'claude-bom');
  fs.mkdirSync(path.join(dir, 'stan-repo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'stan-repo', 'tematy.json'), `﻿${JSON.stringify({ tematy: [{ id: 'bom', status: 'odlozony' }] })}`);
  const res = await make({ claudeDir: dir }).get();
  assert.deepEqual([res.registry.error, res.topics.map((t) => t.id)], [null, ['bom']]);
});

test('chwilowy błąd rev-parse (sygnał, limit czasu) nie chowa repozytorium na 5 minut', async () => {
  // Git, który raz pada (kill -9) na rev-parse w głównym katalogu; potem działa normalnie.
  const mark = path.join(tmp, 'zabity-raz');
  const bin = path.join(tmp, 'git-zabity-raz');
  fs.writeFileSync(bin, `#!/bin/sh
prev=''; dir=''; cmd=''
for a in "$@"; do
  if [ "$prev" = '-C' ]; then dir="$a"; elif [ -n "$dir" ] && [ -z "$cmd" ]; then cmd="$a"; fi
  prev="$a"
done
if [ "$cmd" = 'rev-parse' ] && [ "$dir" = '${work}' ] && [ ! -e '${mark}' ]; then : > '${mark}'; kill -9 $$; fi
exec git "$@"
`, { mode: 0o755 });
  const realNow = Date.now;
  try {
    const t = make({ gitBin: bin });
    const a = await t.get();
    assert.ok(fs.existsSync(mark), 'rev-parse padł raz');
    assert.equal(a.topics.find((x) => x.id === 'glowny').error, `nie znaleziono repozytorium git: ${work}`);
    Date.now = () => realNow() + 21_000; // po pamięci odpowiedzi (20 s), długo przed końcem pamięci rev-parse (5 min)
    const b = await t.get();
    assert.notEqual(b, a, 'odpowiedź policzona od nowa');
    assert.equal(b.topics.find((x) => x.id === 'glowny').error, null);
  } finally {
    Date.now = realNow;
  }
});

test('„repo” bez gita: repozytorium z „worktree”, błąd ścieżki zostaje', async () => {
  const dir = path.join(tmp, 'claude-zly-repo');
  fs.mkdirSync(path.join(dir, 'stan-repo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'stan-repo', 'tematy.json'), JSON.stringify({
    tematy: [{ id: 'zly-repo', status: 'w-pracy', repo: notes, worktree: wt, galezie: [{ nazwa: 'wt' }] }],
  }));
  const [t] = (await make({ claudeDir: dir }).get()).topics;
  assert.deepEqual([t.repo, t.branches[0].state, t.worktree.branch], [work, 'server', 'wt']);
  assert.equal(t.error, `nie znaleziono repozytorium git: ${notes}`);
});

test('brak gita w PATH: czytelny błąd, bez wywrotki', async () => {
  const res = await make({ gitBin: path.join(tmp, 'brak', 'git') }).get();
  assert.equal(res.gitError, 'nie znaleziono programu git w PATH');
  assert.equal(res.topics.find((t) => t.id === 'glowny').error, `nie znaleziono repozytorium git: ${work}`);
  assert.ok(res.projects.every((p) => p.repos.length === 0));
  assert.equal(res.projects.flatMap((p) => p.folders).flatMap((f) => f.sessions).length, 4, 'sesje trafiają do folderów');
});

test('pomocnicze: status v2, port z nazwy, odmiana, status, JSON, czas', () => {
  const { parseStatus, portFromName, plural, normStatus, jsonError, whenText } = _test;
  const out = ['# branch.oid abc', '1 .M N... 100644 100644 100644 abc abc plik ze spacją.txt',
    '2 R. N... 100644 100644 100644 abc abc R100 nowa.txt', 'stara.txt',
    'u UU N... 100644 100644 100644 100644 a b c konflikt.txt', '? nowy/', '! ignorowany', ''].join('\0');
  assert.deepEqual(parseStatus(out), ['plik ze spacją.txt', 'nowa.txt', 'konflikt.txt', 'nowy/']);
  assert.deepEqual(['/x/pdf-pin-comments-8086', '/x/project-flow[8089]', '/x/harmonogramy-2.0', '/x/release-2024', '/x/a_9000', '/home/dev/shopflow']
    .map(portFromName), [8086, 8089, null, null, 9000, null]);
  assert.deepEqual([1, 2, 4, 5, 12, 14, 22, 25, 112].map((n) => plural(n, 'plik', 'pliki', 'plików')),
    ['plik', 'pliki', 'pliki', 'plików', 'plików', 'plików', 'pliki', 'plików', 'plików']);
  assert.deepEqual(['W pracy', 'odłożony', 'czeka na kogoś', 'Zakończony', 'czeka-na-ciebie', 'w trakcie', null].map(normStatus),
    ['w-pracy', 'odlozony', 'czeka-na-kogos', 'zakonczony', 'czeka-na-ciebie', null, null]);
  // Także długi plik, w którym V8 skraca kontekst („, ..."…"... is not valid JSON”), i znak „Unexpected token”.
  for (const bad of ['{"a": "sekret" }x', '{"a": "sekret",}', '{"sekret": 1 "b": 2}', 'sekret {}',
    '{"tematy": [{"notatka": "sekret bardzo dlugi tekst"}], "a": sekret-123 }', '{"a": Infinity, "b": "sekret"}']) {
    let msg = '';
    try { JSON.parse(bad); } catch (e) { msg = jsonError(e); }
    assert.match(msg, /^zepsuty JSON: /);
    assert.ok(!msg.includes('sekret'), msg);
  }
  const now = new Date(2026, 9, 20, 12, 0).getTime();
  assert.equal(whenText(new Date(2026, 9, 20, 9, 5).getTime(), now), 'dziś 9:05');
  assert.equal(whenText(new Date(2026, 9, 19, 18, 45).getTime(), now), 'wczoraj 18:45');
  assert.equal(whenText(new Date(2026, 9, 17, 18, 45).getTime(), now), '17.10 18:45');
  assert.equal(whenText(new Date(2025, 9, 17, 8, 0).getTime(), now), '17.10.2025 8:00');
});

test('porty: nasłuchujący → portUp true, zamknięty → false, bez portu → null (worktree tematów i checkouty)', async () => {
  const srv = await listen();
  const open = srv.address().port;
  const closed = await freePort();
  // Repozytorium z dwoma worktree: port pierwszego daje rejestr, drugiego — nazwa folderu.
  const repo = path.join(tmp, 'porty');
  git(tmp, ['init', '-q', '-b', 'main', repo]);
  commit(repo, 'p');
  git(repo, ['branch', 'a']);
  git(repo, ['branch', 'b']);
  const wtOpen = path.join(tmp, 'podglad-otwarty');
  const wtClosed = path.join(tmp, `podglad-${closed}`);
  addWorktree(repo, wtOpen, 'otwarty', 'ref: refs/heads/a');
  addWorktree(repo, wtClosed, 'zamkniety', 'ref: refs/heads/b');
  const dir = registryDir('claude-porty', [
    { id: 'otwarty', status: 'w-pracy', repo, worktree: wtOpen, port: open },
    { id: 'zamkniety', status: 'w-pracy', repo, worktree: wtClosed },
    { id: 'sam-port', status: 'czeka-na-ciebie', port: closed },
    { id: 'bez-portu', status: 'odlozony', worktree: notes },
  ]);
  try {
    for (const method of methods) {
      const spy = spyConnect();
      let res;
      try { res = await make({ claudeDir: dir, getSnapshot: () => null, portCheck: method }).get(); } finally { spy.restore(); }
      const at = res.ports.checkedAt;
      assert.ok(Number.isFinite(at) && Math.abs(at - Date.now()) < 60_000, method);
      assert.deepEqual(res.ports, { checkedAt: at, method, up: { [open]: true, [closed]: false } }, method);
      const wts = Object.fromEntries(res.topics.map((t) => [t.id, [t.worktree.port, t.worktree.portUp, t.worktree.portCheckedAt]]));
      assert.deepEqual(wts, { otwarty: [open, true, at], zamkniety: [closed, false, at], 'sam-port': [closed, false, at], 'bez-portu': [null, null, null] }, method);
      const cos = Object.fromEntries(res.projects.flatMap((p) => p.repos).flatMap((r) => r.checkouts).map((c) => [c.path, [c.port, c.portUp, c.portCheckedAt]]));
      assert.deepEqual(cos, { [repo]: [null, null, null], [wtOpen]: [open, true, at], [wtClosed]: [closed, false, at] }, method);
      // Linux: sam /proc, bez żadnego połączenia; próba łączy się wyłącznie z 127.0.0.1 i ::1.
      if (method === 'proc') assert.deepEqual(spy.hosts, [], 'bez łączenia się');
      else assert.deepEqual([...new Set(spy.hosts)].sort(), ['127.0.0.1', '::1']);
    }
  } finally {
    await close(srv);
  }
});

test('porty: config.json "topics": { "portCheck" } — „connect” także na Linuksie, nieznana wartość — domyślna, argument testów wygrywa', async () => {
  const srv = await listen();
  const open = srv.address().port;
  const dir = registryDir('claude-porty-config', [{ id: 'podglad', status: 'w-pracy', repo: work, port: open }]);
  const def = process.platform === 'linux' ? 'proc' : 'connect';
  const run = async (topicsCfg, over = {}) => {
    const spy = spyConnect();
    try {
      const res = await make({ claudeDir: dir, getSnapshot: () => null, config: { ...config, topics: { ...config.topics, ...topicsCfg } }, ...over }).get();
      return { method: res.ports.method, up: res.ports.up[open], hosts: [...new Set(spy.hosts)].sort() };
    } finally { spy.restore(); }
  };
  try {
    assert.deepEqual(await run({ portCheck: 'connect' }), { method: 'connect', up: true, hosts: ['127.0.0.1', '::1'] });
    const d = await run({ portCheck: 'nmap' });
    assert.deepEqual([d.method, d.up], [def, true], 'nieznana wartość: metoda domyślna');
    if (def === 'proc') {
      assert.deepEqual(d.hosts, [], 'domyślnie na Linuksie bez łączenia się');
      assert.equal((await run({ portCheck: 'connect' }, { portCheck: 'proc' })).method, 'proc', 'argument (testy) wygrywa z config.json');
    }
  } finally {
    await close(srv);
  }
});

test('porty: stan świeższy niż odpowiedź (5 s zamiast 20 s), bez gita — port wstaje i pada', async () => {
  const p = await freePort();
  const dir = registryDir('claude-porty-czas', [{ id: 'podglad', status: 'w-pracy', repo: work, port: p }]);
  const realNow = Date.now;
  let srv = null;
  try {
    const t = make({ claudeDir: dir, getSnapshot: () => null });
    const state = (r) => [r.topics[0].worktree.portUp, r.ports.up[p]];
    const a = await t.get();
    const [at0, checked0] = [a.at, a.ports.checkedAt];
    assert.deepEqual(state(a), [false, false]);
    const n = calls().length;
    srv = await listen(p); // podgląd wstaje
    assert.deepEqual(state(await t.get()), [false, false], 'w pamięci portów (5 s) stan jeszcze stary');
    Date.now = () => realNow() + 6_000;
    const b = await t.get();
    assert.equal(b, a, 'ta sama odpowiedź z pamięci (20 s)');
    assert.equal(b.at, at0);
    assert.deepEqual(state(b), [true, true], 'po 5 s nowy stan portu');
    assert.ok(b.ports.checkedAt >= checked0 + 6_000);
    assert.equal(b.topics[0].worktree.portCheckedAt, b.ports.checkedAt);
    await close(srv); // podgląd pada
    srv = null;
    Date.now = () => realNow() + 12_000;
    assert.deepEqual(state(await t.get()), [false, false]);
    assert.equal(calls().length, n, 'stan portów bez gita');
  } finally {
    Date.now = realNow;
    if (srv) await close(srv);
  }
});

test('porty: /proc/net/tcp{,6} — LISTEN na adresach localhost; bez /proc próbne połączenie', async () => {
  const { parseProcNet, checkPorts } = _test;
  const head = '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode';
  const row = (i, addr, port, st) => `  ${i}: ${addr}:${port.toString(16).toUpperCase().padStart(4, '0')} ${'0'.repeat(addr.length)}:0000 ${st} `
    + `00000000:00000000 00:00000000 00000000  1000        0 ${4000 + i} 1 0000000000000000 100 0 0 10 0`;
  const z = '00000000';
  const sorted = (s) => [...s].sort((a, b) => a - b);
  // x86 (little endian): słowa adresu mają odwróconą kolejność bajtów — 127.0.0.1 to 0100007F.
  assert.deepEqual(sorted(parseProcNet([head,
    row(0, '0100007F', 8086, '0A'), // 127.0.0.1
    row(1, z, 8087, '0A'), // 0.0.0.0
    row(2, '3600007F', 8088, '0A'), // 127.0.0.54 — to nie localhost
    row(3, '0501A8C0', 8089, '0A'), // 192.168.1.5 — sieć lokalna
    row(4, '0100007F', 8090, '01'), // połączenie, nie nasłuch
  ].join('\n'), true)), [8086, 8087]);
  assert.deepEqual(sorted(parseProcNet([head,
    row(0, `${z}${z}${z}01000000`, 8091, '0A'), // ::1
    row(1, `${z}${z}${z}${z}`, 8092, '0A'), // ::
    row(2, `${z}${z}FFFF00000100007F`, 8093, '0A'), // ::ffff:127.0.0.1
    row(3, `000080FE${z}${z}01000000`, 8094, '0A'), // fe80::1
    row(4, `B80D0120${z}${z}01000000`, 8095, '0A'), // 2001:db8::1
    row(5, `${z}${z}${z}01000000`, 8096, '06'), // TIME_WAIT
  ].join('\n'), true)), [8091, 8092, 8093]);
  // Big endian: adres w porządku sieciowym.
  assert.deepEqual(sorted(parseProcNet([head, row(0, '7F000001', 8086, '0A'), row(1, '0100007F', 8087, '0A'),
    row(2, `${z}${z}${z}00000001`, 8091, '0A'), row(3, `${z}${z}0000FFFF7F000001`, 8093, '0A')].join('\n'), false)), [8086, 8091, 8093]);
  assert.deepEqual(sorted(parseProcNet('', true)), []);

  const srv = await listen();
  const open = srv.address().port;
  const closed = await freePort();
  try {
    if (process.platform === 'linux') {
      const r = await checkPorts([open, closed], 'proc');
      assert.deepEqual([r.method, r.up.get(open), r.up.get(closed)], ['proc', true, false]);
    }
    // Bez /proc (np. kontener z ukrytym /proc/net): próbne połączenie.
    const r = await checkPorts([open, closed], 'proc', ['/nie/ma/tcp', '/nie/ma/tcp6']);
    assert.deepEqual([r.method, r.up.get(open), r.up.get(closed)], ['connect', true, false]);
  } finally {
    await close(srv);
  }
  // Nasłuch tylko na ::1 też się liczy (o ile komputer ma IPv6).
  const srv6 = await listen(0, '::1').catch(() => null);
  if (srv6) {
    const p6 = srv6.address().port;
    try {
      for (const m of methods) assert.equal((await checkPorts([p6], m)).up.get(p6), true, m);
    } finally {
      await close(srv6);
    }
  }
});

test('porty: próbne połączenie — odmowa i cisza przez 150 ms to false, inny błąd null, wystarczy jeden adres', async () => {
  const { checkPorts } = _test;
  class FakeSock extends EventEmitter {
    destroy() { this.destroyed = true; }
  }
  const socks = [];
  // Według portu: [127.0.0.1, ::1]. 1 — odmowa, 2 — cisza (limit czasu), 3 — EPERM, 4 — przyjmuje tylko ::1,
  // 5 — odmowa i brak IPv6.
  const plan = { 1: ['ECONNREFUSED', 'ECONNREFUSED'], 2: [null, null], 3: ['EPERM', 'EPERM'], 4: ['ECONNREFUSED', 'connect'], 5: ['ECONNREFUSED', 'EADDRNOTAVAIL'] };
  const spy = spyConnect((opts) => {
    const s = new FakeSock();
    socks.push(s);
    const what = plan[opts.port][opts.host === '::1' ? 1 : 0];
    if (what === 'connect') setImmediate(() => s.emit('connect'));
    else if (what) setImmediate(() => s.emit('error', Object.assign(new Error(what), { code: what })));
    return s;
  });
  const t0 = Date.now();
  let r;
  try { r = await checkPorts([1, 2, 3, 4, 5], 'connect'); } finally { spy.restore(); }
  const ms = Date.now() - t0;
  assert.equal(r.method, 'connect');
  assert.deepEqual([...r.up].sort((a, b) => a[0] - b[0]), [[1, false], [2, false], [3, null], [4, true], [5, false]]);
  assert.ok(ms >= 140 && ms < 1000, `limit czasu ok. 150 ms, było ${ms} ms`);
  assert.ok(socks.length === 10 && socks.every((s) => s.destroyed), 'każde gniazdo zamknięte');
  assert.deepEqual([...new Set(spy.hosts)].sort(), ['127.0.0.1', '::1']);
});

test('cel (goal), powiązanie z ClickUpem i akcje panelu (update-topic, handover-merge, close-topic, close-worktree)', async () => {
  const dir = registryDir('reg-actions', [
    {
      id: 't-cu',
      nazwa: 'Płatności ClickUp',
      projekt: 'ShopFlow',
      repo: work,
      status: 'w-pracy',
      cel: 'Wdrożyć nowy widok płatności i zmergować do mastera.',
      galezie: [{ nazwa: 'done' }],
      materialy: [{ opis: 'Task w ClickUp', adres: 'https://app.clickup.com/t/869abc123' }],
    },
    {
      id: 't-wt',
      nazwa: 'Temat z worktree do zamknięcia',
      projekt: 'Blog · Newsletter',
      repo: work,
      status: 'w-pracy',
      galezie: [{ nazwa: 'done' }, { nazwa: 'fresh-from-master' }],
    },
  ]);
  const cleanWt = path.join(tmp, 'wt-clean-8099');
  addWorktree(work, cleanWt, 'wt-clean-8099', 'ref: refs/heads/done');
  // Gałąź świeżo odbita z mastera (0 własnych commitów) — nie poszła do mastera, tylko ma commity z mastera:
  git(work, ['branch', 'fresh-from-master', 'master']);

  const tp = make({ claudeDir: dir, gitBin: 'git', getSnapshot: () => ({ at: Date.now(), agents: [] }) });
  let res = await tp.get();
  const tCu = res.topics.find((x) => x.id === 't-cu');
  const tWt = res.topics.find((x) => x.id === 't-wt');
  assert.deepEqual(tWt.branches.map((b) => [b.name, b.state, b.merged]), [
    ['done', 'merged', true],
    ['fresh-from-master', 'base', false],
  ]);
  assert.equal(tCu.goal, 'Wdrożyć nowy widok płatności i zmergować do mastera.');
  assert.deepEqual(tCu.clickup, {
    id: 'CU-869abc123',
    url: 'https://app.clickup.com/t/869abc123',
    status: null,
    label: 'Task w ClickUp',
  });

  // 1. Przekazanie do merge (handover-merge) aktualizuje status, czekaNa i ClickUp
  const rMerge = await tp.act({
    action: 'handover-merge',
    id: 't-cu',
    who: 'reviewer',
    clickupInput: 'CU-869abc123',
    clickupStatus: 'do merge',
    note: 'Przekazane do merge po QA',
  });
  const afterMerge = rMerge.topics.topics.find((x) => x.id === 't-cu');
  assert.equal(afterMerge.status, 'czeka-na-kogos');
  assert.equal(afterMerge.who, 'reviewer');
  assert.equal(afterMerge.clickup.status, 'do merge');
  assert.match(afterMerge.note, /Przekazane do merge po QA/);

  // 2. Aktualizacja celu i projektu (update-topic)
  const rEdit = await tp.act({
    action: 'update-topic',
    id: 't-cu',
    goal: 'Zmergowane i sprawdzone na produkcji.',
    project: 'Blog · Agenci',
  });
  const afterEdit = rEdit.topics.topics.find((x) => x.id === 't-cu');
  assert.equal(afterEdit.goal, 'Zmergowane i sprawdzone na produkcji.');
  assert.equal(afterEdit.project, 'Blog · Agenci');

  // 3. Zamknięcie tematu (close-topic)
  const rClose = await tp.act({
    action: 'close-topic',
    id: 't-cu',
    note: 'Już na produkcji',
  });
  const afterClose = rClose.topics.topics.find((x) => x.id === 't-cu');
  assert.equal(afterClose.status, 'zakonczony');
  assert.equal(afterClose.clickup.status, 'zamknięty');
  assert.match(afterClose.note, /Już na produkcji/);

  // 4. Odmowa usunięcia worktree z niezatwierdzonymi zmianami (wt-8086) i głównego katalogu (work)
  await assert.rejects(() => tp.act({ action: 'close-worktree', path: work }), /główny katalog/);
  await assert.rejects(() => tp.act({ action: 'close-worktree', path: wt }), /niezatwierdzone zmiany/);

  // 5. Bezpieczne zamknięcie czystego, scalonego worktree (cleanWt) z zapisem stanu dla potomnych
  const rWt = await tp.act({
    action: 'close-worktree',
    path: cleanWt,
    topicId: 't-wt',
    closeTopic: true,
    note: 'Wdrożone na produkcję',
  });
  assert.equal(fs.existsSync(cleanWt), false, 'katalog worktree powinien zostać usunięty');
  const afterWt = rWt.topics.topics.find((x) => x.id === 't-wt');
  assert.equal(afterWt.status, 'zakonczony');
  assert.match(afterWt.note, /Posprzątano worktree wt-clean-8099/);
  assert.match(afterWt.note, /Wdrożone na produkcję/);

  // 6. Wymuszone zamknięcie worktree z niezatwierdzonymi zmianami (force: true)
  const rForce = await tp.act({
    action: 'close-worktree',
    path: wt,
    force: true,
  });
  assert.equal(fs.existsSync(wt), false, 'katalog brudnego worktree powinien zostać usunięty przy force: true');

  // 7. Archiwizacja tematu (archive-topic), cofnięcie (unarchive-topic) oraz masowa archiwizacja (archive-all-closed)
  const rArch = await tp.act({ action: 'archive-topic', id: 't-wt' });
  const afterArch = rArch.topics.topics.find((x) => x.id === 't-wt');
  assert.equal(afterArch.archived, true);
  assert.ok(afterArch.archivedAt > 0);

  const rUnarch = await tp.act({ action: 'unarchive-topic', id: 't-wt' });
  const afterUnarch = rUnarch.topics.topics.find((x) => x.id === 't-wt');
  assert.equal(afterUnarch.archived, false);

  const rArchAll = await tp.act({ action: 'archive-all-closed' });
  assert.ok(rArchAll.count >= 1);
  const afterArchAll = rArchAll.topics.topics.find((x) => x.id === 't-wt');
  assert.equal(afterArchAll.archived, true);

  // 8. Usunięcie tematu z rejestru (delete-topic)
  const rDel = await tp.act({
    action: 'delete-topic',
    id: 't-cu',
  });
  assert.equal(rDel.topics.topics.some((x) => x.id === 't-cu'), false, 'temat t-cu powinien zniknąć z rejestru');
});

test('auto-resume: odłożony temat automatycznie wraca do w-pracy, gdy w jego katalogu pojawi się aktywna sesja', async () => {
  const dir = registryDir('reg-autoresume', [
    {
      id: 't-parked',
      nazwa: 'Odłożony temat',
      repo: work,
      status: 'odlozony',
      galezie: [{ nazwa: 'master' }],
    },
  ]);
  // 1. Bez sesji: temat ma status 'odlozony'
  let tp = make({ claudeDir: dir, gitBin: 'git', getSnapshot: () => ({ at: Date.now(), agents: [] }) });
  let t = (await tp.get()).topics.find((x) => x.id === 't-parked');
  assert.equal(t.status, 'odlozony');

  // 2. Aktywna sesja w katalogu tematu: auto-resume do 'w-pracy'
  tp = make({
    claudeDir: dir,
    gitBin: 'git',
    getSnapshot: () => ({
      at: Date.now(),
      agents: [{ id: 'sess-1', kind: 'session', cwd: work, status: 'tool', name: 'Claude' }],
    }),
  });
  t = (await tp.get()).topics.find((x) => x.id === 't-parked');
  assert.equal(t.status, 'w-pracy');
});

test('finish-main-branch: główny katalog na scalonej gałęzi wraca na master, usuwa gałąź i zamyka temat', async () => {
  const srv = path.join(tmp, 'fin-serwer.git');
  const repo = path.join(tmp, 'fin-repo');
  git(tmp, ['init', '-q', '--bare', '-b', 'master', srv]);
  git(tmp, ['init', '-q', '-b', 'master', repo]);
  git(repo, ['remote', 'add', 'origin', srv]);
  commit(repo, 'start', Date.now() - 2 * DAY);
  git(repo, ['push', '-q', 'origin', 'master']);
  git(repo, ['remote', 'set-head', 'origin', 'master']);
  // Gałąź feature scalona do mastera na serwerze (ktoś inny ją wydał), a lokalny master został w tyle.
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, 'praca');
  git(repo, ['push', '-q', 'origin', 'feature:master']);
  git(repo, ['fetch', '-q', 'origin']);
  // Druga gałąź z własnym commitem, którego nie ma na serwerze: tej nie wolno zamknąć.
  git(repo, ['branch', 'wlasna', 'feature']);
  const dir = registryDir('reg-finish', [
    { id: 't-fin', nazwa: 'Feature', repo, status: 'czeka-na-kogos', galezie: [{ nazwa: 'feature' }] },
  ]);
  const tp = make({ claudeDir: dir, gitBin: 'git', getSnapshot: () => ({ at: Date.now(), agents: [] }) });

  // Niezatwierdzone zmiany: odmowa, nic się nie zmienia.
  fs.writeFileSync(path.join(repo, 'brudny.txt'), 'x\n');
  await assert.rejects(() => tp.act({ action: 'finish-main-branch', path: repo }), /niezatwierdzone zmiany/);
  fs.rmSync(path.join(repo, 'brudny.txt'));
  assert.equal(git(repo, ['branch', '--show-current']), 'feature');

  // Gałąź z commitem spoza mastera: odmowa.
  git(repo, ['checkout', '-q', 'wlasna']);
  commit(repo, 'tylko lokalnie');
  await assert.rejects(() => tp.act({ action: 'finish-main-branch', path: repo }), /commity, których nie ma/);
  git(repo, ['checkout', '-q', 'feature']);

  const r = await tp.act({ action: 'finish-main-branch', path: repo, note: 'Wydane' });
  assert.equal(git(repo, ['branch', '--show-current']), 'master');
  assert.equal(git(repo, ['rev-parse', 'master']), git(repo, ['rev-parse', 'origin/master']), 'lokalny master dogonił serwer');
  assert.equal(git(repo, ['branch', '--list', 'feature']), '', 'scalona gałąź usunięta');
  assert.match(r.info, /usunięto lokalną gałąź feature/);
  const t = r.topics.topics.find((x) => x.id === 't-fin');
  assert.equal(t.status, 'zakonczony');
  assert.match(t.note, /Gałąź feature jest w master/);
  assert.match(t.note, /Wydane/);

  // Już na masterze: jasna odmowa.
  await assert.rejects(() => tp.act({ action: 'finish-main-branch', path: repo }), /już stoi na master/);
});
