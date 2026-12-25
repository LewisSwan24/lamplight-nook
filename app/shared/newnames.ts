/** New names for a pile of files (plan-2.1.md K300). Pure: the kind of file at the end of a name always stays. */
export type NameRule = { find: string; to: string; front: string; date: boolean; number: boolean; start: number };
export type NamedFile = { name: string; /** The day it was last changed. */ day: string };
export const NAMES_MOST = 500;

const parts = (name: string) => { const at = name.lastIndexOf('.'); return at > 0 ? [name.slice(0, at), name.slice(at)] : [name, '']; };
const allowed = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').trim();

export function newNames(files: readonly NamedFile[], rule: NameRule): string[] {
  const wide = Math.max(2, String(rule.start + files.length - 1).length);
  return files.map((f, i) => {
    const [base, ext] = parts(f.name);
    const words = rule.find ? base.replaceAll(rule.find, rule.to) : base;
    const made = allowed([rule.number ? String(rule.start + i).padStart(wide, '0') : '', rule.date ? f.day : '', `${rule.front}${words}`.trim()].filter(Boolean).join(' '));
    return (made || base) + ext;
  });
}
/** Those that would end up with one name, by their places. */
export function clashes(names: readonly string[]): Set<number> {
  const seen = new Map<string, number[]>();
  names.forEach((n, i) => seen.set(n.toLowerCase(), [...(seen.get(n.toLowerCase()) ?? []), i]));
  return new Set([...seen.values()].filter((l) => l.length > 1).flat());
}
