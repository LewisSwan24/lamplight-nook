import { isKind, type KindRules } from '../../shared/kindrules';
import { besides, openTool, placedTools } from './bench';
import { heardIn, MADE_UP } from '../../shared/find';
import { placeOf } from '../../shared/places';
import { siftLists } from './sift';
import { tellInto } from './intotool';
import { changedBlock } from './fixedlines';
import { slipHelper } from './helper';
import { dateFormat, fill, locale, sentences, strings } from '../../shared/i18n';
import { daysSaid } from '../../shared/saiddays';
import { keepsAny, ownParts, partText } from '../../shared/takeaway';
import { formatUsd } from '../../shared/money';
import { type BoardStep, boardPair, boardWindow } from '../../shared/board';
import { withoutColourCodes, withoutPathFolders } from '../../shared/text';
import { testsLine } from '../../shared/repair';
import { BUDGET_CHOICES, slipCap, type AfterStep, type Checked, CONSULT_CAP_USD, CONSULT_MESSAGES, type RepairSheet, type ActorId, type BudgetNote, type Citations, type CommissionForm, type CommissionResult, type CommissionTemplate, type ConsultBrief, type HandOver, type LamplightApi, type Material, type NotOpened } from '../../shared/types';
import type { Shop } from '../../shared/dispatch';
import { kindLike } from '../../shared/kindlike';
import { kindRow } from './kinds';
import { FROM_AFAR, TEMPLATES, template as templateOf, type TemplateId, type TemplateLayout, type TemplateSpec } from '../../shared/templates';
import { ASKS, AUDIENCES, HANDIN_KINDS, handInForm, slipForm, type HandInPicks } from '../../shared/handin';
import { workIconEl } from './shelf';
import { estimate } from '../../shared/estimate';
import { LESSON_CHARS, lessonsFor, SCORES, type WorkMarks } from '../../shared/shelfmarks';
import type { CommissionMemo } from '../../shared/types';
import { blanksOf, fillBlanks, slipsInOrder, SLIP_NAME_CHARS, type Desk, type InfoCard, type SlipStart } from '../../shared/desk';
import { isPicture } from '../../shared/pictures';
import { sfx } from '../audio/sound';
import { comesBack, el, layer } from './dom';
import { unlessUrgent } from './urgentcard';
import { expressionFor } from './expression';
import { withPortrait } from './portraits';
import { WARN_SHARE } from '../../main/budget';
import { cleanMusts, MUST_CHARS, MUSTS } from '../../shared/musts';
import { cleanWriteIn, WRITE_INS } from '../../shared/writein';
import { LOOK_IDS, LOOKS, type LookId } from '../../shared/looks';
import { DEFAULT_TIER, MODEL_TIERS, cleanTier, type ModelTier } from '../../shared/models';
import { suggestions } from './hints';
import { quickChange } from './quickchange';
import { sendRow, type SendOut } from './sendout';

const U = strings.ui;
/** A slip this long may be more than one piece of work (plan-2.1.md K263). */
const SPLIT_FROM = locale().startsWith('zh') ? 60 : 160;

/** A cap a round took past eight tenths (B8), as Adeng puts it on the card that follows. */
export const budgetLine = (n: BudgetNote) => fill(n.cap === 'month' ? U.resultBudgetMonth : U.resultBudgetProject, { spent: formatUsd(n.spentUsd), cap: formatUsd(n.capUsd), left: formatUsd(n.leftUsd), project: n.project ?? '' });

/** What a character card shows. Everything here comes from real events. */
export type ActorInfo = {
  state: string;
  lastLine?: string;
  doing?: string;
  stats: { writes: number; runs: number; fails: number };
  raw: string[];
};

let open: HTMLElement | null = null;
/** Where keyboard focus was before the first card opened, to give it back on close. */
let returnFocus: HTMLElement | null = null;
/** Where keyboard focus lands on a new card, best first. The main button is last in its row, and Enter must be safe. */
const FOCUS_FIRST = ['textarea, input', 'button.default', 'button:not(.close)', 'button'];

/** A card that must be answered is up: nothing else opens until it has been. */
export const answerFirst = () => open?.classList.contains('must-answer') === true;

/** What a screen reader says when a card opens: a dialog, called by its title. Called again when a card changes page. */
export function nameCard(node: HTMLElement) {
  if (!node.hasAttribute('role')) node.setAttribute('role', 'dialog');
  node.setAttribute('aria-modal', 'true');
  const title = node.querySelector('.card-title, .serious-title')?.textContent;
  if (title) node.setAttribute('aria-label', title);
}

/**
 * With large letters or a low window some cards are taller than the window even with their long part shut up small. Those
 * scroll as a whole, so that the buttons at the foot can still be reached; the rest stay as they are drawn.
 */
function fitPaper(node: HTMLElement) {
  if (getComputedStyle(node).position === 'fixed') return;
  const part = node.querySelector<HTMLElement>(':scope > .card-scroll');
  const tooTall = () => node.scrollHeight > node.clientHeight + 2 || (!!part && part.scrollHeight > part.clientHeight + 4 && part.clientHeight < 90);
  const fit = () => {
    // Measured as it is drawn; only one that scrolls as a whole has to be laid out twice.
    if (!node.classList.contains('too-tall')) return void node.classList.toggle('too-tall', tooTall());
    const at = node.scrollTop;
    node.classList.remove('too-tall');
    node.classList.toggle('too-tall', tooTall());
    node.scrollTop = at;
  };
  let soon = 0;
  const later = () => { soon ||= window.setTimeout(() => { soon = 0; if (node.isConnected) fit(); }, 80); };
  // A picture drawn or a row filled in later makes its part of the card taller without anything being added to it.
  const sizes = new ResizeObserver(later);
  const watch = () => { for (const part of Array.from(node.children)) sizes.observe(part); };
  const grown = new MutationObserver(() => { watch(); later(); });
  grown.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  window.addEventListener('resize', later);
  node.addEventListener('panel-closed', () => { grown.disconnect(); sizes.disconnect(); window.removeEventListener('resize', later); });
  watch();
  fit();
}

export function replaceOpen(node: HTMLElement) {
  if (answerFirst()) return;
  nameCard(node);
  if (!open) returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  open?.dispatchEvent(new Event('panel-closed'));
  open?.remove();
  open = node;
  layer().append(node);
  tellInto(node);
  besides(node);
  siftLists(node);
  fitPaper(node);
  sfx('open');
  if (!node.contains(document.activeElement)) FOCUS_FIRST.map((s) => node.querySelector<HTMLElement>(s)).find(Boolean)?.focus();
}
export function closePanel() {
  if (!open) return;
  sfx('close');
  open.dispatchEvent(new Event('panel-closed'));
  open.remove();
  open = null;
  returnFocus?.focus();
  returnFocus = null;
}

/** The × at a card's top right. Cards that must be answered (the welcome, an unfinished commission, decisions) have none. */
export const closeButton = (onClose: (e: Event) => void = closePanel) =>
  el('button.close', { type: 'button', onclick: onClose, 'aria-label': U.closeLabel }, '\u00D7');

// Esc closes the open card, unless it must be answered (decision dialogs handle their own keys and always win).
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && open && !open.classList.contains('must-answer') && !document.querySelector('.backdrop')) {
    e.preventDefault();
    closePanel();
  }
});

// While a card is open, Tab goes round inside it: the shop behind cannot be used, so the focus does not go there. The
// browser moves the focus itself, because it also stops at text that scrolls; this only brings it back when it leaves.
const TAB_STOPS = 'button:not([disabled]), input:not([disabled]), textarea, select, a[href], summary, [tabindex="0"]';
let tabbing: 'on' | 'back' | null = null;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') tabbing = e.shiftKey ? 'back' : 'on';
});
document.addEventListener('pointerdown', () => { tabbing = null; });
document.addEventListener('focusin', (e) => {
  const card = document.querySelector('.legal-backdrop') ?? document.querySelector('.backdrop') ?? document.querySelector('.settings') ?? open;
  const to = e.target as HTMLElement;
  if (!tabbing || !card || card.contains(to)) return;
  const stops = Array.from(card.querySelectorAll<HTMLElement>(TAB_STOPS)).filter((s) => s.getClientRects().length > 0);
  stops[tabbing === 'back' ? stops.length - 1 : 0]?.focus();
});

/** Card shown when a character is clicked. */
/** Detailed mode opens the raw record straight away. */
export function showActorCard(actor: ActorId, info: ActorInfo, detailed = false) {
  const state = (strings.states as Record<string, string>)[info.state] ?? info.state;
  replaceOpen(el('div.card.paper.actor-card', {},
    closeButton(),
    el('div.card-scroll', {},
      withPortrait(actor, expressionFor(info.state),
        el('div.card-title', {}, `${strings.actors[actor]} - ${state}`),
        info.lastLine ? el('div.quote', {}, `\u201C${info.lastLine}\u201D`) : null),
      info.doing ? el('div', {}, el('b', {}, U.doingNow), info.doing) : null,
      info.stats.writes + info.stats.runs + info.stats.fails ? el('div', {}, el('b', {}, U.soFar), fill(U.statsLine, info.stats)) : null,
      info.raw.length ? el('details', { open: detailed }, el('summary', {}, U.raw), el('pre', {}, info.raw.slice(-30).join('\n'))) : null),
  ));
}

