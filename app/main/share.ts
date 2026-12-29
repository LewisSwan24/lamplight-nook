import { isUtf8 } from 'node:buffer';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { folderName } from './commission';
import { CSS_IMPORT, CSS_URL, urlOf } from './css-urls';
import { workEntries } from './export';
import { oneFile } from './one-file';
import { textIn } from './own-write';
import { asPath, isInside, reallyInside } from './paths';
import { entriesIn } from './versions';
import { LOCALES } from '../shared/i18n';
import { quietInside, quietMedia } from './quiet-media';
import { zip } from './zip';

/**
 * Sharing a work (docs/plan-1.5.md E2): it goes out as one file the user saves or puts in a cloud folder and passes on
 * themselves. Nothing is uploaded from here. What goes out is the work alone: the slip, the staff's notes and the
 * recordings live in the data folder, never in the work's; text that names the work's folder, the user's home folder
 * or anything like a key is wiped from what is shared.
 */
import type { ShareFormat } from '../shared/types';
export type { ShareFormat };

const PAGE = /\.html?$/i;

/**
 * What the shop put in the work's folder to work from, which is not the work (E6): the list of the user's folder a tidying
 * commission is given, and what the staff read in from a connected cloud folder. Named in either language, since the
 * work may have been made in the other one. What the user handed over for the work stays: the work often uses it.
 */
const INPUTS = Object.values(LOCALES).flatMap((S) => [S.ui.files.listing, `${S.ui.files.fromFolder}/`]);
const isInput = (rel: string) => INPUTS.some((n) => (n.endsWith('/') ? rel.startsWith(n) : rel === n));
/** Documents and pictures that are shared as they are. */
const AS_IS = /\.(docx|pptx|xlsx|pdf|md|txt|csv|png|jpe?g|gif|webp|svg)$/i;

/**
 * The formats a work can be shared in, the one that suits it first. A small tool goes whole: its main file is only the
 * note that comes with the script.
 */
export function shareFormats(main?: string, template?: string): ShareFormat[] {
  if (template === 'tool') return ['zip'];
  if (main && PAGE.test(main)) return ['pdf', 'page', 'long', 'zip'];
  if (main && AS_IS.test(main)) return ['file', 'zip'];
  return ['zip'];
}

const TEXT = /\.(html?|css|[cm]?js|json[lc]?|md|txt|csv|tsv|svg|xml|ya?ml|py|tsx?|jsx|vue|bat|cmd|ps1|sh|command|ini|cfg|conf|toml|env|log|vbs|ahk|srt|vtt|ics|vcf|tex|rtf|webmanifest)$/i;
export const KEYS = /sk-ant-[A-Za-z0-9_-]+/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The bytes older Windows programs write a sign with, in each of the ways of East Asia: found by reading every pair once. */
let pairs: Map<string, Buffer[]> | undefined;
function olderBytes(ch: string): Buffer[] {
  if (!pairs) {
    pairs = new Map();
    for (const way of ['gbk', 'big5', 'shift_jis', 'euc-kr']) {
      const read = new TextDecoder(way);
      for (let a = 0x81; a < 0xff; a++) for (let b = 0x40; b < 0xff; b++) {
        const two = Buffer.from([a, b]), said = read.decode(two);
        if ([...said].length === 1 && said !== '\ufffd') pairs.set(said, [...(pairs.get(said) ?? []), two]);
      }
    }
  }
  return pairs.get(ch) ?? [];
}
/** A folder in every way a file may write it: either slash, a backslash twice as in a script, and any sign as a code (%7E, \u5f20, &amp;). */
export function written(path: string, byBytes = false): string {
  const sign = (ch: string): string => {
    if (/[\\/]/.test(ch)) return '(?:/|\\\\{1,2}|%5C|%2F)';
    if (/[A-Za-z0-9]/.test(ch)) return ch;
    const units = [...Array(ch.length).keys()].map((i) => `\\\\u${ch.charCodeAt(i).toString(16).padStart(4, '0')}`).join('');
    const bytes = [...Buffer.from(ch)].map((b) => `%${b.toString(16).padStart(2, '0')}`).join('');
    // Read a byte at a time, a sign is the bytes it is written with.
    const raw = byBytes && ch > '\x7f' ? [Buffer.from(ch), ...olderBytes(ch)].map((b) => `|${escapeRe(b.toString('latin1'))}`).join('') : '';
    return `(?:${escapeRe(ch)}|${bytes}|${units}${raw}${ch === '&' ? '|&amp;' : ''})`;
  };
  return `(?:file:/{2,3})?${[...path].map(sign).join('')}`;
}

