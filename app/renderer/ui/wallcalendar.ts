import { termOn } from '../../shared/calendar';
import type { Desk } from '../../shared/desk';
import { festivalOn } from '../../shared/holidays';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { lunarOn, lunarShort } from './month';
import { closeButton, replaceOpen } from './panels';

const W = strings.ui.wallCalendar;
const [WIDE, HIGH] = [1800, 1350];
const name = (how: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(d);

function monthOf(desk: Desk, y: number, m: number, photo: string | undefined, births: boolean): string {
  const many = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const weeks = Math.ceil((lead + many) / 7);
  const heads = Array.from({ length: 7 }, (_, i) => `<th${i > 4 ? ' class="off"' : ''}>${safe(name({ weekday: 'short' }, new Date(Date.UTC(2024, 0, 1 + i))))}</th>`).join('');
  const cell = (i: number) => {
    const d = i - lead + 1;
    if (d < 1 || d > many) return '<td></td>';
    const at = new Date(y, m - 1, d, 12);
    const [festival, term] = [festivalOn(at), termOn(at)];
    const holiday = festival && strings.ui.chronicle.holidays[festival];
    const born = births ? desk.people.filter((p) => p.born === `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`).map((p) => p.name) : [];
    const small = [holiday ?? (term ? strings.ui.today.terms[term] : lunarOn() ? lunarShort(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`).text : null), born.length ? fill(strings.ui.monthPrint.born, { name: born.join(strings.app.listSeparator) }) : null].filter((x): x is string => !!x);
    return `<td class="${i % 7 > 4 ? 'off' : ''}${holiday ? ' day' : ''}"><strong>${d}</strong>${small.map((s) => `<p>${safe(s)}</p>`).join('')}</td>`;
  };
  return `<section>${photo ? `<img src="${photo}" alt="">` : '<div class="none"></div>'}<h1><b>${m}</b><span>${safe(name({ year: 'numeric', month: 'long' }, new Date(Date.UTC(y, m - 1, 1))))}</span></h1><table><tr>${heads}</tr>${Array.from({ length: weeks }, (_, w) => `<tr>${Array.from({ length: 7 }, (_, i) => cell(w * 7 + i)).join('')}</tr>`).join('')}</table></section>`;
}
const page = (desk: Desk, y: number, months: readonly number[], photos: readonly string[], births: boolean) => `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(fill(W.file, { year: String(y) }))}</title><style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; } html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { color: #2e2219; font: 10pt/1.3 'Microsoft YaHei', 'Segoe UI', sans-serif; }
section { width: 210mm; height: 296.5mm; padding: 12mm; page-break-after: always; overflow: hidden; } section:last-child { page-break-after: auto; }
img, .none { display: block; width: 186mm; height: 139.5mm; object-fit: cover; } .none { border: .3mm dashed #bfae97; }
h1 { display: flex; align-items: baseline; gap: 4mm; margin: 6mm 0 3mm; font-weight: 400; } h1 b { font-size: 34pt; line-height: 1; font-weight: 600; } h1 span { font-size: 12pt; color: #6b5a48; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; } th { padding: 0 0 2mm; text-align: center; font-weight: 400; color: #6b5a48; }
td { height: 15.5mm; text-align: center; vertical-align: top; border-top: .2mm solid #d8ccb8; padding-top: 1mm; } td strong { font-size: 15pt; font-weight: 400; }
.off { color: #b5472f; } .day strong { font-weight: 700; } p { margin: 0; font-size: 7.5pt; line-height: 1.25; color: #6b5a48; overflow: hidden; }
</style>${months.map((m) => monthOf(desk, y, m, photos.length ? photos[(m - 1) % photos.length] : undefined, births)).join('')}</html>`;

/** Twelve photos and a year (plan-2.1.md K345): a calendar for the wall, a sheet to a month, printed or sent to be printed. */
export async function showWallCalendar(api: LamplightApi, today: string) {
  const desk = await api.desk();
  let photos: string[] = [];
  const thisYear = Number(today.slice(0, 4));
  // Late in the year it is the next one that is wanted.
  const first = today.slice(5, 7) >= '10' ? thisYear + 1 : thisYear;
  const year = el('select', { 'aria-label': W.year, onchange: () => draw() }, ...[thisYear, thisYear + 1, thisYear + 2].map((y) => el('option', { value: y, selected: y === first }, String(y)))) as HTMLSelectElement;
  const births = el('input', { type: 'checkbox', checked: true, onchange: () => draw() }) as HTMLInputElement;
  const said = el('p.hint', { role: 'status' }, W.about);
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': W.pick }) as HTMLInputElement;
  const strip = el('ol.wall-strip');
  const look = el('iframe.month-look', { title: W.look, sandbox: '' }) as HTMLIFrameElement;
  let shown = Number(today.slice(5, 7));
  const draw = () => {
    look.srcdoc = page(desk, Number(year.value), [shown], photos, births.checked);
    strip.replaceChildren(...photos.map((p, i) => el('li', {}, el('img', { src: p, alt: fill(W.photo, { n: String(i + 1) }) }),
      el('span', {}, el('button.link', { type: 'button', disabled: !i, 'aria-label': fill(W.earlier, { n: String(i + 1) }), onclick: () => { [photos[i - 1], photos[i]] = [photos[i], photos[i - 1]]; draw(); } }, '\u2190'),
        el('button.link', { type: 'button', 'aria-label': fill(W.away, { n: String(i + 1) }), onclick: () => { photos.splice(i, 1); draw(); } }, '\u00D7')))));
  };
  const month = el('select', { 'aria-label': W.month, onchange: () => { shown = Number(month.value); draw(); } }, ...Array.from({ length: 12 }, (_, i) => el('option', { value: i + 1, selected: i + 1 === shown }, name({ month: 'long' }, new Date(Date.UTC(2024, i, 1)))))) as HTMLSelectElement;
  file.addEventListener('change', async () => {
    for (const f of Array.from(file.files ?? [])) {
      if (photos.length >= 12) break;
      const b = await createImageBitmap(f).catch(() => null);
      if (!b) { said.textContent = strings.ui.picture.cannot; continue; }
      const c = el('canvas', { width: WIDE, height: HIGH }) as HTMLCanvasElement;
      const k = Math.max(WIDE / b.width, HIGH / b.height);
      const g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      // Heads are nearer the top of a photo taken upright.
      g.drawImage(b, (WIDE - b.width * k) / 2, (HIGH - b.height * k) * (b.height > b.width ? 0.3 : 0.5), b.width * k, b.height * k);
      b.close();
      photos.push(c.toDataURL('image/jpeg', 0.88));
    }
    file.value = '';
    said.textContent = fill(photos.length < 12 ? W.round : W.full, { n: String(photos.length) });
    draw();
  });
  const save = el('button.default', { type: 'button', onclick: async () => {
    save.disabled = true;
    const ok = await api.printPage(page(desk, Number(year.value), Array.from({ length: 12 }, (_, i) => i + 1), photos, births.checked), fill(W.file, { year: year.value })).catch(() => false);
    save.disabled = false;
    if (ok) { said.textContent = strings.ui.picture.saved; sfx('success'); }
  } }, strings.ui.labels.save) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper.month-print', { role: 'dialog' }, closeButton(), el('div.card-title', {}, W.title), el('div.split-whose', {}, year, el('label', {}, W.pick, ' ', file), el('label.toggle', {}, births, W.births), el('label', {}, W.month, ' ', month)), said, strip,
    el('div.wall-frame', {}, look), el('div.actions', {}, el('button.link', { type: 'button', onclick: () => { photos = []; draw(); } }, W.clear), save)));
  year.focus();
}