/** Drop Markdown markers the agents use in summaries (bold, headings, code ticks). */
const plainText = (s: string) => s.replace(/[*#`]+/g, '').replace(/\s+/g, ' ').trim();

/** A subagent's result handed over at the counter. */
export function showParcel(actor: ActorId, summary: string) {
  const parcel = el('div.parcel.paper', { tabindex: 0 },
    closeButton((e) => { e.stopPropagation(); parcel.remove(); }),
    el('div.card-title', {}, fill(U.parcelFrom, { who: strings.actors[actor] })),
    el('div.parcel-body', {}, withoutPathFolders(withoutColourCodes(plainText(summary)))),
  );
  parcel.addEventListener('click', () => parcel.classList.toggle('expanded'));
  document.querySelectorAll('.parcel').forEach((p) => p.remove());
  layer().append(parcel);
}

/** The commission form. Resolves with the form, or null if closed. */
const T = U.templates;
/**
 * The stickers on the form: the demo, then every template (shared/templates.ts), named and filled in
 * from the locale files by id.
 */
const shopOfSticker = (s: Sticker): Shop => s.spec?.shop ?? 'home';
type Sticker = { id: CommissionTemplate | 'demo'; label: string; fill: string; spec?: TemplateSpec };
const STICKERS: Sticker[] = [
  { id: 'demo', label: T.demo, fill: U.demoFill },
  ...TEMPLATES.map((t) => ({ id: t.id, label: T[t.id], fill: T[`${t.id}Fill`], spec: t })),
];
/**
 * What the slip says for the kinds that start from something in the shop (plan-2.0.md J14): the next day for flowers,
 * the book borrowed from the bookshop. Set each time before the form opens.
 */
export function setSlipFills(fills: Partial<Record<CommissionTemplate, string>>) {
  for (const s of STICKERS) {
    const f = s.id === 'demo' ? undefined : fills[s.id];
    if (f) s.fill = f;
  }
}
/** A kind's plain layout, named by the kind when it has its own word for it (`ui.layout.<id>Plain`), else the guide. */
const plainOf = (kind?: string) => (U.layout as Record<string, string>)[`${kind}Plain`] ?? U.layout.plain;
/** What a template says about the file, folder or photos it needs (`ui.templates.<id>Hint`). */
const hintOf = (id: string) => (T as Record<string, string>)[`${id}Hint`];
/** The blank in a template sentence (a Chinese or an English ellipsis), selected so typing replaces it. */
const BLANK = /\u2026\u2026|\.\.\./;

/**
 * The commission form. A row of stickers fills in a ready-made kind of commission (the demo is picked to begin with);
 * editing a document or tidying a folder also asks which file or folder, through the main process's dialog.
 */
/** What the commission form needs from the main process. */
/** As many of the latest works as the slip offers to take a look from. */
const LIKE_MOST = 60;
export type FormApi = Pick<LamplightApi, 'chooseSource' | 'chooseLent' | 'handOver' | 'pathsOf' | 'consult' | 'consultFinish' | 'connections' | 'desk' | 'changeDesk' | 'getMemory' | 'pasteMaterial' | 'pageMaterial' | 'privateBits' | 'maskMaterial' | 'previewSlip' | 'copyText' | 'shopState' | 'workFiles' | 'splitWant'>;
const L = U.lent;
const C = U.consult;
/** How long Adeng's last word in a talk stays up before the slip comes back filled in. */
const LAST_WORD_MS = 1600;
/** How long the signature shows on the hand-in card before the commission goes in (plan-1.8.md H8). */
const SIGN_MS = 700;

/** Why something couldn't be handed over, in the shop's words. */
export function refusalText(r: HandOver['refused'][number]): string {
  const key = r.why === 'too-big' ? 'tooBig' : r.why === 'too-many' ? 'tooMany' : r.why;
  return fill(U.materials[key], { name: r.name });
}

/** The commission form currently open, so files dropped anywhere on the shop land on it. */
let openForm: { add: (paths: string[] | null) => Promise<void> } | null = null;
export const commissionFormOpen = () => openForm;

/**
 * `month`: this month's cap and what went under it; once past eight tenths, the slip says what is left. `tier`: the model
 * in settings, which "More" can change for this one commission (plan-1.6.md F6). `handInFirst`: open on the hand-in
 * card rather than the slip (plan-1.8.md H8, Q-F11). `start`: what the slip says to begin with (plan-2.1.md K2).
 */
/** Text pasted into the slip from this long on may be better handed over as a file (plan-2.1.md K41). */
const LONG_PASTE = 600;
/** What the slip came to; `pile`: one commission for each of the materials (plan-2.1.md K25). */
export type PlacedForm = CommissionForm & { pile?: boolean; /** One commission for each of these, in place of the want (plan-2.1.md K50). */ wants?: string[]; /** Files that go with each of them (plan-2.1.md K204). */ withEach?: string[]; /** Not now but at this local time (K196). */ later?: string; /** The same thing made as these kinds of work too, each a commission of its own (plan-2.1.md K245). */ alsoAs?: TemplateId[] };
/** As many more as one slip can ask for. */
const ALSO_MOST = 3;
/** As many slips as one list may fill in. */
const MAX_LIST = 30;

/** So many days on at an hour, as a datetime-local box writes it. */
const localTime = (days: number, hour: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00`;
};
const withLater = (form: PlacedForm, at: string): PlacedForm => (at && !form.demo ? { ...form, later: at } : form);

export function showCommissionForm(api: FormApi, budgetUsd = 0, handed: HandOver = { items: [], refused: [] }, month = { capUsd: 0, spentUsd: 0 }, tier: ModelTier = DEFAULT_TIER, handInFirst = false, start?: SlipStart): Promise<PlacedForm | null> {
  return new Promise((resolve) => {
    // What the shop remembers, asked for once: after some years it is long, and most rows of the slip want a bit of it.
    const opening = Promise.all([api.desk(), api.getMemory()]);
    const want = el('textarea', { rows: 2, required: true }) as HTMLTextAreaElement;
    // The empty-box reminder in the shop's own words (and language), not the browser's.
    want.addEventListener('invalid', () => want.setCustomValidity(U.wantMissing));
    want.addEventListener('input', () => want.setCustomValidity(''));
    const details = el('input', { type: 'text', placeholder: U.detailsPlaceholder }) as HTMLInputElement;
    const audience = el('input', { type: 'text', placeholder: U.audiencePlaceholder, list: 'slip-readers' }) as HTMLInputElement;
    // Who it was for before (plan-2.1.md K205), the ones named most first.
    const readers = el('datalist', { id: 'slip-readers' });
    const readerChips = el('div.kind-chips.slip-readers', { role: 'group', 'aria-label': U.readers });
    void opening.then(([, { commissions }]) => {
      const by = new Map<string, number>();
      for (const c of commissions) if (c.form?.audience) by.set(c.form.audience, (by.get(c.form.audience) ?? 0) + 1);
      const names = [...by].reverse().sort((a, b) => b[1] - a[1]).map(([name]) => name).slice(0, 20);
      readers.replaceChildren(...names.map((name) => el('option', { value: name })));
      readerChips.replaceChildren(...names.slice(0, 5).map((name) => el('button.kind-chip', { type: 'button', title: name, onclick: () => { audience.value = name; } }, [...name].length > 14 ? `${[...name].slice(0, 13).join('')}\u2026` : name)));
    });
    const tiers = strings.ui.setup.modelTiers;
    const model = el('select.slip-model', {}, el('option', { value: '' }, fill(U.slipModelDefault, { tier: tiers[tier] })),
      ...MODEL_TIERS.map((t) => el('option', { value: t }, tiers[t]))) as HTMLSelectElement;
    // Each language named in itself, so that whoever is to read it can find it too (plan-2.1.md K187).
    const writes = el('select.slip-model', {}, el('option', { value: '' }, fill(U.slipWritesDefault, { language: strings.app.languageName })),
      ...WRITE_INS.map((w) => el('option', { value: w, lang: w }, new Intl.DisplayNames(w, { type: 'language' }).of(w) ?? w))) as HTMLSelectElement;
    // Not now but tonight, or tomorrow morning (plan-2.1.md K196).
    const laterAt = el('input', { type: 'datetime-local', hidden: true, 'aria-label': U.startAt.own }) as HTMLInputElement;
    const laterPick = el('select', { onchange: () => { laterAt.hidden = laterPick.value !== 'own'; if (!laterAt.hidden) { laterAt.value ||= localTime(1, 9); laterAt.focus(); } } },
      ...(['now', 'tonight', 'morning', 'own'] as const).map((k) => el('option', { value: k }, U.startAt[k]))) as HTMLSelectElement;
    const later = () => (laterPick.value === 'tonight' ? localTime(new Date().getHours() >= 22 ? 1 : 0, 22) : laterPick.value === 'morning' ? localTime(new Date().getHours() < 7 ? 0 : 1, 7) : laterPick.value === 'own' ? laterAt.value : '');
    // What this one may cost at most (plan-2.1.md K203).
    const cap = el('select', {}, el('option', { value: '' }, budgetUsd ? fill(U.slipCapDefault, { usd: formatUsd(budgetUsd) }) : U.slipCapNone), ...BUDGET_CHOICES.filter((c) => c > 0).map((c) => el('option', { value: c }, formatUsd(c)))) as HTMLSelectElement;
    // And then (plan-2.1.md K207): the next one, begun by itself with what comes back from this one.
    const afterWant = el('textarea', { rows: 2, maxlength: 2000, placeholder: U.after.hint, 'aria-label': U.after.label }) as HTMLTextAreaElement;
    const afterKind = el('select', { 'aria-label': U.after.kind }, el('option', { value: '' }, U.after.anyKind), ...STICKERS.filter((s) => s.spec && !s.spec.source).map((s) => el('option', { value: s.id }, s.label))) as HTMLSelectElement;
    // And the ones after that (plan-2.1.md K263): each can be read, changed and taken out.
    let afterThen: AfterStep[] = [];
    const thenList = el('ol.after-then', { hidden: true });
    const paintThen = () => {
      thenList.hidden = !afterThen.length;
      thenList.replaceChildren(...afterThen.map((s, i) => {
        const box = el('textarea', { rows: 2, maxlength: 2000, 'aria-label': fill(U.splitUp.step, { n: String(i + 3) }), oninput: () => { afterThen[i] = { ...afterThen[i], want: box.value }; } }) as HTMLTextAreaElement;
        box.value = s.want;
        return el('li', {}, box, el('span.hint', {}, s.template ? STICKERS.find((x) => x.id === s.template)?.label ?? '' : ''), el('button.link', { type: 'button', 'aria-label': fill(U.splitUp.dropStep, { n: String(i + 3) }), onclick: () => { afterThen.splice(i, 1); paintThen(); } }, U.splitUp.drop));
      }));
    };
    const afterRow = el('details.slip-more', {}, el('summary', {}, U.after.label), afterWant, afterKind, thenList) as HTMLDetailsElement;
    // A lot for one commission: Adeng takes it apart into steps, and the slip is filled in with them.
    const splitSaid = el('span.hint', { role: 'status' });
    const splitGo = el('button.link', { type: 'button', onclick: async () => {
      splitGo.disabled = true;
      splitSaid.textContent = U.splitUp.working;
      const r = await api.splitWant(want.value, details.value).catch(() => ({ end: 'trouble' as const }));
      splitGo.disabled = false;
      if ('end' in r) return void (splitSaid.textContent = strings.ui.askWork.end[r.end === 'noWords' ? 'trouble' : r.end]);
      if (r.steps.length < 2) return void (splitSaid.textContent = U.splitUp.one);
      const [first, second, ...then] = r.steps;
      const kind = STICKERS.find((x) => x.id === first.template);
      if (kind && chosen?.id !== kind.id) choose(kind);
      want.value = first.want;
      want.dispatchEvent(new Event('input'));
      afterWant.value = second.want;
      afterKind.value = second.template ?? '';
      afterThen = then;
      paintThen();
      afterRow.open = true;
      splitSaid.textContent = fill(U.splitUp.done, { n: String(r.steps.length) });
    } }, U.splitUp.open) as HTMLButtonElement;
    const splitRow = el('div.split-row', { hidden: true }, splitGo, ' ', splitSaid);
    // Which day "next Wednesday" is (plan-2.1.md K333), to be written in so that nobody has to work it out.
    const daysRow = el('div.split-row', { hidden: true, 'aria-live': 'polite' });
    const dayName = (day: string, more: Intl.DateTimeFormatOptions) => dateFormat({ month: 'long', day: 'numeric', ...(day.slice(0, 4) === String(new Date().getFullYear()) ? {} : { year: 'numeric' as const }), ...more }).format(new Date(`${day}T00:00:00`));
    const showDays = () => {
      const open = daysSaid(want.value, new Date()).filter((d) => !/^\s*[（(]/.test(want.value.slice(d.end)));
      const first = open.filter((d, i) => open.findIndex((x) => x.said === d.said) === i).slice(0, 3);
      const words = first.map((d) => fill(U.saidDays.is, { said: d.said, day: dayName(d.day, { weekday: 'short' }) })).join(U.saidDays.between);
      daysRow.hidden = !first.length;
      if (daysRow.dataset.words === words) return;
      daysRow.dataset.words = words;
      daysRow.replaceChildren(el('span.hint', {}, words), ' ', el('button.link', { type: 'button', onclick: () => {
        // From the last to the first, so that the places before stay where they are.
        for (const d of daysSaid(want.value, new Date()).reverse()) if (!/^\s*[（(]/.test(want.value.slice(d.end))) want.setRangeText(fill(U.saidDays.put, { day: dayName(d.day, {}) }), d.end, d.end, 'preserve');
        want.dispatchEvent(new Event('input'));
        want.focus();
      } }, U.saidDays.go));
    };
    want.addEventListener('input', showDays);
    const showSplit = () => { splitRow.hidden = needsSource() || chosen?.id === 'demo' || ([...want.value.trim()].length < SPLIT_FROM && !splitSaid.textContent); };
    want.addEventListener('input', showSplit);
    const afterOf = () => {
      if (!afterWant.value.trim()) return undefined;
      const then = afterThen.flatMap((s) => (s.want.trim() ? [{ ...s, want: s.want.trim() }] : []));
      return { want: afterWant.value.trim(), ...(afterKind.value ? { template: afterKind.value as CommissionTemplate } : {}), ...(then.length ? { then } : {}) };
    };
    // What must be in it, a line each (plan-2.1.md K190).
    const musts = el('textarea', { rows: 3, maxlength: MUSTS * (MUST_CHARS + 1), placeholder: U.musts.hint, 'aria-label': U.musts.label }) as HTMLTextAreaElement;
    const mustList = () => cleanMusts(musts.value.split('\n'));
    // What they mean to do, heard before they start (plan-2.1.md K194).
    const sketch = el('input', { type: 'checkbox' }) as HTMLInputElement;
    // A small piece of it first (plan-2.1.md K267).
    const sample = el('input', { type: 'checkbox' }) as HTMLInputElement;
    // The same thing made as other kinds of work too (plan-2.1.md K245).
    let alsoAs: TemplateId[] = [];
    const alsoName = (id: TemplateId) => (U.templates as Record<string, string>)[id];
    const alsoPick = el('select', { 'aria-label': U.alsoAs.pick, onchange: () => { const id = alsoPick.value as TemplateId; if (id && alsoAs.length < ALSO_MOST) alsoAs.push(id); paintAlso(true); } }) as HTMLSelectElement;
    const alsoChosen = el('span.kind-chips');
    const alsoCost = el('div.hint');
    const alsoRow = el('details.slip-more', {}, el('summary', {}, U.alsoAs.label), alsoChosen, alsoPick, alsoCost) as HTMLDetailsElement;
    const paintAlso = (moved = false) => {
      alsoAs = alsoAs.filter((id) => id !== chosen?.id);
      alsoRow.hidden = needsSource() || !!chosen?.spec?.photos || chosen?.id === 'demo';
      alsoPick.replaceChildren(el('option', { value: '' }, U.alsoAs.pick), ...FROM_AFAR.filter((id) => id !== chosen?.id && !alsoAs.includes(id)).map((id) => el('option', { value: id }, alsoName(id))));
      alsoPick.hidden = alsoAs.length >= ALSO_MOST;
      alsoChosen.replaceChildren(...alsoAs.map((id) => el('button.kind-chip', { type: 'button', 'aria-label': fill(U.alsoAs.drop, { kind: alsoName(id) }), onclick: () => { alsoAs = alsoAs.filter((x) => x !== id); paintAlso(true); } }, `${alsoName(id)} \u00D7`)));
      alsoCost.textContent = alsoAs.length ? (budgetUsd ? fill(U.alsoAs.cost, { usd: formatUsd(budgetUsd * alsoAs.length) }) : U.alsoAs.each) : U.alsoAs.hint;
      if (moved) (alsoPick.hidden ? alsoChosen.querySelector('button') : alsoPick)?.focus();
    };
    // What this kind of work always must have (plan-2.1.md K384): there as soon as the kind is chosen, unless something else is written already.
    let kindRules: KindRules = {};
    let ruled = '';
    const ruleSaid = el('span.hint', { role: 'status' });
    const ruleKeep = el('button.link', { type: 'button', onclick: async () => {
      if (!chosen || !isKind(chosen.id)) return;
      const same = musts.value.trim() !== '' && mustList().join('\n') === (kindRules[chosen.id] ?? []).join('\n');
      const desk = await api.changeDesk({ do: 'kindRules', kind: chosen.id, rules: same ? [] : mustList() });
      if (!desk) return;
      kindRules = desk.kindRules;
      ruled = (kindRules[chosen.id] ?? []).join('\n');
      ruleSaid.textContent = same ? U.kindRules.gone : fill(U.kindRules.kept, { kind: chosen.label });
      paintRules();
    } }) as HTMLButtonElement;
    const paintRules = () => {
      const kind = chosen && isKind(chosen.id) ? chosen.id : null;
      const list = mustList();
      ruleKeep.hidden = !kind || !list.length;
      if (kind) ruleKeep.textContent = fill(list.join('\n') === (kindRules[kind] ?? []).join('\n') ? U.kindRules.drop : U.kindRules.keep, { kind: chosen!.label });
    };
    const putRules = () => {
      if (musts.value.trim() && musts.value !== ruled) return paintRules();
      const rules = chosen && isKind(chosen.id) ? kindRules[chosen.id] ?? [] : [];
      if (musts.value !== rules.join('\n')) { musts.value = ruled = rules.join('\n'); mustRow.open = !!rules.length; ruleSaid.textContent = rules.length ? fill(U.kindRules.here, { kind: chosen!.label }) : ''; }
      paintRules();
    };
    musts.addEventListener('input', () => { ruleSaid.textContent = ''; paintRules(); });
    const mustRow = el('details.slip-more', {}, el('summary', {}, U.musts.label), musts, el('div', {}, ruleKeep, ' ', ruleSaid)) as HTMLDetailsElement;
    let chosen: Sticker | null = STICKERS[0];
    let source: { path: string; name: string } | null = null;
    const sourceName = el('span.source-name');
    const sourceHint = el('div.hint.source-hint');
    const pickButton = el('button', { type: 'button', onclick: () => void pick() }) as HTMLButtonElement;
    const sourceRow = el('div.source-row', {}, el('div.source-line', {}, pickButton, sourceName), sourceHint);
    const chips = STICKERS.map((t) => el('button.template-chip', { type: 'button', onclick: () => choose(t) }, t.label) as HTMLButtonElement);
    const kinds = kindRow(STICKERS.map((s) => ({ id: s.id, label: s.label, fill: s.fill, shop: shopOfSticker(s) })), chips, async (kind, on) => (await api.changeDesk({ do: 'starKind', kind, on }))?.kinds ?? null);
    let handedIn = false;
    // The files that go in with every slip (plan-2.1.md K204), each to be left out this once.
    let standing: Material[] = [];
    const leftOut = new Set<string>();
    const standRow = el('div.material-standing', { hidden: true });
    const paintStanding = async (always?: string[]) => {
      const paths = always ?? (await api.desk()).always;
      const got = paths.length ? await api.handOver(paths, []) : { items: [], refused: [] };
      standing = got.items;
      standRow.hidden = !paths.length;
      standRow.replaceChildren(el('span.material-label', {}, U.materials.standing), ...standing.map((m) => {
        const box = el('input', { type: 'checkbox', checked: !leftOut.has(m.path), onchange: () => { if (box.checked) leftOut.delete(m.path); else leftOut.add(m.path); } }) as HTMLInputElement;
        return el('span', {}, el('label.toggle', {}, box, m.name), el('button.material-remove', { type: 'button', 'aria-label': fill(U.materials.standingDrop, { name: m.name }), onclick: () => void standFile(m.path, false) }, '\u00D7'));
      }), ...got.refused.map((r) => el('span.hint', {}, refusalText(r))));
      // One that has been moved away would be asked for again each time: it goes.
      for (const p of got.refused.length ? paths.filter((x) => !standing.some((m) => m.path === x)) : []) void api.changeDesk({ do: 'alwaysFile', path: p, on: false });
    };
    const standFile = async (path: string, on: boolean) => { const next = await api.changeDesk({ do: 'alwaysFile', path, on }); if (next) void paintStanding(next.always); };
    void paintStanding();
    const withStanding = (form: PlacedForm): PlacedForm => {
      const paths = standing.filter((m) => !leftOut.has(m.path) && !form.materials?.includes(m.path)).map((m) => m.path);
      return form.demo || form.inPlace || !paths.length ? form : { ...form, withEach: paths };
    };
    const placedNow = (placed: PlacedForm | null) => { const form = placed && withStanding(placed); handedIn = form !== null; openForm = null; resolve(form); closePanel(); };
    const done = (placed: PlacedForm | null) => (placed ? unlessUrgent([placed.want, placed.details ?? '', ...(placed.wants ?? [])].join('\n'), () => placedNow(placed)) : placedNow(null));

    const materialHint = el('div.hint', {}, U.materials.hint);
    // A card one writes oneself, at no cost (plan-2.1.md D45): asked for where the staff would make one.
    const ownCard = el('button.link.own-card', { type: 'button', hidden: true, onclick: () => { done(null); openTool('greeting'); } }, strings.ui.pages.ownCard);
    // Files handed over with the commission: a row of name tags, each can be taken back.
    let materials: Material[] = [];
    const tags = el('div.material-tags');
    /** What each one is, by its path (plan-2.1.md K192). */
    const materialSays = new Map<string, string>();
    let sayingOf: string | null = null;
    const materialNote = el('div.hint.material-note', { role: 'status' });
    const showMaterials = (refused: HandOver['refused'] = []) => {
      if (!materials.some((m) => m.path === sayingOf)) sayingOf = null;
      tags.replaceChildren(...materials.map((m) => el('span.material-tag', {}, m.name,
        el('button.link.material-say', { type: 'button', 'aria-expanded': String(sayingOf === m.path), title: materialSays.get(m.path) ?? U.materials.sayHint, onclick: () => { sayingOf = sayingOf === m.path ? null : m.path; showMaterials(); tags.querySelector<HTMLInputElement>('.material-words')?.focus(); } }, materialSays.get(m.path) ? U.materials.said : U.materials.say),
        el('button.material-remove', { type: 'button', 'aria-label': fill(U.materials.remove, { name: m.name }), onclick: () => {
          materials = materials.filter((x) => x !== m);
          showMaterials();
        } }, '\u00D7'))));
      const of = materials.find((m) => m.path === sayingOf);
      if (of) {
        const words = el('input.material-words', { type: 'text', maxlength: 200, value: materialSays.get(of.path) ?? '', placeholder: U.materials.sayHint, 'aria-label': fill(U.materials.sayOf, { name: of.name }), oninput: () => { if (words.value.trim()) materialSays.set(of.path, words.value.trim()); else materialSays.delete(of.path); }, onkeydown: (e: KeyboardEvent) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); sayingOf = null; showMaterials(); } }) as HTMLInputElement;
        tags.append(words);
        // Something pasted has no place of its own to be fetched from next time.
        if (!/[\\/]pasted[\\/]/.test(of.path)) {
          const stay = el('input', { type: 'checkbox', checked: standing.some((m) => m.path === of.path), onchange: () => void standFile(of.path, stay.checked) }) as HTMLInputElement;
          tags.append(el('label.toggle', {}, stay, U.materials.stand));
        }
      }
      materialNote.textContent = sentences(...refused.map(refusalText));
      materialNote.classList.toggle('warn', refused.length > 0);
      tags.append(privacy);
      void lookThrough();
      paintPile();
      // On the hand-in card too, while it is open there.
      if (!handView.hidden) drawHand();
    };
    const add = async (paths: string[] | null) => took(await api.handOver(paths, materials));
    // Numbers in them that may not be meant for anyone else (plan-2.1.md K222): said, with a way to hand in a copy without.
    const privacy = el('div.material-private', { role: 'status' });
    const lookThrough = async () => {
      const paths = materials.map((m) => m.path);
      const bits = paths.length ? await api.privateBits(paths) : [];
      if (paths.join() !== materials.map((m) => m.path).join()) return;
      const V = U.materials.privacy;
      privacy.replaceChildren(...bits.map((b) => {
        const name = materials.find((m) => m.path === b.path)?.name ?? '';
        const said = el('span.hint.warn', {}, fill(V.has, { name, list: b.found.map((f) => fill(V.kinds[f.kind], { n: String(f.n) })).join(strings.app.listSeparator) }));
        return el('div', {}, said, ' ', b.canMask ? el('button.link', { type: 'button', title: b.found.flatMap((f) => f.some).join(strings.app.listSeparator), onclick: async () => {
          const copy = await api.maskMaterial(b.path);
          if (!copy) { said.textContent = V.cannot; return; }
          const words = materialSays.get(b.path);
          if (words) materialSays.set(copy.path, words);
          materials = materials.map((m) => (m.path === b.path ? copy : m));
          showMaterials();
          materialNote.textContent = fill(b.found[0].kind === 'place' ? V.placeGone : V.masked, { name });
        } }, b.found[0].kind === 'place' ? V.dropPlace : V.mask) : el('span.hint', {}, V.byHand));
      }));
    };
    const took = (r: HandOver) => {
      materials = [...materials, ...r.items];
      showMaterials(r.refused);
      if (!r.items.length) return;
      sfx('open');
      // A reminder to hand something over has been answered.
      materialHint.textContent = materialsHint();
      materialHint.classList.remove('warn');
    };
    // The same work for each of them, one slip apiece (plan-2.1.md K25). Not in a lent folder, where there is one round at a time.
    const pile = el('input', { type: 'checkbox', onchange: () => paintPile() }) as HTMLInputElement;
    const pileWords = el('span', {});
    const pileRow = el('label.toggle.material-pile', { hidden: true }, pile, pileWords);
    const paintPile = () => {
      pileRow.hidden = materials.length < 2;
      pileWords.textContent = fill(pile.checked && budgetUsd ? U.materials.pileCost : U.materials.pile, { n: String(materials.length), usd: formatUsd(budgetUsd * materials.length) });
    };
    // Two goes at the same thing (plan-2.1.md K61): the second is asked for another idea of it. One will do in the user's own folder.
    const twice = el('input', { type: 'checkbox', onchange: () => paintTwice() }) as HTMLInputElement;
    const twiceWords = el('span', {});
    const paintTwice = () => { twiceWords.textContent = twice.checked && budgetUsd ? fill(U.two.cost, { usd: formatUsd(budgetUsd * 2) }) : U.two.ask; };
    const twiceRow = el('label.toggle.slip-twice', {}, twice, twiceWords);
    paintTwice();
    // What was handed in lately (plan-2.1.md K81), one click each; what is on the slip already is not offered.
    const latelyRow = el('div.lately-files', { hidden: true, role: 'group', 'aria-label': U.materials.lately });
    const lately = el('button.link', { type: 'button', hidden: true, 'aria-expanded': 'false', onclick: () => { latelyRow.hidden = !latelyRow.hidden; lately.setAttribute('aria-expanded', String(!latelyRow.hidden)); void paintLately(); } }, U.materials.lately);
    const nameOfPath = (p: string) => p.split(/[\\/]/).pop() ?? p;
    const paintLately = async (from?: Desk) => {
      const { files } = from ?? await api.desk();
      lately.hidden = !files.length;
      const left = files.filter((f) => !materials.some((m) => m.path === f.path));
      latelyRow.replaceChildren(...left.map((f) => el('button.kind-chip', { type: 'button', title: f.path, onclick: async () => { await add([f.path]); void paintLately(); } }, nameOfPath(f.path))),
        el('button.link', { type: 'button', onclick: async () => { const next = await api.changeDesk({ do: 'forgetFiles' }); latelyRow.hidden = true; if (next) void paintLately(next); } }, U.materials.forget));
    };
    void opening.then(([desk]) => paintLately(desk));
    // One of the user's own works, handed over for how it looks (plan-2.1.md K236): its file goes in as a material that says so.
    const likeRow = el('div.material-like', { hidden: true });
    const likeOpen = el('button.link.material-old', { type: 'button', hidden: true, 'aria-expanded': 'false', onclick: async () => {
      likeRow.hidden = !likeRow.hidden;
      likeOpen.setAttribute('aria-expanded', String(!likeRow.hidden));
      if (likeRow.hidden) return;
      const works = (await api.shopState()).works.filter((w) => w.hasMain && !w.away);
      const L = U.materials.like;
      if (!works.length) return likeRow.replaceChildren(el('span.hint', {}, L.none));
      const pick = el('select', { 'aria-label': L.open }, ...works.slice(0, LIKE_MOST).map((w) => el('option', { value: w.id }, `${w.star ? '\u2605 ' : ''}${w.title} \u00B7 ${w.date}`))) as HTMLSelectElement;
      likeRow.replaceChildren(pick, ' ', el('button', { type: 'button', onclick: async () => {
        const w = works.find((x) => x.id === pick.value)!;
        const [file] = await api.workFiles([w.id]);
        const got = file ? await api.handOver([file], materials) : { items: [], refused: [] };
        if (!file) { likeRow.replaceChildren(el('span.hint.warn', {}, strings.ui.shelf.gone)); return; }
        for (const m of got.items) materialSays.set(m.path, L.says);
        took(got);
        likeRow.hidden = true;
        likeOpen.setAttribute('aria-expanded', 'false');
      } }, L.go));
      pick.focus();
    } }, U.materials.like.open);
    // What is kept in the shop itself, a copy of one part of it for the staff (plan-2.1.md K417): the accounts, the days, the recipes.
    const ownRow = el('div.lately-files', { hidden: true, role: 'group', 'aria-label': U.materials.own.open });
    const ownOpen = el('button.link.material-own', { type: 'button', hidden: true, 'aria-expanded': 'false', onclick: async () => {
      ownRow.hidden = !ownRow.hidden;
      ownOpen.setAttribute('aria-expanded', String(!ownRow.hidden));
      if (ownRow.hidden) return;
      const [desk, memory] = await Promise.all([api.desk(), api.getMemory()]);
      const parts = ownParts(desk, new Map(memory.projects.map((p) => [p.id, p.title])));
      ownRow.replaceChildren(el('span.hint', {}, parts.length ? U.materials.own.hint : U.materials.own.none), ...parts.map((p) => el('button.kind-chip', { type: 'button', onclick: async (e: Event) => {
        const chip = e.currentTarget as HTMLButtonElement;
        took(await api.pasteMaterial(partText(p), materials, p.title));
        chip.remove();
      } }, p.title)));
    } }, U.materials.own.open);
    // Neither is offered in a new shop, where there is no old work and nothing kept yet.
    void opening.then(([desk, memory]) => {
      likeOpen.hidden = !memory.commissions.some((c) => c.result === 'done' && c.main && !c.away);
      ownOpen.hidden = !keepsAny(desk);
    });
    const materialRow = el('div.material-row', {},
      el('div.material-head', {}, el('span.material-label', {}, U.materials.label),
        el('button.link.material-add', { type: 'button', onclick: () => void add(null) }, U.materials.add), lately, likeOpen, ownOpen),
      likeRow,
      ownRow,
      latelyRow,
      tags, standRow, pileRow, materialNote, materialHint, twiceRow);

    // "This one may use:" (road-to-1.3.md C4): the connections not paused, none ticked until the user ticks one.
    const ticked = new Set<string>();
    const linkRow = el('div.connection-row', { hidden: true });
    void api.connections().then((view) => {
      const usable = view.list.filter((c) => !c.paused);
      // None while the user has paused them all in settings (C6).
      if (!usable.length || view.allPaused) return;
      linkRow.replaceChildren(el('span.material-label', {}, strings.ui.connections.slipLine), ...usable.map((c) => {
        const box = el('input', { type: 'checkbox', value: c.id }) as HTMLInputElement;
        box.addEventListener('change', () => { if (box.checked) ticked.add(c.id); else ticked.delete(c.id); });
        return el('label.connection-tick', {}, box, c.label);
      }));
      linkRow.hidden = false;
    });

    // "Work in a folder I already have" (road-to-1.1.md A6). Not for the demo, nor a template that brings its own file
    // or folder, nor the album, whose photos are handed over: those land in the shop's own folder.
    let lent: { path: string; name: string } | null = null;
    const lentPick = el('button.link.lent-pick', { type: 'button', onclick: () => void pickLent() }) as HTMLButtonElement;
    const lentName = el('span.lent-name');
    const lentHint = el('div.hint.lent-hint', { role: 'status' });
    const lentRow = el('div.lent-row', {}, el('div.lent-line', {}, lentPick, lentName), lentHint);
    const canLend = () => chosen?.id !== 'demo' && !chosen?.spec?.source && !chosen?.spec?.photos;
    const lending = () => (canLend() ? lent : null);
    const showLent = () => {
      lentRow.hidden = !canLend();
      lentPick.textContent = lent ? L.pickAnother : L.pick;
      lentName.replaceChildren(...(lent ? [el('span.material-tag', {}, lent.name,
        el('button.material-remove', { type: 'button', 'aria-label': fill(L.remove, { name: lent.name }), onclick: () => { lent = null; showLent(); } }, '\u00D7'))] : []));
      lentHint.textContent = lent ? L.picked : '';
      lentHint.classList.remove('warn');
      // What is handed over would be copied in among the user's own files, so a lent folder takes none.
      materialRow.hidden = Boolean(lending());
    };
    const pickLent = async () => {
      const r = await api.chooseLent();
      if (!r) return;
      lent = 'error' in r ? null : r;
      showLent();
      if (!('error' in r)) return;
      lentHint.textContent = r.error === 'broad' ? L.broad : L.tooBig;
      lentHint.classList.add('warn');
    };

    // A kind that comes in more than one layout (plan-1.8.md H6): its plain one, or one of its own, picked here.
    let layout: TemplateLayout | undefined;
    // How it should look (plan-2.1.md K235): a small drawing of each, and none until one is picked.
    let look: LookId | undefined;
    const lookChips = el('div.look-chips', { role: 'group', 'aria-label': U.looks.label });
    const paintLooks = () => {
      lookChips.replaceChildren(...LOOK_IDS.map((id) => {
        const { paper, ink, accent, soft } = LOOKS[id];
        const bar = (width: number, color: string, tall = 3) => el('i', { style: `width:${width}%;height:${tall}px;background:${color}` });
        return el('button.look-chip', { type: 'button', 'aria-pressed': String(look === id), title: U.looks.about[id], onclick: () => { look = look === id ? undefined : id; paintLooks(); lookChips.querySelectorAll<HTMLElement>('button')[LOOK_IDS.indexOf(id)].focus(); } },
          el('span.look-paper', { 'aria-hidden': 'true', style: `background:${paper}` }, bar(62, ink, 5), bar(30, accent), bar(88, soft, 9), bar(74, ink, 2), bar(50, ink, 2)), el('span', {}, U.looks.names[id]));
      }));
      lookRow.querySelector('summary')!.textContent = look ? fill(U.looks.picked, { name: U.looks.names[look] }) : U.looks.label;
    };
    const lookRow = el('details.slip-more', {}, el('summary', {}, U.looks.label), lookChips) as HTMLDetailsElement;
    paintLooks();
    const layoutChips = el('span.layout-chips');
    const layoutHint = el('div.hint.layout-hint');
    const layoutRow = el('div.layout-row', { hidden: true }, el('div.layout-line', {}, el('span.material-label', {}, U.layout.label), layoutChips), layoutHint);
    const showLayouts = () => {
      const own = chosen?.spec?.layouts ?? [];
      if (layout && !own.includes(layout)) layout = undefined;
      layoutRow.hidden = !own.length;
      layoutChips.replaceChildren(...[undefined, ...own].map((l) => {
        const chip = el('button.layout-chip', { type: 'button', 'aria-pressed': String(layout === l), onclick: () => { layout = l; showLayouts(); } }, l ? U.layout[l] : plainOf(chosen?.id));
        chip.classList.toggle('on', layout === l);
        return chip;
      }));
      layoutHint.textContent = layout ? U.layout[`${layout}Hint`] : '';
    };

    const needsSource = () => Boolean(chosen?.spec?.source);
    /** The info cards that go in by themselves follow the shop (plan-2.1.md K138); set once the cards are read. */
    let cardsFor: () => void = () => {};
    // What was said about work of this kind before (plan-2.1.md K147): goes along unless it is clicked off.
    const lessonRow = el('div.info-row', { hidden: true });
    let lessons: string[] = [];
    const showLessons = () => {
      const all = chosen?.id === 'demo' ? [] : lessonsFor(past, chosen?.id);
      lessons = [...all];
      lessonRow.hidden = !all.length;
      lessonRow.replaceChildren(el('span.material-label', {}, D.lessons), ...all.map((words) => {
        const chip = el('button.kind-chip', { type: 'button', 'aria-pressed': 'true', onclick: () => { lessons = lessons.includes(words) ? lessons.filter((x) => x !== words) : [...lessons, words]; chip.setAttribute('aria-pressed', String(lessons.includes(words))); } }, words);
        return chip;
      }));
    };
    // What to hand over: a template that needs no file or folder may say what helps (photos for the album, an old résumé).
    const materialsHint = () => (chosen && !needsSource() && hintOf(chosen.id)) || U.materials.hint;
    // What this kind came to before (plan-2.1.md K30), under the cap at the foot of the slip.
    const before = el('div.hint.slip-before', {});
    let past: CommissionMemo[] = [];
    const showBefore = () => {
      const e = chosen?.id === 'demo' ? null : estimate(past, chosen?.id);
      before.textContent = !e ? '' : e.usd !== null && e.minutes !== null ? fill(U.before.both, { n: String(e.n), usd: formatUsd(e.usd), m: String(e.minutes) })
        : e.usd !== null ? fill(U.before.usd, { n: String(e.n), usd: formatUsd(e.usd) }) : fill(U.before.minutes, { n: String(e.n), m: String(e.minutes) });
    };
    void opening.then(([desk, m]) => { past = m.commissions; showBefore(); showLessons(); kinds.know(past, desk.kinds); kindRules = desk.kindRules; putRules(); });
    let lessonsOf: Sticker | null = chosen;
    const helper = slipHelper(want, () => chosen?.id);
    // Written down with no kind picked: the kind it sounds like is offered, and what was written stays (plan-2.1.md K531).
    const soundsRow = el('div.try-row', { role: 'status', hidden: true });
    const turnedDown = new Set<string>();
    const showLike = () => {
      const said = want.value.trim();
      const id = chosen || !said || STICKERS.some((s) => s.fill === said) ? null : kindLike(said);
      const s = id && !turnedDown.has(id) ? STICKERS.find((x) => x.id === id) : undefined;
      soundsRow.hidden = !s;
      if (s && soundsRow.dataset.kind !== s.id) soundsRow.replaceChildren(el('span.hint', {}, U.kindLike.sounds), el('button.try-chip', { type: 'button', onclick: () => choose(s) }, fill(U.kindLike.pick, { kind: s.label })), el('button.link', { type: 'button', onclick: () => { turnedDown.add(s.id); showLike(); want.focus(); } }, U.kindLike.no));
      soundsRow.dataset.kind = s?.id ?? '';
    };
    // Something in town does it already, and for nothing: said beside a short line, before it becomes a commission (docs/clinic.md).
    const nearRow = el('div.try-row', { role: 'status', hidden: true });
    let inTown: Awaited<ReturnType<typeof placedTools>> = [];
    const showNear = () => {
      const said = want.value.trim();
      const short = [...said].length <= (/[\u4e00-\u9fff]/.test(said) ? 16 : 48);
      const t = !chosen && said && short && !MADE_UP.test(said) && soundsRow.hidden ? heardIn(inTown, said, 1, 2)[0] : undefined;
      nearRow.hidden = !t;
      if (t && nearRow.dataset.tool !== t.id) nearRow.replaceChildren(el('span.hint', {}, fill(U.kindLike.near, { place: strings.ui.town.shops[placeOf(t.id)!] })), el('button.try-chip', { type: 'button', onclick: () => openTool(t.id) }, t.name));
      nearRow.dataset.tool = t?.id ?? '';
    };
    void placedTools().then((list) => { inTown = list; showNear(); });
    const refresh = () => {
      showLike();
      showNear();
      helper.draw();
      showSplit();
      showBefore();
      chips.forEach((c, i) => c.classList.toggle('on', STICKERS[i] === chosen));
      kinds.pick(chosen?.id ?? null);
      cardsFor();
      if (chosen !== lessonsOf) { lessonsOf = chosen; showLessons(); }
      ownCard.hidden = chosen?.id !== 'card';
      sourceRow.hidden = !needsSource();
      const kind = chosen?.spec?.source?.kind;
      pickButton.textContent = kind === 'folder' ? T.chooseFolder : kind === 'repo' ? T.chooseRepo : T.chooseFile;
      sourceName.textContent = source?.name ?? '';
      sourceHint.textContent = needsSource() ? hintOf(chosen!.id) : '';
      sourceHint.classList.remove('warn');
      materialHint.textContent = materialsHint();
      materialHint.classList.remove('warn');
      showLent();
      showLayouts();
      paintAlso();
    };
    // Picking a sticker again puts it back; text the user already wrote is only replaced if it was a template's.
    const choose = (t: Sticker) => {
      const untouched = !want.value.trim() || STICKERS.some((x) => x.fill === want.value);
      if (chosen === t) turnedDown.add(t.id);
      chosen = chosen === t ? null : t;
      source = null;
      if (untouched) want.value = chosen?.fill ?? '';
      refresh();
      putRules();
      want.focus();
      const blank = BLANK.exec(want.value);
      if (untouched && blank) want.setSelectionRange(blank.index, blank.index + blank[0].length);
    };
    const pick = async () => {
      const r = await api.chooseSource(chosen!.id as CommissionTemplate);
      if (!r) return;
      if ('error' in r) {
        sourceHint.textContent = r.error === 'macros' ? T.macros : r.error === 'empty' ? T.empty : r.error === 'old' ? T.old : r.error === 'noGit' ? T.noGit : r.error === 'notRepo' ? T.notRepo : T.tooBig;
        sourceHint.classList.add('warn');
        return;
      }
      source = r;
      refresh();
    };

    // A talk with Adeng first (road-to-1.2.md B4): the slip turns into a chat, and "write it up" fills the slip in for the
    // user to look over. Only the names of the files handed over go to Claude.
    let talkId: string | null = null;
    const consultNote = el('div.hint.consult-note', { role: 'status' });
    const talkLog = el('div.consult-log', { role: 'log' });
    const say = el('textarea.consult-say', { rows: 2, placeholder: C.placeholder, 'aria-label': C.inputLabel }) as HTMLTextAreaElement;
    const sendButton = el('button.consult-send', { type: 'button', onclick: () => void send() }, C.send) as HTMLButtonElement;
    const finishButton = el('button.consult-finish', { type: 'button', disabled: true, onclick: () => void finish() }, C.finish) as HTMLButtonElement;
    const backButton = el('button.consult-back', { type: 'button', onclick: () => showTalk(false) }, C.back) as HTMLButtonElement;
    const talkView = el('div.consult', { hidden: true },
      el('div.card-title', {}, C.title),
      withPortrait('adeng', 'calm', el('div.hint', {}, fill(C.limits, { cap: formatUsd(CONSULT_CAP_USD), n: String(CONSULT_MESSAGES) }))),
      talkLog,
      el('div.consult-input', {}, say, sendButton),
      el('div.actions', {}, backButton, finishButton));
    const line = (who: 'you' | 'adeng', text: string, waiting = false) => {
      const node = el(`div.consult-line.${who}${waiting ? '.waiting' : ''}`, {}, waiting ? null : el('b', {}, who === 'adeng' ? strings.actors.adeng : C.you), text);
      talkLog.append(node);
      talkLog.scrollTop = talkLog.scrollHeight;
      return node;
    };
    // While Adeng answers nothing else can be said; the slip can be written up once there has been a reply.
    const busy = (on: boolean) => {
      for (const b of [say, sendButton, backButton]) b.disabled = on;
      finishButton.disabled = on || !talkId;
    };
    const showTalk = (on: boolean) => {
      for (const part of slip) part.hidden = on;
      talkView.hidden = !on;
      form.setAttribute('aria-label', on ? C.title : U.commissionTitle);
      (on ? say : want).focus();
    };
    const openTalk = () => {
      if (!talkLog.childElementCount) line('adeng', C.hello);
      showTalk(true);
    };
    const fillFrom = (brief: ConsultBrief) => {
      talkId = brief.consult;
      chosen = STICKERS.find((s) => s.id === brief.template) ?? null;
      source = null;
      want.value = brief.want;
      details.value = brief.details ?? '';
      audience.value = brief.audience ?? '';
      refresh();
      consultNote.textContent = brief.fromChat ? C.filledChat : C.filled;
      showTalk(false);
      // The note on what Adeng wrote sits over the want, both in view even on the smallest window.
      consultNote.scrollIntoView({ block: 'start' });
    };
    // The cap reached, or no answer: Adeng says so, and the slip comes back with what was said.
    const lastWord = async (brief: ConsultBrief) => {
      if (brief.end) {
        line('adeng', brief.end === 'cap' ? C.cap : C.trouble);
        await new Promise((r) => setTimeout(r, LAST_WORD_MS));
      }
      fillFrom(brief);
    };
    const send = () => { const text = say.value.trim(); if (text) unlessUrgent(text, () => void tell(text)); };
    const tell = async (text: string) => {
      say.value = '';
      line('you', text);
      const thinking = line('adeng', C.thinking, true);
      busy(true);
      const r = await api.consult(talkId, text, materials.map((m) => m.name));
      thinking.remove();
      talkId = r.id;
      if ('brief' in r) await lastWord(r.brief);
      else line('adeng', r.reply);
      busy(false);
      if (!talkView.hidden) say.focus();
    };
    const finish = async () => {
      const writing = line('adeng', C.writing, true);
      busy(true);
      const brief = await api.consultFinish(talkId!);
      writing.remove();
      await lastWord(brief);
      busy(false);
    };
    // Enter says it; Shift+Enter starts a new line.
    say.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      void send();
    });

    // Handing in without typing (plan-1.8.md H8): materials dragged onto the card, a kind picked from the sample shelf,
    // Adeng's questions answered with a click, and the slip he writes up signed. The same commission comes out as the slip
    // would make from the same things typed in (shared/handin.ts).
    const H = U.handin;
    const budgetText = sentences(budgetUsd ? fill(U.budgetCap, { cap: formatUsd(budgetUsd) }) : U.budgetNoCap,
      month.capUsd && month.spentUsd >= WARN_SHARE * month.capUsd ? fill(U.budgetLeft, { left: formatUsd(Math.max(0, month.capUsd - month.spentUsd)), cap: formatUsd(month.capUsd) }) : null);
    type HandStep = 'bag' | 'shelf' | 'topic' | 'own' | 'layout' | 'audience' | 'ask' | 'slip';
    let handStep: HandStep = 'bag';
    let picks: Partial<HandInPicks> = {};
    const handView = el('div.handin', { hidden: true });
    const handNote = el('div.hint.handin-note', { role: 'status' });
    const kindName = (id: TemplateId) => (U.templates as Record<string, string>)[id];
    const answer = (label: string, onclick: () => void, kind = '') => el(`button.handin-answer${kind}`, { type: 'button', onclick }, label);
    const answers = (...buttons: HTMLElement[]) => el('div.handin-answers', {}, ...buttons);
    const adengSays = (text: string) => withPortrait('adeng', 'calm', el('div.handin-say', {}, text));
    const go = (step: HandStep) => {
      handStep = step;
      handNote.textContent = '';
      handNote.classList.remove('warn');
      drawHand();
    };
    const afterTopic = () => go(picks.template && templateOf(picks.template).layouts?.length ? 'layout' : 'audience');
    const pickKind = (id: TemplateId) => {
      // An album is made from photos: they come first.
      if (templateOf(id).photos && !materials.some((m) => isPicture(m.name))) {
        handNote.textContent = H.needPhotos;
        handNote.classList.add('warn');
        return;
      }
      picks = { template: id };
      go('topic');
    };
    const handSlip = () => {
      const k = picks.template!;
      const rows: [string, string][] = [
        [H.rows.kind, kindName(k) + (picks.layout ? ` · ${U.layout[picks.layout]}` : '')],
        [H.rows.want, picks.want ?? ''],
        [H.rows.audience, picks.audience ? H.audience[picks.audience] : H.rows.none],
        [H.rows.details, picks.ask && picks.ask !== 'none' ? H.asks[picks.ask] : H.rows.none],
        [H.rows.materials, materials.map((m) => m.name).join(', ') || H.rows.none],
      ];
      return el('dl.handin-slip', {}, ...rows.flatMap(([dt, dd]) => [el('dt', {}, dt), el('dd', {}, dd)]));
    };
    const sign = () => {
      const filled = handInForm({ ...picks, materials: materials.map((m) => m.path) } as HandInPicks, H);
      unlessUrgent(filled.want, () => {
        handView.classList.add('signed');
        handNote.textContent = H.signed;
        sfx('open');
        setTimeout(() => placedNow(filled), SIGN_MS);
      });
    };
    const drawHand = () => {
      const k = picks.template;
      let body: HTMLElement[];
      switch (handStep) {
        case 'bag':
          body = [adengSays(H.bagSay), el('div.material-tags', {}, ...materials.map((m) => el('span.material-tag', {}, m.name))),
            el('div.hint.material-note', { role: 'status' }, materialNote.textContent ?? ''),
            answers(answer(H.bagPick, () => void add(null)), answer(materials.length ? H.bagNext : H.bagNone, () => go('shelf'), '.handin-next'))];
          break;
        case 'shelf':
          body = [adengSays(H.shelfSay), el('div.handin-shelf', {}, ...HANDIN_KINDS.map((id) =>
            el('button.handin-sample', { type: 'button', 'data-kind': id, onclick: () => pickKind(id) }, workIconEl(id), el('span', {}, kindName(id)))))];
          break;
        case 'topic':
          body = [adengSays(H.topicSay), answers(...(H.examples as Record<string, string[]>)[k!].map((w) => answer(w, () => { picks.want = w; afterTopic(); })),
            answer(H.own, () => go('own'), '.handin-own'))];
          break;
        case 'own': {
          // No ready answer fits: typed after all, starting from the kind's own wording.
          const box = el('textarea.handin-write', { rows: 2, 'aria-label': H.topicSay }) as HTMLTextAreaElement;
          box.value = (U.templates as Record<string, string>)[`${k}Fill`] ?? '';
          body = [adengSays(H.topicSay), box, answers(answer(H.ownDone, () => {
            if (!box.value.trim()) { box.focus(); return; }
            picks.want = box.value;
            afterTopic();
          }, '.handin-next'))];
          setTimeout(() => box.focus());
          break;
        }
        case 'layout':
          body = [adengSays(H.layoutSay), answers(...[undefined, ...(templateOf(k!).layouts ?? [])].map((l) =>
            answer(l ? U.layout[l] : plainOf(k), () => { picks.layout = l; go('audience'); })))];
          break;
        case 'audience':
          body = [adengSays(H.audienceSay), answers(...AUDIENCES.map((a) => answer(H.audience[a], () => { picks.audience = a; go('ask'); })))];
          break;
        case 'ask':
          body = [adengSays(H.askSay), answers(...ASKS.map((a) => answer(H.asks[a], () => { picks.ask = a; go('slip'); })))];
          break;
        case 'slip':
          body = [adengSays(H.slipSay), handSlip(), el('div.hint.budget-note', {}, budgetText),
            el('div.actions', {}, el('button.handin-again', { type: 'button', onclick: () => { picks = {}; go('bag'); } }, H.again),
              el('button.handin-sign', { type: 'button', onclick: sign }, H.sign))];
          break;
      }
      handView.replaceChildren(el('div.card-title', {}, H.title), ...body, handNote,
        el('button.link.handin-to-slip', { type: 'button', onclick: () => showHand(false) }, H.toSlip));
    };
    const showHand = (on: boolean) => {
      for (const part of slip) part.hidden = on;
      handView.hidden = !on;
      form.setAttribute('aria-label', on ? H.title : U.commissionTitle);
      if (!on) { want.focus(); return; }
      go(handStep);
      handView.querySelector<HTMLButtonElement>('button.handin-answer, button.handin-sample, button.handin-sign')?.focus();
    };

    // Slips saved to use again (plan-2.1.md K2): one click fills this one in, and a blank left in it, 【like this】, gets a
    // box of its own. What is on the slip now can be saved as another.
    const D = U.desk;
    let words = '';
    let blanks: Record<string, string> = {};
    const blankRow = el('div.slip-blanks', { hidden: true });
    const savedRow = el('div.saved-slips', { hidden: true });
    const saveNote = el('span.hint.save-said', { role: 'status' });
    /**
     * A list for the blanks (plan-2.1.md K50): a line for each slip, its parts in the order of the blanks, parted by a tab
     * (as copied out of a spreadsheet) or a comma. The want itself shows the first line filled in.
     */
    const listBox = el('textarea', { rows: 4, 'aria-label': D.list }) as HTMLTextAreaElement;
    const listNote = el('div.hint', { role: 'status' });
    const listArea = el('div.slip-list', { hidden: true }, listBox, listNote);
    const listed = (): { ok: string[]; short: number } => {
      const names = blanksOf(words);
      const rows = listArea.hidden || blankRow.hidden ? [] : listBox.value.split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
      const cells = rows.map((r) => (names.length === 1 ? [r] : r.split(r.includes('\t') ? /\t/ : /[,\uFF0C]/)).map((c) => c.trim()));
      const ok = cells.filter((c) => c.length >= names.length && c.slice(0, names.length).every(Boolean)).map((c) => fillBlanks(words, Object.fromEntries(names.map((n, i) => [n, c[i]]))));
      return { ok: [...new Set(ok)].slice(0, MAX_LIST), short: cells.length - ok.length };
    };
    listBox.addEventListener('input', () => {
      const { ok, short } = listed();
      if (ok[0]) want.value = ok[0];
      listNote.textContent = sentences(ok.length ? fill(budgetUsd ? D.listCost : D.listCount, { n: String(ok.length), usd: formatUsd(budgetUsd * ok.length) }) : '', short ? fill(D.listShort, { n: String(short) }) : '');
    });
    const listLink = el('button.link', { type: 'button', onclick: () => {
      listArea.hidden = !listArea.hidden;
      listLink.textContent = listArea.hidden ? D.list : D.listOff;
      if (listArea.hidden) want.value = fillBlanks(words, blanks);
      else { listBox.placeholder = fill(D.listHint, { names: blanksOf(words).join(D.listJoin) }); listBox.focus(); }
    } }, D.list);
    const useWords = (from: SlipStart) => {
      listArea.hidden = true;
      listBox.value = '';
      listNote.textContent = '';
      listLink.textContent = D.list;
      chosen = STICKERS.find((s) => s.id === from.template) ?? null;
      source = null;
      layout = from.layout;
      details.value = from.details ?? '';
      audience.value = from.audience ?? '';
      model.value = from.model ?? '';
      writes.value = from.writeIn ?? '';
      look = from.look;
      lookRow.open = !!look;
      paintLooks();
      musts.value = (from.musts ?? []).join('\n');
      mustRow.open = !!from.musts?.length;
      sketch.checked = from.sketch === true;
      sample.checked = from.sample === true;
      cap.value = String(from.capUsd ?? '');
      afterWant.value = from.after?.want ?? '';
      afterKind.value = from.after?.template ?? '';
      afterThen = [...(from.after?.then ?? [])];
      paintThen();
      afterRow.open = !!from.after;
      words = from.want;
      blanks = {};
      want.value = words;
      refresh();
      const names = blanksOf(words);
      blankRow.hidden = !names.length;
      blankRow.replaceChildren(...names.map((name) => {
        const box = el('input', { type: 'text', 'aria-label': name }) as HTMLInputElement;
        box.addEventListener('input', () => { blanks[name] = box.value; want.value = fillBlanks(words, blanks); want.setCustomValidity(''); });
        box.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' || e.isComposing) return;
          e.preventDefault();
          const boxes = Array.from(blankRow.querySelectorAll('input'));
          (boxes[boxes.indexOf(box) + 1] ?? details).focus();
        });
        return el('label.slip-blank', {}, el('span', {}, name), box);
      }), listLink, listArea);
      (blankRow.querySelector('input') ?? want).focus();
    };
    // Written over by hand: the boxes would undo it.
    want.addEventListener('input', () => { blankRow.hidden = true; });
    want.addEventListener('input', showLike);
    // The slip closed half written the last time (plan-2.1.md K83): one line, to go on with or be rid of.
    const draftRow = el('div.slip-draft', { hidden: true });
    let fromDraft = false;
    /** The words of the saved slips and of the ones offered: closing one of those unchanged leaves nothing to keep. */
    const knownWords = new Set<string>(Object.values(U.tries).flatMap((group) => Object.values(group) as string[][]).flat());
    if (!start) void opening.then(([{ draft }]) => {
      if (!draft || want.value.trim() !== U.demoFill) return;
      const short = [...draft.want].length > 24 ? `${[...draft.want].slice(0, 24).join('')}\u2026` : draft.want;
      draftRow.replaceChildren(el('span', { title: draft.want }, fill(D.draft, { text: short })),
        el('button.link', { type: 'button', onclick: () => { fromDraft = true; draftRow.hidden = true; useWords(draft); } }, D.draftGo),
        el('button.link', { type: 'button', onclick: () => { draftRow.hidden = true; void api.changeDesk({ do: 'keepDraft', slip: null }); } }, D.draftDrop));
      draftRow.hidden = false;
    });
    const showSaved = (desk: Desk | null) => {
      if (!desk) return;
      for (const s of desk.slips) knownWords.add(s.want.trim());
      savedRow.hidden = !desk.slips.length;
      savedRow.replaceChildren(el('span.material-label', {}, D.slips), ...slipsInOrder(desk.slips).map((s) => {
        const tag = el('span.saved-slip', {},
          el('button.saved-use', { type: 'button', title: s.want, onclick: () => { useWords(s); void api.changeDesk({ do: 'useSlip', id: s.id }); } }, s.name),
          el('button.material-remove', { type: 'button', 'aria-label': fill(D.dropSlip, { name: s.name }), onclick: () => {
            // Asked once: a slip dropped cannot be brought back.
            tag.replaceChildren(el('span', {}, fill(D.dropSure, { name: s.name })),
              el('button.link', { type: 'button', onclick: async () => showSaved(await api.changeDesk({ do: 'dropSlip', id: s.id })) }, D.dropYes),
              el('button.link', { type: 'button', onclick: () => showSaved(desk) }, D.dropNo));
            tag.querySelector<HTMLButtonElement>('button:last-child')?.focus();
          } }, '\u00D7'));
        return tag;
      }));
    };
    void opening.then(([desk]) => showSaved(desk));
    // What the user keeps to say on many slips (plan-2.1.md K31): the ticked ones go in under the details.
    const carried = new Set<InfoCard>();
    const byHand = new Set<InfoCard>();
    const cardChips = new Map<InfoCard, HTMLElement>();
    const cardRow = el('div.info-row', { hidden: true });
    void opening.then(([{ cards }]) => {
      cardRow.hidden = !cards.length;
      cardRow.replaceChildren(el('span.material-label', {}, strings.ui.cards.onSlip), ...cards.map((c) => {
        const chip = el('button.kind-chip', { type: 'button', title: c.text, onclick: () => {
          byHand.add(c);
          if (!carried.delete(c)) carried.add(c);
          chip.setAttribute('aria-pressed', String(carried.has(c)));
        } }, c.name);
        cardChips.set(c, chip);
        return chip;
      }));
      // One ticked or unticked by hand stays so, whatever kind is picked after it.
      cardsFor = () => {
        const shop = chosen ? shopOfSticker(chosen) : null;
        for (const [c, chip] of cardChips) {
          if (c.always && !byHand.has(c)) { if (!c.shops?.length || (shop && c.shops.includes(shop))) carried.add(c); else carried.delete(c); }
          chip.setAttribute('aria-pressed', String(carried.has(c)));
        }
      };
      cardsFor();
    });
    const detailsAll = () => [details.value.trim(), ...(lessons.length ? [fill(D.lessonLine, { text: lessons.join(strings.app.listSeparator) })] : []), ...[...carried].map((c) => fill(strings.ui.cards.line, { name: c.name, text: c.text }))].filter(Boolean).join('\n');
    const saveRow = el('div.save-slip', {});
    // Everything that goes to the staff with it, word for word (plan-2.1.md K226): what the shop adds by itself is easy to forget.
    const goes = el('div.slip-goes', { hidden: true });
    const goesOpen = el('button.link', { type: 'button', 'aria-expanded': 'false', onclick: async () => {
      goes.hidden = !goes.hidden;
      goesOpen.setAttribute('aria-expanded', String(!goes.hidden));
      if (goes.hidden) return;
      const filled = slipOf(want.value.trim() || want.placeholder, lending());
      const text = await api.previewSlip(filled);
      const files = [...materials.map((m) => m.name), ...standing.filter((m) => !leftOut.has(m.path)).map((m) => m.name)];
      goes.replaceChildren(el('p.hint', {}, U.goes.about),
        el('div', {}, el('b', {}, U.goes.files), ' ', files.length ? files.join(strings.app.listSeparator) : U.goes.noFiles),
        el('pre', { tabindex: 0 }, text),
        el('button.link', { type: 'button', onclick: async (e: Event) => { await api.copyText(text); (e.target as HTMLElement).textContent = U.goes.copied; } }, U.goes.copy));
    } }, U.goes.open);
    const goesRow = el('div', {}, goesOpen, goes);
    const offerSave = () => saveRow.replaceChildren(el('button.link.save-slip-open', { type: 'button', onclick: askName }, D.saveSlip), saveNote);
    const askName = () => {
      saveNote.textContent = '';
      const name = el('input', { type: 'text', maxlength: SLIP_NAME_CHARS, placeholder: D.slipName, 'aria-label': D.slipName }) as HTMLInputElement;
      name.value = chosen && chosen.id !== 'demo' ? chosen.label : '';
      const keep = async () => {
        const asWritten = blankRow.hidden ? want.value : words;
        const kept = name.value.trim() && asWritten.trim() ? await api.changeDesk({ do: 'saveSlip', name: name.value, slip: {
          want: asWritten, sample: sample.checked || undefined, look, details: details.value, audience: audience.value, template: chosen && chosen.id !== 'demo' ? chosen.id : undefined, layout, model: cleanTier(model.value), writeIn: cleanWriteIn(writes.value), musts: mustList(), sketch: sketch.checked || undefined, capUsd: slipCap(Number(cap.value)), after: afterOf(),
        } }) : null;
        offerSave();
        saveNote.textContent = kept ? D.saved : D.notSaved;
        showSaved(kept);
      };
      name.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        void keep();
      });
      saveRow.replaceChildren(name, el('button.link', { type: 'button', onclick: () => void keep() }, D.saveYes), el('button.link', { type: 'button', onclick: offerSave }, D.dropNo), el('div.hint', {}, D.blankHint));
      name.focus();
      name.select();
    };
    offerSave();

    // What few orders need goes in one row at the foot, which says what of it is set (plan-2.1.md K432).
    const restSaid = el('span.hint');
    const paintRest = () => {
      const n = mustList().length;
      const set = [n ? fill(U.rest.musts, { n: String(n) }) : '', afterWant.value.trim() ? U.after.label : '', sketch.checked ? U.rest.sketch : '', sample.checked ? U.rest.sample : '',
        writes.value ? writes.selectedOptions[0].text : '', model.value ? model.selectedOptions[0].text : '', cap.value ? fill(U.rest.cap, { usd: cap.selectedOptions[0].text }) : '', laterPick.selectedIndex > 0 ? laterPick.selectedOptions[0].text : ''].filter(Boolean);
      restSaid.textContent = set.length ? ` ${set.join(strings.app.listSeparator)}` : ` ${U.rest.none}`;
    };
    const restRow = el('details.slip-more.slip-rest', {}, el('summary', {}, U.rest.label, restSaid), mustRow, afterRow,
      el('label.toggle.slip-sketch', {}, sketch, U.sketch),
      el('label.toggle.slip-sketch', {}, sample, U.sample.label),
      el('label', {}, U.slipWrites, writes), el('label', {}, U.slipModel, model), el('label', {}, U.slipCap, cap), el('label', {}, U.startAt.label, laterPick, laterAt)) as HTMLDetailsElement;
    // A part of it opened from elsewhere is to be seen.
    restRow.addEventListener('toggle', (e) => { if (e.target !== restRow && (e.target as HTMLDetailsElement).open) restRow.open = true; }, true);
    const slip = [
      el('div.card-title', {}, U.commissionTitle),
      el('div.slip-body', {},
        el('div.slip-links', {},
          el('button.link.consult-open', { type: 'button', onclick: openTalk }, C.open),
          el('button.link.handin-open', { type: 'button', onclick: () => showHand(true) }, H.open)),
        draftRow,
        savedRow,
        el('div.hint', {}, T.label),
        kinds.row,
        layoutRow,
        lookRow,
        alsoRow,
        consultNote,
        el('label', {}, U.want, want),
        soundsRow,
        nearRow,
        blankRow,
        splitRow, daysRow,
        helper.row,
        lessonRow,
        // Something that fits the time of year, filled in with a click (plan-1.7.md G5).
        el('div.try-row', {}, el('span.hint', {}, U.tryLabel), ...suggestions(new Date(), U.tries).map((t) =>
          el('button.try-chip', { type: 'button', onclick: () => { want.value = t; want.dispatchEvent(new Event('input')); want.focus(); } }, t))),
        sourceRow, ownCard,
        lentRow,
        materialRow,
        linkRow,
        el('label', {}, U.details, details),
        cardRow,
        el('label', {}, U.audience, audience), readers, readerChips,
        restRow,
        saveRow,
        goesRow,
        before,
        el('div.hint.budget-note', {}, budgetText),
      ),
      el('div.actions', {}, el('button.default', { type: 'submit' }, U.submit)),
    ];
    // Working in the user's own folder is agreed to once, on the slip itself, so going back keeps what was written.
    const agree = el('div.lent-confirm', { hidden: true });
    const form = el('form.card.paper.commission', {}, closeButton(), ...slip, agree, talkView, handView);
    // Whatever filled it in, a saved slip, a draft or a click, the row says how it stands.
    for (const on of ['input', 'change', 'click'] as const) form.addEventListener(on, () => requestAnimationFrame(paintRest));
    paintRest();
    requestAnimationFrame(paintRest);
    const askToLend = (filled: CommissionForm, name: string) => {
      const showing = (on: boolean) => {
        for (const part of slip) part.hidden = on;
        agree.hidden = !on;
        form.setAttribute('aria-label', on ? fill(L.confirmTitle, { name }) : U.commissionTitle);
      };
      const back = el('button', { type: 'button', onclick: () => { showing(false); lentPick.focus(); } }, L.back);
      agree.replaceChildren(
        el('div.card-title', {}, fill(L.confirmTitle, { name })),
        el('p', {}, L.confirmText),
        el('p', {}, L.confirmUndo),
        el('div.actions', {}, back, el('button.default', { type: 'button', onclick: () => done(filled) }, L.go)),
      );
      showing(true);
      // Going ahead changes the user's files: Enter alone should not do it.
      back.focus();
    };
    // Enter in a one-line box moves on instead of handing the commission in; only the button starts the work.
    const submitButton = form.querySelector<HTMLButtonElement>('button.default')!;
    for (const [box, next] of [[details, audience], [audience, submitButton]] as const) {
      box.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        next.focus();
      });
    }
    // The demo only runs on its exact wording, so its sticker goes dark as soon as the user writes something else.
    want.addEventListener('input', () => {
      if (chosen?.id === 'demo' && want.value !== U.demoFill) { chosen = null; refresh(); }
    });
    // Closed some other way (Esc): same as the close button.
    form.addEventListener('panel-closed', () => {
      openForm = null;
      resolve(null);
      // Half written (plan-2.1.md K83): kept for the next time, unless it only says what it came with. Handed in: the draft it was is done with.
      const now = blankRow.hidden ? want.value.trim() : words.trim();
      if (handedIn) { if (fromDraft) void api.changeDesk({ do: 'keepDraft', slip: null }); return; }
      if (!now || now === U.demoFill || now === start?.want.trim() || knownWords.has(now)) return;
      void api.changeDesk({ do: 'keepDraft', slip: { want: now, sample: sample.checked || undefined, look, details: details.value, audience: audience.value, template: chosen && chosen.id !== 'demo' ? chosen.id : undefined, layout, model: cleanTier(model.value), writeIn: cleanWriteIn(writes.value), musts: mustList(), sketch: sketch.checked || undefined, capUsd: slipCap(Number(cap.value)), after: afterOf() } });
    });
    // Files dragged over the slip: it lights up; let go and they are handed over.
    form.addEventListener('dragover', (e) => { e.preventDefault(); form.classList.add('dropping'); });
    form.addEventListener('dragleave', (e) => { if (!form.contains((e as DragEvent).relatedTarget as Node)) form.classList.remove('dropping'); });
    form.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      form.classList.remove('dropping');
      void add(api.pathsOf(Array.from((e as DragEvent).dataTransfer?.files ?? [])));
    });
    form.dataset.drop = U.materials.drop;
    // Pasted on the slip (plan-2.1.md K41): files copied elsewhere and pictures are handed over; a long text is asked about.
    form.addEventListener('paste', (e) => {
      const clip = (e as ClipboardEvent).clipboardData;
      if (!clip || !handView.hidden) return;
      const files = Array.from(clip.files);
      const paths = api.pathsOf(files);
      if (paths.length) { e.preventDefault(); return void add(paths); }
      const picture = files.find((f) => f.type.startsWith('image/'));
      if (picture) {
        e.preventDefault();
        // Whatever kind it came as, it goes over as a PNG.
        return void createImageBitmap(picture).then(async (bitmap) => {
          const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
          canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
          const png = await canvas.convertToBlob({ type: 'image/png' });
          took(await api.pasteMaterial(new Uint8Array(await png.arrayBuffer()), materials));
        });
      }
      const text = clip.getData('text/plain');
      const box = e.target as HTMLElement;
      // An address (plan-2.1.md K326): it goes in as it is, and what is there can come along as a material.
      const address = /^\s*(https?:\/\/\S+)\s*$/i.exec(text)?.[1];
      if ((box === want || box === details) && address) {
        materialNote.classList.remove('warn');
        const fetchIt = el('button.link', { type: 'button', onclick: async () => {
          materialNote.replaceChildren(U.materials.pageComing);
          const r = await api.pageMaterial(address, materials).catch(() => null);
          if (r && r !== 'empty') { took(r); if (r.items.length && !materialNote.textContent) materialNote.textContent = U.materials.pageCame; return; }
          materialNote.classList.add('warn');
          materialNote.textContent = r === 'empty' ? U.materials.pageEmpty : U.materials.pageNot;
        } }, U.materials.pageGo);
        return void materialNote.replaceChildren(U.materials.pageAsk, ' ', fetchIt);
      }
      if ((box !== want && box !== details) || text.length < LONG_PASTE) return;
      e.preventDefault();
      const field = box as HTMLTextAreaElement;
      const asWords = () => { field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end'); field.dispatchEvent(new Event('input')); field.focus(); };
      materialNote.classList.remove('warn');
      materialNote.replaceChildren(fill(U.materials.longText, { n: String([...text].length) }), ' ',
        el('button.link', { type: 'button', onclick: async () => took(await api.pasteMaterial(text, materials)) }, U.materials.asMaterial), ' ',
        el('button.link', { type: 'button', onclick: () => { materialNote.textContent = ''; asWords(); } }, U.materials.asWords));
      materialNote.querySelector('button')!.focus();
    });
    openForm = { add };
    const slipOf = (text: string, inPlace: ReturnType<typeof lending>) => slipForm({
      want: text,
      details: detailsAll(),
      audience: audience.value,
      template: chosen?.id as CommissionTemplate | 'demo' | undefined,
      layout,
      source: needsSource() ? source?.path : undefined,
      materials: materials.map((m) => m.path),
      inPlace: inPlace?.path,
      consult: talkId ?? undefined,
      connections: [...ticked],
      model: cleanTier(model.value),
      writeIn: cleanWriteIn(writes.value),
      look,
      musts: mustList(),
      sketch: sketch.checked,
      sample: sample.checked,
      capUsd: slipCap(Number(cap.value)),
      after: afterOf(),
      materialNotes: materials.map((m) => materialSays.get(m.path) ?? ''),
      demoFill: U.demoFill,
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = want.value.trim();
      if (!text) return;
      // A blank not filled in yet would go to the staff as it stands.
      const wants = listed().ok;
      const empty = blankRow.hidden || wants.length ? undefined : Array.from(blankRow.querySelectorAll('input')).find((b) => !b.value.trim());
      if (empty) return listArea.hidden ? empty.focus() : listBox.focus();
      if (needsSource() && !source) {
        sourceHint.textContent = T.needSource;
        sourceHint.classList.add('warn');
        pickButton.focus();
        return;
      }
      if (chosen?.spec?.photos && !materials.some((m) => isPicture(m.name))) {
        materialHint.textContent = T.needPhotos;
        materialHint.classList.add('warn');
        return;
      }
      const inPlace = lending();
      const filled = slipOf(text, inPlace);
      const at = later();
      if (inPlace) askToLend(filled, inPlace.name);
      else done(withLater(wants.length > 1 ? { ...filled, wants } : twice.checked && !needsSource() && !filled.inPlace && !(pile.checked && materials.length > 1) ? { ...filled, wants: [filled.want, `${filled.want}\n\n${U.two.other}`] } : pile.checked && materials.length > 1 ? { ...filled, pile: true } : alsoAs.length && !alsoRow.hidden ? { ...filled, alsoAs } : filled, at));
    });
    // Files dropped on the counter come in with the form; the demo has its own fixed material, so start blank.
    materials = [...handed.items];
    showMaterials(handed.refused);
    if (materials.length) { chosen = null; want.value = ''; } else want.value = U.demoFill;
    refresh();
    replaceOpen(form);
    if (start) useWords(start);
    else if (handInFirst) showHand(true);
    else want.focus();
  });
}

/** What the result card can do besides opening the work: ask for changes, and swap back to the last version. */
export type ResultActions = {
  /** Says why, when an Office file was only shown in its folder (road-to-1.3.md C1). */
  open: (path: string, how: 'open' | 'reveal') => Promise<{ ok: boolean; why?: NotOpened }> | void;
  /** Opens source n of a research write-up in the browser (road-to-1.3.md C7). */
  openSource?: (n: number) => void;
  revise?: (id: string) => void;
  /** What is not right, said on the card itself (D42): a line for the staff, or swapped by the shop; `look`: the work up close, to point at it. */
  quick?: { api: Pick<LamplightApi, 'swapWords' | 'workThumb'>; hand: (id: string, text: string) => void; look: (id: string) => void };
  /** The two drafts of one slip side by side, once both are done (plan-2.1.md K218). */
  pick?: () => void;
  /** What this round changed, beside the one before (plan-2.1.md K212). */
  changes?: () => void;
  /** The work itself, copied or dragged into a message (D41). */
  send?: SendOut;
  /** Words to send the work on with, copied (plan-2.1.md K206). */
  copy?: (text: string) => Promise<unknown>;
  /** How it turned out, and what to mind next time, said as it is handed over (plan-2.1.md K199). */
  mark?: (id: string, marks: WorkMarks) => void;
  /** The things that must be in it and are not yet, asked for as a round of changes (plan-2.1.md K190). */
  missing?: (id: string, words: string) => void;
  /** Opens the work in the shop, where the user can put it right themselves at no cost (plan-2.1.md K492). */
  lookIn?: (id: string) => void;
  restore?: (id: string) => Promise<boolean>;
  /** Undo a commission done in the user's own folder. */
  undo?: (id: string) => Promise<string[] | 'held' | null>;
  /** The first piece of work ever: say once that it will be kept on the shelf, which only appears now. */
  firstWork?: boolean;
  /** Something in it is not right (Store policy 11.16): a letter to us about what the staff made. */
  report?: () => void;
  /** The lines copied down for the user's own books, to be looked over and put in (docs/copied.md). */
  copied?: (id: string) => void;
  /** Keep or drop a repair's branch (plan-1.8.md H9). */
  decideRepair?: (id: string, keep: boolean) => Promise<RepairSheet['state'] | null>;
};

/**
 * The finished-work card: open the page in the browser, or show it in its folder; ask for changes;
 * after a round of changes, swap between this version and the last one (nothing is lost either way).
 */
export function showResult(result: CommissionResult, actions: ResultActions) {
  // A round may change nothing that can be pointed at; it still ends with a card, or it ends in silence.
  const target = result.main ?? result.files[0] ?? result.workDir;
  /** What "show in folder" points at; after an undo that took the main file away, the folder itself. */
  let shown = target;
  const note = el('div.hint.result-restored', { role: 'status' });
  // A Word, Excel or PowerPoint file that failed its look inside is only shown in its folder: the card says why.
  const openIt = async () => {
    const why = (await actions.open(result.main!, 'open'))?.why;
    if (why) note.textContent = U.resultNotOpened[why];
  };
  const openMain = result.main ? el('button.default', { onclick: () => void openIt() }, /\.html?$/i.test(result.main) ? U.openInBrowser : /\.eml$/i.test(result.main) ? U.openInMail : U.openFile) : null;
  // The main file's picture (C1) comes a moment after the card; clicking it opens the file, as the button does.
  // A picture (a chart, a poster, C2) is shown whole; a page shows its first screen.
  const thumb = result.main ? el(isPicture(result.main) ? 'button.result-thumb.whole' : 'button.result-thumb', {
    type: 'button', hidden: !result.preview, 'aria-label': fill(U.resultPreview, { file: result.main.split(/[\\/]/).pop()! }), onclick: () => void openIt(),
  }, el('img', { alt: '', src: result.preview })) : null;
  const { id } = result;
  let back = false;
  const restore = id && result.canRestore && actions.restore
    ? el('button.result-restore', { type: 'button' }, U.resultRestore) as HTMLButtonElement
    : null;
  restore?.addEventListener('click', comesBack(async () => {
    restore.disabled = true;
    const ok = await actions.restore!(id!);
    restore.disabled = false;
    if (!ok) { note.textContent = U.resultRestoreFailed; return; }
    back = !back;
    note.textContent = back ? U.resultRestored : U.resultRestoredBack;
    restore.textContent = back ? U.resultRestoreBack : U.resultRestore;
  }));
  // Done in the user's own folder: what of theirs changed and what is new, and undoing all of it (asked twice, as it
  // can't be taken back).
  const lent = result.lent ? el('div.result-lent', {},
    result.lent.changed.length ? el('div.hint', {}, fill(L.changed, { files: fileList(result.lent.changed) })) : null,
    result.lent.added.length ? el('div.hint', {}, fill(L.added, { files: fileList(result.lent.added) })) : null) : null;
  const undo = id && result.canUndo && actions.undo ? el('button.result-undo', { type: 'button' }, L.undo) as HTMLButtonElement : null;
  undo?.addEventListener('click', comesBack(async () => {
    if (!undo.classList.contains('sure')) {
      undo.classList.add('sure');
      undo.textContent = L.undoSure;
      note.textContent = L.undoAsk;
      return;
    }
    undo.disabled = true;
    const skipped = await actions.undo!(id!);
    if (skipped === 'held') { note.textContent = L.undoHeld; undo.disabled = false; return; }
    // A link in the folder that now leads out of it: those files are left for the user, and said by name.
    note.textContent = !skipped ? L.undoFailed : skipped.length ? fill(L.undoPartly, { files: fileList(skipped) }) : L.undone;
    undo.remove();
    if (!skipped) return;
    lent?.remove();
    // A main file the commission made is gone with the rest: there is nothing to open, only the folder to show.
    const slash = (p: string) => p.replace(/\\/g, '/');
    if (result.main && result.lent!.added.some((p) => slash(result.main!).endsWith(`/${p}`))) {
      openMain?.remove();
      shown = result.workDir;
    }
  }));
  const words = result.ok && result.main && actions.copy ? sendWords(result, actions.copy) : null;
  const sendOut = el('div.result-send');
  if (result.ok && id && actions.send) void actions.send.shareOptions(id).then((o) => { if (o) sendOut.replaceChildren(sendRow(actions.send!, id, o, words?.named)); });
  const card = el('div.card.paper.result-card', { 'data-run': result.run },
    closeButton(),
    el('div.card-title', {}, U.resultTitle, result.round ? el('span.result-round', {}, ` \u00B7 ${result.round === 1 ? U.resultRoundOne : fill(U.resultRound, { n: String(result.round) })}`) : null),
    // Which project it was for: with two rounds at once, two cards may come one after the other (B5).
    result.project ? el('div.hint.result-project', {}, fill(U.resultProject, { title: result.project.title })) : null,
    result.summary ? el('div.result-summary', {}, plainText(result.summary)) : null,
    // An edit that came back as another kind of file says so (C3), before the file is named.
    result.checked?.length ? checkedBlock(result.checked, id, actions.missing, actions.lookIn) : null,
    result.sample && id && actions.missing ? el('div.result-sample', {}, el('div', {}, U.sample.said), el('button', { type: 'button', onclick: () => actions.missing!(id, U.sample.want) }, U.sample.go)) : null,
    result.neighbour ? el('blockquote.result-neighbour', {}, fill(U.stories.line, { who: strings.guests[result.neighbour], text: U.neighbourOrders.list[result.neighbour].thanks })) : null,
    result.shunned?.length ? el('div.hint.result-shunned', { role: 'note' },
      fill(strings.ui.wording.found, { words: result.shunned.map((s) => fill(strings.ui.wording.times, { word: s.word, n: String(s.n) })).join(strings.app.listSeparator) }),
      id && actions.missing ? el('button.link', { type: 'button', onclick: () => actions.missing!(id, fill(strings.ui.wording.ask, { words: result.shunned!.map((s) => s.word).join(strings.app.listSeparator) })) }, strings.ui.wording.go) : null) : null,
    result.unfixed?.length ? changedBlock(result.unfixed, id, actions.missing) : null,
    result.ok && result.musts?.length ? mustsBlock(result.musts, id, actions.missing) : null,
    result.ok && result.points?.length ? mustsBlock(result.points, id, actions.missing, U.points) : null,
    result.converted ? el('div.hint.result-converted', { role: 'note' }, U.resultConverted[result.converted]) : null,
    result.health ? el('div.hint.result-health', { role: 'note' }, U.health.note) : null,
    result.copied !== undefined && id ? copiedBlock(result.copied, id, actions) : null,
    result.citations ? citationBlock(result.citations, actions.openSource) : null,
    result.repair ? repairBlock(result.repair, id, actions.decideRepair) : null,
    thumb,
    // In the user's own folder the lists below name the files instead.
    lent ?? (!result.main && !result.files.length ? null : el('div.hint.result-file', {}, target.split(/[\\/]/).pop())),
    result.costUsd ? el('div.hint.result-cost', {}, fill(result.round ? U.resultCostTotal : U.resultCost, { cost: formatUsd(result.costUsd) })) : null,
    ...(result.budget ?? []).map((n) => el('div.hint.result-budget', { role: 'note' }, budgetLine(n))),
    // A script that deletes or acts without a preview broke the tool template's rules: say so before anyone double-clicks it.
    ...(result.scripts ?? []).map(({ file, risks }) => el('div.hint.warn.result-script', { role: 'note' },
      fill(risks.length > 1 ? U.resultScriptBoth : risks[0] === 'deletes' ? U.resultScriptDeletes : U.resultScriptNoPreview, { file }))),
    note,
    result.ok && id && actions.send ? sendOut : null,
    words?.block ?? null,
    result.ok && id && actions.mark ? markRow(id, actions.mark) : null,
    result.ok && actions.firstWork ? el('div.hint.result-shelf', {}, U.resultShelf) : null,
    result.ok && id && actions.quick ? quickChange({ api: actions.quick.api, id, hand: (text) => actions.quick!.hand(id, text), changed: () => void freshThumb(actions.quick!.api, card, id) }) : null,
    // Changing the work sits apart from opening it: a quieter row on the left.
    result.ok && id && actions.revise ? el('div.actions.result-more', {},
      el('button.result-revise', { onclick: () => actions.revise!(id) }, U.resultRevise),
      actions.quick ? el('button.quick-look', { type: 'button', onclick: () => actions.quick!.look(id) }, U.quickChange.look) : null,
      actions.pick ? el('button.default.result-pick', { type: 'button', onclick: actions.pick }, strings.ui.two.pick) : null,
      result.round && actions.changes ? el('button.result-changes', { type: 'button', onclick: actions.changes }, U.resultChanges) : null,
      restore, undo) : null,
    actions.report ? el('button.link.result-report', { type: 'button', onclick: actions.report }, U.resultReport) : null,
    el('div.actions.result-main', {},
      el(`button${result.main ? '' : '.default'}`, { onclick: () => actions.open(shown, 'reveal') }, U.openFolder),
      openMain,
    ),
  );
  // The work is handed over: once the card is put away, the blackboard and the parcels go too.
  card.addEventListener('panel-closed', clearWorkSigns);
  replaceOpen(card);
}

/**
 * A repair's review sheet on its card (plan-1.8.md H9): the branch, each file changed with the fixer's reason, the tests,
 * and the user's word on the branch. Approved, it stays in their repository for them to merge; turned down, it is deleted.
 */
function repairBlock(s: RepairSheet, id: string | undefined, decide?: ResultActions['decideRepair']): HTMLElement {
  const R = strings.ui.repair;
  const said = el('div.hint.repair-said', { role: 'status' });
  const settled = (state: RepairSheet['state']) => (state === 'kept' ? fill(R.kept, { branch: s.branch }) : state === 'dropped' ? R.dropped : '');
  said.textContent = settled(s.state);
  const buttons = s.state === 'waiting' && id && decide ? el('div.actions.repair-decide', {}) : null;
  const go = async (keep: boolean) => {
    const all = Array.from(buttons!.querySelectorAll('button'));
    for (const b of all) b.disabled = true;
    try {
      said.textContent = settled((await decide!(id!, keep)) ?? s.state);
      buttons!.remove();
    } catch (e) {
      said.textContent = fill(R.failedDecide, { why: String(e) });
      for (const b of all) b.disabled = false;
    }
  };
  buttons?.append(
    el('button.repair-drop', { type: 'button', onclick: () => void go(false) }, R.drop),
    el('button.repair-keep', { type: 'button', onclick: () => void go(true) }, R.keep),
  );
  return el('div.repair-sheet', {},
    s.state === 'waiting' ? el('div.repair-say', {}, R.say) : null,
    el('div.hint.repair-branch', {}, `${R.branch}: `, el('code', {}, s.branch)),
    el('div.repair-heading', {}, R.files),
    s.files.length
      ? el('ul.repair-files', {}, ...s.files.map((f) => el('li', {},
        el('code', {}, f.path), ' ', el('span.repair-size', {}, f.added < 0 ? R.binary : `+${f.added} -${f.removed}`),
        el('div.hint.repair-why', {}, f.why ?? R.noWhy))))
      : el('div.hint', {}, R.noFiles),
    el('div.repair-heading', {}, R.tests),
    el('div.hint.repair-tests', {}, testsLine(s, R)),
    said,
    buttons,
  );
}

/** A few lines to send the work on with (plan-2.1.md K206): what it is, what is in it and which file, to be changed and copied. */
function sendWords(result: CommissionResult, copy: NonNullable<ResultActions['copy']>): { block: HTMLElement; /** The file goes under another name than it has in its folder. */ named: (file: string) => void } {
  const M = U.message;
  let [file, wrote, how] = [result.main!.split(/[\\/]/).pop()!, '', 'plain' as 'plain' | 'polite'];
  const text = el('textarea', { rows: 6, 'aria-label': M.title }) as HTMLTextAreaElement;
  const said = el('span.hint', { role: 'status' });
  const write = (tone: 'plain' | 'polite') => { how = tone; wrote = text.value = fill(M[tone], { title: result.project?.title ?? file, summary: (result.summary ?? '').replace(/[*#`]/g, '').trim(), file }).replace(/\n{3,}/g, '\n\n'); };
  write('plain');
  const named = (name: string) => { file = name; if (text.value === wrote) write(how); };
  return { named, block: el('details.result-message', {}, el('summary', {}, M.title), text, el('div.message-actions', {},
    ...(['plain', 'polite'] as const).map((t) => el('button.link', { type: 'button', onclick: () => write(t) }, M.tones[t])),
    el('button', { type: 'button', onclick: async () => { await copy(text.value); said.textContent = M.copied; } }, M.copy), said)) };
}

