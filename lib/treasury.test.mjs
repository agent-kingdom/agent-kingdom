// Skarbiec: plan limits (Claude via the skarbnik file, Codex rollouts), per-session spend and the skarbnik install.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Treasury, SpendLedger, claudeLimits, codexLimits, toMs, usageWeight, ownerOf, installSkarbnik, uninstallSkarbnik, skarbnikInstalled,
} from './treasury.mjs';

const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'skarbiec-')));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const SKARBNIK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'skarbnik.mjs');
const HOUR = 3600_000;

const asst = (id, ts, usage, model = 'claude-opus-5-5') => JSON.stringify({
  type: 'assistant', timestamp: new Date(ts).toISOString(), message: { id, model, usage, content: [{ type: 'text', text: 'x' }] },
});

test('limity: Claude z pliku skarbnika, Codex z rollout; po odnowieniu okno jest pełne', () => {
  const now = Date.UTC(2026, 10, 6, 12);
  assert.equal(toMs(1794401809), 1794401809000);
  assert.equal(toMs('2026-11-06T13:00:00Z'), Date.UTC(2026, 10, 6, 13));
  const c = claudeLimits({ at: now - 1000, rate_limits: {
    five_hour: { used_percentage: 30, resets_at: (now + HOUR) / 1000 },
    seven_day: { used_percentage: 62.4, resets_at: new Date(now - 1).toISOString() }, // już odnowione
  } }, now);
  assert.deepEqual(c.windows, [{ key: '5h', left: 70, resetsAt: now + HOUR }, { key: 'week', left: 100, resetsAt: null, afterReset: true }]);
  assert.equal(claudeLimits({ at: now }, now), null);
  const x = codexLimits({ primary: { used_percent: 3, window_minutes: 10080, resets_at: (now + 5 * 24 * HOUR) / 1000 },
    secondary: { used_percent: 40, window_minutes: 300, resets_at: (now + HOUR) / 1000 }, plan_type: 'team',
    credits: { has_credits: false, unlimited: false, balance: null } }, now, now);
  assert.deepEqual(x.windows.map((w) => [w.key, w.left]), [['5h', 60], ['week', 97]]);
  assert.equal(x.plan, 'team');
  assert.equal(x.credits, null);
});

test('wydatki: jedna pozycja na wiadomość, tylko ostatnie 5 h, pomocnicy liczą się do sesji', async () => {
  const now = Date.now();
  const proj = path.join(tmp, 'claude', 'projects', '-repo');
  fs.mkdirSync(path.join(proj, 'sesja-a', 'subagents', 'workflows', 'wf_1'), { recursive: true });
  const u = { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 1000, cache_creation_input_tokens: 0 };
  fs.writeFileSync(path.join(proj, 'sesja-a.jsonl'), [
    asst('m-old', now - 6 * HOUR, u), // poza oknem
    asst('m1', now - HOUR, u), asst('m1', now - HOUR, u), // ta sama wiadomość dwa razy (dwa bloki treści)
    '{"type":"user","message":{"content":"hej"}}',
  ].join('\n') + '\n');
  fs.writeFileSync(path.join(proj, 'sesja-a', 'subagents', 'workflows', 'wf_1', 'agent-x.jsonl'), `${asst('m2', now - HOUR, u, 'claude-haiku-5-5')}\n`);
  fs.writeFileSync(path.join(proj, 'sesja-b.jsonl'), `${asst('m3', now - 2 * HOUR, u, 'claude-sonnet-5-5')}\n`);
  assert.equal(ownerOf(path.dirname(proj), path.join(proj, 'sesja-a', 'subagents', 'agent-1.jsonl')), 'sesja-a');
  const w = usageWeight(u, 'claude-opus-5-5');
  assert.equal(w, (100 + 0.1 * 1000 + 5 * 10) * 5);
  const led = new SpendLedger({ projectsDir: path.dirname(proj) });
  let r = await led.poll(now);
  assert.equal(r.bySession.get('sesja-a').w, w + usageWeight(u, 'haiku'));
  assert.equal(r.bySession.get('sesja-a').tokens, 2 * 1110);
  assert.equal(r.bySession.get('sesja-b').w, usageWeight(u, 'sonnet'));
  // Dopisana nowa wiadomość: czytamy tylko nowe bajty.
  fs.appendFileSync(path.join(proj, 'sesja-b.jsonl'), `${asst('m4', now - 60_000, u, 'claude-sonnet-5-5')}\n`);
  r = await led.poll(now);
  assert.equal(r.bySession.get('sesja-b').w, 2 * usageWeight(u, 'sonnet'));
  // Po 5 h od wiadomości z sesji-b zostaje tylko ostatnia.
  r = await led.poll(now - 2 * HOUR + 5 * HOUR + 1000);
  assert.equal(r.bySession.get('sesja-b').w, usageWeight(u, 'sonnet'));

  // Treasury: procent okna 5 h = udział razy zużycie okna.
  const claudeDir = path.join(tmp, 'claude');
  fs.mkdirSync(path.join(claudeDir, 'agent-kingdom'), { recursive: true });
  fs.writeFileSync(path.join(claudeDir, 'agent-kingdom', 'limits.json'), JSON.stringify({ at: now, rate_limits: { five_hour: { used_percentage: 40, resets_at: (now + HOUR) / 1000 } } }));
  const t = new Treasury({ claudeDir, codexDir: path.join(tmp, 'brak-codex') });
  const v = await t.poll(now);
  const a = v.sessions['sesja-a'];
  assert.equal(a.pct5h, Math.round(a.share * 40 * 10) / 10);
  assert.equal(v.codex, null);
});

