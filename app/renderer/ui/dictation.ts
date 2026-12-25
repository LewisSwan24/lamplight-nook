import type { Desk } from '../../shared/desk';
import { mixed, rightly, wordsIn, writingTime } from '../../shared/dictation';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { canSay, hushWord, sayWord } from './speak';

const D = strings.ui.dictation;
/** As it was last set, while the app is open. */
const job = { text: '', times: 2, pace: 1, mix: false, typed: false };

/** Words read out by the computer, to be written on paper or typed (plan-2.1.md K369). */
export async function showDictation(api: LamplightApi, synced: (desk: Desk) => void) {
  const desk = await api.desk();
  const said = el('p.hint', { role: 'status' }, D.about);
  const text = el('textarea', { rows: 7, maxlength: 6000, placeholder: D.hint, 'aria-label': D.words, oninput: () => { job.text = text.value; } }, job.text) as HTMLTextAreaElement;
  const pick = (label: string, all: Record<string, string>, now: string, set: (v: string) => void) => { const s = el('select', { 'aria-label': label, onchange: () => set(s.value) }, ...Object.entries(all).map(([k, v]) => el('option', { value: k, selected: k === now }, v))) as HTMLSelectElement; return el('label', {}, label, ' ', s); };
  const tick = (label: string, key: 'mix' | 'typed') => { const b = el('input', { type: 'checkbox', checked: job[key], onchange: () => { job[key] = b.checked; } }) as HTMLInputElement; return el('label.toggle', {}, b, label); };
  const decks = el('div.kind-chips', { role: 'group', 'aria-label': D.decks }, ...(desk.decks.length ? [el('span.hint', {}, D.decks), ...desk.decks.map((d) => el('button.kind-chip', { type: 'button', onclick: () => { job.text = text.value = d.cards.map((c) => c.q).join('\n'); } }, d.name))] : []));
  const go = () => {
    const words = wordsIn(job.text);
    if (!words.length) return void (said.textContent = D.first);
    const dumb = words.filter((w) => !canSay(w));
    if (dumb.length) return void (said.textContent = fill(D.noVoice, { words: dumb.slice(0, 3).join(strings.app.listSeparator) }));
    read(api, job.mix ? mixed(words, Date.now() % 100_000) : words, synced);
  };
  replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), said, el('div.card-scroll', {}, text, decks,
    el('div.split-whose', {}, pick(D.times, { 1: '1', 2: '2', 3: '3' }, String(job.times), (v) => { job.times = Number(v); }), pick(D.pace, D.paces, String(job.pace), (v) => { job.pace = Number(v); })), tick(D.mix, 'mix'), tick(D.typed, 'typed')),
  el('div.actions', {}, el('button.default', { type: 'button', onclick: go }, D.go))));
  text.focus();
}

function read(api: LamplightApi, words: string[], synced: (desk: Desk) => void) {
  const written = words.map(() => '');
  let at = -1;
  let timer = 0;
  let going = true;
  /** Counts each start, so that a word stopped half way does not carry on. */
  let turn = 0;
  const count = el('p.dictation-at', { role: 'status' });
  const bar = el('progress.dictation-bar', { max: 1, value: 0, 'aria-hidden': 'true' }) as unknown as HTMLProgressElement;
  const box = el('input', { type: 'text', hidden: !job.typed, autocomplete: 'off', spellcheck: false, 'aria-label': D.write, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); next(); } } }) as HTMLInputElement;
  const clear = () => { turn++; clearInterval(timer); hushWord(); };
  const word = () => {
    clear();
    const mine = turn;
    count.textContent = fill(D.at, { n: String(at + 1), all: String(words.length) });
    bar.value = 0;
    let left = job.times;
    const wait = () => {
      const all = writingTime(words[at], job.pace) * 1000;
      const from = Date.now();
      timer = window.setInterval(() => {
        bar.value = Math.min(1, (Date.now() - from) / all);
        // Typed, it waits for you; on paper it goes on by itself.
        if (bar.value >= 1) { clearInterval(timer); if (!job.typed) next(); }
      }, 100);
    };
    const say = () => sayWord(words[at], () => {
      if (mine !== turn || !going) return;
      if (--left > 0) timer = window.setTimeout(say, 900); else wait();
    });
    say();
    if (job.typed) box.focus();
  };
  const keep = () => { if (at >= 0) written[at] = box.value; };
  const next = () => {
    keep();
    if (++at >= words.length) { clear(); return check(api, words, written, synced); }
    box.value = written[at];
    word();
  };
  const pause = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    going = !going;
    pause.textContent = going ? D.pause : D.goOn;
    pause.setAttribute('aria-pressed', String(!going));
    if (going) word(); else clear();
  } }, D.pause);
  const card = el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), count, bar, box, el('p.hint', {}, job.typed ? D.howTyped : D.howPaper), el('div.actions', {},
    el('button', { type: 'button', onclick: () => { if (at > 0) { keep(); at--; box.value = written[at]; word(); } } }, D.before), pause, el('button', { type: 'button', onclick: () => word() }, D.again), el('button.default', { type: 'button', onclick: () => next() }, D.next)));
  card.addEventListener('panel-closed', clear);
  replaceOpen(card);
  next();
}

/** The words again, right or wrong; those that were wrong can be kept as cards to learn. */
function check(api: LamplightApi, words: string[], written: string[], synced: (desk: Desk) => void) {
  const said = el('p.hint', { role: 'status' });
  const wrong = words.map((w, i) => job.typed && !rightly(w, written[i]));
  const tell = () => { const n = wrong.filter(Boolean).length; said.textContent = n ? fill(D.wrong, { n: String(n), all: String(words.length) }) : job.typed ? D.allRight : D.tick; for (const b of [once, cards]) b.disabled = !n; };
  const bad = () => words.filter((_, i) => wrong[i]);
  const once = el('button', { type: 'button', onclick: () => read(api, bad(), synced) }, D.once) as HTMLButtonElement;
  const cards = el('button', { type: 'button', onclick: async () => {
    const got = await api.changeDesk({ do: 'addDeck', name: D.deck, text: '', cards: bad().map((w) => ({ q: fill(D.cardQ, { n: String([...w].length) , first: [...w][0] }), a: w })) });
    if (got) { synced(got); sfx('success'); }
    said.textContent = got ? fill(D.kept, { name: D.deck }) : D.full;
  } }, D.toDeck) as HTMLButtonElement;
  replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.checkTitle), said, el('div.card-scroll', {}, el('ol.week-list', {}, ...words.map((w, i) => {
    const t = el('input', { type: 'checkbox', checked: wrong[i], 'aria-label': fill(D.markWrong, { word: w }), onchange: () => { wrong[i] = t.checked; tell(); } }) as HTMLInputElement;
    return el(wrong[i] ? 'li.late' : 'li', {}, el('label.toggle', {}, t, el('b', {}, w)), job.typed && wrong[i] ? el('span.hint', {}, ` ${fill(D.you, { text: written[i] || D.blank })}`) : null);
  }))), el('div.actions', {}, cards, once, el('button.default', { type: 'button', onclick: () => void showDictation(api, synced) }, D.back))));
  tell();
}
