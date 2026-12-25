import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { handIn } from './picks';

const Z = strings.ui.sizes;
/** Where a picture is wanted most, in pixels. */
export const SIZES = { square: [1080, 1080], phone: [1080, 1920], wide: [1920, 1080], banner: [1500, 500], cover: [1080, 1440], a4: [2480, 3508] } as const;
type SizeId = keyof typeof SIZES;
const SIDE = { min: 100, max: 6000 } as const;

/** One picture laid out again in other sizes (plan-2.1.md K264), handed in as a round of changes; the one there is stays. */
export function otherSizes(w: { id: string; title: string }): HTMLElement {
  const ids = Object.keys(SIZES) as SizeId[];
  const ticks = ids.map(() => el('input', { type: 'checkbox' }) as HTMLInputElement);
  const side = (label: string) => el('input', { type: 'number', min: SIDE.min, max: SIDE.max, step: 1, 'aria-label': label, placeholder: label }) as HTMLInputElement;
  const [wide, high] = [side(Z.width), side(Z.height)];
  const said = el('span.hint', { role: 'status' });
  const go = () => {
    const own = [wide, high].map((x) => Math.round(Number(x.value)));
    if ((wide.value || high.value) && own.some((n) => !(n >= SIDE.min && n <= SIDE.max))) return void (said.textContent = fill(Z.range, { min: String(SIDE.min), max: String(SIDE.max) }));
    const list = [...ids.filter((_, i) => ticks[i].checked).map((id) => fill(Z.line, { name: Z.names[id], w: String(SIZES[id][0]), h: String(SIZES[id][1]) })), ...(wide.value && high.value ? [fill(Z.line, { name: Z.own, w: String(own[0]), h: String(own[1]) })] : [])];
    if (!list.length) return void (said.textContent = Z.none);
    handIn(w.id, w.title, fill(Z.want, { list: list.map((l) => `- ${l}`).join('\n') }), () => {});
  };
  return el('details.ask-work', {}, el('summary', {}, Z.open), el('div.hint', {}, Z.about),
    ...ids.map((id, i) => el('label.toggle', {}, ticks[i], fill(Z.line, { name: Z.names[id], w: String(SIZES[id][0]), h: String(SIZES[id][1]) }))),
    el('div.own-size', {}, Z.own, ' ', wide, ' \u00D7 ', high), el('button', { type: 'button', onclick: go }, Z.go), ' ', said);
}
