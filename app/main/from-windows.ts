import { app, shell } from 'electron';
import { existsSync, rmSync, statSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { LOCALES, strings } from '../shared/i18n';

/**
 * Ways into the shop from Windows itself (plan-2.1.md K317): two things to do on a right click on its icon in the taskbar, and, for
 * those who turn it on, a place in Explorer's "Send to". Both start the shop again with a word for the one that is running.
 */
export type Asked = { do: 'note' } | { do: 'slip'; files: string[] } | null;
const HAND = '--hand';

export function askedBy(argv: readonly string[]): Asked {
  if (argv.includes('--do=note')) return { do: 'note' };
  if (argv.includes('--do=slip')) return { do: 'slip', files: [] };
  const at = argv.indexOf(HAND);
  if (at < 0) return null;
  // Chromium may put words of its own among them.
  const files = argv.slice(at + 1).filter((a) => !a.startsWith('--') && isAbsolute(a) && existsSync(a) && statSync(a).isFile());
  return files.length ? { do: 'slip', files } : null;
}

export function taskbarTasks() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  const T = strings.ui.fromWindows;
  app.setUserTasks((['slip', 'note'] as const).map((what) => ({ program: process.execPath, arguments: `--do=${what}`, title: T.tasks[what], description: T.tasks[what], iconPath: process.execPath, iconIndex: 0 })));
}

/** At the start: the shortcut goes by the name of the language in use. */
export const sendToNamed = (on: boolean): void => { if (on && process.platform === 'win32' && app.isPackaged && others().some((n) => existsSync(link(n)))) sendTo(true); };
const link = (name = strings.ui.fromWindows.name) => join(app.getPath('appData'), 'Microsoft', 'Windows', 'SendTo', `${name}.lnk`);
/** The one under the shop's name in the other language, from before that was changed (plan-2.1.md K505). */
const others = () => Object.values(LOCALES).map((l) => l.ui.fromWindows.name).filter((n) => n !== strings.ui.fromWindows.name);
/** Put there or taken away; false when Windows did not let it. */
export function sendTo(on: boolean): boolean {
  if (process.platform !== 'win32' || !app.isPackaged) return false;
  for (const name of others()) rmSync(link(name), { force: true });
  if (!on) { rmSync(link(), { force: true }); return true; }
  return shell.writeShortcutLink(link(), { target: process.execPath, args: HAND, description: strings.ui.fromWindows.name });
}
