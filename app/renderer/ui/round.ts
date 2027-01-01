import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import { behind, byTheStreet, nextStop, ROUTE_CHARS, stopAt, STOPS_LEAST, STOPS_MOST, type Route } from '../../shared/route';
import { homeScene } from '../../shared/scenes';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { doorOf } from '../game/town';
import { el } from './dom';
import type { FinderThing } from './finder';
import { closeButton, closePanel, replaceOpen } from './panels';

const R = strings.ui.round;
const roomOf = (tool: string) => { const at = stopAt(tool); return at === 'home' ? homeScene() : at; };
const shopName = (tool: string) => { const room = roomOf(tool); return room ? strings.ui.town.shops[room] : ''; };
const doorX = (at: Parameters<Parameters<typeof byTheStreet>[1]>[0]) => doorOf(at === 'home' ? homeScene() : at).x;
/** How long the last word stays on the strip. */
const WORD_MS = 6000;

/**
 * Going the rounds (shared/route.ts): the strip at the foot of the window with where one is and the way on. Walking there
 * and opening the thing is the page's (main.ts). Whatever is left half way is kept, and goes on the same day.
 */
export class Rounds {
  /** To where a tool lives, and open it; `still` says whether that is still wanted. */
  callAt: (tool: string, still: () => boolean) => Promise<void> = async () => {};
  /** The player goes home from the last stop. */
  over: () => void = () => {};
  /** Something has to be answered or seen to first. */
  busy: () => boolean = () => false;
  /** On the way between two stops. */
  walking = false;
  private trip = 0;
  private on: { route: Route; at: number; names: ReadonlyMap<string, string> } | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private words = el('span', { role: 'status' });
  private next = el('button.default', { type: 'button', onclick: () => void this.goOn() }) as HTMLButtonElement;
  private rest = el('button.link', { type: 'button', onclick: () => this.stop() }, R.strip.rest) as HTMLButtonElement;
  private strip = el('div.round-strip', { role: 'group', 'aria-label': R.strip.label, hidden: true }, this.words, this.next, this.rest);

  constructor(private api: LamplightApi) {}

  /** Set out on a round, or on from where one was today. */
  async start(route: Route, from: number, names: ReadonlyMap<string, string>) {
    if (this.busy()) return;
    const at = nextStop(route, from);
    if (at === null) return;
    if (!this.strip.isConnected) document.querySelector('#ui')!.append(this.strip);
    this.on = { route, at, names };
    closePanel();
    await this.call();
  }

  private async call() {
    const { route, at, names } = this.on!;
    const trip = ++this.trip;
    const tool = route.stops[at];
    const said = { name: route.name, shop: shopName(tool), tool: names.get(tool) ?? tool, n: String(at + 1), all: String(route.stops.length) };
    clearTimeout(this.timer);
    this.words.textContent = fill(R.strip.walking, said);
    this.next.hidden = true;
    this.rest.hidden = false;
    this.strip.hidden = false;
    this.walking = true;
    const still = () => trip === this.trip && !this.busy();
    try {
      await this.callAt(tool, () => {
        if (!still()) return false;
        // Closing the thing brings the keyboard back to the way on.
        if (this.next.hidden) {
          this.words.textContent = fill(R.strip.here, said);
          this.next.textContent = nextStop(route, at + 1) === null ? R.strip.end : R.strip.next;
          this.next.hidden = false;
          this.rest.hidden = nextStop(route, at + 1) === null;
          this.next.focus({ preventScroll: true });
        }
        return true;
      });
    } finally {
      if (trip === this.trip) this.walking = false;
      // Something came up on the way that had to be seen to: the round waits where it was.
      if (trip === this.trip && this.next.hidden) this.stop();
    }
  }

  private async goOn() {
    if (!this.on || this.walking || this.busy()) return;
    const { route, at } = this.on;
    const desk = await this.api.changeDesk({ do: 'routeAt', id: route.id, at: at + 1 });
    const now = desk?.routes.find((r) => r.id === route.id);
    closePanel();
    const to = nextStop(route, at + 1);
    if (to !== null && now) {
      sfx('click');
      this.on = { ...this.on, route: now, at: to };
      return void this.call();
    }
    this.end(now ? fill(R.strip.done, { name: route.name, times: String(now.did.length) }) : '');
  }

  /** Enough for now: how far one is stays written down. */
  private stop() {
    if (!this.on) return;
    this.end(fill(R.strip.rested, { n: String(this.on.at + 1) }));
  }

  private end(word: string) {
    this.trip++;
    this.walking = false;
    this.on = null;
    this.next.hidden = this.rest.hidden = true;
    this.words.textContent = word;
    this.over();
    this.timer = setTimeout(() => { this.strip.hidden = true; }, word ? WORD_MS : 0);
  }

  /** For the acceptance scenarios. */
  state = () => (this.on ? { id: this.on.route.id, at: this.on.at, walking: this.walking } : null);
}

