import { BrowserWindow, screen } from 'electron';
import { strings } from '../shared/i18n';
import { IPC } from '../shared/types';
import type { MiniCorner } from '../shared/comfort';
import { MINI_IDLE, type MiniEvent, type MiniState, nextMini } from '../shared/mini';

/** The corner window in screen pixels: the counter corner at 3x, and a line of status under it. */
export const MINI_SIZE = { width: 288, height: 200 } as const;
const MARGIN = 16;

/**
 * A small always-on-top window in the corner of the desktop (plan.md R3): while the shop is out of
 * sight, Adeng stands at the counter there and follows the real work. Clicking it brings the shop back.
 */
export class MiniWindow {
  private win: BrowserWindow | null = null;
  state: MiniState = MINI_IDLE;

  constructor(private preload: string, private load: (w: BrowserWindow) => void, private place: () => { corner: MiniCorner; size: number }) {}

  /** The corner and the size the user picked (plan-2.1.md K80), on the screen it is on. */
  private bounds() {
    const { corner, size } = this.place();
    const area = (this.win && !this.win.isDestroyed() ? screen.getDisplayMatching(this.win.getBounds()) : screen.getPrimaryDisplay()).workArea;
    const [width, height] = [Math.round(MINI_SIZE.width * size), Math.round(MINI_SIZE.height * size)];
    return {
      width, height,
      x: corner.endsWith('Left') ? area.x + MARGIN : area.x + area.width - width - MARGIN,
      y: corner.startsWith('top') ? area.y + MARGIN : area.y + area.height - height - MARGIN,
    };
  }
  moved() {
    if (!this.win || this.win.isDestroyed()) return;
    this.win.setBounds(this.bounds());
  }

  feed(ev: MiniEvent) {
    this.state = nextMini(this.state, ev);
    this.win?.webContents.send(IPC.miniPush, this.state);
  }

  /** A note is being written in it (plan-2.1.md K48): it stays up whether the shop is out of sight or not. */
  private writing = false;
  private wanted = false;

  /** Up with a line to write on, and the keys go to it. */
  write() {
    if (!this.win || this.win.isDestroyed()) this.create();
    const w = this.win!;
    this.writing = true;
    w.show();
    w.focus();
    const say = () => w.webContents.send(IPC.miniWrite);
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', () => setTimeout(say, 200));
    else say();
  }
  wrote() {
    this.writing = false;
    if (!this.wanted) this.win?.hide();
    // Back to whatever was in front before.
    else this.win?.blur();
  }

  /** Show it (without taking focus from whatever the user is doing), or put it away. */
  setVisible(on: boolean) {
    this.wanted = on;
    if (this.writing) return;
    if (!on) return this.win?.hide();
    if (!this.win || this.win.isDestroyed()) this.create();
    if (!this.win!.isVisible()) this.win!.showInactive();
  }

  is(w: BrowserWindow) {
    return w === this.win;
  }

  get visible() {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible());
  }

  destroy() {
    this.win?.destroy();
    this.win = null;
  }

  private create() {
    this.win = new BrowserWindow({
      ...this.bounds(),
      title: strings.ui.mini.title,
      frame: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      useContentSize: true,
      backgroundColor: '#1b1712',
      webPreferences: { preload: this.preload, contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    this.win.on('closed', () => { this.win = null; });
    this.load(this.win);
  }
}
