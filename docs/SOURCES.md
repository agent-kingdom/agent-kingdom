# How Agent Kingdom Knows What Your Agents Are Doing

> 🇵🇱 **Polska wersja:** [`SOURCES.pl.md`](SOURCES.pl.md)

Agent Kingdom does not plug into the agents. It **only reads files they already write on your disk**, about once a second, and turns them into the map. Nothing is sent anywhere, with one exception described under [Treasury](#treasury-plan-limits): the live Claude limits request.

Large files are read from the end and then followed as they grow (like `tail -f`), so a long session costs almost nothing to watch.

---

## Statuses at a glance

| Status | What it means | On the map |
| --- | --- | --- |
| **busy** | the agent is working (a tool call is running or just finished) | walks to the place of its current activity |
| **waiting** | the agent needs your decision (approval, question) | kneels at the Palace / Bouleuterion / Client Armchair and rings the gong |
| **idle** | turn finished, waiting for your next message | rests at the Encampment / Symposium / Nap Nook |
| **dormant** | idle and silent for 15 minutes (probably closed) | dozes, "zzz" |

What the agent is doing (code, reading, tests, database, docs, graphics, git, web) is recognized from the **tool it uses** and its arguments — e.g. `Edit` on a file is code, `Bash` with `npm test` is tests, `git push` is shipping. The rules are in [`lib/classify.mjs`](../lib/classify.mjs).

---

## Claude Code

Reader: [`lib/collector.mjs`](../lib/collector.mjs). Works for the CLI, the VS Code extension and the desktop app — they all write the same files.

| File | What we take from it |
| --- | --- |
| `~/.claude/sessions/<pid>.json` | which sessions are alive, their folder and status (`busy` / `idle` / `waiting`) |
| `~/.claude/projects/<folder>/<session>.jsonl` | the transcript: tool calls (activity), title, last prompt, **model** and **effort**, task list (`TodoWrite`), approved plan |
| `<session>/subagents/agent-*.jsonl` (+ `meta.json`) | **subagents** — each becomes a helper in the squad, with its own activity and model |
| `<session>/subagents/workflows/wf_*/` | **workflow agents** — helpers too; the workflow name and agent count come from its script |
| `<session>/workflows/wf_*.json` | the workflow has ended (completed or killed) |
| `~/.claude/plans/*.md`, `<project>/.ai/tasks/*/plan.md` | plans shown in the side panel |

**When the status is missing.** Some apps (e.g. Code in the Claude desktop app) do not write a status and keep the process alive after the window is closed. Then we infer it from the transcript: a running tool call or a write in the last 60 seconds means **busy**; otherwise **idle**; after 15 minutes of silence **dormant**. An unknown status is never shown as busy.

**Helpers.** A subagent without writes for 12 minutes (and with no running tool) counts as finished; after 20 minutes it is not shown at all. Pressing Esc or stopping a task ends it immediately.

---

## Codex

Reader: [`lib/sources/codex.mjs`](../lib/sources/codex.mjs). CLI and Codex Desktop.

| File | What we take from it |
| --- | --- |
| `~/.codex/state_*.sqlite` (Codex Desktop, newer CLI) | list of threads: id, folder, title, last activity |
| `~/.codex/session_index.jsonl` (older CLI) | the same, for older versions |
| `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl` | events of a thread: prompts, commands, file changes, web searches, MCP calls; **model** from `turn_context` |

- **Status:** `task_started` → busy, `task_complete` / `turn_aborted` → idle. Codex does not record waiting for approval in a way we can read, so Codex agents are never shown as *waiting*.
- A thread with no activity for 60 minutes disappears from the map.
- Codex sessions are single leaders — Codex has no subagents we could see.
- Reading the SQLite database needs Node **22.5+** (`node:sqlite`); with older Node, the JSONL index is used.

---

## Antigravity

Reader: [`lib/sources/antigravity.mjs`](../lib/sources/antigravity.mjs).

| File | What we take from it |
| --- | --- |
| `~/.gemini/antigravity/brain/<id>/.system_generated/logs/transcript.jsonl` (also `antigravity-ide/`) | conversation steps: tool calls and their arguments, so activity and working folder |
| `~/.gemini/antigravity/conversations/<id>.db` | **model** of each turn (e.g. `gemini-3.8-flash-high`, `claude-opus-5-5-medium` — the suffix is the effort level) |

- **Status:** a tool call → busy; `ask_question` / `ask_permission` → **waiting**; a finished step (`DONE`) → idle.
- The working folder is taken from absolute paths in tool arguments (Antigravity does not write it down directly).
- The conversation database belongs to the running app, so we open it read-only and *immutable* (no locks). The newest turns may show up a few seconds late. Old conversations in the `.pb` format have no readable model.
- Reading the model needs Node **22.5+**. A conversation idle for 60 minutes disappears from the map.

---

## Treasury (plan limits)

Reader: [`lib/treasury.mjs`](../lib/treasury.mjs). The plate shows **how much of each subscription window is left** and when it resets, plus **which sessions spend the most**.

### Claude

Three sources, the freshest wins:

1. **Status line (skarbnik).** Claude Code hands its status-line script the current `rate_limits` (5-hour and weekly window: used %, reset time). If you turn it on in the app, Agent Kingdom installs [`tools/skarbnik.mjs`](../tools/skarbnik.mjs) as the status line in `~/.claude/settings.json` (backup: `settings.json.agent-kingdom.bak`; an existing status line keeps working behind it). It writes `~/.claude/agent-kingdom/limits.json`. Fresh only while some Claude Code session is running.
2. **`~/.claude.json` → `cachedUsageUtilization`.** Claude Code stores the same numbers there whenever it fetches usage itself (`/usage`, limit warnings, the IDE usage view).
3. **Live request.** Every 15 minutes Agent Kingdom asks `api.anthropic.com/api/oauth/usage` — the same read-only request `/usage` makes — with the access token Claude Code already keeps in `~/.claude/.credentials.json`. The token is never refreshed or changed here; if it is missing or expired the request is skipped. After an error (401, 429, network) it waits 30 minutes and honours `Retry-After`. **This is the only network request Agent Kingdom makes.**

**Who spends.** Each assistant message in a Claude transcript records its tokens (`message.usage`). We weight them by rough relative price (input 1, cache write 1.25, cache read 0.1, output 5, times the model family: Opus 5, Sonnet 3, Haiku 1) and sum them per session over the last 5 hours. Anthropic does not publish how many tokens make 1% of a window, so Agent Kingdom **learns** it: two limit readings of the same window and the weighted spend between them give "percent per unit". Between readings the plate shows an estimate. A session's share is therefore an estimate, not an invoice.

### Codex

The newest rollout file in `~/.codex/sessions` carries `rate_limits` in every `token_count` event: primary and secondary window (used %, window length, reset time), plus plan type and credits. No setup needed.

- Nothing is calculated: we take the last `rate_limits` record from the newest rollout file, exactly as OpenAI reported it to Codex. Left = 100 − used %.
- A window up to 6 hours long is shown as the 5-hour window, one of about 7 days as the weekly window.
- The reading is as fresh as the last Codex turn. If the reset time has already passed, the window is shown as full with a "?" (the real use since the reset is unknown until Codex works again).
- Credits are shown when the plan has them (balance or unlimited).

### Antigravity

Antigravity keeps the signed-in user's status in its settings database (`~/.config/Antigravity/User/globalStorage/state.vscdb` on Linux; `~/Library/Application Support/Antigravity/…` on macOS; `%APPDATA%\Antigravity\…` on Windows), key `antigravityUnifiedStateSync.userStatus`. It lists models with their remaining quota and reset time, and the plan name. Nothing is calculated here either — these are the numbers Antigravity itself shows:

- each model carries the **remaining fraction** of its quota (no value = used up) and its reset time;
- models are grouped into families by the first word of the name (Gemini, Claude, GPT-OSS…); a family shows its **tightest** model;
- families with the same remaining share and reset time are one shared pool, so they are merged into one bar (e.g. "Claude · GPT-OSS");
- a model past its reset time is shown as full, even if Antigravity has not refreshed the value yet.

Reading the database needs Node **22.5+**. The format is internal and undocumented — if it changes, the bar simply disappears instead of showing wrong numbers.

### Who spends — Claude only

The per-session share is computed only from Claude transcripts. Codex and Antigravity report their limits as a whole, without a split per conversation, so their sessions have no share on the plate.

---

## Privacy

- Everything is read locally; the server listens only on `127.0.0.1`.
- Only one request leaves your computer: the Claude limits request above, to Anthropic, with your own token. Without a token it is not made.
- Agent Kingdom never writes to agents' files. The only files it changes outside its own folder are the ones you turn on in Settings: the `topics-tracker` skill in `~/.claude/skills/` and the status line in `~/.claude/settings.json` (both removable from the app).
