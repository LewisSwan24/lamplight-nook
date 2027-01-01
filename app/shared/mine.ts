import type { Desk } from './desk';
import { pillWords } from './pills';

/** The words the user has written anywhere on the desk (plan-2.1.md K93), for the finder. Pure. */
export type Mine = { id: string; where: (typeof WHERE)[number]; text: string; /** The day it is of, the project whose list it is on, or the name it has. */ at: string };
/** Everywhere something of one's own is written (plan-2.1.md K93, K398). */
export const WHERE = ['notes', 'clips', 'days', 'weeks', 'lists', 'cards', 'counts', 'habits', 'decks', 'things', 'people', 'recipes', 'bills', 'purse', 'reading', 'plan', 'weekly', 'buying', 'meals', 'chores', 'aims', 'gauges', 'letters', 'lots', 'claim', 'bookings', 'stock', 'marks', 'pills', 'homework', 'manuscripts', 'receipts', 'worktime', 'applied', 'visits', 'routes', 'drawings', 'films', 'tunes'] as const;

/** The tool that keeps each, by the finder's ids; those not here open at the very day or list. */
export const KEPT_BY: Partial<Record<Mine['where'], string>> = { things: 'things', people: 'people', recipes: 'recipes', bills: 'dues', purse: 'purse', reading: 'reading', weekly: 'weekly', buying: 'buying', meals: 'meals', chores: 'chores', routes: 'round', aims: 'aims', gauges: 'gauges', letters: 'later', lots: 'lots', claim: 'claim', bookings: 'bookings', stock: 'stock', marks: 'marks', pills: 'pills', homework: 'homework', manuscripts: 'manuscript', receipts: 'receipts', worktime: 'worktime', applied: 'applied', visits: 'visits', drawings: 'drawings', films: 'ownfilm', tunes: 'tunemaker' };

