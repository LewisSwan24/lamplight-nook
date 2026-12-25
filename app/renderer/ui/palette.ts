import { CARD_NAME_CHARS } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { contrast, fiveOf, inkOn, mainColours, WAYS, type Way } from '../../shared/palette';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.palette;

/** Five colours that go together (plan-2.1.md K151), out of one or out of a picture; kept as an info card, they go in with a slip. */
export function showPalette(api: LamplightApi) {
  let way: Way | null = 'near';
  let five: string[] = [];
  const said = el('p.hint', { role: 'status' });
  const base = el('input', { type: 'color', value: '#c98a2b', 'aria-label': P.base, oninput: () => { way ??= 'near'; make(); } }) as HTMLInputElement;
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', 'aria-label': P.fromPicture }) as HTMLInputElement;
  const row = el('div.palette');
  const table = el('ul.palette-pairs');
  const draw = () => {
    row.replaceChildren(...five.map((c, i) => {
      const pick = el('input', { type: 'color', value: c, 'aria-label': fill(P.change, { n: String(i + 1) }), onchange: () => { five[i] = pick.value; draw(); } }) as HTMLInputElement;
      return el('div.palette-one', { style: `background:${c};color:${inkOn(c)}` }, el('button', { type: 'button', title: P.copy, onclick: async () => { await api.copyText(c); said.textContent = fill(P.copied, { colour: c }); } }, c), pick);
    }));
    // The dark words on the light ones, and the first on the last: what can be read and what cannot.
    const [paper, ink] = [five[0], five[five.length - 1]];
    const pairs = five.length > 1 ? [[ink, paper], ...five.slice(1, -1).flatMap((c) => [[c, paper], [inkOn(c), c]])] : [];
    table.replaceChildren(...pairs.map(([words, on]) => { const n = contrast(words, on); return el('li', {}, el('span.palette-sample', { style: `background:${on};color:${words}` }, P.sample), el('span', {}, `${n.toFixed(1)} \u00B7 ${n >= 4.5 ? P.good : n >= 3 ? P.large : P.poor}`)); }));
  };
  const make = () => { if (way) five = fiveOf(base.value, way); mark(); draw(); };
  const ways = WAYS.map((w) => el('button.kind-chip', { type: 'button', onclick: () => { way = w; make(); } }, P.ways[w]));
  const mark = () => ways.forEach((b, i) => b.setAttribute('aria-pressed', String(WAYS[i] === way)));
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const bitmap = f && await createImageBitmap(f, { resizeWidth: 120, resizeQuality: 'medium' }).catch(() => null);
    if (!bitmap) return void (said.textContent = strings.ui.picture.cannot);
    const g = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    g.drawImage(bitmap, 0, 0);
    five = mainColours(g.getImageData(0, 0, bitmap.width, bitmap.height).data);
    bitmap.close();
    way = null;
    mark();
    said.textContent = '';
    draw();
  });
  const name = el('input', { type: 'text', maxlength: CARD_NAME_CHARS, value: P.cardName, 'aria-label': P.name }) as HTMLInputElement;
  const keep = async () => { said.textContent = await api.changeDesk({ do: 'saveCard', name: name.value.trim() || P.cardName, text: fill(P.cardText, { list: five.join(strings.app.listSeparator), paper: five[0], ink: five[five.length - 1] }) }) ? P.kept : strings.ui.cards.full; };
  replaceOpen(el('div.card.paper.palette-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title),
    el('div.palette-from', {}, el('label', {}, P.base, base), el('div.kind-chips', { role: 'group', 'aria-label': P.title }, ...ways)), el('label.palette-file', {}, P.fromPicture, file), row, el('div.card-scroll', {}, table), said,
    el('div.actions', {}, name, el('button.default', { type: 'button', disabled: false, onclick: () => void keep() }, P.keep))));
  make();
}
