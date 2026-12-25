import { fill, strings } from '../../shared/i18n';
import { asTune, COLUMNS, EIGHTHS, empty, hold, PITCHES, someTune, startOf, TEMPOS, touch, TUNE_NAME, TUNE_PLAYERS, wavOf, type MyTune } from '../../shared/mytunes';
import type { Desk } from '../../shared/desk';
import type { LamplightApi } from '../../shared/types';
import { putOnRecord, recordOn, renderTune, takeOffRecord } from '../audio/band';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.tuneMaker;
const HALF = COLUMNS / 2;

/** A tune written by hand (plan-2.1.md K328). `had` one already kept; `back` to the record player; `kept` with the desk it was put on. */
export function showTuneMaker(api: LamplightApi, had: MyTune | null, back: () => void, kept: (desk: Desk) => void) {
  let t: MyTune = had ? { ...had } : { id: `t${Date.now().toString(36)}`, name: '', notes: '.'.repeat(COLUMNS), bpm: 100, by: 'piano' };
  const mine = `own:${t.id}` as const;
  let at = { r: 4, c: 0 };
  let began = 0;
  const said = el('p.hint', { role: 'status' }, T.how);
  const cells = PITCHES.map((_p, r) => Array.from({ length: COLUMNS }, (_, c) => el(`div.tune-cell${c % EIGHTHS === 0 ? '.bar' : c % 2 === 0 ? '.beat' : ''}`, { role: 'gridcell', tabindex: -1, 'data-r': r, 'data-c': c })));
  const paint = () => {
    for (let c = 0; c < COLUMNS; c++) {
      const from = startOf(t.notes, c);
      for (let r = 0; r < PITCHES.length; r++) {
        const on = from >= 0 && Number(t.notes[from]) === r;
        const cell = cells[r][c];
        cell.classList.toggle('on', on);
        cell.classList.toggle('start', on && from === c);
        cell.setAttribute('aria-selected', String(on));
        cell.setAttribute('aria-label', fill(on ? T.cellOn : T.cell, { bar: String(Math.floor(c / EIGHTHS) + 1), n: String((c % EIGHTHS) + 1), note: PITCHES[r] }));
      }
    }
    save.disabled = wav.disabled = listen.disabled = empty(t.notes);
  };
  const go = (r: number, c: number) => {
    cells[at.r][at.c].tabIndex = -1;
    at = { r: Math.max(0, Math.min(PITCHES.length - 1, r)), c: Math.max(0, Math.min(COLUMNS - 1, c)) };
    cells[at.r][at.c].tabIndex = 0;
    cells[at.r][at.c].focus();
  };
  const change = (notes: string) => { if (notes === t.notes) return; t.notes = notes; sfx('click'); paint(); };
  const place = (e: Event) => { const d = (e.target as HTMLElement).dataset; return d.c === undefined ? null : { r: Number(d.r), c: Number(d.c) }; };
  let from = -1;
  const lines = [0, 1].map((h) => el('div.tune-grid', { role: 'grid', 'aria-label': fill(T.line, { n: String(h + 1) }) }, ...PITCHES.map((_, i) => { const r = PITCHES.length - 1 - i; return el('div.tune-row', { role: 'row' }, ...cells[r].slice(h * HALF, (h + 1) * HALF)); })));
  const grids = el('div', {
    onpointerdown: (e: PointerEvent) => { const p = place(e); if (!p) return; e.preventDefault(); go(p.r, p.c); change(touch(t.notes, p.r, p.c)); from = t.notes[p.c] === String(p.r) ? p.c : -1; },
    onpointerover: (e: PointerEvent) => { const p = place(e); if (p && from >= 0 && e.buttons & 1 && p.c > from && Math.floor(p.c / HALF) === Math.floor(from / HALF)) change(hold(t.notes, from, p.c)); },
    onpointerup: () => { from = -1; },
    onkeydown: (e: KeyboardEvent) => {
      const by = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] } as Record<string, [number, number]>)[e.key];
      if (by && e.shiftKey && by[1]) {
        // Held longer, or shorter by one.
        e.preventDefault();
        const start = startOf(t.notes, at.c);
        if (start < 0) return;
        const to = Math.max(start, at.c + by[1]);
        change(hold(t.notes, start, to));
        return go(at.r, to);
      }
      if (by) { e.preventDefault(); return go(at.r + by[0], at.c + by[1]); }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); change(touch(t.notes, at.r, at.c)); }
    } }, ...lines);
  const name = el('input', { type: 'text', maxlength: TUNE_NAME, value: t.name, placeholder: T.name, 'aria-label': T.name, oninput: () => { t.name = name.value; } }) as HTMLInputElement;
  const pick = <V extends string | number>(label: string, list: readonly V[], names: readonly string[], on: V, set: (v: V) => void) => {
    const s = el('select', { onchange: () => set(list[s.selectedIndex]) }, ...list.map((v, i) => el('option', { selected: v === on }, names[i]))) as HTMLSelectElement;
    return el('label', {}, label, ' ', s);
  };
  const listen = el('button', { type: 'button', onclick: () => {
    if (recordOn() === mine) return takeOffRecord();
    began = performance.now() + 500;
    putOnRecord(mine, takeOffRecord, asTune(t));
    requestAnimationFrame(follow);
  } }, T.listen) as HTMLButtonElement;
  // The column being played stands out, and the button says what it does now.
  let lit = -1;
  const follow = () => {
    const on = recordOn() === mine && grids.isConnected;
    const col = on ? Math.floor(((performance.now() - began) / 1000) * (t.bpm / 60) * 2) % COLUMNS : -1;
    if (col !== lit) {
      if (lit >= 0) for (const row of cells) row[lit].classList.remove('now');
      lit = Math.max(-1, col);
      if (lit >= 0) for (const row of cells) row[lit].classList.add('now');
    }
    listen.textContent = on ? strings.ui.records.stop : T.listen;
    if (on) requestAnimationFrame(follow);
    else if (!grids.isConnected && recordOn() === mine) takeOffRecord();
  };
  const save = el('button.default', { type: 'button', onclick: async () => {
    if (!t.name.trim()) { t.name = T.untitled; }
    const desk = await api.changeDesk({ do: 'keepTune', tune: t });
    if (!desk) return void (said.textContent = T.full);
    sfx('success');
    kept(desk);
    back();
  } }, T.save) as HTMLButtonElement;
  const wav = el('button', { type: 'button', onclick: async () => {
    said.textContent = T.making;
    const sound = await renderTune(asTune(t));
    said.textContent = await api.saveSound(wavOf(sound.getChannelData(0), sound.sampleRate), t.name.trim() || T.untitled) ? strings.ui.picture.saved : T.how;
  } }, T.wav) as HTMLButtonElement;
  replaceOpen(el('div.card.paper.tune-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), said, el('div.card-scroll', {}, grids),
    el('div.tune-how', {}, name, pick(T.by, TUNE_PLAYERS, TUNE_PLAYERS.map((p) => T.players[p]), t.by, (v) => { t.by = v; }), pick(T.tempo, TEMPOS, T.tempos, t.bpm, (v) => { t.bpm = v; }),
      el('button.link', { type: 'button', onclick: () => { t.notes = someTune(Math.random); paint(); } }, T.some), el('button.link', { type: 'button', onclick: () => { t.notes = '.'.repeat(COLUMNS); paint(); } }, T.clear)),
    el('div.actions', {}, el('button', { type: 'button', onclick: back }, T.back), listen, wav, save)));
  paint();
  go(at.r, at.c);
}
