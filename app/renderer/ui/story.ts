import zhStories from '../../../lines/stories.yaml?raw';
import enStories from '../../../lines/en/stories.yaml?raw';
import zhStaff from '../../../lines/staff-stories.yaml?raw';
import zhYear from '../../../lines/year.yaml?raw';
import enYear from '../../../lines/en/year.yaml?raw';
import zhYear2 from '../../../lines/year2.yaml?raw';
import enYear2 from '../../../lines/en/year2.yaml?raw';
import zhYear3 from '../../../lines/year3.yaml?raw';
import enYear3 from '../../../lines/en/year3.yaml?raw';
import zhYear4 from '../../../lines/year4.yaml?raw';
import enYear4 from '../../../lines/en/year4.yaml?raw';
import zhYear5 from '../../../lines/year5.yaml?raw';
import enYear5 from '../../../lines/en/year5.yaml?raw';
import enStaff from '../../../lines/en/staff-stories.yaml?raw';
import keepsakesUrl from '../../../assets/sprites/keepsakes.png';
import { fill, locale, strings } from '../../shared/i18n';
import { drawnKeepsake } from './keepsakes';
import { KEEPSAKES, KEEPSAKE_SIZE, STAFF_TELLERS, keepsakeOf, type StaffStories, type StaffTeller } from '../../shared/staffstories';
import { TELLERS, type Stories, type Teller } from '../../shared/stories';
import type { YearDays, YearStory } from '../../shared/mainstory';
import type { GuestId } from '../../shared/types';
import { parseStories, parseYear, type StoryBook, type YearChapter } from '../translator/lines';
import { GUEST_IDS } from '../game/guests';
import { el } from './dom';
import { closePanel, closeButton, replaceOpen } from './panels';

/**
 * A neighbour telling a chapter of their story on the street (road-to-1.4.md D4), or a member of staff telling one of
 * theirs in their shop (plan-1.9.md I1): a paper card with who it is, the chapter and its title, what they say a bubble
 * a line, and what they left, the staff's keepsake drawn beside it. Closing it, however, is having heard it.
 */
let book: StoryBook | null = null;
let staffBook: StoryBook | null = null;
const stories = () => (book ??= parseStories(locale() === 'en' ? enStories : zhStories));
const staffStories = () => (staffBook ??= parseStories(locale() === 'en' ? enStaff : zhStaff));
const yearBooks: Partial<Record<YearStory, YearChapter[]>> = {};
const YEAR_BOOKS: Record<YearStory, { zh: string; en: string }> = { year: { zh: zhYear, en: enYear }, band: { zh: zhYear2, en: enYear2 }, path: { zh: zhYear3, en: enYear3 }, ferry: { zh: zhYear4, en: enYear4 }, cinema: { zh: zhYear5, en: enYear5 } };
const yearChapters = (story: YearStory) => (yearBooks[story] ??= parseYear(YEAR_BOOKS[story][locale() === 'en' ? 'en' : 'zh']));
/** Who says a line of the year: a neighbour or one of the staff, by name. */
const nameOf = (who: string) => (GUEST_IDS.includes(who as GuestId) ? strings.guests[who as GuestId] : strings.actors[who as keyof typeof strings.actors]);
const yearLines = (c: YearChapter) => c.lines.map((l) => el('p.story-line.year-line', { 'data-who': l.who }, fill(strings.ui.stories.line, { who: nameOf(l.who), text: l.text })));

/** A keepsake from keepsakes.png, drawn at `scale` times its size. */
export function keepsake(id: string, scale = 3): HTMLElement {
  const drawn = drawnKeepsake(id, scale);
  if (drawn) return drawn;
  const size = KEEPSAKE_SIZE * scale;
  return el('span.keepsake', {
    'data-keepsake': id,
    style: `background-image:url(${keepsakesUrl});background-size:${KEEPSAKES.length * size}px ${size}px;background-position:-${KEEPSAKES.indexOf(id) * size}px 0;width:${size}px;height:${size}px`,
  });
}

export function showStory(who: Teller, chapter: number, heard: () => void) {
  const c = stories()[who][chapter - 1];
  open(el('div.card.paper.story-card', { 'data-teller': who, 'data-chapter': String(chapter) },
    ...body(fill(strings.ui.stories.title, { who: strings.guests[who], n: chapter, title: c.title }), c.lines, c.note)), heard);
}

export function showStaffStory(who: StaffTeller, chapter: number, heard: () => void) {
  const c = staffStories()[who][chapter - 1];
  open(el('div.card.paper.story-card.staff-story', { 'data-staff': who, 'data-chapter': String(chapter) },
    ...body(fill(strings.ui.stories.title, { who: strings.actors[who], n: chapter, title: c.title }), c.lines, c.note, keepsakeOf(who, chapter))), heard);
}

/**
 * A chapter of the year's story (plan-2.0.md J7): the same paper card, every line with who says it, and the note of
 * what changed in the town. Closing it is having heard it.
 */
export function showYearChapter(story: YearStory, chapter: number, heard: () => void) {
  const c = yearChapters(story)[chapter - 1];
  open(el('div.card.paper.story-card.year-card', { 'data-year': String(chapter), 'data-story': story }, ...body(fill(strings.ui.stories[story], { n: chapter, title: c.title }), yearLines(c), c.note)), heard);
}

