import { FLOWERS, inSeason, seasonOfDay, type FlowerId } from '../../shared/flowers';
import { fill, strings } from '../../shared/i18n';
import { matches, type Order, type Stem } from '../../shared/orders';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

/**
 * The festival orders on Fern's worktable (plan-2.0.md J38): the eve's slips, each with whose it is and what is on it,
 * and those made up marked so. Choosing one, the flowers in season are buttons: each press adds a stem, "start again"
 * empties your hands, and "wrap it" only works once what is in hand is the slip's exactly.
 */
export type StemsText = (stems: Stem[]) => string;

export function showOrdersCard(at: { day: string; orders: Order[]; made: ReadonlySet<string> }, text: StemsText, wrap: (who: string) => Promise<boolean>) {
  const O = strings.ui.orders;
  const names = strings.ui.flowers.names as Record<string, string>;
  const guests = strings.guests as Record<string, string>;
  const made = new Set(at.made);
  const body = el('div.orders-body', {});
  const card = el('div.card.paper.orders-card', {}, closeButton(), el('div.card-scroll', {}, el('div.card-title', {}, O.title), el('p.orders-intro', {}, O.intro), body));

  const list = () => {
    body.replaceChildren(...at.orders.map((o) => el('div.order-slip', { 'data-who': o.who, ...(made.has(o.who) ? { 'data-made': 'true' } : {}) },
      el('span.order-text', {}, fill(O.slip, { who: guests[o.who], stems: text(o.stems) })),
      made.has(o.who) ? el('span.order-made', {}, O.made) : button('button.order-make', O.make, () => makeUp(o)))));
  };

  const makeUp = (o: Order) => {
    const picked: FlowerId[] = [];
    const hand = el('p.order-hand', { 'aria-live': 'polite' });
    const go = button('button.primary.order-wrap', O.wrap, async () => {
      go.disabled = true;
      if (await wrap(o.who)) made.add(o.who);
      list();
    });
    const redraw = () => {
      const counts = [...new Set(picked)].map((flower) => ({ flower, n: picked.filter((f) => f === flower).length }));
      hand.textContent = picked.length ? fill(O.picked, { stems: text(counts) }) : O.nothing;
      go.disabled = !matches(o, picked);
    };
    const season = seasonOfDay(at.day);
    const chips = FLOWERS.filter((f) => inSeason(f, season)).map((f) => button('button.order-flower', names[f.id], () => {
      picked.push(f.id);
      redraw();
    }, { 'data-flower': f.id }));
    body.replaceChildren(
      el('p.order-text', {}, fill(O.slip, { who: guests[o.who], stems: text(o.stems) })),
      el('div.order-flowers', { role: 'group' }, ...chips),
      hand,
      el('div.order-buttons', {}, button('button.order-again', O.again, () => {
        picked.length = 0;
        redraw();
      }), go),
    );
    redraw();
  };

  list();
  replaceOpen(card);
}

function button(tag: `button${string}`, label: string, onclick: () => void, attrs: Record<string, string> = {}): HTMLButtonElement {
  const b = el(tag, { type: 'button', ...attrs }, label) as HTMLButtonElement;
  b.onclick = onclick;
  return b;
}
