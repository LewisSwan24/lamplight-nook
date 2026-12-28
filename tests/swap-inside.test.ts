import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it, vi } from 'vitest';

const image = { isEmpty: () => false, getSize: () => ({ width: 20, height: 10 }), resize: () => image, toDataURL: () => 'data:,' };
vi.mock('electron', () => ({ nativeImage: { createFromBuffer: () => image, createFromPath: () => image } }));
const { swappable } = await import('../app/main/swap-picture');

const home = mkdtempSync(join(tmpdir(), 'nook-swap-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));

it('offers the pictures of the work, and none that a linked folder in it leads to', () => {
  const [work, elsewhere] = [join(home, 'work'), join(home, 'elsewhere')];
  for (const d of [work, elsewhere]) mkdirSync(d);
  writeFileSync(join(work, 'mine.png'), 'x');
  writeFileSync(join(elsewhere, 'theirs.png'), 'x');
  symlinkSync(elsewhere, join(work, 'out'), 'junction');
  const page = join(work, 'index.html');
  writeFileSync(page, '<img src="mine.png"><img src="out/theirs.png"><img src="../elsewhere/theirs.png">');
  expect(swappable(work, page).map((p) => p.name)).toEqual(['mine.png']);
});
