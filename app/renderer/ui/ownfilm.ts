import type { Desk } from '../../shared/desk';
import { BACKS, PLAYERS, SHOT_MS, type Shot } from '../../shared/films';
import { gifOf } from '../../shared/gif';
import { fill, strings } from '../../shared/i18n';
import { filmOf, MOVES, OWN_ACTS_MOST, OWN_NAME, OWN_SHOTS_MOST, OWN_WORDS, readOwnFilm, type OwnFilm, type OwnShot } from '../../shared/ownfilm';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { FILM, paintShot } from '../game/filmpaint';
import { filmScreen } from './cinema';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const O = strings.ui.ownFilm;
const [GIF_FRAMES, GIF_CARD] = [16, 220];

/** The film as a picture that moves: three times the size, a few pictures to a shot. */
function gifFilm(film: OwnFilm): string {
  const { shots, words } = filmOf(film);
  const small = el('canvas', { width: FILM.w, height: FILM.h }) as HTMLCanvasElement;
  const big = el('canvas', { width: FILM.w * 2, height: FILM.h * 2 }) as HTMLCanvasElement;
  const g = big.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  const frames: { data: Uint8ClampedArray; hold: number }[] = [];
  const take = (shot: Shot, k: number, hold: number) => {
    paintShot(small.getContext('2d')!, shot, k, k * SHOT_MS, 'card' in shot ? false : true);
    g.drawImage(small, 0, 0, big.width, big.height);
    if ('card' in shot) {
      g.fillStyle = '#f6edd6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const text = words[shot.card] ?? '';
      let size = 24;
      do g.font = `${size--}px "Microsoft YaHei", "Segoe UI", sans-serif`; while (size > 10 && g.measureText(text).width > big.width - 60);
      g.fillText(text, big.width / 2, big.height / 2);
    }
    frames.push({ data: g.getImageData(0, 0, big.width, big.height).data, hold });
  };
  for (const s of shots) { if ('card' in s) take(s, 0, GIF_CARD); else for (let i = 0; i < GIF_FRAMES; i++) take(s, i / (GIF_FRAMES - 1), 20); }
  const bytes = gifOf(big.width, big.height, frames);
  let out = '';
  for (let i = 0; i < bytes.length; i += 32_768) out += String.fromCharCode(...bytes.subarray(i, i + 32_768));
  return `data:image/gif;base64,${btoa(out)}`;
}

