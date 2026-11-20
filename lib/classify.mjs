// Converts raw agent actions (tool calls) into an office "room" (zone) and a short description in Polish.
import path from 'node:path';
import os from 'node:os';

const WRITING_EXT = /\.(md|mdx|markdown|txt|rst|adoc|docx?|odt|rtf|eml|tex)$/i;
const DESIGN_EXT = /\.(svg|png|jpe?g|gif|webp|avif|ico|css|scss|sass|less|fig|sketch|psd|ai|xd)$/i;
const IMAGE_EXT = /\.(svg|png|jpe?g|gif|webp|avif|ico)$/i;

// Bash: the zone is determined by the command verb (after unwrapping wrappers like sudo, env, docker exec, sh -c),
// not by words in arguments, grep patterns, filenames, or heredoc contents.
const DB_CLIENTS = new Set(['psql', 'pg_dump', 'pg_dumpall', 'pg_restore', 'mysql', 'mysqldump', 'mariadb', 'mariadb-dump', 'sqlite', 'sqlite3', 'redis-cli', 'mongo', 'mongosh', 'mongodump', 'mongorestore', 'clickhouse-client', 'duckdb', 'sqlcmd']);
const SHIP_CMDS = new Set(['vercel', 'netlify', 'flyctl', 'fly', 'kubectl', 'helm', 'terraform', 'ansible-playbook', 'rsync', 'scp', 'sftp']);
const SHIP_GIT = new Set(['commit', 'push', 'merge', 'rebase', 'cherry-pick', 'pull']);
const DESIGN_CMDS = new Set(['convert', 'magick', 'mogrify', 'identify', 'ffmpeg', 'inkscape', 'rsvg-convert', 'optipng', 'pngquant', 'cwebp', 'svgo', 'gimp']);
const BROWSER_CMDS = new Set(['curl', 'wget', 'http', 'https', 'httpie', 'xh', 'lynx', 'w3m', 'playwright', 'puppeteer', 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'firefox', 'lighthouse', 'xdg-open']);
const RESEARCH_CMDS = new Set(['grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'find', 'fd', 'ls', 'cat', 'bat', 'head', 'tail', 'less', 'more', 'wc', 'tree', 'jq', 'yq', 'stat', 'file', 'du', 'diff', 'awk', 'realpath', 'readlink', 'which', 'zcat', 'zgrep', 'xxd', 'hexdump', 'strings', 'cmp', 'md5sum', 'sha256sum']);
const RESEARCH_GIT = new Set(['log', 'diff', 'show', 'status', 'blame', 'grep', 'branch', 'ls-files', 'ls-tree', 'rev-parse', 'rev-list', 'remote', 'describe', 'shortlog', 'reflog', 'cat-file', 'show-ref', 'for-each-ref', 'merge-base', 'name-rev', 'tag']);
// Do not determine the zone: skipped when looking for the first "real" command.
const NEUTRAL = new Set(['cd', 'pushd', 'popd', 'export', 'set', 'unset', 'shopt', 'source', '.', 'true', 'false', ':', 'echo', 'printf', 'sleep', 'test', '[', '[[', 'read', 'local', 'declare', 'typeset', 'readonly', 'trap', 'ulimit', 'umask', 'wait', 'command', 'type', 'continue', 'break', 'return', 'exit', 'shift']);
const RUNNERS = new Set(['npm', 'pnpm', 'yarn', 'bun', 'make', 'just']);
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', 'esac', '!', '{', '}']);
// Wrappers stripped before the command verb: [options with a separate argument value, number of positional words to skip].
const WRAPPERS = new Map(Object.entries({
  sudo: [/^-[ugpCDhRrTU]$/, 0], env: [/^-[uCS]$/, 0], timeout: [/^(-[sk]|--signal|--kill-after)$/, 1],
  nice: [/^-n$/, 0], ionice: [/^-[cnp]$/, 0], nohup: [null, 0], time: [null, 0], exec: [/^-a$/, 0],
  builtin: [null, 0], stdbuf: [null, 0], xargs: [/^-[EIdLnPs]$/, 0],
  npx: [/^(-p|--package)$/, 0], pnpx: [null, 0], bunx: [null, 0], watch: [/^-[nd]$/, 0],
}));
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*\+?=/;
const HEREDOC = /^<<(-?)[ \t]*(?:'([^'\n]*)'|"([^"\n]*)"|\\?([^\s;&|<>()]+))/;
// Sequences of ordinary word characters (outside quotes and inside "…") — appended in chunks, not character by character.
const PLAIN = /[^\s'"\\$`<>|&;()#]+/y;
const DQ_PLAIN = /[^"\\$`]+/y;

// Order matters: the first matching rule wins. The keyword must start at a word boundary
// (?<![\p{L}\p{N}_]) and usually end before a non-letter (?!\p{L}). A plain \b treats "ą", "ł" as
// whitespace, so "pożądane" would match "dane", and "Postgresa" would match "post".
const TASK_RULES = [
  ['bug', 'Naprawa', /(?<![\p{L}\p{N}_])(bug|debug|fix(es|ed|ing|y|ów|a|u|em)?(?!\p{L})|hotfix|napraw(?!d)|błąd|błęd|bład|blad|bled|regres|crash|nie (za)?dzia[łl]a|usterk|awari|zepsu|broken|error(s|y|ów|a|u|em)?(?!\p{L})|exceptions?(?!\p{L})|(?<!(bez|ma|żaden|zaden|żadnego|zadnego) )problem(y|u|ów|em|ami|ach|om|ie|s)?(?!\p{L})|zawies(za|ił|iła|iło|iły)(?!\p{L}))/iu],
  ['content', 'Treść', /(?<![\p{L}\p{N}_])(post(s|a|y|u|ów|em|ach|ami|om)?(?![\p{L}-])|linkedin|artykuł|artykul|article|newsletter|e-?mail|wpis(y|u|ów|em|ach|ami)?(?!\p{L})|blog|copy(writing)?(?!\p{L})|tekst(y|u|ów|em|ach|ami|om)?(?!\p{L})|ogłoszen|ogloszen|prezentacj|slajd|dokumentacj)/iu],
  ['design', 'Grafika / UI', /(?<![\p{L}\p{N}_])(grafik|infografik|logo(typ\p{L}*)?(?!\p{L})|ikon|favicon|baner|banner|design|redesign|makiet|mockup|ui(?![\p{L}\p{N}])|ux(?!\p{L})|wizualiz|styl(e|es|u|ów|i|em|ach|ami|ing|izacj\p{L}*|owani\p{L}*)?(?!\p{L})|css(?!\p{L})|wygl[aą]d(u|em|zie)?(?!\p{L})|kolor(y|ów|ami|ystyk\p{L}*)?(?!\p{L})|animacj|layout|figma)/iu],
  ['data', 'Dane / raport', /(?<![\p{L}\p{N}_])(raport|report|statystyk|analiz|analy[sz](is|e|es|ed|ing)(?!\p{L})|(?<!na )baz(a|y|ie|ę|e|ą|ach|ami|om)?(?!\p{L})|sql|dane(?!\p{L})|metryk|kpi(?!\p{L})|wykres|zestawieni|csv(?!\p{L})|excel(a|u|em|ach|ow\p{L}*)?(?!\p{L})|arkusz)/iu],
  ['ship', 'Wdrożenie', /(?<![\p{L}\p{N}_])(deploy|wdroż|wdroz|release|pipeline|merge|mergu|(nieza|za)?commit|ci\/cd|na (serwer|produkcj))/iu],
  ['code', 'Programowanie', /(?<![\p{L}\p{N}_])(refaktor|refactor|przepisanie kodu|martwy kod|dead code)/iu],
  ['research', 'Research', /(?<![\p{L}\p{N}_])(research|z?bada(j|ć|c|nie|nia|niu|ł|ła|li)(?!\p{L})|sprawdź|sprawdz|porówn|porown|przegl[aą]d(?!ar)|audyt|audit|review|zrozum|wyjaśn|wyjasn|jak działa|co to (jest|są)|dlaczego|explor|investigat)/iu],
  ['feature', 'Funkcjonalność', /(?<![\p{L}\p{N}_])(feature|feat(?!\p{L})|funkcj|moduł|modul|widok|ekran|endpoint|harmonogram|implement|doda(j|nie|nia|ć)|zbuduj|zbudow|budow(a|ę|y|ie)(?!\p{L})|poc(?!\p{L})|mvp|formularz|komponent|component|widget|stwórz|utwórz|utworzeni|stworzeni|obsług)/iu],
];
// Uppercase HTTP methods ("endpoint POST") are neither posts nor content.
const HTTP_METHODS = /\b(GET|POST|PUT|PATCH|DELETE)\b/g;
// File paths and filenames in prose ("src/common/calculator.css", "script.js") do not indicate the task type.
// A single word (e.g. branch name "feature/x") is preserved as a whole.
const PATHLIKE = /(?<!\S)(?:[~.]{0,2}\/\S*|\S*\/\S*\/\S*|\S+\.[A-Za-z][A-Za-z0-9]{0,5}(?=[\s,;:!?)]|$))/g;

const ZONE_TASK = {
  code: ['code', 'Programowanie'],
  research: ['research', 'Research'],
  writing: ['content', 'Treść'],
  design: ['design', 'Grafika / UI'],
  data: ['data', 'Dane / raport'],
  ship: ['ship', 'Wdrożenie'],
  terminal: ['ops', 'Skrypty / ops'],
  browser: ['research', 'Research w sieci'],
};
// Zone weight when inferring the task type from action counts: reading and web requests accompany all tasks,
// so they carry less weight than writing code, prose, or graphics.
const ZONE_WEIGHT = { code: 3, writing: 3, design: 3, data: 2, ship: 2, terminal: 1, browser: 0.5, research: 0.3 };

// Project colors: twelve with the highest perceptual difference (CIEDE2000 between any pair ≥ 26; the former
// Tailwind palette had "almost identical" pairs, e.g. yellow and amber with ΔE 10). The same list is in config.local.json and themes.js.
const PALETTE = ['#2563eb', '#a512a5', '#e278aa', '#12a588', '#fa5238', '#f9bb10', '#972030', '#86db06', '#f4f1ea', '#1f2230', '#976820', '#10bbf9'];

export function clip(s, n = 80) {
  if (s == null) return null;
  s = String(s).replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

// Model identifier from agent files or null. Rendered in SVG maps, so only characters commonly found in model names
// are allowed; also discards synthetic placeholders like "<synthetic>" from records not written by any model.
export const modelId = (m) => (typeof m === 'string' && /^[\w.:@/[\]+-]{1,100}$/.test(m) ? m : null);

const base = (p) => (p ? path.basename(String(p)) : '');
const z = (zone, label) => ({ zone, label: clip(label, 80) });

function host(url) {
  try { return new URL(url).host; } catch { return clip(url, 40); }
}

const fileZoneOf = (f) => (WRITING_EXT.test(f) ? 'writing' : DESIGN_EXT.test(f) ? 'design' : 'code');

function fileZone(file, verb) {
  const f = String(file || '');
  return z(fileZoneOf(f), `${verb} ${base(f)}`);
}

// Skips heredoc content starting at line `i`; returns the position after the closing delimiter.
function skipHeredocs(src, i, docs) {
  for (const { delim, strip } of docs) {
    while (i < src.length) {
      const j = src.indexOf('\n', i);
      const line = src.slice(i, j < 0 ? src.length : j);
      i = j < 0 ? src.length : j + 1;
      if ((strip ? line.replace(/^\t+/, '') : line) === delim) break;
    }
  }
  return i;
}

// $((…)) is arithmetic, not a command: returns the position after the closing "))".
function skipArith(src, i) {
  let n = 0;
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === '(') n += 1;
    else if (src[j] === ')' && --n === 0) return j + 1;
  }
  return src.length;
}

// Shell mini-lexer: splits a command line into simple commands { w, r, pipe, sub }. Words in w have
// quotes removed and redirections stripped (redirects go into r as { op, to }); heredoc bodies and comments are skipped.
// Command substitutions $(…), `…`, <(…) (including inside "…") form separate commands with sub: true, while the outer
// command continues with a placeholder in the word: "PGPASSFILE=/run/user/$(id -u)/x psql …" remains psql.
// pipe = command receives input from a pipe.
export function shellCommands(src) {
  src = String(src || '');
  const cmds = [];
  const stack = []; // outer commands waiting for the end of command substitution
  let words = [];
  let redirs = [];
  let word = null;
  let target = null; // redirection waiting for a filename
  let pipe = false;
  let dq = false; // inside "…"
  let depth = 0; // standard parentheses opened inside current substitution: ")" closes parentheses, not the substitution
  let docs = [];
  const add = (s) => { word = (word ?? '') + s; };
  const endWord = () => {
    if (word === null) return;
    if (target) target.to = word;
    else words.push(word);
    word = null;
    target = null;
  };
  const endCmd = (nextPipe = false) => {
    endWord();
    if (words.length) cmds.push({ w: words, r: redirs, pipe, sub: stack.length > 0 });
    words = [];
    redirs = [];
    target = null;
    pipe = nextPipe;
  };
  const open = (kind) => {
    stack.push({ words, redirs, word, target, pipe, dq, depth, kind });
    words = [];
    redirs = [];
    word = null;
    target = null;
    pipe = false;
    dq = false;
    depth = 0;
  };
  const close = () => {
    endCmd();
    const f = stack.pop();
    ({ words, redirs, target, pipe, dq, depth } = f);
    word = (f.word ?? '') + (f.kind === '`' ? '`…`' : `${f.kind}…)`);
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '$' && d === '(' && src[i + 2] === '(') {
      add('$((…))');
      i = skipArith(src, i);
    } else if (d === '(' && (c === '$' || (!dq && (c === '<' || c === '>')))) {
      open(`${c}(`);
      i += 2;
    } else if (c === '`') {
      if (stack.at(-1)?.kind === '`') close();
      else open('`');
      i += 1;
    } else if (dq) {
      if (c === '"') {
        dq = false;
        i += 1;
      } else if (c === '\\' && '"\\$`\n'.includes(d)) {
        if (d !== '\n') add(d);
        i += 2;
      } else {
        DQ_PLAIN.lastIndex = i + 1;
        const j = i + 1 + (DQ_PLAIN.exec(src)?.[0].length ?? 0);
        add(src.slice(i, j));
        i = j;
      }
    } else if (c === '\\') {
      if (d !== '\n') add(d ?? '');
      i += 2;
    } else if (c === "'") {
      const j = src.indexOf("'", i + 1);
      const end = j < 0 ? src.length : j;
      add(src.slice(i + 1, end));
      i = end + 1;
    } else if (c === '"') {
      add('');
      dq = true;
      i += 1;
    } else if (c === '\n') {
      endCmd();
      i = docs.length ? skipHeredocs(src, i + 1, docs) : i + 1;
      docs = [];
    } else if (c === ' ' || c === '\t' || c === '\r') {
      endWord();
      i += 1;
    } else if (c === '#' && word === null) {
      const j = src.indexOf('\n', i);
      i = j < 0 ? src.length : j;
    } else if (c === '<' && d === '<') {
      endWord();
      const m = src[i + 2] === '<' ? null : HEREDOC.exec(src.slice(i, i + 300));
      if (m) {
        docs.push({ delim: m[2] ?? m[3] ?? m[4], strip: m[1] === '-' });
        redirs.push({ op: '<<', to: null });
      } else {
        target = { op: '<<<', to: null };
        redirs.push(target);
      }
      i += m ? m[0].length : 3;
    } else if (c === '>' || c === '<' || (c === '&' && d === '>')) {
      if (word !== null && /^\d+$/.test(word)) word = null; // file descriptor in "2>" is not an argument
      endWord();
      let j = c === '&' ? i + 1 : i;
      const op = src[j++];
      if (src[j] === '>' || src[j] === '|') j += 1;
      if (src[j] === '&') { // 2>&1, >&- descriptor duplication, without target file
        i = j + /^&(\d+|-)?/.exec(src.slice(j, j + 12))[0].length;
      } else {
        target = { op, to: null };
        redirs.push(target);
        i = j;
      }
    } else if (c === '|') {
      endCmd(d !== '|');
      i += d === '|' || d === '&' ? 2 : 1;
    } else if (c === '(') {
      endCmd();
      if (stack.length) depth += 1;
      i += 1;
    } else if (c === ')') {
      if (stack.length && !depth && stack.at(-1).kind !== '`') close();
      else {
        endCmd();
        if (depth) depth -= 1;
      }
      i += 1;
    } else if (c === '&' || c === ';') {
      endCmd();
      i += d === c ? 2 : 1;
    } else {
      PLAIN.lastIndex = i + 1;
      const j = i + 1 + (PLAIN.exec(src)?.[0].length ?? 0);
      add(src.slice(i, j));
      i = j;
    }
  }
  while (stack.length) close();
  endCmd();
  return cmds;
}

