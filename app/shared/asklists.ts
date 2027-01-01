import type { Answer } from './answers';
import { aimNow } from './aims';
import { money } from './echo';
import { balances, settle } from './split';
import type { Desk } from './desk';
import { habitRun } from './habits';
import { fill, strings } from './i18n';
import { birthdayIn } from './people';
import { askRecipes } from './recipes';
import { isIn } from './purse';

/** Questions with a list for an answer, or a yes and no (plan-2.1.md K517): what to buy, who has what, what the money went on. Pure. */
const MOST = 6;
const cash = (cents: number) => (cents / 100).toFixed(2);
/** Named in the line, or, for a name of a few Chinese characters, with every character of it there: "床单多久没换了" is "换床单". */
export const spokenOf = <T extends { name: string }>(list: readonly T[], line: string): T | undefined => {
  const low = line.toLowerCase();
  const long = (a: T, b: T) => b.name.length - a.name.length;
  return [...list].filter((x) => low.includes(x.name.toLowerCase())).sort(long)[0]
    ?? [...list].filter((x) => /^[\u4e00-\u9fff]{2,6}$/.test(x.name) && [...x.name].every((c) => line.includes(c))).sort(long)[0];
};
const listed = (of: Answer['of'], none: Answer['of'], all: readonly string[], more: Record<string, string> = {}): Answer => {
  const and = strings.ui.answers.and;
  if (!all.length) return { of: none, with: more, copy: '' };
  return { of, with: { ...more, n: String(all.length), what: `${all.slice(0, MOST).join(and)}${all.length > MOST ? '\u2026' : ''}` }, copy: all.join('\n') };
};

