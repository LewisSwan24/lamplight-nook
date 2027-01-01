import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BackupStore } from '../app/main/backups';
import { MemoryStore } from '../app/main/memory';
import { migrate } from '../app/main/migrate';
import { openMoving, packShop, unpackShop } from '../app/main/moving';
import { RenameFiles } from '../app/main/rename-files';
import { SortFolder } from '../app/main/sort-folder';

// The tools that move people's own files: nothing is written over, and what was done can be put back.
let base = '';
beforeEach(() => { base = mkdtempSync(join(tmpdir(), 'nook-files-')); });
afterEach(() => rmSync(base, { recursive: true, force: true }));
/** Files that hold their own names, so a swap shows. */
const put = (dir: string, ...names: string[]) => { mkdirSync(dir, { recursive: true }); for (const n of names) writeFileSync(join(dir, n), n); };
const says = (...at: string[]) => readFileSync(join(...at), 'utf8');

describe('renaming files (K300, K451)', () => {
  let dir = '';
  let log = '';
  const at = (...names: string[]) => names.map((n) => join(dir, n));
  beforeEach(() => { dir = join(base, 'a'); log = join(base, 'last-rename.json'); put(dir, '1.txt', '2.txt', 'Case.txt', 'x.txt'); });

  it('swaps two names and changes only the case, and puts all of it back after the shop was closed', () => {
    const files = new RenameFiles(log);
    files.pick(at('1.txt', '2.txt', 'Case.txt'));
    expect(files.rename(['2.txt', '1.txt', 'case.txt'])).toBe('done');
    expect(says(dir, '1.txt')).toBe('2.txt');
    expect(readdirSync(dir)).toContain('case.txt');
    const later = new RenameFiles(log);
    expect(later.said()?.n).toBe(3);
    expect(later.back()).toBe('done');
    expect(readdirSync(dir).sort()).toEqual(['1.txt', '2.txt', 'Case.txt', 'x.txt']);
    expect(says(dir, '1.txt')).toBe('1.txt');
  });
  it('writes over nothing, changes no kind and leaves no folder', () => {
    const files = new RenameFiles(log);
    files.pick(at('1.txt'));
    expect(files.rename(['x.txt'])).toBe('taken');
    expect(says(dir, 'x.txt')).toBe('x.txt');
    for (const name of ['1.exe', '..\\q.txt']) { files.pick(at('1.txt')); expect(files.rename([name]), name).toBe('trouble'); }
  });
  it('moves nothing back over a file that has the old name now', () => {
    const files = new RenameFiles(log);
    files.pick(at('2.txt', 'x.txt'));
    files.rename(['n1.txt', 'n2.txt']);
    put(dir, '2.txt');
    expect(files.back()).toBe('taken');
    expect(says(dir, 'n1.txt')).toBe('2.txt');
  });
});

describe('sorting a folder (K342, K451)', () => {
  const names = { pictures: 'Pictures', papers: 'Papers', tables: 'Tables', slides: 'Slides', sound: 'Sound', video: 'Video', packed: 'Packed', programs: 'Programs', others: 'Others' };
  it('leaves what would meet its own name, and puts the rest back after the shop was closed', () => {
    const dir = join(base, 's');
    put(dir, 'a.png', 'b.pdf', 'd.png', 'e.lnk', 'desktop.ini');
    put(join(dir, 'Pictures'), 'd.png');
    const sort = new SortFolder(join(base, 'last-sort.json'));
    sort.open(dir);
    sort.sort('sort', names as never);
    expect(existsSync(join(dir, 'Pictures', 'a.png'))).toBe(true);
    for (const stays of ['d.png', 'e.lnk', 'desktop.ini']) expect(existsSync(join(dir, stays)), stays).toBe(true);
    new SortFolder(join(base, 'last-sort.json')).back();
    expect(existsSync(join(dir, 'a.png'))).toBe(true);
    expect(existsSync(join(dir, 'b.pdf'))).toBe(true);
    expect(readdirSync(join(dir, 'Pictures'))).toEqual(['d.png']);
  });
});

