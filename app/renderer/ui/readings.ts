import { fill, strings } from '../../shared/i18n';
import { READERS, type Fix, type Drawn, type DrawnKind, type LamplightApi, type NextStep, type QA, type Reader, type Reading, type Sorted, type WordChange } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { Answers } from './kept';
import { handIn } from './picks';

const F = strings.ui.feedback;
const P = strings.ui.proof;
const N = strings.ui.neighbourReads;
const D = strings.ui.drawFrom;
const endOf = (end: 'cap' | 'trouble' | 'noKey' | 'noWords') => strings.ui.askWork.end[end];
/** What was sorted out of each work's mail. */
const sorted = new Answers<Sorted>('feedback');

/** A list to tick, handed in as one round. */
export function tickList(items: readonly string[], go: string, hand: (picked: number[]) => void): HTMLElement {
  const ticks = items.map(() => el('input', { type: 'checkbox', checked: true }) as HTMLInputElement);
  return el('div.tick-list', {}, ...items.map((t, i) => el('label.toggle', {}, ticks[i], t)),
    el('button', { type: 'button', onclick: () => { const picked = ticks.flatMap((t, i) => (t.checked ? [i] : [])); if (picked.length) hand(picked); } }, go));
}

/** What other people wrote back about a work (plan-2.1.md K253), sorted into changes to tick and questions to answer. */
export function feedback(api: LamplightApi, w: { id: string; title: string }): HTMLElement {
  const said = el('textarea', { rows: 4, maxlength: 12_000, placeholder: F.hint, 'aria-label': F.open }) as HTMLTextAreaElement;
  const out = el('div', { 'aria-live': 'polite' });
  const go = el('button', { type: 'button', onclick: async () => {
    if (!said.value.trim()) return said.focus();
    (go as HTMLButtonElement).disabled = true;
    out.replaceChildren(el('div.hint', {}, F.sorting));
    const r = await api.sortFeedback(w.id, said.value).catch(() => ({ end: 'trouble' as const }));
    (go as HTMLButtonElement).disabled = false;
    if ('end' in r) return out.replaceChildren(el('div.hint', {}, endOf(r.end)));
    sorted.set(w.id, r);
    draw();
  } }, F.go);
  const draw = () => {
    const r = sorted.get(w.id);
    if (!r) return;
    const kept = sorted.note(w.id, () => { out.replaceChildren(); said.focus(); });
    if (kept) out.before(kept);
    const answers = r.questions.map((q) => el('input', { type: 'text', maxlength: 300, 'aria-label': q, placeholder: F.answer }) as HTMLInputElement);
    out.replaceChildren(
      ...(r.questions.length ? [el('div', {}, F.questions), ...r.questions.map((q, i) => el('label.feedback-question', {}, q, answers[i]))] : []),
      r.changes.length || r.questions.length ? tickList(r.changes.map((c) => (c.who ? fill(F.from, { text: c.text, who: c.who }) : c.text)), F.hand, (picked) => {
        const lines = [...picked.map((i) => r.changes[i].text), ...r.questions.flatMap((q, i) => (answers[i].value.trim() ? [fill(F.answered, { q, a: answers[i].value.trim() })] : []))];
        handIn(w.id, w.title, fill(F.want, { list: lines.map((l, i) => `${i + 1}. ${l}`).join('\n') }), () => sorted.delete(w.id));
      }) : el('div.hint', {}, F.nothing));
  };
  draw();
  return el('details.ask-work', { open: sorted.has(w.id) }, el('summary', {}, F.open), said, go, ' ', el('span.hint', {}, strings.ui.askWork.cost), out);
}

/** The ticked slips as changes to whole lines: several on one line go in one after the other. */
function changesOf(fixes: readonly Fix[]): WordChange[] {
  const lines = new Map<number, WordChange>();
  for (const f of fixes) {
    const c = lines.get(f.i) ?? { i: f.i, was: f.line, now: f.line };
    lines.set(f.i, { ...c, now: c.now.replace(f.was, () => f.now) });
  }
  return [...lines.values()].filter((c) => c.now !== c.was);
}

/** Slips of the pen in a work (plan-2.1.md K254), put right in the file itself where that can be done, else by the staff. `done` after a change. */
export function proof(api: LamplightApi, w: { id: string; title: string }, done: () => void): HTMLElement {
  const box = el('div.look-over', { 'aria-live': 'polite' });
  const ask = (label: string) => el('span', {}, el('button.link', { type: 'button', onclick: () => void look() }, label), ' ', el('span.hint', {}, strings.ui.askWork.cost));
  const look = async () => {
    box.replaceChildren(el('div.hint', {}, P.looking));
    const r = await api.proofread(w.id).catch(() => ({ end: 'trouble' as const }));
    if ('end' in r) return box.replaceChildren(el('div.hint', {}, endOf(r.end)), ask(P.again));
    if (!r.fixes.length) return box.replaceChildren(el('div', {}, P.clean), ask(P.again));
    const show = (f: Fix) => `${f.was} \u2192 ${f.now || P.gone}${f.why ? ` (${f.why})` : ''}`;
    const said = el('div.hint', { role: 'status' });
    box.replaceChildren(el('div', {}, fill(P.found, { n: String(r.fixes.length) })), tickList(r.fixes.map(show), r.byHand ? P.fix : P.hand, async (picked) => {
      const list = picked.map((i) => r.fixes[i]);
      if (!r.byHand) return handIn(w.id, w.title, fill(P.want, { list: list.map((f, i) => `${i + 1}. ${f.was} \u2192 ${f.now || P.gone}`).join('\n') }), () => {});
      const how = await api.changeWords(w.id, changesOf(list));
      if (how !== 'done') return void (said.textContent = strings.ui.ownWords[how]);
      sfx('success');
      done();
    }), said);
  };
  box.append(ask(P.open));
  return box;
}