const cmdName = (w) => base(w || '').toLowerCase();

// Advances the index past options (and their values); stops at the first positional word.
function skipOpts(w, k, valued) {
  while (k < w.length && w[k].startsWith('-') && w[k] !== '--') {
    const opt = w[k++];
    if (valued?.test(opt)) k += 1;
  }
  return w[k] === '--' ? k + 1 : k;
}

// Unwraps command wrappers and returns a list of "actual" commands (e.g. sh -c 'a && b' yields two).
function unwrap(cmd, depth = 0) {
  let w = cmd.w;
  let k = 0;
  for (;;) {
    while (k < w.length && (ASSIGN.test(w[k]) || KEYWORDS.has(w[k]))) k += 1;
    const spec = k < w.length ? WRAPPERS.get(cmdName(w[k])) : null;
    if (!spec) break;
    k = skipOpts(w, k + 1, spec[0]) + spec[1];
  }
  w = w.slice(k);
  const name = cmdName(w[0]);
  if (!w.length || ['for', 'case', 'select', 'function'].includes(name)) return [];
  const as = (words) => ({ ...cmd, w: words });
  // Commands parsed from strings (sh -c, ssh) inside command substitutions remain flagged as substitutions.
  const inner = (src) => (depth < 3 ? shellCommands(src).flatMap((c) => unwrap(cmd.sub ? { ...c, sub: true } : c, depth + 1)) : []);
  if (/^(ba|z|da|k)?sh$/.test(name)) {
    const c = w.findIndex((x, n) => n > 0 && /^-[a-z]*c[a-z]*$/.test(x));
    if (c > 0 && w[c + 1] != null) return inner(w[c + 1]);
    const script = skipOpts(w, 1, null);
    if (w[script]) return unwrap(as(w.slice(script)), depth + 1);
  }
  if (name === 'docker' || name === 'podman' || name === 'docker-compose') {
    let n = name === 'docker' && w[1] === 'compose' ? 2 : 1;
    const compose = n === 2 || name === 'docker-compose';
    n = skipOpts(w, n, /^(-f|-p|-c|-H|--file|--project-name|--project-directory|--env-file|--profile|--context|--host)$/);
    if (w[n] === 'exec' || (compose && w[n] === 'run')) {
      n = skipOpts(w, n + 1, /^(-e|-w|-u|-l|-p|-v|--env|--env-file|--workdir|--user|--index|--name|--label|--publish|--volume|--entrypoint)$/) + 1;
      if (n < w.length) return unwrap(as(w.slice(n)), depth + 1);
    }
  }
  if (name === 'ssh') {
    const n = skipOpts(w, 1, /^-[bcDEeFIiJLlmOoPpQRSWw]$/) + 1;
    if (n < w.length) return [as(w), ...inner(w.slice(n).join(' '))];
  }
  if (name === 'git') {
    const n = skipOpts(w, 1, /^(-C|-c|--git-dir|--work-tree|--namespace|--exec-path)$/);
    w = ['git', ...w.slice(n)];
  }
  return [as(w)];
}

