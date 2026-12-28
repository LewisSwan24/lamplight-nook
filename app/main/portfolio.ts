import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { decoded } from '../shared/decoded';
import { fill, locale, strings } from '../shared/i18n';
import type { Portfolio } from '../shared/portfolio';
import { reallyInside } from './paths';
import { TURNS } from './one-file';
import { scrub, wholeWork } from './share';

/**
 * A book of works as one web page (plan-2.1.md K13): a cover, a list, and a chapter for each. A page is shown inside its
 * chapter in a frame of its own, shut off from the rest; a picture as it is; a text as text; any other file goes in
 * whole, to be taken out again. Everything is written into the page, nothing is fetched, and it goes through the same
 * wiping as any work that leaves the shop (share.ts).
 */
export type BookWork = { title: string; date: string; words: string; folder?: string; main?: string; /** In a folder the user lent: what the work made there. */ touched?: string[] };
const PICTURES: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
/** A single file bigger than this stays out of the page; its chapter says so. */
const MAX_FILE = 30 * 1024 * 1024;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const paragraphs = (s: string) => s.split(/\n+/).filter((l) => l.trim()).map((l) => `<p>${esc(l)}</p>`).join('');

/** A work stands in the book sealed off, where what it would remember has no place and asking for one stops its script: it gets one for as long as the book is open. */
export const KEEPS_HERE = "<script>try{window.localStorage.length}catch{for(const k of['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,k,{configurable:true,value:{getItem:(n)=>m.get(String(n))??null,setItem:(n,v)=>{m.set(String(n),String(v))},removeItem:(n)=>{m.delete(String(n))},clear:()=>m.clear(),key:(i)=>[...m.keys()][i]??null,get length(){return m.size}}})}}</script>";
/** What a chapter shows of its work. */
function inside(w: BookWork, n: number): string {
  const P = strings.ui.portfolio.page;
  const file = w.folder && w.main ? join(w.folder, w.main) : null;
  if (!file || !existsSync(file) || !reallyInside(w.folder!, file)) return `<p class="aside">${esc(P.gone)}</p>`;
  if (statSync(file).size > MAX_FILE) return `<p class="aside">${esc(fill(P.tooBig, { file: basename(file) }))}</p>`;
  const ext = extname(file).toLowerCase();
  if (ext === '.html' || ext === '.htm') {
    const page = wholeWork(w.folder!, w.main!, w.touched, true).replace(/^\s*(?:<!doctype[^>]*>)?/i, (top) => `${top.trim()}${KEEPS_HERE}`);
    return `<div class="stage"><iframe id="w${n}" title="${esc(w.title)}" sandbox="allow-scripts allow-popups allow-forms allow-modals allow-downloads" loading="lazy" srcdoc="${page.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe></div><p class="tools"><button type="button" data-full="w${n}">${esc(P.full)}</button></p>`;
  }
  const data = scrub(readFileSync(file), w.main!, w.folder!);
  if (PICTURES[ext]) return `<figure><img alt="${esc(w.title)}" src="data:${PICTURES[ext]};base64,${data.toString('base64')}"></figure>`;
  if (ext === '.md' || ext === '.txt' || ext === '.csv') return `<pre>${esc(decoded(data))}</pre>`;
  return `<p class="file"><a download="${esc(basename(file))}" href="data:application/octet-stream;base64,${data.toString('base64')}">${esc(fill(P.take, { file: basename(file) }))}</a></p>`;
}

