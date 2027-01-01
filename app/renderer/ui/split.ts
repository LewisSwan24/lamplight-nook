import { linesOf, type Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import { balances, settle, shares, SPLIT_CHARS, SPLIT_PEOPLE, WHAT_CHARS } from '../../shared/split';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { intoPurse } from './intopurse';
import { takeLines } from './eachline';
import { nameBar } from './namelists';
import { money } from './purse';

const S = strings.ui.split;

/** Sharing out what was paid (plan-2.1.md K175): who is there, each thing paid and for whom, and at the foot who gives whom how much. */
export async function showSplit(api: LamplightApi, desk?: Desk, by = 0): Promise<void> {
  let { split } = desk ?? await api.desk();
  const change = async (to: Parameters<LamplightApi['changeDesk']>[0], who = by) => { const next = await api.changeDesk(to); if (next) { sfx('click'); void showSplit(api, next, who); } };
  if (!split.who.length) {
    const box = el('textarea', { rows: 4, placeholder: S.hint, 'aria-label': S.people }) as HTMLTextAreaElement;
    const said = el('span.hint', { role: 'status' });
    const start = () => {
      const who = [...new Set(linesOf(box.value).flatMap((l) => l.split(/[,\uff0c\u3001]/)).map((n) => [...n.trim()].slice(0, SPLIT_CHARS).join('')).filter(Boolean))].slice(0, SPLIT_PEOPLE);
      if (who.length < 2) { said.textContent = S.few; return; }
      void change({ do: 'split', who, paid: [] });
    };
    replaceOpen(el('div.card.paper.split-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('p.hint', {}, S.about), nameBar(api, box), box, el('div.actions', {}, said, el('button.default', { type: 'button', onclick: start }, S.start))));
    return void box.focus();
  }
  const { who } = split;
  const payer = el('select', { 'aria-label': S.by }, ...who.map((w, i) => el('option', { value: i, selected: i === by }, w))) as HTMLSelectElement;
  const sum = el('input', { type: 'number', min: 0, step: '0.01', placeholder: S.sum, 'aria-label': S.sum, required: true }) as HTMLInputElement;
  const what = el('input', { type: 'text', maxlength: WHAT_CHARS, placeholder: S.what, 'aria-label': S.what }) as HTMLInputElement;
  const whose = who.map((w) => { const box = el('input', { type: 'checkbox' }) as HTMLInputElement; box.checked = true; return { box, label: el('label.toggle', {}, box, w) }; });
  const said = el('span.hint', { role: 'status' });
  const form = el('form.split-form', {}, el('div.split-row', {}, payer, el('span', {}, S.paid), sum, what, el('button.default', { type: 'submit' }, S.add)), el('div.split-whose', { role: 'group', 'aria-label': S.whose }, el('span.hint', {}, S.whose), ...whose.map((w) => w.label)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const hundredths = Math.round(sum.valueAsNumber * 100);
    const of = whose.flatMap((w, i) => (w.box.checked ? [i] : []));
    if (!(hundredths > 0) || !of.length) { said.textContent = S.wrong; return; }
    void change({ do: 'split', paid: [...split.paid, { by: Number(payer.value), sum: hundredths, what: what.value, for: of }] }, Number(payer.value));
  });
  const scroll = el('div.card-scroll');
  const foot = el('div.actions');
  // Drawn again by itself while a pasted list goes in line by line (plan-2.1.md K536).
  const draw = () => {
    const { paid } = split;
    const give = settle(balances(split));
    const lines = give.map((g) => fill(S.give, { from: who[g.from], to: who[g.to], sum: money(g.sum) }));
    const total = paid.reduce((n, p) => n + (p.back ? 0 : p.sum), 0);
    // One's own part of it goes into one's own accounts; which one is oneself is asked once.
    const each = shares(split);
    const mine = el('div');
    const me = el('select', { 'aria-label': S.me, onchange: () => { const i = Number(me.value); mine.replaceChildren(i >= 0 && each[i] > 0 ? intoPurse(api, localDay(new Date()), { sum: each[i], kind: 'eatout', note: split.paid.map((p) => p.what).filter(Boolean).join(strings.app.listSeparator) || S.title, label: strings.ui.intoPurse.share }) : ''); } }, el('option', { value: -1 }, S.me), ...who.map((w, i) => el('option', { value: i }, w))) as HTMLSelectElement;
    let sure = false;
    const over = el('button.link', { type: 'button', onclick: () => { if (paid.length && !sure) { sure = true; over.textContent = S.sure; return; } void change({ do: 'split', who: [], paid: [] }, 0); } }, S.over);
    scroll.replaceChildren(...[
      el('ul.week-list', {}, ...paid.map((p, i) => el('li', {}, fill(S.line, { who: who[p.by], sum: money(p.sum), what: p.what || S.something }), el('span.hint', {}, ` ${p.for.length === who.length ? S.all : fill(S.only, { who: p.for.map((x) => who[x]).join(strings.app.listSeparator) })}`),
        el('button.link', { type: 'button', 'aria-label': fill(S.dropAt, { what: p.what || S.something }), onclick: () => void change({ do: 'split', paid: paid.filter((_, j) => j !== i) }) }, S.drop))).reverse()),
      paid.length ? el('section', {}, el('h4', {}, fill(S.settle, { sum: money(total) })), lines.length ? el('ul.split-give', {}, ...lines.map((l) => el('li', {}, l))) : el('p', {}, S.even), el('p.hint', {}, who.map((w, i) => `${w} ${money(each[i])}`).join(' \u00B7 ')), me, mine) : null].filter((n) => n !== null));
    foot.replaceChildren(...[said, over, paid.length ? el('button', { type: 'button', onclick: async () => { await api.copyText([fill(S.settle, { sum: money(total) }), ...(lines.length ? lines : [S.even])].join('\n')); said.textContent = S.copied; } }, S.copy) : null].filter((n) => n !== null));
  };
  replaceOpen(el('div.card.paper.split-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), form,
    takeLines(api, form, 'split', localDay(new Date()), async (c) => { const next = await api.changeDesk(c); if (next) { split = next.split; draw(); } return next; }),
    split.paid.length ? null : el('p.hint', {}, S.lines), scroll, foot));
  draw();
  sum.focus();
}
