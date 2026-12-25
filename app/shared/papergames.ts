/** Games on paper out of one's own words (plan-2.1.md K380): bingo cards, words hidden in a square, a crossword. Pure but for the dice. */
type Dice = () => number;
export function shuffled<T>(list: readonly T[], dice: Dice = Math.random): T[] { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** One to a line, or apart by commas; none twice. */
export const wordsIn = (typed: string, most = 200): string[] => [...new Set(typed.split(/[\n,\uFF0C\u3001;\uFF1B]+/).map((w) => w.replace(/\s+/g, ' ').trim()).filter(Boolean))].slice(0, most);

export type Bingo = { cards: (string | null)[][]; calls: string[] };
/** `size` by `size`, the middle one free if asked for; null when there are too few words. */
export function bingoOf(words: readonly string[], size: number, cards: number, free: boolean, dice: Dice = Math.random): Bingo | null {
  const middle = free && size % 2 ? (size * size - 1) / 2 : -1;
  const need = size * size - (middle >= 0 ? 1 : 0);
  if (words.length < need) return null;
  const had = new Set<string>();
  return { calls: shuffled(words, dice), cards: Array.from({ length: cards }, () => {
    let pick = shuffled(words, dice).slice(0, need);
    // Two alike would win together: a few more tries where there is a choice.
    for (let i = 0; i < 30 && had.has(pick.join('\n')); i++) pick = shuffled(words, dice).slice(0, need);
    had.add(pick.join('\n'));
    return middle < 0 ? pick : [...pick.slice(0, middle), null, ...pick.slice(middle)];
  }) };
}

const chars = (w: string) => [...w.replace(/[\s'\u2019\-]+/g, '').toLocaleUpperCase()];
const [LETTERS, COMMON] = ['ABCDEFGHIJKLMNOPQRSTUVWXYZ', '\u5929\u5730\u4EBA\u4F60\u6211\u5C71\u6C34\u706B\u6728\u571F\u65E5\u6708\u98CE\u96E8\u82B1\u8349\u9E1F\u9C7C\u5927\u5C0F\u591A\u5C11\u4E0A\u4E0B\u5DE6\u53F3\u4E2D\u91CC\u5916\u6765\u53BB\u5F00\u5173\u8D70\u8DD1\u5750\u7AD9\u770B\u542C\u8BF4\u8BFB\u5199\u753B\u5403\u559D\u7EA2\u9EC4\u84DD\u767D\u9ED1\u9AD8\u4F4E\u957F\u77ED\u5FEB\u6162\u65E9\u665A\u65B0\u65E7'];
export type Hidden = { size: number; grid: string[]; found: { word: string; cells: number[] }[]; left: string[] };
/** The words in a square, across and down; aslant too, and backwards too, the harder it is. */
export function hideWords(words: readonly string[], hard: 0 | 1 | 2, dice: Dice = Math.random): Hidden {
  const list = words.map((word) => ({ word, c: chars(word) })).filter((w) => w.c.length > 1 && w.c.length <= 18).sort((a, b) => b.c.length - a.c.length);
  const total = list.reduce((n, w) => n + w.c.length, 0);
  const size = Math.min(20, Math.max(6, (list[0]?.c.length ?? 0) + 1, Math.ceil(Math.sqrt(total * 1.7))));
  const grid: string[] = Array(size * size).fill('');
  const ways = [[1, 0], [0, 1], ...(hard > 0 ? [[1, 1], [1, -1]] : []), ...(hard > 1 ? [[-1, 0], [0, -1], [-1, -1], [-1, 1]] : [])];
  const [found, left]: [Hidden['found'], string[]] = [[], []];
  for (const { word, c } of list) {
    let put: number[] | null = null;
    for (let i = 0; i < 400 && !put; i++) {
      const [dx, dy] = ways[Math.floor(dice() * ways.length)];
      const [x, y] = [Math.floor(dice() * size), Math.floor(dice() * size)];
      const [ex, ey] = [x + dx * (c.length - 1), y + dy * (c.length - 1)];
      if (ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
      const cells = c.map((_, j) => (y + dy * j) * size + x + dx * j);
      if (cells.every((at, j) => !grid[at] || grid[at] === c[j])) put = cells;
    }
    if (!put) { left.push(word); continue; }
    put.forEach((at, j) => { grid[at] = c[j]; });
    found.push({ word, cells: put });
  }
  // What fills the rest looks like the words: letters among letters, characters among characters.
  const latin = list.every((w) => w.c.every((x) => /^[\u0000-\u024F]$/.test(x)));
  const pool = latin ? [...LETTERS] : [...COMMON, ...list.flatMap((w) => w.c)];
  return { size, grid: grid.map((g) => g || pool[Math.floor(dice() * pool.length)]), found, left };
}

export type Clue = { word: string; clue: string };
/** A line is a word and what it means, apart by a space, a colon or a tab. */
export const cluesIn = (typed: string): Clue[] => typed.split('\n').flatMap((l): Clue[] => { const m = /^\s*(.+?)\s*(?:[\t:\uFF1A=]+|\s+[-\u2013\u2014]\s+|(?<=[\u3400-\u9fff])\s+|\s{2,})\s*(.+?)\s*$/u.exec(l) ?? /^\s*(\S+)\s+(.+?)\s*$/.exec(l); return m && chars(m[1]).length > 1 ? [{ word: m[1], clue: m[2] }] : []; }).filter((c, i, all) => all.findIndex((o) => o.word === c.word) === i).slice(0, 40);
export type Placed = Clue & { n: number; x: number; y: number; down: boolean; c: string[] };
export type Crossword = { w: number; h: number; cells: Map<string, string>; placed: Placed[]; left: string[] };
function laid(clues: readonly Clue[], dice: Dice): Crossword {
  const cells = new Map<string, string>();
  const at = (x: number, y: number) => cells.get(`${x},${y}`);
  const placed: Omit<Placed, 'n'>[] = [];
  let wait = shuffled(clues, dice).map((c) => ({ ...c, c: chars(c.word) })).sort((a, b) => b.c.length - a.c.length);
  const fits = (c: string[], x: number, y: number, down: boolean): number => {
    const [dx, dy] = down ? [0, 1] : [1, 0];
    // Nothing right before it or right after it, or it would read as a longer word.
    if (at(x - dx, y - dy) || at(x + dx * c.length, y + dy * c.length)) return 0;
    let crosses = 0;
    for (let i = 0; i < c.length; i++) {
      const [px, py] = [x + dx * i, y + dy * i];
      const there = at(px, py);
      if (there) { if (there !== c[i] || placed.some((p) => p.down === down && (down ? p.x === px && py >= p.y && py < p.y + p.c.length : p.y === py && px >= p.x && px < p.x + p.c.length))) return 0; crosses++; }
      else if (at(px + dy, py + dx) || at(px - dy, py - dx)) return 0;
    }
    return crosses;
  };
  const put = (w: (typeof wait)[number], x: number, y: number, down: boolean) => { w.c.forEach((ch, i) => cells.set(down ? `${x},${y + i}` : `${x + i},${y}`, ch)); placed.push({ word: w.word, clue: w.clue, x, y, down, c: w.c }); };
  if (wait.length) put(wait.shift()!, 0, 0, false);
  for (let moved = true; moved && wait.length;) {
    moved = false;
    for (const w of [...wait]) {
      let best: { x: number; y: number; down: boolean; s: number } | null = null;
      for (const [key, ch] of cells) w.c.forEach((c, i) => {
        if (c !== ch) return;
        const [cx, cy] = key.split(',').map(Number);
        for (const down of [true, false]) {
          const [x, y] = down ? [cx, cy - i] : [cx - i, cy];
          const s = fits(w.c, x, y, down);
          if (s && (!best || s > best.s || (s === best.s && Math.abs(x) + Math.abs(y) < Math.abs(best.x) + Math.abs(best.y)))) best = { x, y, down, s };
        }
      });
      if (!best) continue;
      const b: { x: number; y: number; down: boolean } = best;
      put(w, b.x, b.y, b.down);
      wait = wait.filter((o) => o !== w);
      moved = true;
    }
  }
  const xs = placed.flatMap((p) => [p.x, p.down ? p.x : p.x + p.c.length - 1]);
  const ys = placed.flatMap((p) => [p.y, p.down ? p.y + p.c.length - 1 : p.y]);
  const [x0, y0] = [Math.min(...xs, 0), Math.min(...ys, 0)];
  const starts = [...new Set(placed.map((p) => `${p.y - y0},${p.x - x0}`))].sort((a, b) => { const [p, q] = [a.split(',').map(Number), b.split(',').map(Number)]; return p[0] - q[0] || p[1] - q[1]; });
  return { w: Math.max(...xs, 0) - x0 + 1, h: Math.max(...ys, 0) - y0 + 1, cells: new Map([...cells].map(([k, v]) => { const [x, y] = k.split(',').map(Number); return [`${x - x0},${y - y0}`, v]; })), placed: placed.map((p) => ({ ...p, x: p.x - x0, y: p.y - y0, n: starts.indexOf(`${p.y - y0},${p.x - x0}`) + 1 })).sort((a, b) => a.n - b.n), left: wait.map((w) => w.word) };
}
/** The best of a number of tries: the most words, then the smallest square. */
export function crosswordOf(clues: readonly Clue[], dice: Dice = Math.random, tries = 40): Crossword | null {
  let best: Crossword | null = null;
  for (let i = 0; i < tries && clues.length; i++) {
    const c = laid(clues, dice);
    if (!best || c.placed.length > best.placed.length || (c.placed.length === best.placed.length && Math.max(c.w, c.h) < Math.max(best.w, best.h))) best = c;
  }
  return best;
}
