import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** An order that ends badly says so. Off the source, as the card and what sends it are on two sides of the window. */
it('every way an order can fail has a card, but for the one that was called off', () => {
  const main = readFileSync('app/main/index.ts', 'utf8');
  const sent = new Set([...main.matchAll(/ok: false, recordingPath: '[^}]*?error: (?:place \? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap((m) => [m[1], m[2]].filter(Boolean)));
  const cards = /const FAILURES[^{]*\{([\s\S]*?)\n\};/.exec(readFileSync('app/renderer/ui/run.ts', 'utf8'))![1];
  expect([...sent]).toEqual(expect.arrayContaining(['source', 'place', 'failed']));
  expect([...sent].filter((k) => k !== 'cancelled' && !new RegExp(`^  ${k}: `, 'm').test(cards))).toEqual([]);
});
