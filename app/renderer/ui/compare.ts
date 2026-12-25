import { tally, type DiffRow, type Part } from '../../shared/diff';
import { fill, strings } from '../../shared/i18n';
import type { FileChange, LamplightApi, TimelineRow } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { handIn } from './picks';

const C = strings.ui.compare;
/** Lines the same on both sides are folded away past this many beside a change. */
const NEAR = 2;

const parts = (list: Part[], mark: 'ins' | 'del') => list.map((p) => (p.changed ? el(mark, {}, p.text) : p.text));

/** The rows, two columns, with long runs of what did not change folded into one line that opens. */
export function sheet(rows: DiffRow[], tick?: (r: DiffRow, on: boolean) => void): HTMLElement {
  const box = el('div.diff', { role: 'table' });
  const line = (r: DiffRow): HTMLElement => {
    const cell = (cls: string, ...inside: (Node | string)[]) => el(`div.diff-cell${cls}`, { role: 'cell' }, ...inside);
    const both = r.kind === 'edit' ? [cell('.out', ...parts(r.before, 'del')), cell('.in', ...parts(r.after, 'ins'))]
      : r.kind === 'same' ? [cell('', r.text), cell('', r.text)]
      : r.kind === 'del' ? [cell('.out', el('del', {}, r.text)), cell('.none')]
      : [cell('.none'), cell('.in', el('ins', {}, r.text))];
    // Better as it was (plan-2.1.md K280): ticked here, asked back all at once.
    if (tick && r.kind !== 'same') both[1].prepend(el('label.diff-back', { title: C.asItWas }, el('input', { type: 'checkbox', 'aria-label': C.asItWas, onchange: (e: Event) => tick(r, (e.currentTarget as HTMLInputElement).checked) }), C.asItWas));
    return el('div.diff-row', { role: 'row', 'data-kind': r.kind }, ...both);
  };
  for (let i = 0; i < rows.length;) {
    if (rows[i].kind !== 'same') { box.append(line(rows[i++])); continue; }
    let end = i;
    while (end < rows.length && rows[end].kind === 'same') end++;
    const head = i === 0 ? 0 : NEAR;
    const tail = end === rows.length ? 0 : NEAR;
    const hidden = rows.slice(i + head, Math.max(i + head, end - tail));
    if (hidden.length < 3) box.append(...rows.slice(i, end).map(line));
    else {
      const open = el('button.diff-fold', { type: 'button', onclick: () => open.replaceWith(...hidden.map(line)) }, fill(C.fold, { n: String(hidden.length) }));
      box.append(...rows.slice(i, i + head).map(line), open, ...rows.slice(end - tail, end).map(line));
    }
    i = end;
  }
  return box;
}

