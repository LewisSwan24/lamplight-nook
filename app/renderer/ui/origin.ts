import { fill, locale, strings } from '../../shared/i18n';
import { formatUsd } from '../../shared/money';
import type { CommissionMemo, LamplightApi, ProjectTimeline, Work } from '../../shared/types';
import { el } from './dom';
import { safe } from './dayprint';
import { closeButton, replaceOpen } from './panels';

const O = strings.ui.origin;
type Part = { title: string; lines: string[] };
const PARTS = ['asks', 'mine', 'cost'] as const;
const nameOf = (path: string) => path.split(/[\\/]/).pop()!;

/** The page's words: what it is, how it came about round by round, what went in, and what the user did themselves. */
function partsOf(memo: CommissionMemo, t: ProjectTimeline, with_: Record<(typeof PARTS)[number], boolean>, mine: string): Part[] {
  const rounds = t.rounds.filter((r) => !r.failure);
  const what = (r: ProjectTimeline['rounds'][number]) => (r.own && r.ownHow ? strings.ui.projects.ownHow[r.ownHow] : r.own ? fill(strings.ui.projects.ownWords, { n: String(r.own) }) : r.restoredFrom ? fill(strings.ui.projects.restoredFrom, { n: String(r.restoredFrom) }) : r.what.replace(/\s+/g, ' ').trim());
  const materials = (memo.form?.materials ?? []).map(nameOf);
  const minutes = Math.round(rounds.reduce((n, r) => n + (r.seconds ?? 0), 0) / 60);
  return [
    { title: O.what, lines: [memo.title, fill(O.dates, { from: rounds[0]?.date ?? memo.date, to: rounds.at(-1)?.date ?? memo.date }), ...(memo.main ? [fill(O.file, { file: nameOf(memo.main) })] : [])] },
    { title: O.how, lines: [O.tool, fill(O.rounds, { n: String(rounds.length), m: String(minutes) }), ...(with_.cost ? [fill(O.cost, { usd: formatUsd(rounds.reduce((n, r) => n + (r.usd ?? 0), 0)) })] : [])] },
    ...(materials.length ? [{ title: O.materials, lines: materials }] : []),
    ...(with_.asks ? [{ title: O.steps, lines: rounds.map((r) => fill(O.step, { date: r.date, what: what(r) })) }] : []),
    ...(with_.mine ? [{ title: O.mine, lines: mine.trim() ? mine.trim().split('\n') : ['']}] : []),
  ];
}

/** How a work came about, on one page (plan-2.1.md K215): for a teacher, a client or an office that asks how AI was used. */
export async function showOrigin(api: LamplightApi, work: Work, back: () => void) {
  const [t, book] = await Promise.all([api.projectTimeline(work.project), api.getMemory()]);
  const memo = book.commissions.find((c) => c.id === work.id);
  if (!t || !memo) return;
  const boxes = PARTS.map((p) => el('input', { type: 'checkbox', checked: p !== 'cost', onchange: () => draw() }) as HTMLInputElement);
  const mine = el('textarea', { rows: 3, placeholder: O.mineHint, 'aria-label': O.mine, oninput: () => draw() }) as HTMLTextAreaElement;
  const seen = el('div.origin-page');
  const said = el('span.hint', { role: 'status' });
  const parts = () => partsOf(memo, t, { asks: boxes[0].checked, mine: boxes[1].checked, cost: boxes[2].checked }, mine.value);
  const draw = () => {
    mine.hidden = !boxes[1].checked;
    seen.replaceChildren(...parts().flatMap((p) => [el('h4', {}, p.title), ...p.lines.map((l) => el('p', {}, l))]));
  };
  const html = () => `<!doctype html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(O.title)}</title><style>@page { size: A4; margin: 20mm; } body { margin: 0; color: #2e2219; font: 11.5pt/1.7 'Microsoft YaHei', 'Segoe UI', sans-serif; } h1 { font-size: 18pt; margin: 0 0 12px; } h2 { font-size: 12.5pt; margin: 18px 0 4px; } p { margin: 2px 0; overflow-wrap: anywhere; } p:empty { height: 1.7em; border-bottom: 1px solid #c9b79f; }</style><h1>${safe(O.title)}</h1>${parts().map((p) => `<h2>${safe(p.title)}</h2>${p.lines.map((l) => `<p>${safe(l)}</p>`).join('')}`).join('')}</html>`;
  draw();
  replaceOpen(el('div.card.paper.origin-card', {}, closeButton(), el('div.card-title', {}, O.title), el('p.hint', {}, O.about),
    el('div', {}, ...PARTS.map((p, i) => el('label.toggle', {}, boxes[i], O.parts[p]))), mine, seen,
    el('div.actions', {}, said, el('button', { type: 'button', onclick: back }, O.back),
      el('button', { type: 'button', onclick: async () => { await api.copyText([O.title, ...parts().map((p) => `${p.title}\n${p.lines.join('\n')}`)].join('\n\n')); said.textContent = O.copied; } }, O.copy),
      el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(html(), fill(O.name, { title: work.title }))) said.textContent = strings.ui.picture.saved; } }, O.save))));
}