/** The same marks as on the shelf (K147), asked while the work is fresh; nothing has to be said. */
function markRow(id: string, mark: NonNullable<ResultActions['mark']>): HTMLElement {
  const W = strings.ui.shelf;
  let score = 0;
  const said = el('span.hint', { role: 'status' });
  const lesson = el('input', { type: 'text', maxlength: LESSON_CHARS, placeholder: W.lessonPlaceholder, 'aria-label': W.lesson, onchange: () => { mark(id, { lesson: lesson.value }); said.textContent = U.markKept; } }) as HTMLInputElement;
  const line = el('div.result-lesson', { hidden: true }, lesson, said);
  const chips = SCORES.map((s) => el('button.kind-chip', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    score = score === s ? 0 : s;
    chips.forEach((b, i) => b.setAttribute('aria-pressed', String(score === SCORES[i])));
    line.hidden = !score;
    mark(id, { score });
  } }, W.scores[s - 1]));
  return el('div.result-mark', {}, el('div.kind-chips', { role: 'group', 'aria-label': W.scoreLabel }, el('span.hint', {}, W.scoreLabel), ...chips), line);
}

/** A line for each thing the shop found, with some of them named. */
export const checkedLines = (checked: readonly Checked[]): string[] =>
  checked.map((c) => [fill(U.checkup[c.kind], { n: String(c.n) }), c.some.length ? fill(U.checkup.such, { list: c.some.join(strings.app.listSeparator) }) : ''].join(''));

