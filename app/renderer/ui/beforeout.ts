import { fill, strings } from '../../shared/i18n';
import { tally } from '../../shared/tally';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { handIn } from './picks';
import { tickList } from './readings';

/**
 * What can be looked at before a work goes out (plan-2.1.md K288 to K291), by the shop itself and at no cost. What is found can be
 * ticked and handed in as a round.
 */
const L = strings.ui.linksOut;
type Work = { id: string; title: string };
const N = strings.ui.howLong;

/** How long it is and how long it takes to read (K291), with a length to have it brought to. */
export function howLong(w: Work, words: readonly string[]): HTMLElement {
  const t = tally(words.join('\n'));
  const count = t.han + t.words;
  const mins = (m: number) => String(Math.max(1, Math.round(m)));
  // A round number a little shorter, to begin with.
  const step = count > 2000 ? 500 : count > 400 ? 100 : 50;
  const to = el('input', { type: 'number', min: 20, max: 20_000, step, value: Math.max(step, Math.floor((count * 0.8) / step) * step), 'aria-label': N.to }) as HTMLInputElement;
  const go = el('button', { type: 'button', onclick: () => {
    const n = Math.round(Number(to.value));
    if (!(n >= 20)) return to.focus();
    handIn(w.id, w.title, fill(n < count ? N.shorter : N.longer, { n: String(n), now: String(count) }), () => {});
  } }, N.go);
  return el('details.ask-work', {}, el('summary', {}, fill(N.title, { n: String(count), read: mins(t.read) })),
    el('p.hint', {}, fill(N.aloud, { aloud: mins(t.aloud), sentences: String(t.sentences) })),
    [...t.longest].length > 60 ? el('p.hint', {}, fill(N.longest, { n: String([...t.longest].length), text: [...t.longest].slice(0, 60).join('') })) : null,
    el('div', { onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }, el('label', {}, N.to, ' ', to), ' ', go));
}
const S = strings.ui.recordWork;

/** Read into a sound file, to listen to on the way (K290). */
export const recorded = (api: LamplightApi, w: Work): HTMLElement => check(S.title, S.about, S.go, async () => { const r = await api.recordWork(w.id); return r ? [S.how[r]] : []; });
const R = strings.ui.hardToRead;

/** Letters on a page too faint or too small for some (K289). */
export function legible(api: LamplightApi, w: Work): HTMLElement {
  return check(R.title, R.about, R.go, async () => {
    const found = await api.hardToRead(w.id);
    if (!found) return [strings.ui.beforeOut.trouble];
    if (!found.length) return [R.fine];
    const say = (f: (typeof found)[number]) => `${fill(R.why[f.why], { text: f.text, ratio: String(f.ratio), size: String(f.size) })}${f.n > 1 ? fill(R.more, { n: String(f.n) }) : ''}`;
    return [fill(R.found, { n: String(found.length) }), tickList(found.map(say), R.hand, (picked) => handIn(w.id, w.title, `${fill(R.want, { list: numbered(picked.map((i) => say(found[i]))) })}\n${R.quoted}`, () => {}))];
  });
}
const numbered = (list: readonly string[]) => list.map((t, i) => `${i + 1}. ${t}`).join('\n');

/** A line that opens, with one button in it and what came of it. */
function check(title: string, about: string, go: string, run: () => Promise<(HTMLElement | string)[]>): HTMLElement {
  const out = el('div', { 'aria-live': 'polite' });
  const b = el('button', { type: 'button', onclick: async () => {
    b.disabled = true;
    out.replaceChildren(el('div.hint', {}, strings.ui.beforeOut.looking));
    const found = await run().catch(() => [strings.ui.beforeOut.trouble]);
    b.disabled = false;
    out.replaceChildren(...found.map((f) => (typeof f === 'string' ? el('div.hint', {}, f) : f)));
  } }, go) as HTMLButtonElement;
  return el('details.ask-work', {}, el('summary', {}, title), el('p.hint', {}, about), b, out);
}

/** Its pictures made lighter, for sending (K302). Shown only when there is something to gain. */
export function slimmed(api: LamplightApi, w: Work, look: { n: number; was: number; now: number }, done: () => void): HTMLElement {
  const T = strings.ui.slimWork;
  const mb = (n: number) => (n / 1_000_000).toFixed(1);
  const said = el('span.hint', { role: 'status' });
  const go = el('button', { type: 'button', onclick: async () => {
    go.disabled = true;
    said.textContent = strings.ui.beforeOut.looking;
    const r = await api.slimWork(w.id);
    if (r === 'done') return done();
    said.textContent = strings.ui.ownWords[r];
    go.disabled = false;
  } }, T.go) as HTMLButtonElement;
  return el('details.ask-work', {}, el('summary', {}, fill(T.title, { mb: mb(look.was - look.now) })), el('p.hint', {}, fill(T.about, { n: String(look.n), was: mb(look.was), now: mb(look.now) })), go, ' ', said);
}

/** Whether its links still open (K288). */
export function linksOut(api: LamplightApi, w: Work, n: number): HTMLElement {
  return check(L.title, L.about, fill(L.go, { n: String(n) }), async () => {
    const seen = await api.checkLinks(w.id);
    if (!seen) return [strings.ui.beforeOut.trouble];
    const bad = seen.filter((s) => s.how === 'gone' || s.how === 'unreached');
    const unsure = seen.filter((s) => s.how === 'unsure');
    return [fill(L.ok, { n: String(seen.filter((s) => s.how === 'ok').length), all: String(seen.length) }),
      ...(bad.length ? [tickList(bad.map((s) => fill(L.how[s.how as 'gone' | 'unreached'], { url: s.url })), L.hand, (picked) => handIn(w.id, w.title, fill(L.want, { list: numbered(picked.map((i) => bad[i].url)) }), () => {}))] : []),
      ...(unsure.length ? [el('div', {}, L.unsure, el('ul', {}, ...unsure.map((s) => el('li', {}, `${s.url} (${s.status})`))))] : [])];
  });
}