// git tag counts as "ship" only when creating, signing, or deleting a tag; listing and verifying are research.
// A file from redirection ("git tag > tags.txt") is not a command word, so it cannot be mistaken for a tag name.
function gitTagShips(args) {
  if (args.some((a) => /^(-[asdmuf]+|-m.+|--(annotate|sign|delete|message|force|local-user)(=.*)?)$/.test(a))) return true;
  if (args.some((a) => /^(-[lnv]\d*|--(list|verify))$/.test(a))) return false;
  return args.some((a, i) => !a.startsWith('-') && !/^--(contains|no-contains|points-at|merged|no-merged|sort|format|column)$/.test(args[i - 1] || ''));
}

function isData({ w }) {
  const name = cmdName(w[0]);
  if (DB_CLIENTS.has(name)) return true;
  if (['php', 'console', 'symfony'].includes(name) && w.some((x) => /^(dbal:run-sql|doctrine:query)/.test(x))) return true;
  return name === 'ssh' && w.some((x, i) => (x === '-L' ? /:(5432|3306|6379)$/.test(w[i + 1] || '') : /^-L.*:(5432|3306|6379)$/.test(x)));
}

function isShip({ w }) {
  const name = cmdName(w[0]);
  if (name === 'git') return SHIP_GIT.has(w[1]) || (w[1] === 'tag' && gitTagShips(w.slice(2)));
  if (name === 'gh') return ['pr', 'release', 'run'].includes(w[1]);
  if (SHIP_CMDS.has(name) || name.includes('deploy')) return true;
  if (!RUNNERS.has(name)) return false;
  const args = w.slice(1).filter((x) => !x.startsWith('-')); // "make >deploy.log" does not have deploy target
  const target = ['run', 'run-script'].includes(args[0]) ? args[1] : args[0];
  return /^(deploy|release)/i.test(target || '') || (name !== 'make' && name !== 'just' && target === 'publish');
}

