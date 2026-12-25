import type { Deck } from '../../shared/decks';
import { locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.deckPrint;
const [ACROSS, DOWN] = [2, 5];
const WAYS = ['turn', 'fold', 'list'] as const;
type Way = (typeof WAYS)[number];
let way: Way = 'turn';

/**
 * A deck on paper (plan-2.1.md K390). `turn`: questions on one side and answers on the other, each row the other way round so that the
 * two meet when the sheet is turned over its long edge; `fold`: both beside each other, to be folded; `list`: two columns to cover up.
 */
function page(deck: Deck, how: Way): string {
  const size = (s: string) => { const n = [...s].length * (/[\u3400-\u9fff]/.test(s) ? 1.8 : 1); return n < 14 ? 20 : n < 40 ? 14 : n < 110 ? 10.5 : 8; };
  const cell = (s: string) => `<div class="c" style="font-size:${size(s)}pt"><span>${safe(s)}</span></div>`;
  const sheets: string[] = [];
  const each = ACROSS * DOWN;
  if (how === 'list') sheets.push(`<h1>${safe(deck.name)}</h1><table>${deck.cards.map((c) => `<tr><td>${safe(c.q)}</td><td>${safe(c.a)}</td></tr>`).join('')}</table>`);
  else if (how === 'fold') for (let i = 0; i < deck.cards.length; i += DOWN) sheets.push(`<section class="fold">${deck.cards.slice(i, i + DOWN).map((c) => cell(c.q) + cell(c.a)).join('')}</section>`);
  else for (let i = 0; i < deck.cards.length; i += each) {
    const some = deck.cards.slice(i, i + each);
    const backs = Array.from({ length: DOWN }, (_, r) => Array.from({ length: ACROSS }, (_, k) => some[r * ACROSS + (ACROSS - 1 - k)]?.a ?? '')).flat();
    sheets.push(`<section>${some.map((c) => cell(c.q)).join('')}</section><section>${backs.map(cell).join('')}</section>`);
  }
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(deck.name)}</title><style>@page { size: A4; margin: 10mm; } body { margin: 0; color: #1d1813; font-family: "Microsoft YaHei", "Segoe UI", sans-serif; } section { display: grid; grid-template-columns: repeat(${ACROSS}, 95mm); grid-auto-rows: 55mm; break-after: page; } section:last-child { break-after: auto; } .c { display: grid; place-items: center; padding: 4mm; border: .2mm dashed #b9ab97; box-sizing: border-box; text-align: center; line-height: 1.35; overflow: hidden; overflow-wrap: anywhere; } .fold .c:nth-child(odd) { border-right: .2mm dotted #8a7a68; } h1 { font-size: 16pt; margin: 0 0 4mm; } table { width: 100%; border-collapse: collapse; font-size: 11pt; } td { width: 50%; padding: 2mm; border-bottom: .2mm solid #d6c8b2; vertical-align: top; overflow-wrap: anywhere; } tr { break-inside: avoid; }</style>${sheets.join('')}</html>`;
}
export function showDeckPrint(api: LamplightApi, deck: Deck, back: () => void) {
  const said = el('p.hint', { role: 'status' });
  const ways = WAYS.map((w) => el('button.kind-chip', { type: 'button', onclick: () => to(w) }, P.ways[w]));
  const to = (w: Way) => { way = w; ways.forEach((b, i) => b.setAttribute('aria-pressed', String(WAYS[i] === w))); said.textContent = P.hows[w]; };
  to(way);
  replaceOpen(el('div.card.paper.decks-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, deck.name), el('div.kind-chips', { role: 'group', 'aria-label': P.title }, ...ways), said,
    el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.decks.back), el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(page(deck, way), deck.name)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save))));
  ways[WAYS.indexOf(way)].focus();
}
