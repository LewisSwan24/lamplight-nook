import { CLOUD_CHARS, CLOUD_H, CLOUD_W, cloudOf, CLOUDS_A_DAY, cloudSeed, type Cloud } from '../../shared/clouds';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.clouds;
const COLOURS = ['', '#c3d3e2', '#f4f8fb', '#ffffff'];
export type CloudSky = 'fine' | 'dark' | 'covered';

function paint(seed: number, label: string, scale: number) {
  const canvas = el('canvas.cloud-picture', { width: CLOUD_W, height: CLOUD_H, role: 'img', 'aria-label': label, style: `width:min(100%, ${CLOUD_W * scale}px)` }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#86b9dc';
  g.fillRect(0, 0, CLOUD_W, CLOUD_H);
  cloudOf(seed).forEach((c, i) => { if (c) { g.fillStyle = COLOURS[c]; g.fillRect(i % CLOUD_W, Math.floor(i / CLOUD_W), 1, 1); } });
  return canvas;
}

/** Lying on the bank and looking up (plan-2.1.md K149): what does this one look like? The ones given a name can be looked at again. */
export async function showClouds(api: LamplightApi, today: string, sky: CloudSky) {
  const { clouds } = await api.desk();
  const seen = clouds.filter((c) => c.day === today).length;
  const dayName = (c: Cloud) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${c.day}T00:00:00Z`));
  const all = el('ul.cloud-wall', {}, ...[...clouds].reverse().map((c) => el('li', {}, paint(c.seed, c.name, 2), el('b', {}, c.name), el('span.hint', {}, dayName(c)),
    el('button.link', { type: 'button', 'aria-label': fill(C.dropOne, { name: c.name }), onclick: async () => { await api.changeDesk({ do: 'dropCloud', id: c.id }); void showClouds(api, today, sky); } }, C.drop))));
  const wall = clouds.length ? el('div.card-scroll', {}, el('h4', {}, fill(C.kept, { n: String(clouds.length) })), all) : null;
  const card = (...body: (Node | null)[]) => replaceOpen(el('div.card.paper.clouds-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), ...body.filter((b) => b !== null), ...(wall ? [wall] : [])));
  if (sky !== 'fine' || seen >= CLOUDS_A_DAY) return card(el('p', {}, sky === 'dark' ? C.dark : sky === 'covered' ? C.covered : C.enough));
  const seed = cloudSeed(today, seen);
  const name = el('input', { type: 'text', maxlength: CLOUD_CHARS, required: true, placeholder: C.like, 'aria-label': C.like }) as HTMLInputElement;
  const form = el('form.riddle-form', {}, name, el('button.default', { type: 'submit' }, C.keep));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!await api.changeDesk({ do: 'nameCloud', seed, name: name.value })) return;
    sfx('click');
    void showClouds(api, today, sky);
  });
  card(paint(seed, C.one, 7), form, el('p.hint', {}, fill(C.left, { n: String(CLOUDS_A_DAY - seen) })));
  name.focus();
}