function isResearch({ w }) {
  const name = cmdName(w[0]);
  if (name === 'git') return RESEARCH_GIT.has(w[1]) || (['stash', 'worktree'].includes(w[1]) && ['list', 'show'].includes(w[2]));
  if (name === 'sed') return w.includes('-n') && !w.some((x) => /^(-i|--in-place)/.test(x));
  return RESEARCH_CMDS.has(name);
}

// File written via `cat > FILE <<…` or `… | tee FILE` (tee fed by heredoc, cat, echo, or printf).
// Only top-level commands outside substitutions are considered, so "echo "$(date)" | tee x.md" starts with echo.
function writeTarget(cmds) {
  for (let i = 0; i < cmds.length; i++) {
    const { w, r, pipe } = cmds[i];
    const name = cmdName(w[0]);
    let file = null;
    if (name === 'cat') {
      file = r.find((x) => x.op === '>')?.to ?? null;
    } else if (name === 'tee') {
      let j = i;
      while (j > 0 && cmds[j].pipe) j -= 1;
      const fed = r.some((x) => x.op === '<<' || x.op === '<<<') || (pipe && ['cat', 'echo', 'printf'].includes(cmdName(cmds[j].w[0])));
      file = fed ? w.slice(1).find((x) => !x.startsWith('-')) : null;
    }
    if (file && !file.startsWith('/dev/')) return file;
  }
  return null;
}

