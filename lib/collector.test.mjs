import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyToolUse, classifyTask, modelId, productFor } from './classify.mjs';
import { CodexSource } from './sources/codex.mjs';
import { AntigravitySource, cwdFromToolPath, findProjectRoot } from './sources/antigravity.mjs';
import { Collector, sessionStatus } from './collector.mjs';
import { lastLineWith } from './tail.mjs';
import { Treasury } from './treasury.mjs';
import '../public/core/model-info.js'; // zwykły skrypt strony: zapisuje funkcję w globalThis
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const { modelInfo } = globalThis;

test('classifyToolUse klasyfikuje narzędzia Codex i Antigravity', () => {
  // Antigravity
  assert.equal(classifyToolUse('run_command', { CommandLine: 'git status' }).zone, 'research');
  assert.equal(classifyToolUse('run_command', { CommandLine: 'npm run build' }).zone, 'terminal');
  assert.equal(classifyToolUse('run_command', { CommandLine: 'psql -d app' }).zone, 'data');
  assert.equal(classifyToolUse('view_file', { AbsolutePath: '/foo/bar.js' }).zone, 'research');
  assert.equal(classifyToolUse('view_file', { AbsolutePath: '/foo/logo.png' }).zone, 'design');
  assert.equal(classifyToolUse('read_file', { Path: '/foo/bar.js' }).zone, 'research');
  assert.equal(classifyToolUse('edit_file', { Path: '/foo/main.rs' }).zone, 'code');
  assert.equal(classifyToolUse('write_file', { Path: '/foo/doc.md' }).zone, 'writing');
  assert.equal(classifyToolUse('replace_file_content', { TargetFile: '/foo/main.rs' }).zone, 'code');
  assert.equal(classifyToolUse('grep_search', { Query: 'function' }).zone, 'research');
  assert.equal(classifyToolUse('search_web', { query: 'documentation' }).zone, 'browser');
  assert.equal(classifyToolUse('ask_question', {}).zone, 'brief');
  assert.equal(classifyToolUse('generate_image', {}).zone, 'design');

  // Codex
  assert.equal(classifyToolUse('exec', { command: 'git diff' }).zone, 'research');
  assert.equal(classifyToolUse('apply_patch', { path: '/foo/App.vue' }).zone, 'code');
  assert.equal(classifyToolUse('FileChange', { path: '/foo/doc.md' }).zone, 'writing');
  assert.equal(classifyToolUse('ImageView', { path: '/foo/photo.webp' }).zone, 'design');
  assert.equal(classifyToolUse('WebSearch', { query: 'test' }).zone, 'browser');
  assert.equal(classifyToolUse('spawn_agent', {}).zone, 'brief');
});

// Próbne rekordy transkrypcji Claude Code w układzie z prawdziwych plików.
const assistant = (model, { sidechain = false, tool = true, id = 'toolu_1' } = {}) => ({
  type: 'assistant',
  isSidechain: sidechain,
  timestamp: new Date().toISOString(),
  message: {
    model,
    stop_reason: tool ? 'tool_use' : 'end_turn',
    content: tool ? [{ type: 'tool_use', id, name: 'Read', input: { file_path: '/tmp/x.md' } }] : [{ type: 'text', text: 'gotowe' }],
  },
});
const jsonl = (recs) => `${recs.map((r) => JSON.stringify(r)).join('\n')}\n`;

async function tempDir(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'agent-kingdom-model-'));
  t.after(() => fsp.rm(dir, { recursive: true, force: true }));
  return dir;
}

// Żywa sesja na dysku: plik w sessions/ i transkrypcja w projects/. Zwraca id sesji i katalog jej drużyny.
async function liveSession(claudeDir, lines) {
  const sid = `11111111-2222-3333-4444-${String(Date.now()).padStart(12, '0')}`;
  await fsp.mkdir(path.join(claudeDir, 'sessions'), { recursive: true });
  await fsp.writeFile(path.join(claudeDir, 'sessions', '1.json'), JSON.stringify({ pid: process.pid, sessionId: sid, cwd: claudeDir, status: 'busy', startedAt: Date.now() }));
  const project = path.join(claudeDir, 'projects', 'p');
  await fsp.mkdir(project, { recursive: true });
  await fsp.writeFile(path.join(project, `${sid}.jsonl`), lines);
  return { sid, team: path.join(project, sid, 'subagents') };
}

