import { bandLook } from '../../shared/bandstand';
import { chronicle } from '../../shared/chronicle';
import type { Desk } from '../../shared/desk';
import { inTurn, issue, mondayOf, plus, type Issue } from '../../shared/gazette';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi, ShopState } from '../../shared/types';
import type { GuestId } from '../../shared/types';
import { entryName } from './chronicle';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { toldChapter } from './story';

const G = strings.ui.gazette;
const WORKS = 8;
const TOWN = 10;
const dayName = (day: string, more: Intl.DateTimeFormatOptions = {}) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC', ...more }).format(new Date(`${day}T00:00:00Z`));
const whoIs = (id: string) => (strings.guests as Record<string, string>)[id] ?? (strings.actors as Record<string, string>)[id] ?? '';

/** The first thing on the page: a chapter of the street's story, a festival, what the shop made, or, in a quiet week, whatever there was. */
function headline(i: Issue): { title: string; text: string } {
  if (i.chapter) return { title: toldChapter(i.chapter.part, i.chapter.who, i.chapter.n).title, text: fill(G.chapter, { who: whoIs(i.chapter.who), part: strings.ui.chronicle.parts[i.chapter.part], n: String(i.chapter.n) }) };
  if (i.holiday) return { title: fill(G.holidayTitle, { name: strings.ui.chronicle.holidays[i.holiday] }), text: G.holidayText };
  if (i.works.length > 1) return { title: fill(G.worksTitle, { n: String(i.works.length) }), text: fill(G.worksText, { title: i.works[0].title }) };
  return inTurn(G.quiet, i.monday)[0];
}
function townLine(x: Issue['town'][number]): string {
  const { part, entry } = x;
  if (part === 'stories' || part === 'staff') return fill(G.told, { who: whoIs(entry.who!), title: toldChapter(part, entry.who!, entry.n!).title });
  if (part === 'guestbook') return fill(G.guestbook, { who: whoIs(entry.who!) });
  if (part === 'concerts') return G.concertHeard;
  if (part === 'club') return entry.who ? fill(strings.ui.chronicle.clubNight, { book: entry.who }) : strings.ui.chronicle.clubNightAny;
  return fill(G.first, { part: strings.ui.chronicle.parts[part], name: entryName(part, entry) });
}

export function gazettePage(i: Issue): string {
  const head = headline(i);
  const list = (title: string, lines: string[]) => (lines.length ? `<section><h2>${safe(title)}</h2><ul>${lines.map((l) => `<li>${safe(l)}</li>`).join('')}</ul></section>` : '');
  const coming = i.coming.map((c) => `${dayName(c.day, { weekday: 'short' })} ${c.holiday ? fill(G.comingHoliday, { name: strings.ui.chronicle.holidays[c.holiday] }) : c.birthday ? fill(G.comingBirthday, { who: strings.guests[c.birthday as GuestId] }) : c.moon ? G.comingMoon : G.comingConcert}`);
  const riddles = strings.ui.riddles.list;
  const [now] = inTurn(riddles, i.monday);
  const [before] = inTurn(riddles, plus(i.monday, -7));
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(G.title)}</title><style>
@page { size: A4; margin: 14mm; }
body { margin: 0; padding: 18px 22px; background: #f6efdd; color: #2b2118; font: 15px/1.6 Georgia, "Songti SC", SimSun, serif; }
header { text-align: center; border-bottom: 3px double #2b2118; padding: 0 0 8px; margin: 0 0 12px; }
header h1 { margin: 0; font-size: 38px; letter-spacing: 0.12em; }
header p { margin: 4px 0 0; font-size: 13px; }
.lead { border-bottom: 1px solid #2b2118; padding: 0 0 10px; margin: 0 0 12px; }
.lead h2 { margin: 0 0 4px; font-size: 25px; line-height: 1.3; }
.lead p { margin: 0; }
main { columns: 2 230px; column-gap: 26px; column-rule: 1px solid rgba(43, 33, 24, 0.35); }
section { break-inside: avoid; margin: 0 0 14px; }
section h2 { margin: 0 0 4px; font-size: 16px; border-bottom: 1px solid rgba(43, 33, 24, 0.4); }
ul { margin: 0; padding: 0; list-style: none; }
li { margin: 0 0 5px; }
.ads li { border: 1px solid rgba(43, 33, 24, 0.45); padding: 5px 8px; }
footer { margin: 10px 0 0; border-top: 1px solid #2b2118; padding: 6px 0 0; font-size: 12px; text-align: center; }
@media print { body { background: #fff; padding: 0; } }
</style><header><h1>${safe(G.title)}</h1><p>${safe(fill(G.number, { n: String(i.n), from: dayName(i.monday, { year: 'numeric' }), to: dayName(plus(i.monday, 6)) }))}</p></header>
<div class="lead"><h2>${safe(head.title)}</h2><p>${safe(head.text)}</p></div>
<main>${list(G.shop, [...i.works.slice(0, WORKS).map((w) => `${dayName(w.date)} ${w.title}`), ...(i.works.length > WORKS ? [fill(G.moreWorks, { n: String(i.works.length - WORKS) })] : [])])}${list(G.town, i.town.slice(0, TOWN).map(townLine))}${list(G.coming, coming)}${list(G.ads, inTurn(G.adList, i.monday, 4)).replace('<section>', '<section class="ads">')}${list(G.riddle, [now.q, fill(G.answer, { text: before.a[0] })])}${list(G.correction, inTurn(G.corrections, i.monday))}</main>
<footer>${safe(G.foot)}</footer></html>`;
}

const first = (shop: ShopState) => shop.works.reduce((d, w) => (w.date < d ? w.date : d), '9999-12-31');
/** The issue that came out last, by its Monday; null before the shop has been open for a whole week. */
export function latestIssue(shop: ShopState, today: string): string | null {
  const monday = plus(mondayOf(today), -7);
  return shop.works.length && plus(monday, 6) >= first(shop) ? monday : null;
}

/** The street's weekly paper (plan-2.1.md K334): this week's, and the ones before it as far back as the shop goes. */
export async function showGazette(api: LamplightApi, today: string, synced: (desk: Desk) => void, monday?: string) {
  const shop = await api.shopState();
  const last = latestIssue(shop, today);
  if (!last) return replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, G.title), el('p.hint', {}, G.none)));
  const at = monday ?? last;
  const i = issue(at, first(shop), { works: shop.works, record: chronicle({ shop, postcards: [] }), concerts: bandLook(shop.town?.band?.length ?? 0) === 'open' });
  if (at === last) { const desk = await api.changeDesk({ do: 'readGazette', monday: at }); if (desk) synced(desk); }
  const page = gazettePage(i);
  const said = el('span.hint', { role: 'status' });
  const go = (by: number) => void showGazette(api, today, synced, plus(at, by * 7));
  replaceOpen(el('div.card.paper.gazette-card', { role: 'dialog', 'aria-label': G.title }, closeButton(),
    el('div.peek-turn', {}, el('button.peek-step', { type: 'button', 'aria-label': G.before, disabled: plus(at, -1) < first(shop), onclick: () => go(-1) }, '\u2190'), el('b', {}, fill(G.issue, { n: String(i.n) })),
      el('button.peek-step', { type: 'button', 'aria-label': G.after, disabled: at >= last, onclick: () => go(1) }, '\u2192')),
    el('iframe.gazette-page', { title: G.title, sandbox: '', srcdoc: page }),
    el('div.actions', {}, said, el('button', { type: 'button', onclick: async () => { if (await api.printPage(page, `${G.title} ${at}`)) said.textContent = strings.ui.picture.saved; } }, strings.ui.labels.save))));
}