/** What the shop found looking the work over (plan-2.1.md K210), with a round to put right what the staff can. */
/** What the shop's own tools can put right when a work is looked through. */
export const byHand = (checked: readonly Checked[]): boolean => checked.some((c) => c.kind === 'blank' || c.kind === 'noAlt' || c.kind === 'online');
function checkedBlock(checked: readonly Checked[], id: string | undefined, fix?: ResultActions['missing'], lookIn?: ResultActions['lookIn']): HTMLElement {
  const K = U.checkup;
  const lines = checkedLines(checked);
  const theirs = lines.filter((_, i) => checked[i].kind !== 'big');
  return el('div.result-checked', { role: 'note' }, el('div.result-sources-title', {}, K.title), el('ul', {}, ...lines.map((l) => el('li', {}, l))),
    id && fix && theirs.length ? el('button.link', { type: 'button', onclick: () => fix(id, `${K.ask}\n${theirs.map((l, i) => `${i + 1}. ${l}`).join('\n')}`) }, K.go) : null,
    ...(id && lookIn && byHand(checked) ? [' ', el('button.link', { type: 'button', onclick: () => lookIn(id) }, K.own)] : []));
}

/** What had to be in it, to tick off while looking at the work (plan-2.1.md K190); what is left can be asked for at once. */
function mustsBlock(musts: readonly string[], id: string | undefined, missing?: ResultActions['missing'], M: { check: string; left: string; all: string; go: string; ask: string } = U.musts): HTMLElement {
  const boxes = musts.map(() => el('input', { type: 'checkbox', onchange: () => count() }) as HTMLInputElement);
  const said = el('span.hint', { role: 'status' });
  const ask = id && missing ? el('button.link', { type: 'button', onclick: () => missing(id, `${M.ask}\n${musts.filter((_, i) => !boxes[i].checked).map((m, i) => `${i + 1}. ${m}`).join('\n')}`) }, M.go) as HTMLButtonElement : null;
  const count = () => {
    const left = boxes.filter((b) => !b.checked).length;
    said.textContent = left ? fill(M.left, { n: String(left) }) : M.all;
    if (ask) ask.hidden = !left;
  };
  count();
  return el('div.result-musts', {}, el('div.result-sources-title', {}, M.check), ...musts.map((m, i) => el('label.toggle', {}, boxes[i], m)), el('div', {}, said, ' ', ask));
}

