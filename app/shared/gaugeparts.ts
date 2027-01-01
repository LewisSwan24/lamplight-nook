import type { Part } from './gauges';
import { strings } from './i18n';

/** "Morning" or "evening" beside a reading; nothing where nobody said. */
export const partSaid = (part?: Part): string => (part ? strings.ui.gauges.parts[part] : '');
/** "Blood pressure (morning)", for a row of its own. */
export const withPart = (name: string, part?: Part): string => (part ? `${name} ${partSaid(part)}` : name);

const SAID: readonly [RegExp, Part, 0 | 1][] = [
  [/昨(?:天|日)?(?:晚上|晚|夜里|睡前|傍晚|下午)(?![饭餐])|\b(?:last night|yesterday (?:evening|afternoon))\b/i, 'pm', 1],
  [/昨(?:天|日)?(?:早上|早晨|早|上午)(?![饭餐])|\byesterday morning\b/i, 'am', 1],
  [/(?:今天|今日|今)?(?:早上|早晨|清早|上午|晨起|早)(?![饭餐])|\b(?:this |in the )?morning\b/i, 'am', 0],
  [/(?:今天|今日|今)?(?:晚上|傍晚|睡前|夜里|下午|晚)(?![饭餐])|\b(?:tonight|at bedtime|(?:this |in the )?(?:evening|afternoon))\b/i, 'pm', 0],
];
/** Morning or evening as it was said in a line, the day it means, and the line without it; null when nothing was said (D44). */
export function takenAt(line: string, today: string): { part: Part; day: string; rest: string } | null {
  const hit = SAID.find(([re]) => re.test(line));
  if (!hit) return null;
  const rest = line.replace(hit[0], ' ').replace(/(^|\s)(?:量|测)(?:的|了|得)?\s*/, '$1').replace(/\s+/g, ' ').replace(/^[\s,，:：]+|[\s,，:：]+$/g, '');
  return { part: hit[1], day: new Date(Date.parse(`${today}T00:00:00Z`) - hit[2] * 86_400_000).toISOString().slice(0, 10), rest };
}