test('skarbnik: instalacja przed dotychczasowym paskiem stanu, zapis limitów, odinstalowanie przywraca pasek', () => {
  const claudeDir = path.join(tmp, 'claude-sl');
  fs.mkdirSync(claudeDir, { recursive: true });
  const prev = { type: 'command', command: 'echo MOJ-PASEK', padding: 1 };
  fs.writeFileSync(path.join(claudeDir, 'settings.json'), JSON.stringify({ model: 'opus', statusLine: prev }));
  assert.equal(skarbnikInstalled(claudeDir), false);
  assert.deepEqual(installSkarbnik(claudeDir, SKARBNIK), { ok: true, chained: true });
  const s = JSON.parse(fs.readFileSync(path.join(claudeDir, 'settings.json'), 'utf8'));
  assert.equal(s.model, 'opus', 'reszta ustawień zostaje');
  assert.match(s.statusLine.command, /skarbnik\.mjs/);
  assert.ok(fs.existsSync(path.join(claudeDir, 'settings.json.agent-kingdom.bak')));
  assert.equal(installSkarbnik(claudeDir, SKARBNIK).already, true);

  const input = JSON.stringify({ model: { display_name: 'Opus' }, rate_limits: { five_hour: { used_percentage: 12, resets_at: 1794401809 } } });
  const out = execFileSync('node', [SKARBNIK], { input, env: { ...process.env, CLAUDE_CONFIG_DIR: claudeDir }, encoding: 'utf8' });
  assert.equal(out.trim(), 'MOJ-PASEK', 'dotychczasowy pasek dalej się wyświetla');
  const saved = JSON.parse(fs.readFileSync(path.join(claudeDir, 'agent-kingdom', 'limits.json'), 'utf8'));
  assert.equal(saved.rate_limits.five_hour.used_percentage, 12);

  uninstallSkarbnik(claudeDir);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(claudeDir, 'settings.json'), 'utf8')).statusLine, prev);

  // Bez wcześniejszego paska: skarbnik pokazuje własną linijkę, odinstalowanie usuwa statusLine.
  const bare = path.join(tmp, 'claude-bare');
  fs.mkdirSync(bare, { recursive: true });
  installSkarbnik(bare, SKARBNIK);
  const own = execFileSync('node', [SKARBNIK], { input, env: { ...process.env, CLAUDE_CONFIG_DIR: bare }, encoding: 'utf8' });
  assert.match(own, /zostało: 5 h 88%/);
  uninstallSkarbnik(bare);
  assert.equal('statusLine' in JSON.parse(fs.readFileSync(path.join(bare, 'settings.json'), 'utf8')), false);

  // Zepsuty settings.json: odmowa zamiast nadpisania.
  const broken = path.join(tmp, 'claude-broken');
  fs.mkdirSync(broken, { recursive: true });
  fs.writeFileSync(path.join(broken, 'settings.json'), '{ to nie json');
  assert.throws(() => installSkarbnik(broken, SKARBNIK));
  assert.equal(fs.readFileSync(path.join(broken, 'settings.json'), 'utf8'), '{ to nie json');
});

