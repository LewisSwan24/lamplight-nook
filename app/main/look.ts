import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { CommissionMemo } from '../shared/types';
import { wordsOfFile } from './compare';
import { reallyInside } from './paths';

const plain = (text: string) => text.normalize('NFKC').toLowerCase();
/** As much of one file's words as is kept for finding. */
const WORDS_KEPT = 200_000;
export type FoundInside = { id: string; line: string };

/**
 * Finding a work by what is written in it (plan-2.1.md K18). Each main file is read once and again only when it changes;
 * the words stay in memory, never in a file. Reading a big shelf takes a while the first time, so the shop goes on
 * between files, and a newer question ends an older one.
 */
export class WordsInside {
  private kept = new Map<string, { stamp: string; lines: string[] }>();
  private asked = 0;

  private linesOf(id: string, file: string): string[] {
    const st = statSync(file);
    const stamp = `${file}|${st.mtimeMs}|${st.size}`;
    const had = this.kept.get(id);
    if (had?.stamp === stamp) return had.lines;
    const lines: string[] = [];
    let left = WORDS_KEPT;
    try {
      for (const line of wordsOfFile(file)) {
        if ((left -= line.length) < 0) break;
        lines.push(line);
      }
    } catch { /* a file that can't be read has no words to find */ }
    this.kept.set(id, { stamp, lines });
    return lines;
  }

  /** The works whose file has every word of `query` somewhere in it, with the line that has most of them; null: a newer question came. */
  async find(query: string, memos: CommissionMemo[]): Promise<FoundInside[] | null> {
    const ask = ++this.asked;
    const words = plain(query).split(/\s+/).filter(Boolean);
    const found: FoundInside[] = [];
    if (!words.length) return found;
    for (const memo of memos) {
      const file = mainFile(memo);
      if (!file) continue;
      if (!this.kept.has(memo.id)) await new Promise((r) => setImmediate(r));
      if (ask !== this.asked) return null;
      const missing = new Set(words);
      let best = { hits: 0, line: '' };
      for (const line of this.linesOf(memo.id, file)) {
        const text = plain(line);
        const hits = words.filter((w) => text.includes(w));
        hits.forEach((w) => missing.delete(w));
        if (hits.length > best.hits) best = { hits: hits.length, line };
      }
      if (!missing.size) found.push({ id: memo.id, line: around(best.line, words) });
    }
    return found;
  }
}

/** A long line cut down to what is around the first word looked for. */
function around(line: string, words: string[]): string {
  const at = Math.max(0, Math.min(...words.map((w) => plain(line).indexOf(w)).filter((i) => i >= 0)));
  const from = Math.max(0, at - 24);
  const cut = line.slice(from, from + 90).trim();
  return `${from > 0 ? '\u2026' : ''}${cut}${from + 90 < line.length ? '\u2026' : ''}`;
}

/** The main thing a finished work made, if it is still in the work's own folder. */
export function mainFile(memo: CommissionMemo | undefined): string | null {
  const main = memo?.folder && memo.main ? join(memo.folder, memo.main) : null;
  return main && existsSync(main) && statSync(main).isFile() && reallyInside(memo!.folder, main) ? main : null;
}
