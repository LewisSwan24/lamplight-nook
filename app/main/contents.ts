import { readFileSync } from 'node:fs';
import { fragmentWords } from './own-words';
import { overwrite } from './own-write';

/** A list of what is in a long page, at its top (plan-2.1.md K306): its headings, each a way to its place. */
const FEW = 4;
const MOST = 60;
const SKIP = /<!--[\s\S]*?-->|<(script|style|nav|header|footer|template)\b[\s\S]*?<\/\1\s*>/gi;
const HEAD = /<h([23])\b([^>]*)>([\s\S]*?)<\/h\1\s*>/gi;
const idOf = (attrs: string) => { const m = /\sid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs); return m?.[1] ?? m?.[2] ?? m?.[3]; };

/** How many headings could go in; none when the page has such a list already. */
export function headings(file: string): number {
  const page = readFileSync(file, 'utf8');
  const inner = [...page.matchAll(/<a\b[^>]*\shref\s*=\s*["']#[^"']+["']/gi)].length;
  if (inner >= 3) return 0;
  const n = [...page.replace(SKIP, '').matchAll(HEAD)].filter((m) => fragmentWords(m[3])).length;
  return n >= FEW ? Math.min(n, MOST) : 0;
}

export function addContents(file: string): boolean {
  const page = readFileSync(file, 'utf8');
  // What is passed over keeps its place, so that the headings are found where they are.
  const seen = page.replace(SKIP, (s) => ' '.repeat(s.length));
  const taken = new Set([...page.matchAll(/\sid\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => m[1]));
  const list: { level: number; id: string; text: string }[] = [];
  let out = '';
  let from = 0;
  for (const m of seen.matchAll(HEAD)) {
    const text = fragmentWords(m[3]);
    if (!text || list.length >= MOST) continue;
    let id = idOf(m[2]);
    if (!id) {
      let n = list.length + 1;
      while (taken.has(`part-${n}`)) n++;
      id = `part-${n}`;
      taken.add(id);
      out += `${page.slice(from, m.index + 3)} id="${id}"`;
      from = m.index + 3;
    }
    list.push({ level: Number(m[1]), id, text });
  }
  if (list.length < FEW) return false;
  out += page.slice(from);
  const zh = /<html\b[^>]*\slang\s*=\s*["']?zh/i.test(page) || /[\u4e00-\u9fff]/.test(list[0].text);
  const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const top = Math.min(...list.map((h) => h.level));
  // In the page's own letters and colours, folded away on paper as little else is.
  const nav = `\n<nav aria-label="${zh ? '\u76EE\u5F55' : 'Contents'}" style="margin:1.5em 0;padding:1em 1.4em;border:1px solid currentColor;border-radius:6px"><strong>${zh ? '\u76EE\u5F55' : 'Contents'}</strong><ul style="margin:.5em 0 0;padding:0;list-style:none">${list.map((h) => `<li style="margin:.25em 0 .25em ${(h.level - top) * 1.4}em"><a href="#${safe(h.id)}" style="color:inherit">${safe(h.text)}</a></li>`).join('')}</ul></nav>\n`;
  // Under the title, or before the first of the headings.
  const title = /<\/h1\s*>/i.exec(out.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>/gi, (s) => ' '.repeat(s.length)));
  const inHead = title && /<header\b(?:(?!<\/header)[\s\S])*$/i.test(out.slice(0, title.index));
  const after = inHead ? /<\/header\s*>/i.exec(out.slice(title.index)) : null;
  const at = title ? (after ? title.index + after.index + after[0].length : title.index + title[0].length) : out.search(/<h[23]\b/i);
  overwrite(file, out.slice(0, at) + nav + out.slice(at));
  return true;
}
