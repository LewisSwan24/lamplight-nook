/** Paper to write on (plan-2.1.md K362): lines, squares, dots, squares for Chinese letters, staves, a page for notes, a week. Pure. */
export const RULED = ['lines', 'grid', 'dots', 'tian', 'mi', 'staves', 'notes', 'week', 'letter'] as const;
export type Ruled = (typeof RULED)[number];
export type RuledJob = { kind: Ruled; size: 'A4' | 'A5'; /** Between the lines, in millimetres. */ gap: number; colour: string; pages: number; heading: string };
const SHEET = { A4: { w: 210, h: 297 }, A5: { w: 148, h: 210 } } as const;
/** The room between the lines each kind begins with, the least and the most of it. */
export const GAPS: Record<Ruled, [number, number, number]> = { lines: [8, 5, 15], grid: [5, 3, 15], dots: [5, 3, 15], tian: [15, 10, 30], mi: [18, 10, 40], staves: [2, 1.5, 4], notes: [8, 6, 12], week: [8, 6, 12], letter: [10, 7, 16] };
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const r = (n: number) => Math.round(n * 100) / 100;

export function ruledSvg(job: RuledJob, days: readonly string[]): string {
  const { w, h } = SHEET[job.size];
  const m = job.size === 'A4' ? 15 : 11;
  const [least, most] = [GAPS[job.kind][1], GAPS[job.kind][2]];
  const gap = Math.min(most, Math.max(least, job.gap || GAPS[job.kind][0]));
  const top = m + (job.heading ? 11 : 0);
  const [left, right, bottom] = [m, w - m, h - m];
  const out: string[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number, width = 0.2, dash = '') => out.push(`<path d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  const words = (t: string, x: number, y: number, size: number, anchor = 'start') => out.push(`<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" stroke="none" fill="${job.colour}">${safe(t)}</text>`);
  if (job.heading) words(job.heading, w / 2, m + 5, 6, 'middle');
  const rules = (x1: number, x2: number, y1: number, y2: number) => { for (let y = y1 + gap; y <= y2 + 0.01; y += gap) line(x1, y, x2, y); };
  if (job.kind === 'lines') rules(left, right, top, bottom);
  else if (job.kind === 'letter') {
    out.push(`<rect x="${left}" y="${top}" width="${r(right - left)}" height="${r(bottom - top)}" stroke-width=".7"/><rect x="${left + 1.6}" y="${top + 1.6}" width="${r(right - left - 3.2)}" height="${r(bottom - top - 3.2)}" stroke-width=".2"/>`);
    rules(left + 7, right - 7, top + 6, bottom - 7);
  } else if (job.kind === 'grid') {
    const [nx, ny] = [Math.floor((right - left) / gap), Math.floor((bottom - top) / gap)];
    const x0 = (w - nx * gap) / 2;
    for (let i = 0; i <= nx; i++) line(x0 + i * gap, top, x0 + i * gap, top + ny * gap, i % 5 ? 0.15 : 0.28);
    for (let i = 0; i <= ny; i++) line(x0, top + i * gap, x0 + nx * gap, top + i * gap, i % 5 ? 0.15 : 0.28);
  } else if (job.kind === 'dots') {
    const [nx, ny] = [Math.floor((right - left) / gap), Math.floor((bottom - top) / gap)];
    const x0 = (w - nx * gap) / 2;
    // A round-ended stroke of no length is a dot, and a dashed line of them is a whole row at once.
    for (let i = 0; i <= ny; i++) out.push(`<path d="M${r(x0)} ${r(top + i * gap)}h${r(nx * gap + 0.01)}" stroke-width=".5" stroke-linecap="round" stroke-dasharray="0 ${gap}"/>`);
  } else if (job.kind === 'tian' || job.kind === 'mi') {
    const [nx, ny] = [Math.floor((right - left) / gap), Math.floor((bottom - top) / gap)];
    const x0 = (w - nx * gap) / 2;
    const y0 = top + (bottom - top - ny * gap) / 2;
    for (let i = 0; i <= nx; i++) line(x0 + i * gap, y0, x0 + i * gap, y0 + ny * gap, 0.35);
    for (let i = 0; i <= ny; i++) line(x0, y0 + i * gap, x0 + nx * gap, y0 + i * gap, 0.35);
    for (let i = 0; i < nx; i++) line(x0 + (i + 0.5) * gap, y0, x0 + (i + 0.5) * gap, y0 + ny * gap, 0.15, '1 1');
    for (let i = 0; i < ny; i++) line(x0, y0 + (i + 0.5) * gap, x0 + nx * gap, y0 + (i + 0.5) * gap, 0.15, '1 1');
    if (job.kind === 'mi') for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [x0 + i * gap, y0 + j * gap];
      out.push(`<path d="M${r(x)} ${r(y)}l${r(gap)} ${r(gap)}M${r(x + gap)} ${r(y)}l${r(-gap)} ${r(gap)}" stroke-width=".12" stroke-dasharray="1 1"/>`);
    }
  } else if (job.kind === 'staves') {
    for (let y = top + 6; y + gap * 4 <= bottom; y += gap * 4 + Math.max(9, gap * 6)) {
      for (let i = 0; i < 5; i++) line(left, y + i * gap, right, y + i * gap, 0.18);
      line(left, y, left, y + gap * 4, 0.3);
      line(right, y, right, y + gap * 4, 0.3);
    }
  } else if (job.kind === 'notes') {
    // A column for a word or a question on the left, and room at the foot to say it all in short.
    const [side, foot] = [left + (right - left) * 0.28, bottom - (bottom - top) * 0.18];
    rules(side + 4, right, top, foot - 2);
    line(side, top, side, foot, 0.5);
    line(left, foot, right, foot, 0.5);
    line(left, top, right, top, 0.5);
  } else {
    // A week on a page: seven boxes and one to spare, two to a row.
    const [bw, bh] = [(right - left) / 2, (bottom - top) / 4];
    for (let i = 0; i < 8; i++) {
      const [x, y] = [left + (i % 2) * bw, top + Math.floor(i / 2) * bh];
      out.push(`<rect x="${r(x)}" y="${r(y)}" width="${r(bw)}" height="${r(bh)}" stroke-width=".4"/>`);
      words(days[i] ?? '', x + 2.5, y + 5.5, 4);
      for (let l = y + 8 + gap; l < y + bh - 2; l += gap) line(x + 2.5, l, x + bw - 2.5, l, 0.12);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="${job.colour}" font-family="KaiTi, STKaiti, Georgia, serif">${out.join('')}</svg>`;
}
export function ruledPage(job: RuledJob, days: readonly string[], title: string, lang: string): string {
  const { w, h } = SHEET[job.size];
  const one = ruledSvg(job, days);
  return `<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><title>${safe(title)}</title><style>@page { size: ${w}mm ${h}mm; margin: 0; } html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; } svg { display: block; width: ${w}mm; height: ${h - 0.2}mm; break-after: page; } svg:last-of-type { break-after: auto; }</style>${one.repeat(job.pages)}</html>`;
}