// Kolektor z danymi tylko z katalogu testowego: źródła Codex i Antigravity oraz skarbnik domyślnie czytają
// ~/.codex, ~/.gemini i ~/.claude.json maszyny, więc podmieniamy je na katalogi z fikstury.
function isolatedCollector(root) {
  const claudeDir = path.join(root, 'claude');
  const codexDir = path.join(root, 'codex');
  const c = new Collector({ claudeDir, products: [] });
  c.codex = new CodexSource({ codexDir, products: [] });
  c.antigravity = new AntigravitySource({ geminiDirs: [path.join(root, 'gemini', 'brain')], products: [] });
  c.treasury = new Treasury({ claudeDir, codexDir, globalFile: path.join(root, 'none.json'), antigravityFile: path.join(root, 'none.db') });
  return { c, claudeDir, codexDir };
}

test('Collector zbiera agentów trzech dostawców i nadaje pole vendor', async (t) => {
  const root = await tempDir(t);
  const { c, claudeDir, codexDir } = isolatedCollector(root);
  const { sid } = await liveSession(claudeDir, jsonl([assistant('claude-opus-5-5')]));

  const now = new Date();
  const codexId = '01a18ec8-7107-7310-9db5-32463636452d';
  const day = path.join(codexDir, 'sessions', String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, '0'), String(now.getUTCDate()).padStart(2, '0'));
  await fsp.mkdir(day, { recursive: true });
  await fsp.writeFile(path.join(codexDir, 'session_index.jsonl'), jsonl([{ id: codexId, thread_name: 'Test', updated_at: now.toISOString() }]));
  await fsp.writeFile(path.join(day, `rollout-x-${codexId}.jsonl`), jsonl([{ timestamp: now.toISOString(), type: 'turn_context', payload: { cwd: root, model: 'gpt-5.4' } }]));

  const logs = path.join(root, 'gemini', 'brain', 'cccccccc-3', '.system_generated', 'logs');
  await fsp.mkdir(logs, { recursive: true });
  await fsp.writeFile(path.join(logs, 'transcript.jsonl'), jsonl([{ source: 'USER_EXPLICIT', type: 'USER_INPUT', created_at: now.toISOString(), content: 'test' }]));

  await c.tick();
  const agents = c.snapshot.agents;
  for (const a of agents) {
    assert.ok(['claude', 'codex', 'antigravity'].includes(a.vendor), `Nieznany vendor: ${a.vendor}`);
    assert.ok(a.id, 'Brak id agenta');
    assert.ok(a.product, 'Brak produktu agenta');
    assert.ok(a.product.color, 'Brak koloru produktu');
  }
  assert.equal(agents.find((a) => a.id === sid)?.vendor, 'claude');
  assert.ok(agents.some((a) => a.vendor === 'codex'), 'Brak agenta Codex z fikstury');
  assert.equal(agents.find((a) => a.id === 'antigravity_cccccccc')?.vendor, 'antigravity');
});

test('cwdFromToolPath przyjmuje istniejące ścieżki bezwzględne na każdym systemie', async (t) => {
  const dir = await tempDir(t);
  const file = path.join(dir, 'a.js');
  await fsp.writeFile(file, '');
  assert.equal(cwdFromToolPath(dir), dir);
  assert.equal(cwdFromToolPath(`"${dir}"`), dir); // argument jako napis JSON w cudzysłowie
  assert.equal(cwdFromToolPath(file), dir);
  assert.equal(cwdFromToolPath(path.join(dir, 'nowy.js')), dir); // plik dopiero tworzony
  assert.equal(cwdFromToolPath(path.join(dir, 'brak', 'nowy.js')), null);
  assert.equal(cwdFromToolPath('src/app.js'), null);
  assert.equal(cwdFromToolPath(''), null);
  assert.equal(cwdFromToolPath(undefined), null);
});

