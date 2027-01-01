import { fill, strings, wordsIn } from '../../shared/i18n';
import { stopsIn, type ShownIn } from '../../shared/showround';
import { sfx } from '../audio/sound';
import { el, layer } from './dom';
import { closePanel } from './panels';

const S = strings.ui.showRound;
/** How long the last word stays on the strip. */
const WORD_MS = 7000;
/** What a stop is called: the thing with what is in it, and the counter as its room calls it. */
const nameOf = (room: ShownIn, stop: string) => {
  const ui = wordsIn(room).ui;
  return stop === 'counter' ? ui.access.hotspotCounter : (ui.objects.names as Record<string, string>)[stop];
};

/**
 * Being shown round a shop (shared/showround.ts): the strip at the foot of the window with the offer, and then the thing one is at, a
 * button to open it and the way on. Who walks there and speaks is the page's (main.ts). Nothing opens that was not asked for.
 */
export class ShowRound {
  /** Over to a stop with the line about it. Gives back how to take the line away again, or null if nobody is there to say it. */
  point: (stop: string, line: string) => (() => void) | null = () => null;
  /** Open what is at a stop. */
  open: (stop: string) => void = () => {};
  /** Something has to be answered or seen to first. */
  busy: () => boolean = () => false;
  /** The offer has been answered, and is not made in that shop again. */
  answered: (room: ShownIn) => void = () => {};
  private on: { room: ShownIn; at: number } | null = null;
  private hush: (() => void) | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private words = el('span', { role: 'status' });
  private look = el('button', { type: 'button', onclick: () => this.on && !this.busy() && this.open(stopsIn(this.on.room)[this.on.at]) }) as HTMLButtonElement;
  private next = el('button.default', { type: 'button', onclick: () => this.goOn() }) as HTMLButtonElement;
  private rest = el('button.link', { type: 'button', onclick: () => this.stop() }) as HTMLButtonElement;
  private strip = el('div.show-strip', { role: 'group', 'aria-label': S.label, hidden: true }, this.words, this.look, this.next, this.rest);

  /** A first visit: asked once, and it waits at the foot of the window without taking the keyboard. */
  offer(room: ShownIn) {
    this.show(room, -1);
    this.words.textContent = fill(S.offer, { shop: strings.ui.town.shops[room] });
    this.look.hidden = true;
    this.next.textContent = S.take;
    this.rest.textContent = S.leave;
  }

  /** Shown round from the first thing. */
  start(room: ShownIn) {
    if (this.busy()) return;
    this.answered(room);
    this.show(room, 0);
    this.at();
  }

  private show(room: ShownIn, at: number) {
    if (!this.strip.isConnected) layer().append(this.strip);
    clearTimeout(this.timer);
    this.quiet();
    this.on = { room, at };
    this.strip.hidden = this.next.hidden = this.rest.hidden = false;
  }

  private at() {
    const { room, at } = this.on!;
    const stops = stopsIn(room);
    const stop = stops[at];
    const line = (S.says[room] as Record<string, string>)[stop];
    this.quiet();
    this.hush = this.point(stop, line);
    const where = fill(S.at, { n: String(at + 1), all: String(stops.length), name: nameOf(room, stop) });
    // With nobody there to say it, the strip does.
    this.words.textContent = this.hush ? where : `${where} ${line}`;
    const last = at === stops.length - 1;
    this.look.textContent = stop === 'counter' ? S.write : S.open;
    this.look.hidden = false;
    this.next.textContent = last ? S.end : S.next;
    this.rest.textContent = S.rest;
    this.rest.hidden = last;
    this.next.focus({ preventScroll: true });
  }

  private goOn() {
    if (!this.on || this.busy()) return;
    const { room, at } = this.on;
    if (at < 0) return this.start(room);
    closePanel();
    sfx('click');
    if (at + 1 === stopsIn(room).length) return this.stop();
    this.on.at = at + 1;
    this.at();
  }

  /** Seen enough, or would rather look alone. */
  private stop() {
    if (!this.on) return;
    this.answered(this.on.room);
    this.leave();
    this.strip.hidden = false;
    this.look.hidden = this.next.hidden = this.rest.hidden = true;
    this.words.textContent = S.done;
    this.timer = setTimeout(() => { this.strip.hidden = true; }, WORD_MS);
  }

  /** Out of the shop: nothing is left standing. An offer not answered is made again the next time. */
  leave() {
    clearTimeout(this.timer);
    this.quiet();
    this.on = null;
    this.strip.hidden = true;
  }

  private quiet() {
    this.hush?.();
    this.hush = null;
  }

  /** Nobody in the shop starts on something else meanwhile. */
  get showing() { return !!this.on && this.on.at >= 0; }
}
