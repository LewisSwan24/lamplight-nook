import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { intoPlace } from './into-place';
import type { InboxState } from '../shared/types';

/**
 * A folder the shop keeps an eye on (plan-2.1.md K278): every new file put in it is made into something by a saved slip. Kept in
 * `inbox.json`. What lay there when it was switched on is left alone, and no more than so many are begun in a day.
 */
export const INBOX_MOST = [1, 3, 5, 10, 20] as const;
const SEEN_MOST = 5000;
const DONE_MOST = 20;
/** Half-written files, and what other programs leave lying about. */
const SKIP = /^(\.|~\$)|\.(tmp|part|crdownload|download|lnk|url|ini|db)$/i;
type Kept = { dir: string; slip: string; on: boolean; most: number; seen: string[]; today: { day: string; n: number }; done: { name: string; day: string }[] };
const EMPTY: Kept = { dir: '', slip: '', on: false, most: 3, seen: [], today: { day: '', n: 0 }, done: [] };

export class Inbox {
  private kept: Kept = { ...EMPTY };
  /** Size and time as they were at the last look: a file still being copied changes between two. */
  private pending = new Map<string, string>();

  constructor(private file: string, private goneMost = SEEN_MOST) {
    if (!existsSync(file)) return;
    try {
      const v = JSON.parse(readFileSync(file, 'utf8')) as Partial<Kept>;
      this.kept = { ...EMPTY, ...(typeof v.dir === 'string' ? { dir: v.dir } : {}), ...(typeof v.slip === 'string' ? { slip: v.slip } : {}), on: v.on === true, most: INBOX_MOST.find((n) => n === v.most) ?? EMPTY.most,
        seen: Array.isArray(v.seen) ? v.seen.filter((s) => typeof s === 'string') : [], today: v.today && typeof v.today.day === 'string' && Number.isInteger(v.today.n) ? v.today : EMPTY.today, done: Array.isArray(v.done) ? v.done.filter((d) => typeof d?.name === 'string' && typeof d.day === 'string') : [] };
    } catch { /* begun again: switched off, so nothing starts by itself */ }
  }

  state(day: string): InboxState {
    const { dir, slip, on, most, done, today } = this.kept;
    return { dir, slip, on, most, done, left: Math.max(0, most - (today.day === day ? today.n : 0)), gone: Boolean(dir) && !existsSync(dir) };
  }
  get slip() { return this.kept.slip; }

  set(change: { dir?: string; slip?: string; on?: boolean; most?: number }) {
    const was = this.kept;
    this.kept = { ...was, ...change, most: INBOX_MOST.find((n) => n === change.most) ?? was.most };
    if (!this.kept.dir || !this.kept.slip) this.kept.on = false;
    // What is there already was not put in for this.
    if (this.kept.on && (!was.on || this.kept.dir !== was.dir)) this.kept.seen = this.files().map((f) => f.key);
    this.save();
  }

  /** The files that have come since, as many as may still be begun today; each is given once. */
  fresh(day: string): string[] {
    if (!this.kept.on || !existsSync(this.kept.dir)) return [];
    const seen = new Set(this.kept.seen);
    const all = this.files();
    const here = all.filter((f) => !seen.has(f.key));
    const still = here.filter((f) => this.pending.get(f.name) === f.key).slice(0, this.state(day).left);
    this.pending = new Map(here.map((f) => [f.name, f.key]));
    if (!still.length) return [];
    // Those still in the folder are never forgotten, however many they are, or they would be begun as new (plan-2.1.md K453).
    const there = new Set(all.map((f) => f.key));
    const gone = this.kept.seen.filter((k) => !there.has(k)).slice(-this.goneMost);
    const kept = [...gone, ...this.kept.seen.filter((k) => there.has(k))];
    const n = (this.kept.today.day === day ? this.kept.today.n : 0) + still.length;
    this.kept = { ...this.kept, seen: [...kept, ...still.map((f) => f.key)], today: { day, n }, done: [...this.kept.done, ...still.map((f) => ({ name: f.name, day }))].slice(-DONE_MOST) };
    this.save();
    return still.map((f) => join(this.kept.dir, f.name));
  }

  private files(): { name: string; key: string }[] {
    if (!existsSync(this.kept.dir)) return [];
    return readdirSync(this.kept.dir, { withFileTypes: true }).filter((e) => e.isFile() && !SKIP.test(e.name)).flatMap((e) => {
      const { size, mtimeMs } = statSync(join(this.kept.dir, e.name));
      return size ? [{ name: e.name, key: `${e.name}|${size}|${Math.round(mtimeMs)}` }] : [];
    });
  }

  private save() {
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.kept, null, 1));
    intoPlace(`${this.file}.tmp`, this.file);
  }
}
