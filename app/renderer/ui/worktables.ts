import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, WorkTable } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { tableChart } from './tablechart';

const T = strings.ui.workTables;
const SHOWN = 4;

/** The tables in a work (plan-2.1.md K259): copied as a spreadsheet takes them, or saved as CSV. */
export function workTables(api: LamplightApi, id: string, tables: readonly WorkTable[]): HTMLElement {
  return el('details.work-tables', {}, el('summary', {}, fill(T.open, { n: String(tables.length) })), ...tables.map((t, i) => {
    const said = el('span.hint', { role: 'status' });
    return el('div.work-table', {}, el('div', {}, el('b', {}, t.name), el('span.hint', {}, ` ${fill(T.rows, { n: String(t.rows.length) })} `),
      el('button.link', { type: 'button', 'aria-label': fill(T.copyOf, { name: t.name }), onclick: async () => {
        // A tab or a new line inside a cell would start another one.
        await api.copyText(t.rows.map((r) => r.map((c) => c.replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'));
        said.textContent = T.copied;
      } }, T.copy), ' ',
      el('button.link', { type: 'button', 'aria-label': fill(T.saveOf, { name: t.name }), onclick: async () => { if ((await api.saveTable(id, i)) === 'saved') sfx('success'); } }, T.save), said),
    el('div.work-table-look', {}, el('table', {}, ...t.rows.slice(0, SHOWN).map((r, k) => el('tr', {}, ...r.slice(0, 8).map((c) => el(k ? 'td' : 'th', {}, c)))))), tableChart(api, t));
  }));
}
