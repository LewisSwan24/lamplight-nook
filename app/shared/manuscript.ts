import { hanSum } from './hansum';
import { tally } from './tally';

/** A long piece of writing that goes on for months (D6): how long each chapter is, how much was written today, and slips no spelling check finds. Under `desk.manuscripts`; the words themselves stay in the user's own file. Pure. */
export type Manuscript = { /** n<time> */ id: string; name: string; /** Empty in a shop that moved in from a file: only the user says where on this computer it is. */ file: string; /** As long as it is to be. */ goal?: number; /** The day it is to be done. */ due?: string; /** How long it was when it was last looked at on each day. */ days: { day: string; n: number }[] };
export const [MANUSCRIPTS_MOST, MANUSCRIPT_DAYS] = [12, 1000];
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1e8;
export const readManuscripts = (v: unknown): Manuscript[] => (Array.isArray(v) ? v : []).flatMap((m): Manuscript[] => {
  if (!/^n\d{1,18}$/.test(String(m?.id)) || typeof m.file !== 'string' || typeof m.name !== 'string' || !m.name.trim()) return [];
  const by = new Map<string, number>((Array.isArray(m.days) ? m.days : []).flatMap((d: { day?: unknown; n?: unknown }) => (dayOk(d?.day) && count(d.n) ? [[d.day, d.n] as const] : [])));
  return [{ id: m.id, name: [...m.name.trim()].slice(0, 60).join(''), file: m.file.slice(0, 1000), ...(count(m.goal) && m.goal > 0 ? { goal: m.goal } : {}), ...(dayOk(m.due) ? { due: m.due } : {}), days: [...by].map(([day, n]) => ({ day, n })).sort((a, b) => a.day.localeCompare(b.day)).slice(-MANUSCRIPT_DAYS) }];
}).slice(0, MANUSCRIPTS_MOST);
/** As a writer counts: each Chinese character is one, and so is each word written with spaces. */
export const lengthOf = (text: string): number => { const t = tally(text); return t.han + t.words; };

