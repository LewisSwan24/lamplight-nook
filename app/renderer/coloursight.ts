import { COLOUR_AIDS, type ColourAid } from '../shared/comfort';

/**
 * Colours for those who tell some of them apart less well (plan-2.1.md K318), and what a picture is to such eyes (K319). The three
 * tables are the full forms of the simulation by Machado, Oliveira and Fernandes (2009), in linear light.
 */
type Table = readonly (readonly [number, number, number])[];
export type Sight = Exclude<ColourAid, 'none'>;
const SEEN: Record<Sight, Table> = {
  red: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  green: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  blue: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
/** Where what is lost goes instead: into the colours that are still told apart. */
const MOVED: Record<Sight, Table> = {
  red: [[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]],
  green: [[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]],
  blue: [[1, 0, 0.7], [0, 1, 0.7], [0, 0, 0]],
};
/** What is there, and what was lost of it put where it can be seen. */
const aided = (s: Sight): number[][] => [0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === c ? 1 : 0) + [0, 1, 2].reduce((n, k) => n + MOVED[s][r][k] * ((k === c ? 1 : 0) - SEEN[s][k][c]), 0)));

const NS = 'http://www.w3.org/2000/svg';
function filter(id: string, table: readonly (readonly number[])[]) {
  const f = document.createElementNS(NS, 'filter');
  f.id = id;
  const m = document.createElementNS(NS, 'feColorMatrix');
  m.setAttribute('type', 'matrix');
  m.setAttribute('values', [...table.map((r) => [...r, 0, 0]), [0, 0, 0, 1, 0]].map((r) => r.map((n) => n.toFixed(5)).join(' ')).join(' '));
  f.append(m);
  return f;
}
/** Laid in the page the first time one is wanted. */
function ready() {
  if (document.getElementById('sight-filters')) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.id = 'sight-filters';
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0';
  for (const s of COLOUR_AIDS) if (s !== 'none') svg.append(filter(`seen-${s}`, SEEN[s]), filter(`aid-${s}`, aided(s)));
  document.body.append(svg);
}

export function setColourAid(aid: ColourAid) {
  if (aid !== 'none') ready();
  document.documentElement.style.filter = aid === 'none' ? '' : `url(#aid-${aid})`;
}
/** The style that shows a picture as such eyes have it; 'grey' as a printer without colours does. */
export function seenBy(s: Sight | 'grey' | null): string {
  if (s && s !== 'grey') ready();
  return s === null ? '' : s === 'grey' ? 'grayscale(1)' : `url(#seen-${s})`;
}
