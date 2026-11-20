'use strict';
(() => {
  const ZONES = [
    { id: 'code', name: 'Warsztat kodu', icon: '💻', desc: 'pisze i zmienia kod' },
    { id: 'research', name: 'Biblioteka', icon: '🔎', desc: 'czyta, szuka, analizuje' },
    { id: 'terminal', name: 'Maszynownia', icon: '⚙️', desc: 'testy, buildy, skrypty' },
    { id: 'data', name: 'Archiwum danych', icon: '🗄️', desc: 'zapytania do baz' },
    { id: 'browser', name: 'Okno na świat', icon: '🌐', desc: 'sieć i przeglądarka' },
    { id: 'writing', name: 'Redakcja', icon: '✍️', desc: 'dokumenty, posty, notatki' },
    { id: 'design', name: 'Studio', icon: '🎨', desc: 'grafika, UI, strony' },
    { id: 'ship', name: 'Rampa', icon: '🚀', desc: 'git, PR, wdrożenia' },
    { id: 'brief', name: 'Sala odpraw', icon: '🧭', desc: 'myśli, planuje, deleguje' },
    { id: 'lounge', name: 'Poczekalnia', icon: '☕', desc: 'czeka na Ciebie' },
  ];
  const ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z]));
  const STATUS_ORDER = { waiting: 0, busy: 1, idle: 2 };
  const STATUS_TEXT = { busy: 'Pracuje', idle: 'Czeka', waiting: 'Decyzja!' };
  const APP_TEXT = { 'claude-vscode': 'VS Code', 'claude-desktop': 'Desktop', cli: 'Terminal', 'sdk-cli': 'SDK' };
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = REDUCED ? 1e6 : 170; // px/s
  const DWELL_MS = 3500; // minimalny pobyt w pokoju, żeby agenci nie biegali w kółko
  const CELL_W = 112;
  const CELL_H = 112;
  const TOP = 80; // miejsce na dymek nad pierwszym rzędem
  const SVGNS = 'http://www.w3.org/2000/svg';

  const ROBOT = `<svg viewBox="0 0 40 50" aria-hidden="true">
    <ellipse class="shadow" cx="20" cy="48.5" rx="11" ry="2.4"/>
    <rect class="leg l" x="13" y="37" width="5" height="10" rx="2.5"/>
    <rect class="leg r" x="22" y="37" width="5" height="10" rx="2.5"/>
    <g class="frame">
      <rect class="arm l" x="7" y="28" width="4" height="10" rx="2"/>
      <rect class="arm r" x="29" y="28" width="4" height="10" rx="2"/>
      <line class="ant" x1="20" y1="4" x2="20" y2="8.5"/>
      <circle class="ant-tip" cx="20" cy="3" r="2.3"/>
      <rect class="head" x="7" y="8" width="26" height="18" rx="8"/>
      <rect class="visor" x="11" y="12.5" width="18" height="9" rx="4.5"/>
      <circle class="eye" cx="16.5" cy="17" r="1.8"/>
      <circle class="eye" cx="23.5" cy="17" r="1.8"/>
      <rect class="torso" x="11" y="27" width="18" height="12" rx="5"/>
      <rect class="chest" x="16.5" y="30.5" width="7" height="3.5" rx="1.5"/>
    </g>
  </svg>`;

  const $ = (s) => document.querySelector(s);
  const els = {
    floor: $('#floor'), zones: $('#zones'), agents: $('#agents'), tethers: $('#tethers'), empty: $('#empty'),
    kpis: $('#kpis'), products: $('#products'), cards: $('#cards'), log: $('#log'), conn: $('#conn'),
  };

  const sprites = new Map();
  const slots = new Map();
  const bodies = new Map();
  const rects = new Map();
  let agentsById = new Map();
  let selected = null;
  let productFilter = null;
  let source = null;
  let awaitingFirst = true;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function plural(n, [one, few, many]) {
    if (n === 1) return one;
    const d = n % 10;
    const t = n % 100;
    return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
  }

  function ago(ts) {
    if (!ts) return '';
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return `${s} s temu`;
    if (s < 3600) return `${Math.floor(s / 60)} min temu`;
    return `${Math.floor(s / 3600)} h temu`;
  }

  const clock = (ts) => new Date(ts).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // ---------- pokoje ----------
  for (const z of ZONES) {
    const el = document.createElement('section');
    el.className = `zone zone-${z.id}`;
    el.style.setProperty('--zc', `var(--z-${z.id})`);
    el.innerHTML = `<header><span class="ico">${z.icon}</span><div><h3>${z.name}</h3><div class="desc">${z.desc}</div></div><span class="count zero">0</span></header><div class="body"><span class="deco">${z.icon}</span></div>`;
    els.zones.append(el);
    bodies.set(z.id, el.querySelector('.body'));
  }

  function measure() {
    const fr = els.floor.getBoundingClientRect();
    for (const [id, body] of bodies) {
      const r = body.getBoundingClientRect();
      rects.set(id, { x: r.left - fr.left - els.floor.clientLeft, y: r.top - fr.top - els.floor.clientTop, w: r.width, h: r.height });
    }
  }
  new ResizeObserver(measure).observe(els.floor);
  measure();

  function slotPos(zoneId, i) {
    const r = rects.get(zoneId);
    if (!r) return { x: 0, y: 0 };
    const rows = Math.max(1, Math.floor((r.h - TOP - 34) / CELL_H) + 1);
    let cols = Math.max(1, Math.floor((r.w - 8) / CELL_W));
    let cellW = CELL_W;
    // Tłok: zamiast piętrować agentów, ściskamy rząd w poziomie.
    const n = slots.get(zoneId)?.length || 0;
    if (n > cols * rows) {
      cols = Math.ceil(n / rows);
      cellW = (r.w - 8) / cols;
    }
    const x = r.x + (r.w - cols * cellW) / 2 + (i % cols) * cellW + cellW / 2;
    const y = r.y + TOP + Math.floor(i / cols) * CELL_H;
    return { x, y };
  }

  function entrance() {
    return { x: els.floor.clientWidth / 2, y: els.floor.clientHeight - 24 };
  }

  function assignSlot(sp, zoneId) {
    releaseSlot(sp);
    const arr = slots.get(zoneId) || [];
    let i = arr.indexOf(null);
    if (i < 0) i = arr.length;
    arr[i] = sp.id;
    slots.set(zoneId, arr);
    sp.zone = zoneId;
    sp.slot = i;
  }

  function releaseSlot(sp) {
    const arr = sp.zone && slots.get(sp.zone);
    if (arr) {
      const i = arr.indexOf(sp.id);
      if (i >= 0) arr[i] = null;
      while (arr.length && arr[arr.length - 1] == null) arr.pop();
    }
    sp.zone = null;
    sp.slot = null;
  }

  // ---------- duszki agentów ----------
  function createSprite(a) {
    const el = document.createElement('div');
    el.className = 'agent';
    el.innerHTML = `<div class="hit"><div class="bubble"><span></span></div><div class="bot">${ROBOT}<span class="badge"></span><span class="alert">!</span><span class="zzz">z</span></div><div class="tag"></div></div>`;
    const parent = a.parentId && sprites.get(a.parentId);
    const start = parent ? { x: parent.x, y: parent.y } : entrance();
    const sp = {
      id: a.id, el, data: null,
      hit: el.querySelector('.hit'), bubble: el.querySelector('.bubble'), bubbleText: el.querySelector('.bubble span'),
      badge: el.querySelector('.badge'), tag: el.querySelector('.tag'),
      x: start.x, y: start.y, zone: null, slot: null, want: a.zone, holdUntil: 0, arrived: false, leaving: false, tether: null,
    };
    sp.hit.addEventListener('click', (e) => { e.stopPropagation(); select(sp.id); });
    if (a.parentId) {
      sp.tether = document.createElementNS(SVGNS, 'line');
      els.tethers.append(sp.tether);
    }
    els.agents.append(el);
    sprites.set(a.id, sp);
    return sp;
  }

  function upsertSprite(a) {
    const sp = sprites.get(a.id) || createSprite(a);
    const prev = sp.data;
    sp.data = a;
    sp.want = a.zone;
    const el = sp.el;
    el.style.setProperty('--c', a.product.color);
    el.classList.toggle('sub', a.kind !== 'session');
    el.classList.toggle('idle', a.status === 'idle');
    el.classList.toggle('working', a.status === 'busy');
    el.classList.toggle('alert', !!a.alert);
    el.classList.toggle('stale', a.status === 'idle' && Date.now() - (a.lastTs || 0) > 30 * 60_000);
    sp.tag.textContent = a.kind === 'session' ? a.title : a.name;
    sp.badge.textContent = ZONE[a.zone]?.icon || '•';
    if (!prev || prev.bubble !== a.bubble) {
      sp.bubbleText.textContent = a.bubble;
      sp.bubble.classList.remove('pop');
      void sp.bubble.offsetWidth;
      sp.bubble.classList.add('pop');
    }
    if (sp.tether) sp.tether.setAttribute('stroke', a.product.color);
    sp.hit.title = [a.title, [a.product.name, a.feature, a.task?.label].filter(Boolean).join(' · '), a.bubble].join('\n');
  }

  function startLeaving(sp) {
    sp.leaving = true;
    sp.arrived = false;
    releaseSlot(sp);
  }

  function removeSprite(sp) {
    sp.el.classList.add('leaving');
    sp.tether?.remove();
    sprites.delete(sp.id);
    setTimeout(() => sp.el.remove(), 550);
  }

  function step(sp, dt, now) {
    if (!sp.leaving && sp.want !== sp.zone && now >= sp.holdUntil) {
      assignSlot(sp, sp.want);
      sp.arrived = false;
    }
    let target;
    if (sp.leaving) {
      const parent = sp.data?.parentId && sprites.get(sp.data.parentId);
      target = parent && !parent.leaving ? { x: parent.x, y: parent.y } : { x: sp.x, y: sp.y };
    } else {
      target = slotPos(sp.zone, sp.slot);
    }
    const dx = target.x - sp.x;
    const dy = target.y - sp.y;
    const dist = Math.hypot(dx, dy);
    const moving = dist > 0.5;
    if (moving) {
      const len = Math.min(dist, SPEED * dt);
      sp.x += (dx / dist) * len;
      sp.y += (dy / dist) * len;
      if (Math.abs(dx) > 1) sp.el.classList.toggle('left', dx < 0);
    } else if (!sp.arrived) {
      sp.arrived = true;
      sp.holdUntil = now + DWELL_MS;
      if (sp.leaving) {
        removeSprite(sp);
        return;
      }
    }
    sp.el.classList.toggle('walking', moving);
    sp.el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0)`;
    sp.el.style.zIndex = String(Math.round(sp.y) + (sp.id === selected ? 5000 : 0));
  }

  function drawTethers() {
    for (const sp of sprites.values()) {
      if (!sp.tether) continue;
      const parent = sprites.get(sp.data?.parentId);
      if (!parent) {
        sp.tether.setAttribute('visibility', 'hidden');
        continue;
      }
      sp.tether.setAttribute('visibility', 'visible');
      sp.tether.setAttribute('x1', parent.x.toFixed(1));
      sp.tether.setAttribute('y1', (parent.y + 4).toFixed(1));
      sp.tether.setAttribute('x2', sp.x.toFixed(1));
      sp.tether.setAttribute('y2', (sp.y + 2).toFixed(1));
      sp.tether.classList.toggle('hl', selected === sp.id || selected === parent.id);
    }
  }

  let lastT = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    const now = Date.now();
    for (const sp of [...sprites.values()]) step(sp, dt, now);
    drawTethers();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- render ----------
  function render(snap) {
    const agents = snap.agents || [];
    agentsById = new Map(agents.map((a) => [a.id, a]));
    // Najpierw sesje, żeby subagent mógł „wyjść” z rodzica.
    for (const a of [...agents].sort((p, q) => (p.parentId ? 1 : 0) - (q.parentId ? 1 : 0))) upsertSprite(a);
    for (const sp of sprites.values()) if (!agentsById.has(sp.id) && !sp.leaving) startLeaving(sp);
    if (selected && !agentsById.has(selected)) selected = null;

    renderKpis(agents);
    renderCounts(agents);
    renderProducts(agents);
    renderCards(agents);
    renderLog(agents);
    els.empty.hidden = awaitingFirst || agents.length > 0;
    applyFilter();
  }

  function renderKpis(agents) {
    const sessions = agents.filter((a) => a.kind === 'session');
    const subs = agents.length - sessions.length;
    const busy = agents.filter((a) => a.status === 'busy').length;
    const waiting = sessions.filter((a) => a.status === 'waiting').length;
    const idle = sessions.filter((a) => a.status === 'idle').length;
    const kpi = (n, label, hot = false) => `<div class="kpi${hot ? ' hot' : ''}"><b>${n}</b><span>${label}</span></div>`;
    els.kpis.innerHTML = [
      kpi(sessions.length, plural(sessions.length, ['sesja', 'sesje', 'sesji'])),
      kpi(busy, 'pracuje'),
      kpi(idle + waiting, waiting ? `czeka · ${waiting} na decyzję` : 'czeka na Ciebie', waiting > 0),
      kpi(subs, plural(subs, ['subagent', 'subagenci', 'subagentów'])),
    ].join('');
  }

  function renderCounts(agents) {
    const counts = {};
    for (const a of agents) counts[a.zone] = (counts[a.zone] || 0) + 1;
    els.zones.querySelectorAll('.zone').forEach((el, i) => {
      const n = counts[ZONES[i].id] || 0;
      const c = el.querySelector('.count');
      c.textContent = n;
      c.classList.toggle('zero', n === 0);
    });
  }

  function renderProducts(agents) {
    const map = new Map();
    for (const a of agents) {
      const p = map.get(a.product.name) || { ...a.product, n: 0 };
      p.n += 1;
      map.set(a.product.name, p);
    }
    if (productFilter && !map.has(productFilter)) productFilter = null;
    els.products.innerHTML = [...map.values()]
      .sort((a, b) => b.n - a.n)
      .map((p) => `<button type="button" class="chip${productFilter === p.name ? ' on' : ''}" data-p="${esc(p.name)}" style="--c:${esc(p.color)}"><i></i>${esc(p.name)} <b>${p.n}</b></button>`)
      .join('') || '<span class="muted">—</span>';
  }

  function renderCards(agents) {
    const sessions = agents.filter((a) => a.kind === 'session')
      .sort((a, b) => (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) || ((b.lastTs || 0) - (a.lastTs || 0)));
    const subsOf = new Map();
    for (const a of agents) if (a.parentId) subsOf.set(a.parentId, [...(subsOf.get(a.parentId) || []), a]);

    els.cards.innerHTML = sessions.map((a) => {
      const z = ZONE[a.zone] || ZONE.brief;
      const subs = subsOf.get(a.id) || [];
      const meta = [
        `<span class="prod">${esc(a.product.name)}</span>`,
        a.feature && `⎇ ${esc(a.feature)}`,
        a.task && esc(a.task.label),
        APP_TEXT[a.app] && esc(APP_TEXT[a.app]),
      ].filter(Boolean).join(' · ');
      const timeline = a.actions.slice(-20).map((x) => `<i style="--zc:var(--z-${esc(x.zone)})" title="${esc(x.label)}"></i>`).join('');
      const subRows = subs.map((s) => `<div data-id="${esc(s.id)}" class="${selected === s.id ? 'sel' : ''}"><span>${ZONE[s.zone]?.icon || '•'}</span><b>${esc(s.name)}</b><span class="muted">${esc(s.bubble)}</span></div>`).join('');
      return `<article class="card${selected === a.id ? ' selected' : ''}" data-id="${esc(a.id)}" data-p="${esc(a.product.name)}" style="--c:${esc(a.product.color)}">
        <div class="row1"><div class="title">${esc(a.title)}</div><span class="pill ${esc(a.status)}">${STATUS_TEXT[a.status] || esc(a.status)}</span></div>
        <div class="meta">${meta}</div>
        <div class="now"><span>${z.icon}</span><span class="txt">${esc(a.bubble)}</span><span class="ago" data-ts="${a.lastTs || ''}">${ago(a.lastTs)}</span></div>
        ${timeline ? `<div class="timeline">${timeline}</div>` : ''}
        ${a.prompt ? `<div class="prompt">„${esc(a.prompt)}”</div>` : ''}
        ${subRows ? `<div class="subs">${subRows}</div>` : ''}
      </article>`;
    }).join('');
  }

  function renderLog(agents) {
    const items = [];
    for (const a of agents) {
      for (const x of a.actions.slice(-10)) items.push({ ...x, who: a.kind === 'session' ? a.title : a.name, color: a.product.color });
    }
    items.sort((p, q) => q.ts - p.ts);
    els.log.innerHTML = items.slice(0, 12).map((x) => `<li style="--c:${esc(x.color)}"><time>${clock(x.ts)}</time><span>${ZONE[x.zone]?.icon || '•'}</span><span class="who">${esc(x.who)}</span><span class="what">${esc(x.label)}</span></li>`).join('')
      || '<li><span class="what">Brak zdarzeń</span></li>';
  }

  // ---------- interakcje ----------
  function select(id) {
    selected = selected === id ? null : id;
    for (const sp of sprites.values()) sp.el.classList.toggle('selected', sp.id === selected);
    els.cards.querySelectorAll('.card').forEach((c) => c.classList.toggle('selected', c.dataset.id === selected));
    els.cards.querySelectorAll('.subs [data-id]').forEach((r) => r.classList.toggle('sel', r.dataset.id === selected));
    if (selected) {
      const a = agentsById.get(selected);
      const card = els.cards.querySelector(`.card[data-id="${CSS.escape(a?.parentId || selected)}"]`);
      card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function applyFilter() {
    for (const sp of sprites.values()) sp.el.classList.toggle('dim', !!productFilter && sp.data?.product.name !== productFilter);
    els.cards.querySelectorAll('.card').forEach((c) => c.classList.toggle('dim', !!productFilter && c.dataset.p !== productFilter));
  }

  els.cards.addEventListener('click', (e) => {
    const row = e.target.closest('[data-id]');
    if (row) select(row.dataset.id);
  });
  els.products.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    productFilter = productFilter === chip.dataset.p ? null : chip.dataset.p;
    els.products.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c.dataset.p === productFilter));
    applyFilter();
  });
  els.floor.addEventListener('click', () => { if (selected) select(selected); });

  setInterval(() => {
    document.querySelectorAll('[data-ts]').forEach((el) => { el.textContent = ago(Number(el.dataset.ts)); });
  }, 1000);

  // ---------- źródło danych ----------
  function setConn(kind, text) {
    els.conn.className = `conn ${kind}`;
    els.conn.querySelector('span').textContent = text;
  }

  function setMode(mode) {
    document.querySelectorAll('.seg [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    source?.close();
    window.AgentDemo.stop();
    awaitingFirst = true;
    render({ agents: [] });
    if (mode === 'demo') {
      setConn('demo', 'Dane przykładowe');
      awaitingFirst = false;
      window.AgentDemo.start(render);
      return;
    }
    setConn('', 'Łączenie…');
    source = new EventSource('/api/stream');
    source.onopen = () => setConn('live', 'Połączono');
    source.onerror = () => setConn('down', 'Brak połączenia z serwerem');
    source.onmessage = (e) => {
      awaitingFirst = false;
      render(JSON.parse(e.data));
    };
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mode]');
    if (b) setMode(b.dataset.mode);
  });

  const startDemo = location.protocol === 'file:' || new URLSearchParams(location.search).has('demo');
  setMode(startDemo ? 'demo' : 'live');
})();