export function askLists(line: string, desk: Desk, now: Date, today: string): Answer | null {
  if (/^(?:现在)?几点了?$|^现在(?:是)?什么时间$|^what time is it(?: now)?$|^(?:the )?time now$/i.test(line)) { const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`; return { of: 'clock', with: { time }, copy: time }; }
  if (/^what(?:'s| is)? ?(?:the )?(?:day|date)(?: is it)?(?: today)?$|^today's date$/i.test(line)) return { of: 'day', with: { day: today }, copy: today };
  if (/今年(?:还)?(?:剩|有)(?:下)?(?:几|多少)天|\bdays (?:are )?left (?:in|of) (?:the|this) year\b/i.test(line)) {
    const end = `${today.slice(0, 4)}-12-31`;
    const n = String(Math.round((Date.parse(end) - Date.parse(today)) / 86_400_000));
    return { of: n === '0' ? 'now' : 'until', with: { day: end, n }, copy: n };
  }
  if (/(?:还|都)?(?:要|该|得)买(?:些|点)?(?:什么|啥)|(?:购物|买菜)清单|^(?:家里|冰箱里?)?(?:还)?缺(?:什么|啥|哪些)|^(?:the |my )?(?:shopping|grocery) list$|\bwhat (?:do I|should I|to) (?:need to )?buy\b|\bneed to buy$/i.test(line)) return listed('toBuy', 'noBuy', desk.buying.list.filter((t) => !t.got).map((t) => t.text));
  // The recipe book: what can be made of what there is, what goes in a dish and how it is made (plan-2.1.md K538).
  const book = askRecipes(line, desk.recipes);
  if (book?.of === 'cook') {
    const all = book.dishes.slice(0, 5).map((c) => (c.missing.length ? fill(strings.ui.recipes.lacking, { name: c.recipe.name, what: c.missing.slice(0, 3).join(strings.ui.recipes.join) + (c.missing.length > 3 ? '\u2026' : '') }) : c.recipe.name));
    return { of: 'cook', with: { what: all.join(strings.ui.answers.and) }, copy: all.join('\n') };
  }
  if (book) {
    const all = book.of === 'needs' ? book.recipe.need : book.recipe.how.split('\n').filter(Boolean);
    const what = all.join(book.of === 'needs' ? strings.ui.recipes.join : ' ');
    if (all.length) return { of: book.of, with: { name: book.recipe.name, what: [...what].length > 160 ? `${[...what].slice(0, 159).join('')}\u2026` : what }, copy: all.join('\n') };
  }
  // Who gives whom how much of the shared bill (plan-2.1.md K536).
  if (desk.split.paid.length && /谁.{0,3}(?:欠|给|找)谁|(?:怎么|咋)(?:分账|平摊|AA|算清)|分账(?:结果|怎么|了没)?[?？]?$|\bwho owes (?:who|whom|what)\b|\bsettle up\b|\bsplit the bill\b/i.test(line)) {
    const give = settle(balances(desk.split)).map((x) => fill(strings.ui.split.give, { from: desk.split.who[x.from], to: desk.split.who[x.to], sum: money(x.sum) }));
    return give.length ? { of: 'owed', with: { what: give.join(strings.ui.answers.and) }, copy: give.join('\n') } : { of: 'even', with: {}, copy: '' };
  }
  // Who has something of mine; money lent is among the things.
  if (/借(?:给|出)?(?:去|了)?.{0,4}(?:什么|啥|谁|哪些)|(?:谁|多少|几块).{0,3}欠|欠.{0,4}(?:多少|几|什么)|(?:什么|谁).{0,4}(?:没还|借走|借了)|\bwho (?:owes|has|borrowed)\b|\bwhat (?:did|have) I (?:lend|lent)\b|\bhow much does .+ owe\b|\bwhat does .+ owe\b/i.test(line)) {
    const out = desk.things.filter((t) => t.to);
    const one = out.filter((t) => line.toLowerCase().includes(t.to!.toLowerCase()));
    return listed('lentOut', 'noLent', (one.length ? one : out).map((t) => `${t.name} \u2192 ${t.to}`));
  }
  const spentOn = /(?:花|买)了(?:些)?(?:什么|啥)|钱(?:都)?花(?:到|在)?(?:哪|什么)|\bwhat did I (?:buy|spend(?: money)? on)\b|\b(?:my |this month(?:'s)? )spending\b|\bspending this month\b/i.test(line);
  if (spentOn) {
    const day = /昨天|\byesterday\b/i.test(line) ? new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10) : today;
    const month = /月|\bmonth\b/i.test(line);
    const lines = desk.purse.filter((l) => !isIn(l.kind) && l.day.startsWith(month ? today.slice(0, 7) : day));
    if (!month) return listed('spentOnWhat', 'spentNone', lines.map((l) => `${l.note || strings.ui.purse.kinds[l.kind]} ${cash(l.sum)}`), { day });
    // A month goes by its kinds, the most first.
    const sums = new Map<string, number>();
    for (const l of lines) sums.set(strings.ui.purse.kinds[l.kind], (sums.get(strings.ui.purse.kinds[l.kind]) ?? 0) + l.sum);
    return listed('spentMonth', 'spentNoMonth', [...sums].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${cash(n)}`));
  }
  if (/(?:下一?个|哪些|什么)账单|(?:这个?月|本月|最近)?(?:还)?(?:要|该)(?:付|交)(?:什么|多少|哪些)|\b(?:next|what|which) bills?\b|\bbills? (?:are )?due\b/i.test(line)) {
    const month = /月|\bmonth\b/i.test(line);
    const due = desk.bills.filter((b) => (b.every || b.sum) && (!month || b.day.slice(0, 7) <= today.slice(0, 7))).sort((a, b) => a.day.localeCompare(b.day));
    return listed('toPay', 'noPay', due.map((b) => `${b.text}${b.sum ? ` ${cash(b.sum)}` : ''} (${b.day.slice(5)})`));
  }
  if (/生日/.test(line) ? /谁|下(?:一)?个|最近/.test(line) : /\b(?:next birthday|whose birthday|birthday is next|who has a birthday)\b/i.test(line)) {
    const near = desk.people.flatMap((p) => { const left = birthdayIn(p, today); return left === null ? [] : [{ p, left }]; }).sort((a, b) => a.left - b.left);
    if (near.length) { const { p, left } = near[0]; const day = new Date(Date.parse(today) + left * 86_400_000).toISOString().slice(0, 10); return { of: left ? 'set' : 'setNow', with: { name: p.name, day, at: '', n: String(left) }, copy: day }; }
  }
  if (/(?:心情|过得).{0,4}(?:怎么样|如何|好吗)|\bhow (?:was|is) my (?:day|mood)\b/i.test(line)) {
    const day = /昨天|\byesterday\b/i.test(line) ? new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10) : today;
    const m = desk.moods[day];
    if (m) return { of: 'moodWas', with: { day, what: strings.ui.month.moods[m - 1] }, copy: strings.ui.month.moods[m - 1] };
  }
  const books = /想(?:读|看)(?:什么|哪|啥)|\bwant to read\b/i.test(line) ? 'want' : /在(?:读|看)(?:什么|哪|啥)|\bwhat am I reading\b/i.test(line) ? 'now' : null;
  if (books) { const all = desk.reading.filter((b) => b.state === books).map((b) => b.title); if (all.length) return listed('books', 'books', all); }
  // A habit: done today or not, and how many times in a row.
  const h = /了(?:吗|没有?)$|坚持|连续|\bdid I\b.*\btoday\b|\bstreak\b|\bin a row\b/i.test(line) ? spokenOf(desk.habits, line) : undefined;
  if (h) {
    const n = habitRun(h, today);
    if (/坚持|连续|\bstreak\b|\bin a row\b/i.test(line)) return { of: 'streak', with: { name: h.name, n: String(n) }, copy: String(n) };
    return { of: h.done.includes(today) ? 'lastNow' : 'notYet', with: { name: h.name }, copy: '' };
  }
  if (/攒|存|还差|\bsaved\b|\bhow far\b/i.test(line) && /多少|几|\bhow\b/i.test(line)) {
    const one = desk.aims.filter((a) => { const bare = a.name.replace(/^买/, '').toLowerCase(); return bare && line.toLowerCase().includes(bare); })[0] ?? (desk.aims.length === 1 ? desk.aims[0] : undefined);
    if (one) { const at = aimNow(one, today); const say = (x: number) => `${Number((x / 100).toFixed(2))} ${one.unit}`.trim(); return { of: at.done ? 'aimDone' : 'aim', with: { name: one.name, n: say(at.sum), left: say(at.left) }, copy: say(at.sum) }; }
  }
  return null;
}