const size = (n: number | null) => (n === null ? C.notThere : n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/**
 * Two rounds of a project side by side (plan-2.1.md K12): pick the two and a file; what was taken out is on the left,
 * what came in on the right. `back` returns to the timeline.
 */
export async function showCompare(api: LamplightApi, project: { id: string; title: string }, rounds: TimelineRow[], from: number, to: number, back: () => void) {
  const kept = rounds.filter((r) => r.kept);
  const picker = (label: string, at: number) => el('select', { 'aria-label': label }, ...kept.map((r) => el('option', { value: r.n, selected: r.n === at }, `${fill(strings.ui.projects.round, { n: String(r.n) })} · ${r.date}`))) as HTMLSelectElement;
  const [a, b] = [picker(C.before, from), picker(C.after, to)];
  const files = el('select.compare-file', { 'aria-label': C.file }) as HTMLSelectElement;
  const source = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const sourceRow = el('label.toggle', { hidden: true }, source, C.source);
  const said = el('div.hint.compare-said', { role: 'status' });
  const body = el('div.compare-body', { tabindex: 0 });
  let list: FileChange[] = [];
  // What was better before, to be put back in the work as it is now (plan-2.1.md K280).
  const undoing = new Set<DiffRow>();
  const words = (r: DiffRow) => {
    const cut = (s: string) => ([...s].length > 200 ? `${[...s].slice(0, 200).join('')}\u2026` : s);
    const all = (p: Part[]) => cut(p.map((x) => x.text).join(''));
    return r.kind === 'edit' ? fill(C.backEdit, { before: all(r.before), after: all(r.after) }) : r.kind === 'same' ? '' : fill(r.kind === 'del' ? C.backDel : C.backIns, { text: cut(r.text) });
  };
  const putBack = el('button.compare-back', { type: 'button', hidden: true, onclick: () => {
    const file = files.value;
    const want = [fill(C.backWant, { n: a.value, file }), ...[...undoing].map((r, i) => `${i + 1}. ${words(r)}`)].join('\n');
    handIn(rounds.at(-1)!.commission, project.title, want, () => undoing.clear());
  } }) as HTMLButtonElement;
  const count = () => { putBack.hidden = !undoing.size; putBack.textContent = fill(C.backGo, { n: String(undoing.size) }); };
  let asked = 0;
  const drawFile = async () => {
    const mine = ++asked;
    undoing.clear();
    count();
    const file = list.find((f) => f.rel === files.value);
    sourceRow.hidden = file?.kind !== 'page';
    if (!file) { body.replaceChildren(); return; }
    const got = await api.compareFile(project.id, Number(a.value), Number(b.value), file.rel, source.checked);
    if (mine !== asked) return;
    if (!got) { said.textContent = C.failed; body.replaceChildren(); return; }
    if (got.kind === 'rows') {
      const t = tally(got.rows);
      said.textContent = t.added + t.removed + t.edited ? fill(C.tally, { edited: String(t.edited), added: String(t.added), removed: String(t.removed) }) : C.reads;
      // Only against what the work is now: an older pair is only for looking.
      const now = Number(b.value) === rounds.at(-1)!.n && Number(a.value) < Number(b.value) && !source.checked;
      body.replaceChildren(sheet(got.rows, now ? (r, on) => { if (on) undoing.add(r); else undoing.delete(r); count(); } : undefined));
    } else if (got.kind === 'pictures') {
      said.textContent = '';
      const frame = (src: string | null, words: string) => el('figure', {}, src ? el('img', { src, alt: words }) : el('div.compare-none', {}, C.notThere), el('figcaption', {}, words));
      body.replaceChildren(el('div.compare-pictures', {}, frame(got.before, C.before), frame(got.after, C.after)));
    } else {
      said.textContent = '';
      body.replaceChildren(el('p', {}, fill(C.sizes, { before: size(got.before), after: size(got.after) })));
    }
  };
  const drawList = async () => {
    list = (await api.compareRounds(project.id, Number(a.value), Number(b.value))) ?? [];
    const old = files.value;
    files.replaceChildren(...list.map((f) => el('option', { value: f.rel }, `${f.rel}  (${C.changes[f.change]})`)));
    if (list.some((f) => f.rel === old && f.change !== 'same')) files.value = old;
    if (!list.some((f) => f.change !== 'same')) {
      said.textContent = C.nothing;
      sourceRow.hidden = true;
      body.replaceChildren();
      return;
    }
    await drawFile();
  };
  for (const s of [a, b]) s.addEventListener('change', () => void drawList());
  files.addEventListener('change', () => void drawFile());
  source.addEventListener('change', () => void drawFile());
  replaceOpen(el('div.card.paper.compare-card', { role: 'dialog' },
    closeButton(),
    el('div.card-title', {}, fill(C.title, { title: project.title })),
    el('div.compare-pick', {}, el('label', {}, C.before, a), el('label', {}, C.after, b), el('label.wide', {}, C.file, files), sourceRow),
    said, body,
    el('div.actions', {}, putBack, el('button.default', { type: 'button', onclick: back }, C.back))));
  await drawList();
}
