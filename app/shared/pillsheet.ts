import { dateFormat, fill, locale, strings } from './i18n';
import { goesOn, type Pill } from './pills';
import { safe } from './practice';

/** A week of it to hang on the fridge, in letters that can be read from a step away: a sheet for each person, a box for each time of each day.
 * A day after the last one of a medicine has no box. Nothing of what was taken before is on it. */
export function pillSheet(all: readonly Pill[], today: string): string {
  const P = strings.ui.pills;
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
  const name = (day: string, how: Intl.DateTimeFormatOptions) => safe(dateFormat({ ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`)));
  const now = all.filter((p) => goesOn(p, today));
  const sheets = [...new Set(now.map((p) => p.who ?? ''))].map((who) => {
    const rows = now.filter((p) => (p.who ?? '') === who).flatMap((p) => p.at.map((at) => ({ p, at }))).sort((a, b) => a.at.localeCompare(b.at));
    return `<section><h1>${safe(who ? fill(P.sheetOf, { who }) : P.sheet)}</h1><table><thead><tr><th>${safe(P.sheetAt)}</th><th>${safe(P.sheetWhat)}</th>${days.map((d) => `<th class="d">${name(d, { weekday: 'short' })}<br>${Number(d.slice(5, 7))}/${Number(d.slice(8))}</th>`).join('')}</tr></thead><tbody>${rows.map(({ p, at }, i) => {
      const same = rows.filter((r) => r.at === at).length;
      return `<tr>${i && rows[i - 1].at === at ? '' : `<th class="t" rowspan="${same}">${at}</th>`}<td><b>${safe(p.name)}</b>${p.dose ? `<br>${safe(p.dose)}` : ''}</td>${days.map((d) => `<td class="d">${goesOn(p, d) ? '<i></i>' : ''}</td>`).join('')}</tr>`;
    }).join('')}</tbody></table><p>${safe(P.notDoctor)}</p></section>`;
  });
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(P.sheet)}</title><style>@page { size: A4 landscape; margin: 12mm; } body { margin: 0; color: #1d1813; font: 14pt/1.35 "Microsoft YaHei", "Segoe UI", sans-serif; } section + section { break-before: page; } h1 { margin: 0 0 4mm; font-size: 22pt; } table { width: 100%; border-collapse: collapse; } thead { display: table-header-group; } th, td { border: .3mm solid #8a7a66; padding: 2mm; text-align: left; } tr { break-inside: avoid; } .t { font-size: 17pt; white-space: nowrap; } .d { width: 15mm; text-align: center; font-size: 11pt; } td b { font-size: 16pt; } i { display: inline-block; width: 7mm; height: 7mm; border: .5mm solid #1d1813; border-radius: 1mm; } p { margin: 4mm 0 0; font-size: 10.5pt; color: #5d5246; }</style>${sheets.join('')}</html>`;
}
