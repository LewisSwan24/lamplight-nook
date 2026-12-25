/** Words read out to be written down (plan-2.1.md K369), and how what was written compares. Pure. */
export const DICTATION_MOST = 100;
/** One to a line, or parted by commas; what follows a tab, a bar or " - " is the meaning and is not read. */
const MEANT = /^(?:\d+[.\u3001)]\s*)?([A-Za-z][A-Za-z'\u2019 -]*?)\s*(?:\b(?:n|v|vi|vt|adj|adv|prep|conj|pron|num|int|art|phr|abbr)\.\s*(?:[&/]\s*(?:n|v|vi|vt|adj|adv)\.\s*)?|[[/\uFF08(].*?[\]/\uFF09)]\s*)*(?=[\u4e00-\u9fff])/;
/** "apple n. \u82F9\u679C\uFF1B\u82F9\u679C\u6811": the word, without what it means (plan-2.1.md K484). */
const wordOf = (line: string) => { const l = line.trim().replace(/^\d{1,3}\s*[.\u3001)](?!(?<=\.)\d)\s*/, ''); return /\t|\s\|\s/.test(l) ? l.split(/\t|\s\|\s/)[0] : MEANT.exec(l)?.[1].replace(/[\s-]+$/, '') ?? l; };
export const wordsIn = (text: string): string[] => [...new Set(text.split('\n').map(wordOf).join('\n').split(/[\n\u3001,\uFF0C;\uFF1B]/).map((w) => w.split(/\t|\s\|\s|\s[-\u2013\u2014]\s/)[0].replace(/^\s*\d+[.\u3001)](?!(?<=[.\uFF0E])\d)\s*/, '').trim().slice(0, 80)).filter(Boolean))].slice(0, DICTATION_MOST);
/** Seconds to write it in: a Chinese character takes longer than a letter. */
export const writingTime = (word: string, pace: number): number => Math.round(Math.min(40, Math.max(3, 2 + [...word].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1.8 : 0.45), 0))) * pace);
const bare = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s\u2019']+/g, (m) => (/\s/.test(m) ? ' ' : "'")).replace(/[.!?\u3002\uFF01\uFF1F]+$/, '').trim();
export const rightly = (word: string, written: string): boolean => bare(word) === bare(written);
export const mixed = <T,>(list: readonly T[], seed: number): T[] => { const a = [...list]; let h = (seed * 2654435761) >>> 0; for (let i = a.length - 1; i > 0; i--) { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 1) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
