import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';

const K = strings.ui.kept;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const values = new Map<string, unknown>();
const said = new Map<string, { day: string; old: boolean }>();
const at = (id: string, key: string) => `${id} ${key}`;

/** What was said about a work before (plan-2.1.md K276), fetched before its card is drawn. */
export async function recallAnswers(api: LamplightApi, id: string) {
  for (const k of await api.keptAnswers(id)) {
    values.set(at(id, k.key), k.value);
    said.set(at(id, k.key), k);
  }
}

/** The answers of one sort, by the work's id, or by "id what" where there are several of the sort. */
export class Answers<V> {
  constructor(private sort: string) {}
  private key(k: string) {
    const cut = k.indexOf(' ');
    return cut < 0 ? at(k, this.sort) : at(k.slice(0, cut), `${this.sort} ${k.slice(cut + 1)}`);
  }
  get(k: string) { return values.get(this.key(k)) as V | undefined; }
  has(k: string) { return values.has(this.key(k)); }
  /** Just said: main keeps it itself. */
  set(k: string, v: V) { values.set(this.key(k), v); said.delete(this.key(k)); }
  delete(k: string) {
    const key = this.key(k);
    values.delete(key);
    said.delete(key);
    void window.lamplight.dropAnswer(key.slice(0, key.indexOf(' ')), key.slice(key.indexOf(' ') + 1));
  }
  /** When it was said, and whether the work has changed since, with a way to ask afresh; nothing for one said just now. */
  note(k: string, again: () => void): HTMLElement | null {
    const s = said.get(this.key(k));
    return s ? el('div.hint', {}, fill(s.old ? K.old : K.on, { day: dayName(s.day) }), ' ', el('button.link', { type: 'button', onclick: (e: Event) => { (e.currentTarget as HTMLElement).parentElement!.remove(); this.delete(k); again(); } }, K.again)) : null;
  }
}
