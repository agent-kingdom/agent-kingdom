'use strict';
// Legenda postaci: panel rozwijany spod górnego paska (przycisk „Legenda”). Mówi, kto jest jakim modelem i jaka postać
// oznacza jaką pracę. Postacie są prawdziwe: ten sam THEME.figure.render i te same klasy .w.act-* co na mapie, więc
// legenda pokazuje dokładnie to, co widać na mapie, także w ruchu. Miejsca i czynności daje silnik (KISMap.legend),
// statusy core/model-info.js, a stanowiska i opisy strojów styl (THEME.figure.legend, opcjonalnie).
// Treść powstaje przy otwarciu i znika przy zamknięciu: zamknięta legenda nic nie kosztuje.
(() => {
  const isEn = () => window.KISI18n?.lang === 'en';
  const tr = (pl, en) => (isEn() ? en : pl);

  // Co znaczy czynność. Strefy liczy lib/classify.mjs, a strefa → miejsce to ZONE_LOC w core/app.js.
  const WORK = () => ({
    code: tr('Pisze i zmienia kod', 'Writes and edits code'),
    research: tr('Czyta pliki, szuka w kodzie, przegląda historię Gita', 'Reads files, searches code, inspects Git history'),
    terminal: tr('Uruchamia testy, buildy, skrypty, Dockera', 'Runs tests, builds, scripts, Docker'),
    data: tr('Pyta bazy danych', 'Queries databases'),
    browser: tr('Szuka w sieci, czyta strony, używa przeglądarki', 'Searches the web, reads pages, uses browser'),
    writing: tr('Pisze dokumenty, notatki, pocztę', 'Writes documents, notes, emails'),
    design: tr('Robi grafikę, style i strony', 'Creates graphics, styles, and UI'),
    ship: tr('Zatwierdza i wypycha zmiany, otwiera PR, wdraża', 'Commits and pushes changes, opens PRs, deploys'),
  });
  // Stany bez strefy (targetLoc w core/app.js): decyzja i wiadomość dotyczą tylko sesji.
  const STATES = () => [
    { act: 'walk', work: tr('Idzie do następnej pracy', 'Walking to next station') },
    { act: 'site', work: tr('Myśli, planuje, deleguje', 'Thinking, planning, delegating') },
    { act: 'palace', work: tr('Czeka na Twoją decyzję', 'Waiting for your decision'), who: tr('tylko sesja', 'session only') },
    { act: 'camp', work: tr('Czeka na Twoją wiadomość', 'Waiting for your message'), who: tr('tylko sesja', 'session only') },
  ];
  // Przykładowe modele w kolumnach statusów: etykiety i przydział zawsze z modelInfo, więc nie rozjadą się z mapą.
  const SAMPLES = [
    ['claude', 'claude-fable-5-1'], ['codex', 'gpt-6.1-astra'],
    ['claude', 'claude-opus-5-5'], ['codex', 'gpt-6.1-sol'], ['antigravity', 'gemini-3.8-pro'],
    ['claude', 'claude-sonnet-5-5'], ['codex', 'gpt-6.1-terra'], ['antigravity', 'gemini-3.8-flash'],
    ['claude', 'claude-haiku-5-5'], ['codex', 'gpt-5.6-luna'], ['antigravity', 'gemini-3.8-flash-lite'],
  ];
  const VIEW = [-13, -46, 40, 50]; // wycinek postaci w jednostkach postaci, gdy styl nie poda własnego

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const infoOf = (vendor, model) => window.modelInfo?.(vendor, model) || { label: model, tier: 'modest' };

  let isOpen = false;

  // Stan postaci w legendzie (jak data-status na mapie): pałac — czeka na decyzję, obóz — bezczynna, reszta pracuje.
  const STATUS_OF = { palace: 'waiting', camp: 'idle' };

  // Postać w małym <svg>: klasy i atrybuty jak na mapie (bez data-kind, więc silnik jej nie zobaczy), stanowisko za
  // postacią. Wariant ruchu (figure.legend().variants) idzie do render jako variant i jako data-v na .w (i na <svg>).
  function figure(data, { act, hero = true, model = '', vendor = 'claude', v = null, seed = 1, cls = '', viewKey = '' }) {
    const { theme } = data;
    const F = theme.figure;
    const tier = infoOf(vendor, model).tier || '';
    let body = '';
    try {
      body = F.render({ color: theme.team[0], hero, toolKey: F.toolOf?.[act] || F.toolOf?.walk, seed, zzz: act === 'camp', boat: act === 'sail', vendor, model, effort: '', tier, variant: v }) || '';
    } catch (e) { console.error('[legenda] postać', e); }
    const view = data.style?.views?.[viewKey || `${act}${v ?? ''}`] || data.style?.views?.[act] || VIEW;
    const back = data.style?.stage?.(act, v) || '';
    const dv = v == null ? '' : ` data-v="${esc(v)}"`;
    return `<svg class="lg-fig ${cls}" viewBox="${view.join(' ')}" aria-hidden="true"${dv}>${back}`
      + `<g class="w ${hero ? 'hero' : 'peltast'} act-${act} v-${vendor}" data-status="${STATUS_OF[act] || 'busy'}" data-face="1"${dv}>${body}</g></svg>`;
  }

  function tierCard(data, t, i, counts) {
    const models = [...new Set(SAMPLES.filter(([ven, m]) => infoOf(ven, m).tier === t.tier).map(([ven, m]) => infoOf(ven, m).label))];
    const here = counts.get(t.tier);
    const now = here ? [...here].map(([label, n]) => `${n} × ${label}`).join(', ') : tr('nikogo', 'none');
    return `<li class="lg-tier">${figure(data, { act: t.act, model: t.model, seed: 11 + i, cls: `lg-t-${t.tier}`, viewKey: t.tier })}`
      + `<h4>${esc(cap(data.theme.words.tiers?.[t.tier]))}</h4><p class="lg-look">${esc(t.look)}</p>`
      + `<p class="lg-models">${esc(models.join(', '))}</p><p class="lg-now">${tr('Teraz na mapie:', 'On map now:')} ${esc(now)}</p></li>`;
  }

  function actCard(data, { act, work, where, who, vs }, i) {
    const list = vs || [null];
    const figs = list.map((v, j) => figure(data, { act, v, model: 'claude-sonnet-5-5', seed: 31 + i * 7 + j, cls: 'lg-work' })).join('');
    const line = [where, who].filter(Boolean).join(' · ');
    return `<li class="lg-act${list.length > 1 ? ' lg-wide' : ''}"><div class="lg-figs">${figs}</div>`
      + `<div><h4>${esc(work)}</h4><p class="lg-look">${esc(line)}</p></div></li>`;
  }

  function html(data) {
    const { theme } = data;
    const W = theme.words;
    const workMap = WORK();
    const counts = new Map();
    for (const a of data.agents) {
      const { tier, label } = infoOf(a.vendor, a.model);
      if (!counts.has(tier)) counts.set(tier, new Map());
      counts.get(tier).set(label, (counts.get(tier).get(label) || 0) + 1);
    }
    // Opis tego, co widać na postaci: własny w stylu albo słowa czynności z mapy; wariant ruchu tylko tam, gdzie styl go wskaże.
    const row = (a) => ({ ...a, where: (!isEn() && data.style?.where?.[a.act]) || cap(W.acts?.[a.act]), vs: data.style?.variants?.[a.act] });
    const acts = [
      ...data.zones.map(({ zone, loc }) => row({ act: loc === 'boats' ? 'sail' : loc, work: workMap[zone] })),
      ...STATES().map(row),
    ];
    const tiers = data.style?.tiers;
    const flag = tiers
      ? `<li><b>${tr('Flaga:', 'Banner:')}</b> ${tr('znak dostawcy, a pod nim nazwa modelu; po przybliżeniu mapy można ją przeczytać.', 'vendor emblem with model name underneath; zoom in on the map to read it.')}</li>`
      : '';
    return `<header class="lg-head"><h2 id="legendHead">${tr('Legenda', 'Legend')}</h2><button type="button" class="plate" id="legendClose">${tr('Zamknij', 'Close')}</button></header>
      ${tiers ? `<h3>${tr('Kto to jest: status zależy od modelu', 'Who is who: rank depends on the AI model')}</h3><ul class="lg-tiers">${tiers.map((t, i) => tierCard(data, t, i, counts)).join('')}</ul>` : ''}
      <ul class="lg-notes">
        <li><b>${tr('Kolor stroju i flagi:', 'Outfit & banner color:')}</b> ${tr('budowa, czyli sesja. Każda budowa ma własny kolor, a jej ludzie go noszą.', 'build site (session). Each session gets a unique color worn by its entire team.')}</li>
        ${flag}
        <li><b>${tr('Większa postać:', 'Larger figure:')}</b> ${esc(W.heroRole)}. <b>${tr('Mniejsza:', 'Smaller figure:')}</b> ${esc(W.helperRole)}.</li>
      </ul>
      <h3>${tr('Co robi: czynność zależy od tego, czego agent właśnie używa', 'What they do: activity reflects the tool the agent is currently using')}</h3>
      <ul class="lg-acts">${acts.map((a, i) => actCard(data, a, i)).join('')}</ul>`;
  }

  // Panel wisi tuż pod górnym paskiem, którego wysokość zależy od szerokości okna.
  function place() {
    const panel = $('#legendPanel');
    const hud = $('.hud');
    if (panel && hud) panel.style.setProperty('--legend-top', `${Math.round(hud.getBoundingClientRect().bottom + 8)}px`);
  }

  function onKey(e) {
    if (e.key === 'Escape') close(true);
  }
  function onOutside(e) {
    if (!e.target.closest?.('#legendPanel, #toggleLegend')) close(false);
  }

  function show() {
    const data = window.KISMap?.legend?.();
    const panel = $('#legendPanel');
    if (!data || !panel) return;
    data.style = data.theme.figure.legend?.() || null;
    panel.innerHTML = html(data);
    // Warianty stanowisk: lalka wspólnego rdzenia (.rig) czyta data-v ze swojego węzła, inne postacie z .w albo z <svg>.
    for (const svg of panel.querySelectorAll('.lg-fig[data-v]')) svg.querySelector('.rig')?.setAttribute('data-v', svg.dataset.v);
    // Usunięcie ukrytych rekwizytów innych czynności (figure.legend().prune: selektor kandydatów; domyślnie części
    // lalki .rp, .rs): postać z rekwizytami wszystkich czynności niesie ich kilkaset węzłów.
    // Najpierw wszystkie odczyty, potem usuwanie: usunięcie między odczytami zmusza przeglądarkę do przeliczenia stylów
    // przy każdym kolejnym getComputedStyle (przy setkach rekwizytów i dużym arkuszu lalki to sekundy).
    const prune = data.style?.prune ?? '.rp, .rs';
    const hidden = prune ? [...panel.querySelectorAll(prune)].filter((el) => getComputedStyle(el).display === 'none') : [];
    for (const el of hidden) el.remove();
    panel.hidden = false;
    isOpen = true;
    place();
    const btn = $('#toggleLegend');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-pressed', 'true');
    panel.querySelector('#legendClose').addEventListener('click', () => close(true));
    panel.querySelector('#legendClose').focus();
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    window.addEventListener('resize', place);
  }

  function close(refocus) {
    if (!isOpen) return;
    isOpen = false;
    const panel = $('#legendPanel');
    panel.hidden = true;
    panel.replaceChildren();
    const btn = $('#toggleLegend');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-pressed', 'false');
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onOutside);
    window.removeEventListener('resize', place);
    if (refocus) btn.focus();
  }

  const bind = () => $('#toggleLegend')?.addEventListener('click', () => (isOpen ? close(true) : show()));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
