import { sumInFull } from './claim';
import { money } from './echo';
import { dateFormat, fill, locale, strings } from './i18n';
import { lineSum, sumOf, toPay, type Giver, type Receipt } from './receipts';

/** Receipts and quotes as they are printed, half a sheet each (D8). Pure. */
const R = strings.ui.receipts;
export const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const dayName = (day: string) => dateFormat({ year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
export const howMany = (l: { n: number; unit?: string }) => [l.n, l.unit].filter(Boolean).join(' ');
const LOOK = '@page { size: A5 landscape; margin: 12mm; } body { margin: 0; color: #1d1813; font: 10.5pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0; font-size: 18pt; text-align: center; letter-spacing: .2em; } .top { display: flex; justify-content: space-between; margin: 3mm 0; } table { width: 100%; border-collapse: collapse; } th, td { padding: 1.4mm 2mm; border: .2mm solid #8a7a66; text-align: left; } td.n, th.n { text-align: right; white-space: nowrap; } tr { break-inside: avoid; } .foot { margin-top: 3mm; text-align: right; } .foot b { margin-left: 5mm; font-size: 12pt; } .end { display: flex; justify-content: space-between; margin-top: 7mm; } section + section { break-before: page; }';
function one(r: Omit<Receipt, 'id'>, g: Giver): string {
  const zh = locale().startsWith('zh');
  const foot = [[R.sum, money(sumOf(r))], ...(r.paid ? [[R.paid, money(r.paid)]] : []), ...(r.paid !== undefined ? [[R.left, money(toPay(r))]] : [])];
  return `<section><h1>${safe(r.quote ? R.quote : R.receipt)}</h1><div class="top"><span>${safe(r.to ? fill(R.toWhom, { name: r.to }) : '')}</span><span>${safe(dayName(r.day))}</span><span>${safe(r.no ? fill(R.no, { no: r.no }) : '')}</span></div>
<table><tr><th>${safe(R.what)}</th><th class="n">${safe(R.many)}</th><th class="n">${safe(R.each)}</th><th class="n">${safe(R.sum)}</th></tr>${r.lines.map((l) => `<tr><td>${safe(l.what)}</td><td class="n">${safe(howMany(l))}</td><td class="n">${money(l.each)}</td><td class="n">${money(lineSum(l))}</td></tr>`).join('')}${r.off ? `<tr><td colspan="3">${safe(R.off)}</td><td class="n">-${money(r.off)}</td></tr>` : ''}</table>
<div class="foot">${foot.map(([a, b]) => `${safe(a)}<b>${b}</b>`).join(' ')}${zh ? `<div>${safe(R.inFull)}${sumInFull(sumOf(r))}</div>` : ''}</div>${r.note ? `<p>${safe(r.note)}</p>` : ''}
<div class="end"><span>${safe([g.name, g.tel].filter(Boolean).join('  '))}</span><span>${safe(r.quote ? '' : R.sign)}</span></div>${g.note ? `<p>${safe(g.note)}</p>` : ''}</section>`;
}
export const receiptsPage = (all: readonly Omit<Receipt, 'id'>[], g: Giver, title: string = R.receipt): string =>
  `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(title)}</title><style>${LOOK}</style>${all.map((r) => one(r, g)).join('\n')}</html>`;
