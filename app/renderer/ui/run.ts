import type { BoardStep } from '../../shared/board';
import { fill, strings } from '../../shared/i18n';
import { capLine, elapsedLine, planLine } from '../../shared/progress';
import type { ActorId, ExternalLink, LamplightApi, PendingRound } from '../../shared/types';
import { el } from './dom';
import { clearWorkSigns, closeButton, closePanel, replaceOpen } from './panels';
import { portraitEl, withPortrait } from './portraits';

const R = strings.ui.run;

/** What the running card shows, read afresh each time it redraws. */
export type ProgressView = {
  /** The round the card is about (the first under way), and the other rounds, under way or in the queue (B5). */
  run: string;
  others: { title: string; queued: boolean }[];
  want: string;
  startedAt: number;
  budgetUsd: number;
  steps: BoardStep[];
  realPlan: boolean;
  /** The latest thing anyone started doing; empty until the first of them. */
  now: string;
  /** A repair's count of files read, changes made and tests (plan-1.8.md H9); absent for other work. */
  tally?: string;
  staff: { actor: ActorId; state: string; doing: string }[];
};

let redraw = () => {};
/** Something happened in the shop: the running card catches up, if it is open. */
export const refreshRunning = () => redraw();
let closeCard = () => {};
/** The work is over: a card about work under way has nothing left to say. */
export const closeRunning = () => closeCard();

const stateName = (state: string) => (strings.states as Record<string, string>)[state] ?? state;

/**
 * The one card for work under way, from the counter and the blackboard alike: how long it has taken, what the
 * limit is, what is happening now, the plan, who is doing what, a word in the middle, and a way to stop (asked twice).
 */
export function showRunning(api: LamplightApi, view: () => ProgressView, act: { meet: () => void; actor: (actor: ActorId) => void; another: () => void; line: () => void }) {
  const meta = el('div.hint');
  const others = el('div.hint.progress-others');
  const line = el('button.link.progress-line', { type: 'button', hidden: true, onclick: act.line }, strings.ui.queue.open);
  const now = el('div.progress-now');
  const tally = el('div.hint.progress-tally');
  const heading = el('div.hint.progress-heading');
  const list = el('ol.plan-list');
  const actions = el('div.actions');
  const first = view();
  // What is on the bench so far (plan-2.1.md K251), looked at again every little while as long as it is open.
  const half = el('div.half-done', { hidden: true, 'aria-live': 'polite' });
  let halfAt = 0;
  const lookHalf = async () => {
    const got = await api.halfDone(view().run).catch(() => null);
    if (half.hidden || !card.isConnected) return;
    if (!got) { if (!halfAt) half.replaceChildren(el('div.hint', {}, R.halfNone)); return; }
    if (got.at === halfAt) return;
    halfAt = got.at;
    half.replaceChildren(got.picture ? el('img', { src: got.picture, alt: fill(R.halfAlt, { file: got.file }) }) : el('div.half-words', {}, ...(got.words ?? []).map((w) => el('p', {}, w))), el('div.hint', {}, fill(R.halfNote, { file: got.file })));
  };
  const halfOpen = el('button.link.half-open', { type: 'button', 'aria-expanded': 'false', onclick: () => {
    half.hidden = !half.hidden;
    halfOpen.setAttribute('aria-expanded', String(!half.hidden));
    halfOpen.textContent = half.hidden ? R.half : R.halfClose;
    if (half.hidden) return;
    halfAt = 0;
    half.replaceChildren(el('div.hint', {}, R.halfLooking));
    void lookHalf();
  } }, R.half);
  const staff = first.staff.map(({ actor }) => {
    const state = el('span.progress-state');
    const button = el('button.progress-person', { onclick: () => act.actor(actor) }, portraitEl(actor, 'calm'), el('span', {}, strings.actors[actor]), state);
    return { button, state };
  });
  let confirming = false;
  const ask = () => actions.replaceChildren(
    el('button.progress-cancel', { onclick: sure }, R.cancel),
    el('button.progress-meet', { onclick: act.meet }, R.progressMeet),
    // Two rounds may be under way at once and more wait in the queue (B5): another commission is taken from here.
    el('button.progress-another', { onclick: () => { closePanel(); act.another(); } }, R.another),
    el('button.default', { onclick: closePanel }, R.keepGoing),
  );
  const sure = () => {
    confirming = true;
    now.textContent = R.cancelConfirm;
    actions.replaceChildren(
      el('button.progress-cancel', { onclick: () => { closePanel(); void api.cancelCommission(view().run); } }, R.cancel),
      el('button.default', { onclick: closePanel }, R.keepGoing),
    );
    actions.querySelector<HTMLElement>('button.default')!.focus();
  };
  const draw = () => {
    const v = view();
    meta.textContent = [elapsedLine(v.startedAt, Date.now(), R), capLine(v.budgetUsd, R)].filter(Boolean).join(' \u00B7 ');
    const under = v.others.filter((o) => !o.queued).map((o) => o.title);
    const waiting = v.others.filter((o) => o.queued).map((o) => o.title);
    others.textContent = [under.length ? fill(R.alsoRunning, { list: under.join(strings.app.listSeparator) }) : '', waiting.length ? fill(R.inQueue, { list: waiting.join(strings.app.listSeparator) }) : ''].filter(Boolean).join(' \u00B7 ');
    others.hidden = !others.textContent;
    line.hidden = !waiting.length;
    if (!confirming) now.textContent = v.now || v.steps.find((s) => s.status === 'doing')?.label || R.progressThinking;
    tally.textContent = v.tally ?? '';
    tally.hidden = !v.tally;
    heading.textContent = planLine(v.steps, v.realPlan, R);
    const top = list.scrollTop;
    list.replaceChildren(...v.steps.map((s) => el(`li.${s.status}`, {}, s.label)));
    list.scrollTop = top;
    v.staff.forEach((s, i) => {
      staff[i].state.textContent = stateName(s.state);
      staff[i].button.title = s.doing;
    });
  };
  const card = el('div.card.paper.running-card.plan-card', {},
    closeButton(),
    withPortrait('adeng', 'calm', el('div.card-title.progress-title', { title: gist(first.want) }, fill(R.runningTitle, { want: gist(first.want) })), meta, others, line, el('div.waiting', {}, el('span.teacup', { 'aria-hidden': 'true' }), now), tally),
    halfOpen,
    half,
    heading,
    list,
    el('div.progress-staff', {}, ...staff.map((s) => s.button)),
    actions,
  );
  ask();
  draw();
  replaceOpen(card);
  list.querySelector('li.doing')?.scrollIntoView({ block: 'nearest' });
  redraw = () => { if (card.isConnected) draw(); };
  closeCard = () => { if (card.isConnected) closePanel(); };
  const ticking = setInterval(() => { if (!card.isConnected) return clearInterval(ticking); draw(); if (!half.hidden) void lookHalf(); }, 15_000);
}

