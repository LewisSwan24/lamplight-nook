import { localDay } from '../../shared/localday';
import { AISLES, byAisle, BUY_CHARS, splitBuy, usual, type Aisle } from '../../shared/buying';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { fixLink } from './fix';
import { intoPurse } from './intopurse';
import { closeButton, replaceOpen } from './panels';

const B = strings.ui.buying;

/** What is to be bought (plan-2.1.md K364), aisle by aisle; the phone at home shows it too. */
export async function showBuying(api: LamplightApi, synced: (desk: Desk) => void, copy: (text: string) => void) {
  let buying = (await api.desk()).buying;
  const said = el('p.hint', { role: 'status' });
  const all = el('div.weekly-days');
  const often = el('div.kind-chips', { role: 'group', 'aria-label': B.often });
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); buying = desk.buying; draw(); } else said.textContent = B.full; return desk; };
  const draw = () => {
    const left = buying.list.filter((t) => !t.got).length;
    said.textContent = !buying.list.length ? B.about : left ? fill(B.left, { n: String(left) }) : B.all;
    home.hidden = !buying.list.some((t) => t.got);
    copyIt.disabled = !left;
    all.replaceChildren(...byAisle(buying).map((a) => el('section', {}, el('h4', {}, B.aisles[a.aisle]), el('ul.buy-list', {}, ...a.list.map((t) => {
      const tick = el('input', { type: 'checkbox', checked: !!t.got, onchange: () => { sfx('click'); void change({ do: 'gotBuy', id: t.id, got: tick.checked }); } }) as HTMLInputElement;
      const where = el('select', { 'aria-label': fill(B.where, { text: t.text }), onchange: () => void change({ do: 'moveBuy', id: t.id, aisle: where.value as Aisle }) }, ...AISLES.map((x) => el('option', { value: x, selected: x === t.aisle }, B.aisles[x]))) as HTMLSelectElement;
      return el(t.got ? 'li.done' : 'li', {}, el('label.toggle', {}, tick, t.text), where, fixLink(t.text, () => [{ key: 'text', label: B.add, value: t.text, max: BUY_CHARS }], (patch) => change({ do: 'putRight', of: 'buying', id: t.id, patch })), el('button.link', { type: 'button', 'aria-label': fill(B.away, { text: t.text }), onclick: () => void change({ do: 'dropBuy', id: t.id }) }, '\u00D7'));
    })))));
    const more = usual(buying);
    often.replaceChildren(...(more.length ? [el('span.hint', {}, B.often), ...more.map((w) => el('button.kind-chip', { type: 'button', onclick: () => void change({ do: 'addBuy', texts: [w] }) }, `+ ${w}`))] : []));
  };
  const text = el('textarea', { rows: 2, maxlength: BUY_CHARS * 60, placeholder: B.hint, 'aria-label': B.add, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); void add(); } } }) as HTMLTextAreaElement;
  const add = async () => { const texts = splitBuy(text.value); if (texts.length && await change({ do: 'addBuy', texts })) text.value = ''; text.focus(); };
  const home = el('button', { type: 'button', onclick: () => { const got = buying.list.filter((t) => t.got).map((t) => t.text).join(strings.app.listSeparator); void change({ do: 'putAway' }).then((d) => { if (!d) return; sfx('success'); spent.replaceChildren(intoPurse(api, localDay(new Date()), { sum: 0, kind: 'food', note: got, label: strings.ui.intoPurse.bought })); }); } }, B.home);
  const spent = el('div');
  const copyIt = el('button', { type: 'button', onclick: () => { copy(byAisle(buying).map((a) => `${B.aisles[a.aisle]}\n${a.list.filter((t) => !t.got).map((t) => `- ${t.text}`).join('\n')}`).filter((s) => s.includes('- ')).join('\n\n')); said.textContent = strings.ui.askWork.copied; } }, B.copy) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), said, spent, text, often, el('div.card-scroll', {}, all), el('div.actions', {}, home, copyIt, el('button.default', { type: 'button', onclick: () => void add() }, B.add))));
  text.focus();
}
