import { fill, locale, strings } from '../../shared/i18n';
import { codeSize, fitSize, LABEL_KINDS, wordsOnly, labelPage, LABELS, labelTexts, plainText, type LabelJob, type LabelKind } from '../../shared/labels';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const L = strings.ui.labels;
/** As it was last set, while the app is open. */
let job: LabelJob = { kind: 'address', text: '', rows: [], skip: 0, lines: true, centre: false, size: 12, copies: 1 };

/** A list printed on sheets of labels (plan-2.1.md K325), from a file or pasted out of a spreadsheet. */
export function showLabels(api: LamplightApi) {
  const said = el('span.hint', { role: 'status' });
  const count = el('p.hint', { role: 'status' });
  const look = el('iframe.practice-look', { title: L.look, sandbox: '' }) as HTMLIFrameElement;
  const pasted = el('textarea', { rows: 3, placeholder: L.paste, 'aria-label': L.paste, oninput: () => use(pasted.value.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(l.includes('\t') ? '\t' : /[,\uFF0C]/).map((c) => c.trim()))) }) as HTMLTextAreaElement;
  const text = el('textarea', { rows: 4, maxlength: 600, 'aria-label': L.text, oninput: () => { job.text = text.value; draw(); } }) as HTMLTextAreaElement;
  const columns = el('div.kind-chips', { role: 'group', 'aria-label': L.columns });
  const kind = el('select', { 'aria-label': L.kind, onchange: () => { job = { ...job, kind: kind.value as LabelKind, skip: 0 }; skip.value = '0'; draw(); } }, ...LABEL_KINDS.map((k) => el('option', { value: k, selected: k === job.kind }, fill(L.sized, { name: L.kinds[k], w: String(LABELS[k].w), h: String(LABELS[k].h), n: String(LABELS[k].cols * LABELS[k].rows) })))) as HTMLSelectElement;
  const number = (label: string, value: number, most: () => number, set: (n: number) => void) => {
    const input = el('input', { type: 'number', min: 0, value, oninput: () => { set(Math.min(most(), Math.max(0, Math.floor(Number(input.value) || 0)))); draw(); } }) as HTMLInputElement;
    return [el('label.slip-blank', {}, el('span', {}, label), input), input] as const;
  };
  const [skipRow, skip] = number(L.skip, job.skip, () => LABELS[job.kind].cols * LABELS[job.kind].rows - 1, (n) => (job.skip = n));
  const [copiesRow] = number(L.copies, job.copies, () => 50, (n) => (job.copies = Math.max(1, n)));
  const tick = (label: string, key: 'lines' | 'centre') => { const box = el('input', { type: 'checkbox', checked: job[key], onchange: () => { job[key] = box.checked; draw(); } }) as HTMLInputElement; return el('label.toggle', {}, box, label); };
  let soon = 0;
  const draw = () => {
    const texts = labelTexts(job);
    job.size = fitSize(job.kind, wordsOnly(texts), job.code ? codeSize(job.kind) + 2 : 0);
    const each = LABELS[job.kind].cols * LABELS[job.kind].rows;
    count.textContent = texts.length ? fill(L.count, { n: String(texts.length), sheets: String(Math.ceil((texts.length + job.skip) / each)) }) : L.nothing;
    save.disabled = !texts.length;
    clearTimeout(soon);
    soon = window.setTimeout(() => { look.srcdoc = labelPage(job, L.title, locale(), 1); }, 200);
  };
  const heads = () => columns.replaceChildren(...(job.rows[0] ?? []).filter((h) => h.trim()).map((h) => el('button.kind-chip', { type: 'button', title: L.putIn, onclick: () => {
    const at = text.selectionStart ?? text.value.length;
    text.setRangeText(`{${h.trim()}}`, at, text.selectionEnd ?? at, 'end');
    job.text = text.value;
    draw();
    text.focus();
  } }, h.trim())));
  const use = (rows: string[][]) => { job.rows = rows; job.code = undefined; job.text = text.value = plainText(rows[0] ?? []); heads(); codeCols(); draw(); };
  // Which column goes on as a code to scan (plan-2.1.md K354).
  const code = el('select', { 'aria-label': L.code, onchange: () => { job.code = code.value || undefined; draw(); } }) as HTMLSelectElement;
  const codeCols = () => code.replaceChildren(el('option', { value: '' }, L.noCode), ...(job.rows[0] ?? []).filter((h) => h.trim()).map((h) => el('option', { value: h.trim(), selected: h.trim() === job.code }, h.trim())));
  codeCols();
  const save = el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(labelPage(job, L.title, locale()), L.title)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, L.save) as HTMLButtonElement;
  const from = el('button', { type: 'button', onclick: async () => {
    const r = await api.tablesFrom();
    if (!r) return;
    if (!r.tables.length) return void (said.textContent = fill(strings.ui.twoTables.noTable, { name: r.name }));
    said.textContent = r.name;
    pasted.value = '';
    use(r.tables[0].rows.map((x) => [...x]));
  } }, L.from);
  text.value = job.text;
  heads();
  draw();
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, L.title), el('div.card-scroll', {}, el('div.practice', {},
    el('div', {}, el('p.hint', {}, L.about), from, pasted, el('div', {}, L.text), columns, text, el('div', {}, kind), el('label.slip-blank', {}, el('span', {}, L.code), code), skipRow, copiesRow, tick(L.lines, 'lines'), tick(L.centre, 'centre'), count), look)),
  el('div.actions', {}, said, save)));
  from.focus();
}
