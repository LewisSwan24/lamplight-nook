/** The first letters of how Chinese words are said, so that "xzb" finds 小账本 (plan-2.1.md K476): by where each character stands in the order of sounds the computer knows. Pure. */
const FROM = [...'阿八擦搭蛾发噶哈击喀垃妈拿哦啪七然仨他挖夕丫匝'];
const LETTERS = 'abcdefghjklmnopqrstwxyz';
/** Said another way in what the shop is called by. */
const known = new Map<string, string>([['长', 'c'], ['茄', 'q']]);
const order = new Intl.Collator('zh-CN-u-co-pinyin');
function letterOf(ch: string): string {
  const had = known.get(ch);
  if (had !== undefined) return had;
  let letter = /[a-z0-9]/i.test(ch) ? ch.toLowerCase() : '';
  if (/[\u4e00-\u9fff]/.test(ch)) {
    let i = FROM.length - 1;
    while (i >= 0 && order.compare(ch, FROM[i]) < 0) i--;
    letter = LETTERS[i] ?? '';
  }
  known.set(ch, letter);
  return letter;
}
export const initials = (s: string): string => [...s].map(letterOf).join('');
/** Whether `typed` is the first letters of `name`, from its beginning (2) or further on (1); two letters at the least. */
export function byInitials(name: string, typed: string): 0 | 1 | 2 {
  if (!/^[a-z0-9]{2,}$/.test(typed) || !/[\u4e00-\u9fff]/.test(name)) return 0;
  const at = initials(name).indexOf(typed);
  return at < 0 ? 0 : at ? 1 : 2;
}
