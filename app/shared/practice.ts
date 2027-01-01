/** Paper to practise writing on (plan-2.1.md K176): squares for Chinese, lines for letters, with what to copy printed pale. Pure: a page as HTML. */
export const GRIDS = ['tian', 'mi', 'plain', 'four', 'ruled'] as const;
export type Grid = (typeof GRIDS)[number];
export const CELL_MM = [12, 15, 20] as const;
export type Sheet = { grid: Grid; mm: number; text: string; /** A row to each character, or the text run on. */ rows: boolean; /** How many pale ones after the first, when a row to each. */ trace: number; pages: number };
export const PRACTICE_CHARS = 600;
const [WIDE, HIGH] = [180, 262];
export const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** One square, its guide lines dashed. */
const cell = (grid: Grid, mm: number, char: string, pale: boolean) => {
  const m = mm / 2;
  const dash = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" class="g"/>`;
  const lines = grid === 'plain' ? '' : dash(m, 0, m, mm) + dash(0, m, mm, m) + (grid === 'mi' ? dash(0, 0, mm, mm) + dash(mm, 0, 0, mm) : '');
  return `<svg width="${mm}mm" height="${mm}mm" viewBox="0 0 ${mm} ${mm}"><rect x=".1" y=".1" width="${mm - 0.2}" height="${mm - 0.2}" class="b"/>${lines}${char.trim() ? `<text x="${m}" y="${mm * 0.81}" font-size="${mm * 0.82}" class="${pale ? 'p' : 'k'}">${safe(char)}</text>` : ''}</svg>`;
};
/** The lines letters stand on: four of them, or one. */
const ruled = (grid: Grid, mm: number, text: string, pale: boolean) => {
  const third = mm / 3;
  const at = grid === 'four' ? [0.2, third, third * 2, mm - 0.2] : [mm - 0.2];
  return `<svg width="${WIDE}mm" height="${mm}mm" viewBox="0 0 ${WIDE} ${mm}">${at.map((y, i) => `<path d="M0 ${y}H${WIDE}" class="${grid === 'four' && (i === 1 || i === 2) ? 'g' : 'b'}"/>`).join('')}${text ? `<text x="2" y="${grid === 'four' ? third * 2 : mm * 0.78}" font-size="${grid === 'four' ? third * 1.95 : mm * 0.6}" class="l ${pale ? 'p' : 'k'}">${safe(text)}</text>` : ''}</svg>`;
};

export function practicePage(s: Sheet, title: string, lang: string): string {
  const chars = [...s.text.replace(/\s+/g, s.grid === 'four' || s.grid === 'ruled' ? ' ' : '')].slice(0, PRACTICE_CHARS);
  const letters = s.grid === 'four' || s.grid === 'ruled';
  const across = Math.floor(WIDE / s.mm);
  const gap = letters ? 4 : 2;
  const down = Math.floor((HIGH + gap) / (s.mm + gap));
  const rows: string[] = [];
  if (letters) {
    // Broken at spaces, about as many letters as the line holds; each line once to look at and once pale to go over.
    const most = Math.floor(WIDE / ((s.grid === 'four' ? (s.mm / 3) * 1.95 : s.mm * 0.6) * 0.56));
    const lines: string[] = [];
    for (const w of chars.join('').split(' ').filter(Boolean)) { const last = lines[lines.length - 1]; if (last !== undefined && last.length + 1 + w.length <= most) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w.slice(0, most)); }
    for (const l of lines) { rows.push(ruled(s.grid, s.mm, l, false)); if (s.trace) rows.push(ruled(s.grid, s.mm, l, true)); if (s.rows) rows.push(ruled(s.grid, s.mm, '', false)); }
  } else if (s.rows) for (const c of chars) rows.push(Array.from({ length: across }, (_, i) => cell(s.grid, s.mm, i <= s.trace ? c : '', i > 0)).join(''));
  else for (let i = 0; i < chars.length; i += across) rows.push(Array.from({ length: across }, (_, j) => cell(s.grid, s.mm, chars[i + j] ?? '', true)).join(''));
  const pages = Math.max(1, Math.ceil(rows.length / down), rows.length ? 1 : s.pages);
  while (rows.length < pages * down) rows.push(letters ? ruled(s.grid, s.mm, '', false) : Array.from({ length: across }, () => cell(s.grid, s.mm, '', false)).join(''));
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${safe(title)}</title><style>
@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; } body { margin: 0; }
section { break-after: page; } section:last-child { break-after: auto; }
div { width: ${WIDE}mm; height: ${s.mm}mm; margin: 0 auto ${gap}mm; white-space: nowrap; font-size: 0; } div:last-child { margin-bottom: 0; }
svg { display: inline-block; } .b { fill: none; stroke: #5f8f6a; stroke-width: .25; } .g { fill: none; stroke: #9cc2a4; stroke-width: .15; stroke-dasharray: 1 .8; }
text { font-family: KaiTi, STKaiti, 'Kaiti SC', serif; text-anchor: middle; } .l { font-family: 'Comic Sans MS', 'Segoe Print', sans-serif; text-anchor: start; }
.k { fill: #222; } .p { fill: #c9c9c9; }
</style>${Array.from({ length: pages }, (_, p) => `<section>${rows.slice(p * down, (p + 1) * down).map((r) => `<div>${r}</div>`).join('')}</section>`).join('')}</html>`;
}
