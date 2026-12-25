import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { outside, plainSession } from './links-out';
import { overwrite } from './own-write';

/**
 * What a finished page fetches from the web as it opens (plan-2.1.md K305): its pictures, styles and the letters they ask for, brought
 * into a folder beside it, so that it looks the same without a connection. Scripts are left as they are.
 */
const MOST = 60;
const BIGGEST = 15_000_000;
const WAIT_MS = 20_000;
const HOME = 'from-the-web';
const KINDS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/avif': 'avif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'text/css': 'css', 'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf', 'font/otf': 'otf', 'application/font-woff2': 'woff2', 'application/font-woff': 'woff', 'application/octet-stream': '' };
const TAGS = /<img\b[^>]*>|<source\b[^>]*>|<link\b[^>]*>/gi;
const full = (u: string) => (u.startsWith('//') ? `https:${u}` : u);
const inCss = (css: string) => [...css.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/gi)].map((m) => m[1]);

/** The addresses as they are written in the page. */
export function fromTheWeb(file: string): string[] {
  const page = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script\s*>/gi, '');
  const tags = [...page.matchAll(TAGS)].map((m) => m[0]).filter((t) => !/^<link/i.test(t) || /rel\s*=\s*["']?[^"'>]*(?:stylesheet|icon)/i.test(t));
  const at = tags.flatMap((t) => [...t.matchAll(/\s(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]));
  return [...new Set([...at, ...inCss(page)])].filter((u) => /^(?:https?:)?\/\//i.test(u) && outside(full(u.replace(/&amp;/g, '&')))).slice(0, MOST);
}

type Got = { url: string; name: string; data: Buffer };
async function fetched(url: string): Promise<{ data: Buffer; ext: string } | null> {
  try {
    const r = await plainSession().fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(WAIT_MS) });
    const kind = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!r.ok || !(kind in KINDS) || Number(r.headers.get('content-length') ?? 0) > BIGGEST) return null;
    const data = Buffer.from(await r.arrayBuffer());
    const own = /\.([a-z\d]{2,5})$/i.exec(new URL(url).pathname)?.[1].toLowerCase() ?? '';
    const ext = KINDS[kind] || (Object.values(KINDS).includes(own) ? own : '');
    return data.length && data.length <= BIGGEST && ext ? { data, ext } : null;
  } catch { return null; }
}

/** Everything fetched first; `write` then puts it beside the page and points the page at it. */
export async function bringHome(file: string): Promise<{ got: number; missed: string[]; write: () => boolean }> {
  const urls = fromTheWeb(file);
  const files: Got[] = [];
  const names = new Map<string, string>();
  const missed: string[] = [];
  let n = 0;
  for (const raw of urls) {
    const url = full(raw.replace(/&amp;/g, '&'));
    const r = await fetched(url);
    if (!r) { missed.push(raw); continue; }
    let { data } = r;
    if (r.ext === 'css') {
      // What the styles ask for in their turn, one step down: mostly the letters.
      let css = data.toString('utf8');
      const put = new Map<string, string>();
      for (const inner of [...new Set(inCss(css))].filter((u) => !/^data:|^#/i.test(u)).slice(0, MOST)) {
        let at: string;
        try { at = new URL(inner, url).href; } catch { continue; }
        const deep = outside(at) ? await fetched(at) : null;
        const name = deep && deep.ext !== 'css' ? `${++n}.${deep.ext}` : null;
        if (name) files.push({ url: at, name, data: deep!.data });
        put.set(inner, name ?? at);
      }
      // Each in its own brackets: font.woff is also how font.woff2 begins (plan-2.1.md K472).
      css = css.replace(/(url\(\s*["']?)([^"')]+?)(["']?\s*\))/gi, (whole, a: string, u: string, z: string) => (put.has(u) ? `${a}${put.get(u)}${z}` : whole));
      data = Buffer.from(css, 'utf8');
    }
    const name = `${++n}.${r.ext}`;
    files.push({ url, name, data });
    names.set(raw, `${HOME}/${name}`);
  }
  return { got: names.size, missed, write: () => {
    if (!names.size) return false;
    const dir = join(dirname(file), HOME);
    mkdirSync(dir, { recursive: true });
    for (const f of files) overwrite(join(dir, f.name), f.data);
    // The longest first: one address may be the beginning of another. A file checked against a sum of its own is the same file still.
    const page = [...names].sort((a, b) => b[0].length - a[0].length).reduce((s, [raw, to]) => s.replaceAll(raw, to), readFileSync(file, 'utf8'));
    overwrite(file, page.replace(/<link\b[^>]*>/gi, (t) => (t.includes(`${HOME}/`) ? t.replace(/\s(?:crossorigin|integrity)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '') : t)));
    return true;
  } };
}
