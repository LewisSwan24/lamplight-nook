import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ nativeImage: {} }));
import { copyDown } from '../app/main/copied';
import { VersionStore, entriesIn } from '../app/main/versions';
import { strings } from '../app/shared/i18n';

const bases: string[] = [];
afterEach(() => { for (const b of bases.splice(0)) rmSync(b, { recursive: true, force: true }); });
const PAGE = strings.ui.files.copiedPage;
/** Windows lets only some accounts make a link to a file. */
const canLink = (() => {
  const base = mkdtempSync(join(tmpdir(), 'lamplight-copied-'));
  try { writeFileSync(join(base, 'a'), ''); symlinkSync(join(base, 'a'), join(base, 'b'), 'file'); return true; } catch { return false; } finally { rmSync(base, { recursive: true, force: true }); }
})();
/** A folder of the user's own, with what the staff copied down in it. */
function lent() {
  const base = mkdtempSync(join(tmpdir(), 'lamplight-copied-'));
  bases.push(base);
  const own = join(base, 'own');
  mkdirSync(own);
  writeFileSync(join(own, strings.ui.files.copied), JSON.stringify({ rows: [{ book: 'buying', what: 'milk' }] }));
  return { base, own, store: new VersionStore(join(base, 'versions')) };
}

describe('the list to read, written into the folder of the work (docs/copied.md)', () => {
  it("keeps the user's own file of that name, so that undo brings it back", () => {
    const { own, store } = lent();
    writeFileSync(join(own, PAGE), 'mine');
    const before = entriesIn(own);
    expect(copyDown(own, 'T', (f) => store.keepOriginal(own, f)).rows).toHaveLength(1);
    store.noteAdded(own, before, entriesIn(own));
    expect(readFileSync(join(own, PAGE), 'utf8')).toContain('milk');
    expect(store.lentChanges(own)).toEqual({ changed: [PAGE], added: [] });
  });

  it('is known as new where there was none', () => {
    const { own, store } = lent();
    const before = entriesIn(own);
    copyDown(own, 'T', (f) => store.keepOriginal(own, f));
    store.noteAdded(own, before, entriesIn(own));
    expect(store.lentChanges(own)).toEqual({ changed: [], added: [PAGE] });
  });

  it('hands the lines back all the same when it cannot be written, so that what comes after the work is still done', () => {
    const { own, store } = lent();
    // A folder in its place stands for a file another program holds open: neither can be written.
    mkdirSync(join(own, PAGE));
    expect(copyDown(own, 'T', (f) => store.keepOriginal(own, f)).rows).toHaveLength(1);
    expect(store.lentChanges(own)).toEqual({ changed: [], added: [] });
  });

  it('takes a list that cannot be read for none', () => {
    const { own } = lent();
    rmSync(join(own, strings.ui.files.copied));
    mkdirSync(join(own, strings.ui.files.copied));
    expect(copyDown(own, 'T')).toEqual({ rows: [], left: [] });
  });

  it.skipIf(!canLink)('is not written through a link that leads out of the folder', () => {
    const { base, own } = lent();
    const away = join(base, 'away');
    mkdirSync(away);
    writeFileSync(join(away, 'x.md'), 'theirs');
    symlinkSync(join(away, 'x.md'), join(own, PAGE), 'file');
    expect(copyDown(own, 'T').rows).toHaveLength(1);
    expect(readFileSync(join(away, 'x.md'), 'utf8')).toBe('theirs');
  });
});