// Command in a variable: P='docker exec -i db psql'; $P <<SQL … — expands the previously assigned value.
function expandVars(cmds) {
  const vars = new Map();
  return cmds.map((c) => {
    if (c.w.every((x) => ASSIGN.test(x))) {
      for (const x of c.w) vars.set(x.slice(0, x.indexOf('=')).replace(/\+$/, ''), x.slice(x.indexOf('=') + 1));
      return c;
    }
    const m = /^\$\{?(\w+)\}?$/.exec(c.w[0]);
    const inner = m && vars.has(m[1]) ? shellCommands(vars.get(m[1])) : [];
    return inner.length === 1 ? { ...c, w: [...inner[0].w, ...c.w.slice(1)] } : c;
  });
}

export function bashCommandZone(command) {
  const cmd = String(command || '');
  const cmds = expandVars(shellCommands(cmd)).flatMap((c) => unwrap(c));
  const hasDbClient = cmds.some(({ w }) => w.some((x) => DB_CLIENTS.has(cmdName(x))));
  if (cmds.some(isData) || (hasDbClient && /\bSELECT\b[\s\S]+\bFROM\b/i.test(cmd))) return 'data';
  if (cmds.some(isShip)) return 'ship';
  if (cmds.some(({ w }) => DESIGN_CMDS.has(cmdName(w[0])))) return 'design';
  if (cmds.some(({ w }) => BROWSER_CMDS.has(cmdName(w[0])))) return 'browser';
  const top = cmds.filter((c) => !c.sub);
  const file = writeTarget(top);
  if (file) return fileZoneOf(file);
  // Research is determined by the first main command ("ls $(npm root -g)" is ls); substitution only when
  // nothing else is executed outside it ("x=$(git rev-parse HEAD)").
  const busy = ({ w }) => !NEUTRAL.has(cmdName(w[0]));
  const first = top.find(busy) ?? cmds.find(busy);
  return first && isResearch(first) ? 'research' : 'terminal';
}

