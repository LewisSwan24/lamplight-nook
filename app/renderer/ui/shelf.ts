import { showSlides } from './slideshow';
import { workList, workListName } from '../../shared/worklist';
import { showWorkCard } from './workcard';
import { showBeside } from './beside';
import { showInto } from './into';
import type { TemplateId } from '../../shared/templates';
import worksUrl from '../../../assets/sprites/works.png';
import { WORK_ICONS, type WorkIcon } from '../../shared/growth';
import { fill, locale, strings } from '../../shared/i18n';
import { localDay, monthName } from '../../shared/localday';
import { byMonth, filterWorks, inOrder, kindsOf, SHELF_ORDERS, shopsOf, VIEW_CHARS, type ShelfFilter, type ShelfOrder, type ShelfView } from '../../shared/shelf';
import { LESSON_CHARS, MARK_NOTE_CHARS, SCORES, tagCounts, tagsOf, TITLE_CHARS } from '../../shared/shelfmarks';
import type { LamplightApi, ShareFormat, ShareOptions, Work } from '../../shared/types';
import { el } from './dom';
import { askWork } from './askwork';
import { MERGE_MOST, mergeWorks } from './mergeworks';
import { showShelfCheck } from './shelfcheck';
import { swapWords } from './swapwords';
import { closeButton, replaceOpen } from './panels';
import type { WriteIn } from '../../shared/writein';
import { showPeek } from './peek';
import { showOrigin } from './origin';
import { showPortfolio } from './portfolio';
import { withPortrait } from './portraits';
import { sendRow } from './sendout';

const W = strings.ui.shelf;
const SCALE = 3;
/** Up to here a shelf is a short list and needs nothing else. */
const FEW_WORKS = 6;
/** As many as one commission takes as material (main/materials.ts). */
const MAX_HELD = 10;
/** Drawn at a time: a shop can have made a thousand things. */
const SHELF_PAGE = 40;

/** The shelf as a wall of pictures (plan-2.1.md K29), as it was last looked at. */
let gallery = false;
/** The way of looking the shelf is about to be opened in (plan-2.1.md K118). */
let beginWith: Pick<ShelfView, 'filter' | 'order'> | null = null;

/** One of the shelf's 8x8 pixel icons, drawn bigger for the card. */
export function workIconEl(icon: WorkIcon): HTMLElement {
  const size = 8 * SCALE;
  return el('span.work-icon', {
    'aria-hidden': 'true',
    style: `background-image:url(${worksUrl});background-size:${WORK_ICONS.length * size}px ${size}px;background-position:-${WORK_ICONS.indexOf(icon) * size}px 0;width:${size}px;height:${size}px`,
  });
}

/** A line with the words looked for marked in it. */
function marked(line: string, query: string): (string | HTMLElement)[] {
  const words = query.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return [line];
  return line.split(new RegExp(`(${words.join('|')})`, 'i')).filter(Boolean).map((part) => (new RegExp(`^(${words.join('|')})$`, 'i').test(part) ? el('mark', {}, part) : part));
}

/** The works shelf: everything finished together, latest first, to find, open again or change a bit. */
/** The most works one change is asked of at once (plan-2.1.md K191): each is a round of its own, and costs one. */
const MANY = 8;
const L = strings.ui.locked;
const LOCK_LEAST = 6;
/** A password that is easy to read out: no letters or figures that look alike. */
const someLock = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => 'abcdefghjkmnpqrstuvwxyz23456789'[n % 31]).join('');
/** As many works as one question goes to (plan-2.1.md K238). */
const ASK_AT_ONCE = 8;
/** The same look with something new in it (plan-2.1.md K252), set by the shop. */
let same: (id: string, title: string) => void = () => {};
export const onSameLook = (f: typeof same) => { same = f; };
/** The same slip done another way (plan-2.1.md K273). */
let otherWay: (id: string, title: string) => void = () => {};
export const onAnotherWay = (f: typeof otherWay) => { otherWay = f; };
let changeAll: (works: { id: string; title: string }[]) => void = () => {};
export const onChangeAll = (f: typeof changeAll) => { changeAll = f; };

