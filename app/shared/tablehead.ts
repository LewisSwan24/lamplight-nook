/** Where a sheet's headings and its total are, as people keep them: a title in merged cells across the top, the sum at the foot. Pure. */
type Rows = readonly (readonly string[])[];
const filled = (r: readonly string[]) => r.filter((c) => c.trim());
/** How many rows at the top are a title or empty, before the row of headings: one thing by itself, over a row of several with no figures among them. */
export function titleRows(rows: Rows): number {
  const n = rows.slice(0, 6).findIndex((r) => filled(r).length > 1);
  return n > 0 && filled(rows[n]).every((c) => !/^[-+\d.,\s\u00A5\uFFE5$%]+$/.test(c)) ? n : 0;
}
export const underTitle = <R extends readonly string[]>(rows: readonly R[]): readonly R[] => rows.slice(titleRows(rows));
/** A row that adds up the others. */
export const isTotal = (r: readonly string[] | undefined): boolean => !!r?.some((c) => /^\s*(?:(?:\u5408|\u603B|\u5C0F|\u5171)\s*\u8BA1|\u603B\u548C|(?:grand |sub-?)?totals?|sum)\s*[:\uFF1A]?\s*$/i.test(c));
