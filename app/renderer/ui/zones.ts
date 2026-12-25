import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { timeThere, ZONE_CHARS, type Zone } from '../../shared/zones';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const Z = strings.ui.zones;
const dayWord = (day: number) => (day > 0 ? Z.tomorrow : day < 0 ? Z.yesterday : '');
/** One line for the day's card: "妈妈那边 21:05". */
export const zoneWords = (z: Zone, now: Date) => { const t = timeThere(z.zone, now); return fill(Z.line, { name: z.name, time: t.time, day: dayWord(t.day) }).trim(); };
/** What a place is called in the reader's language: the city out of the zone's own name, and the zone's. */
const placeName = (zone: string) => {
  const long = new Intl.DateTimeFormat(locale(), { timeZone: zone, timeZoneName: 'longGeneric' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value ?? '';
  return `${zone.split('/').pop()!.replaceAll('_', ' ')} \u00B7 ${long}`;
};

/** The time where other people are (plan-2.1.md K130), and what hour of theirs it would be at another hour of ours. */
export async function showZones(api: LamplightApi) {
  let desk: Desk = await api.desk();
  const list = el('ul.zone-list');
  const said = el('p.hint', { role: 'status' });
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); said.textContent = next ? '' : Z.full; if (next) { desk = next; draw(); } return next; };
  let by = 0;
  const slide = el('input', { type: 'range', min: -12, max: 24, step: 0.5, value: 0, 'aria-label': Z.slide, oninput: () => { by = slide.valueAsNumber; draw(); } }) as HTMLInputElement;
  const at = el('span');
  const draw = () => {
    const now = new Date(Date.now() + by * 3_600_000);
    const here = new Intl.DateTimeFormat(locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(now);
    at.textContent = by ? fill(Z.then, { time: here }) : fill(Z.now, { time: here });
    list.replaceChildren(...(desk.zones.length ? desk.zones.map((z) => {
      const t = timeThere(z.zone, now);
      // Seven in the evening till seven in the morning is drawn as night; eleven till seven, they are likely asleep.
      const asleep = t.hour >= 23 || t.hour < 7;
      return el(`li${t.hour >= 19 || t.hour < 7 ? '.night' : ''}`, {}, el('b.zone-time', {}, t.time), el('span', {}, z.name, ' ', el('span.hint', {}, [dayWord(t.day), t.ahead ? fill(t.ahead > 0 ? Z.ahead : Z.behind, { n: String(Math.abs(t.ahead)) }) : Z.same, asleep ? Z.asleep : ''].filter(Boolean).join(' \u00B7 '))),
        el('button.link', { type: 'button', 'aria-label': fill(Z.drop, { name: z.name }), title: fill(Z.drop, { name: z.name }), onclick: () => void change({ do: 'dropZone', id: z.id }) }, '\u00D7'));
    }) : [el('li.hint', {}, Z.none)]));
  };
  const zones = Intl.supportedValuesOf('timeZone');
  const names = new Map(zones.map((z) => [placeName(z), z]));
  const name = el('input', { type: 'text', required: true, maxlength: ZONE_CHARS, placeholder: Z.name, 'aria-label': Z.name }) as HTMLInputElement;
  const place = el('input', { type: 'text', required: true, placeholder: Z.place, 'aria-label': Z.place, list: 'zone-places' }) as HTMLInputElement;
  const form = el('form.key-form', {}, name, place, el('datalist', { id: 'zone-places' }, ...[...names.keys()].map((n) => el('option', { value: n }))), el('button.default', { type: 'submit' }, Z.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const typed = place.value.trim().toLowerCase();
    const zone = names.get(place.value) ?? [...names].find(([n]) => n.toLowerCase().includes(typed))?.[1];
    if (!zone) { said.textContent = Z.noPlace; return; }
    if (await change({ do: 'addZone', name: name.value, zone })) { name.value = ''; place.value = ''; name.focus(); }
  });
  draw();
  replaceOpen(el('div.card.paper.zones-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, Z.title), el('p', {}, at), list, el('label.zone-slide', {}, Z.slide, slide), form, said));
  const tick = setInterval(() => { if (!list.isConnected) return clearInterval(tick); draw(); }, 20_000);
}
