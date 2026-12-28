/** The addresses in a stylesheet, one rule for all who read them: in quotes there may be brackets and spaces, as in "IMG (1).jpg". Pure. */
export const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|&quot;(.*?)&quot;|&#39;(.*?)&#39;|([^"')]*?))\s*\)/gi;
/** `@import`, with the address in it whole: that of a web font has a semicolon in the middle. What is said after it is the last group. */
export const CSS_IMPORT = /@import\s+(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')]*?))\s*\)|"([^"]*)"|'([^']*)')([^;{}]*);?/gi;

const first = (m: readonly (string | undefined)[]): string => (m.find((x) => x !== undefined) ?? '').trim();
/** The address one of the two rules found. */
export const urlOf = (groups: readonly (string | undefined)[]): string => first(groups.slice(0, 5));

export const cssUrls = (css: string): string[] => [...new Set([...[...css.matchAll(CSS_URL)], ...[...css.matchAll(CSS_IMPORT)]].map((m) => urlOf(m.slice(1))).filter(Boolean))];