/** What was asked for, as a card says it: a whole essay may have been pasted into the slip. */
const GIST_CHARS = 160;
const gist = (want: string) => { const all = [...want.trim()]; return all.length > GIST_CHARS ? `${all.slice(0, GIST_CHARS).join('').trimEnd()}\u2026` : want; };

type Failure = { title: string; text: string; link?: [ExternalLink, string]; retry: boolean; plain: boolean; retryLabel?: string; /** Where the cap that stopped it is changed. */ go?: 'settings' | 'notebook' };

/**
 * Why a commission stopped, for the failures the user can do something about. Billing and key problems use
 * the plain serious-card look: they are about money and credentials, not part of the story.
 */
const FAILURES: Record<string, Failure> = {
  net: { title: R.netTitle, text: R.netText, retry: true, plain: false },
  busy: { title: R.busyTitle, text: R.busyText, retry: true, plain: false },
  billing: { title: R.billingTitle, text: R.billingText, link: ['billing', R.billingHow], retry: true, plain: true },
  auth: { title: R.authTitle, text: R.authText, link: ['apiKeys', R.authHow], retry: false, plain: true },
  gone: { title: R.goneTitle, text: R.goneText, retry: false, plain: false },
  // The user's own folder grew past what can be kept since it was picked: nothing has started, nothing has changed.
  source: { title: R.sourceTitle, text: R.sourceText, retry: true, plain: false, retryLabel: R.tryAgain },
  place: { title: R.placeTitle, text: R.placeText, retry: true, plain: false, retryLabel: R.tryAgain, go: 'settings' },
  // The work is still open in Word or Excel: nothing has started.
  held: { title: R.heldTitle, text: R.heldText, retry: true, plain: false, retryLabel: R.tryAgain },
  tooBig: { title: R.tooBigTitle, text: R.tooBigText, retry: false, plain: false },
  failed: { title: R.failedTitle, text: R.failedText, retry: true, plain: false },
  budget: { title: R.budgetTitle, text: R.budgetText, retry: true, plain: true, retryLabel: R.budgetRetry },
  // A month or project cap (B8): carrying on is offered only for work already under way, and stops again until the cap allows it.
  // A compatible service without its prices (plan-1.6.md F7): nothing started, settings say what is missing.
  provider: { title: R.providerTitle, text: R.providerText, retry: false, plain: true, go: 'settings' },
  monthCap: { title: R.monthCapTitle, text: R.monthCapText, retry: true, plain: true, retryLabel: R.budgetRetry, go: 'settings' },
  projectCap: { title: R.projectCapTitle, text: R.projectCapText, retry: true, plain: true, retryLabel: R.budgetRetry, go: 'notebook' },
  // One paired device's own cap (plan-1.5.md E5), set in the device list in settings.
  personCap: { title: R.personCapTitle, text: R.personCapText, retry: true, plain: true, retryLabel: R.budgetRetry, go: 'settings' },
};

