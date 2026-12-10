import type { Photo } from './album';
import { crews, type Staffer } from './crew';
import { YEAR_TELLERS, type YearDays } from './mainstory';
import type { CommissionMemo } from './types';

/**
 * The year's review (plan-2.0.md J24). Once the twelve chapters of the year's story are told, the town's record ends
 * with a page on that year, from the first chapter's day to the twelfth's: how many works were made, who on the staff
 * was on the most (Wick is on all of them, so the most of the others), the one that took longest, and each month's
 * count with its first picture from the album. It can be saved as one web page with everything inside it.
 */
export const yearDone = (year: YearDays) => year.length >= YEAR_TELLERS.length;

export type ReviewMonth = { month: string; done: number; photo: Photo | null };
export type YearReview = {
  from: string;
  to: string;
  done: number;
  top: { who: Staffer; n: number };
  longest: { title: string; minutes: number } | null;
  months: ReviewMonth[];
};

/** The twelve months from `from`'s, as YYYY-MM. */
function monthsFrom(from: string): string[] {
  const [y, m] = from.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const at = new Date(y, m - 1 + i, 1);
    return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}`;
  });
}

export function yearReview(memos: CommissionMemo[], year: YearDays, album: Photo[]): YearReview | null {
  if (!yearDone(year)) return null;
  const from = year[0].day;
  const to = year[YEAR_TELLERS.length - 1].day;
  const made = crews(memos.filter((m) => m.date >= from && m.date <= to));
  const by = new Map<Staffer, number>();
  for (const { crew } of made) for (const s of crew) if (s !== 'adeng') by.set(s, (by.get(s) ?? 0) + 1);
  const best = [...by].sort((a, b) => b[1] - a[1])[0];
  const timed = made.map(({ memo }) => ({ title: memo.title, seconds: (memo.rounds ?? []).reduce((s, r) => s + r.seconds, 0) })).filter((t) => t.seconds > 0);
  const long = timed.sort((a, b) => b.seconds - a.seconds)[0];
  const photos = [...album].sort((a, b) => a.day.localeCompare(b.day));
  return {
    from, to,
    done: made.length,
    top: best ? { who: best[0], n: best[1] } : { who: 'adeng', n: made.length },
    longest: long ? { title: long.title, minutes: Math.round(long.seconds / 60) } : null,
    months: monthsFrom(from).map((month) => ({
      month,
      done: made.filter(({ memo }) => memo.date.startsWith(`${month}-`)).length,
      photo: photos.find((p) => p.day.startsWith(`${month}-`)) ?? null,
    })),
  };
}

/** The review's words (locales ui.chronicle.review). */
export type ReviewWords = { title: string; done: string; top: string; longest: string; nothing: string; span: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const put = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => esc(String(v[k] ?? '')));

/**
 * The review as one web page to keep: its own styles, the pictures inside it as data, nothing fetched. `how` names the
 * shop, the staff, months and days as the reader says them, and gives each picture by its id.
 */
export function reviewPage(r: YearReview, w: ReviewWords, how: { name: string; staff: (who: Staffer) => string; month: (m: string) => string; day: (d: string) => string; photos: Record<string, string> }): string {
  const most = Math.max(1, ...r.months.map((m) => m.done));
  const months = r.months.map((m) => {
    const src = m.photo ? how.photos[m.photo.id] : undefined;
    return `<div class="month"><span class="label">${esc(how.month(m.month))}</span><span class="bar"><i style="width:${Math.round((m.done / most) * 100)}%"></i></span><span class="n">${m.done}</span>${src ? `<img src="${esc(src)}" alt="">` : '<span class="nophoto"></span>'}</div>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(how.name)} · ${esc(w.title)}</title>
<style>
body { margin: 0; background: #efe6d2; color: #3a2f28; font: 16px/1.6 Georgia, 'Noto Serif SC', 'Songti SC', serif; }
main { max-width: 760px; margin: 40px auto; padding: 32px 40px; background: #fbf6ea; border: 1px solid #d8c8a8; border-radius: 4px; }
h1 { margin: 0 0 4px; font-size: 28px; } .span { color: #7a6a58; margin: 0 0 24px; }
.facts p { margin: 6px 0; font-size: 18px; }
.months { margin-top: 28px; display: grid; gap: 10px; }
.month { display: grid; grid-template-columns: 90px 1fr 32px 128px; align-items: center; gap: 12px; }
.bar { height: 12px; background: #eadfc6; border-radius: 6px; overflow: hidden; } .bar i { display: block; height: 100%; background: #b0703c; }
.n { text-align: right; font-variant-numeric: tabular-nums; }
.month img, .nophoto { width: 128px; height: 72px; border-radius: 2px; image-rendering: pixelated; }
.nophoto { background: #eadfc6; display: block; }
</style></head>
<body><main>
<h1>${esc(how.name)} · ${esc(w.title)}</h1>
<p class="span">${put(w.span, { from: how.day(r.from), to: how.day(r.to) })}</p>
<div class="facts">
<p>${r.done ? put(w.done, { n: r.done }) : esc(w.nothing)}</p>
${r.done ? `<p>${put(w.top, { who: how.staff(r.top.who), n: r.top.n })}</p>` : ''}
${r.longest ? `<p>${put(w.longest, { title: r.longest.title, minutes: r.longest.minutes })}</p>` : ''}
</div>
<div class="months">
${months}
</div>
</main></body></html>
`;
}
