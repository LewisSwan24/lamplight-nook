import qrcode from 'qrcode-generator';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const Q = strings.ui.qr;
const SIDE = 900;
/** As much as still reads easily off a screen. */
const MOST = 800;
type Kind = 'text' | 'wifi';
/** A name or a password in a network's code: these characters have a meaning there. */
const guarded = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

/** Words, an address or the home network as a square code (plan-2.1.md K144). It is drawn here; nothing is kept and nothing is sent. */
export function showQr(api: LamplightApi, start = '') {
  let kind: Kind = 'text';
  const canvas = el('canvas.qr-picture', { width: SIDE, height: SIDE, role: 'img', 'aria-label': Q.title }) as HTMLCanvasElement;
  const said = el('p.hint', { role: 'status' });
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => { if (await api.exportPicture(canvas.toDataURL('image/png'), kind === 'wifi' ? fill(Q.wifiFile, { name: name.value.trim() }) : Q.title)) said.textContent = Q.saved; } }, Q.save) as HTMLButtonElement;
  const text = el('textarea', { rows: 4, maxlength: MOST, placeholder: Q.text, 'aria-label': Q.text, oninput: () => paint() }) as HTMLTextAreaElement;
  text.value = start.slice(0, MOST);
  const name = el('input', { type: 'text', maxlength: 32, placeholder: Q.name, 'aria-label': Q.name, oninput: () => paint() }) as HTMLInputElement;
  const pass = el('input', { type: 'text', maxlength: 63, placeholder: Q.pass, 'aria-label': Q.pass, autocomplete: 'off', oninput: () => paint() }) as HTMLInputElement;
  const words = () => (kind === 'text' ? text.value.trim() : name.value.trim() ? `WIFI:T:${pass.value ? 'WPA' : 'nopass'};S:${guarded(name.value.trim())};${pass.value ? `P:${guarded(pass.value)};` : ''};` : '');
  function paint() {
    const what = words();
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, SIDE, SIDE);
    save.disabled = !what;
    canvas.classList.toggle('empty', !what);
    said.textContent = '';
    if (!what) return;
    const qr = qrcode(0, 'M');
    // The library takes a character for a byte, so it is given the bytes.
    qr.addData(String.fromCharCode(...new TextEncoder().encode(what)));
    qr.make();
    const n = qr.getModuleCount();
    const cell = Math.floor(SIDE / (n + 8));
    const from = Math.floor((SIDE - cell * n) / 2);
    g.fillStyle = '#1c1712';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect(from + x * cell, from + y * cell, cell, cell);
    if (n > 85) said.textContent = Q.dense;
  }
  const wifi = el('div.qr-wifi', { hidden: true }, name, pass, el('p.hint', {}, Q.wifiAbout));
  const tabs = (['text', 'wifi'] as Kind[]).map((k) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(k === kind), onclick: () => { kind = k; tabs.forEach((t, i) => t.setAttribute('aria-pressed', String((['text', 'wifi'] as Kind[])[i] === k))); text.hidden = k !== 'text'; wifi.hidden = k !== 'wifi'; paint(); (k === 'text' ? text : name).focus(); } }, Q.kinds[k]));
  replaceOpen(el('div.card.paper.qr-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, Q.title), el('div.kind-chips', { role: 'group', 'aria-label': Q.title }, ...tabs), text, wifi, canvas, said, el('div.actions', {}, save)));
  paint();
  text.focus();
}