test('findProjectRoot znajduje repozytorium git lub aktywny workspace', async (t) => {
  const dir = await tempDir(t);
  const sub = path.join(dir, 'src', 'components');
  await fsp.mkdir(path.join(dir, '.git'), { recursive: true });
  await fsp.mkdir(sub, { recursive: true });

  assert.equal(findProjectRoot(sub), dir);
  assert.equal(findProjectRoot(dir), dir);

  const activeWs = new Set(['/custom/workspace']);
  assert.equal(findProjectRoot('/custom/workspace/sub/dir', activeWs), '/custom/workspace');
});

test('Collector czyta model sesji, subagenta i agenta workflowu z transkrypcji', async (t) => {
  const claudeDir = await tempDir(t);
  // Najnowsza odpowiedź wygrywa, rekord zastępczy i rozmowa poboczna nie zmieniają modelu sesji.
  const { sid, team } = await liveSession(claudeDir, jsonl([
    assistant('claude-sonnet-5'),
    assistant('claude-opus-5-5', { id: 'toolu_2' }),
    assistant('<synthetic>', { id: 'toolu_3' }),
    assistant('claude-haiku-5-5', { sidechain: true, id: 'toolu_4' }),
  ]));
  await fsp.mkdir(path.join(team, 'workflows', 'wf_test'), { recursive: true });
  await fsp.writeFile(path.join(team, 'agent-sub1.jsonl'), jsonl([assistant('claude-haiku-5-5', { sidechain: true })]));
  await fsp.writeFile(path.join(team, 'workflows', 'wf_test', 'agent-wf1.jsonl'), jsonl([assistant('claude-sonnet-5-5', { sidechain: true })]));
  await fsp.writeFile(path.join(team, 'workflows', 'wf_test', 'journal.jsonl'), jsonl([{ type: 'started', agentId: 'wf1', label: 'x', phase: 'y' }]));

  const c = new Collector({ claudeDir, products: [] });
  await c.tick();
  const model = (id) => c.snapshot.agents.find((a) => a.id === id)?.model;
  assert.equal(model(sid), 'claude-opus-5-5');
  assert.equal(model('sub1'), 'claude-haiku-5-5');
  assert.equal(model('wf1'), 'claude-sonnet-5-5');
});

test('Sesja, która weszła w worktree, nie gubi drużyny: kolektor szuka przeniesionej transkrypcji', async (t) => {
  const claudeDir = await tempDir(t);
  const lines = jsonl([assistant('claude-opus-5-5')]);
  const { sid } = await liveSession(claudeDir, lines);
  const c = new Collector({ claudeDir, products: [] });
  await c.tick();
  assert.ok(c.snapshot.agents.some((a) => a.id === sid));
  // EnterWorktree: Claude Code przenosi transkrypcję i katalog drużyny do katalogu projektu worktree.
  const moved = path.join(claudeDir, 'projects', 'p--claude-worktrees-w');
  await fsp.mkdir(path.join(moved, sid, 'subagents'), { recursive: true });
  await fsp.rename(path.join(claudeDir, 'projects', 'p', `${sid}.jsonl`), path.join(moved, `${sid}.jsonl`));
  await fsp.writeFile(path.join(moved, sid, 'subagents', 'agent-sub9.jsonl'), jsonl([assistant('claude-haiku-5-5', { sidechain: true })]));
  await c.tick();
  assert.equal(c.snapshot.agents.find((a) => a.id === 'sub9')?.parentId, sid);
});

test('Collector zna model także z pominiętego początku dużej transkrypcji', async (t) => {
  const claudeDir = await tempDir(t);
  const filler = { type: 'user', timestamp: new Date().toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'x'.repeat(4096) }] } };
  const { sid } = await liveSession(claudeDir, jsonl([assistant('claude-fable-5-1', { tool: false }), ...Array(400).fill(filler)]));
  const c = new Collector({ claudeDir, products: [] });
  await c.tick();
  assert.equal(c.snapshot.agents.find((a) => a.id === sid)?.model, 'claude-fable-5-1');
});

