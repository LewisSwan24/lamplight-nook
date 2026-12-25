import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { VOICE_CHARS, VOICE_LEAST, VOICE_SAMPLES } from '../../shared/voice';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const V = strings.ui.myVoice;

/** Pieces the user wrote, for the staff to write letters and messages the way they do (plan-2.1.md K248). */
export async function showVoice(api: LamplightApi) {
  const { voice } = await api.desk();
  const boxes = Array.from({ length: VOICE_SAMPLES }, (_, i) => el('textarea', { rows: 4, maxlength: VOICE_CHARS, placeholder: V.hints[i], 'aria-label': fill(V.sample, { n: String(i + 1) }) }) as HTMLTextAreaElement);
  boxes.forEach((b, i) => { b.value = voice.samples[i] ?? ''; });
  // Switched on by itself the first time there is something to go by.
  const on = el('input', { type: 'checkbox', checked: voice.on || !voice.samples.length }) as HTMLInputElement;
  const said = el('span.hint', { role: 'status' });
  const save = async (e: Event) => {
    e.preventDefault();
    const samples = boxes.map((b) => b.value.trim()).filter(Boolean);
    if (samples.length && samples.join('').length < VOICE_LEAST) return void (said.textContent = V.short);
    const desk = await api.changeDesk({ do: 'setVoice', voice: { on: on.checked, samples } });
    if (!desk) return;
    sfx('success');
    on.checked = desk.voice.on;
    said.textContent = desk.voice.on ? V.kept : V.keptOff;
  };
  replaceOpen(el('form.card.paper.voice-card', { onsubmit: (e: Event) => void save(e) }, closeButton(), el('div.card-title', {}, V.title), el('p.hint', {}, V.about),
    el('div.card-scroll', {}, ...boxes.map((b, i) => el('label', {}, fill(V.sample, { n: String(i + 1) }), b))),
    el('label.toggle', {}, on, V.use), el('div.actions', {}, said, el('button.default', { type: 'submit' }, V.save))));
  boxes[0].focus();
}
