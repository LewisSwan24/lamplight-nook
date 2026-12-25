import { isNear, nearPart } from './neartales';
import { favoursFor, readFavours } from '../../shared/favours';
import { FIND_OWNER, readFound } from '../../shared/finds';
import { readTable } from '../../shared/gomoku';
import { fill, locale, strings } from '../../shared/i18n';
import { askedToday, QUESTIONS, readAsked } from '../../shared/asked';
import { BIRTHDAYS, readBirthdays } from '../../shared/birthdays';
import { localDay } from '../../shared/localday';
import { CHAPTERS, TELLERS, type Teller } from '../../shared/stories';
import type { GuestId, LamplightApi, ShopState } from '../../shared/types';
import { GUEST_SHEETS } from '../game/CafeScene';
import { STAFF_FRAME, staffFrames } from '../game/sprites';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const K = strings.ui.folk;
const dayOf = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** Someone from the street, standing and facing you, `scale` times the size they have there. */
export function guestFigure(who: GuestId, scale: number): HTMLElement {
  const { width: w, height: h, perRow } = STAFF_FRAME;
  const f = staffFrames('idle', 'down')[0];
  const c = el('canvas.guest-figure', { width: w, height: h, style: `width:${w * scale}px;height:${h * scale}px`, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const img = new Image();
  img.onload = () => c.getContext('2d')!.drawImage(img, (f % perRow) * w, Math.floor(f / perRow) * h, w, h, 0, 0, w, h);
  img.src = GUEST_SHEETS[who];
  return c;
}

/** What there has been between you and someone, out of what the shop remembers. */
function between(who: GuestId, s: ShopState): string[] {
  const t = s.town;
  const line = (text: string, n: number) => (n ? [fill(text, { n: String(n) })] : []);
  const games = who === 'granny' || who === 'student' ? readTable(t?.gomoku).played.filter((p) => p.who === who) : who === 'bookseller' ? readTable(t?.gomoku).played.filter((p) => p.who === 'jianbo') : [];
  const told = t?.stories?.[who]?.length ?? 0;
  const backs = readFound(t?.finds).filter((f) => f.back && (FIND_OWNER as Partial<Record<string, GuestId>>)[f.id] === who).length;
  return [
    ...((TELLERS as readonly string[]).includes(who) && told ? [fill(K.told, { n: String(told), all: String(CHAPTERS[who as Teller].length) })] : []),
    ...line(K.favours, favoursFor(readFavours(t?.favours), who)),
    ...((t?.gifts as { to: string }[] | undefined)?.some((g) => g.to === who) ? [K.flowers] : []),
    ...line(K.backs, backs),
    ...line(K.birthdays, readBirthdays(t?.birthdays).filter((b) => b.who === who).length),
    ...(games.length ? [fill(K.games, { n: String(games.length), won: String(games.filter((g) => g.result === 'won').length) })] : []),
    ...line(K.guestbook, (t?.guestbook ?? []).filter((g) => g.who === who).length),
  ];
}

/** What was asked of someone and what they said, and the next question if today's is still to be asked (plan-2.1.md K105). */
function talk(api: LamplightApi, who: GuestId, s: ShopState): HTMLElement {
  const asked = readAsked(s.town?.asked);
  const { q, a } = K.asks[who];
  const n = asked[who]?.length ?? 0;
  const next = n >= QUESTIONS ? null : askedToday(asked, localDay(new Date())) ? el('p.hint', {}, K.askTomorrow)
    : el('button', { type: 'button', onclick: async () => { if (await api.askNeighbour(who)) void showFolk(api, who); } }, fill(K.ask, { q: q[n] }));
  return el('div.folk-talk', {}, el('h4', {}, K.talk), ...q.slice(0, n).flatMap((words, i) => [el('p.folk-q', {}, words), el('p.folk-a', {}, a[i])]), next);
}

/** Who opens the slip for a neighbour's wish (plan-2.1.md K265). */
let order: (who: GuestId) => void = () => {};
export const onNeighbourOrder = (f: typeof order) => { order = f; };
/** What they would like made, and what they said once it was. */
function wish(who: GuestId, s: ShopState): HTMLElement {
  const O = strings.ui.neighbourOrders;
  const words = O.list[who];
  const made = s.works.filter((w) => w.neighbour === who).at(-1);
  return el('div.folk-talk', {}, el('h4', {}, O.title), el('p.folk-a', {}, words.ask),
    ...(made ? [el('p.hint', {}, fill(O.made, { day: dayOf(made.date), title: made.title })), el('p.folk-a', {}, words.thanks)] : []),
    el(made ? 'button.link' : 'button', { type: 'button', onclick: () => order(who) }, made ? O.again : O.take));
}

/** The neighbours (plan-2.1.md K49): everyone who has been to the shop, who they are, and what there has been between you. */
export async function showFolk(api: LamplightApi, pick?: GuestId) {
  const [s, desk] = await Promise.all([api.shopState(), api.desk()]);
  const met = s.met ?? [];
  const all = Object.keys(strings.guests).length;
  const at = met.find((m) => m.id === pick) ?? met[0];
  const page = (id: GuestId, date: string) => {
    const lines = between(id, s);
    return el('div.folk-page', {}, guestFigure(id, 6), el('div', {}, el('h3', {}, strings.guests[id]), el('p', {}, K.about[id]), el('p.hint', {}, fill(K.since, { day: dayOf(date) })), el('p.hint', {}, fill(K.birthday, { day: new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`2000-${BIRTHDAYS[id]}T00:00:00Z`)) })),
      lines.length ? el('ul', {}, ...lines.map((l) => el('li', {}, l))) : el('p.hint', {}, K.little), isNear(id) ? nearPart(api, id, desk, met.map((m) => m.id), s.works.length) : null, talk(api, id, s), wish(id, s)));
  };
  replaceOpen(el('div.card.paper.folk-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, K.title),
    at ? el('div.card-scroll', {}, page(at.id, at.date),
      el('div.folk-row', { role: 'group', 'aria-label': K.title }, ...met.map((m) => el('button.folk-pick', { type: 'button', 'aria-pressed': String(m.id === at.id), onclick: () => void showFolk(api, m.id) }, guestFigure(m.id, 2), strings.guests[m.id]))),
      met.length < all ? el('p.hint', {}, fill(K.more, { n: String(all - met.length) })) : null) : el('p', {}, K.nobody)));
}