const STYLE = `
:root { --ink: #33291f; --soft: #6d5d4c; --line: #d8cbb6; --paper: #fbf7ee; --card: #fffdf8; --mark: #8d4a26; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 17px/1.75 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', Georgia, 'Times New Roman', serif; }
.wrap { width: min(980px, 92vw); margin: 0 auto; }
header { min-height: 78vh; display: flex; flex-direction: column; justify-content: center; gap: 18px; border-bottom: 1px solid var(--line); }
h1 { margin: 0; font-size: clamp(36px, 7vw, 76px); line-height: 1.12; font-weight: 600; text-wrap: balance; }
.by { margin: 0; color: var(--soft); }
.intro { max-width: 36em; }
.intro p { margin: 0 0 .7em; }
nav { padding: 48px 0; border-bottom: 1px solid var(--line); }
nav ol { margin: 0; padding: 0; list-style: none; }
nav li { display: grid; grid-template-columns: 3em 1fr auto; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--line); }
nav li:first-child { border-top: 0; }
nav span, .date { color: var(--soft); font-size: 15px; font-variant-numeric: tabular-nums; }
a { color: var(--mark); text-underline-offset: 4px; text-decoration-thickness: 1px; }
section { padding: 72px 0; border-bottom: 1px solid var(--line); }
h2 { margin: 0 0 4px; font-size: clamp(25px, 3.6vw, 36px); line-height: 1.3; font-weight: 600; }
.words { max-width: 36em; margin: 18px 0; }
.words p { margin: 0 0 .7em; }
.stage { margin-top: 22px; border: 1px solid var(--line); background: #fff; }
iframe { display: block; width: 100%; height: min(76vh, 720px); border: 0; }
iframe:fullscreen { height: 100vh; background: #fff; }
.tools { margin: 10px 0 0; text-align: right; }
button { padding: 6px 14px; border: 1px solid var(--mark); border-radius: 4px; background: transparent; color: var(--mark); font: inherit; font-size: 15px; cursor: pointer; }
button:hover { background: var(--mark); color: #fff; }
:focus-visible { outline: 3px solid var(--mark); outline-offset: 3px; }
figure { margin: 22px 0 0; }
img { display: block; max-width: 100%; margin: 0 auto; border: 1px solid var(--line); }
pre { margin: 22px 0 0; padding: 20px 24px; max-height: 76vh; overflow: auto; border: 1px solid var(--line); background: var(--card); font: 15px/1.7 ui-monospace, Consolas, 'Microsoft YaHei', monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.file a { display: inline-block; padding: 12px 18px; border: 1px solid var(--line); background: var(--card); }
.aside { color: var(--soft); }
footer { padding: 36px 0 64px; color: var(--soft); font-size: 15px; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
@media print { header { min-height: 0; padding: 60px 0; } section { break-before: page; } .tools { display: none; } iframe { height: 900px; } pre { max-height: none; } }
`;
const SCRIPT = "document.addEventListener('click',function(e){var b=e.target.closest('[data-full]');if(b)document.getElementById(b.dataset.full).requestFullscreen();});";

export function portfolioPage(book: Portfolio, works: BookWork[], today: string): string {
  const P = strings.ui.portfolio.page;
  const title = book.title || P.untitled;
  return `<!doctype html>
<html lang="${locale()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<header class="wrap"><h1>${esc(title)}</h1><p class="by">${esc([book.by, today].filter(Boolean).join(' \u00B7 '))}</p>${book.intro ? `<div class="intro">${paragraphs(book.intro)}</div>` : ''}</header>
<nav class="wrap" aria-label="${esc(P.list)}"><ol>${works.map((w, i) => `<li><span>${i + 1}</span><a href="#c${i + 1}">${esc(w.title)}</a><span>${esc(w.date)}</span></li>`).join('')}</ol></nav>
<main class="wrap">
${works.map((w, i) => `<section id="c${i + 1}"><h2>${esc(w.title)}</h2><div class="date">${esc(w.date)}</div>${w.words ? `<div class="words">${paragraphs(w.words)}</div>` : ''}${inside(w, i + 1)}</section>`).join('\n')}
</main>
<footer class="wrap">${esc(fill(P.made, { n: String(works.length) }))}</footer>
<script>${SCRIPT}${TURNS}</script>
</body>
</html>
`;
}
