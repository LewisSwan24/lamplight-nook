import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { decoded } from '../shared/decoded';
import { diffLines } from '../shared/diff';
import type { FileChange, FileComparison } from '../shared/types';
import { readDocument } from './office/read';

/**
 * Two rounds of a project side by side (plan-2.1.md K12): which files are new, gone or changed, and what changed inside
 * one. A web page is compared as it reads, not as it is written; Word, Excel and PowerPoint by their text; pictures are
 * shown one beside the other. Works on the kept versions (project-versions.ts), never on the project's folder.
 */
const TEXT = new Set(['.txt', '.md', '.csv', '.json', '.css', '.js', '.ts', '.svg', '.xml', '.yaml', '.yml', '.ics', '.eml', '.srt', '.tsv']);
const PAGE = new Set(['.html', '.htm']);
const OFFICE = new Set(['.docx', '.xlsx', '.pptx']);
export const PICTURE: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
/** A text longer than this, or a picture bigger, is only said to have changed. */
const MAX_LINES = 6000;
export const MAX_PICTURE = 12 * 1024 * 1024;

export const kindOf = (rel: string): FileChange['kind'] => {
  const ext = extname(rel).toLowerCase();
  return PAGE.has(ext) ? 'page' : TEXT.has(ext) ? 'text' : OFFICE.has(ext) ? 'office' : ext in PICTURE ? 'picture' : 'other';
};

/** The files of the two rounds: changed ones first, then new and gone, then the same, each by name. */
export function changesBetween(a: Record<string, string>, b: Record<string, string>): FileChange[] {
  const order = { changed: 0, added: 1, removed: 2, same: 3 };
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map((rel): FileChange => ({ rel, kind: kindOf(rel), change: !(rel in a) ? 'added' : !(rel in b) ? 'removed' : a[rel] === b[rel] ? 'same' : 'changed' }))
    .sort((x, y) => order[x.change] - order[y.change] || x.rel.localeCompare(y.rel));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '\u00A9', middot: '\u00B7', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', times: '\u00D7' };
/** A page's words as they read down it: a line a block, without its scripts and styles. */
export function wordsOfPage(html: string): string[] {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/<(br|hr)\b[^>]*>|<\/?(p|div|section|article|header|footer|main|aside|nav|h[1-6]|ul|ol|li|dl|dt|dd|table|thead|tbody|tr|figure|figcaption|blockquote|pre|form|details|summary|title|body|head|html|button|option)\b[^>]*>/gi, '\n')
    .replace(/<\/t[dh]\s*>/gi, ' \u00B7 ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, e: string) => {
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : e.startsWith('#') ? Number(e.slice(1)) : NaN;
      return Number.isNaN(n) ? ENTITIES[e.toLowerCase()] ?? whole : n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .split('\n').map((l) => l.trim()).filter(Boolean);
}

/** The words in a work's own file as they read, a line each (K17, K18); none for a picture or anything else without words. */
export function wordsOfFile(file: string): string[] {
  const kind = kindOf(file);
  if (kind !== 'office' && kind !== 'page' && kind !== 'text') return [];
  if (kind === 'office') return readDocument(file).split(/\r?\n/).filter((l) => l.trim());
  const text = decoded(readFileSync(file)).replace(/^\uFEFF/, '');
  return kind === 'page' ? wordsOfPage(text) : text.split(/\r?\n/).filter((l) => l.trim());
}

/** `path`: where a version's file is kept, by its content, so without its name; an office file needs one to be read. */
function linesOf(rel: string, path: string | null, source: boolean): string[] {
  if (!path) return [];
  const kind = kindOf(rel);
  if (kind === 'office') {
    const dir = mkdtempSync(join(tmpdir(), 'lamplight-compare-'));
    try {
      const file = join(dir, `file${extname(rel).toLowerCase()}`);
      writeFileSync(file, readFileSync(path));
      return readDocument(file).split(/\r?\n/).filter((l) => l.trim());
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const text = decoded(readFileSync(path)).replace(/^\uFEFF/, '');
  return kind === 'page' && !source ? wordsOfPage(text) : text.split(/\r?\n/);
}

export function compareFile(rel: string, before: string | null, after: string | null, source: boolean): FileComparison {
  const kind = kindOf(rel);
  const sizes = { before: before ? statSync(before).size : null, after: after ? statSync(after).size : null };
  if (kind === 'picture') {
    const show = (path: string | null) => (path && statSync(path).size <= MAX_PICTURE ? `data:${PICTURE[extname(rel).toLowerCase()]};base64,${readFileSync(path).toString('base64')}` : null);
    return { kind: 'pictures', before: show(before), after: show(after) };
  }
  if (kind === 'other') return { kind: 'sizes', ...sizes };
  const [a, b] = [linesOf(rel, before, source), linesOf(rel, after, source)];
  return a.length > MAX_LINES || b.length > MAX_LINES ? { kind: 'sizes', ...sizes } : { kind: 'rows', rows: diffLines(a, b) };
}
