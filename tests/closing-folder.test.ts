import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
vi.mock('electron', () => ({ nativeImage: {} }));
import { handOverMonth, papersIn } from '../app/main/closing';
import { readDocument } from '../app/main/office/read';
import { asksOf, bookOf } from '../app/shared/closing';
import { firstPage, folderOf, photoName, tablesOf } from '../app/shared/closingpage';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { strings } from '../app/shared/i18n';
import type { CommissionMemo } from '../app/shared/types';

const M = '2026-12';
const TODAY = '2027-01-02';
const F = strings.ui.closing.file;
let root: string;
let works: CommissionMemo[];
let clock = 1_800_000_000_000;
const put = (desk: Desk, ...changes: DeskChange[]): Desk => changes.reduce((d, c) => { const next = changeDesk(d, c, TODAY, (clock += 1000)); if (!next) throw new Error(`refused: ${JSON.stringify(c)}`); return next; }, desk);
const row = (day: string, sum: string, kind: string, what: string) => ({ book: 'purse', day: `${M}-${day}`, sum, kind, what });
const pdf = async (html: string) => Buffer.from(`%PDF ${html}`);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'lamplight-closing-'));
  const folder = join(root, 'work');
  mkdirSync(join(folder, strings.ui.files.materials), { recursive: true });
  writeFileSync(join(folder, strings.ui.files.copied), JSON.stringify({ rows: [row('05', '30.00', 'food', 'flour'), row('08', '8.00', 'food', 'eggs')], left: [] }));
  writeFileSync(join(folder, strings.ui.files.materials, 'IMG_1.jpg'), 'one');
  writeFileSync(join(folder, strings.ui.files.materials, 'IMG_2.PNG'), 'two');
  writeFileSync(join(folder, strings.ui.files.materials, 'notes.txt'), 'not a photo');
  works = [{ id: 'c17', title: 'x', date: `${M}-08`, result: 'done', choices: {}, folder, form: { want: 'x', template: 'copyin', materials: ['C:/IMG_1.jpg', 'C:/IMG_2.PNG'] } }, { id: 'c18', title: 'a page', date: `${M}-09`, result: 'done', choices: {}, folder, form: { want: 'x', template: 'page' } }] as CommissionMemo[];
  mkdirSync(join(root, 'out'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const filled = () => put(emptyDesk(), { do: 'keepGiver', giver: { name: 'Lee', tel: '', note: '' } }, { do: 'keepLine', line: { day: `${M}-03`, sum: 50_000, kind: 'income', note: 'logo <b>' } },
  { do: 'copyIn', rows: papersIn(works)[0].rows.map(({ book, is }, i) => ({ book, is, at: `c17:${i}` })) },
  { do: 'keepReceipt', receipt: { no: 'A1', day: `${M}-10`, to: 'Ann', lines: [{ what: 'logo', n: 2, each: 25_000 }], paid: 0 } });

describe('the folder a closed month is handed over in', () => {
  it('holds the page to read first, the tables, the receipts and the photos, each photo named by its lines', async () => {
    const desk = filled();
    const made = await handOverMonth({ desk, month: M, today: TODAY, works, into: join(root, 'out'), pdf });
    expect(made).toMatchObject({ missing: 0 });
    const at = made!.folder;
    expect(readdirSync(at).sort()).toEqual([`${F.first}.pdf`, `${F.table}.xlsx`, `${F.receipts}.pdf`, F.photos].sort());
    const [photo] = bookOf(desk, M, TODAY, papersIn(works)).photos;
    expect(readdirSync(join(at, F.photos)).sort()).toEqual([`${photoName(photo)} (1).jpg`, `${photoName(photo)} (2).png`]);
    expect(readFileSync(join(at, F.photos, `${photoName(photo)} (1).jpg`), 'utf8')).toBe('one');
    const table = readDocument(join(at, `${F.table}.xlsx`));
    for (const word of ['flour', 'eggs', 'A1', `${photoName(photo)} (1).jpg`]) expect(table).toContain(word);
    const first = readFileSync(join(at, `${F.first}.pdf`), 'utf8');
    expect(first).toContain('500.00');
    expect(first).toContain('38.00');
    expect(readFileSync(join(at, `${F.receipts}.pdf`), 'utf8')).toContain('Ann');
  });
  it('never writes into a folder that is there', async () => {
    const give = { desk: filled(), month: M, today: TODAY, works, into: join(root, 'out'), pdf };
    const [one, two] = [await handOverMonth(give), await handOverMonth(give)];
    expect(two!.folder).toBe(`${one!.folder} (2)`);
  });
  it('a photo that is gone is counted, and the rest goes', async () => {
    rmSync(join(works[0].folder, strings.ui.files.materials), { recursive: true });
    const made = await handOverMonth({ desk: filled(), month: M, today: TODAY, works, into: join(root, 'out'), pdf });
    expect(made!.missing).toBe(1);
    expect(existsSync(join(made!.folder, F.photos))).toBe(false);
  });
  it('a folder of the user’s own the work was done in is not looked through for photos, whatever it is called', async () => {
    for (const form of [{ inPlace: works[0].folder }, { materials: [] }]) {
      const own = [{ ...works[0], form: { ...works[0].form!, ...form } }];
      const made = await handOverMonth({ desk: filled(), month: M, today: TODAY, works: own, into: join(root, 'out'), pdf });
      expect(made!.missing).toBe(0);
      expect(existsSync(join(made!.folder, F.photos))).toBe(false);
      expect(bookOf(filled(), M, TODAY, papersIn(own)).photos).toEqual([]);
    }
  });
  it('leaves nothing half made behind', async () => {
    await expect(handOverMonth({ desk: filled(), month: M, today: TODAY, works, into: join(root, 'out'), pdf: async () => { throw new Error('no printer'); } })).rejects.toThrow('no printer');
    expect(readdirSync(join(root, 'out'))).toEqual([]);
  });
  it('keeps out what stays at home, its photo and its name alike', async () => {
    const desk = put(filled(), { do: 'keepLine', line: { day: `${M}-06`, sum: 1_234, kind: 'health', note: 'SECRET' } });
    const made = await handOverMonth({ desk, month: M, today: TODAY, works, into: join(root, 'out'), pdf });
    expect(readFileSync(join(made!.folder, `${F.first}.pdf`), 'utf8')).not.toMatch(/SECRET|12\.34/);
    expect(readDocument(join(made!.folder, `${F.table}.xlsx`))).not.toMatch(/SECRET|12\.34/);
  });
});

describe('the pages of a closed month', () => {
  const book = () => bookOf(filled(), M, TODAY, papersIn(works));
  it('what somebody wrote is words on the page, never part of it', () => {
    const desk = put(filled(), { do: 'keepReceipt', receipt: { no: '<i>9', day: `${M}-11`, to: '<script>x</script>', lines: [{ what: 'a', n: 1, each: 100 }], paid: 0 } });
    expect(firstPage(bookOf(desk, M, TODAY, []), 0)).not.toMatch(/<script>|<i>9/);
  });
  it('the table adds up to the sums on the first page', () => {
    const [lines] = tablesOf(book(), [], new Map());
    const sum = (i: number) => lines.rows.slice(0, -1).reduce((n, r) => n + Number(r[i] ?? 0), 0);
    expect([sum(2), sum(3)]).toEqual([lines.rows.at(-1)![2], lines.rows.at(-1)![3]]);
    expect([sum(2), sum(3)]).toEqual([500, 38]);
  });
  it('speaks of no tax rate and gives no advice', () => {
    const all = JSON.stringify(strings.ui.closing);
    expect(all).not.toMatch(/\d+\s*%|GST|VAT|\u7A0E\u7387|\u589E\u503C\u7A0E|\u62B5\u6263|deductib/i);
  });
  it('a year of folders stands in order by name', () => {
    expect(folderOf(book())).toMatch(/^2026-12 /);
  });
});

it('what was said to be right stands in the table in those words', () => {
  const desk = put(filled(), { do: 'closingDays', days: [3] }, { do: 'closingSay', month: M, keys: [`day:${M}-09`], as: 'fine' });
  const asks = tablesOf(bookOf(desk, M, TODAY, []), [], new Map()).find((t) => t.name === F.sheets.asks)!;
  expect(asks.rows.find(([q]) => String(q).includes('9'))![1]).toBe(strings.ui.closing.act.shut);
});

describe('what stays at home is not in the folder by another way either', () => {
  const at = (day: string, sum: number, kind: string, note: string): DeskChange => ({ do: 'keepLine', line: { day: `${M}-${day}`, sum, kind: kind as never, note } });
  const all = (desk: Desk, papers: Parameters<typeof bookOf>[3]) => { const b = bookOf(desk, M, TODAY, papers); return firstPage(b, 1) + JSON.stringify(tablesOf(b, [], new Map())); };
  it('nor in a question about a line written twice, or one off a photo that is in no book yet', () => {
    const desk = put(filled(), at('06', 1_234, 'health', 'SECRET'), at('06', 1_234, 'health', 'SECRET'));
    const papers = [{ work: 'c20', title: 'x', date: `${M}-07`, rows: [{ book: 'purse' as const, is: { day: `${M}-07`, sum: '56.78', kind: 'health', what: 'HIDDEN' } }] }];
    expect(asksOf(desk, M, TODAY, papers).map((a) => a.kind)).toEqual(expect.arrayContaining(['twice', 'notIn']));
    expect(all(desk, papers)).not.toMatch(/SECRET|12\.34|HIDDEN|56\.78/);
    expect(bookOf(desk, M, TODAY, papers).held).toHaveLength(2);
  });
  it('a question kept back stays so when its kind is kept at home as well, and its photo with it', () => {
    const papers = [{ work: 'c17', title: 'x', date: `${M}-08`, rows: [{ book: 'purse' as const, is: { day: `${M}-05`, sum: '30.00', kind: 'food', what: 'flour' } }, { book: 'purse' as const, is: { day: `${M}-07`, sum: '', kind: 'gift', what: 'HIDDEN' } }] }];
    const had = filled();
    const kept = put(had, { do: 'dropLine', id: had.purse.find((l) => l.from === 'c17:1')!.id }, { do: 'closingApart', month: M, id: 'row:c17:1', goes: false });
    for (const desk of [kept, put(kept, { do: 'closingWithout', kinds: ['health', 'gift'] })]) {
      expect(all(desk, papers)).not.toContain('HIDDEN');
      expect(bookOf(desk, M, TODAY, papers).photos).toMatchObject([{ mixed: true, goes: false }]);
    }
  });
  it('nor on a photo with something the staff would not copy, or with a line kept back in another month', () => {
    const rows = [{ book: 'purse' as const, is: { day: `${M}-05`, sum: '30.00', kind: 'food', what: 'flour' } }, { book: 'purse' as const, is: { day: '2026-11-30', sum: '', kind: 'gift', what: 'HIDDEN' } }];
    const had = filled();
    const desk = put(had, { do: 'dropLine', id: had.purse.find((l) => l.from === 'c17:1')!.id });
    const photo = (d: Desk, left = 0) => bookOf(d, M, TODAY, [{ work: 'c17', title: 'x', date: `${M}-08`, rows, left }]).photos[0];
    expect(photo(desk)).toMatchObject({ mixed: false });
    expect(photo(desk, 1)).toMatchObject({ mixed: true, goes: false });
    expect(photo(put(desk, { do: 'closingApart', month: '2026-11', id: 'row:c17:1', goes: false }))).toMatchObject({ mixed: true, goes: false });
    expect(photo(put(desk, { do: 'closingSay', month: '2026-11', keys: ['row:c17:1'], as: 'fine' }))).toMatchObject({ mixed: true, goes: false });
    writeFileSync(join(works[0].folder, strings.ui.files.copied), JSON.stringify({ rows: [row('05', '30.00', 'food', 'flour')], left: ['a box of pills: medicine'] }));
    expect(papersIn(works)[0].left).toBe(1);
  });
  it('nor in a bill from the doctor that is not ticked off', () => {
    const due = (text: string): DeskChange => ({ do: 'keepDue', due: { text, day: `${M}-20`, before: 3 } });
    const desk = put(filled(), at('02', 500, 'health', 'Dr Reed'), due('Dr Reed'), due('Pharmacy bill'), due('Electricity'));
    expect(all(desk, [])).toContain('Electricity');
    expect(all(desk, [])).not.toMatch(/Dr Reed|Pharmacy/);
    expect(all(put(desk, { do: 'closingWithout', kinds: [] }), [])).toContain('Pharmacy');
  });
  it('nor on a photo whose line from the chemist only looks like one in the accounts', () => {
    const row = { book: 'purse' as const, is: { day: `${M}-15`, sum: '7.00', kind: 'health', what: 'pills' } };
    const papers = [{ work: 'c17', title: 'x', date: `${M}-08`, rows: [{ book: 'purse' as const, is: { day: `${M}-05`, sum: '30.00', kind: 'food', what: 'flour' } }, row] }];
    const had = filled();
    const desk = put(had, { do: 'dropLine', id: had.purse.find((l) => l.from === 'c17:1')!.id }, at('15', 700, 'food', 'bread'));
    expect(bookOf(desk, M, TODAY, papers).photos).toMatchObject([{ mixed: true, goes: false }]);
  });
  it('nor on a photo whose list could not be read in full', () => {
    const good = row('05', '30.00', 'food', 'flour');
    const left = (sheet: object) => { writeFileSync(join(works[0].folder, strings.ui.files.copied), JSON.stringify(sheet)); return papersIn(works)[0].left; };
    expect(left({ rows: [good], left: [] })).toBe(0);
    expect(left({ rows: [good] })).toBe(0);
    for (const sheet of [{ rows: [good, { book: 'pills', what: 'x' }], left: [] }, { rows: [good, { book: 'purse', kind: 'health' }], left: [] }, { rows: [good, null], left: [] },
      { rows: [good, { ...good, kind: 'medicine' }], left: [] }, { rows: [good], left: [{ what: 'pills' }] }, { rows: [good, { ...good, kind: undefined }], left: [] }, { rows: [good], left: 'pills' }, { rows: [good], left: { a: 1 } }]) expect(left(sheet), JSON.stringify(sheet)).toBeGreaterThan(0);
  });
  it('nor in a question about a line whose kind was not understood, or whose words say what it is', () => {
    writeFileSync(join(works[0].folder, strings.ui.files.copied), JSON.stringify({ rows: [row('05', '30.00', 'food', 'flour'), { ...row('07', '9.00', 'medicine', 'HIDDEN 1') }, { ...row('07', '9.10', 'other', 'Pharmacy HIDDEN 2') }, { ...row('07', '9.20', 'other', 'SHOWN') }], left: [] }));
    const had = filled();
    const desk = { ...had, purse: had.purse.filter((l) => l.note === 'flour') };
    const papers = papersIn(works);
    expect(asksOf(desk, M, TODAY, papers).filter((a) => a.kind === 'notIn')).toHaveLength(3);
    expect(all(desk, papers)).toContain('SHOWN');
    expect(all(desk, papers)).not.toContain('HIDDEN');
  });
  it('nor in a question one would rather keep', () => {
    const desk = put(filled(), { do: 'keepDue', due: { text: 'MY CARD', day: `${M}-20`, before: 3 } });
    const [bill] = asksOf(desk, M, TODAY, []).filter((a) => a.kind === 'bill');
    expect(all(desk, [])).toContain('MY CARD');
    expect(all(put(desk, { do: 'closingApart', month: M, id: bill.key, goes: false }), [])).not.toContain('MY CARD');
  });
  it('nor on a photo that shows it, be it in no book, left out on purpose, or of another month', () => {
    const photo = (desk: Desk, row: Record<string, string>) => bookOf(desk, M, TODAY, [{ work: 'c17', title: 'x', date: `${M}-08`, rows: [{ book: 'purse' as const, is: { day: `${M}-05`, sum: '30.00', kind: 'food', what: 'flour' } }, { book: 'purse' as const, is: row }] }]).photos[0];
    const had = filled();
    const desk = put(had, { do: 'dropLine', id: had.purse.find((l) => l.from === 'c17:1')!.id });
    expect(photo(desk, { day: `${M}-05`, sum: '30.00', kind: 'food', what: 'more' })).toMatchObject({ mixed: false, goes: true });
    expect(photo(desk, { day: `${M}-05`, kind: 'health', what: 'pills' })).toMatchObject({ mixed: true, goes: false });
    expect(photo(put(desk, { do: 'closingSay', month: M, keys: ['row:c17:1'], as: 'fine' }), { day: `${M}-05`, sum: '9.00', kind: 'food', what: 'sweets' })).toMatchObject({ mixed: true, goes: false });
    const old = put(desk, { do: 'keepLine', line: { day: '2026-11-30', sum: 900, kind: 'health', note: 'pills', from: 'c17:1' } });
    expect(photo(old, { day: '2026-11-30', sum: '9.00', kind: 'health', what: 'pills' })).toMatchObject({ mixed: true, goes: false });
  });
});

it('a materials folder that leads out of the work is not followed', async () => {
  const own = join(root, 'own');
  mkdirSync(own);
  writeFileSync(join(own, 'private.jpg'), 'private');
  const materials = join(works[0].folder, strings.ui.files.materials);
  rmSync(materials, { recursive: true });
  symlinkSync(own, materials, 'junction');
  const made = await handOverMonth({ desk: filled(), month: M, today: TODAY, works, into: join(root, 'out'), pdf });
  expect(made!.missing).toBe(1);
  expect(existsSync(join(made!.folder, F.photos))).toBe(false);
});
