import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.signSheet;
const [NAMES, COLUMNS] = [200, 31];
const DAY = 86_400_000;
/** As it was last set, while the app is open. */
const set = { title: '', names: '', by: 'days' as 'days' | 'own', from: '', days: 5, weekend: false, own: '', spare: 3 };

function heads(): string[] {
  if (set.by === 'own') return set.own.split(/[\n,\uFF0C\u3001]+/).map((h) => h.trim()).filter(Boolean).slice(0, COLUMNS);
  const out: string[] = [];
  const say = dateFormat({ month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' });
  for (let t = Date.parse(`${set.from}T00:00:00Z`); out.length < set.days && Number.isFinite(t); t += DAY) if (set.weekend || new Date(t).getUTCDay() % 6) out.push(say.format(new Date(t)));
  return out;
}
const people = () => set.names.split(/[\n,\uFF0C\u3001]+/).map((n) => n.trim()).filter(Boolean).slice(0, NAMES);
function page(): string {
  const [cols, names] = [heads(), people()];
  // With many columns the sheet lies on its side.
  const lying = cols.length > 8;
  const rows = [...names, ...Array<string>(set.spare).fill('')];
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(set.title || S.title)}</title><style>@page { size: A4 ${lying ? 'landscape' : 'portrait'}; margin: 12mm; } body { margin: 0; color: #1d1813; font: 10.5pt/1.3 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 4mm; font-size: 17pt; text-align: center; } table { width: 100%; border-collapse: collapse; table-layout: fixed; } th, td { border: .25mm solid #6a5648; padding: 0 1.5mm; height: 8.5mm; overflow-wrap: anywhere; } th { background: #f3ecdf; font-size: ${cols.length > 14 ? 7.5 : 9.5}pt; font-weight: 600; } thead { display: table-header-group; } tr { break-inside: avoid; } .i { width: 9mm; text-align: center; } .n { width: ${lying ? 26 : 32}mm; text-align: left; }</style><h1>${safe(set.title || S.title)}</h1><table><thead><tr><th class="i"></th><th class="n">${safe(S.name)}</th>${cols.map((c) => `<th>${safe(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((n, i) => `<tr><td class="i">${i + 1}</td><td class="n">${safe(n)}</td>${'<td></td>'.repeat(cols.length)}</tr>`).join('')}</tbody></table></html>`;
}
/** A sheet to sign or tick (plan-2.1.md K389): names down the side, days or things across the top. */
export function showSignSheet(api: LamplightApi, today: string) {
  set.from ||= today;
  const said = el('p.hint', { role: 'status' }, S.about);
  const tell = () => { const [n, c] = [people().length, heads().length]; said.textContent = n || c > 0 ? fill(S.now, { n: String(n), c: String(c) }) : S.about; save.disabled = !c; };
  const whole = (label: string, least: number, most: number, key: 'days' | 'spare') => el('input.gauge-num', { type: 'number', min: least, max: most, value: set[key], 'aria-label': label, onchange: (e: Event) => { const i = e.target as HTMLInputElement; set[key] = Math.min(most, Math.max(least, Math.floor(Number(i.value)) || least)); i.value = String(set[key]); tell(); } });
  const title = el('input', { type: 'text', maxlength: 40, value: set.title, placeholder: S.heading, 'aria-label': S.heading, oninput: () => { set.title = title.value.trim(); } }) as HTMLInputElement;
  const names = el('textarea', { rows: 8, maxlength: 8000, placeholder: S.namesHint, 'aria-label': S.names, oninput: () => { set.names = names.value; tell(); } }, set.names) as HTMLTextAreaElement;
  const from = el('input', { type: 'date', value: set.from, 'aria-label': S.from, onchange: () => { set.from = from.value || today; tell(); } }) as HTMLInputElement;
  const own = el('textarea', { rows: 4, maxlength: 1000, placeholder: S.ownHint, 'aria-label': S.bys.own, oninput: () => { set.own = own.value; tell(); } }, set.own) as HTMLTextAreaElement;
  const forDays = el('div.sums-set', {}, el('label', {}, S.from, ' ', from), el('label', {}, S.days, ' ', whole(S.days, 1, COLUMNS, 'days')), el('label.toggle', {}, el('input', { type: 'checkbox', checked: set.weekend, onchange: (e: Event) => { set.weekend = (e.target as HTMLInputElement).checked; tell(); } }), S.weekend));
  const bys = (['days', 'own'] as const).map((b) => el('button.kind-chip', { type: 'button', onclick: () => to(b) }, S.bys[b]));
  const to = (b: 'days' | 'own') => { set.by = b; bys.forEach((x, i) => x.setAttribute('aria-pressed', String((i === 0) === (b === 'days')))); forDays.hidden = b !== 'days'; own.hidden = b !== 'own'; tell(); };
  const save = el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(page(), set.title || S.title)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  to(set.by);
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said, el('div.card-scroll', {}, title, el('div.practice', {}, el('div', {}, names), el('div.sums-set', {}, el('div.kind-chips', { role: 'group', 'aria-label': S.across }, ...bys), forDays, own, el('label', {}, S.spare, ' ', whole(S.spare, 0, 30, 'spare'))))), el('div.actions', {}, save)));
  names.focus();
}
