import { THREE_CHARS, threeLeft, threeOn, type Desk, type DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { sfx } from '../audio/sound';
import { el } from './dom';

const T = strings.ui.three;

/** The three things that matter today (plan-2.1.md K76), written and ticked off on the leaf of the calendar. */
export function threeBox(first: Desk, today: string, change: (c: DeskChange) => Promise<Desk | null>): HTMLElement {
  const box = el('section.three');
  const draw = (desk: Desk) => {
    const three = threeOn(desk.three, today);
    const left = threeLeft(desk.three, today);
    const said = el('p.hint', { role: 'status' });
    const tell = (now: Desk) => { const t = threeOn(now.three, today).items.filter((i) => i.text); said.textContent = t.length && t.every((i) => i.done) ? T.all : ''; };
    const rows = three.items.map((item, at) => {
      const words = el('input', { type: 'text', maxlength: THREE_CHARS, value: item.text, placeholder: T.lines[at], 'aria-label': fill(T.one, { n: String(at + 1) }) }) as HTMLInputElement;
      const tick = el('input', { type: 'checkbox', 'aria-label': fill(T.tick, { n: String(at + 1) }), disabled: !item.text }) as HTMLInputElement;
      tick.checked = item.done;
      const row = el(`li${item.done ? '.done' : ''}`, {}, tick, words);
      let kept = item.text;
      words.addEventListener('change', async () => {
        if (words.value.trim() === kept) return;
        const next = await change({ do: 'writeThree', at, text: words.value });
        if (!next) return;
        const now = threeOn(next.three, today).items[at];
        kept = now.text;
        tick.disabled = !now.text;
        tick.checked = now.done;
        row.classList.toggle('done', now.done);
        tell(next);
      });
      // Enter goes on to the next line.
      words.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        (box.querySelectorAll<HTMLInputElement>('input[type=text]')[at + 1] ?? tick).focus();
      });
      tick.addEventListener('change', async () => {
        const next = await change({ do: 'tickThree', at, done: tick.checked });
        if (!next) return;
        row.classList.toggle('done', tick.checked);
        if (tick.checked) sfx('click');
        tell(next);
      });
      return row;
    });
    const carry = left.length && !three.items.some((i) => i.text)
      ? el('button.link', { type: 'button', onclick: async () => { const next = await change({ do: 'carryThree' }); if (next) draw(next); } }, fill(T.carry, { n: String(left.length) })) : null;
    box.replaceChildren(el('h4', {}, T.title), el('ol', {}, ...rows), ...(carry ? [carry] : []), said);
    tell(desk);
  };
  draw(first);
  return box;
}
