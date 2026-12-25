import { decoded } from '../shared/decoded';
import { outside, plainSession } from './links-out';

/** A page from the web kept as words to hand over (plan-2.1.md K326): its text with its headings, lists and tables, without what stands round it. */
const WAIT_MS = 25_000;
const BIGGEST = 20 * 1024 * 1024;
const WORDS_MOST = 200_000;
const FILES: Record<string, string> = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'text/csv': 'csv', 'text/plain': 'txt' };
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '\u00B7', hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', ldquo: '\u201C', rdquo: '\u201D', lsquo: '\u2018', rsquo: '\u2019', copy: '\u00A9', times: '\u00D7', bull: '\u2022', yen: '\u00A5' };
const plain = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, e: string) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? whole;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
const bare = (s: string) => plain(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();

export function pageWords(html: string): { title: string; text: string } {
  const title = bare(/<title\b[^>]*>([\s\S]*?)<\/title/i.exec(html)?.[1] ?? '');
  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|template|svg|iframe|form|button|select)\b[\s\S]*?<\/\1\s*>/gi, '');
  // What the page itself says is its article or its main part, when that holds most of the words.
  const body = /<body\b[^>]*>([\s\S]*)/i.exec(clean)?.[1] ?? clean;
  const parts = [...body.matchAll(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].map((m) => m[2]).sort((a, b) => b.length - a.length);
  const inner = parts[0] && bare(parts[0]).length > 200 ? parts[0] : body.replace(/<(nav|header|footer|aside)\b[\s\S]*?<\/\1\s*>/gi, '');
  // What is set line by line, as code and poems are, stays so (plan-2.1.md K488).
  const kept: string[] = [];
  const text = plain(inner.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre\s*>/gi, (_, p: string) => `<p>\uE000${kept.push(plain(p.replace(/<br\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')).replace(/^\n+|\s+$/g, '')) - 1}\uE001</p>`).replace(/\s+/g, ' ')
    .replace(/<h([1-6])\b[^>]*>/gi, (_, n: string) => `\n\n${'#'.repeat(Number(n))} `)
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<\/t[dh]\s*>\s*<t[dh]\b[^>]*>/gi, ' | ')
    .replace(/<br\b[^>]*>|<\/?(?:tr|dt|dd|figcaption)\b[^>]*>/gi, '\n')
    .replace(/<\/?(?:p|div|section|article|table|ul|ol|blockquote|pre|figure|h[1-6]|dl|hr)\b[^>]*>/gi, '\n\n')
    .replace(/<[^>]*>/g, ''));
  return { title, text: text.split('\n').map((l) => l.replace(/[ \t\u00A0]+/g, ' ').trim()).filter((l) => !/^(?:#+|-|\|)$/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\uE000(\d+)\uE001/g, (_, i: string) => `\`\`\`\n${kept[Number(i)] ?? ''}\n\`\`\``).trim().slice(0, WORDS_MOST) };
}

/** The page's letters: what it says it is written in, first where it is sent, then in the page itself. */
function letters(data: Buffer, type: string): string {
  const named = /charset\s*=\s*["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta\b[^>]*charset\s*=\s*["']?([\w-]+)/i.exec(data.subarray(0, 4096).toString('latin1'))?.[1];
  // One that does not say is read as what it looks like (plan-2.1.md K472).
  try { return named ? new TextDecoder(named).decode(data) : decoded(data); } catch { return decoded(data); }
}

/** What is at an address, as a file to keep: words for a page, the file itself for a PDF, a picture or plain text. Null when it cannot be had, 'empty' when it says nothing without its scripts. */
export async function webPage(address: string): Promise<{ name: string; ext: string; data: string | Buffer } | 'empty' | null> {
  if (!outside(address)) return null;
  try {
    const r = await plainSession().fetch(address, { credentials: 'omit', signal: AbortSignal.timeout(WAIT_MS) });
    if (!r.ok || Number(r.headers.get('content-length') ?? 0) > BIGGEST) return null;
    const type = r.headers.get('content-type') ?? '';
    const kind = type.split(';')[0].trim().toLowerCase();
    const data = Buffer.from(await r.arrayBuffer());
    if (!data.length || data.length > BIGGEST) return null;
    const at = new URL(address);
    let last = at.pathname.split('/').filter(Boolean).at(-1) ?? '';
    try { last = decodeURIComponent(last); } catch { /* as it stands */ }
    if (kind in FILES) return { name: last.replace(/\.[^.]+$/, '') || at.hostname, ext: FILES[kind], data: kind.startsWith('text/') ? letters(data, type) : data };
    if (!/html|xml/.test(kind)) return null;
    const { title, text } = pageWords(letters(data, type));
    return text.length < 40 ? 'empty' : { name: title || at.hostname, ext: 'md', data: `# ${title || at.hostname}\n\n${address}\n\n${text}\n` };
  } catch { return null; }
}
