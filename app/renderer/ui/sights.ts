import type { Sights } from '../../shared/sights';
import { SHOWERS, WISH_CHARS, type Shower } from '../../shared/sights';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi, ShopState } from '../../shared/types';
import { CONSTELLATION_IDS, seasonFor } from '../../shared/constellations';
import { nextMoon, phaseOf } from '../../shared/moon';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const S = strings.ui.sights;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** A wish on a falling star (plan-2.1.md K161). It can go unsaid. */
export function showWish(api: LamplightApi) {
  const words = el('input', { type: 'text', maxlength: WISH_CHARS, required: true, placeholder: S.wish, 'aria-label': S.wish }) as HTMLInputElement;
  const form = el('form.riddle-form', {}, words, el('button.default', { type: 'submit' }, S.wished));
  form.addEventListener('submit', async (e) => { e.preventDefault(); if (await api.changeDesk({ do: 'sight', wish: words.value })) sfx('success'); closePanel(); });
  replaceOpen(el('div.card.paper.wish-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.star), form, el('div.actions', {}, el('button.link', { type: 'button', onclick: () => closePanel() }, S.quietly))));
  words.focus();
}

const moonDay = (what: 'full' | 'new') => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric' }).format(nextMoon(Date.now(), what));

/** What has been seen by the river, and when to look for the rest (plan-2.1.md K161, K162). */
export async function showSights(api: LamplightApi, go: () => void) {
  const [{ sights }, { town }]: [{ sights: Sights }, ShopState] = await Promise.all([api.desk(), api.shopState()]);
  // One found with the telescope in the belfry is known here too (plan-2.1.md K189).
  const known = CONSTELLATION_IDS.filter((id) => sights.stars.includes(id) || (town?.stars as { id: string }[] | undefined)?.some((s) => s.id === id));
  const part = (title: string, when: string, ...body: (Node | null)[]) => el('section', {}, el('h4', {}, title), el('p.hint', {}, when), ...body);
  replaceOpen(el('div.card.paper.sights-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('div.card-scroll', {},
    part(S.moon, S.moonWhen, el('p', {}, fill(S.moonNow, { phase: S.phases[phaseOf(Date.now())], full: moonDay('full'), new: moonDay('new') }))),
    part(fill(S.figuresTitle, { n: String(known.length), all: String(CONSTELLATION_IDS.length) }), S.figuresWhen, el('ul.week-list', {}, ...CONSTELLATION_IDS.map((id) => el('li', {}, known.includes(id) ? el('strong', {}, S.figures[id].name) : S.unseen, el('span.hint', {}, ` ${known.includes(id) ? S.figures[id].note : S.seasons[seasonFor(id)]}`))))),
    part(S.showersTitle, S.showersWhen, el('ul.week-list', {}, ...(Object.keys(SHOWERS) as Shower[]).map((s) => el('li', {}, S.showers[s], el('span.hint', {}, ` ${new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, SHOWERS[s][0] - 1, SHOWERS[s][1])))}`))))),
    part(S.stars, S.starsWhen, sights.wishes.length ? el('ul.week-list', {}, ...[...sights.wishes].reverse().map((w) => el('li', {}, el('span.hint', {}, dayName(w.day)), ` ${w.words}`))) : null),
    part(S.flies, S.fliesWhen, sights.flies ? el('p', {}, fill(S.fliesSeen, { n: String(sights.flies) })) : null),
    part(S.rainbows, S.rainbowsWhen, sights.rainbows.length ? el('p', {}, fill(S.rainbowsSeen, { n: String(sights.rainbows.length), day: dayName(sights.rainbows[sights.rainbows.length - 1]) })) : null)),
  el('div.actions', {}, el('button.default', { type: 'button', onclick: () => { closePanel(); go(); } }, S.go))));
}
