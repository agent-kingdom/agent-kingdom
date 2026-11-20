'use strict';
// Agent Kingdom — Extensible Code Editor Registry.
//
// Allows opening worktrees/repositories directly in the user's preferred IDE or editor.
// Anyone can register a custom editor:
//   window.KISEditors.register('my-editor', {
//     name: 'My Editor',
//     shortName: 'ME',
//     svg: '<svg ...>...</svg>',
//     urlScheme: (dir) => `myeditor://open?path=${encodeURI(dir)}`,
//   });

(() => {
  const editors = new Map();

  const KISEditors = {
    register(id, def) {
      if (!id || typeof def !== 'object') return;
      editors.set(id, {
        id,
        name: def.name || id,
        shortName: def.shortName || def.name || id,
        icon: def.icon || '💻',
        svg: def.svg || null,
        urlScheme: typeof def.urlScheme === 'function' ? def.urlScheme : (dir) => `${id}://file${encodeURI(dir)}`,
      });
    },

    get(id) {
      return editors.get(id) || editors.get('vscode') || null;
    },

    list() {
      return [...editors.values()];
    },

    activeId() {
      return window.KIS_CONFIG?.topics?.editor || 'vscode';
    },

    active() {
      return this.get(this.activeId());
    },

    open(dir, btn, editorId) {
      if (!dir || typeof dir !== 'string') return;
      const editor = this.get(editorId || this.activeId());
      if (!editor) return;

      const was = btn?.textContent;
      if (btn) {
        btn.textContent = 'Otwieram…';
        setTimeout(() => { if (btn.isConnected) btn.textContent = was; }, 1500);
      }

      // 1. Wywołanie CLI edytora z flagą -r przez lokalny serwer (wynosi okno na wierzch / bring to front)
      try {
        fetch('/api/open-editor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dir, editor: editor.id }),
        }).catch(() => {});
      } catch {}

      // 2. Standardowy URL scheme (wsparcie w przeglądarce i zewnętrznych klientach)
      const a = document.createElement('a');
      a.href = editor.urlScheme(dir);
      a.click();
    },
  };

  // --- Built-in standard editors with clean SVG icons ---
  // Canonical official Visual Studio Code vector path
  const VSCODE_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.94-2.377A1.5 1.5 0 0 0 24 20.06V3.939a1.5 1.5 0 0 0-.85-1.352zm-5.146 14.861L10.826 12l7.178-5.448v10.896z"/></svg>';
  const CURSOR_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 2L2 19.5l9.5-3.5L21 19.5 12 2zm0 3.8l6.1 11.2-5.6-2.1-.5-.2-.5.2-5.6 2.1L12 5.8z"/></svg>';
  const WINDSURF_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M2.5 19c4-1 7.5-3 10-7 2.5 4 6 6 10 7-3.5 1.5-7 2-10 2s-6.5-.5-10-2zm9.5-9C10.5 6 9 3 6.5 2c3 1.5 5 4.5 5.5 8zm0 0c.5-3.5 2.5-6.5 5.5-8-2.5 1-4 4-5.5 8z"/></svg>';
  const ZED_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M3 4h18v3.5L8.5 16.5H21V20H3v-3.5L15.5 7.5H3V4z"/></svg>';
  const IDEA_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M2 3h20v18H2V3zm2 2v14h16V5H4zm3 3h2v8H7V8zm4 0h6v2h-4v1h3v2h-3v1h4v2h-6V8z"/></svg>';
  const ANTIGRAVITY_SVG = '<svg class="ed-svg" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';

  KISEditors.register('vscode', {
    name: 'VS Code',
    shortName: 'VS',
    icon: '',
    svg: VSCODE_SVG,
    urlScheme: (dir) => `vscode://file${encodeURI(dir)}?windowId=_blank`,
  });

  KISEditors.register('antigravity', {
    name: 'Antigravity',
    shortName: 'AGY',
    icon: '',
    svg: ANTIGRAVITY_SVG,
    urlScheme: (dir) => `antigravity://file${encodeURI(dir)}?windowId=_blank`,
  });

  KISEditors.register('cursor', {
    name: 'Cursor',
    shortName: 'Cursor',
    icon: '',
    svg: CURSOR_SVG,
    urlScheme: (dir) => `cursor://file${encodeURI(dir)}?windowId=_blank`,
  });

  KISEditors.register('windsurf', {
    name: 'Windsurf',
    shortName: 'Windsurf',
    icon: '',
    svg: WINDSURF_SVG,
    urlScheme: (dir) => `windsurf://file${encodeURI(dir)}?windowId=_blank`,
  });

  KISEditors.register('zed', {
    name: 'Zed',
    shortName: 'Zed',
    icon: '',
    svg: ZED_SVG,
    urlScheme: (dir) => `zed://file${encodeURI(dir)}`,
  });

  KISEditors.register('idea', {
    name: 'IntelliJ IDEA',
    shortName: 'IDEA',
    icon: '',
    svg: IDEA_SVG,
    urlScheme: (dir) => `idea://open?file=${encodeURI(dir)}`,
  });

  window.KISEditors = KISEditors;
})();
