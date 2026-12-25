import { photoFile, type AlbumPart } from '../../shared/album';
import { reviewPage, type ReviewWords, type YearReview } from '../../shared/review';
import { chronicle, type ChronicleEntry, type ChronicleInput, type ChroniclePart } from '../../shared/chronicle';
import type { Holiday } from '../../shared/holidays';
import { fill, locale, strings } from '../../shared/i18n';
import type { GuestId } from '../../shared/types';
import type { TuneId } from '../../shared/bandstand';
import { FIND_OWNER, type FindId, type OwnedFind } from '../../shared/finds';
import { findIcon } from './finds';
import type { BirdId } from '../../shared/birds';
import { birdIcon } from './birds';
import { mixOf, type DrinkId } from '../../shared/drinks';
import { drawCup } from './drinks';
import { GUEST_IDS } from '../game/guests';
import { el } from './dom';
import { guestbookEntry } from './guestbook';
import { closeButton, replaceOpen } from './panels';
import { pressedSlip } from './pressed';
import { toldChapter } from './story';

/**
 * The town's record (plan-2.0.md J8): the book on the home shop's shelf. A paper card, a part to a page: the year, the
 * neighbours' stories, the staff's, what has grown, the festivals, the postcards. What has come shows the day it came,
 * and a chapter unfolds to read again; what has not is a blank, with one line on the page about how such things come.
 */
export function showChronicle(input: ChronicleInput, page = 0) {
  const C = strings.ui.chronicle;
  const parts = chronicle(input);
  const at = Math.max(0, Math.min(page, parts.length - 1));
  const turn = (to: number) => () => showChronicle(input, to);
  const card = el('div.card.paper.chronicle-card', { 'data-part': parts[at].id },
    closeButton(),
    el('div.card-scroll', {},
      el('div.card-title', {}, C.title),
      at === 0 ? el('p.chronicle-intro', {}, C.intro) : null,
      pageOf(parts[at].id, parts[at].entries)),
    el('div.chronicle-turn', {},
      el('button.chronicle-prev', { type: 'button', disabled: at === 0, onclick: turn(at - 1) }, C.prev),
      el('span.chronicle-page', {}, fill(C.page, { n: at + 1, all: parts.length })),
      el('button.chronicle-next', { type: 'button', disabled: at === parts.length - 1, onclick: turn(at + 1) }, C.next)));
  replaceOpen(card);
}

/** The day a thing came, as the reader says dates; or, for a postcard from before the record, that. */
const dayOf = (date: string | null) => {
  if (!date) return strings.ui.chronicle.undated;
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(y, m - 1, d));
};
/** How many of the guestbook's latest lines the record's page shows (plan-2.0.md J47). */
const GUESTBOOK_ON_PAGE = 12;
const nameOf = (who: string) => (GUEST_IDS.includes(who as GuestId) ? strings.guests[who as GuestId] : strings.actors[who as keyof typeof strings.actors]);

/** What a thing in the record is called: a fish, a find, a bird, a drink, something that has grown. */
export function entryName(part: ChroniclePart, e: ChronicleEntry): string {
  const C = strings.ui.chronicle;
  return part === 'holidays' ? C.holidays[e.id as Holiday]
    : part === 'fish' ? (strings.ui.fishing.fish as Record<string, { name: string }>)[e.id].name
    : part === 'finds' ? strings.ui.finds.things[e.id as FindId].name
    : part === 'birds' ? strings.ui.birds.birds[e.id as BirdId].name
    : part === 'drinks' ? strings.ui.drinks.names[e.id as DrinkId]
    : part === 'pressed' ? (strings.ui.flowers.names as Record<string, string>)[e.id]
    : part === 'stars' ? (strings.ui.stars.names as Record<string, string>)[e.id]
    : e.id.startsWith('street-') ? C.street[e.id.slice(7) as keyof typeof C.street] : strings.growth[e.id as keyof typeof strings.growth];
}

