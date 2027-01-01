import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The cards can be dark (K73): the sheet, the ink and the accent change, so a colour written out beside one of them may no longer be read.
const css = readFileSync(join(__dirname, '../app/renderer/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ of: m[1].trim(), says: m[2] }));
const dark = rules.filter((r) => r.of.includes('.dark-cards')).map((r) => r.of).join(' ');

describe('words on dark cards', () => {
  it('are not white on the accent, which turns pale', () => {
    const white = rules.filter((r) => /background(?:-color)?:[^;]*var\(--accent\)/.test(r.says) && /(?:^|[;\s])color: #fff/.test(r.says));
    expect(white.map((r) => r.of)).toEqual([]);
  });
  it('are not a fixed dark colour on a sheet that turns dark', () => {
    const fixed = rules.filter((r) => /background: var\(--(?:sheet|white|paper)\)/.test(r.says) && /(?:^|[;\s])color: #[0-3]/.test(r.says));
    expect(fixed.map((r) => r.of).filter((of) => !dark.includes(of.split(/[\s,]+/)[0]))).toEqual([]);
  });
  it('stand on a dark dab of colour when they are on a button, and the serious card stays white', () => {
    expect(dark).toContain('.actions button, .commission button, .sticker)::before');
    expect(rules.find((r) => r.of === '.dark-cards .serious')?.says).toMatch(/--white: #ffffff.*--ink: #111111/);
  });
});

it('no box to write in keeps a pale wash of its own when the cards are dark', () => {
  expect(rules.filter((r) => /background:[^;]*rgba\(25\d, 25\d, 24\d/.test(r.says)).map((r) => r.of)).toEqual([]);
});
