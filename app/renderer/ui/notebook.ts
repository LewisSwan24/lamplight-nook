import { storiesPage } from './story';
import { fill, strings } from '../../shared/i18n';
import { shopTimeline } from '../../shared/days';
import { localMonth } from '../../shared/localday';
import { monthStats } from '../../shared/stats';
import { formatUsd } from '../../shared/money';
import { PROJECT_CAP_CHOICES, type DataDamage, type LamplightApi, type Memory } from '../../shared/types';
import { MONTH_CAP_DEFAULT } from '../../main/budget';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';
import { withPortrait } from './portraits';
import { actionsPage, connectionsPage } from './connections';

const N = strings.ui.notebook;
/** Past commissions drawn at a time; the shop keeps every one of them. */
const NOTEBOOK_PAGE = 20;

export const duration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60);
  return m ? fill(N.ledgerMinutes, { m: String(m), s }) : fill(N.ledgerSeconds, { s });
};

/** What the talks with Adeng before a commission cost this month (B4), and how many there were. */
type Talks = { count: number; usd: number };

/**
 * This month at a glance, from what each round left behind; kept on this computer only, and clearable on its own. The talks
 * with Adeng are a line of their own.
 */
function ledger(api: LamplightApi, memory: Memory, spent: number, talks: Talks): HTMLElement | null {
  const s = monthStats(memory, localMonth(new Date()));
  if (!s.since) return null;
  const kinds = N.ledgerKind as Record<string, string>;
  const lines = s.rounds ? [
    fill(N.ledgerWorks, { works: String(s.works), rounds: String(s.rounds), time: duration(s.averageSeconds) }),
    spent ? fill(N.ledgerSpent, { cost: formatUsd(spent) }) : null,
    talks.count ? fill(N.ledgerConsults, { n: String(talks.count), cost: formatUsd(talks.usd) }) : null,
    s.failures.length ? fill(N.ledgerFailures, { list: s.failures.map((f) => fill(kinds[f.kind] ?? kinds.failed, { n: String(f.n) })).join(N.ledgerJoin) }) : null,
    s.waits ? fill(N.ledgerWaits, { n: String(s.waits), time: duration(s.waitedSeconds) }) : null,
  ] : [N.ledgerNone];
  const section = el('section.notebook-ledger', {}, el('h4', {}, N.ledgerTitle),
    ...lines.filter((l): l is string => Boolean(l)).map((l) => el('div', {}, l)),
    el('div.notebook-choice', {}, fill(N.ledgerSince, { date: s.since })),
    el('button.link.notebook-ledger-clear', { type: 'button', onclick: async () => {
      await api.clearStats();
      section.replaceChildren(el('h4', {}, N.ledgerTitle), el('div', {}, N.ledgerCleared));
    } }, N.ledgerClear));
  return section;
}