function pageOf(part: ChroniclePart, entries: ChronicleEntry[]): HTMLElement {
  const C = strings.ui.chronicle;
  const seen = entries.filter((e) => e.date !== null).length;
  // Postcards and book club evenings (plan-2.0.md J42) are only those there are, with no blanks to count.
  const open = part === 'postcards' || part === 'club' || part === 'album' || part === 'review' || part === 'guestbook' || part === 'concerts';
  const blanks = open ? entries.length === 0 : seen < entries.length;
  const head = el('h4.chronicle-part', {}, C.parts[part],
    open ? null : el('span.chronicle-count', {}, fill(C.count, { n: seen, all: entries.length })));
  const hint = blanks ? el('p.chronicle-hint', {}, C.hints[part]) : null;
  let rows: HTMLElement[];
  if (part === 'year' || part === 'band' || part === 'path' || part === 'ferry' || part === 'cinema' || part === 'stories' || part === 'staff') {
    const chapter = (e: ChronicleEntry) => e.date === null
      ? el('div.chronicle-blank', { 'data-id': e.id }, fill(strings.ui.notebook.storyBlank, { n: e.n! }))
      : (() => {
          const c = toldChapter(part, e.who!, e.n!);
          return el('details.chronicle-entry.chronicle-chapter', { 'data-id': e.id },
            el('summary', {}, fill(strings.ui.notebook.storyChapter, { n: e.n!, title: c.title }), el('span.chronicle-date', {}, dayOf(e.date))),
            ...c.lines);
        })();
    // The neighbours' and the staff's stories go teller by teller; the year is one story.
    const tellers = part === 'year' || part === 'band' || part === 'path' || part === 'ferry' || part === 'cinema' ? [null] : [...new Set(entries.map((e) => e.who!))];
    rows = tellers.map((who) => el('div.chronicle-teller', who ? { 'data-who': who } : {},
      who ? el('b', {}, nameOf(who)) : null, ...entries.filter((e) => !who || e.who === who).map(chapter)));
  } else if (part === 'club') {
    rows = entries.map((e) => el('div.chronicle-entry', { 'data-id': e.id },
      el('span', {}, e.who ? fill(C.clubNight, { book: e.who }) : C.clubNightAny), el('span.chronicle-date', {}, dayOf(e.date))));
  } else if (part === 'concerts') {
    rows = entries.map((e) => el('div.chronicle-entry', { 'data-id': e.id },
      el('span', {}, fill(C.concert, { tune: strings.ui.concert.tunes[e.who as TuneId] })), el('span.chronicle-date', {}, dayOf(e.date))));
  } else if (part === 'guestbook') {
    // The latest lines in the guestbook (plan-2.0.md J47), newest first, each with its day; the whole book is on the counter.
    const latest = entries.slice(0, GUESTBOOK_ON_PAGE).map((e) => el('div.chronicle-guestbook', { 'data-id': e.id },
      guestbookEntry({ who: e.who as GuestId, n: e.n!, holiday: e.holiday }), el('span.chronicle-date', {}, dayOf(e.date))));
    rows = entries.length ? [...latest, el('p.chronicle-hint', {}, strings.ui.guestbook.more)] : [];
  } else if (part === 'review') {
    rows = entries.length ? [reviewOf()] : [];
  } else if (part === 'album') {
    // The pictures of the street (plan-2.0.md J23), two to a row, each read from its file as the page opens.
    const of = (e: ChronicleEntry) => e.who === 'year' ? fill(C.album.year, { n: Number(e.id.slice(5)) })
      : e.who === 'mine' ? e.words ?? C.album.mine
      : e.who === 'band' ? fill(C.album.band, { n: Number(e.id.slice(5)) })
      : e.who === 'path' ? fill(C.album.path, { n: Number(e.id.slice(5)) })
      : e.who === 'ferry' ? fill(C.album.ferry, { n: Number(e.id.slice(6)) })
      : e.who === 'cinema' ? fill(C.album.cinema, { n: Number(e.id.slice(7)) })
      : e.who === 'holidays' ? C.holidays[e.id as Holiday]
      : e.id.startsWith('street-') ? C.street[e.id.slice(7) as keyof typeof C.street] : strings.growth[e.id as keyof typeof strings.growth];
    rows = entries.length ? [el('div.chronicle-photos', {}, ...entries.map((e) => {
      const img = el('img.chronicle-photo-img', { alt: C.album.alt, width: 320, height: 180 }) as HTMLImageElement;
      void window.lamplight.readPhoto(photoFile({ day: e.date!, part: e.who as AlbumPart, id: e.id })).then((src) => { if (src) img.src = src; });
      // One of your own can be torn out again (plan-2.1.md K14), asked twice.
      const tear = e.who === 'mine' ? el('button.link.photo-tear', { type: 'button', onclick: async () => {
        if (!tear!.classList.contains('sure')) { tear!.classList.add('sure'); tear!.textContent = C.album.tearSure; return; }
        if (await window.lamplight.dropPhoto(e.id)) figure.remove();
      } }, C.album.tear) : null;
      // Any of them can go up on the home wall (K15).
      const hang = el('button.link.photo-hang', { type: 'button', onclick: async () => {
        hang.textContent = strings.ui.shelf.framed[await window.lamplight.framePhoto(photoFile({ day: e.date!, part: e.who as AlbumPart, id: e.id }), of(e))];
        window.dispatchEvent(new Event('framed'));
      } }, strings.ui.shelf.frame);
      const figure = el('figure.chronicle-photo', { 'data-id': e.id }, img, el('figcaption', {}, el('span', {}, of(e)), hang, tear, el('span.chronicle-date', {}, dayOf(e.date))));
      return figure;
    }))] : [];
  } else if (part === 'postcards') {
    rows = entries.map((e) => el('div.chronicle-entry', { 'data-id': e.id },
      el('span', {}, fill(C.postcard, { name: e.who!, shop: strings.ui.town.shops[e.home!] })), el('span.chronicle-date', {}, dayOf(e.date))));
  } else {
    const name = (e: ChronicleEntry) => entryName(part, e);
    // A fish caught says how many since the first (plan-2.0.md J31); a flower pressed shows its slip and how often (J40).
    const dated = entries.filter((e) => e.date !== null).map((e) =>
      el('div.chronicle-entry', { 'data-id': e.id }, part === 'pressed' ? pressedSlip(e.id) : part === 'finds' ? findIcon(e.id as FindId, 2) : part === 'birds' ? birdIcon(e.id as BirdId) : part === 'drinks' ? drawCup(mixOf(e.id as DrinkId), 1) : null, el('span', {}, name(e)),
        part === 'fish' ? el('span.chronicle-fishcount', {}, fill(C.fishCount, { n: e.n! })) : null,
        part === 'finds' ? el('span.chronicle-fishcount', {}, fill(C.findCount, { n: e.n! }) + (e.who === 'back' ? fill(C.findBack, { who: strings.guests[FIND_OWNER[e.id as OwnedFind]] }) : '')) : null,
        part === 'birds' ? el('span.chronicle-fishcount', {}, fill(C.birdCount, { n: e.n! })) : null,
        part === 'drinks' ? el('span.chronicle-fishcount', {}, fill(strings.ui.drinks.times, { n: e.n! })) : null,
        part === 'pressed' ? el('span.chronicle-fishcount', {}, fill(C.pressedCount, { n: e.n! })) : null,
        el('span.chronicle-date', {}, dayOf(e.date))));
    // A festival is no secret, only whether the shop was open for it. What grows is kept back until it does: an empty
    // slot each, in a row.
    const blank = entries.filter((e) => e.date === null);
    rows = part === 'holidays'
      ? entries.map((e) => (e.date !== null ? dated.shift()! : el('div.chronicle-blank', { 'data-id': e.id }, `${name(e)} · ${C.blank}`)))
      : [...dated, blank.length ? el('div.chronicle-slots', {}, ...blank.map((e) =>
          el('span.chronicle-blank.chronicle-slot', { 'data-id': e.id, title: C.blank, 'aria-label': C.blank, role: 'img' }))) : null].filter((x): x is HTMLElement => !!x);
  }
  return el('section.chronicle-page-body', {}, head, hint, ...rows);
}

