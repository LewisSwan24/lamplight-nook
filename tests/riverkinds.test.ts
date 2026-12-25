import { describe, expect, it } from 'vitest';
import { FLOWERS, inSeason, seasonOfDay } from '../app/shared/flowers';
import { FLOWER_DAYS, nextFlowerDay } from '../app/shared/holidays';
import { LOCALES } from '../app/shared/i18n';
import { MAIN_FILES, TEMPLATES, finishOf, shopOf, slipFills, template } from '../app/shared/templates';

// plan-2.0.md J14: two more kinds of work at each river shop. The flower shop draws up a bouquet list and a
// decoration plan for a birthday or a wedding; the bookshop writes a book club's discussion guide and sorts a home
// library into a list. Each is carried over by Adeng and made there, like the flower card and the book list (J4).

const KINDS = ['bouquets', 'decor', 'bookclub', 'homelibrary'] as const;
const parts = (files: (typeof LOCALES)['en']['ui']['files'], extra = {}) => ({ language: 'L', files, sourceName: '', original: '', revised: '', ...extra });

describe('the four new kinds', () => {
  it('come after the kinds of 2.0 before them, two at each river shop, each with its own shelf icon', () => {
    expect(TEMPLATES.map((t) => t.id).slice(28, 32)).toEqual([...KINDS]);
    expect(KINDS.map((k) => [shopOf(k), finishOf(k)])).toEqual([['flowershop', 'flowershop'], ['flowershop', 'flowershop'], ['bookshop', 'bookshop'], ['bookshop', 'bookshop']]);
    expect(KINDS.map((k) => template(k).icon)).toEqual([29, 30, 31, 32]);
    for (const k of KINDS) expect([template(k).main, template(k).revise], k).toEqual(['office', true]);
    expect(template('decor').layouts).toEqual(['birthday', 'wedding']);
  });

  it('are named, filled in, explained and shelved in both languages, each file its own name', () => {
    for (const [lang, S] of Object.entries(LOCALES)) {
      const T = S.ui.templates as Record<string, unknown>;
      for (const k of KINDS) {
        for (const key of [k, `${k}Fill`, `${k}Hint`]) expect(T[key], `${lang} ${key}`).toBeTruthy();
        expect((S.ui.shelf.kinds as Record<string, string>)[k], `${lang} kinds.${k}`).toBeTruthy();
        expect((S.ui.handin.examples as Record<string, string[]>)[k]?.length, `${lang} examples.${k}`).toBeGreaterThanOrEqual(2);
      }
      for (const l of ['birthday', 'wedding'] as const) {
        expect(S.ui.layout[l], `${lang} layout.${l}`).toBeTruthy();
        expect(S.ui.layout[`${l}Hint`], `${lang} layout.${l}Hint`).toBeTruthy();
      }
      const F = S.ui.files;
      const names = [F.bouquetsXlsx, F.bouquetsPage, F.bouquetsPdf, F.decorPlan, F.decorFloor, F.decorFloorPng, F.decorPdf,
        F.bookclub, F.bookclubPage, F.bookclubPdf, F.homelibraryXlsx, F.homelibraryPage, F.homelibraryPdf];
      expect(names.every(Boolean), lang).toBe(true);
      expect(new Set([...names, F.booklist, F.flowercardPng]).size, lang).toBe(names.length + 2);
      for (const main of [F.bouquetsXlsx, F.decorPlan, F.bookclub, F.homelibraryXlsx]) expect(MAIN_FILES.office(main), `${lang} ${main}`).toBe(true);
    }
  });
});

