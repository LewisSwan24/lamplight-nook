/**
 * What the user puts on a finished work (plan-2.1.md K1): a star, a few tags of their own, and a note. Kept on the work's
 * entry in the notebook; nothing of it goes to Claude.
 */
export const MAX_TAGS = 6;
export const TAG_CHARS = 16;
export const MARK_NOTE_CHARS = 300;

/** The longest name of a work, in characters. */
export const TITLE_CHARS = 60;

export type WorkMarks = { /** Another name for it (plan-2.1.md K198). */ title?: string; star?: boolean; tags?: string[]; note?: string; /** Put away: off the shelf, its files where they are (plan-2.1.md K43). */ away?: boolean; /** How well it turned out, 1 to 3, 0 to take it back; and what to mind the next time work of this kind is ordered (K147). */ score?: number; lesson?: string };
export const LESSON_CHARS = 120;
export const SCORES = [1, 2, 3] as const;

/** Tags as typed in one box: parted by commas, Chinese ones too, each once whatever its case, and no longer than it should be. */
export function tagsOf(typed: unknown): string[] {
  const parts = Array.isArray(typed) ? typed.filter((t): t is string => typeof t === 'string') : typeof typed === 'string' ? typed.split(/[,，、;；\n]/) : [];
  const out: string[] = [];
  for (const p of parts) {
    const tag = [...p.replace(/\s+/g, ' ').trim().replace(/^#/, '')].slice(0, TAG_CHARS).join('').trim();
    if (tag && !out.some((t) => t.toLowerCase() === tag.toLowerCase())) out.push(tag);
  }
  return out.slice(0, MAX_TAGS);
}

/** Only what the change says: a star alone leaves the tags and the note as they were. */
export function cleanMarks(v: unknown): WorkMarks {
  if (!v || typeof v !== 'object') return {};
  const m = v as Record<string, unknown>;
  const title = typeof m.title === 'string' ? [...m.title.replace(/\s+/g, ' ').trim()].slice(0, TITLE_CHARS).join('') : '';
  return {
    ...(title ? { title } : {}),
    ...(typeof m.star === 'boolean' ? { star: m.star } : {}),
    ...(typeof m.away === 'boolean' ? { away: m.away } : {}),
    ...('tags' in m ? { tags: tagsOf(m.tags) } : {}),
    ...(m.score === 0 || SCORES.some((s) => s === m.score) ? { score: m.score as number } : {}),
    ...(typeof m.lesson === 'string' ? { lesson: [...m.lesson.replace(/\s+/g, ' ').trim()].slice(0, LESSON_CHARS).join('') } : {}),
    ...(typeof m.note === 'string' ? { note: [...m.note.trim()].slice(0, MARK_NOTE_CHARS).join('') } : {}),
  };
}

/** What was said to mind about work of this kind, the latest first, each thing once (plan-2.1.md K147). */
export const LESSONS_ON_SLIP = 4;
export function lessonsFor(past: readonly { form?: { template?: string }; lesson?: string }[], template: string | undefined): string[] {
  if (!template) return [];
  return [...new Set([...past].reverse().flatMap((c) => (c.lesson && c.form?.template === template ? [c.lesson] : [])))].slice(0, LESSONS_ON_SLIP);
}

/** Every tag on the shelf with how many works carry it, the most used first. */
export function tagCounts(works: { tags: string[] }[]): { tag: string; n: number }[] {
  const by = new Map<string, { tag: string; n: number }>();
  for (const w of works) for (const tag of w.tags) {
    const key = tag.toLowerCase();
    const at = by.get(key);
    if (at) at.n++;
    else by.set(key, { tag, n: 1 });
  }
  return [...by.values()].sort((a, b) => b.n - a.n || a.tag.localeCompare(b.tag));
}
