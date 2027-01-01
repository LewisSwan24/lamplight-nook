import { fill, locale, strings } from './i18n';
import { meanOf, type MarkBook } from './marks';
import { safe } from './practice';

/** A slip for each to cut off and take home: their own marks and mean, and nothing of anybody else, no place in the class either. */
export function slipPage(b: MarkBook): string {
  const M = strings.ui.marks;
  const slips = b.who.map((who, i) => {
    const mean = b.tests.length > 1 ? meanOf(b.tests.map((t) => t.got[i])) : null;
    return `<section><h2>${safe(who)}</h2><p>${safe(b.name)} \u00B7 ${safe(fill(M.slipFull, { full: String(b.full) }))}</p><table>${b.tests.map((t) => `<tr><th>${safe(t.name)}</th><td>${t.got[i] ?? safe(M.absent)}</td></tr>`).join('')}${mean === null ? '' : `<tr class="m"><th>${safe(M.mean)}</th><td>${mean}</td></tr>`}</table><p class="s">${safe(M.slipSign)}</p></section>`;
  });
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(b.name)}</title><style>@page { size: A4; margin: 10mm; } body { margin: 0; color: #1d1813; font: 10pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } main { display: grid; grid-template-columns: 1fr 1fr; padding: 0 .4mm .4mm 0; } section { box-sizing: border-box; padding: 5mm 6mm; border: .2mm dashed #8a7a66; margin: 0 -.2mm -.2mm 0; break-inside: avoid; } h2 { margin: 0; font-size: 13pt; } p { margin: 0 0 2mm; color: #5d5246; } table { width: 100%; border-collapse: collapse; } th { text-align: left; font-weight: normal; } td { text-align: right; font-weight: bold; } th, td { padding: .6mm 0; border-bottom: .1mm solid #d5cbbd; overflow-wrap: anywhere; } .m th { font-weight: bold; } .s { margin: 5mm 0 0; }</style><main>${slips.join('')}</main></html>`;
}
