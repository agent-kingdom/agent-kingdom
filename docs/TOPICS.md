# "Topics" Panel — Concepts & Workflow

> 🇵🇱 **Wersja polska:** [`TOPICS.pl.md`](TOPICS.pl.md) · **Architecture:** [`ARCHITECTURE.md`](ARCHITECTURE.md) · **Theme creation:** [`THEMES.md`](THEMES.md)

The left **Topics** panel provides real-time visibility into project status by bridging the topics registry (`~/.claude/stan-repo/tematy.json`) with the physical state of local Git repositories and open ports on disk.

## 1. Panel Layout (Top to Bottom)

1. **Search (`Search topics / descriptions…`):** Live-filters cards by name, goal, ClickUp ID, notes, and branch names, highlighting matched queries with yellow tags (`<mark class="tp-hl">`).
2. **Current Work:** Active directories and worktrees grouped by project. Worktrees already merged into master are moved to a collapsible subsection: `✓ Already in master — ready to close`.
3. **Warnings:** High-level project warnings (WIP limits exceeded, uncommitted changes outside tracked topics, orphaned branches).
4. **Topic Status Sections:**
   - `In progress` (`w-pracy`)
   - `Waiting for you` (`czeka-na-ciebie`)
   - `Waiting for someone` (`czeka-na-kogos` — e.g. handed over for PR/merge review)
   - `Deferred / Shelved` (`odlozony` — collapsed by default)
   - `Completed` (`zakonczony` — collapsed by default)
5. **Repositories & Foldery:** Full inventory of all checkouts and worktrees on disk.

## 2. Branch Statuses (Evaluated 100% Offline)

- **`merged` (`✓ merged`):** The branch contains its own commits (verified via reflogs in `.git/logs/refs/heads/<branch>`) and its tip is an ancestor of the default branch (`origin/main` or `origin/master`).
- **`base` (`○ from master (0 commits)`):** Freshly created branch matching the main branch tip with no commits yet (never false-flagged as merged!).
- **`server` (`✓ on server`):** The tip commit is pushed to `origin/<branch>`, awaiting review/merge.
- **`unpushed` (`↑N unpushed`):** The branch has commits ahead of remote tracking.
- **`local-agreed` (`⌂ local only`):** Branch explicitly marked in registry as `lokalnie: true` (suppresses unpushed warnings).

## 3. Actions Available on Topic Cards (`POST /api/topics/action`)

- **`+ ClickUp / Goal` (`update-topic`):** Saves a single-sentence goal (`cel`), ClickUp task ID/url (`CU-...` + status), project name, and next step.
- **`Hand over for merge` (`handover-merge`):** Moves status to `czeka-na-kogos`, sets the reviewer (`defaultReviewer` from Settings), and sets ClickUp status to `ready for merge`.
- **`Shelve` / `Resume`:** 1-click toggling between `Deferred` (`odlozony`) and `In progress` (`w-pracy`).
- **`Close / worktree` (`close-topic` / `close-worktree`):**
  - Confirms there are no uncommitted changes or unpushed commits in the worktree,
  - Runs optional cleanup scripts (`worktreeCleanupCmd` from Settings) and `git worktree remove`,
  - Records a closure note with commit SHA and timestamp in `tematy.json`, moving the topic to `Completed`.

