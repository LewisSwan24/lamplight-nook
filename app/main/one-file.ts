import { posix } from 'node:path';

/**
 * A work of several pages as one file, its links still leading somewhere, and the pictures whose names a script puts
 * together as it runs. The file opens at the first page; the others and those pictures travel in a script at its top. A link to
 * another page puts "#!about.html" after the address and reads the file again, so that each page starts afresh and
 * the way back works. In a frame, as in the book of works, that cannot be done: there it asks whoever holds the frame for the page
 * (`TURNS`). Pure: what a page is and where an address leads are handed in.
 */
export type Parts = {
  main: string;
  /** A page of the work with everything of its own written in, wiped for going out. */
  page: (rel: string) => string;
  /** The page of the work an address in another one leads to. */
  leads: (from: string, ref: string) => string | null;
  /** Pictures and sounds there are in the work, and one of them written out. */
  media: readonly string[];
  uri: (rel: string) => string;
  /** It is shown in a sealed frame, where a script that leaves for another page is not told of: there it asks for it itself. */
  sealed?: boolean;
};
const MOST_PAGES = 200;
/** Stands in a file that carries more than one page. */
export const MANY = 'const PAGES={"';
/** For a page that holds such a file in a frame: it asks for another page of itself, and is opened again at that one. */
export const TURNS = "addEventListener('message',(e)=>{if(typeof e.data!=='string'||!e.data.startsWith('#!'))return;for(const f of document.querySelectorAll('iframe'))if(f.contentWindow===e.source){const n=f.cloneNode();n.name=e.data;f.replaceWith(n)}});";

