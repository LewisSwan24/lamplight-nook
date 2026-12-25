import { readFileSync, statSync } from 'node:fs';
import { basename, extname, posix } from 'node:path';
import { decoded } from '../shared/decoded';
import type { OwnBookPages } from '../shared/types';
import { entryText, readZip } from './office/unzip';

/** A book of the user's own, .txt or .epub, taken apart into chapters of plain lines (plan-2.1.md K386). Nothing in it is run, and its pictures are left out. */
const MOST_BYTES = 60 * 1024 * 1024;
const MOST_LINES = 200_000;
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', ldquo: '\u201C', rdquo: '\u201D', lsquo: '\u2018', rsquo: '\u2019', middot: '\u00B7', emsp: '\u2003', ensp: '\u2002' };
const plain = (s: string) => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e: string) => { const n = e[0] === '#' ? (/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : NaN; return Number.isFinite(n) ? (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '') : NAMED[e.toLowerCase()] ?? all; }).replace(/\s+/g, ' ').trim();
/** A page of an epub as its lines: a block to a line, tags gone. */
export function pageLines(html: string): { heading: string; lines: string[] } {
  const body = (/<body[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? html).replace(/<(script|style|head|svg|rt|rp)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const heading = plain((/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(body)?.[1] ?? '').replace(/<[^>]*>/g, ' '));
  return { heading, lines: body.replace(/<\/?(br|p|div|h[1-6]|li|blockquote|tr|hr)\b[^>]*>/gi, '\u0000').replace(/<[^>]*>/g, '').split('\u0000').map(plain).filter(Boolean) };
}
const attr = (tag: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1] ?? '';
export function epubBook(buf: Buffer, name: string): OwnBookPages {
  const zip = readZip(buf);
  const opfAt = attr(/<rootfile\b[^>]*>/i.exec(entryText(zip, 'META-INF/container.xml') ?? '')?.[0] ?? '', 'full-path');
  const opf = entryText(zip, opfAt) ?? '';
  const items = new Map([...opf.matchAll(/<(?:\w+:)?item\b[^>]*>/gi)].map(([t]) => [attr(t, 'id'), { href: attr(t, 'href'), nav: /\bnav\b/.test(attr(t, 'properties')) }]));
  const chapters = [...opf.matchAll(/<(?:\w+:)?itemref\b[^>]*>/gi)].flatMap(([t]) => {
    const item = items.get(attr(t, 'idref'));
    if (!item || item.nav) return [];
    let href = item.href.split('#')[0];
    try { href = decodeURIComponent(href); } catch { /* as written */ }
    const html = entryText(zip, posix.normalize(posix.join(posix.dirname(opfAt), href)));
    const { heading, lines } = pageLines(html ?? '');
    return lines.length ? [{ title: heading, lines }] : [];
  });
  return { title: plain((/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opf)?.[1] ?? '').replace(/<[^>]*>/g, '')) || name, by: plain((/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(opf)?.[1] ?? '').replace(/<[^>]*>/g, '')), chapters };
}
/** A plain text: UTF-8, or the older Chinese way of writing it when that is what it is. */
export function textBook(buf: Buffer, name: string): OwnBookPages {
  const text = decoded(buf);
  const chapters: OwnBookPages['chapters'] = [];
  const HEAD = /^(\u7B2C[\d\u96F6\u3007\u4E00-\u9FFF]{1,9}[\u7AE0\u56DE\u8282\u5377\u90E8\u96C6]([\s\u3000:\uFF1A].{0,40})?|\u7B2C[\d\u96F6\u3007\u4E00-\u9FFF]{1,9}\u7AE0[^\s\u3002\uFF0C\uFF01\uFF1F\uFF1B\u201D]{1,20}|(chapter|part|book)\s+[\divxlc]+\b.{0,60}|\u5E8F[\u7AE0\u8A00]?|\u6954\u5B50|\u5C3E\u58F0|prologue|epilogue)$/i;
  for (const raw of text.split(/\r?\n|\r/)) {
    const line = raw.replace(/^[\s\u3000]+|\s+$/g, '');
    if (!line) continue;
    if (HEAD.test(line) || !chapters.length) chapters.push({ title: HEAD.test(line) ? line : '', lines: [line] });
    else chapters.at(-1)!.lines.push(line);
  }
  return { title: name, by: '', chapters };
}
export function readBookFile(file: string): OwnBookPages | null {
  if (statSync(file).size > MOST_BYTES) return null;
  const name = basename(file, extname(file));
  const book = /\.epub$/i.test(file) ? epubBook(readFileSync(file), name) : textBook(readFileSync(file), name);
  let left = MOST_LINES;
  const chapters = book.chapters.flatMap((c) => { const lines = c.lines.slice(0, Math.max(0, left)); left -= lines.length; return lines.length ? [{ title: [...c.title].slice(0, 80).join(''), lines }] : []; });
  return chapters.length ? { title: [...book.title].slice(0, 80).join(''), by: [...book.by].slice(0, 60).join(''), chapters } : null;
}
