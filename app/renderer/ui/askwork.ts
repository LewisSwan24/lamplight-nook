import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { comesBack, el } from './dom';
import { unlessUrgent } from './urgentcard';
import { Answers } from './kept';
import { handIn } from './picks';

const A = strings.ui.askWork;
type Said = { q: string; a: string; done: boolean };
/** What was asked about each work, until the shop is closed. */
const talks = new Map<string, Said[]>();
const before = new Answers<{ q: string; a: string }[]>('ask');

/** Asking Adeng about a work while looking at it (plan-2.1.md K209): answered from what is in it, and nothing is changed. */
export function askWork(api: LamplightApi, work: { id: string; title: string }, others: { id: string }[] = []): HTMLElement {
  // Several at once (plan-2.1.md K238): there is no one work to hand a change in for.
  const ids = [work.id, ...others.map((o) => o.id)];
  const several = ids.length > 1;
  // The talk there has been, from before the shop was last closed too (plan-2.1.md K276).
  const said = talks.get(ids.join('+')) ?? (several ? undefined : before.get(work.id)?.map((s) => ({ ...s, done: true }))) ?? [];
  talks.set(ids.join('+'), said);
  const list = el('div.ask-talk', { 'aria-live': 'polite' });
  const box = el('input', { type: 'text', maxlength: 1000, placeholder: A.hint, 'aria-label': A.title, onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }) as HTMLInputElement;
  const go = el('button', { type: 'submit' }, A.go) as HTMLButtonElement;
  const draw = () => {
    list.replaceChildren(...said.flatMap((s) => [el('p.ask-q', {}, s.q), el('p.ask-a', {}, s.a, s.done ? el('span', {}, several ? null : el('button.link', { type: 'button', onclick: () => handIn(work.id, work.title, s.q, () => {}) }, A.change), ' ',
      // The answer taken as what to do (plan-2.1.md K231).
      several ? null : el('button.link', { type: 'button', onclick: () => handIn(work.id, work.title, fill(A.adviceWant, { text: s.a.trim() }), () => {}) }, A.advice), ' ',
      el('button.link', { type: 'button', onclick: (e: Event) => { void api.copyText(s.a); (e.target as HTMLElement).textContent = A.copied; } }, A.copy)) : null)]));
    list.lastElementChild?.scrollIntoView({ block: 'nearest' });
  };
  const form = el('form.ask-row', {}, box, go);
  form.addEventListener('submit', comesBack(async (e) => {
    e.preventDefault();
    const q = box.value.trim();
    if (!q || go.disabled) return;
    await new Promise<void>((on) => unlessUrgent(q, on));
    const s: Said = { q, a: A.thinking, done: false };
    said.push(s);
    box.value = '';
    go.disabled = true;
    draw();
    const r = await api.askWork(several ? ids : work.id, q).catch(() => ({ end: 'trouble' as const }));
    s.a = 'reply' in r ? r.reply : A.end[r.end];
    s.done = 'reply' in r;
    go.disabled = false;
    draw();
  }));
  draw();
  // What people ask most: a click asks it.
  const often = el('div.kind-chips', { role: 'group', 'aria-label': A.often }, ...(several ? A.manyStarts : A.starts).map((q) => el('button.kind-chip', { type: 'button', onclick: () => { if (go.disabled) return; box.value = q; (form as HTMLFormElement).requestSubmit(); } }, q)));
  return el('details.ask-work', { open: several || said.length > 0 }, el('summary', {}, several ? fill(A.manyTitle, { n: String(ids.length) }) : A.title), list, often, form, el('div.hint', {}, A.cost));
}
