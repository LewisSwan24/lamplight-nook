import { existsSync, mkdirSync, readdirSync, renameSync, rmdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { sorted, type FileSort, type LooseFile, type LooseFolder, type SortBy } from '../shared/folders';
import { localDay } from '../shared/localday';
import { LastMoves } from './last-moves';

const MOST = 5000;
/** Shortcuts stay where they are clicked, and what Windows or a download under way keeps there is not anyone's to move. */
const STAY = /(^\.|^~\$|^desktop\.ini$|^thumbs\.db$|\.(lnk|url|crdownload|part|tmp)$)/i;

/** The loose files of one folder put into smaller ones inside it (plan-2.1.md K342), and back again. What is in folders already is left alone. */
export class SortFolder {
  private root = '';
  private files: LooseFile[] = [];
  private last: LastMoves;
  constructor(file = '') { this.last = new LastMoves(file); }

  open(root: string): LooseFolder {
    this.root = root;
    this.files = readdirSync(root, { withFileTypes: true }).filter((e) => e.isFile() && !STAY.test(e.name)).slice(0, MOST).flatMap((e) => {
      try { return [{ name: e.name, day: localDay(statSync(join(root, e.name)).mtime) }]; } catch { return []; }
    });
    return { name: basename(root) || root, files: this.files };
  }
  sort(by: SortBy, names: Record<FileSort, string>): { went: number; stayed: number } {
    const moved: { from: string; to: string }[] = [];
    const made: string[] = [];
    let stayed = 0;
    const groups = sorted(this.files, by, names);
    const there = groups.map((g) => join(this.root, g.folder));
    // Where everything is to go, written down first.
    if (this.files.length) this.last.start(groups.flatMap((g, i) => g.files.map((name) => ({ from: join(this.root, name), to: join(there[i], name) }))), there.filter((d) => !existsSync(d)));
    for (const { folder, files } of groups) {
      const into = join(this.root, folder);
      // A file may have that very name, with no end to it.
      if (existsSync(into) && !statSync(into).isDirectory()) { stayed += files.length; continue; }
      if (!existsSync(into)) { mkdirSync(into); made.push(into); }
      for (const name of files) {
        const [from, to] = [join(this.root, name), join(into, name)];
        // Nothing is written over; one that is open stays.
        try { if (existsSync(to)) throw new Error('there already'); renameSync(from, to); moved.push({ from, to }); } catch { stayed++; }
      }
    }
    if (this.files.length) this.last.keep(moved, made);
    this.files = [];
    return { went: moved.length, stayed };
  }
  back(): { went: number; stayed: number } {
    const { pairs, made } = this.last.get() ?? { pairs: [], made: [] };
    // One that never went is where it was; one taken somewhere else since is not looked for.
    const moved = pairs.filter((p) => existsSync(p.to));
    const left = moved.filter(({ from, to }) => { try { if (existsSync(from)) return true; renameSync(to, from); return false; } catch { return true; } });
    const went = moved.length - left.length;
    // Only the folders it made, and only once they are empty.
    for (const d of made) try { rmdirSync(d); } catch { /* Something is in there. */ }
    this.last.keep(left, made);
    return { went, stayed: left.length };
  }
  said() { return this.last.said(); }
  forget() { this.last.keep([]); }
}
