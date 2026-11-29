import pressedUrl from '../../../assets/sprites/pressed.png';
import pressedData from '../../../assets/sprites/pressed.json';
import type { Bouquet } from '../../shared/bouquet';
import { strings } from '../../shared/i18n';
import { bouquetPicture } from './bouquet';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

/**
 * Pressed flowers (plan-2.0.md J40). The card for the bunch at home once every stem has wilted: the bunch as it stands,
 * and a button to press it into the town record. And each kind's pressed slip from pressed.png (scripts/art/pressed.py),
 * for the record's page.
 */
const FRAMES = (pressedData as { frames: Record<string, number[]> }).frames;
const SHEET_W = Math.max(...Object.values(FRAMES).map(([x, , w]) => x + w));
const SCALE = 3;

/** One kind's pressed slip, or nothing for a kind not drawn. */
export function pressedSlip(flower: string): HTMLElement | null {
  const f = FRAMES[flower];
  if (!f) return null;
  const [x, y, w, h] = f;
  return el('span.chronicle-pressed', {
    'data-flower': flower, role: 'img', 'aria-label': strings.ui.pressed.label,
    style: `background-image:url(${pressedUrl});background-size:${SHEET_W * SCALE}px auto;background-position:-${x * SCALE}px -${y * SCALE}px;width:${w * SCALE}px;height:${h * SCALE}px`,
  });
}

/** The wilted bunch, and "press them". `press` resolves true once it is pressed; the card then says so. */
export function showPressCard(b: Bouquet, day: string, press: () => Promise<boolean>) {
  const P = strings.ui.pressed;
  const note = el('p.press-note', { 'aria-live': 'polite' });
  const go = el('button.primary.press-go', { type: 'button' }, P.press) as HTMLButtonElement;
  go.onclick = async () => {
    go.disabled = true;
    if (await press()) {
      note.textContent = P.done;
      go.remove();
    } else {
      go.disabled = false;
    }
  };
  replaceOpen(el('div.card.paper.press-card', {}, closeButton(),
    el('div.card-title', {}, P.title),
    el('p.press-intro', {}, P.intro),
    el('div.press-picture', {}, bouquetPicture(b, day)),
    go, note));
}