function pages(api: LamplightApi, memory: Memory, spent: number, talks: Talks, revise?: (id: string, title: string) => void): HTMLElement[] {
  if (!memory.commissions.length && !memory.stuckNotes.length) return [el('div.notebook-empty', {}, N.empty)];
  let newest = [...memory.commissions].reverse();
  // A project's cap (B8) sits with its latest commission, until projects have a board of their own (B2).
  const capOf = (c: Memory['commissions'][number]) => {
    const p = memory.projects.find((x) => x.id === c.project && x.commissions.at(-1) === c.id);
    if (!p) return null;
    const select = el('select.project-cap', { 'aria-label': `${N.projectCap} \u00B7 ${p.title}` }, ...PROJECT_CAP_CHOICES.map((usd) =>
      el('option', { value: usd, selected: usd === (p.capUsd ?? 0) }, usd ? formatUsd(usd) : N.projectCapNone))) as HTMLSelectElement;
    select.addEventListener('change', () => void api.setProjectCap(p.id, Number(select.value)));
    return el('label.notebook-choice.project-cap-row', {}, N.projectCap, ' ', select);
  };
  const entry = (c: Memory['commissions'][number]) =>
    el('li', {},
      el('div', {}, el('span.notebook-date', {}, c.date), ' ', el('b', {}, c.title), ' \u00B7 ', c.result === 'done' ? N.done : N.failed,
        c.costUsd ? ` \u00B7 ${fill(N.cost, { cost: formatUsd(c.costUsd) })}` : null,
        c.folder && c.result === 'done' ? el('button.link.notebook-open', { type: 'button', onclick: () => void api.openCommissionFolder(c.id) }, N.openFolder) : null,
        // The same slip once more (plan-2.1.md K227), most wanted for one that did not come off.
        c.form && onAgain ? el('button.link.notebook-again', { type: 'button', onclick: () => onAgain!(c.id, c.title) }, c.result === 'done' ? N.again : N.tryAgain) : null,
        c.folder && c.result === 'done' && revise ? el('button.link.notebook-revise', { type: 'button', onclick: () => revise(c.id, c.title) }, N.revise) : null),
      ...Object.entries(c.choices).map(([q, a]) => el('div.notebook-choice', {}, fill(N.choice, { q, a }))),
      ...(c.asks ?? []).map((a) => el('div.notebook-choice', {}, fill(N.asked, { ask: a.ask }))),
      capOf(c));
  const commissions = el('ul');
  let drawn = 0;
  const more = el('li.notebook-more', {}, el('button.link', { type: 'button', onclick: () => {
    const first = draw();
    first?.setAttribute('tabindex', '-1');
    first?.focus();
  } }));
  const draw = () => {
    const batch = newest.slice(drawn, drawn + NOTEBOOK_PAGE);
    drawn += batch.length;
    const rows = batch.length ? batch.map(entry) : [el('li.hint', {}, N.noMatch)];
    for (const row of rows) commissions.insertBefore(row, more.isConnected ? more : null);
    if (drawn < newest.length) {
      (more.firstChild as HTMLElement).textContent = fill(N.more, { n: String(newest.length - drawn) });
      if (!more.isConnected) commissions.append(more);
    } else more.remove();
    return rows[0];
  };
  draw();
  // Looking for one by its words, or only those that did not come off (plan-2.1.md K227).
  const find = el('input', { type: 'search', placeholder: N.search, 'aria-label': N.search, spellcheck: 'false' }) as HTMLInputElement;
  const failed = el('button.kind-chip', { type: 'button', 'aria-pressed': 'false', onclick: () => { failed.setAttribute('aria-pressed', String(failed.getAttribute('aria-pressed') !== 'true')); pick(); } }, N.onlyFailed) as HTMLButtonElement;
  const pick = () => {
    const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    newest = [...memory.commissions].reverse().filter((c) => {
      if (failed.getAttribute('aria-pressed') === 'true' && c.result === 'done') return false;
      const text = [c.title, c.form?.want, c.form?.details, c.date, c.summary, ...Object.values(c.choices), ...(c.asks ?? []).map((a) => a.ask)].join('\n').toLowerCase();
      return words.every((w) => text.includes(w));
    });
    drawn = 0;
    commissions.replaceChildren();
    draw();
  };
  find.addEventListener('input', pick);
  find.addEventListener('keydown', (e) => { if (e.key === 'Escape' && find.value) { e.stopPropagation(); find.value = ''; pick(); } });
  const stuck = [...memory.stuckNotes].reverse().map((s) => el('li', {}, el('span.notebook-date', {}, s.date), ' ', fill(N.stuckLine, s)));
  const shop = memory.shop;
  const days = shop?.done ? el('section.notebook-days', {}, el('h4', {}, N.days),
    el('div', {}, fill(N.doneCount, { n: String(shop.done) })),
    el('ul', {}, ...shopTimeline(memory).map((d) => el('li', {}, el('span.notebook-date', {}, d.date), ' ', d.text)))) : null;
  return [
    ledger(api, memory, spent, talks),
    days,
    newest.length ? el('section', {}, el('h4', {}, N.commissions), el('div.notebook-find', {}, find, memory.commissions.some((c) => c.result !== 'done') ? failed : null), commissions) : null,
    stuck.length ? el('section', {}, el('h4', {}, N.stuck), el('ul', {}, ...stuck)) : null,
  ].filter((n): n is HTMLElement => n !== null);
}

/** Data files could not be read when the shop opened. `budget` is what a commission may spend now. */
export function showDataTrouble(damage: DataDamage, budget: number) {
  const said = [
    damage.notebook && { restored: N.troubleRestored, lost: N.troubleLost, missing: N.troubleMissing }[damage.notebook],
    damage.settings && fill(N.troubleSettings, { budget }),
    damage.ledger && N.troubleLedger,
    // A notebook that went missing left nothing behind.
    (damage.notebook !== 'missing' || damage.settings || damage.ledger) && N.troubleKept,
  ].filter((s): s is string => Boolean(s));
  replaceOpen(el('div.card.paper.notebook-trouble', {},
    closeButton(),
    el('div.card-scroll', {}, withPortrait('adeng', 'unsure', el('div.card-title', {}, N.troubleTitle), ...said.map((s) => el('div', {}, s)))),
    el('div.actions', {}, el('button.default', { type: 'button', onclick: closePanel }, N.troubleOk))));
}

