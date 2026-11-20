'use strict';
// Model agenta: modelInfo(vendor, model) -> { id, label, family, tier }. Wspólne dla silnika i motywów, bez zależności
// (testy ładują ten plik w Node, stąd globalThis; w przeglądarce to window).
//   id      identyfikator z plików agenta, np. claude-opus-5-5; null, gdy modelu nie znamy
//   label   krótka nazwa na flagę i do opisów: Opus 5.5, GPT-5.6 Sol, Gemini 3.8 Flash; bez danych nazwa dostawcy
//   family  fable, opus, sonnet, haiku, claude, gpt, o, codex, gemini, grok, deepseek, mistral, llama, qwen, unknown
//   tier    status postaci: poor, modest, rich, royal (.ai/ateny/RIG.md, „Statusy modeli”)
// Rozpoznajemy po samej nazwie, bo dostawca nie przesądza o modelu: Antigravity uruchamia też Claude'a i GPT.
(() => {
  const VENDORS = { claude: 'Claude', codex: 'Codex', antigravity: 'Antigravity', gemini: 'Gemini', grok: 'Grok', deepseek: 'DeepSeek', mistral: 'Mistral', llama: 'Llama', qwen: 'Qwen' };
  const MAX_LABEL = 22; // najdłuższa znana nazwa: GPT Image 2.5 Sunburst
  // Wpisy, które znaczą „model nieznany”, a nie model o takiej nazwie.
  const NO_MODEL = /^$|^(?:<synthetic>|inherit|default|auto|unknown|none|null|undefined)$|placeholder/;
  const NOISE = /^(?:latest|preview|exp|experimental|beta|thinking|\d{3,8})$/; // znaczniki wydania, daty, rewizje
  const EFFORT = /^(?:minimal|low|medium|high|xhigh)$/; // przyrostek wysiłku w Antigravity: gemini-3.8-flash-high

  const CLAUDE_TIER = { fable: 'royal', opus: 'rich', sonnet: 'modest', haiku: 'poor' };
  // Rodziny bez własnego układu nazwy. rules: pierwszy pasujący wzorzec daje status, inaczej base.
  // Rangi poza specyfikacją: DeepSeek to tańszy model (poor), jego wersja rozumująca jest klasę wyżej.
  const FAMILIES = [
    { family: 'claude', re: /claude/, rules: [[/\binstant\b/, 'poor']], base: 'modest' },
    { family: 'o', re: /^o\d{1,2}(?:-|$)/, rules: [[/\bmini\b/, 'poor']], base: 'rich' },
    { family: 'codex', re: /^codex\b/, rules: [[/\bmini\b/, 'poor']], base: 'modest' },
    { family: 'gemini', re: /gemini/, effort: true, rules: [[/\b(?:lite|nano|8b)\b/, 'poor'], [/\b(?:pro|ultra)\b/, 'rich']], base: 'modest' },
    { family: 'grok', re: /grok/, rules: [[/\bmini\b/, 'poor'], [/\bfast\b/, 'modest']], base: 'rich' },
    { family: 'deepseek', re: /deepseek/, rules: [[/\b(?:reasoner|r\d)\b/, 'modest']], base: 'poor' },
    { family: 'mistral', re: /mistral|mixtral|codestral|devstral|magistral|pixtral/, rules: [[/\b(?:tiny|small|mini|7b)\b/, 'poor'], [/\blarge\b/, 'rich']], base: 'modest' },
    { family: 'llama', re: /llama/, rules: [[/\b(?:scout|tiny|[1-9]b|1[0-3]b)\b/, 'poor'], [/\b(?:behemoth|405b)\b/, 'rich']], base: 'modest' },
    { family: 'qwen', re: /qwen/, rules: [[/\b(?:turbo|mini|lite|flash)\b/, 'poor'], [/\bmax\b/, 'rich']], base: 'modest' },
  ];
  const LABEL_FIX = [[/^Deepseek/, 'DeepSeek'], [/^O(?=\d)/, 'o'], [/^Llama(?=\d)/, 'Llama '], [/Flash Lite/, 'Flash-Lite']];

  function short(label) {
    if (label.length <= MAX_LABEL) return label;
    const cut = label.slice(0, MAX_LABEL);
    const sp = cut.lastIndexOf(' ');
    return `${cut.slice(0, sp > 8 ? sp : MAX_LABEL - 1).trimEnd()}…`;
  }

  // Słowa nazwy z wielkiej litery, bez dat, rewizji i znaczników wydania.
  function words(rest, effort = false) {
    const out = [];
    let date = false; // po dacie albo znaczniku idą jej dalsze człony: preview-06-17
    for (const w of rest.split('-')) {
      if (!w) continue;
      if (NOISE.test(w) || (effort && EFFORT.test(w)) || (date && /^\d\d$/.test(w))) {
        date = true;
        continue;
      }
      date = false;
      out.push(w.charAt(0).toUpperCase() + w.slice(1));
    }
    return out;
  }
  const label = (list) => short(LABEL_FIX.reduce((s, [re, to]) => s.replace(re, to), list.join(' ')));
  const version = (major, minor) => (major ? ` ${major}${minor ? `.${minor}` : ''}` : '');

  // claude-opus-5-5, claude-sonnet-4-20250514; starszy zapis ma numer przed nazwą: claude-3-5-sonnet-20241022.
  function claude(s) {
    const m = /(?:^|[^a-z])(fable|opus|sonnet|haiku)(?![a-z])(?:-(\d{1,2})(?:[-.](\d{1,2}))?(?!\d))?/.exec(s);
    if (!m) return null;
    const family = m[1];
    const old = m[2] ? null : /claude-(\d{1,2})(?:[-.](\d{1,2}))?-(?:fable|opus|sonnet|haiku)/.exec(s);
    const ver = m[2] ? version(m[2], m[3]) : old ? version(old[1], old[2]) : '';
    return { label: `${family.charAt(0).toUpperCase()}${family.slice(1)}${ver}`, family, tier: CLAUDE_TIER[family] };
  }

  // gpt-5.4, gpt-5.1-codex-mini, gpt-4o-mini. Rangi linii Sol, Terra, Luna i Astra wg katalogu Codex (models_cache.json):
  // Sol to podstawowy „workhorse”, Terra „balanced”, Luna „fast and affordable”, Astra „frontier”, ponad podstawowym,
  // czyli odpowiednik Fable.
  function gpt(s) {
    const m = /(?:^|[^a-z])(?:chat)?gpt-?(\d[\d.]*[a-z]?)?(?:-(.+))?$/.exec(s);
    if (!m) return null;
    const [, ver = '', rest = ''] = m;
    const list = words(rest, true);
    const major = parseFloat(ver);
    let tier = major >= 5 ? 'rich' : 'modest';
    if (/\b(?:mini|nano|luna|reserve)\b/.test(rest) || major < 4) tier = 'poor';
    else if (/\bterra\b/.test(rest)) tier = 'modest';
    else if (/\bastra\b/.test(rest)) tier = 'royal';
    return { label: label([ver ? `GPT-${ver}` : 'GPT', ...list]), family: 'gpt', tier };
  }

  function family(s) {
    const f = FAMILIES.find((x) => x.re.test(s));
    if (!f) return null;
    const rule = f.rules.find(([re]) => re.test(s));
    return { label: label(words(s.slice(s.search(f.re)), f.effort)), family: f.family, tier: rule ? rule[1] : f.base };
  }

  function vendorName(vendor) {
    const v = String(vendor ?? '').trim().toLowerCase();
    return VENDORS[v] || (v ? short(v.charAt(0).toUpperCase() + v.slice(1)) : VENDORS.claude);
  }

  globalThis.modelInfo = (vendor, model) => {
    const id = typeof model === 'string' ? model.trim() : '';
    // Bez dopisków sposobu dostępu: claude-opus-5-5[1m], claude-opus-4-5@20251101, x-ai/grok-4, ...-v1:0.
    const s = id.toLowerCase().replace(/\[[^\]]*\]$/, '').replace(/[@:].*$/, '').replace(/[_\s]+/g, '-').split('/').pop();
    if (NO_MODEL.test(s)) return { id: null, label: vendorName(vendor), family: 'unknown', tier: 'modest' };
    return { id, ...(claude(s) || gpt(s) || family(s) || { label: label(words(s)) || short(id), family: 'unknown', tier: 'modest' }) };
  };
})();