/** A month as the reader says it, short, with its year if it is not the review's first. */
const monthOf = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short' }).format(new Date(y, mo - 1, 1));
};

/**
 * The year's review (plan-2.0.md J24), filled in as it comes from the shop: the year in three lines, a bar and the first
 * picture for each month, and a button to keep it as a web page.
 */
function reviewOf(): HTMLElement {
  const R = strings.ui.chronicle.review as ReviewWords & { export: string; exported: string; file: string };
  const box = el('div.chronicle-review', {});
  void window.lamplight.yearReview().then(async (r: YearReview | null) => {
    if (!r) return;
    const photos: Record<string, string> = {};
    for (const m of r.months) if (m.photo) photos[m.photo.id] = (await window.lamplight.readPhoto(photoFile(m.photo))) ?? '';
    const how = { name: strings.app.title, staff: (who: string) => strings.actors[who as keyof typeof strings.actors], month: monthOf, day: (d: string) => dayOf(d), photos };
    const most = Math.max(1, ...r.months.map((m) => m.done));
    const said = el('span.review-saved', { role: 'status' });
    box.replaceChildren(...[
      el('p.review-span', {}, fill(R.span, { from: dayOf(r.from), to: dayOf(r.to) })),
      el('p.review-fact', {}, r.done ? fill(R.done, { n: r.done }) : R.nothing),
      r.done ? el('p.review-fact', {}, fill(R.top, { who: how.staff(r.top.who), n: r.top.n })) : null,
      r.longest ? el('p.review-fact', {}, fill(R.longest, { title: r.longest.title, minutes: r.longest.minutes })) : null,
      el('div.review-months', {}, ...r.months.map((m) => {
        const bar = el('i', {});
        bar.style.width = `${Math.round((m.done / most) * 100)}%`;
        const img = m.photo && photos[m.photo.id] ? el('img.review-photo', { src: photos[m.photo.id], alt: strings.ui.chronicle.album.alt }) : el('span.review-photo.review-nophoto', {});
        return el('div.review-month', { 'data-month': m.month }, el('span', {}, monthOf(m.month)), el('span.review-bar', {}, bar), el('span.review-n', {}, String(m.done)), img);
      })),
      el('div.review-keep', {},
        el('button.review-export', { type: 'button', onclick: async () => {
          const html = reviewPage(r, R, how);
          if (await window.lamplight.exportReview(html, fill(R.file, { year: r.to.slice(0, 4) }))) said.textContent = R.exported;
        } }, R.export), said)].filter((x): x is HTMLElement => !!x));
  });
  return box;
}