export function minesOf(desk: Desk): Mine[] {
  return [
    ...desk.notes.map((n) => ({ id: n.id, where: 'notes' as const, text: n.text, at: n.due ?? n.day })),
    ...desk.clips.map((c) => ({ id: c.id, where: 'clips' as const, text: c.text, at: c.day })),
    ...Object.entries(desk.days).map(([day, text]) => ({ id: day, where: 'days' as const, text, at: day })),
    ...desk.weeks.map((w) => ({ id: w.week, where: 'weeks' as const, text: w.words, at: w.week })),
    ...Object.entries(desk.lists).flatMap(([project, list]) => list.map((i) => ({ id: i.id, where: 'lists' as const, text: i.text, at: project }))),
    ...desk.cards.map((c) => ({ id: c.id, where: 'cards' as const, text: `${c.name} ${c.text}`, at: c.name })),
    ...desk.counts.map((c) => ({ id: c.id, where: 'counts' as const, text: c.name, at: c.day })),
    ...desk.habits.map((h) => ({ id: h.id, where: 'habits' as const, text: h.name, at: '' })),
    ...desk.things.map((t) => ({ id: t.id, where: 'things' as const, text: [t.name, t.place, t.to].filter(Boolean).join(' '), at: '' })),
    ...desk.people.map((p) => ({ id: p.id, where: 'people' as const, text: [p.name, p.note].filter(Boolean).join(' '), at: '' })),
    ...desk.recipes.map((r) => ({ id: r.id, where: 'recipes' as const, text: [r.name, ...r.need, r.how].join(' '), at: '' })),
    ...desk.bills.map((b) => ({ id: b.id, where: 'bills' as const, text: b.text, at: b.day })),
    ...desk.pills.map((p) => ({ id: p.id, where: 'pills' as const, text: pillWords(p), at: '' })),
    ...desk.homework.map((h) => ({ id: h.id, where: 'homework' as const, text: [h.who, h.subject, h.text].filter(Boolean).join(' '), at: h.due })),
    ...desk.manuscripts.map((m) => ({ id: m.id, where: 'manuscripts' as const, text: m.name, at: '' })),
    ...desk.receipts.list.map((r) => ({ id: r.id, where: 'receipts' as const, text: [r.to, r.lines.map((l) => l.what).join(' '), r.no].filter(Boolean).join(' '), at: r.day })),
    ...desk.worktime.list.map((w) => ({ id: w.id, where: 'worktime' as const, text: [w.who, w.what].filter(Boolean).join(' '), at: w.day })),
    ...desk.applied.map((a) => ({ id: a.id, where: 'applied' as const, text: [a.where, a.post, a.note].filter(Boolean).join(' '), at: a.day })),
    ...desk.visits.map((v) => ({ id: v.id, where: 'visits' as const, text: [v.who, v.where, v.why, v.said].filter(Boolean).join(' '), at: v.day })),
    ...desk.marks.map((b) => ({ id: b.id, where: 'marks' as const, text: [b.name, ...b.who].join(' '), at: '' })),
    ...desk.stock.map((s) => ({ id: s.id, where: 'stock' as const, text: `${s.name} ${s.n} ${s.unit}`.trim(), at: '' })),
    ...desk.bookings.map((b) => ({ id: b.id, where: 'bookings' as const, text: [b.who, b.what, b.note].filter(Boolean).join(' '), at: b.day })),
    ...desk.reading.map((b) => ({ id: b.id, where: 'reading' as const, text: [b.title, b.by, b.words].filter(Boolean).join(' '), at: '' })),
    ...desk.weekly.list.map((f, i) => ({ id: String(i), where: 'weekly' as const, text: f.text, at: f.at })),
    ...Object.entries(desk.plan).sort(([a], [b]) => b.localeCompare(a)).flatMap(([day, blocks]) => blocks.map((b, i) => ({ id: `${day}-${i}`, where: 'plan' as const, text: b.text, at: day }))),
    ...desk.buying.list.map((b) => ({ id: b.id, where: 'buying' as const, text: b.text, at: '' })),
    ...Object.entries(desk.meals).sort(([a], [b]) => b.localeCompare(a)).flatMap(([day, m]) => m.flatMap((text, i) => (text ? [{ id: `${day}-${i}`, where: 'meals' as const, text, at: day }] : []))),
    ...[...desk.purse].reverse().flatMap((l) => (l.note ? [{ id: l.id, where: 'purse' as const, text: `${l.note} ${(l.sum / 100).toFixed(2)}`, at: l.day }] : [])),
    ...desk.routes.map((r) => ({ id: r.id, where: 'routes' as const, text: r.name, at: '' })), ...desk.chores.map((c) => ({ id: c.id, where: 'chores' as const, text: c.name, at: '' })), ...desk.aims.map((a) => ({ id: a.id, where: 'aims' as const, text: a.name, at: '' })), ...desk.gauges.map((g) => ({ id: g.id, where: 'gauges' as const, text: g.name, at: '' })),
    // One still sealed is not looked into.
    ...desk.later.flatMap((l) => (l.read ? [{ id: l.id, where: 'letters' as const, text: l.text, at: l.day }] : [])),
    ...desk.lots.map((l) => ({ id: l.id, where: 'lots' as const, text: [l.name, ...l.of].join(' '), at: '' })), ...desk.claim.rows.map((r, i) => ({ id: String(i), where: 'claim' as const, text: r.what, at: r.day })),
    ...desk.drawings.map((d) => ({ id: d.id, where: 'drawings' as const, text: d.name, at: '' })), ...desk.ownFilms.map((f) => ({ id: f.id, where: 'films' as const, text: [f.name, ...f.shots.map((s) => ('text' in s ? s.text : ''))].join(' '), at: '' })), ...desk.myTunes.list.map((t) => ({ id: t.id, where: 'tunes' as const, text: t.name, at: '' })),
    ...desk.decks.flatMap((d) => d.cards.map((c, i) => ({ id: `${d.id}-${i}`, where: 'decks' as const, text: `${c.q} ${c.a}`, at: d.name }))),
  ];
}

const EACH = 4;
/** Those with every word of what is typed, no more than a few of a kind so that every kind has room, and the piece of each around the first of them. */
export function minesFound(all: readonly Mine[], typed: string, most = 20): (Mine & { shown: string })[] {
  const plain = (s: string) => s.normalize('NFKC').toLowerCase();
  const parts = plain(typed).split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const n: Partial<Record<Mine['where'], number>> = {};
  return all.filter((m) => { const text = plain(m.text); return parts.every((p) => text.includes(p)) && (n[m.where] = (n[m.where] ?? 0) + 1) <= EACH; }).slice(0, most).map((m) => {
    const line = [...m.text.replace(/\s+/g, ' ')];
    const from = Math.max(0, [...line.join('').slice(0, plain(line.join('')).indexOf(parts[0]))].length - 10);
    return { ...m, shown: `${from ? '\u2026' : ''}${line.slice(from, from + 42).join('')}${line.length > from + 42 ? '\u2026' : ''}` };
  });
}
