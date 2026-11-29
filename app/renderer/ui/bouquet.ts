import bouquetUrl from '../../../assets/sprites/bouquet.png';
import bouquetData from '../../../assets/sprites/bouquet.json';
import { BOUQUET, bouquetPieces, MAX_STEMS, VASES, type Bouquet, type VaseId } from '../../shared/bouquet';
import type { Bunch, FlowerId } from '../../shared/flowers';
import { RECIPIENTS, type Recipient } from '../../shared/gift';
import { strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * Making up a bunch to take home (plan-2.0.md J28): one stem each of up to three kinds from today's stand, a vase, and
 * the bunch drawn as it will stand on the table at home. Once today's is made the card shows it at the top. Or it is
 * sent to one of the neighbours with a shop (J32), one a day apart from the one taken home.
 */
const FRAMES = (bouquetData as { frames: Record<string, number[]> }).frames;
const SHEET_W = Math.max(...Object.values(FRAMES).map(([x, , w]) => x + w));
const SCALE = 3;

/** One frame of bouquet.png, at `x`, `y` in its box when `placed`. */
function piece(frame: string, placed?: { x: number; y: number }): HTMLElement {
  const [x, y, w, h] = FRAMES[frame];
  const at = placed ? `position:absolute;left:${placed.x * SCALE}px;top:${placed.y * SCALE}px;` : 'display:inline-block;';
  return el('span.bouquet-piece', {
    'data-frame': frame,
    style: `${at}background-image:url(${bouquetUrl});background-size:${SHEET_W * SCALE}px auto;background-position:-${x * SCALE}px -${y * SCALE}px;width:${w * SCALE}px;height:${h * SCALE}px;image-rendering:pixelated`,
  });
}

/** The whole bouquet as it will stand on the table. */
export function bouquetPicture(b: Pick<Bouquet, 'vase' | 'stems'>, day: string): HTMLElement {
  return el('div.bouquet-picture', { style: `position:relative;width:${BOUQUET.w * SCALE}px;height:${BOUQUET.h * SCALE}px` },
    ...bouquetPieces(b, day).map((p) => piece(p.frame, p)));
}

export function showBouquetCard(
  at: { day: string; can: Bunch[]; today: Bouquet | null; sent: boolean },
  take: (flowers: FlowerId[], vase: VaseId) => Promise<void>,
  send: (flowers: FlowerId[], vase: VaseId, to: Recipient) => Promise<void>,
) {
  const B = strings.ui.bouquet;
  const G = strings.ui.gift;
  const names = strings.ui.flowers.names as Record<string, string>;
  const made = at.today ? [el('p.bouquet-note', {}, B.already), bouquetPicture(at.today, at.day)] : [];
  const card = (...body: (HTMLElement | string)[]) => replaceOpen(el('div.card.paper.bouquet-card', {},
    closeButton(), el('div.card-scroll', {}, el('div.card-title', {}, B.title), ...made, ...body)));
  if (at.today && at.sent) return card(el('p.gift-note', {}, G.already));
  if (!at.can.length) return card(el('p.bouquet-note', {}, B.none));

  const picked: FlowerId[] = [];
  let vase: VaseId = 'glass';
  const preview = el('div.bouquet-preview', {});
  const note = el('p.bouquet-note', { 'aria-live': 'polite' });
  const go = el('button.primary.bouquet-take', { type: 'button', disabled: true }, B.take) as HTMLButtonElement;
  const sends = RECIPIENTS.map((to) => el('button.gift-send', { type: 'button', disabled: true, 'data-to': to }, G.to[to]) as HTMLButtonElement);
  const redraw = () => {
    preview.replaceChildren(...(picked.length ? [bouquetPicture({ vase, stems: picked.map((f) => at.can.find((b) => b.flower === f)!) }, at.day)] : []));
    go.disabled = !picked.length;
    for (const s of sends) s.disabled = !picked.length || at.sent;
  };
  const chips = at.can.map((b) => {
    const chip = el('button.bouquet-flower', { type: 'button', 'aria-pressed': 'false', 'data-flower': b.flower },
      piece(`sprig-${b.flower}-open`), el('span', {}, names[b.flower])) as HTMLButtonElement;
    chip.onclick = () => {
      const i = picked.indexOf(b.flower);
      if (i >= 0) picked.splice(i, 1);
      else if (picked.length >= MAX_STEMS) return void (note.textContent = B.full);
      else picked.push(b.flower);
      note.textContent = '';
      chip.setAttribute('aria-pressed', String(i < 0));
      redraw();
    };
    return chip;
  });
  const vases = VASES.map((v) => {
    const button = el('button.bouquet-vase', { type: 'button', 'aria-pressed': String(v === vase), 'data-vase': v }, piece(`vase-${v}`), el('span', {}, B.vases[v])) as HTMLButtonElement;
    button.onclick = () => {
      vase = v;
      for (const other of Array.from(vasesRow.querySelectorAll('.bouquet-vase'))) other.setAttribute('aria-pressed', String(other === button));
      redraw();
    };
    return button;
  });
  const vasesRow = el('div.bouquet-vases', { role: 'group', 'aria-label': B.vase }, ...vases);
  go.onclick = async () => {
    go.disabled = true;
    await take([...picked], vase);
    closePanel();
  };
  for (const s of sends) {
    s.onclick = async () => {
      for (const other of sends) other.disabled = true;
      await send([...picked], vase, s.dataset.to as Recipient);
      closePanel();
    };
  }
  card(
    el('p.bouquet-intro', {}, B.intro),
    el('h4.bouquet-heading', {}, B.pick),
    el('div.bouquet-flowers', { role: 'group', 'aria-label': B.pick }, ...chips),
    el('h4.bouquet-heading', {}, B.vase),
    vasesRow,
    preview,
    note,
    ...(at.today ? [] : [go]),
    el('h4.bouquet-heading', {}, G.heading),
    el('div.gift-sends', { role: 'group', 'aria-label': G.heading }, ...sends),
    el('p.gift-note', {}, at.sent ? G.already : ''),
  );
}
