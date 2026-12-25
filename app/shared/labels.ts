import qrcode from 'qrcode-generator';
/**
 * A list printed on sheets of labels (plan-2.1.md K325): addresses, name tags, jam jars, place cards that fold and stand. Sizes in
 * millimetres on A4. Pure.
 */
export type LabelSheet = { id: LabelKind; cols: number; rows: number; w: number; h: number; left: number; top: number; gapX: number; gapY: number; /** Folded in the middle, the words on both sides. */ stands?: true };
export const LABEL_KINDS = ['address', 'parcel', 'small', 'jar', 'badge', 'card', 'place'] as const;
export type LabelKind = (typeof LABEL_KINDS)[number];
export const LABELS: Record<LabelKind, LabelSheet> = {
  address: { id: 'address', cols: 3, rows: 8, w: 70, h: 37, left: 0, top: 0.5, gapX: 0, gapY: 0 },
  parcel: { id: 'parcel', cols: 2, rows: 7, w: 99.1, h: 38.1, left: 4.65, top: 15.15, gapX: 2.5, gapY: 0 },
  small: { id: 'small', cols: 5, rows: 13, w: 38.1, h: 21.2, left: 4.75, top: 10.7, gapX: 2.5, gapY: 0 },
  jar: { id: 'jar', cols: 3, rows: 4, w: 60, h: 60, left: 9, top: 16.5, gapX: 6, gapY: 8 },
  badge: { id: 'badge', cols: 2, rows: 5, w: 90, h: 54, left: 15, top: 13.5, gapX: 0, gapY: 0 },
  card: { id: 'card', cols: 2, rows: 2, w: 105, h: 148.5, left: 0, top: 0, gapX: 0, gapY: 0 },
  place: { id: 'place', cols: 2, rows: 3, w: 100, h: 90, left: 5, top: 13.5, gapX: 0, gapY: 0, stands: true },
};
export type LabelJob = { /** The heading of the column that goes on as a code to scan (plan-2.1.md K354). */ code?: string; kind: LabelKind; /** What goes on each, with {heading} where a column goes. */ text: string; rows: readonly (readonly string[])[]; /** Places at the front already used up. */ skip: number; lines: boolean; centre: boolean; size: number; copies: number };
export const LABELS_MOST = 1000;
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** One label's words: each {heading} as its cell says, and a line that comes out empty left away. */
export function labelText(text: string, heads: readonly string[], row: readonly string[]): string {
  return text.split('\n').flatMap((l) => {
    let holes = 0;
    let filled = 0;
    const out = l.replace(/\{([^{}]+)\}/g, (whole, name: string) => {
      const i = heads.findIndex((h) => h.trim() === name.trim());
      if (i < 0) return whole;
      holes++;
      const v = (row[i] ?? '').trim();
      if (v) filled++;
      return v;
    });
    return holes && !filled ? [] : [out.trim()];
  }).join('\n').trim();
}
/** What to start from: a line for each of the first columns. */
export const plainText = (heads: readonly string[]): string => heads.filter((h) => h.trim()).slice(0, 4).map((h) => `{${h.trim()}}`).join('\n');

/** Before what goes into the code, on a line of its own at the end. */
const CODE = '\u0001';
/** How wide the code is on such a label, in millimetres. */
export const codeSize = (kind: LabelKind): number => { const s = LABELS[kind]; return Math.round(Math.min((s.stands ? s.h / 2 : s.h) - 6, s.w * 0.4)); };
const codes = new Map<string, string>();
function codeOf(text: string): string {
  const had = codes.get(text);
  if (had) return had;
  const qr = qrcode(0, 'M');
  qr.addData(String.fromCharCode(...new TextEncoder().encode(text)));
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const svg = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
  codes.set(text, svg);
  return svg;
}
export const wordsOnly = (texts: readonly string[]): string[] => texts.map((t) => t.split(CODE)[0].trimEnd());

