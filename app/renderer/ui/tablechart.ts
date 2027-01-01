import { fill, strings } from '../../shared/i18n';
import { CHART_MOST, chartSvg, nameColumn, numberColumns, points, type ChartKind } from '../../shared/tablechart';
import { underTitle } from '../../shared/tablehead';
import type { LamplightApi, WorkTable } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const C = strings.ui.tableChart;

/** A table in a work drawn on the spot (plan-2.1.md K293): no staff, no cost. Null for one without a column of numbers. */
export function tableChart(api: LamplightApi, t: WorkTable): HTMLElement | null {
  const numbers = numberColumns(t.rows);
  if (!numbers.length) return null;
  const rows = underTitle(t.rows);
  const heads = rows[0].map((h, i) => h.trim() || fill(C.column, { n: String(i + 1) }));
  const pick = (label: string, ids: number[], at: number) => { const s = el('select', { 'aria-label': label, onchange: () => draw() }, ...ids.map((i) => el('option', { value: i }, heads[i]))) as HTMLSelectElement; s.value = String(at); return s; };
  const names = pick(C.names, heads.map((_, i) => i), Math.max(0, nameColumn(t.rows)));
  const value = pick(C.value, numbers, numbers[0]);
  // Days and months in a row read as a line, anything else as bars.
  const inTime = rows.slice(1).filter((r) => /^\d{4}\D|^\d{1,2}\s*[\u6708\u65E5/.-]|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)/i.test((r[Number(names.value)] ?? '').trim())).length > t.rows.length / 2;
  const kind = el('select', { 'aria-label': C.kind, onchange: () => draw() }, ...(['bars', 'line'] as const).map((k) => el('option', { value: k }, C.kinds[k]))) as HTMLSelectElement;
  kind.value = inTime ? 'line' : 'bars';
  const look = el('div.table-chart-look');
  const said = el('span.hint', { role: 'status' });
  let svg = '';
  const draw = () => {
    const list = points(t.rows, Number(names.value), Number(value.value));
    svg = chartSvg(kind.value as ChartKind, t.name, heads[Number(value.value)], list);
    look.innerHTML = svg;
    said.textContent = list.length === CHART_MOST ? fill(C.most, { n: String(CHART_MOST) }) : '';
  };
  const save = async () => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = el('canvas', { width: img.width * 2, height: img.height * 2 }) as HTMLCanvasElement;
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (await api.exportPicture(canvas.toDataURL('image/png'), t.name)) { sfx('success'); said.textContent = strings.ui.picture.saved; }
  };
  const box = el('details.table-chart', { ontoggle: () => { if (!svg) draw(); }, onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }, el('summary', {}, C.open),
    el('div', {}, el('label', {}, C.names, ' ', names), ' ', el('label', {}, C.value, ' ', value), ' ', kind), look, el('button', { type: 'button', onclick: () => void save() }, C.save), ' ', said);
  return box;
}
