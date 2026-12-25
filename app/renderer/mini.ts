import cafeUrl from '../../assets/sprites/cafe.png';
import studyUrl from '../../assets/sprites/study.png';
import adengUrl from '../../assets/sprites/adeng.png';
import catUrl from '../../assets/sprites/cat.png';
import emotesUrl from '../../assets/ui/emotes.png';
import { strings } from '../shared/i18n';
import { homeScene } from '../shared/scenes';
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