export type Chapter = { title: string; n: number };
const NUMBERED = /^(?:第\s*[零一二两三四五六七八九十百千\d]+\s*[章回节卷部篇幕]|(?:chapter|part|book)\s+(?:\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|(?:楔子|序章?|引子|尾声|后记|番外|prologue|epilogue)(?=\s|$|[:：]))/i;
/** By the headings of the file, the highest kind there are two of; or else by lines that say which chapter they begin. What stands before the first is a part of its own. */
export function chaptersOf(text: string): Chapter[] {
  const lines = text.split(/\r?\n/);
  const depth = [1, 2, 3].find((d) => lines.filter((l) => new RegExp(`^#{${d}} \\S`).test(l)).length > 1);
  const starts = (l: string) => { const plain = l.replace(/^#{1,6}\s+/, '').trim(); return depth ? (l.match(/^(#{1,6}) /)?.[1].length ?? 9) <= depth && plain : [...plain].length <= 40 && NUMBERED.test(plain) && plain; };
  const out: { title: string; body: string[] }[] = [{ title: '', body: [] }];
  for (const l of lines) { const title = starts(l); if (title) out.push({ title, body: [] }); else out.at(-1)!.body.push(l.replace(/^#{1,6}\s+/, '')); }
  return out.map((c) => ({ title: [...c.title].slice(0, 60).join(''), n: lengthOf(c.body.join('\n')) })).filter((c) => c.title || c.n);
}
const numberIn = (title: string): number | null => { const m = /^第\s*([零一二两三四五六七八九十百千]+|\d+)\s*[章回节]|^chapter\s+(\d+)/i.exec(title); const s = m?.[1] ?? m?.[2]; return s ? (/^\d/.test(s) ? Number(s) : hanSum(s)) : null; };
export type Slip = { kind: 'twice'; n: number } | { kind: 'skips'; from: number; to: number } | { kind: 'name'; usual: string; odd: string; times: number; near: string };
/** Chapters numbered twice or skipped. A new volume may begin again at one. */
export function numberSlips(chapters: readonly Chapter[]): Slip[] {
  const ns = chapters.flatMap((c) => numberIn(c.title) ?? []);
  return ns.slice(1).flatMap((n, i): Slip[] => (n === ns[i] ? [{ kind: 'twice', n }] : n > ns[i] + 1 ? [{ kind: 'skips', from: ns[i], to: n }] : []));
}
const FAMILY = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何林高罗郑梁谢宋唐许邓冯韩曹曾彭萧蔡潘田董袁于余叶蒋杜苏魏程吕丁沈任姚卢傅钟姜崔谭廖范汪陆金石戴贾韦夏邱方侯邹熊孟秦白江阎薛尹段雷黎史龙陶贺顾毛郝龚邵万钱严覃武戚莫孔向汤温康施文牛樊葛邢安齐易乔伍庞颜倪庄聂章鲁岳翟殷詹申欧耿关兰焦俞左柳甘祝包宁尚符舒阮柯纪梅童凌毕单季裴霍涂成苗谷曲盛冉骆蓝路游辛靳管柴蒙鲍华喻祁蒲房滕屈饶解牟艾尤阳时穆农司卓古吉缪简车项连芦麦褚娄窦戴岑景党宫费卜冷晏席卫米柏宗瞿桂全佟应臧闵苟邬边卞姬师和仇栾隋商刁沙荣巫寇桑郎甄丛仲虞敖巩明佘池查麻苑迟邝';
const COMMON = /[的了在是着说道看想问答笑走来去就也都又还没不和跟与把被给让对从向到得地很太这那哪什么吗呢吧啊呀，。！？、；：“”‘’（）…—\s\dA-Za-z]/;
/** A name written another way here and there: 张晓明 forty times and 张小明 once, Catherine and Katherine. Only looked at, never changed: two people may be called so. */
export function nameSlips(text: string, most = 12): Slip[] {
  const times = new Map<string, number>();
  const add = (w: string) => times.set(w, (times.get(w) ?? 0) + 1);
  for (const run of text.match(/\p{Script=Han}{3,}/gu) ?? []) for (let i = 0; i + 3 <= run.length; i++) if (FAMILY.includes(run[i]) && !COMMON.test(run.slice(i, i + 3))) add(run.slice(i, i + 3));
  for (const w of text.match(/(?<![.!?]\s|^|\n)\b[A-Z][a-z]{4,}\b/g) ?? []) add(w);
  const usual = [...times].filter(([, n]) => n >= 5);
  const out: (Slip & { kind: 'name' })[] = [];
  for (const [odd, n] of times) {
    if (n > 3) continue;
    const near = usual.find(([u, k]) => u !== odd && k >= n * 5 && (/[a-z]/.test(odd) ? /[a-z]/.test(u) && oneApart(u, odd) : u.length === 3 && [...u].filter((c, i) => c !== odd[i]).length === 1 && u[0] === odd[0]));
    if (!near) continue;
    const at = text.indexOf(odd);
    out.push({ kind: 'name', usual: near[0], odd, times: n, near: `${/[^\r\n]{0,10}$/.exec(text.slice(0, at))![0]}${odd}${/^[^\r\n]{0,10}/.exec(text.slice(at + odd.length))![0]}`.replace(/\s+/g, ' ').trim() });
  }
  return out.slice(0, most);
}
/** One letter more, less or other; not a plural. */
function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || `${a}s` === b || `${b}s` === a) return false;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  return a.slice(i + (a.length >= b.length ? 1 : 0)) === b.slice(i + (b.length >= a.length ? 1 : 0));
}
export const looked = (m: Manuscript, day: string, n: number): Manuscript => ({ ...m, days: [...m.days.filter((d) => d.day !== day), { day, n }].sort((a, b) => a.day.localeCompare(b.day)).slice(-MANUSCRIPT_DAYS) });
/** How much was written on a day: against the last time it was looked at before. The first look tells nothing. */
export function writtenOn(m: Manuscript, day: string): number | null {
  const at = m.days.findIndex((d) => d.day === day);
  return at > 0 ? m.days[at].n - m.days[at - 1].n : null;
}
/** The day it is as long as it is to be, at the pace of the last four weeks; null without a goal, a week to go by, or anything gained. */
export function doneBy(m: Manuscript, today: string): string | null {
  const from = m.days.find((d) => Date.parse(today) - Date.parse(d.day) <= 28 * 86_400_000);
  const now = m.days.at(-1);
  if (!m.goal || !from || !now || now.n >= m.goal) return null;
  const over = (Date.parse(now.day) - Date.parse(from.day)) / 86_400_000;
  const days = Math.ceil((m.goal - now.n) / ((now.n - from.n) / over));
  return over < 7 || now.n <= from.n || days > 3650 ? null : new Date(Date.parse(today) + days * 86_400_000).toISOString().slice(0, 10);
}
/** With a day to be done by: how much a day from today to that day, and how much of today's is still to write. */
export function perDay(m: Manuscript, today: string): { a: number; left: number; days: number } | null {
  const now = m.days.at(-1);
  if (!m.goal || !m.due || !now || m.due < today || now.n >= m.goal) return null;
  const before = m.days.filter((d) => d.day < today).at(-1)?.n ?? now.n;
  const days = Math.round((Date.parse(m.due) - Date.parse(today)) / 86_400_000) + 1;
  const a = Math.ceil((m.goal - before) / days);
  return { a, left: Math.max(0, a - Math.max(0, now.n - before)), days };
}
/** What the main process finds in the file. */
export type Look = { id: string; n: number; chapters: Chapter[]; slips: Slip[] };
export const lookAt = (id: string, text: string): Look => { const chapters = chaptersOf(text); return { id, n: chapters.reduce((sum, c) => sum + c.n, 0), chapters, slips: [...numberSlips(chapters), ...nameSlips(text)] }; };
