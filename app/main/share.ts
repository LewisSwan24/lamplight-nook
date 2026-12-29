import { isUtf8 } from 'node:buffer';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { folderName } from './commission';
import { workEntries } from './export';
import { isInside, reallyInside } from './paths';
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
  if (main && PAGE.test(main)) return ['pdf', 'page', 'zip'];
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
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

/** A file the page asks for, if it is in the work's folder for real; null for the network, another computer or anywhere else. */
function local(folder: string, from: string, ref: string): string | null {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return null;
  let rel: string;
  try {
    rel = decodeURI(ref.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (!rel) return null;
  const path = resolve(dirname(from), rel);
  return isInside(folder, path) && statSync(path, { throwIfNoEntry: false })?.isFile() && reallyInside(folder, path) ? path : null;
}
/** A file of the work written into the page. Scrubbed first: once it is base64, the page's own scrub cannot see into it. */
const dataUri = (folder: string, path: string) =>
  `data:${MIME[extname(path).toLowerCase()] ?? 'application/octet-stream'};base64,${scrub(readFileSync(path), path, folder).toString('base64')}`;

/** A stylesheet with its own files written in and nothing it would fetch from elsewhere. */
function css(folder: string, from: string, text: string): string {
  return text
    .replace(/@import[^;]*;?/gi, '')
    .replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (whole, _q, ref: string) => {
      if (/^data:/i.test(ref.trim())) return whole;
      const path = local(folder, from, ref.trim());
      return path ? `url("${dataUri(folder, path)}")` : 'none';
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
  let html = readFileSync(from, 'utf8');
  html = html.replace(/<base\b[^>]*>/gi, '');
  // Stylesheets become <style>; any other <link> keeps a file of its own folder (an icon) or goes.
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = attr(tag, 'href') ?? '';
    const path = local(folder, from, href);
    if (/\brel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) return path ? `<style>${css(folder, path, readFileSync(path, 'utf8'))}</style>` : '';
    return path ? tag.replace(ATTR('href'), ` href="${dataUri(folder, path)}"`) : '';
  });
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (whole, open: string) => {
    const src = attr(open, 'src');
    if (src === undefined) return whole;
    const path = local(folder, from, src);
    return path ? `<script${open.replace(ATTR('src'), '')}>${readFileSync(path, 'utf8').replace(/<\/script/gi, '<\\/script')}</script>` : '';
  });
  html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style\s*>/gi, (_w, open: string, body: string) => `<style${open}>${css(folder, from, body)}</style>`);
  // Every other tag: what it loads comes from the folder or is taken out; a style attribute is a little stylesheet.
  html = html.replace(/<(?!a\b|\/)([a-z][a-z0-9-]*)\b[^>]*>/gi, (tag) => {
    let out = tag;
    for (const name of ['src', 'poster', 'data']) {
      const ref = attr(out, name);
      if (ref === undefined || /^data:/i.test(ref)) continue;
      const path = local(folder, from, ref);
      out = out.replace(ATTR(name), path ? ` ${name}="${dataUri(folder, path)}"` : '');
    }
    out = out.replace(ATTR('srcset'), '');
    const style = attr(out, 'style');
    if (style !== undefined) out = out.replace(ATTR('style'), ` style="${css(folder, from, style).replaceAll('"', '&quot;')}"`);
    return out;
  });
  return html;
}

/** A work as the one file that is shared, named after it. `pdf` prints a page (Electron's, so it is handed in). */
export async function shareBytes(o: {
  folder: string; main?: string; title: string; as: ShareFormat; touched?: string[];
  pdf?: (folder: string, file: string) => Promise<Buffer>;
}): Promise<{ name: string; data: Buffer }> {
  const name = folderName(o.title);
  const main = o.main && existsSync(join(o.folder, o.main)) && reallyInside(o.folder, join(o.folder, o.main)) ? o.main : undefined;
  if (o.as === 'pdf' && main && o.pdf) return { name: `${name}.pdf`, data: await o.pdf(o.folder, main) };
  if (o.as === 'page' && main) return { name: `${name}.html`, data: scrub(Buffer.from(singlePage(o.folder, main)), main, o.folder) };
  if (o.as === 'file' && main) return { name: `${name}${extname(main)}`, data: scrub(readFileSync(join(o.folder, main)), main, o.folder) };
  const entries = workEntries(o.folder, o.touched).filter((e) => !isInput(e.name)).map((e) => ({ name: e.name, data: scrub(Buffer.from(e.data), e.name, o.folder) }));
  return { name: `${name}.zip`, data: entries.length ? zip(entries) : Buffer.alloc(0) };
}
