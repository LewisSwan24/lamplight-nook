import { counted } from '../shared/counts';
import cafeUrl from '../../assets/sprites/cafe.png';
import studyUrl from '../../assets/sprites/study.png';
import adengUrl from '../../assets/sprites/adeng.png';
import catUrl from '../../assets/sprites/cat.png';
import emotesUrl from '../../assets/ui/emotes.png';
import { strings } from '../shared/i18n';
import { homeScene } from '../shared/scenes';
import { notesInOrder, threeOn, type Desk, type MiniPart } from '../shared/desk';
import { clockWords, timersInOrder, type Timer } from '../shared/timers';
import { leftMs } from '../shared/focus';
import { fill, locale } from '../shared/i18n';
import { doneWords } from '../shared/echo';
import { dayLog } from '../shared/daylog';
import { nowOn } from '../shared/dayplan';
import { answerSaid, answersTo, isAsked, unitSaid, type Answer } from '../shared/answers';
import { meant, whenSaid, type Meant, surely } from '../shared/oneline';
import { localDay } from '../shared/localday';
import { MINI_IDLE, type MiniState, miniLine } from '../shared/mini';
import { standPoint } from './game/layout';
import { CAT_FRAME, STAFF_ANIMS, STAFF_FRAME, staffFrames } from './game/sprites';
import { EMOTES } from './ui/emotes';

const M = strings.ui.mini;
/** The part of the shop the window shows, in art pixels: the counter and the floor in front of it. */
const VIEW = { x: 200, y: 42, w: 96, h: 60 } as const;
/** Where Adeng stands (feet) and the cat naps, in shop coordinates (game/layout.ts anchors). */
const ADENG = standPoint('counter', 'adeng', homeScene());
const CAT = { x: 206, y: 84 };
/** Where the counter's top begins, in both scenes (scripts/art/scene.py, study.py). */
const FRONT = { y: 76 };
/** Frames per second while something is happening, and while the shop just waits (saves the battery). */
const FPS_BUSY = 8;
const FPS_IDLE = 2;

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;
const status = document.querySelector<HTMLElement>('#status')!;
document.title = M.title;
/** The page is drawn 288 wide, and as many times that as the window is (plan-2.1.md K80). */
const fit = () => { document.documentElement.style.zoom = String(window.innerWidth / 288); };
fit();
window.addEventListener('resize', fit);
document.querySelector('#stage')!.setAttribute('aria-label', M.open);

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = fail;
  img.src = src;
});

let state: MiniState = MINI_IDLE;
let frame = 0;

function show(next: MiniState) {
  state = next;
  document.body.dataset.status = next.status;
  status.textContent = miniLine(next, M);
  status.title = status.textContent;
}

async function start() {
  const [cafe, adeng, cat, emotes] = await Promise.all([load(homeScene() === 'study' ? studyUrl : cafeUrl), load(adengUrl), load(catUrl), load(emotesUrl)]);
  const draw = () => {
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    ctx.drawImage(cafe, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 0, 0, VIEW.w, VIEW.h);
    // The cat naps on the floor whatever happens; it breathes slowly.
    const catFrames = cat.width / CAT_FRAME.width;
    const c = Math.floor(frame / 3) % catFrames;
    ctx.drawImage(cat, c * CAT_FRAME.width, 0, CAT_FRAME.width, CAT_FRAME.height, CAT.x - VIEW.x, CAT.y - VIEW.y, CAT_FRAME.width, CAT_FRAME.height);
    const frames = staffFrames(state.pose, 'down');
    const f = frames[frame % frames.length];
    const { width: w, height: h, perRow } = STAFF_FRAME;
    ctx.drawImage(adeng, (f % perRow) * w, Math.floor(f / perRow) * h, w, h, ADENG.x - VIEW.x - w / 2, ADENG.y - VIEW.y - h, w, h);
    // Adeng is behind the counter: its front comes over the legs.
    ctx.drawImage(cafe, ADENG.x - w / 2, FRONT.y, w, ADENG.y - FRONT.y, ADENG.x - VIEW.x - w / 2, FRONT.y - VIEW.y, w, ADENG.y - FRONT.y);
    if (state.bubble) {
      const i = EMOTES.indexOf(state.bubble) * 2 + (Math.floor(frame / 4) % 2);
      ctx.drawImage(emotes, i * 16, 0, 16, 16, ADENG.x - VIEW.x + 4, ADENG.y - VIEW.y - h - 12, 16, 16);
    }
  };
  const tick = () => {
    frame++;
    draw();
    const quiet = state.status === 'idle' || document.hidden;
    const fps = quiet ? FPS_IDLE : Math.min(FPS_BUSY, STAFF_ANIMS[state.pose].fps);
    setTimeout(tick, 1000 / fps);
  };
  tick();
}

/**
 * The focus clock and today's notes in the corner (plan-2.1.md K27): the time left, or a button to start; and the first
 * note that is due, to tick off from here.
 */
