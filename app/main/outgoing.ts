import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { OnItsWay, ShareFormat } from '../shared/types';

const FORMATS: readonly ShareFormat[] = ['pdf', 'page', 'long', 'file', 'zip'];
/** Made this lately, the same file does for another try. */
const FRESH_MS = 5_000;
/** What was copied may be pasted much later; after this it goes. */
const KEPT_MS = 2 * 86_400_000;
const LONGEST_MS = 20_000;

/**
 * A finished work on its way out by hand (D41): made into the one file that sharing makes, in a folder of the shop's own, to be pasted
 * into a message or dragged into a window. The work itself is never handed over, so nothing done to the copy reaches it.
 */
export class Outgoing {
  private made = new Map<string, { at: number; file: Promise<string | null> }>();
  /** Those that are ready: a drag has to begin at once. */
  private ready = new Map<string, string>();
  constructor(private dir: string, private pack: (id: string, as: ShareFormat) => Promise<{ name: string; data: Buffer } | null>, private now: () => number = Date.now) {}

  /** The file, made now unless it just was; null when there is nothing to send. */
  make(id: string, as: ShareFormat): Promise<string | null> {
    const key = `${id}|${as}`;
    const had = this.made.get(key);
    if (had && this.now() - had.at < FRESH_MS) return had.file;
    const file = this.pack(id, as).then((out) => {
      if (!out?.data.length) return null;
      mkdirSync(this.dir, { recursive: true });
      // A folder for each: the file keeps the name of the work, whatever else is waiting to be pasted.
      const to = join(mkdtempSync(join(this.dir, 'out-')), out.name);
      writeFileSync(to, out.data);
      this.ready.set(key, to);
      return to;
    });
    this.made.set(key, { at: this.now(), file });
    file.catch(() => this.made.delete(key));
    return file;
  }
  /** Made, and handed to whoever does something with it: what it came to, or why not. Never thrown: a button waits for the answer. */
  async send(id: string, as: ShareFormat, to: (file: string) => boolean | Promise<boolean>): Promise<OnItsWay> {
    try {
      const file = await this.make(id, as);
      if (!file) return 'gone';
      const size = statSync(file).size;
      return await to(file) ? { name: basename(file), size } : 'failed';
    } catch { return 'failed'; }
  }
  /** The work is not as it was: what was made of it is not handed over again. */
  changed(id: string) { for (const as of FORMATS) { this.made.delete(`${id}|${as}`); this.ready.delete(`${id}|${as}`); } }
  at(id: string, as: ShareFormat): string | undefined {
    const file = this.ready.get(`${id}|${as}`);
    return file && existsSync(file) ? file : undefined;
  }

  /** How a work of this kind went out the last time. */
  last(formats: readonly ShareFormat[]): ShareFormat | undefined { return this.lasts()[formats.join()]; }
  went(formats: readonly ShareFormat[], as: ShareFormat) {
    mkdirSync(this.dir, { recursive: true });
    writeFileSync(join(this.dir, 'last.json'), JSON.stringify({ ...this.lasts(), [formats.join()]: as }));
  }
  private lasts(): Record<string, ShareFormat> {
    try {
      return Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(this.dir, 'last.json'), 'utf8')) as object).filter(([k, v]) => FORMATS.includes(v) && k.split(',').includes(v)));
    } catch { return {}; }
  }

  /** As the shop opens: what has lain here for days has been pasted, or never will be. */
  tidy() {
    if (!existsSync(this.dir)) return;
    for (const name of readdirSync(this.dir)) {
      const at = join(this.dir, name);
      if (name.startsWith('out-') && this.now() - statSync(at).mtimeMs > KEPT_MS) rmSync(at, { recursive: true, force: true });
    }
  }
}

/** Put on the clipboard as a file, as Explorer does it. Electron can only write text, pictures and formats of its own there; the path goes by the environment, never into the command. */
export const fileToClipboard = (file: string): Promise<boolean> => new Promise((done) => {
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Set-Clipboard -LiteralPath $env:NOOK_FILE'], { env: { ...process.env, NOOK_FILE: file }, windowsHide: true, timeout: LONGEST_MS }, (err) => done(!err));
});