export function labelTexts(job: LabelJob): string[] {
  const [heads, ...rows] = job.rows;
  const at = job.code ? (heads ?? []).findIndex((h) => h.trim() === job.code) : -1;
  // A cell longer than a code can take goes without one.
  const coded = (r: readonly string[]) => { const v = at < 0 ? '' : (r[at] ?? '').trim(); return v && new TextEncoder().encode(v).length <= 800 ? `\n${CODE}${v}` : ''; };
  return (heads ? rows : []).map((r) => labelText(job.text, heads, r) + coded(r)).filter(Boolean).flatMap((t) => Array<string>(job.copies).fill(t)).slice(0, LABELS_MOST);
}
/** The sheets as a page to print; `only` for the look at the first of them. */
export function labelPage(job: LabelJob, title: string, lang: string, only = Infinity): string {
  const s = LABELS[job.kind];
  const each = s.cols * s.rows;
  const all: (string | null)[] = [...Array<null>(Math.min(each - 1, job.skip)).fill(null), ...labelTexts(job)];
  const sheets = Array.from({ length: Math.min(only, Math.ceil(all.length / each)) }, (_, p) => all.slice(p * each, (p + 1) * each));
  const code = codeSize(job.kind);
  const words = (whole: string) => { const [t, v] = whole.split(CODE); return t.trimEnd().split('\n').map((l, i) => `<div${i ? '' : ' class="first"'}>${safe(l) || '&nbsp;'}</div>`).join('') + (v ? `<div class="code">${codeOf(v)}</div>` : ''); };
  const label = (t: string | null, i: number) => {
    if (t === null) return '';
    const at = `left:${s.left + (i % s.cols) * (s.w + s.gapX)}mm;top:${s.top + Math.floor(i / s.cols) * (s.h + s.gapY)}mm`;
    return `<div class="label" style="${at}">${s.stands ? `<div class="half back">${words(t)}</div><div class="half">${words(t)}</div>` : `<div class="half">${words(t)}</div>`}</div>`;
  };
  return `<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><title>${safe(title)}</title><style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Microsoft YaHei", "Noto Sans SC", "Segoe UI", sans-serif; color: #111; }
.sheet { position: relative; width: 210mm; height: 296.9mm; overflow: hidden; break-after: page; }
.sheet:last-child { break-after: auto; }
.label { position: absolute; width: ${s.w}mm; height: ${s.h}mm; overflow: hidden; ${job.lines ? 'outline: 0.2mm dashed #999; outline-offset: -0.1mm;' : ''} }
.half { height: ${s.stands ? 50 : 100}%; padding: ${Math.min(5, s.h / 9)}mm; display: flex; flex-direction: column; justify-content: center; overflow: hidden; font-size: ${job.size}pt; line-height: 1.35; ${job.centre || s.stands ? 'text-align: center;' : ''} }
.back { transform: rotate(180deg); ${job.lines ? 'border-top: 0.2mm dotted #bbb;' : ''} }
.first { font-weight: 600; }
${job.code ? `.half { position: relative; padding-right: ${code + 4}mm; } .code { position: absolute; right: 3mm; top: 50%; width: ${code}mm; height: ${code}mm; transform: translateY(-50%); } .code svg { display: block; width: 100%; height: 100%; }` : ''}
.half div { overflow-wrap: anywhere; }
</style>${sheets.map((list) => `<div class="sheet">${list.map(label).join('')}</div>`).join('')}</html>`;
}
/** Letters that fit what is on the label: smaller for a small one, or one with a lot on it. */
export function fitSize(kind: LabelKind, texts: readonly string[], less = 0): number {
  const s = LABELS[kind];
  const h = s.stands ? s.h / 2 : s.h;
  const pad = Math.min(5, s.h / 9) * 2;
  // A Chinese letter is as wide as it is high, any other about half of that; a point is 0.353 mm.
  const wide = (l: string) => [...l].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.55), 0);
  for (let pt = 28; pt > 6; pt--) {
    const mm = pt * 0.353;
    if (texts.every((t) => t.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil((wide(l) * mm) / (s.w - pad - less))), 0) * mm * 1.35 <= h - pad)) return pt;
  }
  return 6;
}