test('Antigravity: limity modeli z bazy stanu, rodziny ze wspólną pulą łączone, brak bazy = brak paska', async () => {
  const { antigravityFromStatus, antigravityLimits, antigravityStateFile } = await import('./treasury.mjs');
  // Minimalny koder protobuf: varint, długość+bajty, float32.
  const varint = (n) => { const b = []; do { let x = n % 128; n = Math.floor(n / 128); if (n) x |= 128; b.push(x); } while (n); return Buffer.from(b); };
  const field = (f, wt, payload) => Buffer.concat([varint(f * 8 + wt), wt === 2 ? varint(payload.length) : Buffer.alloc(0), payload]);
  const str = (f, s) => field(f, 2, Buffer.from(s));
  const msg = (f, ...parts) => field(f, 2, Buffer.concat(parts));
  const f32 = (f, v) => { const b = Buffer.alloc(4); b.writeFloatLE(v); return field(f, 5, b); };
  const now = Date.UTC(2026, 10, 6, 19);
  const later = Math.floor((now + 2 * 86400_000) / 1000);
  const model = (name, frac, reset) => msg(1, str(1, name), msg(15, ...(frac == null ? [] : [f32(1, frac)]), msg(2, field(1, 0, varint(reset)))));
  const inner = Buffer.concat([
    msg(33, model('Gemini 3.8 Flash (High)', 0.75, later), model('Gemini 3.8 Flash (Low)', 1, later),
      model('Claude Opus 5.5 (High)', null, later), model('GPT-OSS 120B (Medium)', null, later)),
    msg(36, str(1, 'g1-pro-tier'), str(2, 'Google AI Pro')),
  ]);
  const value = Buffer.from(Buffer.concat([str(1, 'userStatusSentinelKey'), str(2, inner.toString('base64'))])).toString('base64');
  const st = antigravityFromStatus(value, now);
  assert.equal(st.plan, 'Google AI Pro');
  assert.deepEqual(st.families.map((f) => [f.label, f.left]), [['Gemini', 75], ['Claude · GPT-OSS', 0]]);
  assert.equal(st.families[1].resetsAt, later * 1000);
  // Po czasie odnowienia model jest znów pełny, nawet jeśli aplikacja tego jeszcze nie zapisała.
  assert.equal(antigravityFromStatus(value, later * 1000 + 1).families[0].left, 100);
  // Obecny układ: {1: {1: klucz, 2: {1: tekst base64}}}. Długość tekstu 8320–8447 daje bajt długości „A” (0x41),
  // który wyrażenie regularne doklejało do base64 — odczyt po polach musi to przetrwać (błąd z 15.11.2026).
  const pad = msg(99, Buffer.alloc(6100, 7));
  const b64 = Buffer.concat([inner, pad]).toString('base64');
  assert.ok(b64.length >= 8320 && b64.length < 8448, `długość ${b64.length}`);
  const nested = Buffer.from(msg(1, str(1, 'userStatusSentinelKey'), msg(2, str(1, b64)))).toString('base64');
  assert.equal(antigravityFromStatus(nested, now)?.plan, 'Google AI Pro');
  assert.equal(antigravityFromStatus('to nie jest stan', now), null);
  assert.equal(await antigravityLimits(path.join(tmp, 'brak.vscdb'), now), null);
  assert.match(antigravityStateFile('darwin', '/Users/a'), /Library\/Application Support\/Antigravity/);
  assert.match(antigravityStateFile('win32', 'C:\\Users\\a', { APPDATA: 'C:\\Users\\a\\AppData\\Roaming' }), /Antigravity/);
});

