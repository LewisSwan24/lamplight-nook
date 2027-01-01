/** Longer than this is a passage to be written again, not a word to be swapped. */
const MOST = 60;
/** In quotes anything may stand; without them a comma or a stop means that more is asked than the one swap. */
const QUOTED = '[“"「『]([^”"」』\\n]+)[”"」』]';
const BARE = '([^，,。；;！!？?\\n“”"「」『』]+?)';
const PART = `(?:${QUOTED}|${BARE})`;
const ZH = new RegExp(`^(?:请|麻烦)?(?:你)?(?:把|将)?\\s*${PART}\\s*(?:全部|全都|全|都)?(?:改成|改为|换成|换为|替换成|替换为)\\s*${PART}\\s*(?:吧|就行|就好|就可以了)?[。.！!]?$`);
const EN = new RegExp(`^(?:please\\s+)?(?:change|replace|swap)\\s+${PART}\\s+(?:to|with|for|into)\\s+${PART}[.!]?$`, 'i');

/** A change that only swaps one wording for another (D42): "把周三改成周四", "change Wednesday to Thursday". Anything more is for the staff. */
export function swapAsked(text: string): { find: string; to: string } | null {
  const m = ZH.exec(text.trim()) ?? EN.exec(text.trim());
  if (!m) return null;
  const [find, to] = [(m[1] ?? m[2]).trim(), (m[3] ?? m[4]).trim()];
  return find && to && find !== to && find.length <= MOST && to.length <= MOST ? { find, to } : null;
}
