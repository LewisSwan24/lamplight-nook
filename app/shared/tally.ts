/** Counting a piece of writing (plan-2.1.md K101). Pure. */
export type Tally = { /** Chinese characters, and words of anything written with spaces. */ han: number; words: number; /** Every sign but the spaces. */ signs: number; sentences: number; paragraphs: number; longest: string; /** Minutes to read it to oneself, and to say it aloud. */ read: number; aloud: number };
const HAN = /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/gu;
export function tally(text: string): Tally {
  const han = text.match(HAN)?.length ?? 0;
  const words = text.replace(HAN, ' ').match(/[\p{L}\p{N}]+(?:['\u2019.-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  const sentences = text.split(/(?<=[\u3002\uFF01\uFF1F!?\u2026])|(?<=\.)\s|\n+/u).map((s) => s?.trim() ?? '').filter((s) => /[\p{L}\p{N}]/u.test(s));
  return {
    han, words, signs: [...text.replace(/\s/g, '')].length, sentences: sentences.length,
    paragraphs: text.split(/\n\s*\n|\n/).filter((p) => p.trim()).length,
    longest: sentences.reduce((a, b) => ([...b].length > [...a].length ? b : a), ''),
    read: han / 400 + words / 230, aloud: han / 220 + words / 130,
  };
}
