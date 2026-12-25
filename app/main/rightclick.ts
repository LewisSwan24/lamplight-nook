import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from 'electron';
import { strings } from '../shared/i18n';

/** The menu of the right button (plan-2.1.md K367): undo, cut, copy and paste where one writes, copy where something is picked out, and a picture on a card. */
export function rightClicks(win: BrowserWindow): void {
  win.webContents.on('context-menu', (_e, p) => void (async () => {
    const R = strings.ui.rightClick;
    const list: MenuItemConstructorOptions[] = [];
    if (p.isEditable) list.push({ role: 'undo', label: R.undo, enabled: p.editFlags.canUndo }, { role: 'redo', label: R.redo, enabled: p.editFlags.canRedo }, { type: 'separator' },
      { role: 'cut', label: R.cut, enabled: p.editFlags.canCut }, { role: 'copy', label: R.copy, enabled: p.editFlags.canCopy }, { role: 'paste', label: R.paste, enabled: p.editFlags.canPaste }, { role: 'pasteAndMatchStyle', label: R.plain, enabled: p.editFlags.canPaste }, { type: 'separator' }, { role: 'selectAll', label: R.all });
    else if (p.selectionText.trim()) list.push({ role: 'copy', label: R.copy });
    // The shop itself is drawn on a canvas too; only a picture lying on a card is offered.
    if ((p.mediaType === 'image' || p.mediaType === 'canvas') && await win.webContents.executeJavaScript(`!!document.elementFromPoint(${Number(p.x)}, ${Number(p.y)})?.closest('.card')`).catch(() => false)) {
      if (list.length) list.push({ type: 'separator' });
      list.push({ label: strings.ui.cutOut.copy, click: () => win.webContents.copyImageAt(p.x, p.y) });
    }
    if (list.length && !win.isDestroyed()) Menu.buildFromTemplate(list).popup({ window: win });
  })());
}
