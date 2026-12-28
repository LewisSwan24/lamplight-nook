import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';

const held = vi.hoisted(() => ({ times: 0, code: 'EPERM' }));
vi.mock('node:fs', async (real) => {
  const fs = await real<typeof import('node:fs')>();
  return { ...fs, renameSync: (a: string, b: string) => { if (held.times-- > 0) throw Object.assign(new Error('held'), { code: held.code }); fs.renameSync(a, b); } };
});
const { MemoryStore } = await import('../app/main/memory');
const { intoPlace } = await import('../app/main/into-place');

const home = mkdtempSync(join(tmpdir(), 'nook-held-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
beforeEach(() => { held.times = 0; held.code = 'EPERM'; });

it('a notebook held for a moment by another program is saved all the same', () => {
  const memory = new MemoryStore(join(home, 'memory.json'));
  held.times = 4;
  memory.changeDesk({ do: 'addNote', text: 'milk' });
  expect(readFileSync(join(home, 'memory.json'), 'utf8')).toContain('milk');
});
it('one that stays held is said to be, and so is any other trouble at once', () => {
  writeFileSync(join(home, 'a'), 'new');
  held.times = 1000;
  expect(() => intoPlace(join(home, 'a'), join(home, 'b'))).toThrow('held');
  held.times = 1;
  held.code = 'ENOSPC';
  expect(() => intoPlace(join(home, 'a'), join(home, 'b'))).toThrow('held');
});
