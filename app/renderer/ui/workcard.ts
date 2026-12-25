import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.workCard;
const W = 900;
const H = 1200;
const PAPERS = { cream: ['#fbf3e0', '#3b2a1e', '#b7793e'], night: ['#232634', '#f3ead6', '#f0b85a'], moss: ['#e3ead6', '#2c3a26', '#5d7f46'], rose: ['#f8e4e1', '#4a2630', '#b85a68'] } as const;
type Paper = keyof typeof PAPERS;
const WORDS = 60;

/** Lines no wider than `wide`: by word where there are spaces, by character where there are none; the last one cut short. */
export function lines(g: CanvasRenderingContext2D, text: string, wide: number, most: number): string[] {
  const out = [''];
  for (const part of text.replace(/\s+/g, ' ').trim().match(/[\u0021-\u024f]+ ?|./gu) ?? []) {
    if (g.measureText(out[out.length - 1] + part.trimEnd()).width > wide && out[out.length - 1]) out.push('');
    out[out.length - 1] += part;
  }
  if (out.length <= most) return out;
  let last = out[most - 1];
  while (last && g.measureText(`${last}\u2026`).width > wide) last = [...last].slice(0, -1).join('');
  return [...out.slice(0, most - 1), `${last}\u2026`];
}

/** The card itself, 900 by 1200: the work's picture framed on coloured paper, its name, a line from the user, and the shop's lamp. */
async function draw(canvas: HTMLCanvasElement, w: Work, picture: string | undefined, at: { paper: Paper; words: string; day: boolean }) {
  const [paper, ink, accent] = PAPERS[at.paper];
  const hand = getComputedStyle(document.documentElement).getPropertyValue('--hand') || 'serif';
  await document.fonts.load(`60px ${hand}`, w.title + at.words);
  const img = picture ? new Image() : null;
  if (img) { img.src = picture!; await img.decode(); }
  const g = canvas.getContext('2d')!;
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(28, 28, W - 56, H - 56);
  g.lineWidth = 2;
  g.strokeRect(40, 40, W - 80, H - 80);
  const box = { x: 80, y: 80, w: W - 160, h: 700 };
  g.fillStyle = '#ffffff';
  g.fillRect(box.x, box.y, box.w, box.h);
  if (img) {
    // All of it when it is about the frame's shape; the top of it when it is a long page.
    const k = Math.min(box.w / img.width, Math.max(box.h / img.height, (box.w / img.width) * 0.999));
    const [iw, ih] = [img.width * k, img.height * k];
    g.save();
    g.beginPath();
    g.rect(box.x, box.y, box.w, box.h);
    g.clip();
    g.drawImage(img, box.x + (box.w - iw) / 2, ih > box.h ? box.y : box.y + (box.h - ih) / 2, iw, ih);
    g.restore();
  } else {
    g.fillStyle = accent;
    g.textAlign = 'center';
    g.font = `44px ${hand}`;
    g.fillText(strings.ui.shelf.kinds[w.icon], W / 2, box.y + box.h / 2);
  }
  g.strokeRect(box.x, box.y, box.w, box.h);
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.font = `56px ${hand}`;
  let y = box.y + box.h + 36;
  for (const line of lines(g, w.title, box.w, 2)) { g.fillText(line, box.x, y); y += 70; }
  g.font = `34px ${hand}`;
  for (const line of lines(g, at.words, box.w, 3)) { g.fillText(line, box.x, y + 10); y += 48; }
  g.font = `28px ${hand}`;
  g.fillStyle = accent;
  g.textBaseline = 'alphabetic';
  g.fillText(strings.app.title, box.x, H - 76);
  if (at.day) { g.textAlign = 'right'; g.fillText(w.date, box.x + box.w, H - 76); }
}

/** A finished work as a card to send someone (plan-2.1.md K70). Only a picture is made; nothing leaves the computer by itself. */
export function showWorkCard(api: LamplightApi, w: Work, picture: string | undefined, back: () => void) {
  const at: { paper: Paper; words: string; day: boolean } = { paper: 'cream', words: '', day: true };
  const canvas = el('canvas.work-card-picture', { width: W, height: H, role: 'img', 'aria-label': fill(C.alt, { title: w.title }) }) as HTMLCanvasElement;
  const said = el('p.hint', { role: 'status' });
  let again = false;
  let busy = false;
  // One drawing at a time; what changes meanwhile is drawn after it.
  const paint = async () => {
    if (busy) { again = true; return; }
    busy = true;
    do { again = false; await draw(canvas, w, picture, at); } while (again);
    busy = false;
  };
  const papers = (Object.keys(PAPERS) as Paper[]).map((p) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(p === at.paper), onclick: () => {
    at.paper = p;
    papers.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(PAPERS)[i] === p)));
    void paint();
  } }, C.papers[p]));
  const words = el('input', { type: 'text', maxlength: WORDS, placeholder: C.words, 'aria-label': C.words, oninput: () => { at.words = words.value; void paint(); } }) as HTMLInputElement;
  const day = el('input', { type: 'checkbox', onchange: () => { at.day = day.checked; void paint(); } }) as HTMLInputElement;
  day.checked = true;
  void paint();
  replaceOpen(el('div.card.paper.work-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title),
    el('div.work-card-both', {}, canvas, el('div', {}, el('div.kind-chips', { role: 'group', 'aria-label': C.paper }, ...papers), words, el('label.toggle', {}, day, C.day), el('p.hint', {}, C.note), said)),
    el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.peek.back),
      el('button.default', { type: 'button', onclick: async () => { await paint(); if (await api.exportPicture(canvas.toDataURL('image/png'), w.title)) said.textContent = C.saved; } }, C.save))));
  words.focus();
}
