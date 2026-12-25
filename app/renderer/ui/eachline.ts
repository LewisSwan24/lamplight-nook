import type { DeskChange } from '../../shared/desk';
import { linesOf } from '../../shared/desk';
import { eachLine, type ListedIn } from '../../shared/eachline';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';

/**
 * A list pasted into the box of a card that keeps one thing at a time (plan-2.1.md K525): each line is shown as it was
 * read, to be put in or left. It stands under the form; one line pasted is pasted as ever.
 */
export function takeLines(api: LamplightApi, box: HTMLElement, to: ListedIn, today: string, change: (c: DeskChange) => Promise<unknown>, id?: () => string | undefined): HTMLElement {
  const L = strings.ui.lines;
  const ask = el('div.lines-ask', { role: 'status', hidden: true });
  box.addEventListener('paste', async (e) => {
    const lines = linesOf(e.clipboardData?.getData('text') ?? '');
    if (lines.length < 2) return;
    e.preventDefault();
    const desk = await api.desk();
    const which = id?.();
    const read = lines.map((l) => ({ l, as: eachLine(to, l, desk, today, which) }));
    const good = read.filter((x) => x.as).length;
    const done = () => { ask.hidden = true; ask.replaceChildren(); box.focus(); };
    const go = el('button.sticker', { type: 'button', disabled: !good, onclick: async () => {
      go.disabled = true;
      const rest: string[] = [];
      for (const { l } of read) {
        // Read again each time: a line may name what the one before has put in.
        const as = eachLine(to, l, await api.desk(), today, which);
        if (!as || !await change(as.change)) rest.push(l);
      }
      const n = String(lines.length - rest.length);
      const copy = rest.length ? el('button', { type: 'button', onclick: async () => { await api.copyText(rest.join('\n')); done(); } }, L.copyRest) : null;
      const fine = el('button.link', { type: 'button', onclick: done }, L.fine);
      ask.replaceChildren(el('span', {}, rest.length ? fill(L.tookSome, { n, more: String(rest.length) }) : fill(L.sorted, { n })), ...(copy ? [copy] : []), fine);
      fine.focus();
    } }, fill(L.take, { n: String(good) })) as HTMLButtonElement;
    const leave = el('button.link', { type: 'button', onclick: done }, L.leave);
    ask.replaceChildren(el('span', {}, fill(L.found, { n: String(lines.length) })), el('ul.lines-places', {}, ...read.map(({ l, as }) => el('li', {}, as ? as.what : el('span.hint', {}, `${l} \u2014 ${L.unread}`)))), go, leave);
    ask.hidden = false;
    (good ? go : leave).focus();
  });
  return ask;
}
