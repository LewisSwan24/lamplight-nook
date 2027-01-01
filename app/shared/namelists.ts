/** Lists of names to use again (plan-2.1.md K403), under `desk.nameLists`. Pure. */
export type NameList = { /** n<time> */ id: string; name: string; /** One to a line. */ names: string };
export const [NAME_LISTS_MOST, NAMES_CHARS] = [30, 8000];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.trim()].slice(0, n).join('') : '');
export const readNameLists = (v: unknown): NameList[] => (Array.isArray(v) ? v : []).flatMap((l): NameList[] => {
  const [name, names] = [words(l?.name, 20), words(l?.names, NAMES_CHARS)];
  return name && names && /^n\d{1,18}$/.test(String(l.id)) ? [{ id: l.id, name, names }] : [];
}).slice(0, NAME_LISTS_MOST);

/** A line without the number before it: "3. \u5C0F\u738B", "03 \u5C0F\u738B". */
export const unnumbered = (line: string): string => line.replace(/^\s*[-*\u2022\u00B7\u25A1\u2610\u2013\u2014\u25CF\u25AA\u2705\u2714\u2460-\u2473]\s+/, '').replace(/^\s*(?:\d{1,12}\s*[.\u3001)\uFF09](?!(?<=[.\uFF0E])\d)|\d{1,12}(?=\s+\S))\s*/, '');
const HEADS = /^(?:\u59D3\u540D|\u540D\u5B57|\u5B66\u53F7|\u5E8F\u53F7|\u7F16\u53F7|\u5DE5\u53F7|\u6027\u522B|\u73ED\u7EA7|no\.?|names?|student id|id|\u7537|\u5973|m|f|male|female)$/i;
/** Two of one name are two people, and told apart; a list pasted twice over is one list. */
export function twins(names: readonly string[]): string[] {
  const once = new Set(names);
  if (once.size * 2 <= names.length) return [...once];
  const n = new Map<string, number>();
  return names.map((name) => { n.set(name, (n.get(name) ?? 0) + 1); return n.get(name) === 1 ? name : `${name}\uFF08${n.get(name)}\uFF09`; });
}
/** A message's own first line, as a chat copies it: who, and when. */
const SPOKE = /^(\S.{0,29}?)\s+(?:\d{2,4}[-/.\u5E74]\d{1,2}[-/.\u6708]\d{1,4}\u65E5?,?\s+)?(?:[\u4e00-\u9fff]{2}\s*)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?$/i;
const SEX = /\s+[\u7537\u5973]$/;
/** What a sign-up has after a name: "3\u4EBA", "+1", "+ 1 kid", a small picture. */
const HOW_MANY = /(?:\s*[+\uFF0B]\s*\d+.*|\s+\d{1,3}\s*[\u4e00-\u9fff]?|[\p{Extended_Pictographic}\uFE0F\u200D\s]+)$/u;
const LAST_FIRST = /^([^\d,]{1,30}),\s*([^\d,]{1,30})$/;
/** The list out of what it was copied with: a group chat's sign-up or its messages, a mail's addresses, a school's "Smith, John", a title over it. */
function listOf(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (/^#\s*(?:\u63A5\u9F99|group note)/i.test(lines[0] ?? '')) {
    return lines.filter((l) => /^\d{1,3}\s*[.\u3001]/.test(l)).map((l) => { let s = unnumbered(l); for (let was = ''; was !== s;) { was = s; s = s.replace(HOW_MANY, ''); } return s; }).join('\n');
  }
  const spoke = lines.flatMap((l) => { const who = SPOKE.exec(l)?.[1]; return who && !/^\d+$/.test(who) ? [who] : []; });
  if (spoke.length > 1) return [...new Set(spoke)].join('\n');
  if (/<[^<>\s]+@[^<>\s]+>/.test(text)) {
    return text.split(/(?<=>)\s*[;,\uFF1B\uFF0C]?\s*/).flatMap((one) => {
      const [, name, mail] = /^"?([^"<]*?)"?\s*<([^<>\s]+@[^<>\s]+)>/.exec(one.trim()) ?? [];
      return mail ? [(name || mail).replace(LAST_FIRST, '$2 $1')] : [];
    }).join('\n');
  }
  const headed = /^(?:surname|last name|family name)\s*,\s*(?:first|given|fore)/i.test(lines[0] ?? '');
  const people = headed ? lines.slice(1) : lines;
  // Two to a line may be two people; three such lines and nothing else are a school's way of writing one.
  if (people.length >= (headed ? 1 : 3) && people.every((l) => /^[^\u4e00-\u9fff]+$/.test(l) && LAST_FIRST.test(l))) return people.map((l) => l.replace(LAST_FIRST, '$2 $1')).join('\n');
  const rows = lines.length > 2 && /(?:\u540D\u5355|\u540D\u518C|[:\uFF1A])$/.test(lines[0]) ? lines.slice(1) : lines;
  const stuck = /^\d{1,12}(?=[\u4e00-\u9fff]{2,4}$)/;
  const numbered = rows.filter((l) => stuck.test(l)).length > 1;
  return (rows === lines && !numbered && !lines.some((l) => SEX.test(l)) ? text.split('\n') : rows).map((l) => (numbered ? l.replace(stuck, '') : l).replace(SEX, '')).join('\n');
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
  const all = listOf(text).split('\n').flatMap((line) => {
    const cells = line.split('\t').map((c) => c.trim()).filter(Boolean);
    const said = cells.filter((c) => !/^[\d\s./+-]+$/.test(c) && !HEADS.test(c));
    // A row with a number or a sex in it is about one person; one with none may be names side by side.
    return cells.length > 1 && said.length < cells.length ? said.slice(0, 1) : cells.length > 1 ? said : unnumbered(line).split(/[\u3001,\uFF0C;\uFF1B]/).filter((c) => !HEADS.test(c.trim())).flatMap(sideBySide);
  }).map((n) => [...n.replace(/\s+/g, ' ').trim()].slice(0, 20).join('')).filter(Boolean);
  return twins(all).slice(0, most);
}
