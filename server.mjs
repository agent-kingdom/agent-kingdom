#!/usr/bin/env node
// Agent Kingdom — local live view of AI coding agents (Claude Code / Codex / Antigravity) running on this machine.
// Run: node server.mjs [--open] [--port=4777]
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Collector } from './lib/collector.mjs';
import { createTopics } from './lib/topics.mjs';
import { installSkarbnik, uninstallSkarbnik } from './lib/treasury.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const CONFIG_FILE = path.join(ROOT, 'config.json');
const LOCAL_CONFIG_FILE = path.join(ROOT, 'config.local.json');
const ENV_FILE = path.join(ROOT, '.env');
if (typeof process.loadEnvFile === 'function' && fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const readJson = (f) => {
  try { return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; } catch { return {}; }
};

function mergeConfig() {
  const base = readJson(CONFIG_FILE);
  const local = readJson(LOCAL_CONFIG_FILE);
  return {
    ...base,
    ...local,
    topics: { ...(base.topics || {}), ...(local.topics || {}) },
  };
}

let config = mergeConfig();
const portArg = process.argv.find((a) => a.startsWith('--port='))?.split('=')[1];
const PORT = Number(portArg || process.env.PORT || config.port || 4777);
const claudeDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');

const ALL_THEMES = [
  { key: 'antyk', labelPl: 'Antyk (Sparta)', labelEn: 'Sparta (Antiquity)' },
  { key: 'ateny', labelPl: 'Ateny Peryklesa', labelEn: 'Periclean Athens' },
  { key: 'naparstkowo', labelPl: 'Naparstkowo', labelEn: 'Thimbleton' },
];

const safeRe = (m) => {
  try { return new RegExp(String(m || '^$'), 'i'); } catch { return /$^/; }
};
const compileProducts = (list) => (Array.isArray(list) ? list : [])
  .filter((p) => p && typeof p.name === 'string' && p.name.trim() && typeof p.match === 'string' && p.match.trim())
  .map((p) => ({ name: p.name.trim().slice(0, 60), match: p.match.trim().slice(0, 120), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#3b82f6', re: safeRe(p.match.trim()) }));

function runtimeState() {
  const realm = String(process.env.KRAINA_NAZWA || config.name || 'Agent Kingdom').replace(/[<>&"]/g, '').trim() || 'Agent Kingdom';
  const lang = config.lang === 'en' ? 'en' : 'pl';
  const visible = String(process.env.KRAINA_TYLKO || (Array.isArray(config.themes) ? config.themes.join(',') : ''))
    .split(',').map((k) => k.trim()).filter((k) => /^[a-z0-9-]+$/i.test(k));
  const defaultTheme = String(process.env.KRAINA_STYL || config.theme || visible[0] || 'antyk').replace(/[^a-z0-9-]/gi, '');
  const prods = compileProducts(config.products);
  const tCfg = config.topics && typeof config.topics === 'object' ? config.topics : {};
  return {
    realm,
    lang,
    visible,
    defaultTheme,
    products: prods,
    topics: {
      wipLimit: Number.isInteger(Number(tCfg.wipLimit)) && Number(tCfg.wipLimit) > 0 ? Number(tCfg.wipLimit) : 3,
      defaultReviewer: typeof tCfg.defaultReviewer === 'string' ? tCfg.defaultReviewer.trim().slice(0, 60) : 'reviewer',
      roots: Array.isArray(tCfg.roots) ? tCfg.roots.filter((r) => typeof r === 'string' && r.trim()).map((r) => r.trim()) : [],
      worktreeCleanupCmd: typeof tCfg.worktreeCleanupCmd === 'string' ? tCfg.worktreeCleanupCmd.trim().slice(0, 300) : '',
      branchPrefix: typeof tCfg.branchPrefix === 'string' ? tCfg.branchPrefix.trim().slice(0, 120) : '',
      editor: typeof tCfg.editor === 'string' ? tCfg.editor.trim().slice(0, 30) : 'vscode',
      showHere: tCfg.showHere !== false,
      showWarnings: tCfg.showWarnings !== false,
      showReposTree: tCfg.showReposTree !== false,
      sectionOrder: Array.isArray(tCfg.sectionOrder) ? tCfg.sectionOrder : ['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'odlozony', 'zakonczony'],
    },
  };
}

let state = runtimeState();
const collector = new Collector({ claudeDir, products: state.products });
collector.start(config.pollMs || 1000);
const topics = createTopics({ claudeDir, products: state.products, config, getSnapshot: () => collector.snapshot });

function reloadConfig() {
  config = mergeConfig();
  state = runtimeState();
  collector.products = state.products;
  topics.configure({ products: state.products, config });
}

const clients = new Set();
collector.on('snapshot', (snap) => {
  const msg = `data: ${JSON.stringify(snap)}\n\n`;
  for (const res of clients) res.write(msg);
});
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 15_000).unref();

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

let activePort = PORT;
let ALLOWED_HOSTS = new Set([`127.0.0.1:${activePort}`, `localhost:${activePort}`]);

const sendJson = (res, code, body) => {
  if (res.headersSent) return;
  const text = JSON.stringify(body);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(text);
};

function readBody(req, cb) {
  let raw = '';
  let tooBig = false;
  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > 600_000) {
      tooBig = true;
      req.destroy();
    }
  });
  req.on('end', () => {
    if (tooBig) return cb(new Error('Żądanie jest za duże'), null, 413);
    try { return cb(null, JSON.parse(raw || '{}'), 200); } catch { return cb(new Error('Nieprawidłowy JSON'), null, 400); }
  });
}

function skillStatus() {
  const target = path.join(claudeDir, 'skills', 'topics-tracker', 'SKILL.md');
  const registry = path.join(claudeDir, 'stan-repo', 'tematy.json');
  return {
    skillPath: target,
    skillInstalled: fs.existsSync(target),
    registryPath: registry,
    registryExists: fs.existsSync(registry),
  };
}

function settingsPayload() {
  return {
    name: state.realm,
    logo: config.logo || null,
    clickupEnabled: config.clickupEnabled !== false,
    clickupInboxListId: config.clickupInboxListId || null,
    lang: state.lang,
    theme: state.defaultTheme || 'antyk',
    themes: state.visible.length ? state.visible : ALL_THEMES.map((t) => t.key),
    allThemes: ALL_THEMES,
    products: state.products.map(({ name, match, color }) => ({ name, match, color })),
    topics: state.topics,
    skill: skillStatus(),
  };
}

function handle(req, res) {
  if (!ALLOWED_HOSTS.has(req.headers.host)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  let pathname;
  let searchParams;
  try {
    ({ pathname, searchParams } = new URL(req.url.startsWith('/') ? `http://localhost${req.url}` : 'http://localhost/'));
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === '/api/stream') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    if (collector.snapshot) res.write(`data: ${JSON.stringify(collector.snapshot)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    res.on('error', () => clients.delete(res));
    return;
  }
  if (pathname === '/api/snapshot') {
    sendJson(res, 200, collector.snapshot ?? { at: Date.now(), agents: [] });
    return;
  }
  if (pathname === '/api/plan') {
    collector.readPlan(String(searchParams.get('session') || '')).then(
      (plan) => (plan ? sendJson(res, 200, plan) : sendJson(res, 404, { error: 'Brak planu dla tej sesji' })),
      (e) => {
        console.error('[server]', e);
        sendJson(res, 500, { error: 'Nie udało się odczytać planu' });
      },
    );
    return;
  }
  if (pathname === '/api/topics') {
    topics.get().then((body) => sendJson(res, 200, body)).catch((e) => {
      console.error('[server]', e);
      sendJson(res, 500, { error: 'Nie udało się zebrać tematów' });
    });
    return;
  }
  if (pathname === '/api/topics/action' && req.method === 'POST') {
    readBody(req, (err, payload, code) => {
      if (err) return sendJson(res, code, { error: err.message });
      return topics.act(payload).then((out) => sendJson(res, 200, out)).catch((e) => {
        console.error('[server:topics]', e?.message || e);
        sendJson(res, 400, { error: String(e?.message || 'Nie udało się wykonać akcji') });
      });
    });
    return;
  }
  // Skarbiec: put the skarbnik (status line script saving Claude plan limits) into ~/.claude/settings.json,
  // or take it out. Only on an explicit click in the app; an existing status line keeps working behind it.
  if (pathname === '/api/treasury/skarbnik' && req.method === 'POST') {
    readBody(req, (err, body, code) => {
      if (err) return sendJson(res, code, { error: err.message });
      try {
        const out = body?.enable === false
          ? uninstallSkarbnik(claudeDir)
          : installSkarbnik(claudeDir, path.join(ROOT, 'tools', 'skarbnik.mjs'));
        collector.treasury.limitsAt = 0; // show the new state on the next tick
        return sendJson(res, 200, out);
      } catch (e) {
        return sendJson(res, 400, { error: `Nie udało się zmienić ~/.claude/settings.json: ${e.message}` });
      }
    });
    return;
  }
  // Terminal in a folder with "git status" already run. The folder goes as the working directory (never into a
  // shell string); the command is fixed. Linux: first terminal found; macOS: Terminal.app; Windows: cmd.
  if (pathname === '/api/open-terminal' && req.method === 'POST') {
    readBody(req, (err, body, code) => {
      if (err) return sendJson(res, code, { error: err.message });
      const dir = typeof body?.dir === 'string' && path.isAbsolute(body.dir) ? body.dir : null;
      let isDir = false;
      try { isDir = Boolean(dir) && fs.statSync(dir).isDirectory(); } catch { isDir = false; }
      if (!isDir) return sendJson(res, 400, { error: 'Nie ma takiego katalogu' });
      const run = 'git status; exec "${SHELL:-bash}"';
      const linux = [
        ['ptyxis', ['--new-window', '-d', dir, '--', 'bash', '-c', run]],
        ['gnome-terminal', ['--working-directory', dir, '--', 'bash', '-c', run]],
        ['konsole', ['--workdir', dir, '-e', 'bash', '-c', run]],
        ['xfce4-terminal', ['--working-directory', dir, '-x', 'bash', '-c', run]],
        ['kitty', ['--directory', dir, 'bash', '-c', run]],
        ['alacritty', ['--working-directory', dir, '-e', 'bash', '-c', run]],
        ['x-terminal-emulator', ['-e', 'bash', '-c', run]],
      ];
      const onPath = (bin) => (process.env.PATH || '').split(path.delimiter).some((d) => d && fs.existsSync(path.join(d, bin)));
      try {
        let cmd = null;
        if (process.platform === 'darwin') {
          // AppleScript string with the path quoted for the shell inside Terminal.
          const q = `'${dir.replace(/'/g, "'\\''")}'`.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
          cmd = ['osascript', ['-e', `tell application "Terminal" to do script "cd ${q} && git status"`, '-e', 'tell application "Terminal" to activate']];
        } else if (process.platform === 'win32') {
          cmd = ['cmd.exe', ['/c', 'start', '', 'cmd.exe', '/k', 'git status']];
        } else {
          cmd = linux.find(([bin]) => onPath(bin)) || null;
        }
        if (!cmd) return sendJson(res, 501, { error: 'Nie znalazłem programu terminala' });
        const cp = spawn(cmd[0], cmd[1], { cwd: dir, stdio: 'ignore', detached: true });
        cp.on('error', () => {});
        cp.unref();
        return sendJson(res, 200, { ok: true });
      } catch (e) {
        return sendJson(res, 500, { error: e.message });
      }
    });
    return;
  }
  if (pathname === '/api/open-editor' && req.method === 'POST') {
    readBody(req, (err, body, code) => {
      if (err) return sendJson(res, code, { error: err.message });
      const dir = typeof body?.dir === 'string' && path.isAbsolute(body.dir) ? body.dir : null;
      if (!dir) return sendJson(res, 400, { error: 'Nieprawidłowy katalog' });
      const editor = body.editor || 'vscode';
      try {
        let bin = 'code';
        if (editor === 'antigravity') {
          const homeBin = path.join(os.homedir(), '.local', 'bin', 'antigravity');
          bin = fs.existsSync(homeBin) ? homeBin : (fs.existsSync('/usr/bin/antigravity') ? '/usr/bin/antigravity' : 'antigravity');
        } else if (editor === 'cursor') {
          bin = 'cursor';
        } else if (editor === 'windsurf') {
          bin = 'windsurf';
        } else if (editor === 'zed') {
          bin = 'zed';
        }
        const cp = spawn(bin, ['-r', dir], { stdio: 'ignore', detached: true });
        cp.unref();
        return sendJson(res, 200, { ok: true });
      } catch (e) {
        return sendJson(res, 500, { error: e.message });
      }
    });
    return;
  }
  if (pathname === '/api/settings' && req.method === 'GET') {
    sendJson(res, 200, settingsPayload());
    return;
  }
  if (pathname === '/api/settings' && req.method === 'POST') {
    readBody(req, async (err, body, code) => {
      if (err) return sendJson(res, code, { error: err.message });
      try {
        const local = readJson(LOCAL_CONFIG_FILE);
        if (typeof body.name === 'string') local.name = body.name.replace(/[<>&"]/g, '').trim().slice(0, 60) || 'Agent Kingdom';
        if (typeof body.logo === 'string') local.logo = body.logo.slice(0, 500_000); // data:image/png;base64,... or svg/url
        else if (body.logo === null) delete local.logo;
        if (typeof body.clickupEnabled === 'boolean') local.clickupEnabled = body.clickupEnabled;
        // List for new topic tasks: a ClickUp list link (…/li/<id>…) or a bare numeric id; empty clears it.
        if (typeof body.clickupInboxList === 'string') {
          const raw = body.clickupInboxList.trim();
          const id = /\/li\/(\d+)/.exec(raw)?.[1] || (/^\d+$/.test(raw) ? raw : null);
          if (raw && !id) throw new Error('Nie rozpoznaję listy ClickUp — wklej link do listy (z „/li/” w adresie) albo samo ID listy.');
          if (id) local.clickupInboxListId = id;
          else delete local.clickupInboxListId;
        }
        if (body.lang === 'en' || body.lang === 'pl') local.lang = body.lang;
        if (typeof body.theme === 'string' && /^[a-z0-9-]+$/i.test(body.theme)) local.theme = body.theme;
        if (Array.isArray(body.themes)) {
          const valid = body.themes.map((k) => String(k).trim()).filter((k) => /^[a-z0-9-]+$/i.test(k));
          if (valid.length) local.themes = valid;
        }
        if (Array.isArray(body.products)) {
          local.products = body.products
            .filter((p) => p && typeof p.name === 'string' && p.name.trim() && typeof p.match === 'string' && p.match.trim())
            .map((p) => {
              const match = p.match.trim().slice(0, 120);
              // Validate regular expression
              // eslint-disable-next-line no-new
              new RegExp(match, 'i');
              return {
                name: p.name.trim().slice(0, 60),
                match,
                color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#3b82f6',
              };
            });
        }
        if (body.topics && typeof body.topics === 'object') {
          const t = body.topics;
          local.topics = {
            ...(local.topics || {}),
            wipLimit: Math.max(1, Math.min(20, Number(t.wipLimit) || 3)),
            defaultReviewer: typeof t.defaultReviewer === 'string' ? t.defaultReviewer.trim().slice(0, 60) : 'reviewer',
            roots: Array.isArray(t.roots) ? t.roots.map((r) => String(r).trim()).filter(Boolean) : [],
            worktreeCleanupCmd: typeof t.worktreeCleanupCmd === 'string' ? t.worktreeCleanupCmd.trim().slice(0, 300) : '',
            branchPrefix: typeof t.branchPrefix === 'string' ? t.branchPrefix.trim().slice(0, 120) : '',
            editor: typeof t.editor === 'string' ? t.editor.trim().slice(0, 30) : 'vscode',
            showHere: t.showHere !== false,
            showWarnings: t.showWarnings !== false,
            showReposTree: t.showReposTree !== false,
            sectionOrder: Array.isArray(t.sectionOrder) ? t.sectionOrder.map((s) => String(s).trim()).filter(Boolean) : undefined,
          };
        }
        await fsp.writeFile(LOCAL_CONFIG_FILE, `${JSON.stringify(local, null, 2)}\n`, 'utf8');
        reloadConfig();
        return sendJson(res, 200, { ok: true, settings: settingsPayload() });
      } catch (e) {
        return sendJson(res, 400, { error: String(e?.message || 'Błąd zapisu ustawień') });
      }
    });
    return;
  }
  if (pathname === '/api/settings/install-skill' && req.method === 'POST') {
    (async () => {
      try {
        const srcSkill = path.join(ROOT, 'skills', 'topics-tracker', 'SKILL.md');
        const dstDir = path.join(claudeDir, 'skills', 'topics-tracker');
        const dstSkill = path.join(dstDir, 'SKILL.md');
        await fsp.mkdir(dstDir, { recursive: true });
        await fsp.copyFile(srcSkill, dstSkill);

        const regDir = path.join(claudeDir, 'stan-repo');
        const regFile = path.join(regDir, 'tematy.json');
        await fsp.mkdir(regDir, { recursive: true });
        if (!fs.existsSync(regFile)) {
          const initial = {
            wersja: 1,
            szkic: false,
            zaktualizowano: new Date().toISOString(),
            limitWPracy: state.topics.wipLimit || 3,
            tematy: [],
          };
          await fsp.writeFile(regFile, `${JSON.stringify(initial, null, 2)}\n`, 'utf8');
        }
        sendJson(res, 200, { ok: true, skill: skillStatus() });
      } catch (e) {
        sendJson(res, 500, { error: String(e?.message || 'Nie udało się zainstalować skilla') });
      }
    })();
    return;
  }

  const file = path.join(PUBLIC, path.normalize(pathname.endsWith('/') ? `${pathname}index.html` : pathname));
  if (!file.startsWith(PUBLIC + path.sep)) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404).end('Not found');
      return;
    }
    if (file === path.join(PUBLIC, 'index.html')) {
      let html = buf.toString('utf8');
      if (state.realm !== 'Agent Kingdom') html = html.replaceAll('Agent Kingdom', state.realm);
      html = html.replace(/<h1 id="brandTitle">[^<]*<\/h1>/, `<h1 id="brandTitle">${state.realm}</h1>`);
      const clientConfig = {
        name: state.realm,
        logo: config.logo || null,
        clickupEnabled: config.clickupEnabled !== false,
        lang: state.lang,
        theme: state.defaultTheme,
        themes: state.visible,
        topics: {
          wipLimit: state.topics.wipLimit,
          defaultReviewer: state.topics.defaultReviewer,
          branchPrefix: state.topics.branchPrefix,
          editor: state.topics.editor,
          showHere: state.topics.showHere,
          showWarnings: state.topics.showWarnings,
          showReposTree: state.topics.showReposTree,
          sectionOrder: state.topics.sectionOrder,
        },
      };
      const bootScript = `<script>window.KIS_CONFIG=${JSON.stringify(clientConfig)};try{if(!localStorage.getItem('kis-theme')&&window.KIS_CONFIG.theme)localStorage.setItem('kis-theme',window.KIS_CONFIG.theme);if(!localStorage.getItem('kis-lang')&&window.KIS_CONFIG.lang)localStorage.setItem('kis-lang',window.KIS_CONFIG.lang);}catch(e){}</script>`;
      html = html.replace('<script src="core/themes.js"></script>', `${bootScript}\n  <script src="core/themes.js"></script>`);
      buf = Buffer.from(html);
    }
    if (state.visible.length && file === path.join(PUBLIC, 'themes', 'catalog.js')) {
      buf = Buffer.from(buf.toString('utf8').replace(/KISThemes\.register\('([\w-]+)', \{\n/g, (m, k) => (state.visible.includes(k) ? m : `${m}  hidden: true,\n`)));
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}

const srv = http.createServer((req, res) => {
  try {
    handle(req, res);
  } catch (e) {
    console.error('[server]', e);
    if (!res.headersSent) res.writeHead(500).end('Internal error');
    else res.end();
  }
});

srv.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && activePort < PORT + 30) {
    const prev = activePort;
    activePort += 1;
    ALLOWED_HOSTS = new Set([`127.0.0.1:${activePort}`, `localhost:${activePort}`]);
    console.warn(`[server] Port ${prev} jest zajęty — próbuję ${activePort}…`);
    srv.listen(activePort, '127.0.0.1');
    return;
  }
  console.error('[server]', err);
  process.exit(1);
});

srv.listen(activePort, '127.0.0.1', () => {
  const url = `http://localhost:${activePort}`;
  console.log(`${state.realm} działa: ${url}  (dane z ${claudeDir})`);
  if (process.argv.includes('--open')) {
    spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
  }
});
