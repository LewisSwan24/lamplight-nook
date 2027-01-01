import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { decoded } from '../shared/decoded';
import type { WordChange } from '../shared/types';
import { diffWords, repack } from './office/edit';
import { slideParts } from './office/read';
import { readZip, type ZipEntries } from './office/unzip';
import { parseXml } from './office/xml';
import { overwrite } from './own-write';

/**
 * Words the user changes in a finished work themselves (plan-2.1.md K208): a page, a text, a Word or PowerPoint file. Nothing is
 * written anew: each letter a reader sees is traced to its place in the file, and only those places change, so the look,
 * the tags and everything else stay byte for byte.
 */
type Letter = { c: string; from: number; to: number };
type Line = Letter[];
type Kind = 'page' | 'text' | 'docx' | 'pptx';
const KINDS: Record<string, Kind> = { '.html': 'page', '.htm': 'page', '.txt': 'text', '.md': 'text', '.docx': 'docx', '.pptx': 'pptx' };
export const canChangeWords = (file: string): boolean => extname(file).toLowerCase() in KINDS;
/** As many lines as one card offers. */
export const MOST_LINES = 600;

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0', copy: '\u00A9', middot: '\u00B7', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', times: '\u00D7', laquo: '\u00AB', raquo: '\u00BB', ldquo: '\u201C', rdquo: '\u201D', lsquo: '\u2018', rsquo: '\u2019' };
const BLOCK = /^\/?(p|div|section|article|header|footer|main|aside|nav|h[1-6]|ul|ol|li|dl|dt|dd|table|thead|tbody|tfoot|tr|td|th|figure|figcaption|blockquote|pre|form|details|summary|body|br|hr|button|label|option|select|textarea)\b/i;
const HIDDEN = /^(script|style|noscript|template|svg|head|textarea)\b/i;

