/**
 * Cards to learn by heart (plan-2.1.md K74): decks of a question and an answer, each card asked again after a longer
 * while each time it is known, and tomorrow when it is not. In the desk (`desk.decks`). Pure.
 */
export type Card = { q: string; a: string; /** How many times in a row it was known. */ box: number; /** The day to ask it next; none for one not seen yet. */ due?: string };
export type Deck = { id: string; name: string; cards: Card[] };
export const DECKS_MAX = 30;
export const DECK_CARDS_MAX = 500;
export const DECK_NAME = 40;
const SIDE = 400;
/** New cards a day from each deck, so a big one does not come all at once. */
export const NEW_A_DAY = 15;
/** Days until it is asked again, by how many times in a row it was known. */
const WAITS = [1, 1, 3, 7, 16, 35, 90] as const;

const words = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const readDecks = (raw: unknown): Deck[] => (Array.isArray(raw) ? raw : []).flatMap((d): Deck[] => {
  const name = words(d?.name, DECK_NAME);
  if (!name || !/^k\d{1,16}$/.test(String(d.id)) || !Array.isArray(d.cards)) return [];
  const cards = d.cards.flatMap((c: Partial<Card>): Card[] => {
    const [q, a] = [words(c?.q, SIDE), words(c?.a, SIDE)];
    return q && a ? [{ q, a, box: Number.isInteger(c.box) ? Math.max(0, Math.min(c.box!, WAITS.length - 1)) : 0, ...(dayOk(c.due) ? { due: c.due } : {}) }] : [];
  });
  return [{ id: d.id, name, cards: cards.slice(0, DECK_CARDS_MAX) }];
}).slice(0, DECKS_MAX);

/** Cards out of lines, a question and an answer to each: parted by a tab, or by the first of ` | `, ` - `, `：`, `:`, `=` or a comma. */
const PARTS = [/\t/, / \| |\|/, / \u2014 |\u2014\u2014/, / - | \u2013 /, /\uFF1A/, /: /, / ?= ?/, /\uFF0C/, /,/];
const COMMAS = PARTS.slice(-2);
/** "apple 苹果", "run v. 跑": the word, and what it means in Chinese. */
const WORD = /^([A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\u2019 -]*?)(?:\s+[-\u2013\u2014])?\s+((?:[/\[][^/\]]{1,40}[/\]]\s*)?(?:[a-z]{1,5}\.\s*(?:[&/,]\s*)?)*[\u4e00-\u9fff\uFF08(\u3010].*)$/;
/** "What is H2O? Water", "\u9996\u90FD\u662F\uFF1F \u5317\u4EAC" on one line: up to the question mark, and the rest (plan-2.1.md K534). */
const ONE_LINE = /^(.{2,}?[?\uFF1F])\s*(\S.*)$/;
const ASKED = /^(?:Q|\u95EE|\u95EE\u9898|question)\s*\d*\s*[:\uFF1A.\u3001]\s*/i;
const TOLD = /^(?:A|\u7B54|\u7B54\u6848|answer)\s*\d*\s*[:\uFF1A.\u3001]\s*/i;
export function cardsFrom(text: string): { cards: { q: string; a: string }[]; left: number } {
  // Lines other card programs put on top of what they save say nothing to learn.
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((r) => r.trim());
  const full = lines.filter(Boolean);
  // Numbered from top to bottom, the numbers are not part of what is learned.
  const counted = full.length > 1 && full.every((r, i) => new RegExp(`^(?:${i + 1}|0${i + 1})\\s*[.\u3001)\uFF09]\\s*\\S`).test(r));
  // Anki says so when its cards are written as pages.
  const page = /^#html:true/im.test(text);
  const said = (r: string) => (page ? r.replace(/<br\s*\/?>|<\/?(?:div|p|li|ul|ol)\b[^<>]*>/gi, ' ').replace(/<\/?(?:b|i|u|em|strong|span|font|sub|sup|a|img)\b[^<>]*>/gi, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') : r);
  const rows = (counted ? full.map((r) => r.replace(/^\d+\s*[.\u3001)\uFF09]\s*/, '')) : lines).filter((r) => r && !/^#(?:separator|html|tags|columns|deck|notetype|guid)\b/i.test(r)).map(said);
  const card = (q: string, a: string) => { const [x, y] = [words(q, SIDE), words(a, SIDE)]; return x && y ? [{ q: x, a: y }] : []; };
  const capped = (cards: { q: string; a: string }[], of: number) => ({ cards: cards.slice(0, DECK_CARDS_MAX), left: of - Math.min(cards.length, DECK_CARDS_MAX) });
  // "Q: ..." and "A: ..." on lines of their own, each as long as it likes.
  if (rows.filter((r) => ASKED.test(r)).length > 0 && rows.some((r) => TOLD.test(r))) {
    const pairs: { q: string; a: string; at: 'q' | 'a' }[] = [];
    for (const r of rows) {
      if (ASKED.test(r)) pairs.push({ q: r.replace(ASKED, ''), a: '', at: 'q' });
      else if (!pairs.length) continue;
      else { const p = pairs.at(-1)!; if (TOLD.test(r)) p.at = 'a'; p[p.at] = [p[p.at], r.replace(p.at === 'a' ? TOLD : ASKED, '')].filter(Boolean).join(' '); }
    }
    return capped(pairs.flatMap((p) => card(p.q, p.a)), pairs.length);
  }
  // The mark that parts most of the lines parts them all (plan-2.1.md K465): a comma in a question is no answer.
  const mark = PARTS.find((p) => rows.filter((r) => p.test(r)).length >= rows.length * 0.7);
  if (!mark?.test(rows[0]) || COMMAS.includes(mark)) {
    const asked = rows.map((r) => ONE_LINE.exec(r));
    if (asked.filter(Boolean).length >= rows.length * 0.7) return capped(asked.flatMap((m) => (m ? card(m[1], m[2]) : [])), rows.length);
    // A question, and under it the answer.
    if (rows.length % 2 === 0 && rows.every((r, i) => i % 2 === 1 || /[?\uFF1F]$/.test(r))) return capped(rows.flatMap((r, i) => (i % 2 ? [] : card(r, rows[i + 1]))), rows.length / 2);
  }
  return capped(rows.flatMap((row) => {
    const quoted = /^"((?:[^"]|"")*)"\s*[,\t;]\s*"?(.*?)"?$/.exec(row);
    if (quoted) return card(quoted[1].replaceAll('""', '"'), quoted[2].replaceAll('""', '"'));
    const word = mark && mark.test(row) && !COMMAS.includes(mark) ? null : WORD.exec(row);
    if (word) return card(word[1], word[2]);
    // "苹果 apple": the other way about.
    const back = mark ? null : /^([\u4e00-\u9fff\uFF08\uFF09()\uFF1B\uFF0C\u3001]+)\s+([A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\u2019 -]*)$/.exec(row);
    if (back) return card(back[1], back[2]);
    const cut = (mark?.exec(row) ?? PARTS.map((p) => p.exec(row)).find(Boolean)) || null;
    return cut ? card(row.slice(0, cut.index), row.slice(cut.index + cut[0].length).replace(/^"(.*)"$/, '$1')) : [];
  }), rows.length);
}

