// Pod GNOME z Waylandem okno, które nie ma fokusu, nie może go sobie wziąć: powłoka tylko je podświetla („Okno jest
// gotowe”). Link vscode:// lub antigravity:// z Agent Kingdom kończy się właśnie tak. To rozszerzenie wynosi na wierzch okna
// edytorów (VS Code, Antigravity IDE, Cursor, Windsurf, Zed), gdy zgłoszą taką prośbę. Inne aplikacje zostają bez zmian.
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const isEditor = (win) => {
  const wm = win.get_wm_class?.() ?? '';
  const app = win.get_gtk_application_id?.() ?? '';
  const title = win.get_title?.() ?? '';
  const cls = `${wm} ${app} ${title}`.toLowerCase();
  return /(code|com\.microsoft\.vscode|antigravity|cursor|windsurf|zed)/i.test(cls);
};

export default class VSCodeNaFront extends Extension {
  enable() {
    this._ids = ['window-demands-attention', 'window-marked-urgent'].map((sig) =>
      global.display.connect(sig, (_display, win) => {
        if (win && isEditor(win)) {
          const time = global.get_current_time();
          const ws = global.workspace_manager?.get_active_workspace?.();
          if (ws && win.get_workspace() !== ws) win.change_workspace(ws);
          win.unminimize();
          win.raise();
          win.activate(time);
          Main.activateWindow(win, time);
        }
      }));
  }

  disable() {
    for (const id of this._ids ?? []) global.display.disconnect(id);
    this._ids = null;
  }
}
