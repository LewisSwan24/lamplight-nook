import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Inbox } from '../app/main/inbox';

// Every file it hands over begins an order that costs money (K278, K453).
describe('the folder the shop keeps an eye on', () => {
  let home = '';
  let dir = '';
  let inbox: Inbox;
  const put = (name: string, text = 'words', at = 1_700_000_000) => { writeFileSync(join(dir, name), text); utimesSync(join(dir, name), at, at); };
  const names = (day: string) => inbox.fresh(day).map((p) => p.slice(dir.length + 1));
  const twice = (day: string) => { inbox.fresh(day); return names(day); };
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'nook-inbox-'));
    dir = join(home, 'in');
    mkdirSync(dir);
    inbox = new Inbox(join(home, 'inbox.json'));
  });
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  it('stays off without a folder and a slip', () => {
    inbox.set({ dir, on: true });
    expect(inbox.state('2026-12-27').on).toBe(false);
    put('a.txt');
    expect(twice('2026-12-27')).toEqual([]);
  });
  it('leaves what was there when it was switched on, however many, and for good', () => {
    // More than it writes down of files gone since: those still there are not to be forgotten with them.
    inbox = new Inbox(join(home, 'inbox.json'), 8);
    for (let i = 0; i < 30; i++) put(`old ${i}.txt`);
    inbox.set({ dir, slip: 's1', on: true, most: 20 });
    expect(twice('2026-12-27')).toEqual([]);
    put('new.txt');
    expect(twice('2026-12-27')).toEqual(['new.txt']);
    expect(twice('2026-12-27')).toEqual([]);
    inbox = new Inbox(join(home, 'inbox.json'), 8);
    expect(twice('2026-12-28')).toEqual([]);
  });
  it('begins no more than were allowed in a day, and the rest the day after', () => {
    inbox.set({ dir, slip: 's1', on: true, most: 3 });
    for (const n of ['a', 'b', 'c', 'd', 'e']) put(`${n}.txt`);
    expect(twice('2026-12-27')).toHaveLength(3);
    expect(twice('2026-12-27')).toEqual([]);
    inbox = new Inbox(join(home, 'inbox.json'));
    expect(twice('2026-12-27')).toEqual([]);
    expect(names('2026-12-28')).toHaveLength(2);
  });
  it('waits for a file still being copied, and passes over half ones and the like', () => {
    inbox.set({ dir, slip: 's1', on: true });
    put('big.pdf', 'one');
    expect(names('2026-12-27')).toEqual([]);
    put('big.pdf', 'one two', 1_700_000_100);
    expect(names('2026-12-27')).toEqual([]);
    expect(names('2026-12-27')).toEqual(['big.pdf']);
    for (const n of ['~$letter.docx', 'film.mp4.crdownload', 'desktop.ini', '.hidden']) put(n);
    put('empty.txt', '');
    expect(twice('2026-12-27')).toEqual([]);
  });
  it('begins nothing after a pause but what comes after it', () => {
    inbox.set({ dir, slip: 's1', on: true });
    inbox.set({ on: false });
    put('meanwhile.txt');
    expect(twice('2026-12-27')).toEqual([]);
    inbox.set({ on: true });
    expect(twice('2026-12-27')).toEqual([]);
  });
});
