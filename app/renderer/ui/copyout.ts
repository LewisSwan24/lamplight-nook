import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.copyOut;
/** Long side in points: enough to read small print, and no more is sent. */
const SIDE = 1568;
const PICTURES = 6;

async function asJpeg(blob: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(blob).catch(() => null);
  if (!bitmap) return null;
  const k = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = el('canvas', { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.88);
}

/** What is written on a photograph, copied out by the staff (plan-2.1.md K324). `first`: one that is already there; `order` starts a slip with the words. */
export function showCopyOut(api: LamplightApi, order: (want: string) => void, first?: string) {
  const said = el('p.hint', { role: 'status' }, C.about);
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const words = el('textarea', { rows: 12, 'aria-label': C.words, hidden: true }) as HTMLTextAreaElement;
  const unsure = el('p', { hidden: true });
  const after = el('div.actions', { hidden: true },
    el('button', { type: 'button', onclick: async () => { await api.copyText(words.value); said.textContent = strings.ui.askWork.copied; } }, C.copy),
    el('button', { type: 'button', onclick: async () => { said.textContent = await api.changeDesk({ do: 'addClip', text: words.value.slice(0, 2000), from: C.title }) ? C.clipped : C.clipFull; } }, C.clip),
    el('button', { type: 'button', onclick: () => { if (words.value.trim()) order(fill(C.want, { text: words.value.trim() })); } }, C.order));
  let busy = false;
  const read = async (pictures: (string | null)[]) => {
    const good = pictures.filter((p) => p !== null).slice(0, PICTURES);
    if (!good.length) return void (said.textContent = strings.ui.picture.cannot);
    if (busy) return;
    busy = file.disabled = true;
    const doubts: string[] = [];
    let end = '';
    let read = 0;
    for (const [i, p] of good.entries()) {
      if (!said.isConnected) return;
      said.textContent = fill(C.reading, { i: String(i + 1), n: String(good.length) });
      const r = await api.copyOut(p).catch(() => ({ end: 'trouble' as const }));
      if ('end' in r) { end = r.end === 'noWords' ? C.nothing : strings.ui.askWork.end[r.end]; if (r.end !== 'noWords') break; continue; }
      read++;
      words.value += `${words.value.trim() ? '\n\n' : ''}${r.text}`;
      doubts.push(...r.unsure);
    }
    busy = file.disabled = false;
    file.value = '';
    words.hidden = after.hidden = !words.value;
    unsure.hidden = !doubts.length;
    unsure.textContent = fill(C.unsure, { list: doubts.join(C.between) });
    said.textContent = end || C.done;
    if (read) { sfx('success'); words.focus(); }
  };
  file.addEventListener('change', async () => void read(await Promise.all(Array.from(file.files ?? []).map(asJpeg))));
  const card = el('div.card.paper.copy-out-card', { role: 'dialog', onpaste: async (e: ClipboardEvent) => {
    const pasted = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!pasted.length) return;
    e.preventDefault();
    void read(await Promise.all(pasted.map(asJpeg)));
  } }, closeButton(), el('div.card-title', {}, C.title), file, said, el('div.card-scroll', {}, words, unsure), after, el('p.hint', {}, strings.ui.askWork.cost));
  replaceOpen(card);
  file.focus();
  if (first) void fetch(first).then((r) => r.blob()).then(asJpeg).then((p) => read([p]));
}
