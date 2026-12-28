import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

/** Files Word or Excel has open, as Windows answers for them: they can be read, and nothing can be written over them. */
const open = vi.hoisted(() => new Set<string>());
vi.mock('node:fs', async (real) => {
  const fs = await real<typeof import('node:fs')>();
  const busy = (path: unknown) => { if (open.has(String(path))) throw Object.assign(new Error(`EBUSY: resource busy or locked, open '${String(path)}'`), { code: 'EBUSY' }); };
  return {
    ...fs,
    openSync: (path: string, flags: string) => { if (flags !== 'r') busy(path); return fs.openSync(path, flags); },
    writeFileSync: (path: string, data: string) => { busy(path); fs.writeFileSync(path, data); },
    copyFileSync: (from: string, to: string) => { busy(to); fs.copyFileSync(from, to); },
    rmSync: (path: string, o?: object) => { busy(path); fs.rmSync(path, o); },
  };
});
const { canSaveAt, heldElsewhere } = await import('../app/main/held');
const { VersionStore, entriesIn } = await import('../app/main/versions');
const { ProjectVersions } = await import('../app/main/project-versions');
const { officeServer } = await import('../app/main/office/tools');
const { sdkServer } = await import('../app/main/nook-tools');
const { workEntries } = await import('../app/main/export');
const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');

const home = mkdtempSync(join(tmpdir(), 'nook-held-elsewhere-'));
afterAll(() => { open.clear(); rmSync(home, { recursive: true, force: true }); });
beforeEach(() => open.clear());

it('a file another program has open is known before anything is done to it', () => {
  const file = join(home, 'letter.docx');
  writeFileSync(file, 'x');
  expect(heldElsewhere([file, join(home, 'not there.docx')])).toBe(false);
  open.add(file);
  expect(heldElsewhere([file])).toBe(true);
  expect(readFileSync('app/main/index.ts', 'utf8')).toMatch(/heldElsewhere\([^)]*mainFile\(memo\)[\s\S]{0,120}error: 'held'/);
});
it('a place where nothing can be saved is known before the work is written there, and no file is left behind', () => {
  const file = join(home, 'list.pdf');
  expect(canSaveAt(file)).toBe(true);
  expect(existsSync(file)).toBe(false);
  writeFileSync(file, 'x');
  expect(canSaveAt(file)).toBe(true);
  expect(readFileSync(file, 'utf8')).toBe('x');
  open.add(file);
  expect(canSaveAt(file)).toBe(false);
  expect(canSaveAt(join(home, 'no such folder', 'list.pdf'))).toBe(false);
  // Every save dialog of the shop asks again then.
  const main = readFileSync('app/main/index.ts', 'utf8');
  expect(main.match(/showSaveDialog\(/g)).toHaveLength(1);
  expect(main).toMatch(/showSaveDialog\([\s\S]{0,200}canSaveAt\(/);
});
it('undoing in a folder the user lent leaves everything alone while one of the files is open', () => {
  const folder = join(home, 'lent');
  mkdirSync(folder);
  writeFileSync(join(folder, 'a.txt'), 'mine a');
  writeFileSync(join(folder, 'b.xlsx'), 'mine b');
  const store = new VersionStore(join(home, 'versions'));
  for (const name of ['a.txt', 'b.xlsx']) { store.keepOriginal(folder, join(folder, name)); writeFileSync(join(folder, name), 'changed'); }
  open.add(join(folder, 'b.xlsx'));
  expect(store.undo(folder)).toBe('held');
  expect(readFileSync(join(folder, 'a.txt'), 'utf8')).toBe('changed');
  open.clear();
  expect(store.undo(folder)).toEqual([]);
  expect(readFileSync(join(folder, 'b.xlsx'), 'utf8')).toBe('mine b');
});
it('the staff hear in plain words that a file is open, and what to do instead', async () => {
  const workDir = join(home, 'work');
  mkdirSync(workDir);
  writeFileSync(join(workDir, 'list.xlsx'), 'old');
  open.add(join(workDir, 'list.xlsx'));
  const server = officeServer({ previews: join(home, 'previews'), toPdf: async () => Buffer.from(''), toPng: async () => Buffer.from('') });
  const config = sdkServer(server, { run: 'r1', workDir, signal: new AbortController().signal, preexisting: new Set() });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await config.instance.connect(a);
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(b);
  const out = await client.callTool({ name: 'make_xlsx', arguments: { file: 'list.xlsx', sheets: [{ name: 'One', columns: [{ header: 'A' }], rows: [['1']] }] } });
  await client.close();
  expect(out.isError).toBe(true);
  expect(JSON.stringify(out.content)).toMatch(/open in another program.*another name.*tell the user/);
});
it('the note Word leaves beside an open file is no part of the work', () => {
  const folder = join(home, 'shared');
  mkdirSync(join(folder, 'sub'), { recursive: true });
  for (const name of ['letter.docx', '~$letter.docx', 'sub/~$sheet.xlsx', 'sub/sheet.xlsx']) writeFileSync(join(folder, name), 'x');
  // Only a real one: anything else of that name is the work's, and all of them are listed for undoing.
  writeFileSync(join(folder, '~$run.js'), 'x');
  writeFileSync(join(folder, '~$big.docx'), 'x'.repeat(5000));
  mkdirSync(join(folder, '~$dir.docx'));
  writeFileSync(join(folder, '~$dir.docx', 'in.txt'), 'x');
  const real = ['letter.docx', 'sub/sheet.xlsx', '~$big.docx', '~$dir.docx/in.txt', '~$run.js'];
  expect(entriesIn(folder)).toEqual(expect.arrayContaining(['~$letter.docx', 'sub/~$sheet.xlsx', ...real]));
  expect(workEntries(folder).map((e) => e.name).sort()).toEqual([...real].sort());
  // It has the user's name in it: not from a lent folder either, nor with several works in one file.
  expect(workEntries(folder, ['letter.docx', '~$letter.docx']).map((e) => e.name)).toEqual(['letter.docx']);
  expect(readFileSync('app/main/index.ts', 'utf8')).toMatch(/entriesIn\(c\.folder\)\.filter\([^\n]*!ownerNote\(c\.folder, p\)/);
  const kept = new ProjectVersions(join(home, 'kept'));
  kept.save('p2', 1, folder, { touched: ['letter.docx', '~$letter.docx'] });
  expect(Object.keys(kept.files('p2', 1))).toEqual(['letter.docx']);
  kept.save('p1', 1, folder, { keep: new Set() });
  expect(Object.keys(kept.files('p1', 1)).sort()).toEqual([...real].sort());
});
