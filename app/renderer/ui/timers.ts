import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { clockWords, onWatch, watchWords, type Watch, minutesOk, TIMER_CHARS, TIMER_MOST, timersInOrder, type Timer } from '../../shared/timers';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.timers;

/** The timers (plan-2.1.md K85): each going down where it stands, a minute more or off with a click, and new ones by name or from a few usual ones. */
export async function showTimers(api: LamplightApi, changed: (desk: Desk) => void) {
  const list = el('ul.decks');
  const said = el('p.hint', { role: 'status' });
  let left: { t: Timer; words: HTMLElement; bar: HTMLElement }[] = [];
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    said.textContent = next ? '' : T.full;
    if (next) { changed(next); draw(next); }
    return next;
  };
  const tick = () => { for (const { t, words, bar } of left) { const ms = t.until - Date.now(); words.textContent = clockWords(ms); bar.style.width = `${Math.max(0, Math.min(100, (ms / (t.minutes * 60_000)) * 100))}%`; } };
  const draw = (desk: Desk) => {
    left = timersInOrder(desk.timers).map((t) => ({ t, words: el('b.timer-left'), bar: el('i') }));
    list.replaceChildren(...(left.length ? left.map(({ t, words, bar }) => el('li.deck.timer', {}, words,
      el('div', {}, el('span', {}, t.name || T.plain), el('div.focus-goal-line', { 'aria-hidden': 'true' }, bar)),
      el('button.link', { type: 'button', onclick: () => void change({ do: 'moreTimer', id: t.id }) }, T.more),
      el('button.link', { type: 'button', onclick: () => void change({ do: 'dropTimer', id: t.id }) }, T.stop))) : [el('li.hint', {}, T.none)]));
    tick();
    drawWatch(desk.watch);
  };
  // The stopwatch (plan-2.1.md K121): it runs on while the card is shut.
  let watch: Watch = { from: 0, was: 0, laps: [] };
  const time = el('b.watch-time', { role: 'timer' });
  const laps = el('ol.watch-laps');
  const keys = el('div.pick-row');
  const drawWatch = (w: Watch) => {
    watch = w;
    const press = (p: 'go' | 'stop' | 'lap' | 'clear', words: string) => el('button', { type: 'button', onclick: async () => { const next = await change({ do: 'watch', press: p }); if (next) keys.querySelector('button')?.focus(); } }, words);
    keys.replaceChildren(...(w.from ? [press('stop', T.watch.stop), press('lap', T.watch.lap)] : [press('go', w.was ? T.watch.on : T.watch.go), ...(w.was ? [press('clear', T.watch.clear)] : [])]));
    // The latest lap on top, with how long it took by itself.
    laps.replaceChildren(...w.laps.map((l, i) => el('li', { value: i + 1 }, el('span', {}, watchWords(l - (w.laps[i - 1] ?? 0))), el('span.hint', {}, watchWords(l)))).reverse());
    time.textContent = watchWords(onWatch(w, Date.now()));
  };
  const start = (name: string, minutes: number) => change({ do: 'startTimer', name, minutes });
  const name = el('input', { type: 'text', maxlength: TIMER_CHARS, placeholder: T.name, 'aria-label': T.name }) as HTMLInputElement;
  const minutes = el('input', { type: 'number', min: 0.5, max: TIMER_MOST, step: 0.5, value: 5, 'aria-label': T.minutes, required: true }) as HTMLInputElement;
  const form = el('form.key-form', {}, name, minutes, el('span', {}, T.minutes), el('button.default', { type: 'submit' }, T.start));
  form.addEventListener('submit', async (e) => { e.preventDefault(); if (minutesOk(minutes.valueAsNumber) && await start(name.value, minutes.valueAsNumber)) name.value = ''; });
  draw(await api.desk());
  const card = el('div.card.paper.timers-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), list,
    el('div.kind-chips', { role: 'group', 'aria-label': T.usual }, ...T.presets.map((p) => el('button.kind-chip', { type: 'button', onclick: () => void start(p.name, p.minutes) }, fill(T.preset, { name: p.name, n: String(p.minutes) })))), form, said,
    el('h4', {}, T.watch.title), time, keys, laps);
  replaceOpen(card);
  const hand = setInterval(() => { if (!time.isConnected) return clearInterval(hand); if (watch.from) time.textContent = watchWords(onWatch(watch, Date.now())); }, 100);
  const going = setInterval(() => { if (!card.isConnected) return clearInterval(going); tick(); }, 500);
  // One that rang, or was started in another window, while the card is open.
  const off = api.onDesk((desk) => { if (card.isConnected) draw(desk); else off(); });
}

/** The nearest timer in the corner over the shop, above the focus clock's. */
export function timerPill(open: () => void) {
  const words = el('span.focus-pill-time');
  const pill = el('button.focus-pill.timer-pill', { type: 'button', hidden: true, onclick: open }, words);
  document.querySelector('#ui')!.append(pill);
  return (list: readonly Timer[]) => {
    const [first] = timersInOrder(list);
    pill.hidden = !first;
    if (!first) return;
    const text = `${first.name || T.plain} ${clockWords(first.until - Date.now())}${list.length > 1 ? ` +${list.length - 1}` : ''}`;
    if (words.textContent !== text) words.textContent = text;
  };
}
