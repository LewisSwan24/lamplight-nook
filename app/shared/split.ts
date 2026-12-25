/** Who paid for what when a few people go out together, and who owes whom after (plan-2.1.md K175), under `desk.split`. Money in hundredths. Pure. */
export type Paid = { by: number; sum: number; what: string; /** Whose it was, by their places. */ for: number[] };
export type Split = { who: string[]; paid: Paid[] };
export const SPLIT_PEOPLE = 20;
export const SPLIT_CHARS = 12;
export const WHAT_CHARS = 30;
const PAID_MAX = 300;
const cut = (v: unknown, n: number) => (typeof v === 'string' ? [...v.trim()].slice(0, n).join('') : '');
export function readSplit(v: unknown): Split {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Split>;
  const who = (Array.isArray(s.who) ? s.who : []).map((w) => cut(w, SPLIT_CHARS)).filter(Boolean).slice(0, SPLIT_PEOPLE);
  const ok = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < who.length;
  const paid = (Array.isArray(s.paid) ? s.paid : []).flatMap((p) => {
    const whose = [...new Set((Array.isArray(p?.for) ? p.for : []).filter(ok))].sort((a, b) => a - b);
    return ok(p?.by) && whose.length && Number.isInteger(p.sum) && p.sum > 0 && p.sum <= 1e9 ? [{ by: p.by, sum: p.sum, what: cut(p.what, WHAT_CHARS), for: whose }] : [];
  }).slice(0, PAID_MAX);
  return { who, paid };
}
/**
 * "小王付晚饭 300", "小李 打车 45 只算小李和小张", "Tom paid 60 for lunch, not Amy" as something paid (plan-2.1.md K536). In a
 * sentence among others (`told`) it has to say that somebody paid; in a list a name and a sum are enough.
 */
export function paidIn(said: string, who: readonly string[], told = false): Paid | null {
  const line = said.normalize('NFKC').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/\s+/g, ' ').trim();
  const at = (s: string) => who.map((name, i) => ({ name, i })).filter(({ name }) => s.toLowerCase().startsWith(name.toLowerCase()) && !(/[a-z]$/i.test(name) && /^[a-z]/i.test(s.slice(name.length)))).sort((a, b) => b.name.length - a.name.length)[0];
  const payer = at(line) ?? (/^I\b/.test(line) ? who.map((name, i) => ({ name: 'I', i, me: /^(?:me|I|myself)$/i.test(name) })).find((x) => x.me) : undefined);
  if (!payer) return null;
  let rest = line.slice(payer.name.length).trim();
  const paid = /^(?:先|帮大家|替大家|给大家)?(?:付|垫|出|请|买单|结账|刷)(?:了|的|付|钱|客|吃)*|^(?:has )?(?:paid|covered|got|bought)\b(?: for)?/i.exec(rest);
  if (told && !paid) return null;
  rest = rest.slice(paid?.[0].length ?? 0).replace(/^[\s:：,，]+/, '');
  // Whose it was: named at the end, or everybody but some.
  const names = (s: string): number[] | null => {
    const found: number[] = [];
    let left = s;
    for (;;) {
      left = left.replace(/^(?:[\s,，、/&+]|和|跟|与|and\b)+/i, '');
      if (!left) return found.length ? found : null;
      const one = at(left);
      if (!one) return /^(?:的|两个人?|俩|三个人?|only|吃|没(?:吃|去|来|喝)|不算|除外|didn't (?:eat|come|go))$/i.test(left.trim()) && found.length ? found : null;
      found.push(one.i);
      left = left.slice(one.name.length);
    }
  };
  let whose = who.map((_, i) => i);
  const BUT = /不算|除了|没算|except|not|without/i;
  const inside = /[\s,，]*[(（]([^()（）]+)[)）]$/.exec(rest);
  const marks = inside ? [] : [...rest.matchAll(/[\s,，]*(?:只算|只有|算在|算|不算|除了|没算|\b(?:only for|just for|for only|for|except(?: for)?|not|without)\b)\s*/gi)].reverse();
  const tries = inside ? [{ index: inside.index, how: inside[1], words: inside[1].replace(/^(?:只算|只有|不算|除了|only|except|not|without)\s*/i, '') }] : marks.map((m) => ({ index: m.index, how: m[0], words: rest.slice(m.index + m[0].length) }));
  for (const x of tries) {
    const of = names(x.words.trim());
    if (!of) continue;
    whose = BUT.test(x.how) || /(?:没(?:吃|去|来|喝)|除外|didn't (?:eat|come|go))$/i.test(x.words.trim()) ? whose.filter((i) => !of.includes(i)) : [...new Set(of)].sort((p, q) => p - q);
    rest = rest.slice(0, x.index).trim();
    break;
  }
  if (!paid && /\bat \d|\d\s*(?:点|[ap]m\b|[:：]\d)/i.test(rest)) return null;
  const sums = [...rest.matchAll(/(?:[¥$€£]\s*)?(?<![\d.])(\d{1,7}(?:\.\d{1,2})?)(?![\d.])\s*(?:元|块钱?|刀|欧|dollars?|bucks|pounds?|euros?|[¥$€£])?/gi)];
  const sum = sums.length === 1 ? sums[0] : sums.find((m) => /[¥$€£元块刀欧]|dollar|buck|pound|euro/i.test(m[0]));
  if (!sum || !whose.length) return null;
  const what = `${rest.slice(0, sum.index)} ${rest.slice(sum.index + sum[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,，:：的]+|[\s,，:：。.]+$/g, '').replace(/^(?:for|on)\s+(?:the\s+)?/i, '').replace(/\s+(?:for|on)$/i, '');
  return { by: payer.i, sum: Math.round(Number(sum[1]) * 100), what: cut(what, WHAT_CHARS), for: whose };
}
/** What each is owed, or owes when below 0. The odd hundredths of a bill go round, so that nobody always has them. */
export function balances(s: Split): number[] {
  const b = s.who.map(() => 0);
  s.paid.forEach((p, n) => {
    b[p.by] += p.sum;
    const each = Math.floor(p.sum / p.for.length);
    const odd = p.sum - each * p.for.length;
    p.for.forEach((who, i) => { b[who] -= each + ((i + n) % p.for.length < odd ? 1 : 0); });
  });
  return b;
}
/** What each had, whoever paid for it (plan-2.1.md K401). */
export const shares = (s: Split): number[] => { const b = balances(s); return s.who.map((_, i) => s.paid.reduce((n, p) => n + (p.by === i ? p.sum : 0), 0) - b[i]); };
/** Who gives whom how much, in as few goes as a simple pairing finds: the largest debt to the largest credit each time. */
export function settle(b: readonly number[]): { from: number; to: number; sum: number }[] {
  const left = [...b];
  const out: { from: number; to: number; sum: number }[] = [];
  for (;;) {
    const from = left.indexOf(Math.min(...left));
    const to = left.indexOf(Math.max(...left));
    const sum = Math.min(-left[from], left[to]);
    if (!(sum > 0)) return out;
    left[from] += sum;
    left[to] -= sum;
    out.push({ from, to, sum });
  }
}
