import { fill, strings } from '../../shared/i18n';
import type { HandOver, LamplightApi, Material } from '../../shared/types';
import { el } from './dom';
import { refusalText } from './panels';

/** Files handed over along with something said (plan-2.1.md K197, K230): picked, dropped on the card, or pasted. `items` is filled as they come. */
export function moreFiles(api: LamplightApi, items: Material[], label: string): { row: HTMLElement; listen: (card: HTMLElement) => void } {
  const tags = el('div.material-tags');
  const refused = el('div.hint', { role: 'status' });
  const draw = () => tags.replaceChildren(...items.map((m) => el('span.material-tag', {}, m.name,
    el('button.material-remove', { type: 'button', 'aria-label': fill(strings.ui.materials.remove, { name: m.name }), onclick: () => { items.splice(items.indexOf(m), 1); draw(); } }, '\u00D7'))));
  const took = (r: HandOver) => { items.push(...r.items); refused.textContent = r.refused.map(refusalText).join(' '); draw(); };
  const add = async (paths: string[] | null) => took(await api.handOver(paths, items));
  const listen = (card: HTMLElement) => {
    card.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); });
    card.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); const paths = api.pathsOf(Array.from((e as DragEvent).dataTransfer?.files ?? [])); if (paths.length) void add(paths); });
    card.addEventListener('paste', (e) => {
      const all = Array.from((e as ClipboardEvent).clipboardData?.files ?? []);
      const paths = api.pathsOf(all);
      const picture = all.find((f) => f.type.startsWith('image/'));
      if (paths.length || picture) e.preventDefault();
      if (paths.length) return void add(paths);
      if (picture) void createImageBitmap(picture).then(async (bitmap) => {
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
        const png = await canvas.convertToBlob({ type: 'image/png' });
        took(await api.pasteMaterial(new Uint8Array(await png.arrayBuffer()), items));
      });
    });
  };
  return { row: el('div.material-row', {}, el('div.material-head', {}, el('button.link.material-add', { type: 'button', onclick: () => void add(null) }, label)), tags, refused), listen };
}
