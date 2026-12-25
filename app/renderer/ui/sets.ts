import { blanksOf, fillBlanks, SET_SLIPS, SLIP_NAME_CHARS, slipsInOrder, type SavedSlip, type SlipSet } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { template } from '../../shared/templates';
import type { LamplightApi } from '../../shared/types';
import { formatUsd } from '../../shared/money';
import { el } from './dom';
import { fixLink } from './fix';
import { closeButton, closePanel, replaceOpen } from './panels';

const S = strings.ui.sets;
/** A slip that needs a folder, a photo or a file of its own cannot go in without being looked at. */
const alone = (s: SavedSlip) => { const spec = s.template && template(s.template); return !(spec && (spec.source || spec.photos)); };

/** Sets of saved slips (plan-2.1.md K82): made here, and handed in with their blanks filled in once for all. */
export async function showSets(api: LamplightApi, order: (slips: SavedSlip[]) => void) {
  const [desk, settings] = await Promise.all([api.desk(), api.getSettings()]);
  const again = () => void showSets(api, order);
  const slips = slipsInOrder(desk.slips).filter(alone);
  const inSet = (set: SlipSet) => set.slips.flatMap((id) => desk.slips.filter((s) => s.id === id && alone(s)));

  const filling = (set: SlipSet) => {
    const list = inSet(set);
    const values: Record<string, string> = {};
    const names = [...new Set(list.flatMap((s) => blanksOf(s.want)))];
    const form = el('form.set-fill', {},
      names.length ? el('p.hint', {}, S.fillOnce) : null,
      ...names.map((n) => { const box = el('input', { type: 'text', required: true, oninput: () => { values[n] = box.value; draw(); } }) as HTMLInputElement; return el('label.slip-blank', {}, el('span', {}, n), box); }));
    const shown = el('ol.set-wants');
    const draw = () => shown.replaceChildren(...list.map((s) => el('li', {}, el('b', {}, s.name), ' ', fillBlanks(s.want, values))));
    draw();
    form.append(shown, el('p.hint', {}, fill(settings.budgetUsd ? S.cost : S.count, { n: String(list.length), usd: formatUsd(settings.budgetUsd * list.length) })),
      el('div.actions', {}, el('button', { type: 'button', onclick: again }, strings.ui.peek.back), el('button.default', { type: 'submit' }, S.start)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      for (const s of list) void api.changeDesk({ do: 'useSlip', id: s.id });
      closePanel();
      order(list.map((s) => ({ ...s, want: fillBlanks(s.want, values) })));
    });
    replaceOpen(el('div.card.paper.sets-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, set.name), el('div.card-scroll', {}, form)));
    (form.querySelector<HTMLElement>('input') ?? form.querySelector<HTMLElement>('button.default'))?.focus();
  };

  const picked: string[] = [];
  const name = el('input', { type: 'text', maxlength: SLIP_NAME_CHARS, placeholder: S.name, 'aria-label': S.name, required: true }) as HTMLInputElement;
  const said = el('p.hint', { role: 'status' });
  const make = el('button', { type: 'submit', disabled: true }, S.make) as HTMLButtonElement;
  const chips = slips.map((s) => {
    const chip = el('button.kind-chip', { type: 'button', title: s.want, 'aria-pressed': 'false', onclick: () => {
      const at = picked.indexOf(s.id);
      if (at >= 0) picked.splice(at, 1);
      else if (picked.length < SET_SLIPS) picked.push(s.id);
      chip.setAttribute('aria-pressed', String(picked.includes(s.id)));
      make.disabled = picked.length < 2;
    } }, s.name);
    return chip;
  });
  const form = el('form.set-form', {}, el('h4', {}, S.add), el('p.hint', {}, slips.length < 2 ? S.few : S.pick), el('div.kind-chips', {}, ...chips), ...(slips.length < 2 ? [] : [name, el('div.actions', {}, make)]), said);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await api.changeDesk({ do: 'saveSet', name: name.value, slips: picked })) again();
    else said.textContent = S.full;
  });
  replaceOpen(el('div.card.paper.sets-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title),
    el('div.card-scroll', {},
      desk.sets.length ? el('ul.decks', {}, ...desk.sets.map((set) => {
        const list = inSet(set);
        return el('li.deck', {}, el('div', {}, el('b', {}, set.name), el('span.hint', {}, list.map((s) => s.name).join(S.join) || S.gone)),
          fixLink(set.name, () => [{ key: 'name', label: S.name, value: set.name, max: SLIP_NAME_CHARS }], async (patch) => { const next = await api.changeDesk({ do: 'putRight', of: 'sets', id: set.id, patch }); if (next) again(); else said.textContent = S.full; return next; }),
          el('button.link', { type: 'button', onclick: async () => { if (await api.changeDesk({ do: 'dropSet', id: set.id })) again(); } }, S.drop),
          el('button.default', { type: 'button', disabled: !list.length, onclick: () => filling(set) }, S.use));
      })) : el('p.hint', {}, S.none), form)));
}