function bashZone(input) {
  const cmd = String(input.command || '');
  const label = input.description || `$ ${cmd.split('\n')[0]}`;
  let zone = 'terminal';
  try { zone = bashCommandZone(cmd); } catch { /* unusual syntax — falls back to terminal */ }
  return z(zone, label);
}

function skillZone(skill = '') {
  const s = skill.toLowerCase();
  const label = `Skill: ${skill}`;
  if (/design|artifact|dataviz|diagram|frontend|\bui\b/.test(s)) return z('design', label);
  if (/prod|\bdb\b|sql|baz|data/.test(s)) return z('data', label);
  if (/commit|branch|galaz|gałąź|deploy|release|\bpr\b/.test(s)) return z('ship', label);
  if (/docx|pptx|pdf|xlsx|docs|writ|post|morning/.test(s)) return z('writing', label);
  if (/research|explore|review|security/.test(s)) return z('research', label);
  return z('brief', label);
}

function mcpZone(name) {
  const [, server = '', tool = ''] = name.split('__');
  const pretty = server.replace(/^claude_ai_/, '').replace(/[_-]+/g, ' ');
  const both = `${server} ${tool}`.toLowerCase();
  if (/claude_docs/.test(both)) return z('writing', 'Pisze dokument');
  if (/notion|gmail|mail|slack|calendar|confluence|drive|word/.test(both)) return z('writing', `${pretty}: ${tool}`);
  if (/database|postgres|mysql|sql|supabase|bigquery|snowflake|query/.test(both)) return z('data', `Zapytanie do bazy (${pretty})`);
  if (/browser|chrome|playwright|puppeteer/.test(both)) return z('browser', `Przeglądarka: ${tool}`);
  if (/computer/.test(both)) return z('browser', 'Steruje komputerem');
  if (/figma|canva|design|image|dalle|midjourney|replicate/.test(both)) return z('design', `${pretty}: ${tool}`);
  if (/github|gitlab|vercel|deploy|linear|jira/.test(both)) return z('ship', `${pretty}: ${tool}`);
  return z('research', `${pretty}: ${tool}`);
}

