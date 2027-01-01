import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { clearRoom, roomTaken } from '../app/main/storage';

let dir = '';
const put = (...at: string[]) => { mkdirSync(join(dir, ...at.slice(0, -1)), { recursive: true }); writeFileSync(join(dir, ...at), 'x'); };
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'nook-forget-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('forgetting it all (K448)', () => {
  const used = () => {
    const store = new MemoryStore(join(dir, 'memory.json'));
    store.changeDesk({ do: 'addNote', text: 'call the plumber' });
    store.changeDesk({ do: 'addPurse', sum: 3500, kind: 'food', words: 'lunch', out: true, day: '2026-12-27' } as never);
    put('album', 'mine-1.png');
    put('backup', '2026-12-01-v5', 'memory.json');
    put('backup', '2026-12-01-v5', 'desk.json');
    put('backup', '2026-12-01-v5', 'settings.json');
    return store;
  };
  it('keeps what you wrote yourself unless you say otherwise', () => {
    const store = used();
    store.clear(false);
    expect(store.desk().notes.map((n) => n.text)).toEqual(['call the plumber']);
    expect(new MemoryStore(join(dir, 'memory.json')).desk().notes.map((n) => n.text)).toEqual(['call the plumber']);
  });
  it('leaves nothing of it on the disk when you do', () => {
    const store = used();
    store.clear(true);
    expect(new MemoryStore(join(dir, 'memory.json')).desk().notes).toEqual([]);
    const left = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
    expect(left.filter((f) => readFileSync(f, 'utf8').includes('plumber'))).toEqual([]);
    expect(existsSync(join(dir, 'album'))).toBe(false);
    expect(readdirSync(join(dir, 'backup', '2026-12-01-v5'))).toEqual(['settings.json']);
  });
});

describe('clearing room (K26)', () => {
  it('takes only what was asked for, and never the latest two backups, the works, their versions or the pictures', async () => {
    for (const [i, name] of ['2026-10-01-v3', '2026-11-01-v4', '2026-12-01-v5'].entries()) { put('backup', name, 'memory.json'); utimesSync(join(dir, 'backup', name), 1_700_000_000 + i * 1000, 1_700_000_000 + i * 1000); }
    for (const at of [['versions', 'p1', 'a'], ['album', 'a.png'], ['framed', 'f.png'], ['recordings', 'r.jsonl'], ['previews', 'p.html'], ['logs', 'main.log'], ['memory.json'], ['work', 'index.html']]) put(...at);
    expect(await roomTaken(dir, [join(dir, 'work')])).toMatchObject({ works: 1, versions: 1, pictures: 2, recordings: 1, previews: 1, logs: 1, backups: 3, oldBackups: 1 });
    clearRoom(dir, 'backups');
    expect(readdirSync(join(dir, 'backup')).sort()).toEqual(['2026-11-01-v4', '2026-12-01-v5']);
    clearRoom(dir, 'recordings');
    clearRoom(dir, 'previews');
    clearRoom(dir, 'logs');
    for (const gone of ['recordings/r.jsonl', 'previews/p.html', 'logs/main.log']) expect(existsSync(join(dir, gone)), gone).toBe(false);
    for (const kept of ['versions/p1/a', 'album/a.png', 'framed/f.png', 'memory.json', 'work/index.html']) expect(existsSync(join(dir, kept)), kept).toBe(true);
  });
});
