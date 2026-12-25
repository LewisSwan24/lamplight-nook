import { strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.screenshot;
/** What can be done with the piece that was cut out. */
type Then = { hand: (png: string) => void; draw: (png: string) => void; copy: (png: string) => void };

/** What is on the screen behind the shop, taken once and cut to the part that matters (plan-2.1.md K340). */
export async function showScreenshot(api: LamplightApi, then: Then) {
  const taken = await api.shotOfScreen();
  const said = el('p.hint', { role: 'status' }, taken ? S.about : S.cannot);
  const again = el('button', { type: 'button', onclick: () => void showScreenshot(api, then) }, S.again);
  const card = (...more: (Node | null)[]) => replaceOpen(el('div.card.paper.shot-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said, ...more));
  if (!taken) return card(el('div.actions', {}, again));
  const img = el('img', { alt: S.picture, src: taken, draggable: false }) as HTMLImageElement;
  await img.decode().catch(() => {});
  const [w, h] = [img.naturalWidth, img.naturalHeight];
  let part = { x: 0, y: 0, w, h };
  let from: [number, number] | null = null;
  const frame = el('div.shot-frame', { hidden: true });
  const stage = el('div.shot-stage', {}, img, frame) as HTMLDivElement;
  const draw = () => {
    frame.hidden = part.w === w && part.h === h;
    frame.style.cssText = `left:${(part.x / w) * 100}%;top:${(part.y / h) * 100}%;width:${(part.w / w) * 100}%;height:${(part.h / h) * 100}%`;
    whole.disabled = frame.hidden;
  };
  const at = (e: PointerEvent): [number, number] => {
    const b = img.getBoundingClientRect();
    return [Math.min(w, Math.max(0, ((e.clientX - b.left) / b.width) * w)), Math.min(h, Math.max(0, ((e.clientY - b.top) / b.height) * h))];
  };
  stage.addEventListener('pointerdown', (e) => { if (e.button) return; stage.setPointerCapture(e.pointerId); from = at(e); });
  stage.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [x, y] = at(e);
    part = { x: Math.round(Math.min(x, from[0])), y: Math.round(Math.min(y, from[1])), w: Math.round(Math.abs(x - from[0])), h: Math.round(Math.abs(y - from[1])) };
    draw();
  });
  const end = () => {
    if (!from) return;
    from = null;
    // A click takes nothing away.
    if (part.w < 8 || part.h < 8) part = { x: 0, y: 0, w, h };
    draw();
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  const whole = el('button', { type: 'button', onclick: () => { part = { x: 0, y: 0, w, h }; draw(); } }, S.whole) as HTMLButtonElement;
  const png = () => {
    const c = el('canvas', { width: part.w, height: part.h }) as HTMLCanvasElement;
    c.getContext('2d')!.drawImage(img, part.x, part.y, part.w, part.h, 0, 0, part.w, part.h);
    return c.toDataURL('image/png');
  };
  card(stage, el('div.actions', {}, again, whole,
    el('button', { type: 'button', onclick: async () => { if (await api.exportPicture(png(), S.file)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.picture.save),
    el('button', { type: 'button', onclick: () => then.copy(png()) }, S.copy), el('button', { type: 'button', onclick: () => then.draw(png()) }, S.draw),
    offer(el('button.default', { type: 'button', 'data-hands': '', onclick: () => then.hand(png()) }, strings.ui.flatten.hand), () => png(), () => S.file)));
  draw();
}
