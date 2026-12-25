import { sizeWords } from '../../shared/folders';
import { fill, strings } from '../../shared/i18n';
import { ID_SIZES, idGap, idSheet, PAPERS, px, type IdSize, type Paper } from '../../shared/idphoto';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const I = strings.ui.idPhoto;
const SIZES = Object.keys(ID_SIZES) as IdSize[];
const SHEETS = Object.keys(PAPERS) as Paper[];
/** How many screen dots a millimetre is while the photo is being placed. */
const LOOK = 7;

/** A photo cut to the size a form asks for, one of them or a whole sheet to print (plan-2.1.md K343). It never leaves the computer. */
export function showIdPhoto(api: LamplightApi) {
  let bitmap: ImageBitmap | null = null;
  let name = '';
  let size: IdSize = 'one';
  let paper: Paper = 'six';
  /** The middle of what is shown, in the photo's own dots, and how many of them go to the width of the frame. */
  let at = { x: 0, y: 0, across: 0 };
  let held: { x: number; y: number; from: typeof at } | null = null;
  const said = el('p.hint', { role: 'status' }, I.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const look = el('canvas.id-look', { tabindex: 0, role: 'img', 'aria-label': I.frame }) as HTMLCanvasElement;
  const zoom = el('input', { type: 'range', min: 100, max: 500, step: 5, value: 100, 'aria-label': I.zoom, oninput: () => draw() }) as HTMLInputElement;
  const most = el('input', { type: 'number', min: 5, max: 5000, placeholder: I.kbHint, 'aria-label': I.kb }) as HTMLInputElement;
  /** The most of the photo that can be in the frame. */
  const widest = () => { const [w, h] = ID_SIZES[size]; return Math.min(bitmap!.width, (bitmap!.height * w) / h); };
  const place = () => {
    const [w, h] = ID_SIZES[size];
    at.across = (widest() * 100) / Number(zoom.value);
    const down = (at.across * h) / w;
    at.x = Math.min(bitmap!.width - at.across / 2, Math.max(at.across / 2, at.x));
    at.y = Math.min(bitmap!.height - down / 2, Math.max(down / 2, at.y));
  };
  const paint = (c: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
    const g = c.getContext('2d')!;
    const down = (at.across * h) / w;
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#ffffff';
    g.fillRect(x, y, w, h);
    g.drawImage(bitmap!, at.x - at.across / 2, at.y - down / 2, at.across, down, x, y, w, h);
  };
  const draw = () => {
    if (!bitmap) return;
    place();
    const [w, h] = ID_SIZES[size];
    look.width = w * LOOK;
    look.height = h * LOOK;
    paint(look, 0, 0, look.width, look.height);
    // Where the top of the head and the chin usually go.
    const g = look.getContext('2d')!;
    g.setLineDash([6, 5]);
    g.lineWidth = 1.5;
    for (const [colour, off] of [['#ffffff', 0], ['#1f6fb2', 5.5]] as const) {
      g.strokeStyle = colour;
      g.lineDashOffset = off;
      for (const y of [0.1, 0.78]) { g.beginPath(); g.moveTo(look.width * 0.2, look.height * y); g.lineTo(look.width * 0.8, look.height * y); g.stroke(); }
    }
    const s = idSheet(size, paper);
    const small = at.across < px(w) * 0.9;
    said.textContent = [fill(I.now, { w: String(px(w)), h: String(px(h)), n: String(s.cols * s.rows) }), small ? I.small : ''].filter(Boolean).join(' ');
  };
  look.addEventListener('pointerdown', (e) => { if (!bitmap || e.button) return; look.setPointerCapture(e.pointerId); held = { x: e.clientX, y: e.clientY, from: { ...at } }; });
  look.addEventListener('pointermove', (e) => {
    if (!held) return;
    const k = at.across / look.getBoundingClientRect().width;
    at.x = held.from.x - (e.clientX - held.x) * k;
    at.y = held.from.y - (e.clientY - held.y) * k;
    draw();
  });
  const drop = () => { held = null; };
  look.addEventListener('pointerup', drop);
  look.addEventListener('pointercancel', drop);
  look.addEventListener('wheel', (e) => { e.preventDefault(); zoom.value = String(Number(zoom.value) - Math.sign(e.deltaY) * 10); draw(); }, { passive: false });
  look.addEventListener('keydown', (e) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!by || !bitmap) return;
    e.preventDefault();
    at.x += by[0] * at.across * 0.02;
    at.y += by[1] * at.across * 0.02;
    draw();
  });
  const chips = <V extends string>(list: readonly V[], label: string, names: Record<V, string>, on: () => V, set: (v: V) => void) => {
    const all = list.map((v) => el('button.kind-chip', { type: 'button', onclick: () => { set(v); mark(); draw(); } }, names[v]));
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, el('span.hint', {}, label), ...all);
  };
  const single = () => { const [w, h] = ID_SIZES[size]; const c = el('canvas', { width: px(w), height: px(h) }) as HTMLCanvasElement; paint(c, 0, 0, c.width, c.height); return c; };
  /** As good as it can be in so many KB; null when even the plainest is more. */
  const within = (c: HTMLCanvasElement, bytes: number): string | null => {
    const len = (s: string) => Math.floor((s.length - s.indexOf(',') - 1) * 0.75);
    let best: string | null = null;
    let [low, high] = [0.05, 0.95];
    for (let i = 0; i < 8; i++) {
      const q = (low + high) / 2;
      const s = c.toDataURL('image/jpeg', q);
      if (len(s) <= bytes) { best = s; low = q; } else high = q;
    }
    return best;
  };
  const save = async (data: string, what: string) => { if (await api.exportPicture(data, `${name} ${what}`)) { said.textContent = `${strings.ui.picture.saved} ${sizeWords((data.length - data.indexOf(',') - 1) * 0.75)}`; sfx('success'); } };
  const actions = el('div.actions', { hidden: true },
    el('label.id-kb', {}, I.kb, ' ', most, ' KB'),
    el('button', { type: 'button', onclick: () => {
      const kb = Number(most.value);
      const data = kb > 0 ? within(single(), kb * 1024) : single().toDataURL('image/jpeg', 0.95);
      if (!data) return void (said.textContent = fill(I.tooFew, { n: String(kb) }));
      void save(data, I.sizes[size]);
    } }, I.one),
    el('button.default', { type: 'button', onclick: () => {
      const s = idSheet(size, paper);
      const [w, h] = ID_SIZES[size];
      const c = el('canvas', { width: px(s.w), height: px(s.h) }) as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = '#b8b8b8';
      for (let r = 0; r < s.rows; r++) for (let i = 0; i < s.cols; i++) {
        const [x, y] = [px(s.left + i * (w + idGap)), px(s.top + r * (h + idGap))];
        paint(c, x, y, px(w), px(h));
        // A thin line to cut along, which a white background needs.
        g.strokeRect(x - 0.5, y - 0.5, px(w) + 1, px(h) + 1);
      }
      void save(c.toDataURL('image/jpeg', 0.95), `${I.sizes[size]} ${I.papers[paper]}`);
    } }, I.sheet));
  const how = el('div', { hidden: true }, chips(SIZES, I.size, I.sizes, () => size, (v) => { size = v; }), chips(SHEETS, I.paper, I.papers, () => paper, (v) => { paper = v; }), el('label.slip-blank', {}, el('span', {}, I.zoom), zoom), look);
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const next = f && await createImageBitmap(f).catch(() => null);
    if (!f || !next) return void (said.textContent = strings.ui.picture.cannot);
    bitmap?.close();
    bitmap = next;
    name = f.name.replace(/\.[^.]+$/, '');
    zoom.value = '100';
    // A face is nearer the top than the middle.
    at = { x: next.width / 2, y: next.height * 0.4, across: 0 };
    how.hidden = actions.hidden = false;
    draw();
  });
  const card = el('div.card.paper.id-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, I.title), file, el('div.card-scroll', {}, how), said, actions);
  card.addEventListener('panel-closed', () => bitmap?.close());
  replaceOpen(card);
  file.focus();
}
