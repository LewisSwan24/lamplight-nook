import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import { feastReady, NEAR_TELLERS, nearReady, PARTS, type NearTales, type NearTeller } from '../../shared/neartales';
import type { GuestId, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { guestFigure, showFolk } from './folk';
import { closeButton, replaceOpen } from './panels';

const N = strings.ui.nearTales;
export const isNear = (who: GuestId): who is NearTeller => (NEAR_TELLERS as readonly string[]).includes(who);
const dayOf = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** One part read out, a paragraph at a time (plan-2.1.md K359). It counts as told once it has been heard to the end. */
function hear(title: string, who: readonly GuestId[], text: readonly string[], done: () => Promise<void>) {
  let n = 1;
  const lines = el('div.near-lines', { 'aria-live': 'polite' }, el('p', {}, text[0]));
  const next = el('button.default', { type: 'button', onclick: async () => {
    if (n < text.length) {
      const p = el('p', {}, text[n++]);
      lines.append(p);
      p.scrollIntoView({ block: 'nearest' });
      sfx('click');
      if (n === text.length) next.textContent = N.end;
      return;
    }
    (next as HTMLButtonElement).disabled = true;
    await done();
  } }, N.next);
  replaceOpen(el('div.card.paper.near-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, title), el('div.near-figures', {}, ...who.map((w) => guestFigure(w, who.length > 1 ? 3 : 6))), el('div.card-scroll', {}, lines), el('div.actions', {}, next)));
  next.focus();
}
export function hearNear(api: LamplightApi, who: NearTeller, tales: NearTales) {
  const n = tales.told[who]?.length ?? 0;
  const part = N.list[who][n];
  hear(part.title, [who], part.text, async () => { await api.changeDesk({ do: 'tellNear', who }); void showFolk(api, who); });
}
export function hearFeast(api: LamplightApi) {
  hear(N.feast.title, NEAR_TELLERS, N.feast.text, async () => { await api.changeDesk({ do: 'tellNear', who: 'feast' }); sfx('success'); void showFolk(api, 'organizer'); });
}
/** On a neighbour's page: what they have told so far, and the next part when it is their turn. */
export function nearPart(api: LamplightApi, who: NearTeller, desk: Desk, met: readonly string[], works: number): HTMLElement {
  const today = localDay(new Date());
  const t = desk.nearTales;
  const days = t.told[who] ?? [];
  const past = (title: string, day: string, text: readonly string[]) => el('details', {}, el('summary', {}, `${title} `, el('span.hint', {}, dayOf(day))), ...text.map((p) => el('p', {}, p)));
  return el('div.folk-talk', {}, el('h4', {}, fill(N.title, { n: String(days.length), all: String(PARTS) })), ...days.map((d, i) => past(N.list[who][i].title, d, N.list[who][i].text)),
    who === 'organizer' && t.feast ? past(N.feast.title, t.feast, N.feast.text) : null,
    who === 'organizer' && feastReady(t, today) ? el('button.default', { type: 'button', onclick: () => hearFeast(api) }, N.go)
      : nearReady(t, met, works, today) === who ? el('button.default', { type: 'button', onclick: () => hearNear(api, who, t) }, N.sit)
        : days.length < PARTS ? el('p.hint', {}, days.length ? N.later : N.first) : null);
}
/** For the card of today: who is waiting to say something, or the breakfast. */
export function nearWaiting(api: LamplightApi, desk: Desk, met: readonly string[], works: number): { text: string; go: () => void } | null {
  const today = localDay(new Date());
  if (feastReady(desk.nearTales, today)) return { text: N.feastWaits, go: () => hearFeast(api) };
  const who = nearReady(desk.nearTales, met, works, today);
  return who && { text: fill(N.waits, { who: strings.guests[who] }), go: () => hearNear(api, who, desk.nearTales) };
}