export function classifyToolUse(name, input) {
  input = input && typeof input === 'object' ? input : {};
  switch (name) {
    case 'Read':
      return IMAGE_EXT.test(input.file_path || '') ? z('design', `Ogląda ${base(input.file_path)}`) : z('research', `Czyta ${base(input.file_path)}`);
    case 'Grep': return z('research', `Szuka „${clip(input.pattern, 40)}”`);
    case 'Glob': return z('research', `Przegląda ${clip(input.pattern, 40)}`);
    case 'LS': return z('research', `Przegląda ${base(input.path)}`);
    case 'Edit':
    case 'MultiEdit': return fileZone(input.file_path, 'Edytuje');
    case 'Write': return fileZone(input.file_path, 'Zapisuje');
    case 'NotebookEdit': return z('code', `Edytuje notatnik ${base(input.notebook_path)}`);
    case 'Bash': return bashZone(input);
    case 'Monitor': return z('terminal', 'Obserwuje proces');
    case 'WebSearch': return z('browser', `Szuka w sieci: ${clip(input.query, 50)}`);
    case 'WebFetch': return z('browser', `Czyta ${host(input.url)}`);
    case 'Agent':
    case 'Task': return z('brief', `Deleguje: ${clip(input.description || input.subagent_type || 'zadanie', 50)}`);
    case 'Workflow': return z('brief', 'Prowadzi workflow agentów');
    case 'Skill': return skillZone(input.skill);
    case 'Artifact': return z('design', !input.action || input.action === 'publish' ? 'Publikuje stronę' : `Artifact: ${input.action}`);
    case 'DesignSync': return z('design', 'Synchronizuje design');
    case 'TodoWrite':
    case 'TaskCreate':
    case 'TaskUpdate': return z('brief', 'Planuje zadania');
    case 'EnterPlanMode':
    case 'ExitPlanMode': return z('brief', 'Układa plan');
    case 'AskUserQuestion': return z('brief', 'Pyta Cię o decyzję');
    case 'ToolSearch': return z('brief', 'Dobiera narzędzia');
    case 'SubagentHandback':
    case 'StructuredOutput': return z('brief', 'Oddaje wynik');
    case 'SendMessage': return z('brief', 'Pisze do innego agenta');
    case 'ScheduleWakeup':
    case 'CronCreate': return z('brief', 'Planuje kolejny krok');
    // Antigravity (Gemini):
    case 'run_command': return bashZone({ command: input.CommandLine, description: input.toolSummary || input.toolAction });
    case 'read_file':
    case 'view_file': {
      const rPath = input.Path || input.path || input.AbsolutePath || '';
      return IMAGE_EXT.test(rPath) ? z('design', `Ogląda ${base(rPath)}`) : z('research', `Czyta ${base(rPath)}`);
    }
    case 'grep_search': return z('research', `Szuka „${clip(input.Query, 40)}”`);
    case 'list_dir': return z('research', `Przegląda ${base(input.DirectoryPath)}`);
    case 'edit_file':
    case 'replace_file_content':
    case 'multi_replace_file_content': return fileZone(input.Path || input.path || input.TargetFile, 'Edytuje');
    case 'write_file':
    case 'write_to_file': return fileZone(input.Path || input.path || input.TargetFile, 'Zapisuje');
    case 'search_web': return z('browser', `Szuka w sieci: ${clip(input.query, 50)}`);
    case 'read_url_content': return z('browser', `Czyta ${host(input.Url)}`);
    case 'browser_subagent': return z('browser', `Przeglądarka: ${clip(input.TaskSummary || input.TaskName, 50)}`);
    case 'generate_image': return z('design', 'Generuje grafikę');
    case 'ask_question': return z('brief', 'Pyta Cię o decyzję');
    case 'ask_permission': return z('brief', 'Pyta o uprawnienie');
    case 'manage_task': return z('terminal', 'Zarządza procesem');
    case 'schedule': return z('brief', 'Planuje przypomnienie');
    // Codex:
    case 'exec':
    case 'exec_command': return bashZone({ command: input.command || input.cmd, description: input.description });
    case 'apply_patch': return fileZone(input.path || input.file_path, 'Edytuje');
    case 'FileChange': return fileZone(input.path, 'Zapisuje');
    case 'view_image':
    case 'ImageView': return z('design', `Ogląda ${base(input.path)}`);
    case 'WebSearch':
    case 'web.search': return z('browser', `Szuka w sieci: ${clip(input.query, 50)}`);
    case 'spawn_agent': return z('brief', 'Deleguje subagenta');
    case 'wait_agent': return z('brief', 'Czeka na subagenta');
    case 'send_message': return z('brief', 'Wysyła wiadomość');
    case 'update_plan': return z('brief', 'Aktualizuje plan');
  }
  if (name?.startsWith('mcp__')) return mcpZone(name);
  return z('brief', name || 'Pracuje');
}

