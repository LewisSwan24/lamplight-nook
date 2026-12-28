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
/** The bell's note: with nobody answering, the meeting never ends and the bell is dead for the day. */
it('a file that cannot be copied in does not keep a meeting\'s note from the staff', () => {
  const main = readFileSync('app/main/index.ts', 'utf8').replace(/\r\n/g, '\n');
  expect(/IPC\.addNote,[\s\S]*?\n\}\);/.exec(main)![0]).toMatch(/catch[\s\S]*to\.note\(/);
});
/** A file handed over with a change that has gone or is held is said to be that file, not the folder for works. */
it('what is copied in before a round starts is said to be missing by its own card', () => {
  const main = readFileSync('app/main/index.ts', 'utf8').replace(/\r\n/g, '\n');
  const round = /async function reviseRound[\s\S]*?\n\}\n/.exec(main)![0];
  expect(round).toMatch(/try \{[^\n]*addMaterials\([^\n]*catch \(e\) \{ return \{[^\n]*error: 'source'/);
});
