import type { Desk } from '../../shared/desk';
import { blank, dab, DRAWING_CHARS, mirrored, PAINTS, patch, SIDES, stroke, type Drawing, type Paint, type Side } from '../../shared/drawings';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const D = strings.ui.drawings;
const SCREEN = 416;
type Tool = 'pen' | 'rubber' | 'bucket' | 'pick';

/** A drawing on a canvas, each square `by` pixels wide. */
function painted(side: Side, px: string, by: number): HTMLCanvasElement {
  const c = el('canvas', { width: side * by, height: side * by }) as HTMLCanvasElement;
  const g = c.getContext('2d')!;
  [...px].forEach((p, i) => { if (p === '.') return; g.fillStyle = PAINTS[p as Paint]; g.fillRect((i % side) * by, Math.floor(i / side) * by, by, by); });
  return c;
}

/** The small pictures (plan-2.1.md K115): the ones kept, and a new sheet in one of three sizes. */
export async function showDrawings(api: LamplightApi, hung: () => void) {
  const { drawings } = await api.desk();
  replaceOpen(el('div.card.paper.drawings-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), el('p.hint', {}, D.about),
    el('div.actions', {}, ...SIDES.map((s) => el('button', { type: 'button', onclick: () => draw(api, { id: '', name: '', side: s, px: blank(s) }, hung) }, fill(D.fresh, { n: String(s) })))),
    el('div.card-scroll', {}, drawings.length ? el('div.drawings', {}, ...[...drawings].reverse().map((d) => el('button.drawing', { type: 'button', onclick: () => draw(api, d, hung) }, painted(d.side, d.px, 4), el('span', {}, d.name || D.untitled)))) : el('p.hint', {}, D.none))));
}