/** What each neighbour said of each work. */
const readings = new Answers<Reading>('reading');

/** A neighbour asked to read it (plan-2.1.md K255): what they took from it, and where they stopped, to tick and hand in. */
export function neighbours(api: LamplightApi, w: { id: string; title: string }): HTMLElement {
  const out = el('div', { 'aria-live': 'polite' });
  const draw = (who: Reader) => {
    const r = readings.get(`${w.id} ${who}`);
    if (!r) return;
    out.replaceChildren(readings.note(`${w.id} ${who}`, () => out.replaceChildren()) ?? '', el('p.ask-a', {}, fill(strings.ui.stories.line, { who: strings.guests[who], text: r.says })),
      r.stuck.length ? tickList(r.stuck.map((x) => (x.where ? fill(N.at, { where: x.where, change: x.change }) : x.change)), F.hand, (picked) => handIn(w.id, w.title,
        fill(N.want, { who: strings.guests[who], list: picked.map((i, k) => `${k + 1}. ${fill(N.at, { where: r.stuck[i].where, change: r.stuck[i].change })}`).join('\n') }), () => readings.delete(`${w.id} ${who}`))) : el('div.hint', {}, N.smooth));
  };
  const buttons = READERS.map((who) => el('button.kind-chip', { type: 'button', title: N.eyes[who], onclick: async () => {
    if (readings.has(`${w.id} ${who}`)) return draw(who);
    buttons.forEach((b) => { (b as HTMLButtonElement).disabled = true; });
    out.replaceChildren(el('div.hint', {}, fill(N.reading, { who: strings.guests[who] })));
    const r = await api.neighbourReads(w.id, who).catch(() => ({ end: 'trouble' as const }));
    buttons.forEach((b) => { (b as HTMLButtonElement).disabled = false; });
    if ('end' in r) return out.replaceChildren(el('div.hint', {}, endOf(r.end)));
    readings.set(`${w.id} ${who}`, r);
    draw(who);
  } }, strings.guests[who]));
  return el('details.ask-work', {}, el('summary', {}, N.open), el('div.kind-chips', { role: 'group', 'aria-label': N.open }, ...buttons), el('div.hint', {}, `${N.about} ${strings.ui.askWork.cost}`), out);
}

