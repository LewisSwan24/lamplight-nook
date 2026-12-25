import { FILM_IDS, FILMS, filmMs, onTonight, shotAt, type FilmId, type Shot } from '../../shared/films';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { FILM, paintShot } from '../game/filmpaint';
import { sfx } from '../audio/sound';
import { filmOf, type OwnFilm } from '../../shared/ownfilm';
import { showOwnFilm } from './ownfilm';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const F = strings.ui.films;
/** Every so often a picture, rather than a smooth one: it is an old projector. */
const FRAME_MS = 70;
type Said = { who: string; text: string };
const nameOf = (who: string) => (strings.guests as Record<string, string>)[who] ?? (strings.actors as Record<string, string>)[who] ?? who;

/** A film on a screen of its own (plan-2.1.md K377), its words laid over it as text; `over` once it has run to its end. */
export function filmScreen(shots: readonly Shot[], words: readonly string[], over: () => void): HTMLElement {
  const canvas = el('canvas.film-picture', { width: FILM.w, height: FILM.h, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const card = el('div.film-words', { 'aria-live': 'polite' });
  const screen = el('div.film-screen', {}, canvas, card);
  const calm = document.body.classList.contains('reduce-motion');
  const began = performance.now();
  let on: Shot | null = null;
  const tick = () => {
    // Not in the page any more: nobody is watching.
    if (on && !screen.isConnected) return;
    const now = performance.now();
    const at = shotAt(shots, now - began);
    if (!at) return void over();
    if (at.shot !== on) { on = at.shot; card.textContent = 'card' in on ? words[on.card] ?? '' : ''; }
    paintShot(g, at.shot, calm ? 0.5 : at.k, now, !calm);
    setTimeout(tick, calm ? 400 : FRAME_MS);
  };
  tick();
  return screen;
}

/** An evening at the picture show (plan-2.1.md K377): what is on this week, then a word from the benches, and the ones seen before. */
export async function showCinema(api: LamplightApi, opened: string, today: string) {
  let { films, ownFilms } = await api.desk();
  const tonight = onTonight(opened, today);
  const body = el('div.film-body');
  const show = (id: FilmId) => {
    sfx('click');
    const film = F.list[id];
    body.replaceChildren(filmScreen(FILMS[id], film.cards, async () => {
      const desk = await api.changeDesk({ do: 'sawFilm', id });
      if (desk) films = desk.films;
      if (body.isConnected) after(id);
    }), el('p.hint', {}, fill(F.now, { name: film.name })));
  };
  /** One of your own (plan-2.1.md K378), on the big screen. */
  const showOwn = (f: OwnFilm) => {
    const { shots, words } = filmOf(f);
    sfx('click');
    body.replaceChildren(filmScreen(shots, words, () => { if (body.isConnected) body.replaceChildren(el('div.film-screen.film-end', {}, el('div.film-words', {}, F.end)), el('p', {}, F.clap), el('div.actions', {}, el('button', { type: 'button', onclick: lobby }, F.back), el('button.default', { type: 'button', onclick: () => showOwn(f) }, F.again))); }), el('p.hint', {}, fill(F.now, { name: f.name })));
  };
  const after = (id: FilmId) => body.replaceChildren(el('div.film-screen.film-end', {}, el('div.film-words', {}, F.end)),
    ...(F.list[id].after as Said[]).map((s) => el('p', {}, fill(strings.ui.stories.line, { who: nameOf(s.who), text: s.text }))), el('div.actions', {}, el('button', { type: 'button', onclick: lobby }, F.back), el('button.default', { type: 'button', onclick: () => show(id) }, F.again)));
  const lobby = () => {
    const seen = FILM_IDS.filter((id) => films[id] && id !== tonight);
    body.replaceChildren(el('div.film-bill', {}, el('div.hint', {}, F.week), el('b', {}, fill(F.title, { name: F.list[tonight].name })), el('div', {}, F.list[tonight].about), el('div.hint', {}, fill(F.long, { s: String(Math.round(filmMs(FILMS[tonight]) / 1000)) }))),
      el('div.actions', {}, el('button.default', { type: 'button', onclick: () => show(tonight) }, films[tonight] ? F.again : F.start)),
      ...(seen.length ? [el('h4', {}, F.before), el('div.kind-chips', {}, ...seen.map((id) => el('button.kind-chip', { type: 'button', onclick: () => show(id) }, F.list[id].name)))] : []),
      el('h4', {}, strings.ui.ownFilm.mine), el('div.kind-chips', {}, ...ownFilms.map((f) => el('button.kind-chip', { type: 'button', onclick: () => showOwn(f) }, f.name)), el('button.kind-chip', { type: 'button', onclick: () => void showOwnFilm(api) }, strings.ui.ownFilm.title)),
      el('p.hint', {}, fill(F.count, { n: String(FILM_IDS.filter((id) => films[id]).length), all: String(FILM_IDS.length) })));
  };
  lobby();
  replaceOpen(el('div.card.paper.film-card', { role: 'dialog', 'aria-label': F.place }, closeButton(), el('div.card-title', {}, F.place), body));
  body.querySelector<HTMLButtonElement>('button.default')?.focus();
}
