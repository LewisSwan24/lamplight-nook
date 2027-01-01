import type { AiEventKind } from './types';

/** What the shop is doing, as somebody sees it who opens the page on a phone and knows nothing of computers (D36): what is under way, what is done, and, folded away, how it
 * went. A command or a file is never the line itself, only what stands behind it. Pure. */
export type FarWord = 'start' | 'plan' | 'think' | 'look' | 'write' | 'change' | 'try' | 'search' | 'help' | 'back' | 'wait' | 'ask' | 'decided' | 'again' | 'net' | 'done' | 'failed' | 'stopped' | 'busy' | 'make';
export type FarEvent = { t: number; kind: string; plain: string; tool?: string; run?: string; title?: string; step?: { n: number; total: number; text?: string } };
export type FarLine = { word: FarWord; n: number; t: number; /** When it began, which stays as it is while more comes to it. */ since: number; /** What it was exactly, the latest first. */ more: string[] };
/** What went on, looked back at: every stretch of handiwork is one line, with the steps behind it. */
const HANDS: readonly FarWord[] = ['think', 'look', 'write', 'change', 'try', 'busy', 'again', 'wait', 'back'];
export type FarJob = { run: string; title: string; t: number; lines: FarLine[] };
export type FarView = { now: { run: string; title: string; word: FarWord; step?: FarEvent['step'] }[]; done: { run: string; title: string; t: number; how: 'done' | 'failed' | 'stopped'; /** On the shelf, for a device that may look there. */ work?: { id: string; title: string } }[]; log: FarJob[] };
export const [FAR_DONE, FAR_JOBS, FAR_LINES, FAR_MORE] = [5, 6, 30, 12];

const OF_KIND: Partial<Record<AiEventKind, FarWord>> = {
  session_start: 'start', plan: 'plan', thinking: 'think', long_wait: 'wait', subagent_start: 'help', subagent_stop: 'back', ask_user: 'ask', permission: 'ask', decision: 'decided', tool_fail: 'again',
  net_error: 'net', net_retry: 'net', done: 'done', failed: 'failed', cancelled: 'stopped',
};
const OF_TOOL: Record<string, FarWord> = { Read: 'look', Glob: 'look', Grep: 'look', Write: 'write', Edit: 'change', MultiEdit: 'change', NotebookEdit: 'change', Bash: 'try', PowerShell: 'try', WebSearch: 'search', WebFetch: 'search' };
/** Null for what is no news by itself: a step ticked off, a list written. */
export const farWord = (e: Pick<FarEvent, 'kind' | 'tool'>): FarWord | null => (e.kind === 'progress' || e.tool === 'TodoWrite' ? null : OF_KIND[e.kind as AiEventKind] ?? OF_TOOL[e.tool ?? ''] ?? 'busy');
const ENDS: readonly string[] = ['done', 'failed', 'stopped'];

/** `alive`: what is really under way; one that is gone without a word is not told as being worked on. `nameless`: for a device that only watches, no title and nothing of what is in a step. */
export function farView(events: readonly FarEvent[], alive: readonly { run: string; title: string }[], nameless = false): FarView {
  const jobs = new Map<string, FarJob & { end?: FarView['done'][number]['how']; word?: FarWord; step?: FarEvent['step'] }>();
  for (const e of events) {
    const run = e.run ?? '';
    let job = jobs.get(run);
    // Begun anew under the same number, it is under way again.
    if (!job) jobs.set(run, job = { run, title: '', t: e.t, lines: [] });
    if (e.title && !nameless) job.title = e.title;
    if (e.step) job.step = nameless ? { n: e.step.n, total: e.step.total } : e.step;
    const word = farWord(e);
    if (!word) continue;
    if (word === 'start') delete job.end;
    job.t = e.t;
    if (ENDS.includes(word)) job.end = word as 'done';
    job.word = word;
    const last = job.lines[0], as = HANDS.includes(word) ? 'make' : word;
    // Asked and answered is one thing, once it is answered.
    if (as === 'decided' && last?.word === 'ask') { last.word = as; last.t = e.t; continue; }
    const line = last?.word === as ? last : { word: as, n: 0, t: e.t, since: e.t, more: [] };
    if (line !== last) job.lines.unshift(line);
    // A thing begun and finished is told twice by the staff, and is one thing; a thought is no step.
    if (e.kind !== 'tool_ok' && e.kind !== 'thinking' && e.kind !== 'long_wait' && word !== 'back') line.n += 1;
    line.n = Math.max(1, line.n);
    line.t = e.t;
    if (e.plain && !nameless && (as === 'make' ? e.tool && word !== 'back' : as === 'search' || as === 'help') && line.more[0] !== e.plain) line.more = [e.plain, ...line.more.filter((x) => x !== e.plain)].slice(0, FAR_MORE);
    job.lines.length = Math.min(job.lines.length, FAR_LINES);
  }
  const all = [...jobs.values()].sort((a, b) => b.t - a.t);
  const done = all.filter((j) => j.end);
  return {
    now: alive.filter((a) => !jobs.get(a.run)?.end).map((a) => { const j = jobs.get(a.run); return { run: a.run, title: nameless ? '' : a.title, word: j?.word ?? 'start', ...(j?.step ? { step: j.step } : {}) }; }),
    // The same work made again is one work, as it is now.
    done: done.filter((j, i) => !j.title || done.findIndex((x) => x.title === j.title) === i).slice(0, FAR_DONE).map((j) => ({ run: j.run, title: j.title, t: j.t, how: j.end! })),
    log: all.slice(0, FAR_JOBS).map(({ run, title, t, lines }) => ({ run, title, t, lines })),
  };
}
