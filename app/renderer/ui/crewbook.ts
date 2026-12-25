import { BIRTHDAYS } from '../../shared/calendar';
import { crews, pairOf, shopOfKeeper, type Staffer } from '../../shared/crew';
import { bestOf, DRINKERS, readBar, type Drinker } from '../../shared/drinks';
import { askedToday, QUESTIONS } from '../../shared/asked';
import { fill, locale, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import { ALL_STAFF, STAFF } from '../../shared/staff';
import type { ActorId, LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { showPeek } from './peek';
import { portraitEl } from './portraits';
import { workIconEl } from './shelf';

const C = strings.ui.crewBook;
const date = (month: number, day: number) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month, day)));

/** The staff, a page each (plan-2.1.md K164): out of the works' own records, nothing of it is kept anywhere new. */
export async function showCrewBook(api: LamplightApi, picked?: ActorId) {
  const [shop, { commissions }, desk] = await Promise.all([api.shopState(), api.getMemory(), api.desk()]);
  const all = crews(commissions);
  // Bean is there once he has come.
  const here = ALL_STAFF.filter((a) => a !== 'xiaodou' || shop.crew.xiaodou > 0);
  const who = (picked ?? here[0]) as Staffer;
  const mine = all.filter(({ crew }) => crew.includes(who)).reverse();
  const works = mine.flatMap(({ memo }) => shop.works.filter((w) => w.id === memo.id));
  const found = (DRINKERS as readonly string[]).includes(who) && readBar(shop.town?.bar).best?.includes(who as Drinker);
  const born = BIRTHDAYS[who];
  const keeps = shopOfKeeper(who);
  const kinds = new Map<string, number>();
  for (const { memo } of mine) { const k = memo.form?.demo ? undefined : memo.form?.template; if (k) kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  const most = [...kinds].sort((a, b) => b[1] - a[1])[0];
  const label = most && (strings.ui.templates as unknown as Record<string, string>)[most[0]];
  const friends = STAFF.includes(who) ? STAFF.filter((o) => o !== who).map((o) => ({ o, bond: shop.bonds?.[pairOf(who, o as Staffer)] ?? 1 })).filter((f) => f.bond > 1).sort((a, b) => b.bond - a.bond) : [];
  const facts = [
    keeps ? fill(C.keeps, { shop: strings.ui.shelf.shops[keeps] }) : C.atHome,
    mine.length ? fill(C.works, { n: String(mine.length), day: mine[mine.length - 1].memo.date }) : C.noWorks,
    label && most[1] > 1 ? fill(C.most, { kind: label, n: String(most[1]) }) : '',
    born ? fill(C.born, { day: date(...born) }) : '',
    (DRINKERS as readonly string[]).includes(who) ? (found ? fill(C.drink, { drink: strings.ui.drinks.names[bestOf(who as Drinker)] }) : C.drinkUnknown) : '',
    ...friends.map((f) => fill(f.bond >= 3 ? C.friends : C.close, { name: strings.actors[f.o] })),
  ].filter(Boolean);
  // A question a day (plan-2.1.md K185); the four who are neighbours too have theirs on the neighbours' pages.
  const talk = (() => {
    const own = (C.asks as Partial<Record<string, { q: readonly string[]; a: readonly string[] }>>)[who];
    if (!own) return null;
    const n = desk.asked[who]?.length ?? 0;
    const next = n >= QUESTIONS ? null : askedToday(desk.asked, localDay(new Date())) ? el('p.hint', {}, C.askTomorrow)
      : el('button', { type: 'button', onclick: async () => { if (await api.changeDesk({ do: 'askStaff', who })) void showCrewBook(api, who); } }, fill(strings.ui.folk.ask, { q: own.q[n] }));
    return el('div.folk-talk', {}, el('h4', {}, strings.ui.folk.talk), ...own.q.slice(0, n).flatMap((words, i) => [el('p.folk-q', {}, words), el('p.folk-a', {}, own.a[i])]), next);
  })();
  const tabs = here.map((a) => el('button.crew-tab', { type: 'button', 'aria-pressed': String(a === who), onclick: () => void showCrewBook(api, a) }, portraitEl(a), el('span', {}, strings.actors[a])));
  replaceOpen(el('div.card.paper.crew-book', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), el('div.crew-tabs', { role: 'group', 'aria-label': C.title }, ...tabs),
    el('div.card-scroll', {}, el('h3', {}, strings.actors[who]), el('ul.week-list', {}, ...facts.map((f) => el('li', {}, f))), talk,
      works.length ? el('section', {}, el('h4', {}, C.lately), el('ul.week-list', {}, ...works.slice(0, 12).map((w, i) => el('li', {}, workIconEl(w.icon), el('button.link', { type: 'button', onclick: () => void showPeek(api, works, i, () => void showCrewBook(api, who)) }, w.title), el('span.hint', {}, ` ${w.date}`))))) : null)));
  tabs[here.indexOf(who)]?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
