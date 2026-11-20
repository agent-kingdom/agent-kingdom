#!/usr/bin/env node
// Skarbnik (treasurer): Claude Code status line script for Agent Kingdom.
// Claude Code runs the status line command with a JSON on stdin that includes `rate_limits` (5-hour and 7-day
// windows: used_percentage, resets_at). The skarbnik saves it to <claudeDir>/agent-kingdom/limits.json so the
// map can show what is left of the plan, then prints the status line: the user's previous status line command
// when there was one (installed by Agent Kingdom, see lib/treasury.mjs), otherwise a short summary.
// It never fails loudly: a status line must not break the session.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const claudeDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const dir = path.join(claudeDir, 'agent-kingdom');

let raw = '';
try { raw = fs.readFileSync(0, 'utf8'); } catch { /* no stdin */ }
let input = null;
try { input = JSON.parse(raw); } catch { /* not JSON */ }

if (input?.rate_limits && typeof input.rate_limits === 'object') {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'limits.json');
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ at: Date.now(), rate_limits: input.rate_limits }));
    fs.renameSync(tmp, file);
  } catch { /* the map just shows older data */ }
}

let previous = null;
try { previous = JSON.parse(fs.readFileSync(path.join(dir, 'skarbnik.json'), 'utf8')).previous; } catch { /* none */ }

if (previous?.command) {
  const r = spawnSync(previous.command, { input: raw, shell: true, encoding: 'utf8', timeout: 5000 });
  process.stdout.write(r.stdout || '');
} else {
  const left = (w) => (w && Number.isFinite(Number(w.used_percentage)) ? `${Math.round(100 - Number(w.used_percentage))}%` : '–');
  const rl = input?.rate_limits;
  const model = input?.model?.display_name || '';
  process.stdout.write(rl ? `${model}${model ? ' · ' : ''}zostało: 5 h ${left(rl.five_hour)} · tydzień ${left(rl.seven_day)}` : model);
}
