export const DIGIT = '零一二三四五六七八九';
/** "一百二" is 120 and "两千三" 2300, as people say it. */
export function hanSum(said: string): number {
  let [all, part, last, unit] = [0, 0, 0, 1];
  for (const c of said.replace(/两/g, '二')) {
    const d = DIGIT.indexOf(c);
    if (d >= 0) { last = d; if (!d) unit = 10; continue; }
    unit = { 十: 10, 百: 100, 千: 1000, 万: 10_000 }[c] ?? 1;
    if (unit === 10_000) { all = (part + last) * unit; part = 0; } else part += (last || 1) * unit;
    last = 0;
  }
  return all + part + last * (unit > 10 ? unit / 10 : 1);
}
/** "三点五" is 3.5 as well. */
export const hanNumber = (said: string): number => { const [whole, part] = said.split('点'); return part ? Number(`${whole ? hanSum(whole) : 0}.${[...part].map((d) => DIGIT.indexOf(d.replace('两', '二'))).join('')}`) : hanSum(whole); };