export async function showShelf(api: LamplightApi, revise: (id: string, title: string) => void, project: (id: string) => void, again: (id: string, title: string) => void, goOn: (works: Work[], into?: TemplateId, writeIn?: WriteIn) => void) {
  const back = () => void showShelf(api, revise, project, again, goOn);
  const { works } = await api.shopState();
  const row = (w: Work) => {
    const note = el('div.hint.work-note');
    // Moved rather than deleted: the user can say where to, as long as there is a main file to recognise it by.
    const showGone = () => note.replaceChildren(W.gone, ...(w.hasMain ? [' ', el('button.link', { type: 'button', onclick: async () => {
      const found = await api.relinkWork(w.id);
      if (found === 'found') note.textContent = W.relinked;
      if (found === 'wrong') note.replaceChildren(W.relinkWrong, ' ', note.querySelector('button')!);
      if (found === 'broad') note.replaceChildren(W.relinkBroad, ' ', note.querySelector('button')!);
      if (found === 'taken') note.replaceChildren(W.relinkTaken, ' ', note.querySelector('button')!);
    } }, W.relink)] : []));
    // Shared as one file the user saves, or puts in a connected cloud folder, and passes on themselves (road-to-1.1.md
    // A8, docs/plan-1.5.md E2). A cancelled save changes nothing.
    const shareAs = async (as: ShareFormat, cloud?: ShareOptions['clouds'][number]) => {
      const done = await api.shareWork(w.id, as, cloud?.id);
      if (done === 'gone') showGone();
      if (done === 'empty') note.textContent = W.takeEmpty;
      if (done === 'saved') note.textContent = W.taken;
      if (done === 'cloud') note.textContent = fill(W.inCloud, { name: cloud!.label });
    };
    // With a cloud folder connected, the user says where it goes; otherwise the save dialog asks.
    const where = (as: ShareFormat, clouds: ShareOptions['clouds']) => {
      if (!clouds.length) return void shareAs(as);
      note.replaceChildren(W.shareWhere, ' ',
        el('button.link.share-here', { type: 'button', onclick: () => shareAs(as) }, W.shareHere),
        ...clouds.flatMap((c) => [' ', el('button.link.share-cloud', { type: 'button', onclick: () => shareAs(as, c) }, fill(W.shareInto, { name: c.label }))]));
      note.querySelector('button')!.focus();
    };
    // The format that suits the work comes first; with only one, there is nothing to pick.
    const askLock = () => {
      const word = el('input', { type: 'text', maxlength: 64, autocomplete: 'off', spellcheck: 'false', placeholder: L.hint, 'aria-label': L.hint }) as HTMLInputElement;
      const form = el('form.lock-form', {}, word, el('button.link', { type: 'button', onclick: () => { word.value = someLock(); word.select(); } }, L.make), el('button', { type: 'submit' }, L.go), el('div.hint', {}, L.warn));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = word.value.trim();
        if (password.length < LOCK_LEAST) { word.focus(); return void (form.lastElementChild!.textContent = L.short); }
        const done = await api.shareLocked(w.id, password);
        if (done === 'gone') showGone();
        if (done === 'saved') note.replaceChildren(fill(L.saved, { password }), ' ', el('button.link', { type: 'button', onclick: (ev: Event) => { void api.copyText(password); (ev.target as HTMLElement).textContent = L.copied; } }, L.copy));
      });
      note.replaceChildren(form);
      word.focus();
    };
    const send = el('div.work-send');
    const take = async () => {
      const o = await api.shareOptions(w.id);
      if (!o) return showGone();
      // Straight into a message, without a file saved first (D41).
      send.replaceChildren(sendRow(api, w.id, o));
      if (o.formats.length === 1) return where(o.formats[0], o.clouds);
      const label = { pdf: W.takePdf, page: W.takePage, long: W.takeLong, file: W.takeFile, zip: W.takeZip };
      note.replaceChildren(W.takeAs, ...o.formats.flatMap((f) => [' ', el(`button.link.take-${f}`, { type: 'button', onclick: () => where(f, o.clouds) }, label[f])]),
        ...(o.formats.includes('page') ? [' ', el('button.link.take-locked', { type: 'button', onclick: askLock }, L.take)] : []));
      note.querySelector('button')!.focus();
    };
    // The user's own marks (plan-2.1.md K1): a star before the name, tags and a note under it.
    const star = el('button.work-star', { type: 'button', onclick: async () => {
      w.star = !w.star;
      paintStar();
      await api.markWork(w.id, { star: w.star });
      marksChanged();
    } });
    const paintStar = () => {
      star.textContent = w.star ? '\u2605' : '\u2606';
      star.setAttribute('aria-pressed', String(w.star));
      star.setAttribute('aria-label', `${w.star ? W.unstar : W.star} \u00B7 ${w.title}`);
      star.title = w.star ? W.unstar : W.star;
    };
    paintStar();
    const marks = el('div.work-marks');
    const paintMarks = () => marks.replaceChildren(
      ...w.tags.map((tag) => el('button.work-tag', { type: 'button', title: fill(W.tagOnly, { tag }), onclick: () => pickTag(tag) }, `#${tag}`)),
      ...(w.score ? [el('span.work-score', {}, W.scores[w.score - 1])] : []),
      ...(w.lesson ? [el('span.work-memo', {}, fill(W.lessonLine, { text: w.lesson }))] : []),
      ...(w.note ? [el('span.work-memo', {}, w.note)] : []));
    paintMarks();
    const editMarks = () => {
      const named = el('input', { type: 'text', maxlength: TITLE_CHARS, value: w.title, 'aria-label': W.rename }) as HTMLInputElement;
      const tags = el('input', { type: 'text', value: w.tags.join(', '), placeholder: W.tagsPlaceholder, 'aria-label': W.tags, list: 'shelf-tags', spellcheck: 'false' }) as HTMLInputElement;
      const memo = el('textarea', { rows: 2, maxlength: MARK_NOTE_CHARS, placeholder: W.notePlaceholder, 'aria-label': W.note }) as HTMLTextAreaElement;
      memo.value = w.note ?? '';
      // How it turned out, and what to mind next time (plan-2.1.md K147): the next slip for this kind of work has it ready.
      let score = w.score ?? 0;
      const scores = SCORES.map((s) => el('button.kind-chip', { type: 'button', onclick: () => { score = score === s ? 0 : s; paintScores(); } }, W.scores[s - 1]));
      const paintScores = () => scores.forEach((b, i) => b.setAttribute('aria-pressed', String(score === SCORES[i])));
      paintScores();
      const lesson = el('input', { type: 'text', maxlength: LESSON_CHARS, value: w.lesson ?? '', placeholder: W.lessonPlaceholder, 'aria-label': W.lesson }) as HTMLInputElement;
      const form = el('form.work-mark-form', {}, el('label', {}, W.rename, named), el('div.kind-chips', { role: 'group', 'aria-label': W.scoreLabel }, el('span.hint', {}, W.scoreLabel), ...scores), lesson, tags, memo, el('div.work-mark-actions', {},
        el('button.link', { type: 'button', onclick: () => note.replaceChildren() }, W.marksCancel), el('button.link', { type: 'submit' }, W.marksSave)));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const renamed = named.value.trim() && named.value.trim() !== w.title;
        if (renamed) w.title = named.value.trim();
        w.tags = tagsOf(tags.value);
        w.note = memo.value.trim() || undefined;
        w.score = score || undefined;
        w.lesson = lesson.value.trim() || undefined;
        await api.markWork(w.id, { ...(renamed ? { title: w.title } : {}), tags: w.tags, note: w.note ?? '', score, lesson: w.lesson ?? '' });
        note.replaceChildren();
        paintMarks();
        marksChanged();
        if (renamed) draw();
      });
      note.replaceChildren(form);
      tags.focus();
    };
    // What is done less often waits behind one word (plan-2.1.md K17).
    const rest = el('div.work-rest', { hidden: true });
    const moreButton = el('button.link.work-more', { type: 'button', 'aria-expanded': 'false', onclick: () => {
      rest.hidden = !rest.hidden;
      if (!rest.childElementCount) rest.append(...restOf());
      moreButton.setAttribute('aria-expanded', String(!rest.hidden));
      moreButton.textContent = rest.hidden ? W.actions : W.fewer;
    } }, W.actions);
    // Taken in hand as material for the next one (plan-2.1.md K19); several can be, and the foot of the card says which.
    const holdButton = el('button.link.work-hold', { type: 'button', onclick: () => {
      const at = held.indexOf(w);
      if (at >= 0) held.splice(at, 1);
      else if (held.length < MAX_HELD) held.push(w);
      paintHeld();
    } });
    holdButton.dataset.hold = w.id;
    holdButton.textContent = held.includes(w) ? W.putBack : W.hold;
    return el('li.work', { 'data-id': w.id },
      star,
      workIconEl(w.icon),
      el('div.work-text', {},
        el('div', {}, el('b', {}, w.title)),
        inside.has(w.id) ? el('div.work-inside', {}, ...marked(inside.get(w.id)!, filter.query)) : null,
        el('div.hint', {}, w.date, w.rounds ? ` \u00B7 ${w.rounds === 1 ? W.roundsOne : fill(W.rounds, { n: String(w.rounds) })}` : ''),
        marks,
        send,
        note),
      el('div.work-actions', {},
        el('button.link', { type: 'button', onclick: async () => { if (!(await api.openWork(w.id))) showGone(); } }, W.open),
        el('button.link', { type: 'button', onclick: () => revise(w.id, w.title) }, W.revise),
        el('button.link.work-peek', { type: 'button', onclick: () => void showPeek(api, found, found.indexOf(w), back) }, W.peek),
        el('button.link.work-take', { type: 'button', onclick: take }, W.take),
        moreButton,
        rest),
    );
    function restOf() {
      return [
        el('button.link.work-again', { type: 'button', onclick: () => again(w.id, w.title) }, W.again),
        el('button.link.work-other-way', { type: 'button', onclick: () => otherWay(w.id, w.title) }, strings.ui.anotherWay.open),
        w.hasMain ? el('button.link.work-same', { type: 'button', onclick: () => same(w.id, w.title) }, W.same) : null,
        w.hasMain ? holdButton : null,
        w.hasMain ? el('button.link.work-frame', { type: 'button', onclick: async () => {
          note.textContent = W.framing;
          note.textContent = W.framed[await api.frameWork(w.id)];
          window.dispatchEvent(new Event('framed'));
        } }, W.frame) : null,
        w.hasMain ? el('button.link.work-into', { type: 'button', onclick: () => showInto(w, (into) => goOn([w], into), (to) => goOn([w], undefined, to), back) }, W.into) : null,
        w.hasMain ? el('button.link.work-print', { type: 'button', onclick: async () => {
          note.textContent = W.printing;
          const sent = await api.printWork(w.id).catch(() => false);
          note.textContent = sent === null ? W.printElsewhere : sent ? W.printed : '';
        } }, W.print) : null,
        el('button.link.work-pictures', { type: 'button', onclick: async () => {
          const n = await api.takePictures(w.id).catch(() => 0);
          note.textContent = n === null ? '' : n ? fill(W.picturesTaken, { n: String(n) }) : W.picturesNone;
        } }, W.pictures),
        el('button.link.work-origin', { type: 'button', onclick: () => void showOrigin(api, w, back) }, strings.ui.origin.title),
        el('button.link.work-card-make', { type: 'button', onclick: async () => showWorkCard(api, w, (await api.peekWork(w.id).catch(() => null))?.picture, back) }, W.card),
        // Looked at again in a while (plan-2.1.md K98): a note with its day, that opens this work.
        (() => {
          const box = el('span.work-later');
          const ask = el('button.link', { type: 'button', onclick: () => {
            box.replaceChildren(...([7, 30, 90] as const).map((n) => el('button.link', { type: 'button', onclick: async () => {
              const day = new Date();
              day.setDate(day.getDate() + n);
              const kept = await api.changeDesk({ do: 'addNote', text: fill(W.laterNote, { title: w.title }), due: localDay(day), work: w.id });
              note.textContent = kept ? W.laterKept : strings.ui.notes.full;
              box.replaceChildren(ask);
            } }, W.laterIn[n])));
            box.querySelector('button')?.focus();
          } }, W.later);
          box.append(ask);
          return box;
        })(),
        el('button.link.work-mark', { type: 'button', onclick: editMarks }, W.marks),
        el('button.link.work-project', { type: 'button', onclick: () => project(w.project) }, strings.ui.projects.seeProject),
        el('button.link.work-away', { type: 'button', onclick: async () => {
          w.away = !w.away;
          await api.markWork(w.id, { away: w.away });
          paintAway();
          draw();
        } }, w.away ? W.bringBack : W.putAway),
      ].filter((b) => b !== null);
    }
  };
  // As a wall of pictures (plan-2.1.md K29): each fetched only as it comes into view.
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      seen.unobserve(e.target);
      const id = (e.target as HTMLElement).dataset.id!;
      void api.workThumb(id).then((src) => { if (src) e.target.querySelector('.tile-picture')!.replaceChildren(el('img', { src, alt: '' })); });
    }
  });
  const tile = (w: Work) => {
    const li = el('li.work.tile', { 'data-id': w.id }, el('button.tile-open', { type: 'button', onclick: () => void showPeek(api, found, found.indexOf(w), back) },
      el('span.tile-picture', {}, workIconEl(w.icon)), el('b', {}, `${w.star ? '\u2605 ' : ''}${w.title}`), el('span.hint', {}, w.date)));
    if (w.hasMain) seen.observe(li);
    return li;
  };
  // What was put away (plan-2.1.md K43), shown only when asked for.
  const awayChip = el('button.kind-chip', { type: 'button', 'aria-pressed': String(!!beginWith?.filter.away), onclick: () => {
    filter.away = !filter.away;
    awayChip.setAttribute('aria-pressed', String(filter.away));
    draw();
  } });
  const paintAway = () => {
    const n = works.filter((w) => w.away).length;
    awayChip.hidden = !n && !filter.away;
    awayChip.textContent = fill(W.awayN, { n: String(n) });
  };
  const wall = el('button.kind-chip.wall-chip', { type: 'button', 'aria-pressed': String(gallery), onclick: () => {
    gallery = !gallery;
    wall.setAttribute('aria-pressed', String(gallery));
    draw();
  } }, W.gallery);
  const held: Work[] = [];
  const hand = el('div.shelf-hand', { role: 'status', hidden: true });
  /** The ones in hand marked all at once (plan-2.1.md K59): a star, a tag, or off the shelf. */
  const tidyHeld = () => {
    const each = async (mark: (w: Work) => Parameters<LamplightApi['markWork']>[1]) => {
      await Promise.all(held.map((h) => { const m = mark(h); Object.assign(h, m); return api.markWork(h.id, m); }));
      marksChanged();
      draw();
      paintHeld();
    };
    const starred = held.every((h) => h.star);
    const away = held.every((h) => h.away);
    const tag = el('input.held-tag', { type: 'text', placeholder: W.tagAll, 'aria-label': W.tagAll, list: 'shelf-tags', spellcheck: 'false' }) as HTMLInputElement;
    const form = el('form.held-tags', {}, tag, el('button.link', { type: 'submit' }, W.tagAllGo));
    form.addEventListener('submit', (e) => { e.preventDefault(); if (tag.value.trim()) void each((h) => ({ tags: tagsOf([...h.tags, ...tagsOf(tag.value)]) })); });
    return [
      el('button.link', { type: 'button', onclick: () => void each(() => ({ star: !starred })) }, starred ? W.unstarAll : W.starAll),
      form,
      el('button.link', { type: 'button', onclick: async () => { await each(() => ({ away: !away })); paintAway(); held.length = 0; paintHeld(); } }, away ? W.bringAllBack : W.putAllAway),
    ];
  };
  const askBox = el('div.held-ask');
  const paintHeld = () => {
    askBox.replaceChildren();
    hand.hidden = !held.length;
    for (const b of Array.from(list.querySelectorAll<HTMLElement>('.work-hold'))) b.textContent = held.some((h) => h.id === b.dataset.hold) ? W.putBack : W.hold;
    hand.replaceChildren(el('span', {}, fill(W.holding, { n: String(held.length), titles: held.map((h) => fill(W.heldTitle, { title: h.title })).join('') })),
      el('button.link', { type: 'button', onclick: () => { held.length = 0; paintHeld(); } }, W.putAllBack),
      el('button.link', { type: 'button', onclick: async (e: Event) => {
        const b = e.currentTarget as HTMLButtonElement;
        b.disabled = true;
        const n = await api.packWorks(held.map((h) => h.id)).catch(() => -1);
        b.disabled = false;
        if (n !== null) b.textContent = n < 0 ? W.packFailed : fill(W.packed, { n: String(n) });
      } }, W.pack),
      held.length === 2 ? el('button.link.held-beside', { type: 'button', onclick: () => void showBeside(api, [held[0], held[1]], back) }, strings.ui.beside.go) : '',
      held.length > 1 && held.length <= MANY ? el('button.link.held-change', { type: 'button', onclick: () => changeAll(held.map(({ id, title }) => ({ id, title }))) }, W.changeAll) : '',
      held.length > 1 && held.length <= ASK_AT_ONCE ? el('button.link.held-ask-open', { type: 'button', onclick: () => { askBox.replaceChildren(askWork(api, held[0], held.slice(1))); askBox.querySelector('input')?.focus(); } }, strings.ui.askWork.many) : '',
      // One after the other to the printer (plan-2.1.md K279): each has its own window to say how, and calling one off ends it there.
      held.length > 1 ? el('button.link.held-print', { type: 'button', onclick: async (e: Event) => {
        const b = e.currentTarget as HTMLButtonElement;
        const all = held.filter((h) => h.hasMain);
        b.disabled = true;
        let n = 0;
        const not: string[] = [];
        for (const h of all) {
          b.textContent = fill(W.printing, { n: String(n + not.length + 1), all: String(all.length) });
          const sent = await api.printWork(h.id).catch(() => null);
          if (sent === false) break;
          if (sent) n++; else not.push(h.title);
        }
        b.disabled = false;
        b.textContent = fill(not.length ? W.printedNot : W.printedAll, { n: String(n), titles: not.map((title) => fill(W.heldTitle, { title })).join('') });
      } }, W.printAll) : '',
      held.length > 1 && held.length <= MERGE_MOST && held.every((h) => h.hasMain) ? el('button.link.held-merge', { type: 'button', onclick: () => { askBox.replaceChildren(mergeWorks([...held])); askBox.querySelector('input')?.focus(); } }, strings.ui.mergeWorks.open) : '',
      el('button.link.held-swap', { type: 'button', onclick: () => { askBox.replaceChildren(swapWords(api, [...held])); askBox.querySelector('input')?.focus(); } }, strings.ui.swapWords.open),
      ...tidyHeld(),
      el('button.default', { type: 'button', onclick: () => goOn([...held]) }, W.goOn));
  };
  // Words found inside the files (plan-2.1.md K18), a moment after the typing stops: those works join the ones found by name.
  const inside = new Map<string, string>();
  let insideTimer: ReturnType<typeof setTimeout> | undefined;
  const lookInside = () => {
    clearTimeout(insideTimer);
    inside.clear();
    const query = filter.query.trim();
    if (query.length < 2) return;
    insideTimer = setTimeout(async () => {
      const hits = await api.searchInside(query);
      if (!hits?.length || filter.query.trim() !== query || !list.isConnected) return;
      for (const h of hits) inside.set(h.id, h.line);
      draw();
    }, 250);
  };
  const many = works.length > FEW_WORKS;
  const list = el('ul.works', { tabindex: 0 });
  const count = el('div.hint.works-count', { 'aria-live': 'polite' });
  // Opened again to look at it in a way that was kept (plan-2.1.md K118).
  const filter: Required<ShelfFilter> = { query: '', kind: null, shop: null, star: false, tag: null, away: false, ...beginWith?.filter };
  let order: ShelfOrder = beginWith?.order ?? 'new';
  beginWith = null;
  paintAway();
  let found = works;
  let drawn = 0;
  let lastMonth = '';

  const more = el('li.works-more', {}, el('button.link', { type: 'button', onclick: () => {
    const from = list.querySelectorAll('.work').length;
    drawNext();
    list.querySelectorAll<HTMLElement>('.work')[from]?.querySelector('button')?.focus();
  } }));
  const drawNext = () => {
    more.remove();
    const batch = found.slice(drawn, drawn + SHELF_PAGE);
    for (const group of many && (order === 'new' || order === 'old') ? byMonth(batch) : [{ month: '', works: batch }]) {
      if (group.month && group.month !== lastMonth) list.append(el('li.works-month', {}, monthName(group.month, locale())));
      lastMonth = group.month;
      list.append(...group.works.map(gallery ? tile : row));
    }
    drawn += batch.length;
    if (drawn < found.length) {
      (more.firstChild as HTMLElement).textContent = fill(W.more, { n: String(found.length - drawn) });
      list.append(more);
    }
  };
  const draw = () => {
    const named = new Set(filterWorks(works, filter).map((w) => w.id));
    found = inOrder(filterWorks(works, { ...filter, query: '' }).filter((w) => named.has(w.id) || inside.has(w.id)), order);
    drawFound();
  };
  const drawFound = () => {
    drawn = 0;
    lastMonth = '';
    list.classList.toggle('gallery', gallery);
    list.replaceChildren();
    list.scrollTop = 0;
    drawNext();
    if (!found.length) list.append(el('li.works-none', {}, W.noMatch));
    count.textContent = filter.query.trim() || filter.kind || filter.shop || filter.star || filter.tag ? fill(W.found, { n: String(found.length) }) : '';
  };

  const askFor = (query: string) => {
    filter.query = query;
    lookInside();
    draw();
  };
  const search = el('input.shelf-search', { type: 'search', placeholder: W.search, 'aria-label': W.search, spellcheck: 'false',
    // Still choosing the character: wait until the word is settled.
    oninput: (e: InputEvent) => { if (!e.isComposing) askFor(search.value); },
    oncompositionend: () => askFor(search.value),
    onkeydown: (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') list.querySelector<HTMLElement>('.work button')?.focus();
      // The first Esc takes back the words; the next one puts the shelf away, as on any other card.
      if (e.key === 'Escape' && search.value) {
        e.stopPropagation();
        search.value = '';
        askFor('');
      }
    },
  }) as HTMLInputElement;
  // One row picks a kind, the other a shop (plan-1.8 H7); a press in one row leaves the other as it was.
  const chipRow = <K extends 'kind' | 'shop' | 'tag'>(key: K, label: string, cls: string, options: { value: Required<ShelfFilter>[K]; label: string; n: number }[]) => {
    const row = el(`div.kind-chips.${cls}`, { role: 'group', 'aria-label': label });
    row.append(...[{ value: null as Required<ShelfFilter>[K], label: W.all, n: works.length }, ...options].map((o) => el('button.kind-chip', {
      type: 'button', 'aria-pressed': String(o.value === filter[key]), onclick: (e: Event) => {
        filter[key] = o.value;
        for (const c of Array.from(row.children)) c.setAttribute('aria-pressed', String(c === e.currentTarget));
        draw();
      },
    }, `${o.label} ${o.n}`)));
    return row;
  };
  const chips = chipRow('kind', W.kindsLabel, 'by-kind', kindsOf(works).map(({ kind, n }) => ({ value: kind, label: W.kinds[kind], n })));
  // The street's names over the doors, home first.
  const shopChips = chipRow('shop', W.shopsLabel, 'by-shop', shopsOf(works).map(({ shop, n }) => ({ value: shop, label: W.shops[shop], n })));

  // The starred ones, the order they are read in, and a row of the user's own tags (plan-2.1.md K1), drawn again as marks change.
  const starred = el('button.kind-chip.star-chip', { type: 'button', 'aria-pressed': String(filter.star), onclick: () => {
    filter.star = !filter.star;
    starred.setAttribute('aria-pressed', String(filter.star));
    draw();
  } });
  const sort = el('select.shelf-order', { 'aria-label': W.orderLabel }, ...SHELF_ORDERS.map((o) => el('option', { value: o }, W.orders[o]))) as HTMLSelectElement;
  sort.value = order;
  sort.addEventListener('change', () => { order = sort.value as ShelfOrder; draw(); });
  search.value = filter.query;
  if (filter.query) lookInside();
  // The ways of looking that were kept (plan-2.1.md K118), and a name for this one.
  const views = el('div.kind-chips.shelf-views', { role: 'group', 'aria-label': W.views });
  const viewName = el('input', { type: 'text', maxlength: VIEW_CHARS, placeholder: W.viewName, 'aria-label': W.viewName }) as HTMLInputElement;
  const viewForm = el('form.key-form', { hidden: true }, viewName, el('button', { type: 'submit' }, W.viewKeep));
  const drawViews = (list: readonly ShelfView[]) => views.replaceChildren(
    ...list.map((v) => el('span.sound-set', {}, el('button.kind-chip', { type: 'button', onclick: () => { beginWith = v; back(); } }, v.name),
      el('button.link', { type: 'button', 'aria-label': fill(W.viewDrop, { name: v.name }), title: fill(W.viewDrop, { name: v.name }), onclick: async () => { const desk = await api.changeDesk({ do: 'dropView', id: v.id }); if (desk) drawViews(desk.views); } }, '\u00D7'))),
    el('button.link', { type: 'button', onclick: () => { viewForm.hidden = !viewForm.hidden; if (!viewForm.hidden) viewName.focus(); } }, W.viewAdd));
  viewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const desk = viewName.value.trim() && await api.changeDesk({ do: 'keepView', view: { name: viewName.value, filter, order } });
    if (!desk) { viewName.placeholder = W.viewFull; viewName.value = ''; return; }
    viewName.value = '';
    viewForm.hidden = true;
    drawViews(desk.views);
  });
  if (many) void api.desk().then((desk) => drawViews(desk.views));
  const tagRow = el('div.shelf-tagrow');
  const known = el('datalist', { id: 'shelf-tags' });
  function marksChanged() {
    const n = works.filter((w) => w.star).length;
    starred.textContent = `\u2605 ${W.starred} ${n}`;
    const tags = tagCounts(works);
    if (filter.tag && !tags.some((t) => t.tag.toLowerCase() === filter.tag!.toLowerCase())) filter.tag = null;
    known.replaceChildren(...tags.map((t) => el('option', { value: t.tag })));
    tagRow.replaceChildren(...(tags.length ? [chipRow('tag', W.tags, 'by-tag', tags.map(({ tag, n: k }) => ({ value: tag, label: `#${tag}`, n: k })))] : []));
  }
  function pickTag(tag: string) {
    if (!many) return;
    filter.tag = tag;
    marksChanged();
    draw();
  }

  marksChanged();
  draw();
  // The user's own older files put up beside the shop's works (plan-2.1.md K249).
  const shelve = el('button.shelf-shelve', { type: 'button', onclick: async () => {
    const n = await api.shelveFiles();
    if (n) back();
    else if (n === 0) shelve.textContent = W.shelveNone;
  } }, W.shelve);
  // Works whose folder has moved (plan-2.1.md K241): all of them looked for in one place.
  const lostLine = el('div.hint.shelf-lost', { role: 'status', hidden: true });
  void api.lostWorks().then((ids) => {
    if (!ids.length || !lostLine.isConnected) return;
    const look = el('button.link', { type: 'button', onclick: async () => {
      const r = await api.findLostWorks();
      if (r) lostLine.replaceChildren(fill(r.found ? W.lostFound : W.lostNone, { n: String(r.found) }), ...(r.left ? [' ', fill(W.lostLeft, { n: String(r.left) }), ' ', look] : []));
    } }, W.lostLook);
    const which = el('button.link', { type: 'button', onclick: () => { found = works.filter((w) => ids.includes(w.id)); drawFound(); } }, W.lostWhich);
    lostLine.replaceChildren(fill(W.lost, { n: String(ids.length) }), ' ', look, ' ', which);
    lostLine.hidden = false;
  });
  replaceOpen(el('div.card.paper.shelf-card', { role: 'dialog', 'aria-label': W.title },
    closeButton(),
    withPortrait('adeng', 'happy', el('div.card-title', {}, W.title), el('div', {}, works.length ? W.text : W.empty)),
    many ? el('div.shelf-tools', {}, search, el('div.shelf-order-row', {}, starred, wall, awayChip, sort, el('button.link', { type: 'button', onclick: () => { if (found.length) showSlides(api, found, back); } }, W.slides), el('button.link', { type: 'button', onclick: () => void api.saveText(workList(works), workListName(works.length), 'csv') }, W.list)), views, viewForm, chips, /* One shop alone leaves nothing to pick. */ shopsOf(works).length > 1 ? shopChips : null, tagRow, count) : null,
    known,
    lostLine,
    works.length ? list : null,
    hand,
    askBox,
    el('div.actions', {}, shelve, works.length ? el('button.shelf-check-open', { type: 'button', onclick: () => void showShelfCheck(api, works, back) }, strings.ui.shelfCheck.open) : null, works.length ? el('button.shelf-book', { type: 'button', onclick: () => void showPortfolio(api, back) }, strings.ui.portfolio.button) : null),
  ));
  if (many) search.focus();
}