/** Lines copied down wait here to be looked over: that is what the work was for, so it comes before opening the file. */
function copiedBlock(n: number, id: string, actions: ResultActions): HTMLElement {
  const C = strings.ui.copied;
  return el('div.result-copied', { role: 'note' }, el('div', {}, n ? fill(C.ready, { n: String(n) }) : C.empty),
    n && actions.copied ? el('button.default', { type: 'button', onclick: () => actions.copied!(id) }, fill(C.open, { n: String(n) }))
      : actions.missing ? el('button', { type: 'button', onclick: () => actions.missing!(id, C.redoWant) }, C.redo) : null);
}

/** How many sources the result card lists before it only counts them. */
const LISTED_SOURCES = 8;

/**
 * A research write-up's sources on its card (road-to-1.3.md C7): title, site, and whether this round opened it, each a
 * click away in the browser; then what has no source, and the numbers that do not add up. Nothing is hidden for being
 * wrong: the card says so instead.
 */
function citationBlock(c: Citations, open?: (n: number) => void): HTMLElement {
  const C = U.citations;
  if (c.broken) return el('div.hint.warn.result-cite-broken', { role: 'note' }, C[c.broken]);
  return el('div.result-sources', {},
    el('div.result-sources-title', {}, C.title),
    c.sources.length ? el('ol.result-source-list', {}, ...c.sources.slice(0, LISTED_SOURCES).map((s) => el('li', { 'data-n': String(s.n) },
      el('button.link.result-source', { type: 'button', title: s.url, onclick: () => open?.(s.n) }, `[${s.n}] ${s.title}`),
      el('span.hint.result-source-site', {}, s.site ? ` ${s.site}` : ''),
      el(`span.result-source-state${s.opened ? '' : '.warn'}`, {}, s.opened ? C.opened : C.notOpened)))) : el('div.hint', {}, C.none),
    c.sources.length > LISTED_SOURCES ? el('div.hint', {}, fill(C.more, { n: String(c.sources.length), shown: String(LISTED_SOURCES) })) : null,
    c.unsourced.length ? el('div.result-unsourced', {}, el('div.hint', {}, C.unsourced), el('ul', {}, ...c.unsourced.map((u) => el('li', {}, u)))) : null,
    c.unnumbered.length ? el('div.hint.warn.result-unnumbered', { role: 'note' }, fill(C.unnumbered, { n: String(c.unnumbered.length) })) : null,
    c.missing.length ? el('div.hint.warn.result-missing', { role: 'note' }, fill(C.missing, { numbers: c.missing.map((n) => `[${n}]`).join(' ') })) : null);
}