/** The cards to ask today, by their place in the deck: those due, the longest waiting first, then a few new ones. */
export function dueCards(deck: Deck, today: string): number[] {
  const at = deck.cards.map((c, i) => ({ c, i }));
  const old = at.filter(({ c }) => c.due !== undefined && c.due <= today).sort((a, b) => a.c.due!.localeCompare(b.c.due!));
  // The new ones are a share of what is left each time the deck is opened, so one can go on for longer by opening it again.
  return [...old, ...at.filter(({ c }) => c.due === undefined).slice(0, NEW_A_DAY)].map(({ i }) => i);
}
export function answered(card: Card, known: boolean, today: string): Card {
  const box = known ? Math.min(card.box + 1, WAITS.length - 1) : 0;
  const due = new Date(Date.parse(`${today}T00:00:00Z`) + WAITS[box] * 86_400_000).toISOString().slice(0, 10);
  return { ...card, box, due };
}
/** A question with four answers to pick from (plan-2.1.md K140): the wrong ones come from other cards of the deck. */
export type Quiz = { q: string; of: string[]; right: number };
export const QUIZ_LONG = 10;
export const QUIZ_OF = 4;
export const canQuiz = (deck: Deck) => new Set(deck.cards.map((c) => c.a)).size >= QUIZ_OF && new Set(deck.cards.map((c) => c.q)).size >= QUIZ_OF;
/** `back`: the answer is asked and the question picked. The shakiest cards come first, in a mixed order. */
export function quizOf(deck: Deck, back: boolean, random: () => number = Math.random): Quiz[] {
  const mixed = <T>(list: readonly T[]) => list.map((x) => ({ x, r: random() })).sort((a, b) => a.r - b.r).map(({ x }) => x);
  const cards = deck.cards.map((c) => (back ? { q: c.a, a: c.q, box: c.box } : { q: c.q, a: c.a, box: c.box }));
  const asked = mixed(mixed(cards).sort((a, b) => a.box - b.box).slice(0, QUIZ_LONG));
  return asked.map(({ q, a }) => {
    // An answer that is right too is no wrong one.
    const right = new Set(cards.filter((c) => c.q === q).map((c) => c.a));
    const of = mixed([a, ...mixed([...new Set(cards.map((c) => c.a))].filter((x) => !right.has(x))).slice(0, QUIZ_OF - 1)]);
    return { q, of, right: of.indexOf(a) };
  });
}
/** How many are known well: three times in a row or more. */
export const knownWell = (deck: Deck) => deck.cards.filter((c) => c.box >= 3).length;