const NAMED = /(["'`])([^"'`<>\n]{1,300}?\.html?(?:[?#][^"'`<>\n]{0,200})?)\1|\shref=([^\s"'>]+\.html?(?:[?#][^\s"'>]*)?)/gi;
/** Left by script: these cannot be caught as they happen, so the address itself is changed. */
const GOES = /((?:\b(?:window|document|self)\.)?(?:\blocation(?:\.href)?\s*=\s*|\blocation\.(?:assign|replace)\(\s*|\bopen\(\s*))(["'`])([^"'`<>\n]{1,300}?\.html?)((?:[?#][^"'`<>\n]*)?)\2/gi;

/** The beginnings and ends of the names a script puts together: 'photos/' + n + '.jpg', `photos/${n}.jpg`. */
function pieces(html: string): { heads: string[]; tails: string[] } {
  const code = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1]).join('\n');
  const all = (re: RegExp) => [...new Set([...code.matchAll(re)].map((m) => m[1]))];
  return {
    heads: [...all(/([^"'`\s(=<>\\,;]{0,200}\/[^"'`\s(=<>\\,;/]{0,60})(?:["'`]\s*\+|\$\{)/g), ...all(/["'`]([^"'`\s<>\\]{1,200}\/)["'`]/g)],
    tails: all(/(?:\+\s*["'`]|\})([^"'`\s<>{}()]{0,60}\.(?:png|jpe?g|gif|webp|svg|avif|bmp|mp3|wav|ogg|m4a|mp4|webm))\b/gi),
  };
}
function piecedTogether(rel: string, html: string, media: readonly string[]): string[] {
  const { heads, tails } = pieces(html);
  const from = heads.filter((h) => !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(h)).map((h) => posix.join(posix.dirname(rel), h)).filter((h) => h !== './' && !h.startsWith('..'));
  return media.filter((m) => from.some((h) => m.startsWith(h)) || tails.some((t) => m.toLowerCase().endsWith(t.toLowerCase())));
}

export function oneFile(p: Parts): string {
  const pages = new Map<string, string>();
  const pics = new Set<string>();
  const next = [p.main];
  for (let rel = next.shift(); rel !== undefined; rel = next.shift()) {
    if (pages.has(rel) || pages.size >= MOST_PAGES) continue;
    const at = rel;
    const html = p.page(at);
    for (const m of html.matchAll(NAMED)) { const to = p.leads(at, m[2] ?? m[3]); if (to) next.push(to); }
    for (const m of piecedTogether(at, html, p.media)) pics.add(m);
    pages.set(at, html.replace(GOES, (whole, does: string, q: string, ref: string, rest: string) => { const to = p.leads(at, ref); if (!to) return whole; return p.sealed ? `parent.postMessage(${q}#!${to}${rest}${q},'*'${does.trimEnd().endsWith('(') ? '' : ')'}` : `${does}${q}#!${to}${rest}${q}`; }));
  }
  const first = pages.get(p.main)!;
  pages.delete(p.main);
  if (!pages.size && !pics.size) return first;
  const told = (of: [string, string][]) => JSON.stringify(Object.fromEntries(of)).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const top = `<meta charset="utf-8"><script>(()=>{const PAGES=${told([...pages])},PICS=${told([...pics].map((m) => [m, p.uri(m)]))},MAIN=${told([['at', p.main]])}.at;\n${CARRIES}})()</script>`;
  return first.replace(/^\s*(?:<!doctype[^>]*>)?/i, (doc) => `${doc.trim() || '<!doctype html>'}${top}`);
}

/** Runs before anything of the page that is shown. */
const CARRIES = String.raw`
const plain = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const has = (page) => page === MAIN || Object.hasOwn(PAGES, page);
const HELD = location.protocol === 'about:';
// "#!menu.html?of=tea#top": the page, what is asked of it, and the place on it.
const named = () => {
  const m = /^#!([^?#]*)(\?[^#]*)?(#.*)?$/.exec(HELD ? window.name : location.hash);
  const page = m && plain(m[1]);
  return page && has(page) ? { page, asks: m[2] || '', place: plain((m[3] || '').slice(1)) } : null;
};
const start = named();
const here = start ? start.page : MAIN;
const to = (ref) => {
  if (!ref || /^(?:data:|blob:|#)/i.test(ref) || ref.includes('#!')) return null;
  try {
    const u = new URL(ref.replace(/%(?![0-9a-f]{2})/gi, '%25'), 'http://work.invalid/' + here.split('/').map(encodeURIComponent).join('/'));
    return u.host === 'work.invalid' ? { file: plain(u.pathname.slice(1)), asks: u.search, place: u.hash } : null;
  } catch { return null; }
};
const address = (t) => t.asks + '#!' + encodeURI(t.file).replace(/[?#]/g, encodeURIComponent) + t.place;
const show = (place) => { const e = place && document.getElementById(place); if (e) e.scrollIntoView(); };

// What is asked of a page belongs before the "#", where its script looks for it.
if (!HELD && start && start.asks && start.asks !== location.search) { location.replace(location.pathname + address({ file: start.page, asks: start.asks, place: start.place && '#' + start.place })); return; }
addEventListener('hashchange', () => {
  if (HELD) return;
  const now = named();
  if (now && now.page === here && !now.asks) return show(now.place);
  if (now && (now.asks || location.search)) return location.replace(location.pathname + address({ file: now.page, asks: now.asks, place: now.place && '#' + now.place }));
  if (now ? now.page !== here : here !== MAIN && !location.href.includes('#')) location.reload();
});
// Read again, a page is put back where the last one stood, a moment after it is there; the place asked for comes after that.
if (start && start.place) addEventListener('load', () => setTimeout(() => show(start.place), 60));
const turn = (e) => {
  const a = e.target.closest && e.target.closest('a[href],area[href]');
  const t = a && !a.hasAttribute('download') && to(a.getAttribute('href'));
  if (!t || !has(t.file)) return;
  if (!HELD) return a.setAttribute('href', address(t));
  e.preventDefault();
  parent.postMessage(address({ ...t, asks: '' }), '*');
};
addEventListener('click', turn, true);
addEventListener('auxclick', turn, true);
// A button that goes to another page by script, in a frame.
if (HELD && window.navigation) navigation.addEventListener('navigate', (e) => {
  const at = e.destination.url.indexOf('#!');
  if (at < 0 || !e.cancelable) return;
  e.preventDefault();
  parent.postMessage(e.destination.url.slice(at).replace(/\?[^#]*/, ''), '*');
});
addEventListener('submit', (e) => {
  const t = to(e.target.getAttribute && e.target.getAttribute('action'));
  if (t && has(t.file) && !HELD) { e.target.method = 'get'; e.target.setAttribute('action', address(t)); }
}, true);

if (Object.keys(PICS).length) {
  const pic = (ref) => { const t = to(String(ref)); return t && Object.hasOwn(PICS, t.file) ? PICS[t.file] : null; };
  for (const kind of [HTMLImageElement, HTMLMediaElement, HTMLSourceElement]) {
    const its = Object.getOwnPropertyDescriptor(kind.prototype, 'src');
    Object.defineProperty(kind.prototype, 'src', { ...its, set(v) { its.set.call(this, pic(v) || v); } });
  }
  const Sound = window.Audio;
  window.Audio = function (src) { const a = new Sound(); if (src !== undefined) a.src = src; return a; };
  window.Audio.prototype = Sound.prototype;
  const mend = (e) => {
    for (const name of ['src', 'poster', 'href', 'xlink:href']) {
      if (name.endsWith('href') && e.localName !== 'image') continue;
      const got = e.hasAttribute(name) && pic(e.getAttribute(name));
      if (got) { e.removeAttribute('srcset'); e.setAttribute(name, got); }
    }
    const style = e.getAttribute('style');
    if (style && /url\(/i.test(style)) {
      const now = style.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, (whole, q, ref) => { const got = pic(ref); return got ? 'url("' + got + '")' : whole; });
      if (now !== style) e.setAttribute('style', now);
    }
  };
  new MutationObserver((seen) => {
    for (const s of seen) {
      if (s.type === 'attributes') mend(s.target);
      for (const n of s.addedNodes) if (n.nodeType === 1) { mend(n); n.querySelectorAll('[src],[poster],[style],image').forEach(mend); }
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'poster', 'style', 'href'] });
}

if (here !== MAIN) {
  // The page asked for is written in here; what follows, the first page, becomes plain words nobody sees, and goes.
  addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('plaintext')) e.remove(); });
  document.write(PAGES[here] + '<plaintext style="display:none!important">');
}
`;
