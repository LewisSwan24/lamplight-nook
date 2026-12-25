/**
 * Finding anything in the shop by typing (plan-2.1.md K3): works, projects, kinds of commission, saved slips, places,
 * settings. Ranked here, listed by renderer/ui/finder.ts.
 */
import { byInitials } from './initials';

export const FIND_KINDS = ['do', 'work', 'project', 'slip', 'kind', 'place', 'setting', 'mine', 'use'] as const;
export type FindKind = (typeof FIND_KINDS)[number];
export type Findable = {
  id: string;
  kind: FindKind;
  name: string;
  /** Said beside the name: a day, a shop. Searched too, for less. */
  note?: string;
  /** More words it answers to, never shown. */
  also?: string;
  /** Newer things win a tie: 0 (old or undated) to 1 (the latest). */
  fresh?: number;
};

const plain = (s: string) => s.normalize('NFKC').toLowerCase();
/** The letters of `word` in order somewhere in `text`: for a name typed with letters left out. Latin words of three or more only. */
const scattered = (text: string, word: string) => {
  if (word.length < 3 || !/^[a-z0-9]+$/.test(word)) return false;
  let at = 0;
  for (const ch of text) if (ch === word[at]) at++;
  return at === word.length;
};

/** How well one word fits a thing: 0 is not at all. */
function fit(f: Findable, word: string): number {
  const name = plain(f.name);
  if (name === word) return 12;
  if (name.startsWith(word)) return 9;
  const at = name.indexOf(word);
  if (at > 0) return /[\s\-_/·(（「『]/.test(name[at - 1]) ? 8 : 6;
  if (f.also && plain(f.also).includes(word)) return 4;
  if (f.note && plain(f.note).includes(word)) return 3;
  const said = byInitials(f.name, word);
  return said ? said + 1 : scattered(name, word) ? 1 : 0;
}

/** What a question is made of, and not what it asks for (plan-2.1.md K528): "怎么记账", "how do I back up my shop". */
const ASKING_ZH = /怎么样?才能|怎么|怎样|如何|在哪儿?里?|哪里|哪儿|能不能|可不可以|可以|有没有|我想要?|我要|帮我|给我|请|打开|一下|的|了|吗|呢|吧|啊|把|去|设置里|店里|这个|那个/g;
const ASKING_EN = new Set('how do does did i to the a an my me is are can could you please where what in on for of with it this that want need open show find go get make use turn change set some from and or'.split(' '));
const core = (query: string): string[] => plain(query).replace(/\bback(?:ing)? up\b/g, 'backup').replace(/\b(?:turn|switch|shut) (?:off|down)\b/g, ' mute ').replace(/[?？!！。，,.]+/g, ' ').replace(ASKING_ZH, ' ').split(/\s+/).filter((w) => w && !ASKING_EN.has(w));
/** How much of a word is there, for one that is not there whole: by pairs of Chinese characters, or by the beginning of an English word. */
function part(f: Findable, word: string): number {
  const all = plain(`${f.name} ${f.also ?? ''}`);
  if (all.includes(word)) return 1;
  if (word === 'mute') return 0.2;
  if (/^[a-z]{4,}$/.test(word)) return all.split(/[^a-z]+/).some((w) => w.length > 3 && w.slice(0, 4) === word.slice(0, 4)) ? 0.8 : 0;
  const chars = [...word];
  if (chars.length < 3) return 0;
  const pairs = chars.slice(1).map((c, i) => chars[i] + c);
  return pairs.filter((p) => all.includes(p)).length / pairs.length;
}

/** Every word has to fit somewhere. Best first; with nothing typed, the things as they come, `limit` of them. */
export function findThings<T extends Findable>(things: readonly T[], query: string, limit = 24): T[] {
  const typed = plain(query).split(/\s+/).filter(Boolean);
  if (!typed.length) return things.slice(0, limit);
  const found = fitting(things, typed, limit);
  if (found.length) return found;
  const asked = core(query);
  if (!asked.length) return [];
  const answered = asked.join(' ') === typed.join(' ') ? [] : fitting(things, asked, limit);
  if (answered.length) return answered;
  // Nothing fits whole: what fits for the better part, a few of them.
  return things.filter((f) => f.kind !== 'work' && f.kind !== 'mine')
    .map((f, i) => ({ f, i, score: asked.reduce((n, w) => n + part(f, w), 0) / asked.length }))
    .filter((x) => (asked.length > 1 ? x.score > 0.5 : x.score >= 0.5)).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, Math.min(limit, 6)).map((x) => x.f);
}
function fitting<T extends Findable>(things: readonly T[], words: readonly string[], limit: number): T[] {
  return things
    .map((f, i) => {
      const fits = words.map((w) => fit(f, w));
      return { f, i, score: fits.some((x) => !x) ? 0 : fits.reduce((a, b) => a + b, 0) / words.length + (f.fresh ?? 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.f);
}