/** What the teller says coming into the shop with the chapter: its first line. */
export const yearOpening = (story: YearStory, chapter: number): string => yearChapters(story)[chapter - 1].lines[0].text;

/** A chapter already told, as the town's record unfolds it (plan-2.0.md J8): its title, what was said, what changed. */
export function toldChapter(part: YearStory | 'stories' | 'staff', who: string, n: number): { title: string; lines: HTMLElement[] } {
  if (part === 'year' || part === 'band' || part === 'path' || part === 'ferry' || part === 'cinema') {
    const c = yearChapters(part)[n - 1];
    return { title: c.title, lines: [...yearLines(c), el('p.story-left', {}, c.note)] };
  }
  const c = (part === 'stories' ? stories() : staffStories())[who][n - 1];
  const kept = part === 'staff' ? keepsake(keepsakeOf(who as StaffTeller, n), 2) : null;
  return { title: c.title, lines: [...c.lines.map((line) => el('p.story-line', {}, `“${line}”`)), el('p.story-left', {}, kept, c.note)] };
}

function body(title: string, lines: string[] | HTMLElement[], note: string, kept?: string): HTMLElement[] {
  return [closeButton(),
    el('div.card-scroll', {},
      el('div.card-title', {}, title),
      ...lines.map((line) => (typeof line === 'string' ? el('p.story-line', {}, `“${line}”`) : line)),
      el('p.story-left', {}, kept ? keepsake(kept, 2) : null, note),
      el('div.story-buttons', {}, el('button.primary', { type: 'button', onclick: () => closePanel() }, strings.ui.stories.heard)))];
}

function open(card: HTMLElement, heard: () => void) {
  card.addEventListener('panel-closed', heard, { once: true });
  replaceOpen(card);
}

/**
 * The notebook's stories page (plan-1.9.md I1): every chapter told so far, the neighbours' and the staff's, to read
 * again. How many are still to come is one line under each, and those who have not begun share one at the foot: on the
 * first day it would else be eighty lines of nothing.
 */
export function storiesPage(told: { stories: Stories; staff?: StaffStories; year?: YearDays; band?: YearDays; path?: YearDays; ferry?: YearDays; cinema?: YearDays }): HTMLElement {
  const N = strings.ui.notebook;
  const toCome = (n: number) => (n > 0 ? el('div.notebook-story-blank', {}, fill(N.storiesToCome, { n })) : null);
  const teller = (name: string, chapters: StoryBook[string], said: number, kept?: (n: number) => string) =>
    el('div.notebook-story-teller', {}, el('b', {}, name),
      ...chapters.slice(0, said).map((c, i) => el('details.notebook-story', {}, el('summary', {}, kept ? keepsake(kept(i + 1), 1) : null, fill(N.storyChapter, { n: i + 1, title: c.title })),
        ...c.lines.map((line) => el('p.story-line', {}, `“${line}”`)), el('p.story-left', {}, c.note))), toCome(chapters.length - said));
  const oneYear = (story: YearStory, said: number, title: string, text: string) => el('div.notebook-story-teller.notebook-year', { 'data-story': story }, el('b', {}, title), el('div', {}, text),
    ...yearChapters(story).slice(0, said).map((c, i) => el('details.notebook-story', {}, el('summary', {}, fill(N.storyChapter, { n: i + 1, title: c.title })), ...yearLines(c), el('p.story-left', {}, c.note))), toCome(yearChapters(story).length - said));
  const begun = { them: TELLERS.filter((t) => told.stories[t]?.length), us: STAFF_TELLERS.filter((t) => told.staff?.[t]?.length) };
  const silent = [...TELLERS.filter((t) => !begun.them.includes(t)).map((t) => strings.guests[t]), ...STAFF_TELLERS.filter((t) => !begun.us.includes(t)).map((t) => strings.actors[t])];
  return el('section.notebook-stories', {}, el('h4', {}, N.storiesTitle), el('div', {}, N.storiesText),
    oneYear('year', told.year?.length ?? 0, N.yearTitle, N.yearText),
    // The second year (plan-2.1.md K6) has its place once the first is all told.
    ...((told.year?.length ?? 0) >= yearChapters('year').length ? [oneYear('band', told.band?.length ?? 0, N.bandTitle, N.bandText)] : []),
    // And the third (K243) once the second is.
    ...((told.band?.length ?? 0) >= yearChapters('band').length ? [oneYear('path', told.path?.length ?? 0, N.pathTitle, N.pathText)] : []),
    // And the fourth (K284) once the third is.
    ...((told.path?.length ?? 0) >= yearChapters('path').length ? [oneYear('ferry', told.ferry?.length ?? 0, N.ferryTitle, N.ferryText)] : []),
    // And the fifth (K376) once the fourth is.
    ...((told.ferry?.length ?? 0) >= yearChapters('ferry').length ? [oneYear('cinema', told.cinema?.length ?? 0, N.cinemaTitle, N.cinemaText)] : []),
    ...begun.them.map((t) => teller(strings.guests[t], stories()[t], told.stories[t]!.length)),
    ...begun.us.map((t) => teller(strings.actors[t], staffStories()[t], told.staff![t]!.length, (n) => keepsakeOf(t, n))),
    silent.length ? el('div.notebook-story-blank', {}, fill(N.storiesSilent, { names: silent.join(strings.app.listSeparator) })) : null);
}