test('Sesja bez odpowiedzi modelu ma model null', async (t) => {
  const claudeDir = await tempDir(t);
  const { sid } = await liveSession(claudeDir, jsonl([assistant('<synthetic>')]));
  const c = new Collector({ claudeDir, products: [] });
  await c.tick();
  assert.equal(c.snapshot.agents.find((a) => a.id === sid)?.model, null);
});

test('CodexSource czyta model z ostatniego turn_context, także sprzed końcówki pliku', async (t) => {
  const codexDir = await tempDir(t);
  const id = '01a18ec8-7107-7310-9db5-32463636452c';
  const now = new Date();
  const day = path.join(codexDir, 'sessions', String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, '0'), String(now.getUTCDate()).padStart(2, '0'));
  await fsp.mkdir(day, { recursive: true });
  await fsp.writeFile(path.join(codexDir, 'session_index.jsonl'), `${JSON.stringify({ id, thread_name: 'Test', updated_at: now.toISOString() })}\n`);
  const turn = (model) => ({ timestamp: now.toISOString(), type: 'turn_context', payload: { cwd: '/tmp', model } });
  const noise = { timestamp: now.toISOString(), type: 'response_item', payload: { type: 'message', text: 'y'.repeat(4096) } };
  await fsp.writeFile(path.join(day, `rollout-x-${id}.jsonl`), jsonl([turn('gpt-5.4'), turn('gpt-6.1-sol'), ...Array(400).fill(noise)]));
  const [agent] = await new CodexSource({ codexDir, products: [] }).poll(now.getTime());
  assert.equal(agent.model, 'gpt-6.1-sol');
});

test('CodexSource czyta wątki z bazy state_5.sqlite Codex Desktop', async (t) => {
  const sqlite = await import('node:sqlite').catch(() => null);
  if (!sqlite) return t.skip('Node bez node:sqlite');
  const codexDir = await tempDir(t);
  const now = new Date();
  const id = '01a18ec8-7107-7310-9db5-324636364599';
  const day = path.join(codexDir, 'sessions', '2026', '10', '01');
  await fsp.mkdir(day, { recursive: true });
  const rollFile = path.join(day, `rollout-x-${id}.jsonl`);
  await fsp.writeFile(rollFile, jsonl([
    { timestamp: now.toISOString(), type: 'turn_context', payload: { cwd: '/tmp', model: 'gpt-6.1-sol' } },
    { timestamp: now.toISOString(), type: 'response_item', payload: { type: 'message', text: 'ok' } },
  ]));

  const dbFile = path.join(codexDir, 'state_5.sqlite');
  const db = new sqlite.DatabaseSync(dbFile);
  db.exec(`
    CREATE TABLE threads (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      rollout_path TEXT NOT NULL,
      cwd TEXT NOT NULL,
      model TEXT,
      updated_at INTEGER NOT NULL,
      updated_at_ms INTEGER,
      archived INTEGER NOT NULL DEFAULT 0
    );
  `);
  db.prepare(`
    INSERT INTO threads (id, title, rollout_path, cwd, model, updated_at, updated_at_ms, archived)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `).run(id, 'Wątek Desktop', rollFile, '/tmp', 'gpt-6.1-sol', Math.floor(now.getTime() / 1000), now.getTime());
  db.close();

  const [agent] = await new CodexSource({ codexDir, products: [] }).poll(now.getTime());
  assert.ok(agent, 'Agent nie został znaleziony');
  assert.equal(agent.id, `codex_${id}`);
  assert.equal(agent.name, 'Wątek Desktop');
  assert.equal(agent.model, 'gpt-6.1-sol');
});

test('lastLineWith znajduje ostatnią linię ze znacznikiem przez granice kawałków', async (t) => {
  const dir = await tempDir(t);
  const file = path.join(dir, 'a.jsonl');
  const body = `{"mark":1}\n{"mark":2,"pad":"${'p'.repeat(300)}"}\n${'z'.repeat(250)}\n`;
  await fsp.writeFile(file, body);
  const size = Buffer.byteLength(body);
  const marker = Buffer.from('"mark"');
  for (const chunk of [7, 64, 1 << 20]) {
    assert.ok((await lastLineWith(file, size, marker, chunk)).startsWith('{"mark":2'), `kawałek ${chunk}`);
    assert.equal(await lastLineWith(file, 11, marker, chunk), '{"mark":1}');
    assert.equal(await lastLineWith(file, size, Buffer.from('brak'), chunk), null);
  }
});

