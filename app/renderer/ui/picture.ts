import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { offer } from './bench';
import { el } from './dom';
import { showManyPictures } from './manypictures';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.picture;
const SIDES = [0, 2400, 1600, 1080, 600] as const;
const SHAPES = [[0, 0], [1, 1], [4, 3], [16, 9], [3, 4], [9, 16]] as const;
const KINDS = ['jpeg', 'png', 'webp'] as const;
const EASES = [0.92, 0.8, 0.6] as const;
const sizeWords = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

/** A picture made smaller, cut, turned or saved as another kind (plan-2.1.md K150). It never leaves the computer, and the one it came from is not touched. */
export function showPicture(api: LamplightApi) {
  const at = { side: 0 as number, shape: 0, turn: 0, kind: 'jpeg' as (typeof KINDS)[number], ease: 0 };
  let from: { bitmap: ImageBitmap; name: string; bytes: number } | null = null;
  let made = '';
  let run = 0;
  const canvas = el('canvas.picture-made', { role: 'img', 'aria-label': P.title }) as HTMLCanvasElement;
  const said = el('p.hint', { role: 'status' }, P.about);
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif', 'aria-label': P.pick }) as HTMLInputElement;
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => { if (from && made && await api.exportPicture(made, from.name)) said.textContent = P.saved; } }, P.save) as HTMLButtonElement;

  const paint = async () => {
    if (!from) return;
    const mine = ++run;
    const { bitmap } = from;
    const across = at.turn % 2 === 1;
    const [w, h] = across ? [bitmap.height, bitmap.width] : [bitmap.width, bitmap.height];
    // The largest piece of that shape, out of the middle.
    const [a, b] = SHAPES[at.shape];
    const [cw, ch] = a ? (w / h > a / b ? [(h * a) / b, h] : [w, (w * b) / a]) : [w, h];
    const k = at.side ? Math.min(1, at.side / Math.max(cw, ch)) : 1;
    canvas.width = Math.max(1, Math.round(cw * k));
    canvas.height = Math.max(1, Math.round(ch * k));
    const g = canvas.getContext('2d')!;
    // Only a PNG or a WebP keeps what can be seen through.
    if (at.kind === 'jpeg') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, canvas.width, canvas.height); }
    g.imageSmoothingQuality = 'high';
    g.translate(canvas.width / 2, canvas.height / 2);
    g.rotate((at.turn * Math.PI) / 2);
    g.scale(k, k);
    g.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, `image/${at.kind}`, EASES[at.ease]));
    if (!blob || mine !== run) return;
    made = await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(blob); });
    if (mine !== run) return;
    save.disabled = false;
    said.textContent = fill(P.now, { w: String(canvas.width), h: String(canvas.height), size: sizeWords(blob.size), was: sizeWords(from!.bytes) });
  };
  const chips = (names: readonly string[], label: string, on: () => number, pick: (i: number) => void) => {
    const all = names.map((n, i) => el('button.kind-chip', { type: 'button', onclick: () => { pick(i); mark(); ease.hidden = at.kind === 'png'; void paint(); } }, n));
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(i === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, el('span.hint', {}, label), ...all);
  };
  const ease = chips(P.eases, P.ease, () => at.ease, (i) => (at.ease = i));
  const how = el('div.picture-how', { hidden: true },
    chips(SIDES.map((s) => (s ? String(s) : P.whole)), P.side, () => SIDES.indexOf(at.side as 0), (i) => (at.side = SIDES[i])),
    chips(SHAPES.map(([a, b]) => (a ? `${a}:${b}` : P.uncut)), P.shape, () => at.shape, (i) => (at.shape = i)),
    chips(KINDS.map((x) => (x === 'jpeg' ? 'JPG' : x === 'png' ? 'PNG' : 'WebP')), P.kind, () => KINDS.indexOf(at.kind), (i) => (at.kind = KINDS[i])), ease,
    el('button', { type: 'button', onclick: () => { at.turn = (at.turn + 1) % 4; void paint(); } }, P.turn));
  file.addEventListener('change', async () => {
    // Several at once are done in one go (plan-2.1.md K405).
    if ((file.files?.length ?? 0) > 1) return showManyPictures(api, Array.from(file.files!));
    const f = file.files?.[0];
    if (!f) return;
    const bitmap = await createImageBitmap(f).catch(() => null);
    if (!bitmap) return void (said.textContent = P.cannot);
    from?.bitmap.close();
    from = { bitmap, name: f.name.replace(/\.[^.]+$/, ''), bytes: f.size };
    at.turn = 0;
    how.hidden = false;
    void paint();
  });
  offer(save, () => made || null, () => from?.name ?? '');
  const card = el('div.card.paper.picture-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), file, el('div.card-scroll', {}, how, canvas), said, el('div.actions', {}, save));
  card.addEventListener('panel-closed', () => from?.bitmap.close());
  replaceOpen(card);
  file.focus();
}
