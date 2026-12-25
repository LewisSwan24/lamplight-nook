import { el, layer } from './dom';

/** A ruler over whatever is read on a card (plan-2.1.md K371): what is above and below the line under the pointer, or the one the keyboard has come to, is dimmed. */
let band: HTMLElement | null = null;
const inCard = (x: number, y: number) => { const c = Array.from(layer().querySelectorAll<HTMLElement>('.card')).at(-1)?.getBoundingClientRect(); return !!c && x >= c.left && x <= c.right && y >= c.top && y <= c.bottom; };
const at = (y: number | null) => { if (band) { band.hidden = y === null; if (y !== null) band.style.setProperty('--ruler-y', `${Math.round(y)}px`); } };
const onMove = (e: PointerEvent) => at(inCard(e.clientX, e.clientY) ? e.clientY : null);
const onFocus = (e: FocusEvent) => {
  const t = e.target as HTMLElement;
  // Only where the keyboard went: a click has the pointer there already.
  if (!t.matches?.(':focus-visible') || !t.closest('.card')) return;
  const b = t.getBoundingClientRect();
  if (b.height < 160) at(b.top + b.height / 2);
};
export function setRuler(on: boolean) {
  if (on === !!band) return;
  if (on) {
    band = el('div.reading-ruler', { hidden: true, 'aria-hidden': 'true' });
    document.body.append(band);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('focusin', onFocus);
    return;
  }
  band?.remove();
  band = null;
  document.removeEventListener('pointermove', onMove);
  document.removeEventListener('focusin', onFocus);
}
