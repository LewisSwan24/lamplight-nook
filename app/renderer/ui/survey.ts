import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { answersCsv, answersIn, emptySurvey, OPTIONS_MOST, Q_KINDS, QS_MOST, questionsIn, readSurvey, summed, surveyPage, withAnswers, type QKind, type Question, type Survey } from '../../shared/survey';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const V = strings.ui.survey;

/** Asking a few people a few things (plan-2.1.md K351): the questions, the page to send, and what comes back pasted in and added up. */
export async function showSurvey(api: LamplightApi, synced: (desk: Desk) => void, hand: (csv: string) => void, tab: 'ask' | 'got' = 'ask') {
  let s: Survey = (await api.desk()).survey ?? emptySurvey();
  let qs: Question[] = s.qs.length ? s.qs.map((q) => ({ ...q })) : [{ text: '', kind: 'one', options: [] }];
  const said = el('p.hint', { role: 'status' });
  const title = el('input', { type: 'text', maxlength: 40, value: s.title, placeholder: V.name, 'aria-label': V.name }) as HTMLInputElement;
  const intro = el('input', { type: 'text', maxlength: 200, value: s.intro, placeholder: V.intro, 'aria-label': V.intro }) as HTMLInputElement;
  const list = el('ol.survey-qs');
  const keep = async (next: Survey) => { const desk = await api.changeDesk({ do: 'keepSurvey', survey: next }); if (desk) { synced(desk); s = desk.survey ?? next; } return !!desk; };
  /** What is on the card, with the answers there are, as long as the questions they are to have not changed. */
  const now = () => { const q = readSurvey({ title: title.value, intro: intro.value, qs, got: [] }); return { ...q, got: q.qs.map((x) => x.text).join() === s.qs.map((x) => x.text).join() ? s.got : [] }; };
  const draw = (focus = -1) => {
    list.replaceChildren(...qs.map((q, i) => {
      const words = el('input', { type: 'text', maxlength: 100, value: q.text, placeholder: V.question, 'aria-label': fill(V.questionN, { n: String(i + 1) }), oninput: () => { q.text = words.value; }, onpaste: (e: ClipboardEvent) => {
        // A whole list written elsewhere comes in with its choices (plan-2.1.md K523).
        const text = e.clipboardData?.getData('text') ?? '';
        const found = text.trim().includes('\n') ? questionsIn(text) : null;
        if (!found?.qs.length || (found.qs.length < 2 && found.qs[0].options.length < 2)) return;
        e.preventDefault();
        const kept = qs.filter((x, n) => x.text.trim() && n !== i);
        const room = QS_MOST - kept.length;
        const before = qs.slice(0, i).filter((x) => x.text.trim()).length;
        qs = [...kept.slice(0, before), ...(q.text.trim() ? [q] : []), ...found.qs.slice(0, room - (q.text.trim() ? 1 : 0)), ...kept.slice(before)];
        if (!title.value.trim()) title.value = [...found.title.replace(/[:\uFF1A]$/, '')].slice(0, 40).join('');
        if (!intro.value.trim()) intro.value = [...found.intro].slice(0, 200).join('');
        draw();
        said.textContent = fill(found.qs.length > room ? V.tookSome : V.took, { n: String(Math.min(found.qs.length, room)) });
      } }) as HTMLInputElement;
      const kind = el('select', { 'aria-label': V.kind, onchange: () => { q.kind = kind.value as QKind; options.hidden = q.kind !== 'one' && q.kind !== 'some'; } }, ...Q_KINDS.map((k) => el('option', { value: k, selected: k === q.kind }, V.kinds[k]))) as HTMLSelectElement;
      const options = el('input', { type: 'text', maxlength: 500, value: q.options.join(V.between), placeholder: V.options, 'aria-label': V.options, hidden: q.kind !== 'one' && q.kind !== 'some', oninput: () => { q.options = options.value.split(/[\u3001,\uFF0C/;\uFF1B]/).map((o) => o.trim()).filter(Boolean).slice(0, OPTIONS_MOST); } }) as HTMLInputElement;
      if (i === focus) setTimeout(() => words.focus());
      return el('li', {}, el('div', {}, words, kind, el('button.link', { type: 'button', disabled: !i, 'aria-label': fill(V.earlier, { n: String(i + 1) }), onclick: () => { [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]]; draw(); } }, '\u2191'), el('button.link', { type: 'button', 'aria-label': fill(V.away, { n: String(i + 1) }), onclick: () => { qs.splice(i, 1); draw(); } }, '\u00D7')), options);
    }));
    more.disabled = qs.length >= QS_MOST;
  };
  const more = el('button.link', { type: 'button', onclick: () => { qs = [...qs, { text: '', kind: 'one', options: [] }]; draw(qs.length - 1); } }, V.more) as HTMLButtonElement;
  const save = el('button.default', { type: 'button', onclick: async () => {
    const next = now();
    if (!next.title) { said.textContent = V.nameFirst; return title.focus(); }
    if (!next.qs.length) return void (said.textContent = V.askFirst);
    if (s.got.length && !next.got.length && !confirmed) { confirmed = true; return void (said.textContent = fill(V.loses, { n: String(s.got.length) })); }
    confirmed = false;
    if (!await keep(next)) return;
    if (await api.exportReview(surveyPage(s, V.page, locale()), s.title)) { said.textContent = V.sent; sfx('success'); }
  } }, V.make) as HTMLButtonElement;
  let confirmed = false;
  const ask = el('div', { hidden: tab !== 'ask' }, title, intro, list, more, el('div.actions', {}, save));

  const paste = el('textarea', { rows: 4, placeholder: V.pasteHint, 'aria-label': V.paste }) as HTMLTextAreaElement;
  const sums = el('div.survey-sums');
  const add = async () => {
    const found = answersIn(paste.value, s);
    if (!found.length) return void (said.textContent = s.title ? fill(V.noneIn, { title: s.title }) : V.askFirst);
    if (!await keep(withAnswers(s, found))) return;
    paste.value = '';
    said.textContent = fill(V.added, { n: String(found.length), all: String(s.got.length) });
    results();
  };
  const results = () => {
    const most = Math.max(1, s.got.length);
    sums.replaceChildren(...(s.got.length ? [el('p.hint', {}, fill(V.got, { n: String(s.got.length), names: s.got.map((g) => g.name || V.noName).join(strings.app.listSeparator) })), ...summed(s).map((x) => el('section', {}, el('h4', {}, x.q.text), x.mean !== undefined ? el('p.hint', {}, fill(V.mean, { n: String(x.mean) })) : null,
      x.counts ? el('ul.survey-bars', {}, ...x.counts.map((c) => el('li', {}, el('span', {}, c.what), el('i', { 'aria-hidden': 'true', style: `width:${Math.round((c.n / most) * 160)}px` }), el('b', {}, String(c.n))))) : null,
      x.words ? el('ul.week-list', {}, ...x.words.map((w) => el('li', {}, w.name ? el('b', {}, `${w.name} `) : null, w.a))) : null))] : [el('p.hint', {}, V.nothing)]));
    for (const b of [csv, give, clear]) b.disabled = !s.got.length;
  };
  const csv = el('button', { type: 'button', onclick: async () => { if (await api.saveText('\uFEFF' + answersCsv(s, V.page.name), s.title, 'csv')) said.textContent = strings.ui.picture.saved; } }, V.csv) as HTMLButtonElement;
  const give = el('button', { type: 'button', onclick: () => hand(answersCsv(s, V.page.name)) }, V.hand) as HTMLButtonElement;
  let sure = false;
  const clear = el('button.link', { type: 'button', onclick: async () => { if (!sure) { sure = true; return void (said.textContent = V.sure); } sure = false; if (await keep({ ...s, got: [] })) { said.textContent = ''; results(); } } }, V.clear) as HTMLButtonElement;
  const got = el('div', { hidden: tab !== 'got' }, paste, el('div.actions', {}, clear, csv, give, el('button.default', { type: 'button', onclick: () => void add() }, V.add)), sums);
  const tabs = (['ask', 'got'] as const).map((t) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(t === tab), onclick: () => { tab = t; ask.hidden = t !== 'ask'; got.hidden = t !== 'got'; tabs.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (t === 'ask')))); said.textContent = t === 'ask' ? V.about : V.aboutGot; } }, V.tabs[t]));
  said.textContent = tab === 'ask' ? V.about : V.aboutGot;
  draw();
  results();
  replaceOpen(el('div.card.paper.survey-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, V.title), el('div.kind-chips', { role: 'group', 'aria-label': V.title }, ...tabs), said, el('div.card-scroll', {}, ask, got)));
}
