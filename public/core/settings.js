'use strict';
// Prosty panel administracyjny („Ustawienia” / „Settings”) rozwijany spod górnego paska HUD.
// Pozwala bez ręcznej edycji JSON-ów skonfigurować nazwę krainy, język (PL/EN), widoczne i domyślne skórki,
// listę projektów (nazwa, wzorzec folderu, kolor), opcje panelu Tematy oraz jednym kliknięciem zainstalować
// skill Claude Code (`topics-tracker`) prowadzący rejestr ~/.claude/stan-repo/tematy.json.
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);

  let isOpen = false;
  let state = null;
  let busy = false;
  let statusMsg = '';
  let statusErr = false;

  const DEFAULT_COLORS = ['#3b82f6', '#a855f7', '#f43f5e', '#22c55e', '#14b8a6', '#f59e0b', '#6366f1', '#ec4899'];

  function updateBrandLogo(logoUrl) {
    const wrap = $('#brandLogoWrap');
    if (!wrap) return;
    if (logoUrl) {
      wrap.innerHTML = `<img src="${logoUrl}" alt="Logo" class="emblem brand-custom-logo" style="height:40px;width:auto;max-width:150px;object-fit:contain;border-radius:4px;display:block;" />`;
    } else {
      wrap.innerHTML = `<svg class="emblem" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9" fill="#a3241f" stroke="#c99a45" stroke-width="1.6"/><circle r="6.6" fill="none" stroke="#7a1712" stroke-width=".6"/><path d="M-3.4,4 L0,-4.6 L3.4,4" fill="none" stroke="#f3e5c4" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    }
  }

  // Przy starcie wczytaj logo z KIS_CONFIG
  if (window.KIS_CONFIG?.logo) {
    updateBrandLogo(window.KIS_CONFIG.logo);
  }

  function place() {
    const panel = $('#settingsPanel');
    const hud = $('.hud');
    if (panel && hud) panel.style.setProperty('--legend-top', `${Math.round(hud.getBoundingClientRect().bottom + 8)}px`);
  }

  // Kolorystyka aktywnego stylu mapy (KISThemes.palettes): wybór działa od razu i zostaje w tej przeglądarce, więc nie
  // czeka na „Zapisz”. Styl bez kolorystyk (Naparstkowo) nie pokazuje tego pola.
  function paletteField() {
    const T = window.KISThemes;
    const list = T?.palettes?.() || [];
    if (!list.length) return '';
    const label = T.list({ all: true }).find((t) => t.key === T.key)?.label || T.key;
    const opts = [{ key: '', label: 'Wyjściowa', labelEn: 'Original', swatch: T.swatch() }, ...list];
    const chip = (p) => {
      const sw = p.swatch.map((c) => `<i style="background:${esc(c)}"></i>`).join('');
      return `<button type="button" class="st-pal" data-palette="${esc(p.key)}" aria-pressed="${T.palette === p.key}"><span class="st-pal-sw" aria-hidden="true">${sw}</span><span>${esc(isEn() ? p.labelEn : p.label)}</span></button>`;
    };
    return `
      <div class="st-field" role="group" aria-labelledby="stPalLbl">
        <span id="stPalLbl">${tr(`Kolorystyka stylu „${esc(label)}”`, `"${esc(label)}" colour scheme`)}</span>
        <div class="st-pals">${opts.map(chip).join('')}</div>
        <small class="st-hint">${tr('Zmienia barwy paska, paneli i Kroniki, mapa zostaje bez zmian. Działa od razu; zapamiętana w tej przeglądarce, osobno dla każdego stylu.', 'Changes the colours of the bar, panels and Chronicle; the map stays the same. Applies at once; remembered in this browser, separately for each style.')}</small>
      </div>`;
  }

  function render() {
    const panel = $('#settingsPanel');
    if (!panel || !state) return;

    const allThemes = state.allThemes || [
      { key: 'antyk', labelPl: 'Antyk (Sparta)', labelEn: 'Sparta (Antiquity)' },
      { key: 'ateny', labelPl: 'Ateny Peryklesa', labelEn: 'Periclean Athens' },
      { key: 'naparstkowo', labelPl: 'Naparstkowo', labelEn: 'Thimbleton' },
    ];
    const visSet = new Set(state.themes || allThemes.map((t) => t.key));
    const prods = Array.isArray(state.products) ? state.products : [];
    const topCfg = state.topics || {};
    const sk = state.skill || {};

    panel.innerHTML = `
      <header class="lg-head st-head">
        <h2 id="settingsHead">⚙ ${tr('Ustawienia krainy (Admin)', 'Realm Settings (Admin)')}</h2>
        <button type="button" class="plate" id="settingsClose">${tr('Zamknij', 'Close')}</button>
      </header>
      <form id="settingsForm" class="st-form">
        <div class="st-grid">
          <section class="st-card">
            <h3>${tr('1. Wygląd i język', '1. Appearance & Language')}</h3>
            <label class="st-field">
              <span>${tr('Nazwa krainy (w pasku i tytule karty)', 'App / Realm name (top bar & tab title)')}</span>
              <input type="text" name="name" value="${esc(state.name || 'Agent Kingdom')}" maxlength="60" required />
            </label>
            <div class="st-field">
              <span>${tr('Własne logo (plik PNG, SVG, WebP)', 'Custom Logo (PNG, SVG, WebP)')}</span>
              <div style="display:flex;align-items:center;gap:10px;margin-top:4px;">
                <input type="file" id="stLogoFile" accept="image/png,image/jpeg,image/svg+xml,image/webp" style="display:none;" />
                <button type="button" class="plate" id="stLogoUploadBtn">📁 ${tr('Wgraj logo…', 'Upload logo…')}</button>
                ${state.logo ? `<button type="button" class="plate" id="stLogoRemoveBtn">✕ ${tr('Usuń logo', 'Remove logo')}</button>` : ''}
                <div id="stLogoPreview" class="st-logo-prev">
                  ${state.logo ? `<img src="${state.logo}" alt="Logo" />` : `<span class="st-logo-none">(${tr('domyślny herb', 'default crest')})</span>`}
                </div>
              </div>
            </div>
            <div class="st-row-2">
              <label class="st-field">
                <span>${tr('Język interfejsu', 'Interface language')}</span>
                <select name="lang">
                  <option value="pl"${state.lang !== 'en' ? ' selected' : ''}>Polski (PL)</option>
                  <option value="en"${state.lang === 'en' ? ' selected' : ''}>English (EN)</option>
                </select>
              </label>
              <label class="st-field">
                <span>${tr('Domyślna skórka mapy', 'Default map theme')}</span>
                <select name="theme">
                  ${allThemes.map((t) => `<option value="${esc(t.key)}"${state.theme === t.key ? ' selected' : ''}>${esc(isEn() ? t.labelEn : t.labelPl)}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="st-field">
              <span>${tr('Widoczne skórki w przełączniku „Styl mapy”', 'Visible themes in "Map style" switcher')}</span>
              <div class="st-checks">
                ${allThemes.map((t) => `<label class="st-check"><input type="checkbox" name="visTheme" value="${esc(t.key)}"${visSet.has(t.key) ? ' checked' : ''} /> <span>${esc(isEn() ? t.labelEn : t.labelPl)} <code>(${esc(t.key)})</code></span></label>`).join('')}
              </div>
              <small class="st-hint">${tr('Chcesz dorobić własną skórkę? Zobacz krótki przewodnik w docs/THEMES.md.', 'Want to build your own theme? See the short guide in docs/THEMES.md.')}</small>
            </div>
            ${paletteField()}
          </section>

          <section class="st-card">
            <h3>${tr('2. Panel „Tematy” i Git', '2. "Topics" Panel & Git')}</h3>
            <label class="st-field" style="margin-bottom:8px;">
              <span style="display:flex;align-items:center;gap:8px;">
                <input type="checkbox" name="clickupEnabled" value="1"${state.clickupEnabled !== false ? ' checked' : ''} />
                <b>${tr('Włącz integrację z ClickUp', 'Enable ClickUp Integration')}</b>
              </span>
              <small class="st-hint">${tr('Gdy wyłączona: cele i zadania są w 100% lokalne, a pola i linki ClickUpa zostają ukryte.', 'When disabled: goals & tasks are 100% local, and ClickUp fields/links are hidden.')}</small>
            </label>
            <label class="st-field" style="margin-bottom:8px;">
              <b>${tr('Lista ClickUp na nowe tematy (Twój inbox)', 'ClickUp list for new topics (your inbox)')}</b>
              <input type="text" name="clickupInboxList" value="${esc(state.clickupInboxListId || '')}" placeholder="${tr('link do listy albo jej ID, np. https://app.clickup.com/…/v/li/901…', 'list link or ID, e.g. https://app.clickup.com/…/v/li/901…')}" />
              <small class="st-hint">${tr('Agent zakłada tu task dla każdego nowego tematu i uzupełnia go w trakcie pracy. Puste pole: bez zakładania tasków. Logowanie do ClickUpa robisz w Claude Code: /mcp → clickup (OAuth, bez kluczy w plikach).', 'The agent creates a task here for each new topic and keeps it updated. Empty: no tasks are created. Sign in to ClickUp in Claude Code: /mcp → clickup (OAuth, no keys in files).')}</small>
            </label>
            <div class="st-row-wip">
              <label class="st-field st-field-wip">
                <span>${tr('Limit WIP', 'WIP limit')}</span>
                <input type="number" name="wipLimit" min="1" max="99" value="${esc(topCfg.wipLimit || 3)}" title="${tr('Maksymalna liczba tematów jednocześnie „w pracy” (1–99)', 'Maximum topics in progress simultaneously (1–99)')}" />
              </label>
              <label class="st-field st-field-rev">
                <span>${tr('Domyślny recenzent / merge', 'Default merge reviewer')}</span>
                <input type="text" name="defaultReviewer" value="${esc(topCfg.defaultReviewer || 'reviewer')}" placeholder="np. alex, reviewer" />
              </label>
            </div>
            <label class="st-field">
              <span>${tr('Domyślny edytor kodu (otwieranie worktree/folderów)', 'Default Code Editor (for worktrees/folders)')}</span>
              <select name="editor">
                ${(window.KISEditors?.list?.() || [
                  { id: 'vscode', name: 'VS Code' },
                  { id: 'cursor', name: 'Cursor' },
                  { id: 'windsurf', name: 'Windsurf' },
                  { id: 'zed', name: 'Zed' },
                  { id: 'idea', name: 'IntelliJ IDEA' },
                ]).map((e) => `<option value="${esc(e.id)}"${(topCfg.editor || 'vscode') === e.id ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}
              </select>
            </label>
            <div class="st-field" style="margin-top:4px;">
              <span>${tr('Widoczność sekcji w panelu Tematy:', 'Sections visibility in Topics panel:')}</span>
              <div style="display:flex;flex-direction:column;gap:7px;margin-top:6px;">
                <label style="display:inline-flex;align-items:flex-start;gap:6px;font-size:12.5px;">
                  <input type="checkbox" name="showHere" value="1"${topCfg.showHere !== false ? ' checked' : ''} style="margin-top:2px;" />
                  <div>
                    <b>${tr('Pasek „Na czym stoisz” na górze', 'Top "Where you stand" strip')}</b>
                    <div class="st-hint">${tr('Foldery i gałęzie z aktywną pracą, żywą sesją agenta lub niezatwierdzonymi zmianami.', 'Folders & branches with active work, live agent sessions, or uncommitted changes.')}</div>
                  </div>
                </label>
                <label style="display:inline-flex;align-items:flex-start;gap:6px;font-size:12.5px;">
                  <input type="checkbox" name="showWarnings" value="1"${topCfg.showWarnings !== false ? ' checked' : ''} style="margin-top:2px;" />
                  <div>
                    <b>${tr('Sekcja ostrzeżeń („Uwaga / Alerty”)', 'Alerts / Warnings section')}</b>
                    <div class="st-hint">${tr('Wykrywa niezatwierdzone pliki (uncommitted), wiszące gałęzie bez tematu (orphans) i błędy Gita.', 'Detects uncommitted changes, branches without topic (orphans), and Git errors.')}</div>
                  </div>
                </label>
                <label style="display:inline-flex;align-items:flex-start;gap:6px;font-size:12.5px;">
                  <input type="checkbox" name="showReposTree" value="1"${topCfg.showReposTree !== false ? ' checked' : ''} style="margin-top:2px;" />
                  <div>
                    <b>${tr('Drzewo „Repozytoria i foldery” na dole', 'Bottom "Repositories & Folders" tree')}</b>
                    <div class="st-hint">${tr('Pełny skan fizyczny dysku: wszystkie gałęzie, katalogi worktree, stan commitów i nasłuchujące porty.', 'Full disk scan: all branches, worktree directories, ahead/behind status, and listening ports.')}</div>
                  </div>
                </label>
              </div>
            </div>
            <div class="st-field" style="margin-top:6px;">
              <span>${tr('Kolejność sekcji tematów w panelu:', 'Topics sections display order:')}</span>
              <div class="st-sec-order-list">
                ${(() => {
                  const SEC_LABELS = {
                    'w-pracy': tr('Teraz w pracy', 'In progress'),
                    'czeka-na-ciebie': tr('Czeka na Ciebie', 'Waiting for you'),
                    'czeka-na-kogos': tr('Czeka na kogoś', 'Waiting for others'),
                    'odlozony': tr('Odłożone', 'Parked'),
                    'zakonczony': tr('Zakończone', 'Completed'),
                  };
                  const activeOrder = Array.isArray(topCfg.sectionOrder) && topCfg.sectionOrder.length
                    ? topCfg.sectionOrder.filter((k) => SEC_LABELS[k])
                    : ['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'odlozony', 'zakonczony'];
                  for (const k of Object.keys(SEC_LABELS)) {
                    if (!activeOrder.includes(k)) activeOrder.push(k);
                  }
                  return activeOrder.map((secKey) => `
                    <div class="st-sec-order-row" data-sec-order="${secKey}">
                      <span>${SEC_LABELS[secKey]}</span>
                      <span class="st-sec-btns">
                        <button type="button" class="st-sec-up plate" title="${tr('Przesuń w górę', 'Move up')}">▲</button>
                        <button type="button" class="st-sec-down plate" title="${tr('Przesuń w dół', 'Move down')}">▼</button>
                      </span>
                    </div>
                  `).join('');
                })()}
              </div>
            </div>
            <label class="st-field">
              <span>${tr('Ukrywany prefiks gałęzi (opcjonalnie)', 'Strip branch prefix (optional)')}</span>
              <input type="text" name="branchPrefix" value="${esc(topCfg.branchPrefix || '')}" placeholder="${tr('np. rcz/ albo team/', 'e.g. rcz/ or team/')}" />
            </label>
            <label class="st-field">
              <span>${tr('Dozwolone katalogi repozytoriów (po przecinku, puste = $HOME)', 'Allowed repo root folders (comma-separated, empty = $HOME)')}</span>
              <input type="text" name="roots" value="${esc((topCfg.roots || []).join(', '))}" placeholder="${tr('np. ~, /progs, /srv/repos', 'e.g. ~, /progs, /srv/repos')}" />
            </label>
            <label class="st-field">
              <span>${tr('Własna komenda sprzątania worktree (opcjonalnie)', 'Custom worktree cleanup command (optional)')}</span>
              <input type="text" name="worktreeCleanupCmd" value="${esc(topCfg.worktreeCleanupCmd || '')}" placeholder="${tr('np. ~/.claude/skills/podglad/podglad.sh zakoncz --tak {path}', 'e.g. ~/.claude/skills/preview/cleanup.sh --yes {path}')}" />
            </label>
          </section>
        </div>

        <section class="st-card">
          <div class="st-card-head">
            <h3>${tr('3. Twoje projekty (przypisywanie sesji i repozytoriów po ścieżce)', '3. Your Projects (match sessions & repos by path)')}</h3>
            <button type="button" class="plate" id="stAddProd">+ ${tr('Dodaj projekt', 'Add project')}</button>
          </div>
          <div class="st-prod-list" id="stProdList">
            ${prods.length ? prods.map((p, i) => `
              <div class="st-prod-row" data-idx="${i}">
                <input type="color" class="st-color" value="${esc(p.color || '#3b82f6')}" title="${tr('Kolor projektu', 'Project color')}" />
                <input type="text" class="st-pname" value="${esc(p.name)}" placeholder="${tr('Nazwa (np. ShopFlow)', 'Name (e.g. ShopFlow)')}" required />
                <input type="text" class="st-pmatch" value="${esc(p.match)}" placeholder="${tr('Fragment ścieżki / regex (np. shopflow)', 'Path fragment / regex (e.g. shopflow)')}" required />
                <button type="button" class="plate st-del" data-del-prod="${i}" title="${tr('Usuń projekt', 'Remove project')}">×</button>
              </div>
            `).join('') : `<p class="st-empty">${tr('Brak zdefiniowanych projektów — kliknij „+ Dodaj projekt”.', 'No projects configured — click "+ Add project".')}</p>`}
          </div>
        </section>

        <section class="st-card st-skill-card">
          <div class="st-skill-info">
            <h3>${tr('4. Integracja z Claude Code (Skill „topics-tracker”)', '4. Claude Code Integration ("topics-tracker" Skill)')}</h3>
            <p>${tr(
              'Skill uczy Claude Code automatycznie aktualizować plik ~/.claude/stan-repo/tematy.json, gdy zaczynasz lub odkładasz zadanie.',
              'This skill teaches Claude Code to automatically maintain ~/.claude/stan-repo/tematy.json as you start, park, or finish tasks.',
            )}</p>
            <p class="st-skill-meta">
              <span>Skill: <b>${sk.skillInstalled ? `✓ ${tr('zainstalowany', 'installed')}` : `○ ${tr('niezainstalowany', 'not installed')}`}</b> <code>(${esc(sk.skillPath || '~/.claude/skills/topics-tracker/SKILL.md')})</code></span>
              <span>${tr('Rejestr:', 'Registry:')} <b>${sk.registryExists ? `✓ ${tr('istnieje', 'exists')}` : `○ ${tr('zostanie utworzony', 'will be created')}`}</b> <code>(${esc(sk.registryPath || '~/.claude/stan-repo/tematy.json')})</code></span>
            </p>
          </div>
          <button type="button" class="plate st-skill-btn" id="stInstallSkill" ${busy ? 'disabled' : ''}>
            ${sk.skillInstalled ? tr('Odśwież skill w ~/.claude', 'Update skill in ~/.claude') : tr('Zainstaluj skill w ~/.claude', 'Install skill to ~/.claude')}
          </button>
        </section>

        <footer class="st-foot">
          <div class="st-status ${statusErr ? 'is-err' : 'is-ok'}">${esc(statusMsg)}</div>
          <div class="st-actions">
            <button type="button" class="plate" id="stCancel">${tr('Anuluj', 'Cancel')}</button>
            <button type="submit" class="plate st-save" ${busy ? 'disabled' : ''}>${busy ? tr('Zapisywanie…', 'Saving…') : tr('Zapisz i zastosuj', 'Save & Apply')}</button>
          </div>
        </footer>
      </form>
    `;

    panel.querySelector('#settingsClose')?.addEventListener('click', () => close(true));
    for (const btn of panel.querySelectorAll('.st-pal')) btn.addEventListener('click', () => window.KISThemes?.setPalette(btn.dataset.palette));
    panel.querySelector('#stCancel')?.addEventListener('click', () => close(true));
    panel.querySelector('#stAddProd')?.addEventListener('click', () => {
      syncFromDom();
      const nextColor = DEFAULT_COLORS[state.products.length % DEFAULT_COLORS.length];
      state.products.push({ name: '', match: '', color: nextColor });
      render();
      const inputs = panel.querySelectorAll('.st-pname');
      inputs[inputs.length - 1]?.focus();
    });
    for (const btn of panel.querySelectorAll('[data-del-prod]')) {
      btn.addEventListener('click', () => {
        syncFromDom();
        const idx = Number(btn.getAttribute('data-del-prod'));
        state.products.splice(idx, 1);
        render();
      });
    }
    const logoFileInput = panel.querySelector('#stLogoFile');
    panel.querySelector('#stLogoUploadBtn')?.addEventListener('click', () => logoFileInput?.click());
    logoFileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 400_000) {
        alert(tr('Plik logo jest za duży (maksymalnie 400 KB).', 'Logo file is too large (max 400 KB).'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        syncFromDom();
        state.logo = ev.target?.result || null;
        render();
        updateBrandLogo(state.logo);
      };
      reader.readAsDataURL(file);
    });
    panel.querySelector('#stLogoRemoveBtn')?.addEventListener('click', () => {
      syncFromDom();
      state.logo = null;
      render();
      updateBrandLogo(null);
    });

    panel.querySelectorAll('.st-sec-up').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const row = btn.closest('.st-sec-order-row');
        const prev = row?.previousElementSibling;
        if (prev && row) prev.before(row);
      });
    });
    panel.querySelectorAll('.st-sec-down').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const row = btn.closest('.st-sec-order-row');
        const next = row?.nextElementSibling;
        if (next && row) next.after(row);
      });
    });

    panel.querySelector('#stInstallSkill')?.addEventListener('click', installSkill);
    panel.querySelector('#settingsForm')?.addEventListener('submit', onSubmit);
  }

  function syncFromDom() {
    const form = $('#settingsForm');
    if (!form || !state) return;
    state.name = form.elements.name?.value.trim() || 'Agent Kingdom';
    state.lang = form.elements.lang?.value === 'en' ? 'en' : 'pl';
    state.theme = form.elements.theme?.value || 'antyk';
    const checked = [...form.querySelectorAll('input[name="visTheme"]:checked')].map((el) => el.value);
    state.themes = checked.length ? checked : [state.theme];
    state.clickupEnabled = Boolean(form.elements.clickupEnabled?.checked);
    state.clickupInboxList = form.elements.clickupInboxList?.value.trim() ?? '';
    const secOrder = [...form.querySelectorAll('[data-sec-order]')].map((el) => el.dataset.secOrder);
    state.topics = {
      wipLimit: Number(form.elements.wipLimit?.value) || 3,
      defaultReviewer: form.elements.defaultReviewer?.value.trim() || 'reviewer',
      branchPrefix: form.elements.branchPrefix?.value.trim() || '',
      roots: (form.elements.roots?.value || '').split(',').map((s) => s.trim()).filter(Boolean),
      worktreeCleanupCmd: form.elements.worktreeCleanupCmd?.value.trim() || '',
      editor: form.elements.editor?.value || 'vscode',
      showHere: form.elements.showHere ? Boolean(form.elements.showHere.checked) : true,
      showWarnings: form.elements.showWarnings ? Boolean(form.elements.showWarnings.checked) : true,
      showReposTree: form.elements.showReposTree ? Boolean(form.elements.showReposTree.checked) : true,
      sectionOrder: secOrder.length ? secOrder : ['w-pracy', 'czeka-na-ciebie', 'czeka-na-kogos', 'odlozony', 'zakonczony'],
    };
    const rows = [...form.querySelectorAll('.st-prod-row')];
    state.products = rows.map((r) => ({
      color: r.querySelector('.st-color')?.value || '#3b82f6',
      name: r.querySelector('.st-pname')?.value.trim() || '',
      match: r.querySelector('.st-pmatch')?.value.trim() || '',
    }));
  }

  async function installSkill() {
    syncFromDom();
    busy = true;
    statusMsg = '';
    statusErr = false;
    render();
    try {
      const res = await fetch('/api/settings/install-skill', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Error');
      state.skill = data.skill;
      statusMsg = tr('✓ Zainstalowano skill i przygotowano rejestr tematów!', '✓ Skill installed and topics registry initialized!');
    } catch (e) {
      statusErr = true;
      statusMsg = String(e?.message || e);
    } finally {
      busy = false;
      render();
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    syncFromDom();
    state.products = state.products.filter((p) => p.name && p.match);
    if (!state.themes.includes(state.theme)) state.themes.unshift(state.theme);

    busy = true;
    statusMsg = '';
    statusErr = false;
    render();
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: state.name,
          logo: state.logo ?? null,
          clickupEnabled: state.clickupEnabled,
          clickupInboxList: state.clickupInboxList ?? '',
          lang: state.lang,
          theme: state.theme,
          themes: state.themes,
          products: state.products,
          topics: state.topics,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Error');
      try {
        localStorage.setItem('kis-lang', state.lang);
        localStorage.setItem('kis-theme', state.theme);
      } catch { /* ignore */ }
      location.reload();
    } catch (err) {
      busy = false;
      statusErr = true;
      statusMsg = String(err?.message || err);
      render();
    }
  }

  function onKey(e) {
    if (e.key === 'Escape') close(true);
  }
  function onOutside(e) {
    if (!e.target.closest?.('#settingsPanel, #toggleSettings')) close(false);
  }

  async function show() {
    const panel = $('#settingsPanel');
    if (!panel) return;
    isOpen = true;
    statusMsg = '';
    statusErr = false;
    panel.hidden = false;
    place();
    const btn = $('#toggleSettings');
    btn?.setAttribute('aria-expanded', 'true');
    btn?.setAttribute('aria-pressed', 'true');
    panel.innerHTML = `<p class="st-loading">${tr('Wczytywanie ustawień…', 'Loading settings…')}</p>`;
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      state = await res.json();
    } catch {
      state = {
        name: window.KIS_CONFIG?.name || 'Agent Kingdom',
        lang: window.KISI18n?.lang || 'pl',
        theme: window.KISThemes?.key || 'antyk',
        themes: ['antyk', 'ateny', 'naparstkowo'],
        products: [],
        topics: { wipLimit: 3, defaultReviewer: 'reviewer', roots: [], worktreeCleanupCmd: '', branchPrefix: '' },
        skill: {},
      };
    }
    render();
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('resize', place);
  }

  function close(refocus) {
    if (!isOpen) return;
    isOpen = false;
    const panel = $('#settingsPanel');
    if (panel) {
      panel.hidden = true;
      panel.replaceChildren();
    }
    const btn = $('#toggleSettings');
    btn?.setAttribute('aria-expanded', 'false');
    btn?.setAttribute('aria-pressed', 'false');
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onOutside);
    window.removeEventListener('resize', place);
    if (refocus) btn?.focus();
  }

  // Wybrana kolorystyka (także zmieniona w innej karcie): odśwież zaznaczenie przycisków.
  window.addEventListener('kis:palette', () => {
    for (const b of document.querySelectorAll('#settingsPanel .st-pal')) b.setAttribute('aria-pressed', String(b.dataset.palette === window.KISThemes?.palette));
  });
  const bind = () => $('#toggleSettings')?.addEventListener('click', () => (isOpen ? close(true) : show()));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();

