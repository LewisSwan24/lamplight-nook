import { soFar } from './aims';
import type { Desk } from './desk';
import { didAll } from './did';
import { fill, strings } from './i18n';
import { isIn } from './purse';
import { onShelf, READING_STATES } from './reading';

/** Everything the user has written on the desk as one Markdown file (plan-2.1.md K127): readable anywhere, and nothing in it that only the shop understands. Pure. */
export function takeaway(desk: Desk, today: string, projects: ReadonlyMap<string, string>): string {
  return [`# ${fill(strings.ui.takeaway.head, { day: today })}`, '', ...ownParts(desk, projects).flatMap((p) => [`## ${p.title}`, '', ...p.body, ''])].join('\n').replace(/\n{3,}/g, '\n\n');
}
/** One part by itself, to hand to the staff (plan-2.1.md K417). */
export const partText = (p: OwnPart) => `# ${p.title}\n\n${p.body.join('\n')}\n`.replace(/\n{3,}/g, '\n\n');
export type OwnPart = { title: string; body: string[] };
/** The parts there is something in, each as lines of Markdown. */
export const ownParts = (desk: Desk, projects: ReadonlyMap<string, string>): OwnPart[] => makers(desk, projects).flatMap((make) => make());
/** Whether there is any part at all, without writing them all out: two years of days and accounts are long. */
export const keepsAny = (desk: Desk): boolean => makers(desk, new Map()).some((make) => make().length > 0);
function makers(desk: Desk, projects: ReadonlyMap<string, string>): (() => OwnPart[])[] {
  const T = strings.ui.takeaway;
  // A line of the user's own that begins like Markdown stays the line it was.
  const plain = (s: string) => s.replace(/\r?\n/g, '\n').replace(/^([#>+*-]|\d+\.)(?=\s)/gm, '\\$1');
  const part = (title: string, body: string[]): OwnPart[] => (body.length ? [{ title, body }] : []);
  const bullets = (list: string[]) => list.map((s) => `- ${plain(s).replaceAll('\n', ' ')}`);
  const days = [...new Set([...Object.keys(desk.days), ...Object.keys(desk.moods)])].sort();
  const cell = (s: string) => s.replace(/\s+/g, ' ').replaceAll('|', '\\|');
  const box = (done: boolean, s: string) => `- [${done ? 'x' : ' '}] ${plain(s).replaceAll('\n', ' ')}`;
  return [
    () => part(T.parts.notes, desk.notes.map((n) => box(!!n.done, `${n.text}${n.due ? ` (${n.due}${n.at ? ` ${n.at}` : ''})` : ''}`))),
    () => part(T.parts.lists, Object.entries(desk.lists).flatMap(([id, list]) => (list.length ? [`### ${plain(projects.get(id) ?? T.project)}`, '', ...list.map((i) => box(!!i.done, i.text)), ''] : []))),
    () => part(T.parts.days, days.flatMap((d) => [`### ${d}${desk.moods[d] ? ` \u00B7 ${strings.ui.month.moods[desk.moods[d] - 1]}` : ''}`, '', ...(desk.days[d] ? [plain(desk.days[d]), ''] : [])])),
    () => part(T.parts.weeks, [...desk.weeks].sort((a, b) => (a.week < b.week ? -1 : 1)).flatMap((w) => (w.words ? [`### ${fill(T.week, { day: w.week })}`, '', plain(w.words), ''] : []))),
    // A letter still sealed stays sealed: only the ones opened (plan-2.1.md K132).
    () => part(T.parts.later, desk.later.flatMap((l) => (l.read ? [`### ${l.day} \u2192 ${l.open}`, '', plain(l.text), ''] : []))),
    () => part(T.parts.clips, desk.clips.flatMap((c) => [plain(c.text).split('\n').map((l) => `> ${l}`).join('\n'), '', ...(c.from ? [`\u2014 ${c.from}, ${c.day}`, ''] : [])])),
    () => part(T.parts.reading, READING_STATES.flatMap((s) => { const of = onShelf(desk.reading, s); return of.length ? [`### ${strings.ui.reading.states[s]}`, '', ...bullets(of.map((b) => [b.title, b.by, b.stars ? '\u2605'.repeat(b.stars) : '', b.done, b.words].filter(Boolean).join(' \u00B7 '))), ''] : []; })),
    () => part(T.parts.recipes, desk.recipes.flatMap((r) => [`### ${plain(r.name)}`, '', ...bullets(r.need), '', plain(r.how), ''])),
    () => part(T.parts.aims, bullets(desk.aims.map((a) => `${a.name} ${soFar(a) / 100}/${a.goal / 100} ${a.unit}`))),
    () => part(T.parts.things, bullets(desk.things.map((t) => [t.name, t.place, t.to && `\u2192 ${t.to} ${t.since}`].filter(Boolean).join(' \u00B7 ')))),
    () => part(T.parts.people, bullets(desk.people.map((p) => [p.name, p.born, p.last, p.note].filter(Boolean).join(' \u00B7 ')))),
    () => part(T.parts.wishes, bullets(desk.sights.wishes.map((w) => `${w.day} ${w.words}`))),
    () => part(T.parts.boats, bullets(desk.boats.sent.filter((b) => b.words).map((b) => `${b.day} ${b.words}`))),
    () => part(T.parts.split, bullets(desk.split.paid.map((p) => `${desk.split.who[p.by]} ${(p.sum / 100).toFixed(2)} ${p.what} (${p.for.map((i) => desk.split.who[i]).join(', ')})`))),
    () => part(T.parts.scores, desk.scores.rounds.length ? [[desk.scores.who, desk.scores.who.map(() => '---'), ...desk.scores.rounds].map((r) => `| ${r.join(' | ')} |`).join('\n')] : []),
    () => part(T.parts.counts, bullets(desk.counts.map((c) => `${c.name} ${c.day}`))),
    () => part(T.parts.cards, desk.cards.flatMap((c) => [`### ${plain(c.name)}`, '', plain(c.text), ''])),
    () => part(T.parts.decks, desk.decks.flatMap((d) => [`### ${plain(d.name)}`, '', ...bullets(d.cards.map((c) => `${c.q} \u2192 ${c.a}`)), ''])),
    // The rest of what one keeps by the day and by the month (plan-2.1.md K400).
    () => part(T.parts.habits, desk.habits.flatMap((h) => [`### ${plain(h.name)}`, '', h.done.join(', '), ''])),
    () => part(T.parts.gauges, desk.gauges.flatMap((g) => [`### ${plain(g.name)}${g.unit ? ` (${g.unit})` : ''}`, '', ...bullets(g.list.map((m) => [m.day, g.two ? `${m.v}/${m.w}` : String(m.v), m.note].filter(Boolean).join(' \u00B7 '))), ''])),
    () => part(T.parts.chores, bullets(desk.chores.map((c) => `${c.name}, ${fill(strings.ui.chores.every, { n: String(c.every) })}${c.done.length ? `, ${c.done.at(-1)}` : ''}`))),
    () => part(T.parts.purse, desk.purse.length ? [`| ${strings.ui.purse.head.join(' | ')} |`, '|---|---|---|---:|', ...[...desk.purse].sort((a, b) => a.day.localeCompare(b.day)).map((l) => `| ${l.day} | ${strings.ui.purse.kinds[l.kind]} | ${cell(l.note ?? '')} | ${isIn(l.kind) ? '+' : '-'}${(l.sum / 100).toFixed(2)} |`)] : []),
    () => part(T.parts.bills, bullets(desk.bills.map((b) => [b.day, b.text, b.sum ? (b.sum / 100).toFixed(2) : '', b.every ? strings.ui.dues.everys[b.every] : ''].filter(Boolean).join(' \u00B7 ')))),
    () => part(T.parts.claim, bullets(desk.claim.rows.map((r) => `${r.day} ${r.what} ${(r.sum / 100).toFixed(2)}`))),
    () => part(T.parts.weekly, bullets(desk.weekly.list.map((f) => `${f.days.map((d) => strings.ui.habits.week[d]).join(strings.app.listSeparator)} ${f.at}-${f.to} ${f.text}`))),
    () => part(T.parts.plan, Object.keys(desk.plan).sort().flatMap((d) => (desk.plan[d].length ? [`### ${d}`, '', ...desk.plan[d].map((b) => box(!!b.done, `${b.at}-${b.to} ${b.text}`)), ''] : []))),
    () => part(T.parts.meals, Object.keys(desk.meals).sort().map((d) => `- ${d}: ${desk.meals[d].filter(Boolean).map(cell).join(' / ')}`)),
    () => part(T.parts.buying, desk.buying.list.map((b) => box(!!b.got, b.text))),
    () => part(T.parts.lots, bullets(desk.lots.map((l) => `${l.name}: ${l.of.join(', ')}`))),
    () => part(T.parts.weighs, desk.weighs.flatMap((w) => [`### ${plain(w.name)}`, '', `| | ${w.options.map(cell).join(' | ')} |`, `|---|${w.options.map(() => '---').join('|')}|`, ...w.points.map((p) => `| ${cell(p.name)} | ${p.marks.join(' | ')} |`), ''])),
    () => part(T.parts.films, desk.ownFilms.flatMap((f) => [`### ${plain(f.name)}`, '', ...bullets(f.shots.flatMap((s) => ('text' in s && s.text ? [s.text] : []))), ''])),
    () => part(T.parts.did, bullets(didAll(desk).map((d) => `${d.day} ${d.text}`))),
  ];
}