test('AntigravitySource czyta model z bazy rozmowy, a bez bazy zostawia null', async (t) => {
  const sqlite = await import('node:sqlite').catch(() => null);
  if (!sqlite) return t.skip('Node bez node:sqlite: model Antigravity zostaje null');
  const dir = await tempDir(t);
  const base = path.join(dir, 'brain');
  for (const conv of ['aaaaaaaa-1', 'bbbbbbbb-2']) {
    await fsp.mkdir(path.join(base, conv, '.system_generated', 'logs'), { recursive: true });
    await fsp.writeFile(path.join(base, conv, '.system_generated', 'logs', 'transcript.jsonl'), jsonl([{ source: 'USER_EXPLICIT', type: 'USER_INPUT', created_at: new Date().toISOString(), content: 'test' }]));
  }
  await fsp.mkdir(path.join(dir, 'conversations'));
  const db = new sqlite.DatabaseSync(path.join(dir, 'conversations', 'aaaaaaaa-1.db'));
  db.exec('CREATE TABLE executor_metadata (idx integer PRIMARY KEY, data blob)');
  const blob = (name) => Buffer.concat([Buffer.from('x@\x00'), Buffer.from([0xe2, 0x01, name.length]), Buffer.from(name), Buffer.from([0xf2, 0x01, 0x23])]);
  const put = db.prepare('INSERT INTO executor_metadata VALUES (?, ?)');
  put.run(0, blob('claude-opus-5-5-medium'));
  put.run(1, blob('gemini-3.8-flash-high'));
  db.close();

  const agents = await new AntigravitySource({ geminiDirs: [base], products: [] }).poll(Date.now());
  const model = (prefix) => agents.find((a) => a.id === `antigravity_${prefix}`)?.model;
  assert.equal(model('aaaaaaaa'), 'gemini-3.8-flash-high');
  assert.equal(model('bbbbbbbb'), null);
});

test('modelId wpuszcza tylko nazwy modeli', () => {
  assert.equal(modelId('claude-opus-5-5[1m]'), 'claude-opus-5-5[1m]');
  assert.equal(modelId('us.anthropic.claude-sonnet-4-5-20250929-v1:0'), 'us.anthropic.claude-sonnet-4-5-20250929-v1:0');
  for (const bad of ['<synthetic>', '<img src=x onerror=alert(1)>', '', null, 42, 'x'.repeat(101)]) assert.equal(modelId(bad), null);
});