/** A round's thumbnail has come: onto its card, if that is up. */
/** The picture on a result card once the work was changed under it. */
export async function freshThumb(api: Pick<LamplightApi, 'workThumb'>, card: HTMLElement, id: string) {
  const png = await api.workThumb(id);
  const thumb = card.querySelector<HTMLButtonElement>('.result-thumb');
  if (!png || !thumb) return;
  thumb.querySelector('img')!.src = png;
  thumb.hidden = false;
}
export function showResultPreview(run: string, png: string) {
  const thumb = document.querySelector<HTMLButtonElement>(`.result-card[data-run="${run}"] .result-thumb`);
  if (!thumb) return;
  thumb.querySelector('img')!.src = png;
  thumb.hidden = false;
}

/** How many file names the result card spells out before it just counts the rest. */
const NAMED_FILES = 5;
const fileList = (paths: string[]) => {
  const named = paths.slice(0, NAMED_FILES).join(strings.app.listSeparator);
  return paths.length > NAMED_FILES ? `${named} ${fill(L.more, { n: String(paths.length - NAMED_FILES) })}` : named;
};

/** Wipe the blackboard and take the parcels off the counter: the work they belonged to is over. */
export function clearWorkSigns() {
  document.getElementById('board')?.replaceChildren();
  chalked = [];
  document.querySelectorAll('.parcel').forEach((p) => p.remove());
}

