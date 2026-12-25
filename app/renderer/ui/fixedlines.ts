import { fill, strings } from '../../shared/i18n';
import { cleanFixed, FIXED_MOST } from '../../shared/fixedlines';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const F = strings.ui.fixedLines;

/** Which lines of a work the staff are to leave alone (plan-2.1.md K356): ticked here, told to them each round, and looked for afterwards. */
export function fixLines(api: LamplightApi, id: string, lines: readonly string[]): HTMLElement {
  const box = el('details.ask-work') as HTMLDetailsElement;
  const own = [...new Set(cleanFixedAll(lines))];
  const said = el('p.hint', { role: 'status' }, F.about);
  const list = el('div.fixed-lines');
  let kept: string[] = [];
  const title = el('summary', {}, F.open);
  const tell = () => { title.textContent = kept.length ? fill(F.openN, { n: String(kept.length) }) : F.open; };
  void api.desk().then((desk) => {
    kept = desk.fixedLines[id] ?? [];
    tell();
    // One that has gone from the work since is still shown, so that it can be let go.
    list.replaceChildren(...[...kept.filter((l) => !own.includes(l)), ...own].map((l) => {
      const tick = el('input', { type: 'checkbox', checked: kept.includes(l), onchange: async () => {
        if (tick.checked && kept.length >= FIXED_MOST) { tick.checked = false; return void (said.textContent = fill(F.most, { n: String(FIXED_MOST) })); }
        kept = tick.checked ? [...kept, l] : kept.filter((k) => k !== l);
        await api.changeDesk({ do: 'fixLines', id, lines: kept });
        sfx('click');
        tell();
        said.textContent = kept.length ? fill(F.kept, { n: String(kept.length) }) : F.about;
      } }) as HTMLInputElement;
      return el('label.toggle', {}, tick, l);
    }));
  });
  box.append(title, said, list);
  return box;
}
const cleanFixedAll = (lines: readonly string[]) => lines.flatMap((l) => cleanFixed([l]));

/** On the result card: the settled lines that came back different, and one click to have them put back. */
export function changedBlock(lines: readonly string[], id: string | undefined, ask?: (id: string, text: string) => void): HTMLElement {
  return el('div.result-musts', { role: 'note' }, el('div.result-sources-title', {}, fill(F.changed, { n: String(lines.length) })), el('ul.week-list', {}, ...lines.map((l) => el('li', {}, l))),
    id && ask ? el('button.link', { type: 'button', onclick: () => ask(id, `${F.ask}\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`) }, F.go) : null);
}
