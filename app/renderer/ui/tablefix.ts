import { fill, strings } from '../../shared/i18n';
import { changedBy, COLUMN_FIXES, fixColumn, fixTable, sheetText, TABLE_FIXES, wideOf, type ColumnFix, type Table } from '../../shared/tablefix';
import { underTitle } from '../../shared/tablehead';
import type { LamplightApi, WorkTable } from '../../shared/types';
import { sfx } from '../audio/sound';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { noTableIn } from './notable';

const T = strings.ui.tableFix;
const SHOWN = 60;

/** A table put in order (plan-2.1.md K331): the same rows only once, sorted, split, filled in, a click each and each to be taken back. */
export function showTableFix(api: LamplightApi, hand: (csv: string) => void) {
  let table: Table = [];
  let name = T.title;
  let on = 0;
  const before: Table[] = [];
  const said = el('p.hint', { role: 'status' }, T.about);
  const view = el('div.cells-view', { hidden: true });
  const which = el('select', { hidden: true, 'aria-label': strings.ui.twoTables.which, onchange: () => use(tables[Number(which.value)]) }) as HTMLSelectElement;
  let tables: WorkTable[] = [];
  const use = (t: WorkTable | undefined) => {
    if (!t) return;
    table = t.rows.map((r) => [...r]);
    name = t.name || T.title;
    on = 0;
    before.length = 0;
    said.textContent = fill(T.now, { rows: String(underTitle(table).length - 1), cols: String(wideOf(table)) });
    draw();
  };
  const paste = el('textarea', { rows: 2, placeholder: T.paste, 'aria-label': T.paste, oninput: () => {
    const rows = paste.value.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(l.includes('\t') ? '\t' : /[,\uFF0C]/));
    if (rows.length > 1) { which.hidden = true; use({ name: T.title, rows }); }
  } }) as HTMLTextAreaElement;
  const pick = el('button', { type: 'button', onclick: async () => {
    const r = await api.tablesFrom();
    if (!r) return;
    tables = r.tables;
    if (!tables.length) return void (said.textContent = noTableIn(r));
    which.replaceChildren(...tables.map((t, i) => el('option', { value: i }, t.name)));
    which.hidden = tables.length < 2;
    paste.value = '';
    use(tables[0]);
  } }, strings.ui.labels.from);
  const does = (next: Table, what: string) => {
    const d = changedBy(table, next);
    if (next === table || JSON.stringify(next) === JSON.stringify(table)) return void (said.textContent = fill(T.nothing, { what }));
    before.push(table);
    if (before.length > 50) before.shift();
    table = next;
    on = Math.min(on, Math.max(0, wideOf(table) - 1));
    said.textContent = d.rows < 0 ? fill(T.fewer, { what, n: String(-d.rows) }) : d.cells ? fill(T.cells, { what, n: String(d.cells) }) : fill(T.did, { what });
    sfx('click');
    draw();
  };
  const tools = el('div', { hidden: true });
  const columnTitle = el('span.hint');
  tools.append(el('div.kind-chips', { role: 'group', 'aria-label': T.whole }, el('span.hint', {}, T.whole), ...TABLE_FIXES.map((f) => el('button.kind-chip', { type: 'button', title: T.hints[f], onclick: () => does(fixTable(table, f, { sum: T.sum }), T.fixes[f]) }, T.fixes[f]))),
    el('div.kind-chips', { role: 'group', 'aria-label': T.column }, columnTitle, ...COLUMN_FIXES.map((f: ColumnFix) => el('button.kind-chip', { type: 'button', title: T.hints[f], onclick: () => does(fixColumn(table, on, f), T.fixes[f]) }, T.fixes[f]))));
  const undo = el('button', { type: 'button', onclick: () => { const last = before.pop(); if (!last) return; table = last; said.textContent = T.undone; draw(); } }, T.undo) as HTMLButtonElement;
  const asText = () => table.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
  const actions = el('div.actions', { hidden: true }, undo,
    offer(el('button', { type: 'button', onclick: async () => { await api.copyText(asText()); said.textContent = strings.ui.workTables.copied; } }, strings.ui.workTables.copy), asText),
    el('button', { type: 'button', 'data-hands': '', onclick: () => hand(sheetText(table)) }, strings.ui.copyOut.order),
    el('button.default', { type: 'button', onclick: async () => { if (await api.saveText(sheetText(table), fill(T.file, { name }), 'csv')) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.workTables.save));
  const draw = () => {
    const cols = wideOf(table);
    view.hidden = tools.hidden = actions.hidden = !table.length;
    undo.disabled = !before.length;
    const head = (i: number) => (underTitle(table)[0]?.[i] ?? '').trim() || fill(strings.ui.tableChart.column, { n: String(i + 1) });
    columnTitle.textContent = fill(T.thisColumn, { name: head(on) });
    view.replaceChildren(el('table', {}, el('tr', {}, ...Array.from({ length: cols }, (_, i) => el('th', { scope: 'col' }, el('button.link', { type: 'button', 'aria-pressed': String(i === on), onclick: () => { on = i; draw(); view.querySelectorAll('button')[i]?.focus(); } }, head(i))))),
      ...underTitle(table).slice(1, SHOWN + 1).map((r) => el('tr', {}, ...Array.from({ length: cols }, (_, i) => el(`td${i === on ? '.changed' : ''}`, {}, r[i] ?? ''))))));
    if (table.length > SHOWN + 1) view.append(el('p.hint', {}, fill(T.more, { n: String(table.length - 1 - SHOWN) })));
  };
  replaceOpen(el('div.card.paper.table-fix-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), el('div', {}, pick, ' ', which), paste, said, el('div.card-scroll', {}, tools, view), actions));
  pick.focus();
}
