import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { intoPlace } from './into-place';

/**
 * What was said about each work when it was asked about (plan-2.1.md K276), kept on this computer so that it need not be paid for
 * twice: `answers.json`, by work and by what was asked. `at` is the time of the file it was said of.
 */
type Entry = { day: string; at: number; value: unknown };
type All = Record<string, Record<string, Entry>>;
/** The works asked about longest ago are let go first. */
const WORKS_MOST = 300;

export class KeptAnswers {
  private all: All = {};
  constructor(private file: string) {
    if (!existsSync(file)) return;
    try {
      const read = JSON.parse(readFileSync(file, 'utf8')) as unknown;
      if (read && typeof read === 'object' && !Array.isArray(read)) this.all = read as All;
    } catch { /* only a convenience: begun again */ }
  }

  of(id: string): Record<string, Entry> {
    return Object.hasOwn(this.all, id) ? this.all[id] : {};
  }

  put(id: string, key: string, entry: Entry) {
    const { [id]: had = {}, ...rest } = this.all;
    this.all = Object.fromEntries([...Object.entries(rest), [id, { ...had, [key]: entry }]].slice(-WORKS_MOST));
    this.save();
  }

  drop(id: string, key: string) {
    if (!(key in this.of(id))) return;
    delete this.all[id][key];
    this.save();
  }

  private save() {
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.all));
    intoPlace(`${this.file}.tmp`, this.file);
  }
}
