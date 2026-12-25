import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { clipButton, wordButton } from './clips';
import { el } from './dom';
import { findIn } from './findin';
import { closeButton, replaceOpen } from './panels';
import { readLines } from './speak';

const R = strings.ui.readThrough;
const SIZES = [16, 19, 23, 28];
/** The size picked last, until the shop is closed. */
let size = 1;

/**
 * A long work read through in the shop (plan-2.1.md K283): its words alone on a wide quiet page, the place kept for next time,
 * and read out from where one is, with the line that is being read marked.
 */
export async function showReadThrough(api: LamplightApi, work: { id: string; title: string }, back: () => void) {
  const [lines, desk] = await Promise.all([api.readWork(work.id), api.desk()]);
  if (!lines?.length) return;
  const said = el('span.hint', { role: 'status' });
  const paras = lines.map((l) => el('p', {}, l));
  const page = el('div.read-page', { tabindex: 0 }, ...paras);
  /** The first line that shows, all of it or its end. */
  const here = () => {
    const top = page.getBoundingClientRect().top;
    return Math.max(0, paras.findIndex((p) => p.getBoundingClientRect().bottom > top + 4));
  };
  const atEnd = () => page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
  const tell = () => { said.textContent = fill(R.far, { n: String(atEnd() ? 100 : Math.round((here() / lines.length) * 100)) }); };
  // Read to the end, or never begun: nothing to come back to.
  const keep = () => void api.changeDesk({ do: 'keepPlace', work: work.id, line: atEnd() ? 0 : here() });
  let timer: ReturnType<typeof setTimeout> | undefined;
  page.addEventListener('scroll', () => { tell(); clearTimeout(timer); timer = setTimeout(keep, 800); });

  let hush: (() => void) | null = null;
  const quiet = () => {
    hush?.();
    hush = null;
    paras.forEach((p) => p.classList.remove('read-now'));
    aloud.textContent = R.aloud;
    aloud.setAttribute('aria-pressed', 'false');
  };
  const aloud = el('button.link', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    if (hush) return quiet();
    hush = readLines(lines, here(), (i) => {
      if (!card.isConnected) return quiet();
      paras.forEach((p, k) => p.classList.toggle('read-now', k === i));
      paras[i].scrollIntoView({ block: 'center' });
    }, quiet);
    if (!hush) return void (said.textContent = R.noVoice);
    aloud.textContent = R.stop;
    aloud.setAttribute('aria-pressed', 'true');
  } }, R.aloud);
  const bigger = (by: number) => {
    const line = here();
    size = Math.min(SIZES.length - 1, Math.max(0, size + by));
    page.style.fontSize = `${SIZES[size]}px`;
    paras[line].scrollIntoView({ block: 'start' });
  };
  const card = el('div.card.paper.read-card', { role: 'dialog', 'aria-label': work.title }, closeButton(), el('div.card-title', {}, work.title),
    el('div.read-tools', {}, el('button.link', { type: 'button', 'aria-label': R.smaller, onclick: () => bigger(-1) }, 'A\u2212'), el('button.link', { type: 'button', 'aria-label': R.larger, onclick: () => bigger(1) }, 'A+'),
      aloud, clipButton(api, () => page, work), wordButton(api, () => page, work.title), findIn(() => paras), said),
    page, el('div.actions', {}, el('button.default', { type: 'button', onclick: () => { quiet(); keep(); back(); } }, strings.ui.peek.back)));
  card.addEventListener('panel-closed', () => { clearTimeout(timer); quiet(); });
  replaceOpen(card);
  bigger(0);
  paras[Math.min(desk.places[work.id] ?? 0, paras.length - 1)].scrollIntoView({ block: 'start' });
  tell();
  page.focus();
}
