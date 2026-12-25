/** From the day it is due back to the day to begin (plan-2.1.md K366). Pure; days are YYYY-MM-DD, counted without a clock. */
export type Step = { text: string; days: number };
export type Placed = Step & { from: string; to: string };
export const STEPS_MOST = 20;
const DAY = 86_400_000;
const move = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
/** "写初稿 3 天", "print it, 2 days", "draft 3d", "校对 半天"; one day where nothing is said, a week for a week. */
export function stepsIn(text: string): Step[] {
  return text.split('\n').flatMap((line): Step[] => {
    // "调研（3天）", "测试 10个工作日", and "Edit 3" with nothing after the figure (plan-2.1.md K522).
    const said = line.trim().replace(/[(\uFF08\[]\s*([^()\uFF08\uFF09\[\]]{1,12})\s*[)\uFF09\]]$/, ' $1');
    const m = /^(.*?)[\s,\uFF0C:\uFF1A\-\u2013\u2014]*(?:(?:约|大约|about|~)\s*)?(\d{1,3}|半|[一二两三四五六七八九十])\s*(?:个)?\s*(工作日|天|日|周|星期|(?:working |business )?days?|d|weeks?|w)\s*$/i.exec(said) ?? /^(?!.*\b(?:chapter|part|phase|step|version|unit|no|iphone|week|day)\.?\s*\d+$)(\D*[^\d\s第vV.][\s:\uFF1A]+)([1-9]\d?)()$/i.exec(said);
    const words = (m ? m[1] : line).replace(/^\s*(?:\d+[.\u3001)](?!(?<=[.\uFF0E])\d)|[-*\u2022])\s*/, '').trim();
    if (!words) return [];
    const n = !m ? 1 : m[2] === '半' ? 1 : /\d/.test(m[2]) ? Number(m[2]) : '一二三四五六七八九十'.indexOf(m[2] === '两' ? '二' : m[2]) + 1;
    return [{ text: [...words].slice(0, 80).join(''), days: Math.min(200, Math.max(1, m && /周|星期|^w(?!or)/i.test(m[3]) ? n * 7 : n)) }];
  }).slice(0, STEPS_MOST);
}
/** The steps laid back from the due day, with `spare` days kept free before it. A step begun on a working day runs over working days only, when weekends are left out. */
export function backFrom(due: string, steps: readonly Step[], { spare, weekends }: { spare: number; weekends: boolean }): Placed[] {
  const free = (d: string) => !weekends && weekend(d);
  let at = due;
  const back = () => { do at = move(at, -1); while (free(at)); };
  while (free(at)) at = move(at, -1);
  for (let i = 0; i < spare; i++) back();
  const out: Placed[] = [];
  for (const s of [...steps].reverse()) {
    const to = at;
    for (let i = 1; i < s.days; i++) back();
    out.unshift({ ...s, from: at, to });
    back();
  }
  return out;
}
/** How many days too few there are from today on, in the days that count. */
export function daysShort(first: string, today: string, weekends: boolean): number {
  let n = 0;
  for (let d = first; d < today && n < 400; d = move(d, 1)) if (weekends || !weekend(d)) n++;
  return n;
}
/** The same steps in fewer days: the longest gives a day first, and none goes below one. Null when even that is not enough. */
export function squeezed(steps: readonly Step[], less: number): Step[] | null {
  const out = steps.map((s) => ({ ...s }));
  for (let i = 0; i < less; i++) {
    const most = out.reduce((a, b) => (b.days > a.days ? b : a));
    if (most.days <= 1) return null;
    most.days--;
  }
  return out;
}
