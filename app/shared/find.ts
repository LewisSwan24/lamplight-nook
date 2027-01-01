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
  // Within one word of it: "cough" is not "the counting house".
  return text.split(/\s+/).some((one) => {
    let at = 0;
    for (const ch of one) if (ch === word[at]) at++;
    return at === word.length;
  });
};

/** Whether it is in there; an English word only from its start: "rent" is not in "transparent". */
const begins = (text: string, word: string) => (/^[a-z]/.test(word) ? text.split(/[^a-z0-9]+/).some((w) => w.startsWith(word)) || (/[^a-z0-9]/.test(word) && text.includes(word)) : text.includes(word));

/** How well one word fits a thing: 0 is not at all. */
function fit(f: Findable, word: string): number {
  const name = plain(f.name);
  if (name === word) return 12;
  if (name.startsWith(word)) return 9;
  const at = name.indexOf(word);
  if (at > 0) return /[\s\-_/·(（「『]/.test(name[at - 1]) ? 8 : /[a-z]/.test(name[at - 1]) && /^[a-z]/.test(word) ? 2 : 6;
  if (f.also && begins(plain(f.also), word)) return 4;
  if (f.note && begins(plain(f.note), word)) return 3;
  const said = byInitials(f.name, word);
  return said ? said + 1 : scattered(name, word) ? 1 : 0;
}

/** What a question is made of, and not what it asks for (plan-2.1.md K528): "怎么记账", "how do I back up my shop". */
const ASKING_ZH = /怎么样?才能|怎么|怎样|如何|在哪儿?里?|哪里|哪儿|能不能|可不可以|可以|有没有|我想要?|我要|帮我|给我|请|打开|一下|的|了|吗|呢|吧|啊|把|去|设置里|店里|这个|那个/g;
const ASKING_EN = new Set('how do does did i to the a an my me is are can could you please where what in on for of with it this that want need open show find go get make use turn change set some from and or have has had got been feel feeling help'.split(' '));
const core = (query: string): string[] => plain(query).replace(/\bback(?:ing)? up\b/g, 'backup').replace(/\b(?:turn|switch|shut) (?:off|down)\b/g, ' mute ').replace(/[?？!！。，,.]+/g, ' ').replace(ASKING_ZH, ' ').split(/\s+/).filter((w) => w && !ASKING_EN.has(w));
/** How much of a word is there, for one that is not there whole: by pairs of Chinese characters, or by the beginning of an English word. */
function part(f: Findable, word: string): number {
  const all = plain(`${f.name} ${f.also ?? ''}`);
  if (begins(all, word)) return 1;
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
  // A whole sentence with a word in it that a thing goes by: "房租要付了", "help with my homework".
  const heard = heardIn(things.filter((f) => f.kind !== 'work' && f.kind !== 'mine'), query, Math.min(limit, 6));
  if (heard.length) return heard;
  // Nothing fits whole: what fits for the better part, a few of them.
  return things.filter((f) => f.kind !== 'work' && f.kind !== 'mine')
    .map((f, i) => ({ f, i, score: asked.reduce((n, w) => n + part(f, w), 0) / asked.length }))
    .filter((x) => (asked.length > 1 ? x.score > 0.5 : x.score >= 0.5)).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, Math.min(limit, 6)).map((x) => x.f);
}
/** When, not what: "exam next week" is about the exam. */
const TIMES = /^(?:day|days|week|weekly|month|monthly|year|years|today|tomorrow|tonight|next|last|time|times|今天|明天|昨天|这周|下周|这个月|下个月|今年|明年|每天|每周|每月)$/;
/** Something to be written or drawn, whatever it is about. */
export const MADE_UP = /诗|故事|歌词|作文|小说|\b(?:poems?|story|stories|songs?|essays?|novel|picture of)\b/i;
/**
 * The things a sentence names by a word they go by, the word fewest others go by first. `few`: only by words no more than so many go by,
 * for where a wrong guess is worse than none.
 */
export function heardIn<T extends Findable>(things: readonly T[], sentence: string, limit = 6, few = Infinity): T[] {
  const said = plain(sentence);
  const words = said.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !ASKING_EN.has(w));
  const hears = (by: string) => (/[\u4e00-\u9fff]/.test(by) ? by.length > 1 && said.includes(by) : by.length > 2 && words.some((w) => w === by || w === `${by}s` || (w.length > 3 && by.startsWith(w))));
  const goBy = things.map((f) => [...new Set(plain(`${f.name} ${f.also ?? ''}`).split(/[\s、，,·:：()（）“”"]+/))].filter(hears));
  const shared = new Map<string, number>();
  for (const list of goBy) for (const by of list) shared.set(by, (shared.get(by) ?? 0) + 1);
  return things
    .map((f, i) => ({ f, i, score: goBy[i].filter((by) => shared.get(by)! <= few).reduce((n, by) => n + (TIMES.test(by) ? 0.01 : plain(f.name).includes(by) ? 2.5 : 1) / shared.get(by)!, 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.f);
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