/** A silent film of one's own (plan-2.1.md K378): shot after shot, words or a place with somebody in it. */
export async function showOwnFilm(api: LamplightApi) {
  let all: OwnFilm[] = (await api.desk()).ownFilms;
  let id: string | undefined;
  let shots: OwnShot[] = [];
  const said = el('p.hint', { role: 'status' }, O.about);
  const picks = el('div.kind-chips', { role: 'group', 'aria-label': O.mine });
  const name = el('input', { type: 'text', maxlength: OWN_NAME, placeholder: O.name, 'aria-label': O.name }) as HTMLInputElement;
  const list = el('ol.own-shots');
  const stage = el('div');
  const now = (): Omit<OwnFilm, 'id'> | null => readOwnFilm({ name: name.value.trim() || O.untitled, shots });
  const set = (f: OwnFilm | null) => { id = f?.id; name.value = f?.name ?? ''; shots = f ? structuredClone(f.shots) : structuredClone(O.first as OwnShot[]); stage.replaceChildren(); draw(); };
  const select = <T extends string>(label: string, ids: readonly T[], words: Record<T, string>, value: T | '', on: (v: T) => void, none?: string) => el('select', { 'aria-label': label, onchange: (e: Event) => { on((e.target as HTMLSelectElement).value as T); draw(); } }, none ? el('option', { value: '', selected: !value }, none) : null, ...ids.map((x) => el('option', { value: x, selected: x === value }, words[x])));
  const shotRow = (s: OwnShot, i: number) => {
    const move = (by: number) => { [shots[i], shots[i + by]] = [shots[i + by], shots[i]]; draw(); };
    const inside = 'text' in s ? [el('input', { type: 'text', maxlength: OWN_WORDS, value: s.text, placeholder: O.words, 'aria-label': fill(O.wordsOf, { n: String(i + 1) }), oninput: (e: Event) => { s.text = (e.target as HTMLInputElement).value; } })] : [
      el('div.own-shot-line', {}, select(O.back, BACKS, O.backs, s.back, (v) => { s.back = v; }), select(O.sky, ['day', 'night'] as const, O.skies, s.night ? 'night' : 'day', (v) => { if (v === 'night') s.night = true; else delete s.night; }), select(O.falls, ['rain', 'snow'] as const, O.fallsOf, s.falls ?? '', (v) => { if (v) s.falls = v; else delete s.falls; }, O.dry)),
      ...s.acts.map((a, j) => el('div.own-shot-line', {}, select(O.who, PLAYERS, O.players, a.who, (v) => { a.who = v; }), select(O.does, MOVES, O.moves, a.move, (v) => { a.move = v; }), el('button.link', { type: 'button', 'aria-label': fill(O.dropWho, { who: O.players[a.who] }), onclick: () => { s.acts.splice(j, 1); draw(); } }, '\u00D7'))),
      s.acts.length < OWN_ACTS_MOST ? el('button.link', { type: 'button', onclick: () => { s.acts.push({ who: 'man', move: 'over' }); draw(); } }, O.more) : null];
    return el('li', {}, el('div', {}, ...inside), el('span', {}, el('button.link', { type: 'button', disabled: !i, 'aria-label': fill(O.earlier, { n: String(i + 1) }), onclick: () => move(-1) }, '\u2191'), el('button.link', { type: 'button', disabled: i === shots.length - 1, 'aria-label': fill(O.later, { n: String(i + 1) }), onclick: () => move(1) }, '\u2193'), el('button.link', { type: 'button', 'aria-label': fill(O.drop, { n: String(i + 1) }), onclick: () => { shots.splice(i, 1); draw(); } }, '\u00D7')));
  };
  const draw = () => {
    picks.replaceChildren(el('button.kind-chip', { type: 'button', 'aria-pressed': String(!id), onclick: () => set(null) }, O.fresh), ...all.map((f) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(f.id === id), onclick: () => set(f) }, f.name)));
    list.replaceChildren(...shots.map(shotRow));
    add.forEach((b) => { b.disabled = shots.length >= OWN_SHOTS_MOST; });
    drop.hidden = !id;
  };
  const add = [el('button', { type: 'button', onclick: () => { shots.push({ text: '' }); draw(); list.querySelector<HTMLInputElement>('li:last-child input')?.focus(); } }, O.addWords), el('button', { type: 'button', onclick: () => { shots.push({ back: 'street', acts: [{ who: 'man', move: 'over' }] }); draw(); } }, O.addShot)] as HTMLButtonElement[];
  const drop = el('button.link', { type: 'button', onclick: async () => { const desk: Desk | null = await api.changeDesk({ do: 'dropFilm', id: id! }); if (desk) { all = desk.ownFilms; set(null); } } }, O.away);
  const play = () => { const f = now(); if (!f) return void (said.textContent = O.none); const { shots: s, words } = filmOf(f); sfx('click'); stage.replaceChildren(filmScreen(s, words, () => stage.replaceChildren(el('div.film-screen.film-end', {}, el('div.film-words', {}, strings.ui.films.end))))); stage.scrollIntoView({ block: 'nearest' }); };
  const keep = async () => {
    const film = now();
    const desk: Desk | null = film ? await api.changeDesk({ do: 'keepFilm', film, ...(id ? { id } : {}) }) : null;
    if (!desk) return void (said.textContent = film ? O.full : O.none);
    all = desk.ownFilms;
    id ??= all.at(-1)!.id;
    name.value = film!.name;
    said.textContent = O.kept;
    draw();
  };
  const save = async () => { const f = now(); if (!f) return void (said.textContent = O.none); said.textContent = O.making; await new Promise((r) => setTimeout(r, 60)); said.textContent = await api.exportPicture(gifFilm({ id: '', ...f }), f.name) ? strings.ui.picture.saved : ''; };
  set(null);
  replaceOpen(el('div.card.paper.film-card', { role: 'dialog', 'aria-label': O.title }, closeButton(), el('div.card-title', {}, O.title), said, el('div.card-scroll', {}, picks, stage, name, list, el('div.actions', {}, ...add)), el('div.actions', {}, drop, el('button', { type: 'button', onclick: () => void save() }, O.gif), el('button', { type: 'button', onclick: () => void keep() }, O.keep), el('button.default', { type: 'button', onclick: play }, O.play))));
  name.focus();
}
