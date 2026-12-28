import { nativeImage } from 'electron';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decoded } from '../shared/decoded';
import { asPath, isInside, reallyInside } from './paths';
import { makeDocx } from './office/docx';
import { picture } from './office/picture';
import { readDocument } from './office/read';
import { makePptx } from './office/pptx';
import type { Block, SlideSpec } from './office/specs';
import { askPage } from './print';

/**
 * A finished page or text made into a Word file by the shop itself (plan-2.1.md K310): its headings, paragraphs, lists, tables and
 * pictures, to go on with by hand. How the page looks does not come along, only what is in it.
 */
const MOST = 2000;
export const canBeOffice = (file: string) => /\.(html?|md|txt|docx)$/i.test(file);

/** What a page has in it, in order, as it is drawn: what a script made is there too, and what is hidden is not. */
export const WALK = String.raw`(() => {
  const out = [];
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|NAV|BUTTON|INPUT|SELECT|TEXTAREA|SVG|CANVAS|AUDIO|VIDEO|IFRAME|HEAD)$/i;
  const BLOCK = 'h1,h2,h3,h4,h5,h6,p,ul,ol,table,img,div,section,article,blockquote,figure,pre,dl,header,footer,main,aside';
  // Where one line ends and the next begins, as it is drawn.
  const END = '\u0001';
  const row = (e) => { const s = getComputedStyle(e); return /flex$/.test(s.display) && !/^column/.test(s.flexDirection); };
  const seen = (e) => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden'; };
  const flat = (s) => s.replace(/\s+/g, ' ');
  const inline = (n) => {
    if (n.nodeType === 3) return flat(/^(pre|break)/.test(getComputedStyle(n.parentElement).whiteSpace) ? n.data.replace(/\r?\n/g, END) : n.data).replace(/\*/g, '\u2217');
    if (n.nodeType !== 1 || SKIP.test(n.tagName) || !seen(n)) return '';
    if (n.tagName === 'BR') return END;
    const t = Array.from(n.childNodes, inline).join('');
    const mark = /^(B|STRONG)$/.test(n.tagName) ? '**' : /^(I|EM)$/.test(n.tagName) ? '*' : '';
    const said = mark && t.trim() && !t.includes('*') ? t.split(END).map((l) => (l.trim() ? l.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, b, c) => a + mark + b + mark + c) : l)).join(END) : t;
    if (getComputedStyle(n).display.startsWith('inline')) return said;
    const end = row(n.parentElement) ? ' ' : END;
    return end + said + end;
  };
  const lines = (e) => Array.from(e.childNodes, inline).join('');
  const text = (e) => lines(e).replace(/[\s\u0001]+/g, ' ').trim();
  const bare = (e) => text(e).replace(/\*/g, '');
  const add = (b) => { if (out.length < 2000) out.push(b); };
  const say = (s) => { for (const l of s.split(END)) { const t = l.replace(/\s+/g, ' ').trim(); if (t) add({ p: t.slice(0, 20000) }); } };
  const own = (li) => { const c = li.cloneNode(true); document.body.append(c); c.querySelectorAll('ul,ol').forEach((x) => x.remove()); const t = text(c); c.remove(); return t; };
  // A list within one of its things stands further in, and the numbers go on after it.
  const listed = (l, deep, within) => {
    const ordered = l.tagName === 'OL';
    let list = [];
    let on = ordered && within;
    const put = () => { if (list.length) { add({ list: list.slice(0, 500), ...(ordered ? { ordered: true } : {}), ...(deep ? { deep } : {}), ...(on ? { goesOn: true } : {}) }); on = ordered; } list = []; };
    for (const li of l.children) {
      if (!seen(li)) continue;
      const lists = /^(UL|OL)$/.test(li.tagName);
      if (li.tagName !== 'LI' && !lists) continue;
      if (!lists) { const t = own(li); if (t) list.push(t); }
      const under = lists ? [li] : Array.from(li.querySelectorAll('ul,ol')).filter((x) => x.parentElement.closest('li,ul,ol') === li);
      if (under.length) { put(); under.forEach((x) => listed(x, deep + 1, ordered)); }
    }
    put();
  };
  const walk = (e) => {
    let loose = '';
    const flush = () => { say(loose); loose = ''; };
    for (const n of e.childNodes) {
      if (n.nodeType === 3) { loose += inline(n); continue; }
      if (n.nodeType !== 1 || SKIP.test(n.tagName) || !seen(n)) continue;
      const tag = n.tagName;
      const own = getComputedStyle(n).display.startsWith('inline') && !n.querySelector(BLOCK) && tag !== 'IMG';
      if (own) { loose += inline(n); continue; }
      flush();
      if (/^H[1-6]$/.test(tag)) { const t = bare(n); if (t) add({ h: Math.min(3, +tag[1]), text: t.slice(0, 1000) }); }
      else if (tag === 'IMG') { if (n.naturalWidth > 40 && n.naturalHeight > 40) add({ image: n.currentSrc || n.src, ...(n.alt ? { caption: n.alt.slice(0, 300) } : {}) }); }
      else if ((tag === 'UL' || tag === 'OL') && !n.querySelector('table,img,h1,h2,h3,h4')) listed(n, 0, false);
      else if (tag === 'TABLE') { const rows = Array.from(n.rows, (r) => Array.from(r.cells, (c) => bare(c)).slice(0, 50)).filter((r) => r.some(Boolean)).slice(0, 2000); if (rows.length) add({ table: { head: rows[0], rows: rows.slice(1) } }); }
      else if (row(n) && n.children.length < 5 && Array.from(n.children).every((c) => !c.children.length && !/^(H[1-6]|IMG|UL|OL|TABLE)$/.test(c.tagName))) say(lines(n));
      else if (n.querySelector(BLOCK)) walk(n);
      else say(lines(n));
    }
    flush();
  };
  walk(document.body);
  return out;
})()`;

