import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { luckTabs } from './luck';
import { closeButton, replaceOpen } from './panels';

const D = strings.ui.dice;
/** Which of the nine places have a dot, for one to six. */
const DOTS = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const MANY = [1, 2, 3, 4, 5, 6] as const;
let many: number = 2;
/** Evenly, from the computer's own source of chance. */
const chance = (n: number) => { const most = Math.floor(2 ** 32 / n) * n; const v = new Uint32Array(1); do crypto.getRandomValues(v); while (v[0] >= most); return v[0] % n; };

/** Dice and a coin (plan-2.1.md K155), with what came up before under them; nothing is kept. */
export function showDice(api: LamplightApi) {
  const calm = document.body.classList.contains('reduce-motion');
  const table = el('div.dice-table', { 'aria-hidden': 'true' });
  const said = el('p.dice-said', { role: 'status' }, D.start);
  const before = el('p.hint');
  const past: string[] = [];
  let turning: ReturnType<typeof setInterval> | undefined;
  const die = (n: number) => el('div.die', {}, ...Array.from({ length: 9 }, (_, i) => el(DOTS[n - 1].includes(i) ? 'i.dot' : 'i')));
  const coin = (heads: boolean) => el(`div.coin${heads ? '.heads' : ''}`, {}, heads ? D.heads : D.tails);
  /** A few quick faces first, unless less motion is asked for; what comes up was settled before them. */
  const roll = (faces: () => HTMLElement[], end: HTMLElement[], words: string) => {
    clearInterval(turning);
    const show = () => { table.replaceChildren(...end); said.textContent = words; before.textContent = past.length ? fill(D.before, { list: past.slice(0, 8).join(strings.app.listSeparator) }) : ''; past.unshift(words); sfx('click'); };
    if (calm) return show();
    let left = 7;
    said.textContent = '';
    turning = setInterval(() => { if (!table.isConnected) return clearInterval(turning); if (--left > 0) return table.replaceChildren(...faces()); clearInterval(turning); show(); }, 70);
  };
  const dice = () => {
    const got = Array.from({ length: many }, () => chance(6) + 1);
    roll(() => got.map(() => die(chance(6) + 1)), got.map(die), many === 1 ? fill(D.one, { n: String(got[0]) }) : fill(D.sum, { n: String(got.reduce((a, b) => a + b, 0)), each: got.join(' + ') }));
  };
  const flip = () => { const heads = chance(2) === 1; roll(() => [coin(chance(2) === 1)], [coin(heads)], heads ? D.isHeads : D.isTails); };
  const chips = MANY.map((n) => el('button.kind-chip', { type: 'button', onclick: () => { many = n; mark(); dice(); } }, fill(D.many, { n: String(n) })));
  const mark = () => chips.forEach((c, i) => c.setAttribute('aria-pressed', String(MANY[i] === many)));
  mark();
  const go = el('button.default', { type: 'button', onclick: dice }, D.roll);
  table.replaceChildren(...Array.from({ length: many }, (_, i) => die(i + 1)));
  replaceOpen(el('div.card.paper.dice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.luck.title), luckTabs(api, 'dice'), el('div.kind-chips', { role: 'group', 'aria-label': D.howMany }, ...chips), table, said, before,
    el('div.actions', {}, el('button', { type: 'button', onclick: flip }, D.flip), go)));
  go.focus();
}