describe('what each asks for', () => {
  const F = LOCALES.en.ui.files;
  const N = LOCALES.en.ui.flowers.names as Record<string, string>;

  it('a bouquet list: a workbook of bouquets and the stems to order, from what is in season at the shop', () => {
    const day = '2027-05-03';
    const steps = template('bouquets').steps(parts(F, { today: day })).join(' ');
    for (const f of [F.bouquetsXlsx, F.bouquetsPage, F.bouquetsPdf]) expect(steps).toContain(`"${f}"`);
    expect(steps).toContain('mcp__nook-office__make_xlsx');
    expect(steps).toContain('mcp__nook-office__make_pdf');
    const season = seasonOfDay(day);
    for (const f of FLOWERS) {
      if (inSeason(f, season)) expect(steps, f.id).toContain(N[f.id].toLowerCase());
    }
    const out = FLOWERS.find((f) => !inSeason(f, season))!;
    expect(steps).not.toContain(N[out.id].toLowerCase());
    // No prices made up.
    expect(steps).toContain('Never make up a price');
  });

  it('a decoration plan: a document, a floor plan drawn as a picture, and a PDF, for the occasion picked', () => {
    const plan = (layout?: 'birthday' | 'wedding') => template('decor').steps(parts(F, { layout })).join(' ');
    for (const f of [F.decorPlan, F.decorFloor, F.decorFloorPng, F.decorPdf]) expect(plan(), f).toContain(`"${f}"`);
    for (const tool of ['make_docx', 'render_png', 'make_pdf']) expect(plan()).toContain(`mcp__nook-office__${tool}`);
    expect(plan('birthday')).toContain('birthday');
    expect(plan('wedding')).toContain('wedding');
    expect(plan('wedding')).not.toBe(plan('birthday'));
    expect(plan()).toContain('leave a clear blank');
  });

  it('a book club guide: about a real book, checked, with the spoilers kept apart', () => {
    const steps = template('bookclub').steps(parts(F)).join(' ');
    for (const f of [F.bookclub, F.bookclubPage, F.bookclubPdf]) expect(steps).toContain(`"${f}"`);
    expect(steps).toContain('researcher subagent');
    expect(steps).toContain('spoil');
    expect(steps).toContain('Never make up a quotation');
  });

  it('a home library list: every book that can be read off the photos or the list, and the rest to check', () => {
    const steps = template('homelibrary').steps(parts(F)).join(' ');
    for (const f of [F.homelibraryXlsx, F.homelibraryPage, F.homelibraryPdf]) expect(steps).toContain(`"${f}"`);
    expect(steps).toContain('mcp__nook-office__make_xlsx');
    expect(steps).toContain('Never guess a title');
  });
});

describe('the next day for flowers', () => {
  it('is the nearest of Valentine’s Day and the shop’s festivals, from today on', () => {
    expect(FLOWER_DAYS).toEqual(['valentine', 'halloween', 'christmas', 'new_year', 'lantern', 'dragon_boat', 'mid_autumn']);
    expect(nextFlowerDay(new Date(2027, 0, 20))).toBe('new_year'); // 6 February 2027
    expect(nextFlowerDay(new Date(2027, 1, 7))).toBe('valentine');
    expect(nextFlowerDay(new Date(2027, 1, 15))).toBe('lantern'); // 20 February
    expect(nextFlowerDay(new Date(2027, 9, 31))).toBe('halloween');
    expect(nextFlowerDay(new Date(2027, 10, 1))).toBe('christmas');
    expect(nextFlowerDay(new Date(2027, 11, 26))).toBe('new_year'); // 26 January 2028
  });
});

describe('the slip, filled in', () => {
  for (const [lang, S] of Object.entries(LOCALES)) {
    const T = S.ui.templates;
    it(`names the next day for flowers and the book at home, in ${lang}`, () => {
      const day = S.ui.flowers.days.valentine;
      const title = (S.ui.books.titles as Record<string, { title: string }>).walden.title;
      const fills = slipFills(S, { day: 'valentine', book: 'walden' });
      expect(fills.bouquets).toContain(day);
      expect(fills.bookclub).toContain(title);
      expect(slipFills(S, {})).toEqual({ bouquets: T.bouquetsFill, bookclub: T.bookclubFill });
    });
  }
});
