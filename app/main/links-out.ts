import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { session } from 'electron';
import type { LinkSeen } from '../shared/types';
import { wordsOfFile } from './compare';

/**
 * Whether the web addresses in a finished work still open (plan-2.1.md K288). Each is asked for once, without cookies and without
 * saying who asks; only the answer's number is looked at. Addresses on this computer or the home network are left alone.
 */
const MOST = 60;
const AT_ONCE = 6;
const WAIT_MS = 12_000;

/** An address out on the web: not this computer, and not something at home. */
export const outside = (u: string): boolean => {
  try {
    const { protocol, hostname } = new URL(u);
    return /^https?:$/.test(protocol) && hostname.includes('.') && !/^[\d.]+$|^\[|\.(?:local|localhost|lan|internal|home)$/i.test(hostname);
  } catch { return false; }
};
/** Asked for without cookies, and as the browser it is built on, without the shop's own name. */
export function plainSession() {
  const own = session.fromPartition('lamplight-links');
  own.setUserAgent(own.getUserAgent().replace(/\s(?:lamplight[^\s]*|Electron)\/\S+/gi, ''));
  return own;
}

/** Where an address in running words ends: "see https://a.com/b\u770B\u770B" is a.com/b, while a page may have Chinese in the middle of its address. */
const readable = (u: string) => { const s = u.replace(/[.,;:!?)\]]+$/, ''); const m = /^(https?:\/\/[\w.-]+(?::\d+)?(?:\/[\w~.%/-]*)?)[\u4E00-\u9FFF]+$/i.exec(s); return m && !/\/(?:wiki|item|tag|search|s)\/$|\/$/i.test(m[1]) ? m[1] : s; };

export function linksIn(file: string): string[] {
  const page = /^\.html?$/i.test(extname(file));
  const hrefs = page ? [...readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => (m[1] ?? m[2]).replace(/&amp;/g, '&').trim()) : [];
  const said = wordsOfFile(file).flatMap((l) => [...l.matchAll(/https?:\/\/[^\s<>"'\u201C\u201D\uFF08\uFF09\uFF0C\u3002\uFF1A\uFF1B\uFF01\uFF1F\u300A\u300B\u3010\u3011\u3001]+/gi)].map((m) => readable(m[0])));
  return [...new Set([...hrefs, ...said])].filter(outside).slice(0, MOST);
}

async function look(url: string): Promise<LinkSeen> {
  const own = plainSession();
  const ask = (method: 'HEAD' | 'GET') => own.fetch(url, { method, credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(WAIT_MS) });
  try {
    let r = await ask('HEAD');
    // Some answer only when the page itself is asked for.
    if (r.status >= 400) r = await ask('GET');
    void r.body?.cancel().catch(() => {});
    // Refused to a machine, or busy just now: a person may well get in.
    return { url, how: r.status < 400 ? 'ok' : r.status === 404 || r.status === 410 ? 'gone' : 'unsure', status: r.status };
  } catch {
    return { url, how: 'unreached' };
  }
}

export async function checkLinks(file: string): Promise<LinkSeen[]> {
  const urls = linksIn(file);
  const seen: LinkSeen[] = [];
  for (let i = 0; i < urls.length; i += AT_ONCE) seen.push(...await Promise.all(urls.slice(i, i + AT_ONCE).map(look)));
  return seen;
}