/** The letter that starts at `i`, an entity read as the one it stands for. */
function letter(t: string, i: number): Letter {
  const e = t[i] === '&' ? /^&(#x[0-9a-f]{1,6}|#\d{1,7}|\w{1,10});/i.exec(t.slice(i, i + 14)) : null;
  if (e) {
    const n = /^#x/i.test(e[1]) ? parseInt(e[1].slice(2), 16) : e[1][0] === '#' ? Number(e[1].slice(1)) : NaN;
    const c = Number.isNaN(n) ? NAMED[e[1].toLowerCase()] : n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : undefined;
    if (c) return { c, from: i, to: i + e[0].length };
  }
  const c = String.fromCodePoint(t.codePointAt(i)!);
  return { c, from: i, to: i + c.length };
}

function pageLines(t: string): Line[] {
  const lines: Line[] = [[]];
  const cut = () => { if (lines.at(-1)!.length) lines.push([]); };
  for (let i = 0; i < t.length;) {
    if (t.startsWith('<!--', i)) { const end = t.indexOf('-->', i); i = end < 0 ? t.length : end + 3; continue; }
    if (t[i] === '<' && /[a-z/!?]/i.test(t[i + 1] ?? '')) {
      // To the end of the tag, whatever its quoted attributes hold.
      let end = i + 1;
      for (let quote = ''; end < t.length && (quote || t[end] !== '>'); end++) if (quote ? t[end] === quote : t[end] === '"' || t[end] === "'") quote = quote ? '' : t[end];
      const name = t.slice(i + 1, i + 14);
      const hidden = HIDDEN.exec(name);
      i = end + 1;
      if (hidden && t[end - 1] !== '/') { const close = t.toLowerCase().indexOf(`</${hidden[1].toLowerCase()}`, i); i = close < 0 ? t.length : t.indexOf('>', close) + 1 || t.length; }
      if (BLOCK.test(name)) cut();
      continue;
    }
    const l = letter(t, i);
    i = l.to;
    // White space reads as one space, and as none at the start of a line.
    if (/[ \t\r\n\f]/.test(l.c)) {
      const line = lines.at(-1)!;
      const last = line.at(-1);
      if (last && last.c !== ' ') line.push({ ...l, c: ' ' });
      else if (last && last.to === l.from) last.to = l.to;
      continue;
    }
    lines.at(-1)!.push(l);
  }
  return lines;
}

/** Word's and PowerPoint's text: what stands in `t` elements, a line to a paragraph; a copy kept for older programs is left alone. */
function officeLines(x: string): Line[] {
  const lines: Line[] = [[]];
  const at = /<(\/?)(?:\w+:)?(p|t|Fallback)(?=[\s/>])[^>]*?(\/?)>/g;
  let skip = 0;
  for (let m = at.exec(x); m; m = at.exec(x)) {
    const [, close, name, empty] = m;
    if (name === 'Fallback') { if (!empty) skip += close ? -1 : 1; continue; }
    if (name === 'p') { if (lines.at(-1)!.length) lines.push([]); continue; }
    if (close || empty || skip) continue;
    const end = x.indexOf('<', at.lastIndex);
    for (let i = at.lastIndex; i < end;) { const l = letter(x, i); lines.at(-1)!.push(l); i = l.to; }
  }
  return lines;
}

function textLines(t: string): Line[] {
  const lines: Line[] = [[]];
  for (let i = t.charCodeAt(0) === 0xfeff ? 1 : 0; i < t.length;) {
    const c = String.fromCodePoint(t.codePointAt(i)!);
    if (c === '\n') lines.push([]);
    else if (c !== '\r') lines.at(-1)!.push({ c, from: i, to: i + c.length });
    i += c.length;
  }
  return lines;
}

const words = (l: Line) => l.map((x) => x.c).join('').replace(/\s+$/, '');
const safe = (s: string, kind: Kind) => (kind === 'text' ? s : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

/** The parts of a file that hold its words, with their lines. */
function partsOf(file: string): { kind: Kind; zip?: ZipEntries; parts: { name: string; text: string; lines: Line[] }[] } {
  const kind = KINDS[extname(file).toLowerCase()];
  if (kind === 'page' || kind === 'text') {
    const bytes = readFileSync(file);
    // The mark some programs know UTF-8 by stays with it.
    const text = `${bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])) ? '\uFEFF' : ''}${decoded(bytes)}`;
    return { kind, parts: [{ name: '', text, lines: (kind === 'page' ? pageLines : textLines)(text).filter((l) => words(l).trim()) }] };
  }
  const zip = readZip(readFileSync(file));
  const read = (name: string) => zip.get(name)?.().toString('utf8') ?? '';
  const names = kind === 'docx' ? ['word/document.xml'] : slideParts(zip, parseXml(read('ppt/presentation.xml'))).filter(Boolean);
  return { kind, zip, parts: names.map((name) => { const text = read(name); return { name, text, lines: officeLines(text).filter((l) => words(l).trim()) }; }) };
}

/** The words of a piece of a page, on one line. */
export const fragmentWords = (html: string): string => pageLines(html).map(words).join(' ').trim();
export const linesIn = (file: string, most = MOST_LINES): string[] => partsOf(file).parts.flatMap((p) => p.lines.map(words)).slice(0, most);

/** Where a page's title stands: what the tab, a bookmark and a saved PDF are called. A drawing's own title is not it. */
function titleOf(t: string): { from: number; to: number; words: string } | null {
  const m = /<title\b[^>]*>([\s\S]*?)<\/title/i.exec(t);
  if (!m || /<(svg|body)\b/i.test(t.slice(0, m.index))) return null;
  const from = m.index + m[0].indexOf('>') + 1;
  let read = '';
  for (let i = from; i < from + m[1].length;) { const l = letter(t, i); read += l.c; i = l.to; }
  return { from, to: from + m[1].length, words: read.trim() };
}

/**
 * Changes the lines named; false, and nothing written, when one no longer reads as it did. A page's title goes with them (D42): as `titled`
 * has it, or else as the line it repeats.
 */
export function changeWords(file: string, changes: readonly WordChange[], titled: (title: string) => string = (t) => changes.find((c) => c.was.trim() === t)?.now ?? t): boolean {
  const { kind, zip, parts } = partsOf(file);
  const all = parts.flatMap((part) => part.lines.map((line) => ({ part, line })));
  const cuts = new Map(parts.map((p) => [p, [] as { from: number; to: number; text: string }[]]));
  for (const { i, was, now } of changes) {
    const at = all[i];
    if (!at || words(at.line) !== was) return false;
    const next = kind === 'text' ? now.replace(/[\r\n]+/g, ' ') : now.replace(/\s+/g, (s) => (s.includes('\u00A0') ? s : ' '));
    // Word by word, so that each new one stands where the old one was and the tags between them keep theirs.
    let k = 0;
    let run: { gone: Letter[]; text: string } | null = null;
    const put = () => {
      if (!run) return;
      const text = safe(run.text, kind);
      if (run.gone.length) run.gone.forEach((l, j) => cuts.get(at.part)!.push({ from: l.from, to: l.to, text: j ? '' : text }));
      else { const place = k ? at.line[k - 1].to : at.line[0].from; cuts.get(at.part)!.push({ from: place, to: place, text }); }
      run = null;
    };
    for (const piece of diffWords(was, next)) {
      const n = Array.from(piece.text).length;
      if (piece.op === '=') { put(); k += n; continue; }
      run ??= { gone: [], text: '' };
      if (piece.op === '+') run.text += piece.text;
      else { run.gone.push(...at.line.slice(k, k + n)); k += n; }
    }
    put();
  }
  if (kind === 'page' && changes.length) {
    const at = titleOf(parts[0].text);
    const next = at && titled(at.words);
    if (at && next !== at.words) cuts.get(parts[0])!.push({ from: at.from, to: at.to, text: safe(next!.replace(/\s+/g, ' ').trim(), kind) });
  }
  const done = new Map<string, string>();
  for (const [part, list] of cuts) {
    if (!list.length) continue;
    let out = part.text;
    for (const c of list.sort((a, b) => b.from - a.from)) out = out.slice(0, c.from) + c.text + out.slice(c.to);
    // Word drops a space at either end of a run unless told not to.
    done.set(part.name, kind === 'docx' ? out.replace(/<((?:\w+:)?t)>/g, '<$1 xml:space="preserve">') : out);
  }
  if (zip) overwrite(file, repack(zip, done));
  else for (const text of done.values()) overwrite(file, text);
  return true;
}