/** The blackboard: up to four lines with a check mark when done; a long plan shows where the work is. */
export type { BoardStep };
/** What is on the blackboard now, for the card that shows the whole list. */
let chalked: BoardStep[] = [];
export const boardSteps = () => chalked;
/**
 * `columns`: two rounds under way at once (road-to-1.2.md B9). The slate splits in two, each column under a pin in its
 * project's colour, with two lines of that round's plan; `steps` stays the lead round's, for the card with the whole list.
 */
export function renderBoard(steps: BoardStep[], columns: { color: string; steps: BoardStep[] }[] = []) {
  chalked = steps.map((s) => ({ ...s }));
  let board = document.getElementById('board');
  if (!board) {
    board = el('div.board', { id: 'board' });
    layer().append(board);
  }
  const line = (s: BoardStep) => el(`div.step.${s.status}`, { title: s.label }, `${s.status === 'done' ? '\u2713' : s.status === 'doing' ? '\u270E' : '\u00B7'} ${s.label}`);
  board.classList.toggle('two', columns.length > 1);
  if (columns.length > 1) {
    // Half the slate each: no marks in front, the chalk itself says done (struck through), under way or still to do.
    board.replaceChildren(...columns.map((c) => el('div.board-col', { style: `--project:${c.color}` }, el('span.board-pin', { 'aria-hidden': 'true' }), ...boardPair(c.steps).map((s) => el(`div.step.${s.status}`, { title: s.label }, s.label)))));
    return;
  }
  const { shown, more } = boardWindow(steps);
  board.replaceChildren(...shown.map(line),
  ...(more ? [el('div.step.more', {}, `\u2026 ${fill(U.board.more, { n: String(more) })}`)] : []));
}

/** The blackboard up close: every line of the plan, with where the work is. */
export function showPlan(steps: BoardStep[]) {
  if (!steps.length) return;
  const done = steps.filter((s) => s.status === 'done').length;
  replaceOpen(el('div.card.paper.plan-card', {},
    closeButton(),
    el('div.card-title', {}, U.board.title),
    el('div.hint', {}, fill(U.board.count, { done: String(done), total: String(steps.length) })),
    el('ol.plan-list', {}, ...steps.map((s) => el(`li.${s.status}`, {}, s.label,
      s.status === 'doing' ? el('span.plan-now', {}, ` \u00B7 ${U.board.now}`) : null))),
  ));
}

/** Corner badge shown while a recording is replaying, so a replay never passes for a live run. */
export function setReplayBadge(on: boolean) {
  let badge = document.getElementById('replay-badge');
  if (on && !badge) {
    badge = el('div.replay-badge', { id: 'replay-badge' }, U.replayBadge);
    layer().append(badge);
  } else if (!on) badge?.remove();
}