/**
 * A file as it may go out: in a text file, the work's folder, the user's home folder (however they are written) and anything shaped like a key are wiped. Any other file, and a text file with none of them, is the same buffer.
 */
export function scrub(data: Buffer, name: string, folder: string, home = homedir()): Buffer {
  // A phone writes into each photo where it was taken, which is often someone's home.
  const quiet = quietMedia(data, name);
  if (quiet !== data || !TEXT.test(name)) return quiet;
  // Older Windows programs write Chinese another way, and PowerShell two bytes a letter: what is not touched stays as it was.
  const as = data[0] === 0xff && data[1] === 0xfe ? 'utf16le' : isUtf8(data) ? 'utf8' : 'latin1';
  const text = data.toString(as);
  const stands = STANDS.find(([kind]) => kind.test(name));
  let out = quietInside(text).replace(KEYS, '');
  for (const [path, here] of [[folder, stands?.[1] ?? ''], [home, stands?.[2] ?? '']]) {
    const it = written(path, as === 'latin1');
    // Nothing is filled in between single quotes: those become double ones.
    if (here.startsWith('$')) out = out.replace(new RegExp(`'${it}([^'"$\`\n]*)'`, 'gi'), (_, rest: string) => `"${here}${rest}"`);
    out = out.replace(new RegExp(it, 'gi'), () => here);
  }
  return out === text ? data : Buffer.from(out, as);
}
/** In a file that is started, the folders of whoever starts it: the work's own, and the home folder. */
const STANDS: [RegExp, string, string][] = [[/\.(?:cmd|bat)$/i, '%~dp0.', '%USERPROFILE%'], [/\.ps1$/i, '$PSScriptRoot', '$HOME'], [/\.(?:sh|command)$/i, '.', '$HOME']];

const MIME: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.avif': 'image/avif', '.bmp': 'image/bmp', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.csv': 'text/csv', '.txt': 'text/plain', '.pdf': 'application/pdf',
};

/** A file the page asks for, if it is in the work's folder for real; null for the network, another computer or anywhere else. */
function local(folder: string, from: string, ref: string): string | null {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return null;
  const rel = asPath(ref);
  if (!rel) return null;
  const path = resolve(dirname(from), rel);
  return isInside(folder, path) && statSync(path, { throwIfNoEntry: false })?.isFile() && reallyInside(folder, path) ? path : null;
}
/** A file of the work written into the page. Scrubbed first: once it is base64, the page's own scrub cannot see into it. */
const dataUri = (folder: string, path: string) =>
  `data:${MIME[extname(path).toLowerCase()] ?? 'application/octet-stream'};base64,${scrub(readFileSync(path), path, folder).toString('base64')}`;

