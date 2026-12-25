import type { NameList } from '../../shared/namelists';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';

const N = strings.ui.nameLists;

/**
 * Lists of names kept once (plan-2.1.md K403), over the box of every tool that asks for names: a class, a team, the family. A click puts one
 * into the box, and what is in the box can be kept as a list.
 */
export function nameBar(api: LamplightApi, box: HTMLTextAreaElement): HTMLElement {
  const said = el('span.hint', { role: 'status' });
  const row = el('div.kind-chips', { role: 'group', 'aria-label': N.title });
  const name = el('input', { type: 'text', maxlength: 20, placeholder: N.call, 'aria-label': N.call, hidden: true }) as HTMLInputElement;
  let lists: NameList[] = [];
  let people = '';
  const put = (names: string) => { box.value = names; box.dispatchEvent(new Event('input', { bubbles: true })); box.focus(); };
  const now = () => box.value.split(/[\n,\uFF0C\u3001]+/).map((n) => n.trim()).filter(Boolean);
  const keep = async () => {
    if (!now().length) return void (said.textContent = N.empty);
    if (name.hidden) { name.hidden = false; name.focus(); said.textContent = ''; return; }
    const called = name.value.trim();
    if (!called) return void name.focus();
    const desk = await api.changeDesk({ do: 'keepNames', name: called, names: now().join('\n') });
    said.textContent = desk ? fill(N.kept, { name: called, n: String(now().length) }) : N.full;
    if (!desk) return;
    lists = desk.nameLists;
    name.value = '';
    name.hidden = true;
    draw();
  };
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); void keep(); } });
  const draw = () => row.replaceChildren(el('span.hint', {}, N.title), ...lists.flatMap((l) => [
    el('button.kind-chip', { type: 'button', onclick: () => { put(l.names); said.textContent = ''; } }, `${l.name} ${l.names.split('\n').length}`),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: l.name }), onclick: async () => { const desk = await api.changeDesk({ do: 'dropNames', id: l.id }); if (desk) { lists = desk.nameLists; draw(); } } }, '\u00D7')]),
  ...(people ? [el('button.kind-chip', { type: 'button', onclick: () => put(people) }, strings.ui.people.title)] : []), name, el('button.link', { type: 'button', onclick: () => void keep() }, N.keep), said);
  void api.desk().then((d) => { lists = d.nameLists; people = d.people.map((p) => p.name).join('\n'); draw(); });
  return row;
}
