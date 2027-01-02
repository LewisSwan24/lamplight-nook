import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { bookOf, type Papers } from '../shared/closing';
import { firstPage, folderOf, namesOf, photoName, tablesOf } from '../shared/closingpage';
import type { Desk } from '../shared/desk';
import { LOCALES } from '../shared/i18n';
import { receiptsPage } from '../shared/receiptpage';
import type { CommissionMemo } from '../shared/types';
import { inMonth } from '../shared/worktime';
import { folderName } from './commission';
import { copiedIn } from './copied';
import { makeXlsx } from './office/xlsx';
import { reallyInside } from './paths';

/** What the staff copied off photos for the small accounts, work by work (docs/closing.md). */
export const papersIn = (works: readonly CommissionMemo[]): Papers => works.filter((w) => w.form?.template === 'copyin').flatMap((w) => {
  const sheet = copiedIn(w.folder);
  const rows = sheet?.rows ?? [];
  return rows.some((r) => r.book === 'purse') ? [{ work: w.id, title: w.title, date: w.date, rows, left: sheet!.left.length + (sheet!.unread ?? 0), ...(w.form?.inPlace || !w.form?.materials?.length ? { bare: true as const } : {}) }] : [];
});
/** What was handed over with a work to be copied from: photos and PDFs, as they are. The folder may have been named in the other language, and
 * is not followed out of the work. */
function photosIn(folder: string): string[] {
  const dir = Object.values(LOCALES).map((l) => join(folder, l.ui.files.materials)).find((d) => existsSync(d) && reallyInside(folder, d));
  return dir ? readdirSync(dir).filter((n) => /\.(?:png|jpe?g|webp|gif|bmp|heic|pdf)$/i.test(n) && lstatSync(join(dir, n)).isFile() && reallyInside(folder, join(dir, n))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((n) => join(dir, n)) : [];
}

/**
 * A closed month in a folder of its own, for whoever keeps the accounts (docs/closing.md). It is put together beside its place and only then
 * given its name, so that there is a whole folder or none; one that is there already is never written into. Nothing is sent anywhere.
 */
export async function handOverMonth({ desk, month, today, works, into, pdf }: { desk: Desk; month: string; today: string; works: readonly CommissionMemo[]; into: string; /** A page made a PDF. */ pdf: (html: string) => Promise<Buffer> }): Promise<{ folder: string; /** Works whose photos are not there any more. */ missing: number }> {
  const book = bookOf(desk, month, today, papersIn(works));
  const name = folderName(folderOf(book));
  const work = join(into, `.${name}-${process.pid}`);
  mkdirSync(work);
  try {
    const names = new Map<string, string[]>();
    let missing = 0;
    const photosAt = join(work, namesOf(book, 1).photos!);
    for (const p of book.photos) {
      if (!p.goes) continue;
      const files = photosIn(works.find((w) => w.id === p.work)!.folder);
      if (!files.length) { missing++; continue; }
      mkdirSync(photosAt, { recursive: true });
      // Two works of one day may have the same lines only when a line was copied twice: the number goes on.
      const taken = [...names.values()].flat();
      const stem = photoName(p);
      let n = 0;
      names.set(p.work, files.map((file) => {
        const ext = extname(file).toLowerCase();
        let as = files.length === 1 ? `${stem}${ext}` : `${stem} (${++n})${ext}`;
        while (taken.includes(as)) as = `${stem} (${++n})${ext}`;
        copyFileSync(file, join(photosAt, as));
        taken.push(as);
        return as;
      }));
    }
    const photos = [...names.values()].flat().length;
    const called = namesOf(book, photos);
    writeFileSync(join(work, called.table), makeXlsx({ sheets: tablesOf(book, inMonth(desk.worktime.list, month), names) }));
    if (called.receipts) writeFileSync(join(work, called.receipts), await pdf(receiptsPage(book.invoices.map((i) => desk.receipts.list.find((r) => r.id === i.id)!), desk.receipts.giver)));
    writeFileSync(join(work, called.first), await pdf(firstPage(book, photos)));
    let folder = join(into, name);
    for (let k = 2; existsSync(folder); k++) folder = join(into, `${name} (${k})`);
    renameSync(work, folder);
    return { folder, missing };
  } catch (err) {
    rmSync(work, { recursive: true, force: true });
    throw err;
  }
}
