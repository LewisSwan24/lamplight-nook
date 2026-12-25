/** Lists of names to use again (plan-2.1.md K403), under `desk.nameLists`. Pure. */
export type NameList = { /** n<time> */ id: string; name: string; /** One to a line. */ names: string };
export const [NAME_LISTS_MOST, NAMES_CHARS] = [30, 8000];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.trim()].slice(0, n).join('') : '');
export const readNameLists = (v: unknown): NameList[] => (Array.isArray(v) ? v : []).flatMap((l): NameList[] => {
  const [name, names] = [words(l?.name, 20), words(l?.names, NAMES_CHARS)];
  return name && names && /^n\d{1,18}$/.test(String(l.id)) ? [{ id: l.id, name, names }] : [];
}).slice(0, NAME_LISTS_MOST);

/** A line without the number before it: "3. \u5C0F\u738B", "03 \u5C0F\u738B". */
export const unnumbered = (line: string): string => line.replace(/^\s*[-*\u2022\u00B7\u25A1\u2610]\s+/, '').replace(/^\s*(?:\d{1,12}\s*[.\u3001)\uFF09](?!(?<=[.\uFF0E])\d)|\d{1,12}(?=\s+\S))\s*/, '');
const HEADS = /^(?:\u59D3\u540D|\u540D\u5B57|\u5B66\u53F7|\u5E8F\u53F7|\u7F16\u53F7|\u5DE5\u53F7|\u6027\u522B|\u73ED\u7EA7|no\.?|names?|student id|id|\u7537|\u5973|m|f|male|female)$/i;
/** Two of one name are two people, and told apart; a list pasted twice over is one list. */
export function twins(names: readonly string[]): string[] {
  const once = new Set(names);
  if (once.size * 2 <= names.length) return [...once];
  const n = new Map<string, number>();
  return names.map((name) => { n.set(name, (n.get(name) ?? 0) + 1); return n.get(name) === 1 ? name : `${name}\uFF08${n.get(name)}\uFF09`; });
}
/** The people in a list as it is written or pasted (plan-2.1.md K485): one to a line or with commas, numbered or not, or out of a sheet with their numbers beside them. */
export function peopleIn(text: string, most: number): string[] {
  /** "\u738B\u4E94 \u8D75\u516D", "@\u5C0F\u660E @\u5C0F\u7EA2", "Amy and Bob": names side by side; "\u5F20 \u4E09" and "Tom Smith" are one (plan-2.1.md K534). */
  const sideBySide = (part: string): string[] => {
    const p = part.trim();
    if (/^@\S/.test(p)) return p.split(/\s*@/).filter(Boolean);
    const two = p.split(/\s+(?:and|&)\s+|(?<=[\u4e00-\u9fff]{2})(?:\u548C|\u8DDF|&)(?=[\u4e00-\u9fff]{2,4}$)/i);
    if (two.length > 1) return two;
    const spaced = p.split(/\s+/);
    return spaced.length > 1 && spaced.every((n) => /^[\u4e00-\u9fff\u00B7]{2,8}$/.test(n)) ? spaced : [p];
  };
  const all = text.split('\n').flatMap((line) => {
    const cells = line.split('\t').map((c) => c.trim()).filter(Boolean);
    const said = cells.filter((c) => !/^[\d\s./+-]+$/.test(c) && !HEADS.test(c));
    // A row with a number or a sex in it is about one person; one with none may be names side by side.
    return cells.length > 1 && said.length < cells.length ? said.slice(0, 1) : cells.length > 1 ? said : unnumbered(line).split(/[\u3001,\uFF0C;\uFF1B]/).filter((c) => !HEADS.test(c.trim())).flatMap(sideBySide);
  }).map((n) => [...n.replace(/\s+/g, ' ').trim()].slice(0, 20).join('')).filter(Boolean);
  return twins(all).slice(0, most);
}