test('modelInfo nazywa modele i nadaje status', () => {
  const table = [
    // vendor, model, label, family, tier
    ['claude', 'claude-fable-5-1', 'Fable 5.1', 'fable', 'royal'],
    ['claude', 'claude-opus-5-5', 'Opus 5.5', 'opus', 'rich'],
    ['claude', 'claude-opus-5', 'Opus 5', 'opus', 'rich'],
    ['claude', 'claude-opus-4-8', 'Opus 4.8', 'opus', 'rich'],
    ['claude', 'claude-sonnet-5-5', 'Sonnet 5.5', 'sonnet', 'modest'],
    ['claude', 'claude-sonnet-5', 'Sonnet 5', 'sonnet', 'modest'],
    ['claude', 'claude-haiku-5-5', 'Haiku 5.5', 'haiku', 'poor'],
    ['claude', 'claude-3-5-sonnet-20241022', 'Sonnet 3.5', 'sonnet', 'modest'],
    ['claude', 'claude-3-opus-20240229', 'Opus 3', 'opus', 'rich'],
    ['claude', 'claude-sonnet-4-20250514', 'Sonnet 4', 'sonnet', 'modest'],
    ['claude', 'claude-opus-4-1-20250805', 'Opus 4.1', 'opus', 'rich'],
    ['claude', 'claude-opus-5-5[1m]', 'Opus 5.5', 'opus', 'rich'],
    ['claude', 'claude-opus-4-5@20251101', 'Opus 4.5', 'opus', 'rich'],
    ['claude', 'us.anthropic.claude-sonnet-4-5-20250929-v1:0', 'Sonnet 4.5', 'sonnet', 'modest'],
    ['claude', 'anthropic/claude-sonnet-4.5', 'Sonnet 4.5', 'sonnet', 'modest'],
    ['claude', 'haiku', 'Haiku', 'haiku', 'poor'],
    ['claude', 'claude-instant-1.2', 'Claude Instant 1.2', 'claude', 'poor'],
    ['claude', 'claude-2.1', 'Claude 2.1', 'claude', 'modest'],
    // Nazwy z prawdziwych plików Codex
    ['codex', 'gpt-6.1-sol', 'GPT-6.1 Sol', 'gpt', 'rich'],
    ['codex', 'gpt-6-sol', 'GPT-6 Sol', 'gpt', 'rich'],
    ['codex', 'gpt-6-astra', 'GPT-6 Astra', 'gpt', 'royal'],
    ['codex', 'gpt-6.1-terra', 'GPT-6.1 Terra', 'gpt', 'modest'],
    ['codex', 'gpt-5.6-sol', 'GPT-5.6 Sol', 'gpt', 'rich'],
    ['codex', 'gpt-5.6-terra', 'GPT-5.6 Terra', 'gpt', 'modest'],
    ['codex', 'gpt-5.6-luna', 'GPT-5.6 Luna', 'gpt', 'poor'],
    ['codex', 'gpt-5.5', 'GPT-5.5', 'gpt', 'rich'],
    ['codex', 'gpt-5.4', 'GPT-5.4', 'gpt', 'rich'],
    ['codex', 'gpt-5.4-mini', 'GPT-5.4 Mini', 'gpt', 'poor'],
    ['codex', 'gpt-5.3-codex', 'GPT-5.3 Codex', 'gpt', 'rich'],
    ['codex', 'gpt-5.1-codex-mini', 'GPT-5.1 Codex Mini', 'gpt', 'poor'],
    ['codex', 'gpt-5.1-codex-max', 'GPT-5.1 Codex Max', 'gpt', 'rich'],
    ['codex', 'gpt-reserve', 'GPT Reserve', 'gpt', 'poor'],
    ['codex', 'codex-auto-review', 'Codex Auto Review', 'codex', 'modest'],
    ['codex', 'codex-mini-latest', 'Codex Mini', 'codex', 'poor'],
    ['codex', 'gpt-4o-mini-2024-07-18', 'GPT-4o Mini', 'gpt', 'poor'],
    ['codex', 'gpt-4o', 'GPT-4o', 'gpt', 'modest'],
    ['codex', 'gpt-3.5-turbo-0125', 'GPT-3.5 Turbo', 'gpt', 'poor'],
    ['codex', 'o3', 'o3', 'o', 'rich'],
    ['codex', 'o4-mini', 'o4 Mini', 'o', 'poor'],
    ['codex', 'openai/o1-pro', 'o1 Pro', 'o', 'rich'],
    // Antigravity zapisuje model z przyrostkiem wysiłku i uruchamia też Claude'a
    ['antigravity', 'gemini-3.8-flash-high', 'Gemini 3.8 Flash', 'gemini', 'modest'],
    ['antigravity', 'claude-opus-5-5-medium', 'Opus 5.5', 'opus', 'rich'],
    ['gemini', 'gemini-2.5-pro', 'Gemini 2.5 Pro', 'gemini', 'rich'],
    ['gemini', 'models/gemini-2.5-flash', 'Gemini 2.5 Flash', 'gemini', 'modest'],
    ['gemini', 'gemini-2.5-flash-lite-preview-06-17', 'Gemini 2.5 Flash-Lite', 'gemini', 'poor'],
    ['grok', 'grok-4', 'Grok 4', 'grok', 'rich'],
    ['grok', 'x-ai/grok-3-mini', 'Grok 3 Mini', 'grok', 'poor'],
    ['grok', 'grok-code-fast-1', 'Grok Code Fast 1', 'grok', 'modest'],
    ['deepseek', 'deepseek-chat', 'DeepSeek Chat', 'deepseek', 'poor'],
    ['deepseek', 'deepseek-reasoner', 'DeepSeek Reasoner', 'deepseek', 'modest'],
    ['mistral', 'mistral-large-latest', 'Mistral Large', 'mistral', 'rich'],
    ['mistral', 'mistral-medium-3', 'Mistral Medium 3', 'mistral', 'modest'],
    ['mistral', 'codestral-2508', 'Codestral', 'mistral', 'modest'],
    ['llama', 'meta-llama/llama-4-maverick', 'Llama 4 Maverick', 'llama', 'modest'],
    ['llama', 'llama3.2', 'Llama 3.2', 'llama', 'modest'],
    ['llama', 'llama-4-scout', 'Llama 4 Scout', 'llama', 'poor'],
    ['qwen', 'qwen3-coder', 'Qwen3 Coder', 'qwen', 'modest'],
    ['qwen', 'qwen-max', 'Qwen Max', 'qwen', 'rich'],
    ['qwen', 'qwen-turbo', 'Qwen Turbo', 'qwen', 'poor'],
    // Nieznany model: status domyślny, skrócona nazwa
    ['claude', 'some-vendor/foo-bar-20250101', 'Foo Bar', 'unknown', 'modest'],
    ['codex', 'bardzo-dluga-nazwa-modelu-ktorej-flaga-nie-pomiesci', 'Bardzo Dluga Nazwa…', 'unknown', 'modest'],
  ];
  for (const [vendor, model, label, family, tier] of table) {
    assert.deepEqual(modelInfo(vendor, model), { id: model, label, family, tier }, model);
  }
});