test('Claude na żywo: odczyt z zapytania /usage wygrywa ze starą pamięcią Claude Code, błąd i brak tokenu nic nie psują', async () => {
  const claudeDir = path.join(tmp, 'live-claude');
  fs.mkdirSync(path.join(claudeDir, 'projects'), { recursive: true });
  const now = Date.now();
  const globalFile = path.join(tmp, 'live-claude.json');
  fs.writeFileSync(globalFile, JSON.stringify({
    oauthAccount: { planDisplayName: 'Ultra' },
    cachedUsageUtilization: { fetchedAtMs: now - 10 * HOUR, utilization: { five_hour: null, seven_day: { utilization: 54, resets_at: new Date(now + 7 * HOUR).toISOString() } } },
  }));
  const calls = [];
  let answer = { status: 200, body: { five_hour: null, seven_day: { utilization: 66, resets_at: new Date(now + 7 * HOUR).toISOString() } } };
  const fetchImpl = async (url, opts) => {
    calls.push({ url, auth: opts.headers.Authorization });
    return { ok: answer.status === 200, status: answer.status, json: async () => answer.body };
  };
  const opts = { claudeDir, codexDir: path.join(tmp, 'brak-codex'), globalFile, antigravityFile: null, fetchImpl };

  // Bez pliku z tokenem: żadnego zapytania, zostaje odczyt z pamięci Claude Code.
  let t = new Treasury(opts);
  let l = await t.readLimits(now);
  assert.equal(calls.length, 0);
  assert.equal(l.claude.windows[0].left, 46);

  // Z ważnym tokenem: świeży odczyt, plan z konta.
  fs.writeFileSync(path.join(claudeDir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', expiresAt: now + HOUR } }));
  t = new Treasury(opts);
  l = await t.readLimits(now);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].auth, 'Bearer tok');
  assert.match(calls[0].url, /\/api\/oauth\/usage$/);
  assert.deepEqual([l.claude.windows[0].left, l.claude.plan, l.claude.source, l.claude.at], [34, 'Ultra', 'live', now]);

  // Kolejny odczyt przed upływem 15 min nie pyta ponownie; po błędzie zostaje ostatni dobry odczyt.
  await t.readLimits(now + 60_000);
  assert.equal(calls.length, 1);
  answer = { status: 429, body: {} };
  l = await t.readLimits(now + 16 * 60_000);
  assert.equal(calls.length, 2);
  assert.equal(l.claude.windows[0].left, 34);
  await t.readLimits(now + 40 * 60_000); // po błędzie dłuższa przerwa (30 min)
  assert.equal(calls.length, 2);

  // Wygasły token: nie pytamy (odświeżanie tokenu zostawiamy Claude Code).
  fs.writeFileSync(path.join(claudeDir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', expiresAt: now - 1 } }));
  t = new Treasury(opts);
  await t.readLimits(now);
  assert.equal(calls.length, 2);
});

test('Claude na żywo: stan odczytu w migawce, 429 czeka tyle, ile każe Retry-After, brak tokenu nazwany', async () => {
  const claudeDir = path.join(tmp, 'live-state');
  fs.mkdirSync(path.join(claudeDir, 'projects'), { recursive: true });
  const now = Date.now();
  const globalFile = path.join(tmp, 'live-state.json');
  fs.writeFileSync(globalFile, JSON.stringify({}));
  let answer = { status: 429, retry: '1200', body: {} };
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return { ok: answer.status === 200, status: answer.status, headers: { get: (h) => (h === 'retry-after' ? answer.retry : null) }, json: async () => answer.body };
  };
  const opts = { claudeDir, codexDir: path.join(tmp, 'brak-codex'), globalFile, antigravityFile: null, fetchImpl };
  const logged = [];
  const origErr = console.error;
  console.error = (m) => logged.push(String(m));
  try {
    // Brak pliku z tokenem: bez zapytania, w migawce powód.
    let t = new Treasury(opts);
    await t.readLimits(now);
    assert.equal(calls, 0);
    assert.deepEqual([t.view(now).claudeLive.ok, t.view(now).claudeLive.error], [false, 'no-token']);

    fs.writeFileSync(path.join(claudeDir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', expiresAt: now + HOUR } }));
    t = new Treasury(opts);
    await t.readLimits(now);
    assert.equal(calls, 1);
    assert.equal(t.view(now).claudeLive.error, 'HTTP 429');
    assert.equal(t.liveNext, now + 1200_000); // Retry-After 20 min
    await t.readLimits(now + 19 * 60_000);
    assert.equal(calls, 1);
    // Ten sam błąd drugi raz: bez nowego wpisu w logu; „od kiedy” zostaje z pierwszego błędu.
    await t.readLimits(now + 21 * 60_000);
    assert.equal(calls, 2);
    assert.equal(t.view(now).claudeLive.since, now);
    assert.equal(logged.filter((m) => m.includes('HTTP 429')).length, 1);
    // Powrót: stan ok, wpis „znów działa”, token nigdy w logu.
    answer = { status: 200, body: { five_hour: null, seven_day: { utilization: 10, resets_at: new Date(now + 7 * HOUR).toISOString() } } };
    t.limits = await t.readLimits(now + 42 * 60_000);
    assert.equal(calls, 3);
    const s = t.view(now + 42 * 60_000);
    assert.deepEqual([s.claudeLive.ok, s.claudeLive.error, s.claude.source], [true, null, 'live']);
    assert.ok(logged.some((m) => m.includes('znów działa')));
    assert.ok(logged.every((m) => !/\btok\b/.test(m)));
  } finally {
    console.error = origErr;
  }
});
