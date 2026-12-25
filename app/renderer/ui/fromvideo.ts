import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { offer } from './bench';
import { el } from './dom';
import { showMovingPic } from './movingpic';
import { closeButton, replaceOpen } from './panels';

const V = strings.ui.fromVideo;
const FRAMES = 40;
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** Stills out of a video, and a short piece of it made into a picture that moves (plan-2.1.md K348). It is played here and goes nowhere. */
export function showFromVideo(api: LamplightApi, hand: (png: string) => void) {
  let name = '';
  let from = 0;
  let to = 0;
  let url = '';
  const said = el('p.hint', { role: 'status' }, V.about);
  const file = el('input', { type: 'file', accept: 'video/*,.mp4,.mov,.webm,.mkv', 'aria-label': V.pick }) as HTMLInputElement;
  const video = el('video.from-video', { controls: true, preload: 'auto' }) as HTMLVideoElement;
  const span = el('span.hint');
  const still = (most = Infinity) => {
    const k = Math.min(1, most / video.videoWidth);
    const c = el('canvas', { width: Math.round(video.videoWidth * k), height: Math.round(video.videoHeight * k) }) as HTMLCanvasElement;
    c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height);
    return c;
  };
  const paint = () => { span.textContent = fill(V.span, { from: clock(from), to: clock(to), n: (to - from).toFixed(1) }); move.disabled = to - from < 0.2; };
  /** To a moment, and there once its picture is. */
  const seek = (t: number) => new Promise<void>((done) => { video.addEventListener('seeked', () => done(), { once: true }); video.currentTime = t; });
  const step = (by: number) => { video.pause(); video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + by)); };
  const move = el('button', { type: 'button', disabled: true, onclick: async () => {
    video.pause();
    how.inert = true;
    // Ten a second, or fewer if it is a long piece.
    const n = Math.min(FRAMES, Math.max(2, Math.round((to - from) * 10)));
    const frames: HTMLCanvasElement[] = [];
    for (let i = 0; i < n; i++) {
      said.textContent = fill(V.taking, { n: String(i + 1), all: String(n) });
      await seek(from + ((to - from) * i) / n);
      if (!video.isConnected) return;
      frames.push(still(640));
    }
    showMovingPic(api, frames, Math.max(5, Math.round(((to - from) * 100) / n / 5) * 5));
  } }, V.move) as HTMLButtonElement;
  const how = el('div', { hidden: true }, video, el('div.actions', {},
    el('button', { type: 'button', onclick: () => step(-0.1) }, V.back), el('button', { type: 'button', onclick: () => step(0.1) }, V.on),
    offer(el('button', { type: 'button', 'data-hands': '', onclick: () => { video.pause(); hand(still().toDataURL('image/png')); } }, strings.ui.flatten.hand), () => { video.pause(); return still().toDataURL('image/png'); }, () => name),
    el('button.default', { type: 'button', onclick: async () => { video.pause(); if (await api.exportPicture(still().toDataURL('image/png'), `${name} ${clock(video.currentTime).replace(/[:.]/g, '-')}`)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, V.still)),
    el('div.actions', {}, span, el('button', { type: 'button', onclick: () => { from = video.currentTime; if (to <= from) to = Math.min(video.duration, from + 3); paint(); } }, V.from), el('button', { type: 'button', onclick: () => { to = video.currentTime; if (from >= to) from = Math.max(0, to - 3); paint(); } }, V.to), move));
  video.addEventListener('loadedmetadata', () => {
    if (!video.videoWidth) return void (said.textContent = V.cannot);
    how.hidden = false;
    from = 0;
    to = Math.min(3, video.duration);
    said.textContent = V.now;
    paint();
  });
  video.addEventListener('error', () => { if (url) said.textContent = V.cannot; });
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    if (!f) return;
    if (url) URL.revokeObjectURL(url);
    name = f.name.replace(/\.[^.]+$/, '');
    how.hidden = true;
    video.src = url = URL.createObjectURL(f);
  });
  const card = el('div.card.paper.video-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, V.title), file, said, el('div.card-scroll', {}, how));
  card.addEventListener('panel-closed', () => { video.pause(); if (url) URL.revokeObjectURL(url); url = ''; });
  replaceOpen(card);
  file.focus();
}