/** Markdown, or a Word file as the shop reads it: enough of it for headings, lists, tables and pictures. */
const HAN = /[\u3000-\u303F\u4E00-\u9FFF\uFF00-\uFFEF]/;
/** Lines that run on into one another: a space between them, but not between two in Chinese (plan-2.1.md K471). */
const runOn = (lines: readonly string[]) => lines.reduce((s, l) => (!s ? l : HAN.test(s.at(-1)!) && HAN.test(l[0]) ? s + l : `${s} ${l}`), '');
/** The marks of Markdown that say something other than bold and italics, as words. */
const unmarked = (s: string) => s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\((https?:[^)\s]+)[^)]*\)/g, (_, t: string, u: string) => (t === u ? u : HAN.test(t) ? `${t}\uFF08${u}\uFF09` : `${t} (${u})`)).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/<br\s*\/?>/gi, ' ').replace(/(?<![\w_])__(?=\S)(.+?)(?<=\S)__(?![\w_])/g, '**$1**').replace(/~~(.+?)~~/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/^\[([ xX])\]\s+/, (_, x: string) => (x === ' ' ? '\u2610 ' : '\u2611 '));
/** `plainly`: a text without marks, where a new line is a new paragraph. */
export function blocksOfText(text: string, plainly = false): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => unmarked(c.trim().replaceAll('\\|', '|')).replace(/\*\*/g, ''));
  let para: string[] = [];
  let code = false;
  // The lists that are open, by how far in they stand; closed by a heading or by words at the edge.
  let open: { at: number; ordered: boolean }[] = [];
  let counted = false;
  const flush = () => { if (para.length) out.push({ p: unmarked(runOn(para)) }); para = []; };
  for (let i = 0; i < lines.length && out.length < MOST; i++) {
    if (plainly) { if (lines[i].trim()) out.push({ p: lines[i].trim() }); continue; }
    if (/^\s*(?:```|~~~)/.test(lines[i])) { flush(); code = !code; continue; }
    if (code) { if (lines[i].trim()) out.push({ p: lines[i].trimEnd().replaceAll('*', '\u2217') }); continue; }
    // What is quoted stands as a paragraph of its own; a line across the page is not writing.
    const l = lines[i].trim().replace(/^(?:>\s?)+/, '');
    if (/^(?:-{3,}|\*{3,}|_{3,}|(?:- ){2,}-|<!--.*-->)$/.test(l)) { flush(); continue; }
    const head = /^(#{1,6})\s+(.+)$/.exec(l);
    const item = /^(?:([-*+])|\d+[.)])\s+(.+)$/.exec(l);
    const image = /^!\[([^\]]*)\]\(([^)\s]+)[^)]*\)$/.exec(l);
    const inward = /^[ \t]*/.exec(lines[i])![0].replace(/\t/g, '    ').length;
    const above = out.at(-1);
    if (!l) flush();
    else if (head) { flush(); open = []; counted = false; out.push({ h: Math.min(3, head[1].length) as 1 | 2 | 3, text: unmarked(head[2]).replace(/[*#]+/g, '').trim() }); }
    else if (item) {
      flush();
      const ordered = !item[1];
      const first = ordered && parseInt(l, 10) === 1;
      open = open.filter((o) => o.at <= inward);
      if (!open.length || open.at(-1)!.at + 1 < inward) open.push({ at: inward, ordered });
      const deep = open.length - 1;
      const within = deep > 0 && open[deep - 1].ordered;
      open[deep] = { at: open[deep].at, ordered };
      const last = out.at(-1);
      // Its number says whether it goes on: with a line left between them, or something under one of them, 2 still comes after 1 (plan-2.1.md K491).
      if (last && 'list' in last && Boolean(last.ordered) === ordered && (last.deep ?? 0) === deep && !(first && ordered)) last.list.push(unmarked(item[2]));
      else out.push({ list: [unmarked(item[2])], ...(ordered ? { ordered } : {}), ...(deep ? { deep } : {}), ...(ordered && counted && (!first || within) ? { goesOn: true as const } : {}) });
      if (ordered) counted = true;
    } else if (l.startsWith('|') && /^\|?[\s:|-]+\|?$/.test(lines[i + 1]?.trim() ?? '')) {
      flush();
      const rows: string[][] = [];
      const top = cells(l);
      for (i += 2; lines[i]?.trim().startsWith('|'); i++) rows.push(cells(lines[i]));
      i--;
      out.push({ table: { head: top, rows } });
    } else if (image) { flush(); out.push({ image: image[2], ...(image[1] ? { caption: image[1] } : {}) }); }
    else if (inward > 1 && open.length && !para.length && above && 'list' in above) { const was = above.list.pop()!; above.list.push(/[\u3002\uFF01\uFF1F\uFF1B\uFF1A\uFF0C\u3001]$/.test(was) ? was + unmarked(l) : `${was} ${unmarked(l)}`); }
    else { if (!inward) open = []; para.push(l); }
  }
  flush();
  return out;
}

/** Its pictures by the name they go by in the blocks; those that cannot be read, or lie outside the work, are left out with their block. */
export async function contentOf(folder: string, file: string): Promise<{ blocks: Block[]; images: (rel: string) => Buffer }> {
  const page = /\.html?$/i.test(file);
  const blocks = page ? await askPage<Block[]>(folder, file, WALK) : blocksOfText(/\.docx$/i.test(file) ? readDocument(file) : decoded(readFileSync(file)), /\.txt$/i.test(file));
  const got = new Map<string, Buffer>();
  const read = (src: string): Buffer | null => {
    const kept = /^data:image\/[\w.+-]+;base64,(.+)$/.exec(src);
    const path = kept ? null : src.startsWith('file:') ? fileURLToPath(src.split(/[?#]/)[0].replace(/%(?![0-9a-f]{2})/gi, '%25')) : /^[a-z]+:|^\/\//i.test(src) ? null : resolve(dirname(file), asPath(src));
    if (!kept && (!path || !isInside(folder, path) || !existsSync(path) || !reallyInside(folder, path))) return null;
    const data = kept ? Buffer.from(kept[1], 'base64') : readFileSync(path!);
    try { picture(data); return data; } catch { const image = nativeImage.createFromBuffer(data); return image.isEmpty() ? null : image.toPNG(); }
  };
  const kept = blocks.filter((b) => {
    if (!('image' in b)) return true;
    try { const data = read(b.image); if (data) got.set(b.image, data); return !!data; } catch { return false; }
  });
  return { blocks: kept, images: (rel) => got.get(rel)! };
}

const BULLETS = 6;
const LONG = 48;
const plain = (s: string) => s.replace(/\*+/g, '').trim();
/** The first thing a paragraph says, short enough to be read off a wall. */
const brief = (s: string) => { const t = plain(s); const one = /^.*?(?:[\u3002\uFF01\uFF1F]|[.!?](?=\s|$))/.exec(t)?.[0] ?? t; return ([...one].length > LONG * (/[\u4e00-\u9fff]/.test(one) ? 1 : 2) ? `${[...one].slice(0, LONG * (/[\u4e00-\u9fff]/.test(one) ? 1 : 2) - 1).join('')}\u2026` : one).replace(/[\u3002.]$/, ''); };

/** A first draft of slides (plan-2.1.md K311): a slide a heading, a line a paragraph, and the paragraphs whole in the notes. Pure. */
export function slidesFrom(blocks: readonly Block[], title: string): SlideSpec {
  const own = blocks.find((b): b is Extract<Block, { h: number }> => 'h' in b && b.h === 1)?.text;
  const name = own ?? title;
  const slides: SlideSpec['slides'] = [{ layout: 'title', title: name }];
  let head = '';
  let lines: string[] = [];
  let notes: string[] = [];
  const flush = () => {
    for (let i = 0; i < lines.length; i += BULLETS) slides.push({ layout: 'bullets', title: head || name, bullets: lines.slice(i, i + BULLETS), ...(i || !notes.length ? {} : { notes: notes.join('\n\n').slice(0, 15_000) }) });
    lines = [];
    notes = [];
  };
  for (const b of blocks) {
    if ('h' in b) { if (b.text === own && b.h === 1) continue; flush(); head = b.text; }
    else if ('p' in b) { if (brief(b.p)) lines.push(brief(b.p)); notes.push(plain(b.p)); }
    else if ('list' in b) { lines.push(...b.list.map(brief).filter(Boolean)); if (b.list.some((x) => brief(x) !== plain(x))) notes.push(...b.list.map(plain)); }
    // A table is read out a row at a time: what it is about, and the rest.
    else if ('table' in b) { const rows = b.table.rows.slice(0, BULLETS).map((r) => r.filter(Boolean).slice(0, 4).join(' \u00B7 ')); lines.push(...rows.filter(Boolean)); notes.push([b.table.head, ...b.table.rows.slice(0, 60)].map((r) => r.join(' | ')).join('\n')); }
    else if ('image' in b) { flush(); slides.push({ layout: 'image', title: b.caption && [...b.caption].length <= 40 ? b.caption : head || name, image: b.image }); }
  }
  flush();
  return { title: name, slides: slides.slice(0, 200) };
}
export async function toSlides(folder: string, file: string, title: string): Promise<Buffer | null> {
  const { blocks, images } = await contentOf(folder, file);
  return blocks.length ? makePptx(slidesFrom(blocks, title), images) : null;
}

export async function toWord(folder: string, file: string, title: string): Promise<Buffer | null> {
  const { blocks, images } = await contentOf(folder, file);
  if (!blocks.length) return null;
  // A page that begins with its own title needs no other above it.
  const first = blocks[0];
  return makeDocx({ ...('h' in first && first.h === 1 ? {} : { title: title || basename(file, extname(file)) }), blocks }, images);
}
