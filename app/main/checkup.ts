import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { cssUrls } from './css-urls';
import { blanksIn } from '../shared/blanks';
import type { Checked } from '../shared/types';
import { wordsOfFile } from './compare';

/**
 * A finished work looked over by the shop itself (plan-2.1.md K210), at no cost: pictures or styles a page asks for that are not
 * there, ones it fetches from the web and would miss offline, places that look like nobody filled them in, and a file too
 * big to send. Only what can be told for sure from the file; nothing is changed.
 */
const BLANK = /lorem ipsum|待补充|待填写|占位(?:图|文字|符)|此处填|示例文字|【(?:填|待|你的|公司名|姓名|日期)[^】]{0,20}】/i;
/** Left by whoever wrote it, for themselves; a to-do list is none. */
const NOTED = /\b(?:TODO|TBD|FIXME)\b(?!\s*(?:LIST|APP)\b)/;
/** The places the shop would ask to have filled in are the ones it finds here (plan-2.1.md K492); a line to write on is part of a form. */
const open = (l: string) => BLANK.test(l) || NOTED.test(l) || blanksIn([l]).some((b) => !b.text.startsWith('_'));
const BIG = 20 * 1024 * 1024;
const SHOWN = 3;
const brief = (s: string) => ([...s].length > 40 ? `${[...s].slice(0, 39).join('')}\u2026` : s);

/** What a page loads as it opens: pictures, films, scripts, styles and the addresses inside them. */
function loads(html: string): string[] {
  const whole = html.replace(/<!--[\s\S]*?-->/g, '');
  // What a script puts together as it runs, '<img src="' + name + '">', is no address yet.
  let scripts = '';
  const page = whole.replace(/(<script\b[^>]*>)([\s\S]*?)<\/script\s*>/gi, (_, open: string, body: string) => { scripts += `${body}\n`; return open; });
  return [...new Set([...loadsIn(page), ...loadsIn(scripts).filter((u) => !/[+'"`{}<>$\s]/.test(u))])];
}
function loadsIn(seen: string): string[] {
  const tags = [...seen.matchAll(/<(?:img|script|source|video|audio|iframe|embed|link)\b[^>]*>/gi)].map((m) => m[0]).filter((t) => !/^<link/i.test(t) || /rel\s*=\s*["']?[^"'>]*(?:stylesheet|icon|preload)/i.test(t));
  const at = tags.flatMap((t) => [...t.matchAll(/\s(?:src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m[1] ?? m[2]));
  const css = cssUrls(seen);
  return [...new Set([...at, ...css].map((u) => u.replace(/&amp;/g, '&').trim()).filter((u) => u && !/^(data|blob|about|javascript|mailto|tel):|^#|\$\{/i.test(u)))];
}

export function checkWork(file: string): Checked[] {
  const out: Checked[] = [];
  const say = (kind: Checked['kind'], list: string[]) => { if (list.length) out.push({ kind, n: list.length, some: list.filter(Boolean).slice(0, SHOWN).map(brief) }); };
  if (/^\.html?$/i.test(extname(file))) {
    const all = loads(readFileSync(file, 'utf8'));
    const web = (u: string) => /^(?:https?:)?\/\//i.test(u);
    say('missing', all.filter((u) => {
      if (web(u) || /^file:/i.test(u)) return /^file:/i.test(u);
      let path = u.split(/[?#]/)[0];
      try { path = decodeURIComponent(path); } catch { /* as it is written */ }
      return Boolean(path) && !existsSync(join(dirname(file), path));
    }));
    say('online', all.filter(web));
    // Links inside it that lead nowhere: to a place on the page or a page beside it that is not there (plan-2.1.md K224).
    const page = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '');
    const attrs = (name: string) => [...page.matchAll(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'gi'))].map((m) => (m[1] ?? m[2]).replace(/&amp;/g, '&').trim());
    const read = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
    const places = new Set([...attrs('id'), ...attrs('name'), 'top', '']);
    const links = [...page.matchAll(/<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => (m[1] ?? m[2]).replace(/&amp;/g, '&').trim());
    // A page that finds its places by script may make them only as it runs.
    const scripted = /<script\b/i.test(readFileSync(file, 'utf8'));
    say('dead', [...new Set(links)].filter((u) => {
      if (!u || /^[a-z][a-z\d+.-]*:|^\/\/|\$\{/i.test(u)) return false;
      if (u.startsWith('#')) return !scripted && !places.has(read(u.slice(1)));
      const path = read(u.split(/[?#]/)[0]);
      return Boolean(path) && !path.startsWith('/') && !existsSync(join(dirname(file), path));
    }));
    say('noAlt', [...page.matchAll(/<img\b[^>]*>/gi)].filter((m) => !/\salt\s*=/i.test(m[0])).map((m) => /\ssrc\s*=\s*["']?([^"'\s>]+)/i.exec(m[0])?.[1] ?? '').map((u) => (u.startsWith('data:') ? '' : u)));
  }
  const words = wordsOfFile(file);
  say('blank', words.filter(open));
  if (/^\.xlsx$/i.test(extname(file))) say('cells', words.filter((l) => /#(?:REF!|DIV\/0!|NAME\?|VALUE!|N\/A|NUM!|NULL!)/.test(l)));
  const size = statSync(file).size;
  if (size > BIG) out.push({ kind: 'big', n: Math.round(size / 1024 / 1024), some: [] });
  return out;
}