describe('copies made by themselves (K64)', () => {
  it('keeps five of its own and never touches a file of yours', async () => {
    const dir = join(base, 'copies');
    put(dir, 'shop.zip', 'mine.txt');
    const store = new BackupStore(join(base, 'backups.json'));
    store.set({ dir, every: 1 });
    await store.make('shop.zip', '2026-12-01', async (to) => writeFileSync(to, 'copy'));
    expect(says(dir, 'shop.zip')).toBe('shop.zip');
    for (let i = 1; i <= 7; i++) await store.make(`d${i}.zip`, `2026-12-1${i}`, async (to) => writeFileSync(to, 'copy'));
    expect(readdirSync(dir).filter((f) => !['shop.zip', 'mine.txt'].includes(f)).sort()).toEqual(['d3.zip', 'd4.zip', 'd5.zip', 'd6.zip', 'd7.zip']);
    await store.make('z.zip', '2026-12-20', async () => { throw new Error('no room'); }).catch(() => {});
    expect(new BackupStore(join(base, 'backups.json')).get().failed).toBe(true);
    expect(readdirSync(dir)).toHaveLength(7);
  });
});

describe('moving the shop to another computer (K16, K459)', () => {
  it.each(['1.0.0', '1.9.0', '2.0.0'])('a shop of %s: its works come, no key does, and what was there is put aside whole', async (version) => {
    const home = join(base, 'old');
    const from = { dir: join(home, 'data'), workRoot: join(home, 'Documents', '小灯屋', '委托') };
    mkdirSync(from.dir, { recursive: true });
    const kept = join(__dirname, 'fixtures/userdata', version);
    for (const f of readdirSync(kept)) writeFileSync(join(from.dir, f), says(kept, f).split('{HOME}').join(JSON.stringify(home).slice(1, -1)));
    const raw = JSON.parse(says(from.dir, 'memory.json')) as { commissions: { title: string; folder?: string }[] };
    from.workRoot = (JSON.parse(says(from.dir, 'settings.json')) as { workRoot?: string }).workRoot ?? from.workRoot;
    for (const c of raw.commissions) if (c.folder) put(c.folder, 'index.html');
    migrate(from.dir, new Date());
    // A long manuscript in a file from elsewhere says nothing of where to look on this computer, a network share least of all.
    const store = JSON.parse(says(from.dir, 'memory.json')) as { desk?: object };
    const long = { id: 'n1', name: '长稿', file: '\\\\somewhere\\share\\a.docx', days: [{ day: '2026-12-29', n: 5 }] };
    writeFileSync(join(from.dir, 'memory.json'), JSON.stringify({ ...store, desk: { ...store.desk, manuscripts: [long] } }));
    for (const secret of ['api-key.bin', 'connections.json']) writeFileSync(join(from.dir, secret), 'secret');
    const zip = join(base, 'shop.zip');
    await packShop(from, zip, true, new Date());
    const got = await openMoving(zip);
    if (!got.ok) throw new Error('the file does not open');
    expect([...got.opened.entries.keys()].filter((k) => /key|connections/.test(k))).toEqual([]);

    const to = { dir: join(base, 'new', 'data'), workRoot: join(base, 'new', 'Docs') };
    put(to.dir, 'desk.json');
    mkdirSync(to.workRoot, { recursive: true });
    writeFileSync(join(to.dir, 'memory.json'), '{"commissions":[],"stuckNotes":[],"projects":[]}');
    writeFileSync(join(to.dir, 'settings.json'), JSON.stringify({ workRoot: to.workRoot }));
    const aside = await unpackShop(got.opened, to, new Date());
    const now = JSON.parse(says(to.dir, 'memory.json')) as typeof raw;
    expect(now.commissions.map((c) => c.title)).toEqual(raw.commissions.map((c) => c.title));
    const moved = now.commissions.filter((c) => c.folder?.startsWith(to.workRoot));
    expect(moved.length).toBeGreaterThan(0);
    for (const c of moved) expect(existsSync(join(c.folder!, 'index.html')), c.title).toBe(true);
    expect(says(aside, 'desk.json')).toBe('desk.json');
    expect(new MemoryStore(join(to.dir, 'memory.json')).get().commissions).toHaveLength(raw.commissions.length);
    expect(new MemoryStore(join(to.dir, 'memory.json')).desk().manuscripts).toEqual([{ ...long, file: '' }]);
  });
});
