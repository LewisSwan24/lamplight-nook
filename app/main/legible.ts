import type { HardToRead } from '../shared/types';
import { askPage } from './print';

/**
 * Words on a finished page that some people will not make out (plan-2.1.md K289): too little contrast with what is behind them, by
 * the usual 4.5 to 1 (3 to 1 for large letters), or smaller than 12 pixels. Measured on the page as it is drawn. Words over a
 * picture are left out: what is behind them cannot be told.
 */
const LOOK = String.raw`(() => {
  // Colours written the newer ways, such as oklch, are drawn once to see what they come to (plan-2.1.md K489).
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const drawn = (c) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const parse = (c) => { if (!/^rgb/.test(c)) return drawn(c); const m = c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]] : [0, 0, 0, 0]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const behind = (e) => {
    const layers = [];
    for (let at = e; at; at = at.parentElement) {
      const s = getComputedStyle(at);
      if (s.backgroundImage !== 'none') return null;
      const c = parse(s.backgroundColor);
      if (c[3]) layers.push(c);
      if (c[3] === 1) break;
    }
    return layers.reverse().reduce((under, c) => over(c, under), [255, 255, 255, 1]);
  };
  const seen = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement;
    const text = walk.currentNode.data.replace(/\s+/g, ' ').trim();
    if (!e || text.length < 2 || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(e.tagName)) continue;
    const s = getComputedStyle(e);
    const box = e.getBoundingClientRect();
    if (s.visibility !== 'visible' || +s.opacity < 0.1 || !box.width || !box.height || e.closest('svg')) continue;
    const size = parseFloat(s.fontSize);
    const back = behind(e);
    const ink = parse(s.color);
    let ratio = 21;
    if (back && ink[3]) { const [a, b] = [light(over(ink, back)), light(back)]; ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    const need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
    const why = ratio < need ? 'faint' : size < 12 ? 'small' : null;
    if (!why) continue;
    const key = why + s.color + (back || '') + size;
    const had = seen.get(key);
    if (had) had.n++; else seen.set(key, { why, text: text.slice(0, 60), n: 1, ratio: Math.round(ratio * 10) / 10, size: Math.round(size * 10) / 10 });
  }
  return [...seen.values()].sort((a, b) => b.n - a.n).slice(0, 20);
})()`;

const one = (v: unknown): HardToRead[] => {
  const h = (v && typeof v === 'object' ? v : {}) as Partial<HardToRead>;
  const why = h.why === 'faint' || h.why === 'small' ? h.why : null;
  const text = typeof h.text === 'string' ? h.text.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return why && text && [h.n, h.ratio, h.size].every((x) => Number.isFinite(x)) ? [{ why, text, n: h.n!, ratio: h.ratio!, size: h.size! }] : [];
};
/** What the page answered is only words and numbers from it: anything of another shape is left out (K381). */
export const hardToRead = async (folder: string, file: string): Promise<HardToRead[]> => { const found: unknown = await askPage(folder, file, LOOK); return Array.isArray(found) ? found.slice(0, 20).flatMap(one) : []; };