function draw(api: LamplightApi, was: Drawing, hung: () => void) {
  const { side } = was;
  let { px, id } = was;
  let tool: Tool = 'pen';
  let paint: Paint = 'a';
  let mirror = false;
  let cursor = Math.floor(side / 2) * side + Math.floor(side / 2);
  let keyed = false;
  const back: string[] = [];
  const ahead: string[] = [];
  const by = Math.floor(SCREEN / side);
  const canvas = el('canvas.drawing-sheet', { width: side * by, height: side * by, tabindex: 0, role: 'application', 'aria-label': D.sheet }) as HTMLCanvasElement;
  const said = el('span.hint', { role: 'status' });
  const name = el('input', { type: 'text', maxlength: DRAWING_CHARS, value: was.name, placeholder: D.name, 'aria-label': D.name }) as HTMLInputElement;

  const show = () => {
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#fffdf6';
    g.fillRect(0, 0, canvas.width, canvas.height);
    // What is not painted stays empty in the picture too, and the chequers say so.
    g.fillStyle = '#efe5d2';
    for (let i = 0; i < px.length; i++) if (px[i] === '.' && (i + Math.floor(i / side)) % 2) g.fillRect((i % side) * by, Math.floor(i / side) * by, by, by);
    g.drawImage(painted(side, px, by), 0, 0);
    if (mirror) { g.fillStyle = 'rgba(200, 68, 58, 0.5)'; g.fillRect((side * by) / 2 - 1, 0, 2, side * by); }
    if (keyed) { g.strokeStyle = '#c8443a'; g.lineWidth = 2; g.strokeRect((cursor % side) * by + 1, Math.floor(cursor / side) * by + 1, by - 2, by - 2); }
  };
  const note = () => { back.push(px); if (back.length > 200) back.shift(); ahead.length = 0; };
  const put = (at: number[]) => {
    const all = mirror ? [...at, ...at.map((i) => mirrored(side, i))] : at;
    px = dab(px, all, tool === 'rubber' ? '.' : paint);
    show();
  };
  const use = (i: number) => {
    if (tool === 'pick') { if (px[i] !== '.') { paint = px[i] as Paint; tool = 'pen'; press(); } return false; }
    note();
    put(tool === 'bucket' ? patch(px, side, i) : [i]);
    return tool !== 'bucket';
  };
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const [x, y] = [Math.floor(((e.clientX - r.left) / r.width) * side), Math.floor(((e.clientY - r.top) / r.height) * side)];
    return Math.min(side - 1, Math.max(0, y)) * side + Math.min(side - 1, Math.max(0, x));
  };
  let last = -1;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    keyed = false;
    cursor = at(e);
    last = use(cursor) ? cursor : -1;
  });
  canvas.addEventListener('pointermove', (e) => { if (last < 0) return; const i = at(e); if (i !== last) { put(stroke(side, last, i)); last = i; cursor = i; } });
  for (const over of ['pointerup', 'pointercancel']) canvas.addEventListener(over, () => { last = -1; });
  const undo = (from: string[], to: string[]) => { const p = from.pop(); if (p === undefined) return; to.push(px); px = p; show(); };
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -side, ArrowDown: side }[e.key as 'ArrowUp'];
    if (step !== undefined) {
      const next = cursor + step;
      if (next >= 0 && next < px.length && (Math.abs(step) > 1 || Math.floor(next / side) === Math.floor(cursor / side))) cursor = next;
      keyed = true;
      show();
      said.textContent = fill(D.at, { row: String(Math.floor(cursor / side) + 1), col: String((cursor % side) + 1) });
    } else if (e.key === ' ' || e.key === 'Enter') use(cursor);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') undo(e.shiftKey ? ahead : back, e.shiftKey ? back : ahead);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  const tools = (['pen', 'rubber', 'bucket', 'pick'] as const).map((t) => el('button', { type: 'button', 'data-tool': t, onclick: () => { tool = t; press(); } }, D.tools[t]));
  const paints = (Object.keys(PAINTS) as Paint[]).map((p) => el('button.paint', { type: 'button', style: `background:${PAINTS[p]}`, 'data-paint': p, 'aria-label': fill(D.paint, { n: D.paints[p] }), title: D.paints[p], onclick: () => { paint = p; if (tool === 'rubber' || tool === 'pick') tool = 'pen'; press(); } }));
  const mirrorKey = el('button', { type: 'button', onclick: () => { mirror = !mirror; press(); show(); } }, D.mirror);
  const press = () => {
    for (const t of tools) t.setAttribute('aria-pressed', String(t.dataset.tool === tool));
    for (const p of paints) p.setAttribute('aria-pressed', String(p.dataset.paint === paint));
    mirrorKey.setAttribute('aria-pressed', String(mirror));
  };
  const keep = async (): Promise<Desk | null> => {
    if (!/[a-x]/.test(px)) return null;
    const desk = await api.changeDesk({ do: 'keepDrawing', id: id || undefined, drawing: { name: name.value, side, px } });
    // The one just put away is the last on the list.
    if (desk && !id) id = desk.drawings[desk.drawings.length - 1].id;
    said.textContent = desk ? D.kept : D.full;
    return desk;
  };
  const picture = () => painted(side, px, Math.floor(960 / side)).toDataURL('image/png');
  const title = () => name.value.trim() || D.untitled;
  const card = el('div.card.paper.drawings-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title),
    el('div.drawing-desk', {}, canvas, el('div.drawing-side', {}, el('div.pick-row', { role: 'group', 'aria-label': D.toolsLabel }, ...tools, mirrorKey), el('div.paints', { role: 'group', 'aria-label': D.paintsLabel }, ...paints),
      el('div.pick-row', {}, el('button', { type: 'button', onclick: () => undo(back, ahead) }, D.undo), el('button', { type: 'button', onclick: () => undo(ahead, back) }, D.redo), el('button', { type: 'button', onclick: () => { note(); px = blank(side); show(); } }, D.clear)),
      name, el('p.hint', {}, D.keys))),
    el('div.actions', {}, said,
      id ? el('button.link', { type: 'button', onclick: async () => { gone = true; await api.changeDesk({ do: 'dropDrawing', id }); void showDrawings(api, hung); } }, D.drop) : null,
      el('button', { type: 'button', onclick: async () => { await keep(); if (await api.exportPicture(picture(), title())) said.textContent = D.saved; } }, D.save),
      el('button', { type: 'button', onclick: async () => { await keep(); const how = await api.frameDrawing(picture(), title()); said.textContent = D.hung[how]; if (how === 'hung') hung(); } }, D.hang),
      el('button.default', { type: 'button', onclick: async () => { if (await keep() || !/[a-x]/.test(px)) { gone = true; void showDrawings(api, hung); } } }, D.done)));
  // Closing the card keeps what is on the sheet; only taking it away does not.
  let gone = false;
  card.addEventListener('panel-closed', () => { if (!gone && (px !== was.px || name.value.trim() !== was.name)) void keep(); });
  press();
  show();
  replaceOpen(card);
  canvas.focus();
}