/** On upgrading: the shop now has a monthly cap, set above the default from what was spent before. Said once. */
export function showMonthCapNews(capUsd: number) {
  const R = strings.ui.run;
  replaceOpen(el('div.card.paper.month-cap-news', {},
    closeButton(),
    withPortrait('adeng', 'calm', el('div.card-title', {}, R.monthCapNewsTitle), el('div', {}, fill(R.monthCapNewsText, { cap: formatUsd(capUsd), default: formatUsd(MONTH_CAP_DEFAULT) }))),
    el('div.actions', {}, el('button.default', { type: 'button', onclick: closePanel }, R.capOk))));
}

/** "Change it a bit" on an old commission, set by the shop once it can take one (main.ts). */
let reviseOld: ((id: string, title: string) => void) | undefined;
let onAgain: ((id: string, title: string) => void) | undefined;
/** Who takes on a slip handed in once more. */
export function onNotebookAgain(fn: (id: string, title: string) => void) {
  onAgain = fn;
}
export function onNotebookRevise(fn: (id: string, title: string) => void) {
  reviseOld = fn;
}
/** Told when everything was forgotten, so the shop can put away what it gathered. */
let forgotten: (() => void) | undefined;
export function onNotebookForget(fn: () => void) {
  forgotten = fn;
}

/**
 * Postcards (docs/plan-1.5.md E3): the shop as it looks now, saved to a file for a friend; and a friend's, looked at in a
 * window of its own that can change nothing here.
 */
function postcards(api: LamplightApi): HTMLElement {
  const said = el('div.notebook-postcard-said', { role: 'status' });
  const why = { big: N.postcardBig, notPostcard: N.postcardNotPostcard, broken: N.postcardBroken } as const;
  return el('section.notebook-postcard', {}, el('h4', {}, N.postcardTitle), el('div', {}, N.postcardText),
    el('div.notebook-postcard-actions', {},
      el('button.sticker.postcard-send', { type: 'button', onclick: async () => {
        said.textContent = (await api.sendPostcard()) ? N.postcardSent : '';
      } }, N.postcardSend),
      el('button.sticker.postcard-open', { type: 'button', onclick: async () => {
        const r = await api.openPostcard();
        said.textContent = r && r !== 'open' ? why[r] : '';
      } }, N.postcardOpen)),
    said);
}

/**
 * Adeng's notebook: everything the shop remembers, and a way to forget it all (asked twice). Its connections page
 * (road-to-1.3.md C4) comes first when there is anything on it; `at` opens it there.
 */
export async function showNotebook(api: LamplightApi, at?: 'connections') {
  const [memory, spent, talks, linked, done, shop] = await Promise.all([api.getMemory(), api.spendThisMonth(), api.consultsThisMonth(), api.connections(), api.actions(), api.shopState()]);
  const links = connectionsPage(api, linked, () => showNotebook(api, 'connections'), done);
  // What was done through them (C6) follows the connections.
  const outside = actionsPage(api, done, linked);
  const body = el('div.notebook-pages', { tabindex: 0 }, ...(links ? [links] : []), ...(outside ? [outside] : []), postcards(api), storiesPage({ stories: shop.town?.stories ?? {}, staff: shop.town?.staff, year: shop.town?.year, band: shop.town?.band }), ...pages(api, memory, spent, talks, reviseOld));
  const actions = el('div.actions');
  const ask = () => {
    actions.replaceChildren(el('button', { onclick: confirm, disabled: !memory.commissions.length && !memory.stuckNotes.length }, N.forget));
    actions.querySelector('button')?.focus();
  };
  // What the user wrote for themselves stays unless it is asked for (plan-2.1.md K448).
  const own = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const confirm = () => {
    own.checked = false;
    actions.replaceChildren(
      el('div.notebook-warn', {}, N.forgetConfirm),
      el('label.toggle', {}, own, N.forgetOwn),
      el('button', { onclick: forget }, N.forgetYes),
      el('button.default', { onclick: ask }, N.keep));
    actions.querySelector<HTMLButtonElement>('button.default')?.focus();
  };
  const forget = async () => {
    if (!(await api.clearMemory(own.checked))) {
      actions.replaceChildren(el('div.notebook-warn', {}, N.forgetBusy), el('button', { onclick: ask }, N.keep));
      return;
    }
    forgotten?.();
    body.replaceChildren(el('div.notebook-empty', {}, N.forgotten));
    actions.replaceChildren(el('button.default', { onclick: closePanel, 'aria-label': strings.ui.closeLabel }, '\u2713'));
    actions.querySelector('button')?.focus();
  };
  replaceOpen(el('div.card.paper.notebook', { role: 'dialog', 'aria-label': N.title },
    closeButton(),
    withPortrait('adeng', 'calm', el('div.card-title', {}, N.title), el('div', {}, N.sectionText)),
    body,
    actions,
  ));
  ask();
  // Start at the top of the page, not at the first link further down.
  body.focus();
  body.scrollTop = 0;
  if (at && links) links.scrollIntoView({ block: 'start' });
}
