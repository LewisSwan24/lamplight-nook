/**
 * The pictures the user has framed for the home shop (plan-2.1.md K15): works that can be seen, and their own pictures
 * out of the album. One hangs on the wall at a time, another each day, or always the same one if it is pinned. The
 * pictures are files beside the save, copies of their own, so they stay when the work moves. Pure.
 */
export type Framed = { /** h<time>, its file's name too. */ id: string; title: string; day: string; /** The work it is of, to open from here. */ work?: string; pinned?: true };
export const FRAMED_MAX = 24;
const TITLE = 80;

export const readFramed = (v: unknown): Framed[] =>
  (Array.isArray(v) ? v : []).flatMap((f): Framed[] => {
    if (!f || !/^h\d{1,16}$/.test(f.id) || typeof f.title !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f.day)) return [];
    return [{ id: f.id, title: [...f.title].slice(0, TITLE).join(''), day: f.day, ...(typeof f.work === 'string' && /^c\d+$/.test(f.work) ? { work: f.work } : {}), ...(f.pinned === true ? { pinned: true as const } : {}) }];
  }).slice(0, FRAMED_MAX);

/** Which hangs on the wall on `day`: the pinned one, or the day's turn. */
export function hangingOn(list: readonly Framed[], day: string): Framed | null {
  if (!list.length) return null;
  return list.find((f) => f.pinned) ?? list[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % list.length];
}