/** Who opens a slip for what could follow a work (plan-2.1.md K261), the work handed over with it. */
let follow: (id: string, step: NextStep) => void = () => {};
export const onFollow = (f: typeof follow) => { follow = f; };
/** What was drawn out of each work. */
const drawn = new Answers<Drawn>('drawn');
/** Ticked questions and answers put into the study cards (plan-2.1.md K74), in a deck named after the work. */
function toDeck(api: LamplightApi, title: string, cards: readonly QA[]): HTMLElement {
  const said = el('div.hint', { role: 'status' });
  return el('div', {}, tickList(cards.map((c) => fill(D.card, c)), D.toDeck, async (picked) => {
    const desk = await api.changeDesk({ do: 'addDeck', name: [...title].slice(0, 40).join(''), text: '', cards: picked.map((i) => cards[i]) });
    said.textContent = desk ? fill(D.inDeck, { n: String(picked.length) }) : D.deckFull;
    if (desk) sfx('success');
  }), said);
}
const SHOW: Record<DrawnKind, (api: LamplightApi, w: { id: string; title: string }, d: Drawn) => (Node | null)[]> = {
  cards: (api, w, d) => ('cards' in d ? [toDeck(api, w.title, d.cards)] : []),
  // What will be asked (plan-2.1.md K257): the answer stays covered until it is wanted, so that it can be tried first.
  questions: (api, w, d) => ('questions' in d ? [
    ...d.questions.map((x) => el('details.likely', {}, el('summary', {}, x.q), el('p', {}, x.a))),
    d.gaps.length ? el('div', {}, el('div', {}, D.gaps), tickList(d.gaps, D.fillGaps, (picked) => handIn(w.id, w.title, fill(D.gapsWant, { list: picked.map((i, k) => `${k + 1}. ${d.gaps[i]}`).join('\n') }), () => drawn.delete(`${w.id} questions`)))) : null,
    el('details', {}, el('summary', {}, D.practise), toDeck(api, w.title, d.questions)),
  ] : []),
  short: (api, _w, d) => ('line' in d ? [[D.line, d.line], [D.paragraph, d.paragraph], [D.points, d.points.map((p, i) => `${i + 1}. ${p}`).join('\n')]].filter(([, t]) => t).map(([name, t]) => el('div.said-short', {}, el('b', {}, name),
    el('button.link', { type: 'button', onclick: (e: Event) => { void api.copyText(t); (e.target as HTMLElement).textContent = strings.ui.askWork.copied; } }, strings.ui.askWork.copy), el('p', {}, t))) : []),
  next: (_api, w, d) => ('next' in d ? d.next.map((n) => el('div.next-step', {}, el('p', {}, n.want), el('div.hint', {}, [n.kind ? (strings.ui.templates as unknown as Record<string, string>)[n.kind] : '', n.why].filter(Boolean).join(' \u00B7 ')),
    el('button', { type: 'button', onclick: () => follow(w.id, n) }, D.follow))) : []),
  // Words that need a word themselves (plan-2.1.md K321): put at the end of the work, or learnt.
  terms: (api, w, d) => {
    if (!('terms' in d)) return [];
    if (!d.terms.length) return [el('div', {}, D.noTerms)];
    const lines = d.terms.map((t) => fill(D.term, t));
    return [tickList(lines, D.termsGo, (picked) => handIn(w.id, w.title, fill(D.termsWant, { list: picked.map((i) => `- ${lines[i]}`).join('\n') }), () => {})),
      el('details', {}, el('summary', {}, D.termsLearn), toDeck(api, w.title, d.terms))];
  },
  // What is to be done, up on the board with its day (plan-2.1.md K320).
  todo: (api, w, d) => {
    if (!('todo' in d)) return [];
    if (!d.todo.length) return [el('div', {}, D.noTodo)];
    const lines = d.todo.map((t) => [t.what, t.who, t.due].filter(Boolean).join(' \u00B7 '));
    const said = el('div.hint', { role: 'status' });
    return [tickList(lines, D.todoGo, async (picked) => {
      let n = 0;
      for (const i of picked) { const t = d.todo[i]; if (await api.changeDesk({ do: 'addNote', text: t.who ? fill(D.todoWho, { what: t.what, who: t.who }) : t.what, work: w.id, ...(t.due ? { due: t.due } : {}) })) n++; }
      said.textContent = n < picked.length ? fill(D.todoFull, { n: String(n) }) : fill(D.todoDone, { n: String(n) });
      if (n) sfx('success');
    }), el('button.link', { type: 'button', onclick: (e: Event) => { void api.copyText(lines.map((l) => `\u25A1 ${l}`).join('\n')); (e.target as HTMLElement).textContent = strings.ui.askWork.copied; } }, D.claimsCopyAll), said];
  },
  check: (api, w, d) => {
    if (!('claims' in d)) return [];
    if (!d.claims.length) return [el('div', {}, D.noClaims)];
    const lines = d.claims.map((c) => fill(D.claim, { kind: D.claimKinds[c.kind], says: c.says, why: c.why }));
    return [el('div.hint', {}, D.claimsNote), tickList(lines, D.claimsGo, (picked) => handIn(w.id, w.title, fill(D.claimsWant, { list: picked.map((i, k) => `${k + 1}. ${lines[i]}`).join('\n') }), () => drawn.delete(`${w.id} check`))),
      el('button.link', { type: 'button', onclick: (e: Event) => { void api.copyText(lines.map((l) => `\u25A1 ${l}`).join('\n')); (e.target as HTMLElement).textContent = strings.ui.askWork.copied; } }, D.claimsCopy)];
  },
};

/** Things made out of a work by reading it (plan-2.1.md K256 to K258): a click asks for one, and it is kept. */
export function drawOut(api: LamplightApi, w: { id: string; title: string }): HTMLElement {
  const out = el('div', { 'aria-live': 'polite' });
  const kinds = Object.keys(SHOW) as DrawnKind[];
  const show = (what: DrawnKind) => { const d = drawn.get(`${w.id} ${what}`); if (d) out.replaceChildren(drawn.note(`${w.id} ${what}`, () => out.replaceChildren()) ?? '', ...SHOW[what](api, w, d).filter((n): n is Node => n !== null)); return !!d; };
  const buttons = kinds.map((what) => el('button.kind-chip', { type: 'button', title: D.hints[what], onclick: async () => {
    if (show(what)) return;
    buttons.forEach((b) => { (b as HTMLButtonElement).disabled = true; });
    out.replaceChildren(el('div.hint', {}, D.working));
    const r = await api.drawFrom(w.id, what).catch(() => ({ end: 'trouble' as const }));
    buttons.forEach((b) => { (b as HTMLButtonElement).disabled = false; });
    if ('end' in r) return out.replaceChildren(el('div.hint', {}, endOf(r.end)));
    drawn.set(`${w.id} ${what}`, r);
    show(what);
  } }, D.kinds[what]));
  return el('details.ask-work', {}, el('summary', {}, D.open), el('div.kind-chips', { role: 'group', 'aria-label': D.open }, ...buttons), el('div.hint', {}, strings.ui.askWork.cost), out);
}
