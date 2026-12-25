import { linesOf } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';

/** Lines that have places of their own (plan-2.1.md K508): where one would go, null for one that stays here, and putting it there. */
export type Sorted = { of: (line: string) => string | null; stays: string; put: (line: string) => Promise<boolean> };

/**
 * A list pasted where one thing is written (plan-2.1.md K78): asks whether it is one of each, or all in one line as the
 * box would have it. The question stands right under the box.
 */
export function offerLines(box: HTMLInputElement, make: (lines: string[]) => Promise<unknown>, have: () => Promise<number>, sorted?: Sorted) {
  const L = strings.ui.lines;
  const ask = el('div.lines-ask', { role: 'status', hidden: true });
  box.addEventListener('paste', (e) => {
    const pasted = e.clipboardData?.getData('text') ?? '';
    const lines = linesOf(pasted);
    if (lines.length < 2) return;
    e.preventDefault();
    const done = () => { ask.hidden = true; ask.replaceChildren(); box.focus(); };
    const each = el('button.sticker', { type: 'button', onclick: async () => {
      const before = await have();
      await make(lines);
      const rest = lines.slice(await have() - before);
      if (!rest.length) return done();
      // The list is full: what found no room is said, and can be taken along (plan-2.1.md K479).
      const copy = el('button', { type: 'button', onclick: async () => { await window.lamplight.copyText(rest.join('\n')); done(); } }, L.copyRest);
      ask.replaceChildren(el('span', {}, fill(L.rest, { n: String(lines.length - rest.length), more: String(rest.length) })), copy, el('button.link', { type: 'button', onclick: done }, L.leave));
      copy.focus();
    } }, fill(L.each, { n: String(lines.length) }));
    // Jotted down through the day: money, numbers and things to buy each go where they belong, once it is seen where that is.
    const places = lines.map((l) => sorted?.of(l) ?? null);
    const n = places.filter(Boolean).length;
    const sort = sorted && n ? el('button.sticker', { type: 'button', onclick: () => {
      const go = el('button.sticker', { type: 'button', onclick: async () => {
        go.disabled = true;
        const rest: string[] = [];
        for (const l of lines) if (!await sorted.put(l)) rest.push(l);
        const copy = rest.length ? el('button', { type: 'button', onclick: async () => { await window.lamplight.copyText(rest.join('\n')); done(); } }, L.copyRest) : null;
        ask.replaceChildren(el('span', {}, rest.length ? fill(L.rest, { n: String(lines.length - rest.length), more: String(rest.length) }) : fill(L.sorted, { n: String(lines.length) })), ...(copy ? [copy] : []), el('button.link', { type: 'button', onclick: done }, L.fine));
      } }, L.sortGo) as HTMLButtonElement;
      ask.replaceChildren(el('ul.lines-places', {}, ...lines.map((l, i) => el('li', {}, el('span', {}, l), ' \u2192 ', el('span.hint', {}, places[i] ?? sorted.stays)))), go, el('button.link', { type: 'button', onclick: done }, L.leave));
      go.focus();
    } }, fill(L.sort, { n: String(n) })) : null;
    ask.replaceChildren(el('span', {}, fill(L.found, { n: String(lines.length) })), ...(sort ? [sort] : []), each,
      el('button.link', { type: 'button', onclick: () => { box.value = `${box.value} ${lines.join(L.join)}`.trim().slice(0, box.maxLength); done(); } }, L.one),
      el('button.link', { type: 'button', onclick: done }, L.leave));
    ask.hidden = false;
    (sort ?? each).focus();
  });
  return ask;
}