// Task classification: first from title, then first prompt, then branch name; finally dominant room/zone
// (counts = null when action count is too low to infer).
export function classifyTask(parts, counts) {
  for (const raw of parts) {
    if (!raw) continue;
    let text = String(raw).trim().replace(HTTP_METHODS, ' ');
    if (/\s/.test(text)) text = text.replace(PATHLIKE, ' ');
    for (const [id, label, re] of TASK_RULES) if (re.test(text)) return { id, label };
  }
  const top = Object.entries(counts || {})
    .filter(([zone]) => ZONE_TASK[zone])
    .sort((a, b) => b[1] * (ZONE_WEIGHT[b[0]] ?? 1) - a[1] * (ZONE_WEIGHT[a[0]] ?? 1))[0];
  if (top) {
    const [id, label] = ZONE_TASK[top[0]];
    return { id, label };
  }
  return { id: 'other', label: 'Zadanie' };
}

// A project without a config entry is assigned a palette color not used by any configured or previously auto-colored project
// (starts from name hash, then picks the next available color). The selection persists until server restart.
const autoColors = new Map();
function autoColor(name, products) {
  if (autoColors.has(name)) return autoColors.get(name);
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const taken = new Set([...products.map((r) => String(r.color || '').toLowerCase()), ...autoColors.values()]);
  let color = PALETTE[h % PALETTE.length];
  for (let k = 0; k < PALETTE.length; k++) {
    const c = PALETTE[(h + k) % PALETTE.length];
    if (!taken.has(c)) { color = c; break; }
  }
  autoColors.set(name, color);
  return color;
}

export function productFor(cwd, products) {
  const p = String(cwd || '').trim();
  for (const r of products) if (r.re.test(p)) return { name: r.name, color: r.color };
  const home = os.homedir();
  if (!p || p === '/' || p === '.' || p === home || path.resolve(p) === home) {
    return { name: '~', color: autoColor('~', products) };
  }
  const name = path.basename(p) || 'inne';
  return { name, color: autoColor(name, products) };
}

export function featureFor(branch, cwd) {
  if (branch && !/^(main|master|develop|dev|trunk|HEAD)$/.test(branch)) return branch.split('/').pop();
  const m = /worktrees\/([^/]+)/.exec(String(cwd || ''));
  return m ? m[1] : null;
}
