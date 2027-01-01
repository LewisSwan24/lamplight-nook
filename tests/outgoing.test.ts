import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Outgoing } from '../app/main/outgoing';

const roots: string[] = [];
afterEach(() => { for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true }); });
const setUp = (data = 'one') => {
  const root = mkdtempSync(join(tmpdir(), 'lamplight-out-'));
  roots.push(root);
  const state = { data, now: Date.now(), packed: 0 };
  const out = new Outgoing(join(root, 'outgoing'), async (id, as) => { state.packed++; return id === 'gone' ? null : { name: `报告.${as === 'pdf' ? 'pdf' : 'zip'}`, data: Buffer.from(state.data) }; }, () => state.now);
  return { root, state, out };
};
describe('a finished work on its way out by hand', () => {
  it('is a copy under the name of the work, ready to be dragged once it is made', async () => {
    const { out } = setUp();
    expect(out.at('c1', 'pdf')).toBeUndefined();
    const file = (await out.make('c1', 'pdf'))!;
    expect(basename(file)).toBe('报告.pdf');
    expect(readFileSync(file, 'utf8')).toBe('one');
    expect(out.at('c1', 'pdf')).toBe(file);
    expect(out.at('c1', 'zip')).toBeUndefined();
  });
  it('is made once for a hover and the click that follows, and anew after the work was changed', async () => {
    const { out, state } = setUp();
    const [a, b] = await Promise.all([out.make('c1', 'pdf'), out.make('c1', 'pdf')]);
    expect([a === b, state.packed]).toEqual([true, 1]);
    state.data = 'two';
    state.now += 60_000;
    const later = (await out.make('c1', 'pdf'))!;
    expect(readFileSync(later, 'utf8')).toBe('two');
    // What was copied before is still there to be pasted, as it was.
    expect(readFileSync(a!, 'utf8')).toBe('one');
    expect(out.at('c1', 'pdf')).toBe(later);
  });
  it('is never what the work was before a change made a moment ago', async () => {
    const { out, state } = setUp();
    await out.make('c1', 'pdf');
    state.data = 'two';
    out.changed('c1');
    expect(out.at('c1', 'pdf')).toBeUndefined();
    expect(readFileSync((await out.make('c1', 'pdf'))!, 'utf8')).toBe('two');
  });
  it('says so when there is nothing to send', async () => {
    const { out, state } = setUp('');
    expect(await out.make('c1', 'zip')).toBeNull();
    state.data = 'x';
    expect(await out.make('gone', 'zip')).toBeNull();
  });
  it('tells how large it is, or why it did not go, and never leaves a button waiting', async () => {
    const { out, root } = setUp();
    const got: string[] = [];
    expect(await out.send('c1', 'pdf', (f) => { got.push(basename(f)); return true; })).toEqual({ name: '报告.pdf', size: 3 });
    expect(got).toEqual(['报告.pdf']);
    expect(await out.send('gone', 'zip', () => true)).toBe('gone');
    expect(await out.send('c1', 'pdf', () => false)).toBe('failed');
    const broken = new Outgoing(join(root, 'other'), async () => { throw new Error('the page would not print'); });
    expect(await broken.send('c1', 'pdf', () => true)).toBe('failed');
  });
  it('remembers how this kind of work went out, and takes nothing odd from a damaged file', () => {
    const { out, root } = setUp();
    out.went(['pdf', 'page', 'long', 'zip'], 'long');
    expect(out.last(['pdf', 'page', 'long', 'zip'])).toBe('long');
    expect(out.last(['file', 'zip'])).toBeUndefined();
    for (const bad of ['{', '[]', 'null', '{"file,zip":"exe"}', '{"file,zip":"pdf"}']) { writeFileSync(join(root, 'outgoing', 'last.json'), bad); expect(out.last(['file', 'zip']), bad).toBeUndefined(); }
  });
  it('tidies away what has lain for days, and only what it made', async () => {
    const { out, root } = setUp();
    out.tidy();
    const file = (await out.make('c1', 'pdf'))!;
    const old = join(root, 'outgoing', 'out-old');
    mkdirSync(old);
    utimesSync(old, new Date(Date.now() - 5 * 86_400_000), new Date(Date.now() - 5 * 86_400_000));
    out.went(['zip'], 'zip');
    out.tidy();
    expect([existsSync(old), existsSync(file), out.last(['zip'])]).toEqual([false, true, 'zip']);
  });
});