/** Returns false when the failure needs no card: a commission that was called off. */
export const hasFailureCard = (kind?: string) => Boolean(kind && FAILURES[kind]);

/** Opening settings or the notebook, from a cap's card; set by the shop (main.ts). */
let goTo: Record<'settings' | 'notebook', () => void> = { settings: () => {}, notebook: () => {} };
export function onCapGo(fn: typeof goTo) {
  goTo = fn;
}

/** `retry` null: nothing to carry on, so no button for it. `notes`: caps the round took past eight tenths, said here too. */
export function showFailure(api: LamplightApi, kind: string, retry: (() => void) | null, vars: Record<string, string> = {}, workDir?: string, notes: string[] = []): boolean {
  const f = FAILURES[kind];
  if (!f) return false;
  const card = el(f.plain ? 'div.card.serious' : 'div.card.paper', { 'onpanel-closed': clearWorkSigns },
    closeButton(),
    // Money and key problems stay plain, without a character; the rest is Adeng telling you.
    ...(f.plain
      ? [el('div.serious-title', {}, f.title), el('div', {}, fill(f.text, vars))]
      : [withPortrait('adeng', 'troubled', el('div.card-title', {}, f.title), el('div', {}, fill(f.text, vars)))]),
    ...notes.map((n) => el('div.hint.result-budget', { role: 'note' }, n)),
    el('div.actions', {},
      f.link ? el('button', { onclick: () => api.openLink(f.link![0]) }, f.link[1]) : null,
      workDir ? el('button', { onclick: () => void api.openOutput(workDir, 'reveal') }, R.seeSoFar) : null,
      f.go ? el('button.cap-go', { onclick: () => { closePanel(); goTo[f.go!](); } }, f.go === 'settings' ? R.capSettings : R.capNotebook) : null,
      f.go && !retry ? el('button.default', { onclick: closePanel }, R.capOk) : null,
      // Carrying on keeps the plan on the blackboard; putting the card away ends the commission, so it goes too.
      f.retry && retry ? el('button.default', { onclick: () => { card.removeEventListener('panel-closed', clearWorkSigns); closePanel(); retry(); } }, f.retryLabel ?? R.retry) : null),
  );
  replaceOpen(card);
  return true;
}

/** At startup: a commission was left unfinished last time. `next`: what comes after it is answered either way (B7). */
export function showPending(api: LamplightApi, round: Pick<PendingRound, 'run' | 'form'>, resume: () => void, next: () => void = () => {}) {
  replaceOpen(el('div.card.paper.pending-card.must-answer', {},
    withPortrait('adeng', 'calm', el('div.card-title', {}, R.pendingTitle), el('div', {}, fill(R.pendingText, { want: gist(round.form.want) }))),
    el('div.actions', {},
      el('button', { onclick: () => { closePanel(); void api.dropPending(round.run).then(next); } }, R.drop),
      el('button.default', { onclick: () => { closePanel(); resume(); next(); } }, R.resume)),
  ));
}

/** At startup: rounds the computer's shutting down interrupted (road-to-1.2.md B7), one card for all of them. */
export function showInterrupted(rounds: PendingRound[], go: { all: () => void; each: () => void; none: () => void }) {
  const pick = (fn: () => void) => () => { closePanel(); fn(); };
  replaceOpen(el('div.card.paper.pending-card.interrupted-card.must-answer', {},
    withPortrait('adeng', 'calm', el('div.card-title', {}, R.interruptedTitle), el('div', {}, R.interruptedText)),
    el('ul.interrupted-list', {}, ...rounds.map((r) => el('li', {}, r.title))),
    el('div.actions', {},
      el('button', { onclick: pick(go.none) }, R.dropAll),
      el('button', { onclick: pick(go.each) }, R.oneByOne),
      el('button.default', { onclick: pick(go.all) }, R.resumeAll)),
  ));
}
