import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, WorkTable } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { tableChart } from './tablechart';

const T = strings.ui.chartOf;
/** What was last put in, while the app is open. */
let was = '';

/** A table of one's own drawn as bars or a line (plan-2.1.md K372), out of a spreadsheet, a file or typed. */
export function showChartOf(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' }, T.about);
  const out = el('div');
  const use = (table: WorkTable) => {
    const chart = table.rows.length > 1 ? tableChart(api, table) as HTMLDetailsElement | null : null;
    out.replaceChildren(...(chart ? [chart] : []));
    if (chart) chart.open = true;
    said.textContent = chart ? T.how : T.noNumbers;
  };
  const read = () => {
    const rows = was.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(l.includes('\t') ? '\t' : /[,\uFF0C]|\s{2,}|(?<=\D)\s+(?=[-\d])/).map((c) => c.trim()));
    if (!rows.length) { out.replaceChildren(); return void (said.textContent = T.about); }
    // Without headings of its own the first line is a line like the others.
    const bare = rows[0].slice(1).some((c) => /^-?[\d,.]+%?$/.test(c));
    use({ name: title.value.trim() || T.title, rows: bare ? [[T.what, ...rows[0].slice(1).map((_, i) => fill(T.number, { n: String(i + 1) }))], ...rows] : rows } as WorkTable);
  };
  const title = el('input', { type: 'text', maxlength: 60, placeholder: T.name, 'aria-label': T.name, onchange: () => read() }) as HTMLInputElement;
  let timer = 0;
  const text = el('textarea', { rows: 6, maxlength: 50_000, placeholder: T.hint, 'aria-label': T.paste, oninput: () => { was = text.value; clearTimeout(timer); timer = window.setTimeout(read, 250); } }, was) as HTMLTextAreaElement;
  const from = el('button', { type: 'button', onclick: async () => {
    const r = await api.tablesFrom();
    if (!r) return;
    if (!r.tables.length) return void (said.textContent = fill(strings.ui.twoTables.noTable, { name: r.name }));
    title.value ||= r.name.replace(/\.[^.]+$/, '');
    was = text.value = r.tables[0].rows.map((x) => x.join('\t')).join('\n');
    read();
  } }, strings.ui.labels.from);
  if (was) read();
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), said, el('div.card-scroll', {}, title, from, text, out)));
  text.focus();
}