test('modelInfo bez danych daje status domyślny i nazwę dostawcy', () => {
  const none = (label) => ({ id: null, label, family: 'unknown', tier: 'modest' });
  assert.deepEqual(modelInfo('antigravity', null), none('Antigravity'));
  assert.deepEqual(modelInfo('codex', ''), none('Codex'));
  assert.deepEqual(modelInfo('claude', '<synthetic>'), none('Claude'));
  assert.deepEqual(modelInfo('antigravity', 'MODEL_PLACEHOLDER_M73'), none('Antigravity'));
  assert.deepEqual(modelInfo('claude', 'inherit'), none('Claude'));
  assert.deepEqual(modelInfo(undefined, undefined), none('Claude'));
  assert.deepEqual(modelInfo('nowy-dostawca', 42), none('Nowy-dostawca'));
  assert.deepEqual(modelInfo(null, {}), none('Claude'));
});

test('sessionStatus: brak statusu w pliku sesji nie oznacza „pracuje”', () => {
  const now = 10_000_000;
  const st = (lastTs, pendingLast = false) => {
    const actions = [{ id: 't1', ts: lastTs }];
    return { lastTs, actions, pending: new Set(pendingLast ? ['t1'] : []) };
  };
  // Status zapisany przez Claude Code wygrywa zawsze.
  assert.deepEqual(sessionStatus({ status: 'waiting' }, st(0), now), { status: 'waiting', statusKnown: true, dormant: false });
  // Bez statusu: świeży zapis = pracuje, nieco starszy = czeka na wiadomość, długa cisza = uśpiona.
  assert.deepEqual(sessionStatus({}, st(now - 5_000), now), { status: 'busy', statusKnown: false, dormant: false });
  assert.deepEqual(sessionStatus({}, st(now - 5 * 60_000), now), { status: 'idle', statusKnown: false, dormant: false });
  assert.deepEqual(sessionStatus({}, st(now - 40 * 60_000), now), { status: 'idle', statusKnown: false, dormant: true });
  // Narzędzie w toku (np. długi Bash) trzyma „pracuje”, ale nie dłużej niż próg uśpienia.
  assert.equal(sessionStatus({}, st(now - 5 * 60_000, true), now).status, 'busy');
  assert.equal(sessionStatus({}, st(now - 40 * 60_000, true), now).dormant, true);
  // Bez transkryptu i bez dat: uśpiona, nie „pracuje”.
  assert.deepEqual(sessionStatus({}, null, now), { status: 'idle', statusKnown: false, dormant: true });
});
