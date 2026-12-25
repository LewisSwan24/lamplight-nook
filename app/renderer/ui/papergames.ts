import { fill, locale, strings } from '../../shared/i18n';
import { bingoOf, cluesIn, crosswordOf, hideWords, wordsIn, type Bingo, type Crossword, type Hidden } from '../../shared/papergames';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.paperGames;
const KINDS = ['bingo', 'find', 'cross'] as const;
type Kind = (typeof KINDS)[number];
/** What was last typed for each, while the app is open. */
const typed: Record<Kind, string> = { bingo: '', find: '', cross: '' };
let kind: Kind = 'bingo';
const set = { size: 5, cards: 6, free: true, hard: 1 as 0 | 1 | 2, title: '' };

const STYLE = `@page { size: A4; margin: 14mm; } body { margin: 0; color: #1d1813; font: 11pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 4mm; font-size: 17pt; } section { break-after: page; } section:last-child { break-after: auto; } table { border-collapse: collapse; } td { border: .3mm solid #4a3a2c; text-align: center; padding: 0; position: relative; } ul, ol { padding: 0; list-style: none; }`;
const doc = (title: string, more: string, body: string) => `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(title)}</title><style>${STYLE}${more}</style>${body}</html>`;

function bingoPage(b: Bingo, title: string): string {
  const n = Math.sqrt(b.cards[0].length);
  const side = 118 / n;
  const card = (c: (string | null)[]) => `<div class="c"><h1>${safe(title)}</h1><table>${Array.from({ length: n }, (_, y) => `<tr>${c.slice(y * n, (y + 1) * n).map((w) => `<td${w === null ? ' class="f"' : ''} style="font-size:${w === null ? 11 : Math.max(7, Math.min(20, 92 / n / Math.max(1.4, [...w].length * (/[\u3400-\u9fff]/.test(w) ? 0.42 : 0.24))))}pt">${w === null ? safe(P.freeOne) : safe(w)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const two = b.cards.reduce<string[]>((out, c, i) => { if (i % 2) out[out.length - 1] += card(c); else out.push(card(c)); return out; }, []);
  return doc(title, `.c { height: 133mm; } .c h1 { text-align: center; margin: 0 0 2mm; font-size: 14pt; } table { margin: 0 auto; table-layout: fixed; width: 118mm; } td { width: ${side}mm; height: ${side}mm; line-height: 1.15; overflow-wrap: anywhere; } .f { background: #f3e3bf; } .calls { columns: 4; } .calls li { padding: 1mm 0; border-bottom: .2mm solid #ddd0bb; break-inside: avoid; }`,
    `${two.map((t) => `<section>${t}</section>`).join('')}<section><h1>${safe(P.calls)}</h1><ul class="calls">${b.calls.map((w, i) => `<li>${i + 1}. ${safe(w)}</li>`).join('')}</ul></section>`);
}
function findPage(h: Hidden, title: string): string {
  const side = Math.min(13, 176 / h.size);
  const hit = new Set(h.found.flatMap((f) => f.cells));
  const table = (answers: boolean) => `<table>${Array.from({ length: h.size }, (_, y) => `<tr>${h.grid.slice(y * h.size, (y + 1) * h.size).map((c, x) => `<td${answers && hit.has(y * h.size + x) ? ' class="h"' : ''}>${safe(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  return doc(title, `td { width: ${side}mm; height: ${side}mm; font-size: ${side * 1.7}pt; border-color: #cbbda6; } .h { background: #f0d28a; font-weight: 700; } ul { columns: 4; } li { padding: .8mm 0; }`,
    `<section><h1>${safe(title)}</h1>${table(false)}<p>${safe(fill(P.findThese, { n: String(h.found.length) }))}</p><ul>${h.found.map((f) => f.word).sort((a, b) => a.localeCompare(b, locale())).map((w) => `<li>\u25A1 ${safe(w)}</li>`).join('')}</ul></section><section><h1>${safe(P.answers)}</h1>${table(true)}</section>`);
}
function crossPage(c: Crossword, title: string): string {
  const side = Math.min(11, 180 / c.w, 130 / c.h);
  const numbers = new Map(c.placed.map((p) => [`${p.x},${p.y}`, p.n]));
  const table = (answers: boolean) => `<table>${Array.from({ length: c.h }, (_, y) => `<tr>${Array.from({ length: c.w }, (_, x) => { const ch = c.cells.get(`${x},${y}`); const n = numbers.get(`${x},${y}`); return ch ? `<td>${n ? `<small>${n}</small>` : ''}${answers ? safe(ch) : ''}</td>` : '<td class="n"></td>'; }).join('')}</tr>`).join('')}</table>`;
  const clues = (down: boolean) => { const list = c.placed.filter((p) => p.down === down); return list.length ? `<div><h2>${safe(down ? P.down : P.across)}</h2><ol>${list.map((p) => `<li><b>${p.n}</b> ${safe(p.clue)} <i>(${p.c.length})</i></li>`).join('')}</ol></div>` : ''; };
  return doc(title, `td { width: ${side}mm; height: ${side}mm; font-size: ${side * 1.5}pt; } td.n { border: 0; } small { position: absolute; left: .4mm; top: 0; font-size: 6pt; line-height: 1.2; } .clues { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; margin-top: 5mm; } h2 { margin: 0 0 1mm; font-size: 12pt; } li { padding: .6mm 0; } i { color: #6a5648; font-style: normal; }`,
    `<section><h1>${safe(title)}</h1>${table(false)}<div class="clues">${clues(false)}${clues(true)}</div></section><section><h1>${safe(P.answers)}</h1>${table(true)}</section>`);
}

/** Bingo cards, hidden words or a crossword out of one's own words (plan-2.1.md K380), to print. */
export function showPaperGames(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' });
  const look = el('div.game-look');
  let html: ((title: string) => string) | null = null;
  const small = (cells: (string | null)[], w: number, on?: Set<number>) => el('div.game-grid', { style: `--n:${w}`, 'aria-hidden': 'true' }, ...cells.map((c, i) => el(c === '' ? 'span.gone' : on?.has(i) ? 'span.on' : 'span', {}, c === null ? P.freeOne : c)));
  const draw = () => {
    typed[kind] = text.value;
    html = null;
    look.replaceChildren();
    if (kind === 'bingo') {
      const words = wordsIn(text.value);
      const b = bingoOf(words, set.size, set.cards, set.free);
      const need = set.size * set.size - (set.free && set.size % 2 ? 1 : 0);
      said.textContent = b ? fill(P.bingoSaid, { n: String(set.cards) }) : text.value.trim() ? fill(P.need, { n: String(need), have: String(words.length) }) : P.abouts.bingo;
      if (b) { html = (t) => bingoPage(b, t); look.append(small(b.cards[0], set.size)); }
    } else if (kind === 'find') {
      const h = hideWords(wordsIn(text.value, 40), set.hard);
      said.textContent = !h.found.length ? P.abouts.find : h.left.length ? fill(P.left, { words: h.left.join(P.comma) }) : fill(P.findThese, { n: String(h.found.length) });
      if (h.found.length) { html = (t) => findPage(h, t); look.append(small(h.grid, h.size)); }
    } else {
      const c = crosswordOf(cluesIn(text.value));
      const good = c && c.placed.length > 1;
      said.textContent = !good ? P.abouts.cross : c.left.length ? fill(P.left, { words: c.left.join(P.comma) }) : fill(P.crossSaid, { n: String(c.placed.length) });
      if (good) { html = (t) => crossPage(c, t); look.append(small(Array.from({ length: c.w * c.h }, (_, i) => c.cells.get(`${i % c.w},${Math.floor(i / c.w)}`) ?? ''), c.w)); }
    }
    save.disabled = !html;
    more.hidden = !html;
  };
  let timer = 0;
  const text = el('textarea', { rows: 10, maxlength: 8000, oninput: () => { clearTimeout(timer); timer = window.setTimeout(draw, 300); } }) as HTMLTextAreaElement;
  const title = el('input', { type: 'text', maxlength: 30, value: set.title, placeholder: P.name, 'aria-label': P.name, oninput: () => { set.title = title.value; } }) as HTMLInputElement;
  const size = el('select', { 'aria-label': P.size, onchange: () => { set.size = Number(size.value); draw(); } }, ...[3, 4, 5].map((n) => el('option', { value: n, selected: n === set.size }, `${n} \u00D7 ${n}`))) as HTMLSelectElement;
  const cards = el('input.gauge-num', { type: 'number', min: 1, max: 60, value: set.cards, 'aria-label': P.cards, onchange: () => { set.cards = Math.min(60, Math.max(1, Math.floor(Number(cards.value)) || 1)); cards.value = String(set.cards); draw(); } }) as HTMLInputElement;
  const forBingo = el('div.sums-set', {}, el('label', {}, P.size, ' ', size), el('label', {}, P.cards, ' ', cards), el('label.toggle', {}, el('input', { type: 'checkbox', checked: set.free, onchange: (e: Event) => { set.free = (e.target as HTMLInputElement).checked; draw(); } }), P.free), el('button.link', { type: 'button', onclick: () => { text.value = Array.from({ length: 75 }, (_, i) => i + 1).join('\n'); draw(); } }, P.numbers));
  const forFind = el('div.kind-chips', { role: 'group', 'aria-label': P.hard }, ...([0, 1, 2] as const).map((h) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(h === set.hard), onclick: (e: Event) => { set.hard = h; forFind.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); draw(); } }, P.hards[h])));
  const kinds = KINDS.map((k) => el('button.kind-chip', { type: 'button', onclick: () => { typed[kind] = text.value; to(k); text.focus(); } }, P.kinds[k]));
  const to = (k: Kind) => { kind = k; text.value = typed[k]; text.placeholder = P.hints[k]; text.setAttribute('aria-label', P.kinds[k]); kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(KINDS[i] === k))); forBingo.hidden = k !== 'bingo'; forFind.hidden = k !== 'find'; draw(); };
  const more = el('button', { type: 'button', onclick: draw }, strings.ui.sums.others);
  const save = el('button.default', { type: 'button', onclick: async () => { const name = title.value.trim() || P.kinds[kind]; if (html && await api.printPage(html(name), name)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  to(kind);
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), el('div.kind-chips', { role: 'group', 'aria-label': P.title }, ...kinds), said, el('div.card-scroll', {}, el('div.practice', {}, el('div', {}, title, text, forBingo, forFind), look)), el('div.actions', {}, more, save)));
  text.focus();
}
