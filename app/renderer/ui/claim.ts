import { CLAIM_CHARS, CLAIM_ROWS, claimSum, emptyClaim, readClaim, sumInFull, type Claim } from '../../shared/claim';
import { fill, locale, strings } from '../../shared/i18n';
import { isIn } from '../../shared/purse';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { intoPurse } from './intopurse';
import { money } from './purse';

const C = strings.ui.claim;
const PICTURES = 40;
/** The receipts, by their row, while the app is open: they are not kept. */
let receipts = new Map<number, string>();

async function pictureOf(f: File): Promise<string | null> {
  const b = await createImageBitmap(f).catch(() => null);
  if (!b) return null;
  const k = Math.min(1, 1400 / Math.max(b.width, b.height));
  const c = el('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }) as HTMLCanvasElement;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  return c.toDataURL('image/jpeg', 0.86);
}
function page(c: Claim, today: string): string {
  const sum = claimSum(c);
  const behind = c.rows.flatMap((r, i) => (receipts.has(i) ? [{ n: i + 1, r, src: receipts.get(i)! }] : []));
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(c.title || C.title)}</title><style>@page { size: A4; margin: 15mm; } body { margin: 0; color: #1d1813; font: 10.5pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 4mm; font-size: 18pt; text-align: center; } .top { display: flex; justify-content: space-between; margin-bottom: 3mm; } table { width: 100%; border-collapse: collapse; } td, th { border: .25mm solid #6a5648; padding: 1.8mm 2.5mm; text-align: left; } th { background: #f3ecdf; font-weight: 600; } .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } tr { break-inside: avoid; } .sign { display: flex; gap: 12mm; margin-top: 12mm; } .sign span { flex: 1; border-bottom: .25mm solid #6a5648; padding-bottom: 1mm; } .r { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; break-before: page; } figure { margin: 0; break-inside: avoid; } figure img { display: block; max-width: 100%; max-height: 112mm; margin: 0 auto; border: .2mm solid #cbbda6; } figcaption { text-align: center; font-size: 9pt; padding-top: 1mm; }</style><h1>${safe(c.title || C.title)}</h1><div class="top"><span>${safe(C.who)}: ${safe(c.who)}</span><span>${safe(C.made)}: ${today}</span></div><table><tr><th>${safe(C.no)}</th><th>${safe(C.day)}</th><th>${safe(C.what)}</th><th class="n">${safe(C.sum)}</th><th>${safe(C.receipt)}</th></tr>${c.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${safe(r.day)}</td><td>${safe(r.what)}</td><td class="n">${money(r.sum)}</td><td>${receipts.has(i) ? safe(fill(C.no1, { n: String(i + 1) })) : ''}</td></tr>`).join('')}<tr><th colspan="3">${safe(C.total)}${locale() === 'zh-CN' ? ` ${sumInFull(sum)}` : ''}</th><th class="n">${money(sum)}</th><th></th></tr></table><div class="sign">${C.signs.map((s) => `<span>${safe(s)}</span>`).join('')}</div>${behind.length ? `<div class="r">${behind.map((b) => `<figure><img src="${b.src}" alt=""><figcaption>${safe(fill(C.no1, { n: String(b.n) }))} ${safe(b.r.what)} ${money(b.r.sum)}</figcaption></figure>`).join('')}</div>` : ''}</html>`;
}

/** What was spent for somebody else, added up to be paid back (plan-2.1.md K385). */
export async function showClaim(api: LamplightApi, today: string) {
  let c = (await api.desk()).claim;
  if (!c.rows.length) receipts = new Map();
  const said = el('p.hint', { role: 'status' }, C.about);
  const list = el('ol.claim-rows');
  const total = el('p');
  const keep = async () => { const desk = await api.changeDesk({ do: 'keepClaim', claim: c }); if (desk) c = desk.claim; };
  const draw = () => {
    list.replaceChildren(...c.rows.map((r, i) => {
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', hidden: true, onchange: async () => {
        const f = file.files?.[0];
        const src = f && await pictureOf(f);
        if (!src) return void (said.textContent = strings.ui.picture.cannot);
        receipts.set(i, src);
        draw();
      } }) as HTMLInputElement;
      const src = receipts.get(i);
      return el('li', {}, el('span.hint', {}, r.day), el('span.claim-what', {}, r.what), el('b', {}, money(r.sum)), file, src ? el('img', { src, alt: fill(C.no1, { n: String(i + 1) }) }) : null,
        el('button.link', { type: 'button', 'aria-label': `${r.what} ${src ? C.dropPicture : C.addPicture}`, onclick: () => { if (src) { receipts.delete(i); draw(); } else if (receipts.size < PICTURES) file.click(); } }, src ? C.dropPicture : C.addPicture),
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: r.what }), onclick: async () => {
          receipts = new Map([...receipts].flatMap(([k, v]) => (k === i ? [] : [[k > i ? k - 1 : k, v] as const])));
          c = { ...c, rows: c.rows.filter((_, j) => j !== i) };
          await keep();
          draw();
        } }, '\u00D7'));
    }));
    const sum = claimSum(c);
    total.textContent = sum ? `${C.total} ${money(sum)}${locale() === 'zh-CN' ? `\u3000${sumInFull(sum)}` : ''}` : '';
    save.disabled = !sum;
  };
  const text = (label: string, key: 'title' | 'who') => el('input', { type: 'text', maxlength: CLAIM_CHARS, value: c[key], placeholder: label, 'aria-label': label, onchange: (e: Event) => { c = { ...c, [key]: (e.target as HTMLInputElement).value }; void keep(); } });
  const day = el('input', { type: 'date', value: today, 'aria-label': C.day }) as HTMLInputElement;
  const what = el('input', { type: 'text', maxlength: CLAIM_CHARS, required: true, placeholder: C.whatHint, 'aria-label': C.what }) as HTMLInputElement;
  const sum = el('input.gauge-num', { type: 'number', min: 0.01, step: '0.01', required: true, placeholder: C.sum, 'aria-label': C.sum }) as HTMLInputElement;
  const form = el('form.plan-form', {}, day, what, sum, el('button', { type: 'submit' }, strings.ui.things.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const next = readClaim({ ...c, rows: [...c.rows, { day: day.value, what: what.value, sum: Math.round(sum.valueAsNumber * 100) }] });
    if (next.rows.length === c.rows.length) return void (said.textContent = c.rows.length >= CLAIM_ROWS ? C.full : C.about);
    c = next;
    await keep();
    what.value = sum.value = '';
    draw();
    what.focus();
  });
  const save = el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(page(c, today), c.title || C.title)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  // What is in the accounts already need not be written twice (plan-2.1.md K401).
  const inBook = el('details.claim-book', { ontoggle: async () => {
    if (!inBook.open) return;
    const { purse } = await api.desk();
    const lines = [...purse].filter((l) => !isIn(l.kind) && !c.rows.some((r) => r.day === l.day && r.sum === l.sum)).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 40);
    inBook.replaceChildren(el('summary', {}, C.fromBook), ...(lines.length ? lines.map((l) => { const b: HTMLElement = el('button.try-chip', { type: 'button', onclick: async () => {
      if (c.rows.length >= CLAIM_ROWS) return void (said.textContent = C.full);
      c = readClaim({ ...c, rows: [...c.rows, { day: l.day, what: l.note || strings.ui.purse.kinds[l.kind], sum: l.sum }] });
      await keep();
      b.remove();
      draw();
    } }, `${l.day.slice(5)} ${l.note || strings.ui.purse.kinds[l.kind]} ${money(l.sum)}`); return b; }) : [el('p.hint', {}, C.noneInBook)]));
  } }, el('summary', {}, C.fromBook)) as HTMLDetailsElement;
  const back = el('div');
  let sure = false;
  draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), said, el('div.card-scroll', {}, el('div.plan-form', {}, text(C.name, 'title'), text(C.who, 'who')), list, total, form, inBook, back),
    el('div.actions', {}, el('button.link', { type: 'button', onclick: async () => { if (!sure) { sure = true; return void (said.textContent = C.sure); } sure = false; receipts = new Map(); c = emptyClaim(); await keep(); void showClaim(api, today); } }, C.fresh), el('button', { type: 'button', onclick: () => { const n = claimSum(c); if (n) back.replaceChildren(intoPurse(api, today, { sum: n, kind: 'refund', note: c.title || C.title, label: strings.ui.intoPurse.back })); } }, C.paidBack), save)));
  what.focus();
}
