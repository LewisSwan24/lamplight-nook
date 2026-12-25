import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { WorkLook } from '../shared/types';
import { overwrite } from './own-write';

/** The colours a page or a drawing is made with, and the size of the whole, changed by hand (plan-2.1.md K272). */
export const canRecolour = (file: string) => /\.(html?|svg)$/i.test(file);
export const ZOOMS = [90, 100, 110, 125, 150] as const;
const MOST = 12;
// Not the end of a link, nor a letter written as a number.
const COLOUR = /(?<![&\w/])(?<!(?:href|xlink:href)\s*=\s*["'])(?<!url\(\s*["']?)#([0-9a-f]{6}|[0-9a-f]{3})([0-9a-f]{2})?(?![\w-])|rgba?\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/gi;
const ZOOM = /<style data-lamplight-zoom>html\{zoom:([\d.]+)\}<\/style>/;
const hex = (m: RegExpMatchArray | string[]): string => (m[1] ? `#${m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]}` : `#${[m[3], m[4], m[5]].map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('')}`).toLowerCase();
/** The new colour as thin as the old one was: a shadow or a tint of a colour goes with it (plan-2.1.md K493). */
const like = (now: string, m: readonly string[]): string => (m[2] ? now + m[2] : m[6] ? `rgba(${[1, 3, 5].map((i) => parseInt(now.slice(i, i + 2), 16)).join(', ')}, ${m[6]})` : now);
/** The page and the style sheets that belong to it. */
const texts = (folder: string, main: string, files: readonly string[]) => [main, ...files.filter((f) => /\.css$/i.test(f)).map((f) => join(folder, f))].map((path) => ({ path, text: readFileSync(path, 'utf8') }));

export function lookOf(folder: string, main: string, files: readonly string[]): WorkLook {
  const n = new Map<string, number>();
  const all = texts(folder, main, files);
  for (const { text } of all) for (const m of text.matchAll(COLOUR)) n.set(hex(m), (n.get(hex(m)) ?? 0) + 1);
  return { colours: [...n].map(([colour, times]) => ({ colour, times })).sort((a, b) => b.times - a.times).slice(0, MOST), ...(/\.html?$/i.test(main) ? { zoom: Math.round(Number(ZOOM.exec(all[0].text)?.[1] ?? 1) * 100) } : {}) };
}

export function recolour(folder: string, main: string, files: readonly string[], to: Record<string, string>, zoom?: number): boolean {
  let changed = false;
  for (const { path, text } of texts(folder, main, files)) {
    let next = text.replace(COLOUR, (...m: string[]) => { const now = to[hex(m)]; return now ? like(now, m) : m[0]; });
    if (path === main && zoom && /\.html?$/i.test(main)) {
      next = next.replace(ZOOM, '');
      if (zoom !== 100) { const at = next.search(/<\/head>/i); const style = `<style data-lamplight-zoom>html{zoom:${zoom / 100}}</style>`; next = at < 0 ? style + next : next.slice(0, at) + style + next.slice(at); }
    }
    if (next !== text) { overwrite(path, next); changed = true; }
  }
  return changed;
}