/** The rounds one has, and stringing together a new one. */
export async function showRounds(api: LamplightApi, rounds: Rounds, things: () => Promise<readonly FinderThing[]>) {
  const [desk, acts] = await Promise.all([api.desk(), things()]);
  const today = localDay(new Date());
  // Shop by shop, along the street from home.
  const order = byTheStreet(acts.filter((a) => stopAt(a.id) !== null).map((a) => a.id), doorX);
  const calls = order.map((id) => acts.find((a) => a.id === id)!);
  const names = new Map(calls.map((a) => [a.id, a.name]));
  const stopName = (tool: string) => fill(R.stop, { shop: shopName(tool), tool: names.get(tool) ?? tool });
  const known = (stops: readonly string[]) => stops.filter((s) => names.has(s));

  const list = el('ul.decks');
  const said = el('p.hint', { role: 'status' });
  const name = el('input', { type: 'text', maxlength: ROUTE_CHARS, required: true, placeholder: R.name, 'aria-label': R.name }) as HTMLInputElement;
  const find = el('input', { type: 'search', placeholder: R.find, 'aria-label': R.find }) as HTMLInputElement;
  const [picked, found] = [el('ol.round-stops', { 'aria-label': R.stops }), el('div.kind-chips.round-found')];
  const heading = el('h4', {}, R.add);
  let stops: string[] = [];
  let fixing: string | null = null;

  const move = (at: number, by: number) => {
    const [s] = stops.splice(at, 1);
    if (by) stops.splice(at + by, 0, s);
    drawStops();
    const rows = picked.querySelectorAll('li');
    (rows[at + by]?.querySelector<HTMLElement>(by < 0 ? '.up:not(:disabled)' : '.down:not(:disabled)') ?? rows[Math.min(at, rows.length - 1)]?.querySelector<HTMLElement>('button:not(:disabled)') ?? find).focus();
  };
  const drawStops = () => {
    picked.replaceChildren(...(stops.length ? stops.map((s, i) => {
      const button = (cls: string, sign: string, label: string, by: number, off = false) => el(`button.link.${cls}`, { type: 'button', disabled: off, title: label, 'aria-label': `${stopName(s)}: ${label}`, onclick: () => move(i, by) }, sign);
      return el('li', {}, el('span', {}, stopName(s)), button('up', '\u2191', R.up, -1, i === 0), button('down', '\u2193', R.down, 1, i === stops.length - 1), button('off', '\u00D7', R.off, 0));
    }) : [el('li.hint', {}, R.empty)]));
    sort.disabled = stops.length < 3;
    save.disabled = stops.length < STOPS_LEAST;
    drawFound();
  };
  const drawFound = () => {
    const typed = find.value.trim().toLowerCase();
    const fits = calls.filter((a) => !stops.includes(a.id) && (!typed || `${a.name} ${a.also ?? ''} ${shopName(a.id)}`.toLowerCase().includes(typed)));
    found.replaceChildren(...(stops.length >= STOPS_MOST ? [] : fits.length ? fits.map((a) => el('button.kind-chip', { type: 'button', onclick: () => { stops.push(a.id); find.value = ''; drawStops(); find.focus(); } }, stopName(a.id))) : [el('span.hint', {}, R.nothing)]));
  };
  const sort = el('button', { type: 'button', onclick: () => { stops = byTheStreet(stops, doorX); drawStops(); said.textContent = R.sorted; } }, R.sort) as HTMLButtonElement;
  const save = el('button.default', { type: 'submit' }, R.save) as HTMLButtonElement;
  const cancel = el('button', { type: 'button', hidden: true, onclick: () => edit(null) }, R.cancel) as HTMLButtonElement;
  const edit = (r: Route | null) => {
    fixing = r?.id ?? null;
    name.value = r?.name ?? '';
    stops = r ? known(r.stops) : [];
    heading.textContent = r ? R.fixing : R.add;
    cancel.hidden = !r;
    said.textContent = '';
    drawStops();
    if (r) name.focus();
  };
  find.addEventListener('input', drawFound);
  // Enter in the box takes the first one found, rather than saving a round half made.
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (find.value.trim()) found.querySelector<HTMLElement>('button')?.click(); } });

  const row = (r: Route) => {
    const at = nextStop(r, behind(r, today));
    const begun = behind(r, today) > 0 && at !== null;
    const did = r.did.includes(today) ? R.today : r.did.length ? fill(R.last, { n: String(r.did.length), day: r.did.at(-1)! }) : R.never;
    return el('li.deck', {}, el('div', {}, el('b', {}, r.name), el('span', {}, known(r.stops).map(stopName).join(' \u2192 ')), el('span.hint', {}, did)),
      el('button.link', { type: 'button', 'aria-label': fill(R.fixOne, { name: r.name }), onclick: () => edit(r) }, R.fix),
      el('button.link', { type: 'button', 'aria-label': fill(R.dropOne, { name: r.name }), onclick: async () => { const next = await api.changeDesk({ do: 'dropRoute', id: r.id }); if (next) { if (fixing === r.id) edit(null); draw(next); } } }, R.drop),
      begun ? el('button', { type: 'button', onclick: async () => { const next = await api.changeDesk({ do: 'routeAt', id: r.id, at: null }); void rounds.start(next?.routes.find((x) => x.id === r.id) ?? r, 0, names); } }, R.anew) : null,
      el('button.default', { type: 'button', disabled: at === null, onclick: () => void rounds.start(r, behind(r, today), names) }, begun ? fill(R.goOn, { n: String(at + 1) }) : R.go));
  };
  const draw = (d: Desk) => list.replaceChildren(...(d.routes.length ? d.routes.map(row) : [el('li.hint', {}, R.none)]));
  const form = el('form.round-form', {}, heading, name, picked, el('div.actions', {}, sort, cancel, save), find, found);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const next = await api.changeDesk({ do: 'saveRoute', ...(fixing ? { id: fixing } : {}), name: name.value, stops });
    if (!next) { said.textContent = R.full; return; }
    sfx('click');
    edit(null);
    draw(next);
    list.querySelector<HTMLElement>('li:last-child button.default')?.focus();
  });
  const starts = el('div.try-row', {}, el('span.hint', {}, R.start), ...R.starts.map((s) => el('button.try-chip', { type: 'button', onclick: () => { edit(null); name.value = s.name; stops = known(s.stops); drawStops(); name.focus(); } }, s.name)));
  draw(desk);
  drawStops();
  replaceOpen(el('div.card.paper.round-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), el('div.card-scroll', {}, list, starts, form), said));
}