const FOCUS_MINUTES = 25;
const deskBar = document.querySelector<HTMLElement>('#desk')!;
let desk: Desk | null = null;
const node = (tag: string, cls: string, text: string, press?: () => void) => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  if (press) n.addEventListener('click', press);
  return n;
};
const change = async (c: Parameters<typeof window.lamplight.changeDesk>[0]) => {
  desk = (await window.lamplight.changeDesk(c)) ?? desk;
  paintDesk();
};
const leftWords = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const timeNow = () => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(new Date());
const timerNow = (t: Timer) => `${t.name || strings.ui.timers.plain} ${clockWords(t.until - Date.now())}`;
/** What the shop answers to a line written here, for a few seconds (plan-2.1.md K433). */
let echoed = '';
function paintDesk() {
  if (!desk) return;
  if (echoed) return void deskBar.replaceChildren(node('span', 'note', echoed));
  const today = localDay(new Date());
  // Only what was picked for the corner (plan-2.1.md K128).
  const has = (p: MiniPart) => desk!.mini.includes(p);
  const due = has('notes') ? notesInOrder(desk.notes).filter((n) => !n.done && n.due && n.due <= today) : [];
  const clock = desk.clock && leftMs(desk.clock, Date.now()) > 0
    ? node('span', 'clock', fill(desk.clock.resting ? M.restLeft : M.focusLeft, { time: leftWords(leftMs(desk.clock, Date.now())) }))
    : node('button', 'clock', fill(M.focusStart, { n: String(FOCUS_MINUTES) }), () => void change({ do: 'startClock', minutes: FOCUS_MINUTES }));
  const note = due[0];
  // The nearest timer (K85) goes before the focus clock when that is not running.
  const timer = has('timer') ? timersInOrder(desk.timers)[0] : undefined;
  deskBar.replaceChildren(...(has('time') ? [node('span', 'time', timeNow())] : []), ...(timer ? [node('span', 'timer', timerNow(timer))] : []), ...(has('focus') && (!timer || desk.clock) ? [clock] : []), ...(note ? [node('span', 'note', due.length > 1 ? fill(M.notes, { n: String(due.length), text: note.text }) : note.text), node('button', 'tick', '\u2713', () => void change({ do: 'editNote', id: note.id, done: true }))] : []));
  // With no note due, the next of today's three (plan-2.1.md K76), and after them the nearest day counted down to (K60).
  const three = threeOn(desk.three, today).items;
  const at = note || !has('three') ? -1 : three.findIndex((i) => i.text && !i.done);
  if (at >= 0) deskBar.append(node('span', 'note', fill(M.three, { n: String(at + 1), text: three[at].text })), node('button', 'tick', '\u2713', () => void change({ do: 'tickThree', at, done: true })));
  // What the day's plan has now or next, and the first thing of the day's sheet not noted yet (plan-2.1.md K419): one line, one tick.
  const free = !note && at < 0;
  const time = new Date().toTimeString().slice(0, 5);
  const on = free && has('plan') ? nowOn(desk.plan[today] ?? [], time) : {};
  const block = on.now ?? on.next;
  if (block) deskBar.append(node('span', 'note', `${block.at} ${block.text}`));
  const log = free && !block && has('log') ? dayLog(desk, today) : null;
  const habit = log?.habits.find((h) => !h.done.includes(today) && (!h.at || h.at <= time));
  const chore = habit ? undefined : log?.chores.find((c) => !c.done.includes(today));
  const thirsty = !!log?.water && !habit && !chore && (desk.water.days[today] ?? 0) < desk.water.goal;
  if (habit) deskBar.append(node('span', 'note', habit.name), node('button', 'tick', '\u2713', () => void change({ do: 'tickHabit', id: habit.id, day: today, done: true })));
  else if (chore) deskBar.append(node('span', 'note', chore.name), node('button', 'tick', '\u2713', () => void change({ do: 'didChore', id: chore.id, done: true })));
  else if (thirsty) deskBar.append(node('span', 'note', `${strings.ui.water.title} ${desk.water.days[today] ?? 0}/${desk.water.goal}`), node('button', 'tick', '+', () => void change({ do: 'water', n: (desk!.water.days[today] ?? 0) + 1 })));
  const near = !free || block || habit || chore || thirsty || !has('counts') ? undefined : counted(desk.counts, today).find((c) => c.left >= 0);
  const C = strings.ui.counts;
  if (near) deskBar.append(node('span', 'note', fill(C.line, { name: near.name, left: near.left === 0 ? C.today : near.left === 1 ? C.tomorrow : fill(C.left, { n: String(near.left) }) })));
  deskBar.append(Object.assign(node('button', 'plus', '+', startWriting), { title: M.write, ariaLabel: M.write }));
  const tick = deskBar.querySelector('.tick');
  tick?.setAttribute('aria-label', M.tick);
  tick?.setAttribute('title', M.tick);
}
/** A note written down here (plan-2.1.md K48): Enter keeps it, Esc or clicking elsewhere leaves it; a word like "tomorrow" gives it a day. */
const writeForm = document.querySelector<HTMLFormElement>('#write')!;
const writeBox = writeForm.querySelector('input')!;
writeBox.placeholder = M.writeHint;
writeBox.setAttribute('aria-label', M.writeHint);
const endWriting = () => {
  if (writeForm.hidden) return;
  writeForm.hidden = true;
  deskBar.hidden = false;
  void window.lamplight.miniWrote();
};
const startWriting = () => {
  writeForm.hidden = false;
  deskBar.hidden = true;
  writeBox.focus();
};
// Something that has a place of its own goes there (plan-2.1.md K406); Esc on the line under the box keeps it a note.
let belongs: Meant | null = null;
/** What a question typed here comes to (plan-2.1.md K498); it is answered, not written down. */
let answer: Answer | null = null;
const meantLine = document.createElement('button');
meantLine.type = 'button';
meantLine.className = 'mini-meant';
meantLine.hidden = true;
const lookMeant = () => {
  belongs = (desk && surely(meant(writeBox.value, desk, localDay(new Date())))) || null;
  answer = (desk && !belongs && isAsked(writeBox.value) && answersTo(writeBox.value, desk, new Date(), localDay(new Date()), unitSaid)[0]) || null;
  meantLine.hidden = !belongs && !answer;
  if (answer) { meantLine.textContent = answerSaid(answer); meantLine.title = strings.ui.oneLine.asNote; meantLine.setAttribute('aria-label', `${meantLine.textContent} ${strings.ui.oneLine.asNote}`); }
  if (belongs) { meantLine.textContent = fill(strings.ui.oneLine[belongs.to], { what: belongs.what }); meantLine.title = strings.ui.oneLine.asNote; meantLine.setAttribute('aria-label', `${meantLine.textContent} ${strings.ui.oneLine.asNote}`); }
};
meantLine.addEventListener('click', () => { belongs = answer = null; meantLine.hidden = true; writeBox.focus(); });
writeBox.addEventListener('input', lookMeant);
writeForm.append(meantLine);
writeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (answer) { writeBox.select(); return; }
  const text = writeBox.value.trim();
  if (text) {
    // "tomorrow 3pm" is told tomorrow at three; a time alone is today's.
    const next = await window.lamplight.changeDesk(belongs?.change ?? { do: 'addNote', text, ...whenSaid(text, new Date(), M.dayWords) });
    if (!next) return void (writeBox.placeholder = strings.ui.notes.full, writeBox.value = '');
    desk = next;
    if (belongs) { echoed = doneWords(next, belongs, localDay(new Date())); setTimeout(() => { echoed = ''; paintDesk(); }, 4500); }
    paintDesk();
  }
  writeBox.value = '';
  belongs = null;
  meantLine.hidden = true;
  endWriting();
});
writeBox.addEventListener('keydown', (e) => { if (e.key === 'Escape') { writeBox.value = ''; endWriting(); } });
// What was half written stays for the next time.
window.addEventListener('blur', endWriting);
window.lamplight.onMiniWrite(startWriting);
window.lamplight.onDesk((d) => { desk = d; paintDesk(); });
const covered = (on: boolean) => document.documentElement.classList.toggle('covered', on);
window.lamplight.onCovered(covered);
void window.lamplight.cover().then(covered);
void window.lamplight.desk().then((d) => { desk = d; paintDesk(); });
// Only the time left moves by itself; a button under the pointer is not drawn again beneath it.
let shownDay = localDay(new Date());
setInterval(() => {
  const clock = deskBar.querySelector('span.clock');
  const left = desk?.clock ? leftMs(desk.clock, Date.now()) : 0;
  const day = localDay(new Date());
  const time = deskBar.querySelector('span.time');
  if (time && time.textContent !== timeNow()) time.textContent = timeNow();
  const timer = deskBar.querySelector('span.timer');
  if (timer && desk?.timers.length) timer.textContent = timerNow(timersInOrder(desk.timers)[0]);
  if (clock && left > 0) clock.textContent = fill(desk?.clock?.resting ? M.restLeft : M.focusLeft, { time: leftWords(left) });
  else if (clock || day !== shownDay) paintDesk();
  shownDay = day;
}, 500);

// Files let go over it (plan-2.1.md K71): the shop comes up with a slip and the files already handed over.
document.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dropping');
  const paths = window.lamplight.pathsOf(Array.from(e.dataTransfer?.files ?? []));
  if (paths.length) void window.lamplight.dropOnMini(paths);
});
document.body.dataset.drop = M.drop;
const back = () => void window.lamplight.showShop();
document.querySelector('#stage')!.addEventListener('click', back);
status.addEventListener('click', back);
window.lamplight.onMiniState(show);
void window.lamplight.miniState().then(show);
void start();
