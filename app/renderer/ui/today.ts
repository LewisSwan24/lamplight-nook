import { dateFormat, fill, strings } from '../../shared/i18n';
import type { ActorId, GuestId } from '../../shared/types';
import { whenOf, type TownDay, type TownEvent, type Waiting } from '../game/today';
import type { Sky } from '../game/weather';
import { el } from './dom';
import { localDay } from '../../shared/localday';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * What is on in the town (plan-2.1.md K7), as a leaf off the calendar: today's date and weather, what the day holds by
 * the hour, what is waiting for you, and the six days after. A row with somewhere to go to closes the card and goes.
 */
export function showToday(at: { now: Date; sky: Sky; events: TownEvent[]; waiting: Waiting[]; week: TownDay[]; /** How many things of the user's own a day holds, and those seven days (plan-2.1.md K442). */ own: { on: (day: string) => number; go: (day: string) => void }; three: HTMLElement; /** What one of the staff would make next (plan-2.1.md K213). */ hunch: HTMLElement | null; print: () => void; /** The time where other people are (plan-2.1.md K130). */ zones: { text: string[]; go: () => void } }, go: (e: TownEvent) => (() => void) | null) {
  const T = strings.ui.today;
  const date = (d: Date, style: Intl.DateTimeFormatOptions) => dateFormat(style).format(d);
  const order = { now: 0, soon: 1, all: 2, over: 3 };
  const today = at.events.map((e) => ({ e, when: whenOf(e, at.now) })).sort((a, b) => order[a.when] - order[b.when]);
  const row = (text: string, note: string, to: (() => void) | null, cls = '') => el(`li${cls}`, {},
    to ? el('button.today-go', { type: 'button', onclick: () => { closePanel(); to(); } }, text) : el('span', {}, text),
    note ? el('span.today-when', {}, note) : null);
  // A note is ticked off where it is read.
  const noteRow = (w: Extract<Waiting, { kind: 'note' }>) => {
    const li = row(w.text, '', w.go);
    const tick = el('input', { type: 'checkbox', 'aria-label': fill(T.tick, { text: w.text }), onchange: () => { li.classList.toggle('over', tick.checked); tick.disabled = w.again; void w.done(tick.checked); } }) as HTMLInputElement;
    li.prepend(tick);
    return li;
  };
  const ownOn = (day: string) => { const n = at.own.on(day); return n ? el('button.link.today-own', { type: 'button', onclick: () => { closePanel(); at.own.go(day); } }, fill(n === 1 ? T.ownOne : T.own, { n: String(n) })) : null; };
  replaceOpen(el('div.card.paper.today-card', { role: 'dialog' },
    closeButton(),
    el('div.today-leaf', {},
      el('span.today-month', {}, date(at.now, { month: 'long' })),
      el('span.today-date', {}, String(at.now.getDate())),
      el('span.today-weekday', {}, date(at.now, { weekday: 'long' })),
      el('span.today-sky', {}, T.sky[at.sky])),
    el('div.card-scroll', {},
      el('div.card-title', {}, T.title),
      at.hunch,
      at.three,
      at.zones.text.length ? el('button.link.today-zones', { type: 'button', onclick: () => { closePanel(); at.zones.go(); } }, at.zones.text.join(' \u00B7 ')) : null,
      el('button.link.today-print', { type: 'button', onclick: at.print }, strings.ui.dayPrint.button),
      ...(['mine', 'town', 'look'] as const).flatMap((of) => waitingIn(of, at.waiting.filter((w) => sideOf(w) === of), (w) => (w.kind === 'note' ? noteRow(w) : row(waitingText(w), '', w.go)))),
      el('h4', {}, T.events),
      today.length
        ? el('ul.today-list', {}, ...today.map(({ e, when }) => row(eventText(e), 'from' in e ? fill(T.when[when], { hours: hoursOf(e) }) : '', when === 'over' ? null : go(e), `.${when}`)))
        : el('p.hint', {}, T.quiet),
      el('h4', {}, T.week),
      el('ul.today-week', {}, ...at.week.map((d) => el('li', {},
        el('b', {}, date(d.date, { weekday: 'short', day: 'numeric' })),
        el('span.today-week-sky', {}, T.sky[d.sky]),
        el('span', {}, d.events.map(eventText).join(T.and) || T.nothing, ownOn(localDay(d.date)))))))));
}

const MINE = ['note', 'habits', 'decks'];
const sideOf = (w: Waiting) => (w.kind === 'count' ? w.of ?? 'mine' : MINE.includes(w.kind) ? 'mine' : 'town');
const SHOWN = 5;
/** One kind of what is waiting (plan-2.1.md K397), the first few of it, the rest a click away. */
function waitingIn(of: 'mine' | 'town' | 'look', all: readonly Waiting[], row: (w: Waiting) => HTMLElement): HTMLElement[] {
  if (!all.length) return [];
  const list = el('ul.today-list', {}, ...all.slice(0, SHOWN).map(row));
  const rest = all.length > SHOWN + 1 ? all.slice(SHOWN) : [];
  if (all.length === SHOWN + 1) list.append(row(all[SHOWN]));
  if (rest.length) { const more: HTMLElement = el('li', {}, el('button.link', { type: 'button', onclick: () => { const rows = rest.map(row); more.replaceWith(...rows); rows[0].querySelector('button')?.focus(); } }, fill(strings.ui.today.more, { n: String(rest.length) }))); list.append(more); }
  return [el('h4', {}, strings.ui.today.sides[of]), list];
}

const hour = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const hoursOf = (e: { from: number; to: number | null }) => (e.to === null ? hour(e.from) : `${hour(e.from)}–${hour(e.to)}`);
const nameOf = (who: string) => (strings.actors as Record<string, string>)[who] ?? strings.guests[who as GuestId];

function eventText(e: TownEvent): string {
  const T = strings.ui.today.kinds;
  switch (e.kind) {
    case 'holiday':
    case 'dressed': return fill(T[e.kind], { name: strings.ui.chronicle.holidays[e.holiday] });
    case 'shower': return fill(T.shower, { name: strings.ui.sights.showers[e.shower] });
    case 'term': return fill(T.term, { name: strings.ui.today.terms[e.term] });
    case 'birthday': return fill(T.birthday, { who: nameOf(e.who as ActorId) });
    case 'rest': return fill(T.rest, { shop: strings.ui.town.shops[e.shop] });
    default: return T[e.kind];
  }
}
function waitingText(w: Waiting): string {
  const T = strings.ui.today.waits;
  if (w.kind === 'story') return fill(T.story, { who: nameOf(w.who) });
  if (w.kind === 'note') return fill(T.note, { text: w.text });
  if (w.kind === 'count') return w.text;
  if (w.kind === 'habits') return fill(T.habits, { names: w.text });
  if (w.kind === 'favour' || w.kind === 'favourDone') return fill(T[w.kind], { who: nameOf(w.who) });
  return T[w.kind];
}