/** A stylesheet with its own files written in and nothing it would fetch from elsewhere. */
function css(folder: string, from: string, text: string, asked: readonly string[] = []): string {
  return text
    .replace(CSS_IMPORT, (_whole, ...m: (string | undefined)[]) => {
      const path = local(folder, from, urlOf(m));
      if (!path || !/\.css$/i.test(path) || asked.includes(path)) return '';
      const [its, when] = [css(folder, path, textIn(path), [...asked, path]), (m[5] ?? '').trim()];
      return when && !/^(?:layer|supports)\b/i.test(when) ? `@media ${when} {${its}}` : its;
    })
    .replace(/@import\b[^;{}]*;?/gi, '')
    .replace(CSS_URL, (whole: string, ...m: unknown[]) => {
      const ref = urlOf(m.slice(0, 5) as (string | undefined)[]);
      if (/^(?:data:|#)/i.test(ref)) return whole;
      const path = local(folder, from, ref);
      // One of several files of a font: the others still count.
      const rest = String(m[6]).slice(Number(m[5]) + whole.length);
      return path ? `url("${dataUri(folder, path)}")` : /^\s*format\(/i.test(rest) ? 'url("data:,")' : 'none';
    });
}

const ATTR = (name: string) => new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
const attr = (tag: string, name: string) => {
  const m = ATTR(name).exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4]) : undefined;
};

/**
 * A page as one file: its pictures, stylesheets, scripts and fonts from the work's folder written into it, and every
 * load from the network or from outside the folder taken out. Ordinary links (`<a href>`) stay: they are what it says.
 */
export function singlePage(folder: string, file: string): string {
  const from = join(folder, file);
  let html = textIn(from);
  html = html.replace(/<base\b[^>]*>/gi, '');
  // Stylesheets become <style>; any other <link> keeps a file of its own folder (an icon) or goes.
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = attr(tag, 'href') ?? '';
    const path = local(folder, from, href);
    if (/\brel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) {
      const media = attr(tag, 'media');
      return path ? `<style${media ? ` media="${media.replaceAll('"', '&quot;')}"` : ''}>${css(folder, path, textIn(path))}</style>` : '';
    }
    return path ? tag.replace(ATTR('href'), ` href="${dataUri(folder, path)}"`) : '';
  });
  // One that waits for the page to be read (defer) would not wait once it is written into it: it goes to the end (plan-2.1.md K489).
  const last: string[] = [];
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (whole, open: string) => {
    const src = attr(open, 'src');
    if (src === undefined) return whole;
    const path = local(folder, from, src);
    if (!path) return '';
    const script = `<script${open.replace(ATTR('src'), '')}>${textIn(path).replace(/<\/script/gi, '<\\/script')}</script>`;
    if (!/\s(?:defer|async)\b/i.test(open) || attr(open, 'type') === 'module') return script;
    last.push(script);
    return '';
  });
  const end = html.toLowerCase().lastIndexOf('</body');
  if (last.length) html = end < 0 ? html + last.join('') : html.slice(0, end) + last.join('') + html.slice(end);
  html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (_w, open: string, body: string) => `<style${open}>${css(folder, from, body)}</style>`);
  // Every other tag: what it loads comes from the folder or is taken out; a style attribute is a little stylesheet.
  const used = new Set<string>();
  const inline = (path: string) => { used.add(path); return dataUri(folder, path); };
  const media = (ref: string) => (MEDIA.test(ref) ? local(folder, from, ref) : null);
  html = html.replace(WHOLE, (whole, open: string | undefined, body: string, close: string, name: string | undefined) => {
    if (open !== undefined) return `${open}${script(body, media, inline)}${close}`;
    if (!name) return whole;
    let out = whole;
    for (const at of /^(?:image|feimage)$/i.test(name) ? ['href', 'xlink:href'] : ['src', 'poster', 'data']) {
      const ref = attr(out, at);
      if (ref === undefined || /^(?:data:|#)/i.test(ref)) continue;
      const path = local(folder, from, ref);
      out = out.replace(ATTR(at), () => (path ? ` ${at}="${inline(path)}"` : ''));
    }
    // Pictures that wait until one scrolls to them.
    out = out.replace(/(\sdata-[\w-]+\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi, (same, head: string, a?: string, b?: string) => { const path = media(a ?? b ?? ''); return path ? `${head}"${inline(path)}"` : same; });
    out = out.replace(ATTR('srcset'), '');
    const style = attr(out, 'style');
    if (style !== undefined) out = out.replace(ATTR('style'), () => ` style="${css(folder, from, style.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")).replaceAll('"', '&quot;')}"`);
    return out;
  });
  // What there is to download, and a large picture behind a small one.
  return html.replace(/(<(script|style)\b[^>]*>[\s\S]*?<\/\2\s*>)|<a\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi, (tag, other?: string) => {
    const path = other === undefined ? local(folder, from, attr(tag, 'href') ?? '') : null;
    const get = path && /\sdownload\b/i.test(tag.replace(/"[^"]*"|'[^']*'/g, ''));
    if (!path || PAGE.test(path) || (!get && (!MEDIA.test(path) || used.has(path)))) return tag;
    const out = tag.replace(ATTR('href'), () => ` href="${dataUri(folder, path)}"`);
    return get && attr(tag, 'download') === undefined ? out.replace(/\sdownload\b/i, () => ` download="${basename(path).replaceAll('"', '&quot;')}"`) : out;
  });
}
const MEDIA = /\.(?:png|jpe?g|gif|webp|svg|avif|bmp|mp3|wav|ogg|m4a|mp4|webm)(?:[?#].*)?$/i;
/** A comment, a script with what is in it, or any tag but a link; quoted, a ">" ends nothing. */
const WHOLE = /<!--[\s\S]*?-->|(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)|<(?!a\b|\/)([a-z][a-z0-9-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
/** The pictures and sounds a script names, written into it; the tags it puts together as it runs are its own, but for what they would fetch from the web. */
const script = (text: string, media: (ref: string) => string | null, inline: (path: string) => string): string => text
  .replace(/\s(?:src|srcset|poster)=(\\?["'])(?:https?:)?\/\/[^"'\\]*\1/gi, '')
  .replace(/(["'`])([^"'`\n\\$<>]{1,300})\1/g, (whole, q: string, ref: string) => { const path = media(ref); return path ? `${q}${inline(path)}${q}` : whole; })
  .replace(/url\(\s*([^"'`)\s$\\]+)\s*\)/gi, (whole, ref: string) => { const path = media(ref); return path ? `url(${inline(path)})` : whole; });

/** The page with the others it leads to, and the pictures its script finds by itself; from a folder the user lent only what the work made. */
export function wholeWork(folder: string, main: string, touched?: string[], sealed?: boolean): string {
  const rel = (path: string) => relative(folder, path).replaceAll('\\', '/');
  const made = touched && new Set(touched.map((n) => n.replaceAll('\\', '/')));
  const goes = (n: string) => !isInput(n) && (!made || made.has(n));
  return oneFile({
    sealed,
    main: rel(join(folder, main)),
    page: (page) => scrub(Buffer.from(singlePage(folder, page)), page, folder).toString('utf8'),
    leads: (from, ref) => { const path = local(folder, join(folder, from), ref); return path && PAGE.test(path) && goes(rel(path)) ? rel(path) : null; },
    media: [...(made ?? entriesIn(folder))].filter((n) => MEDIA.test(n) && goes(n) && local(folder, join(folder, main), `./${encodeURI(relative(dirname(main), n).replaceAll('\\', '/')).replace(/[?#]/g, encodeURIComponent)}`)),
    uri: (n) => dataUri(folder, join(folder, n)),
  });
}

/** A work as the one file that is shared, named after it. `pdf` prints a page (Electron's, so it is handed in). */
export async function shareBytes(o: {
  folder: string; main?: string; title: string; as: ShareFormat; touched?: string[];
  pdf?: (folder: string, file: string) => Promise<Buffer>;
  long?: (folder: string, file: string) => Promise<Buffer>;
}): Promise<{ name: string; data: Buffer }> {
  const name = folderName(o.title);
  const main = o.main && existsSync(join(o.folder, o.main)) && reallyInside(o.folder, join(o.folder, o.main)) ? o.main : undefined;
  if (o.as === 'pdf' && main && o.pdf) return { name: `${name}.pdf`, data: await o.pdf(o.folder, main) };
  if (o.as === 'long' && main && o.long) return { name: `${name}.png`, data: await o.long(o.folder, main) };
  if (o.as === 'page' && main) return { name: `${name}.html`, data: Buffer.from(wholeWork(o.folder, main, o.touched)) };
  if (o.as === 'file' && main) return { name: `${name}${extname(main)}`, data: scrub(readFileSync(join(o.folder, main)), main, o.folder) };
  const entries = workEntries(o.folder, o.touched).filter((e) => !isInput(e.name)).map((e) => ({ name: e.name, data: scrub(Buffer.from(e.data), e.name, o.folder) }));
  return { name: `${name}.zip`, data: entries.length ? zip(entries) : Buffer.alloc(0) };
}
