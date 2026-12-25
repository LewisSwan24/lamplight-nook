import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.manyPictures;
const P = strings.ui.picture;
const SIDES = [0, 2400, 1600, 1080, 600] as const;
const KINDS = ['jpeg', 'png', 'webp'] as const;
const MOST = 200;
const read = (blob: Blob) => new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(blob); });

/** Many pictures made smaller, changed to another kind or signed in one go (plan-2.1.md K298). Drawn anew, so where they were taken is not in them any more. */
export function showManyPictures(api: LamplightApi, from: readonly File[] = []) {
  let files: File[] = [];
  let stop = false;
  const pick = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif', 'aria-label': M.pick, onchange: () => take(Array.from(pick.files ?? [])) }) as HTMLInputElement;
  const take = (all: readonly File[]) => {
    files = all.slice(0, MOST);
    said.textContent = files.length ? fill(all.length > MOST ? M.tooMany : M.picked, { n: String(files.length) }) : M.about;
    go.disabled = !files.length;
  };
  const side = el('select', {}, ...SIDES.map((s) => el('option', { value: s }, s ? String(s) : P.whole))) as HTMLSelectElement;
  side.value = '1600';
  const kind = el('select', {}, ...KINDS.map((k) => el('option', { value: k }, k === 'jpeg' ? 'JPG' : k === 'png' ? 'PNG' : 'WebP'))) as HTMLSelectElement;
  const sign = el('input', { type: 'text', maxlength: 40, placeholder: M.signHint }) as HTMLInputElement;
  const said = el('p.hint', { role: 'status' }, M.about);
  const bar = el('progress', { hidden: true, max: 1, value: 0, 'aria-label': M.title }) as unknown as HTMLProgressElement;
  const make = async (f: File): Promise<string | null> => {
    const bitmap = await createImageBitmap(f).catch(() => null);
    if (!bitmap) return null;
    const k = Number(side.value) ? Math.min(1, Number(side.value) / Math.max(bitmap.width, bitmap.height)) : 1;
    const canvas = el('canvas', { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    if (kind.value === 'jpeg') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, canvas.width, canvas.height); }
    g.imageSmoothingQuality = 'high';
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const words = sign.value.trim();
    if (words) {
      const size = Math.max(12, Math.round(Math.min(canvas.width, canvas.height) / 24));
      g.font = `600 ${size}px 'Microsoft YaHei', 'Segoe UI', sans-serif`;
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      // Read on light and on dark alike.
      g.lineWidth = Math.max(2, size / 6);
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      g.fillStyle = '#ffffff';
      const [x, y] = [canvas.width - size * 0.7, canvas.height - size * 0.6];
      g.strokeText(words, x, y, canvas.width - size * 1.4);
      g.fillText(words, x, y, canvas.width - size * 1.4);
    }
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, `image/${kind.value}`, 0.9));
    return blob && read(blob);
  };
  const go = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    if (!(await api.picturesInto())) return;
    go.disabled = pick.disabled = true;
    bar.hidden = false;
    bar.max = files.length;
    const bad: string[] = [];
    let n = 0;
    for (const f of files) {
      if (stop) return;
      const data = await make(f);
      if (data && await api.pictureInto(data, f.name.replace(/\.[^.]+$/, ''))) n++;
      else bad.push(f.name);
      bar.value = n + bad.length;
      said.textContent = fill(M.going, { n: String(n + bad.length), all: String(files.length) });
    }
    go.disabled = pick.disabled = false;
    bar.hidden = true;
    sfx('success');
    said.textContent = fill(M.done, { n: String(n) }) + (bad.length ? fill(M.bad, { list: bad.slice(0, 5).join(M.join), n: String(bad.length) }) : '');
    void api.picturesDone();
  } }, M.go) as HTMLButtonElement;
  const card = el('div.card.paper.picture-card', { role: 'dialog', 'data-tool': 'picture' }, closeButton(), el('div.card-title', {}, M.title), pick, said,
    el('label.slip-blank', {}, el('span', {}, P.side), side), el('label.slip-blank', {}, el('span', {}, P.kind), kind), el('label.slip-blank', {}, el('span', {}, M.sign), sign), bar, el('div.actions', {}, go));
  card.addEventListener('panel-closed', () => { stop = true; });
  replaceOpen(card);
  if (from.length) { take(from); side.focus(); } else pick.focus();
}
