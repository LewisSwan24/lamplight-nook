import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DATA_VERSION, migrate } from '../app/main/migrate';
import { MemoryStore } from '../app/main/memory';
import { PostcardWall } from '../app/main/postcard';
import { chronicle } from '../app/shared/chronicle';
import { DEFAULT_FURNISHING } from '../app/shared/furnish';
import { GROWTH } from '../app/shared/growth';
import { makePostcard, type Postcard } from '../app/shared/postcard';
import { SCENES } from '../app/shared/scenes';
import { projectSettled } from '../app/main/projects';
import { PendingStore } from '../app/main/pending';
import { SettingsStore } from '../app/main/settings';
import { grownBy } from '../app/shared/growth';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import type { Memory } from '../app/shared/types';

const FIXTURES = join(__dirname, 'fixtures', 'userdata');
const NOW = new Date('2026-11-04T09:00:00Z');

/**
 * A home with one version's real data folder in it (tests/fixtures/userdata/<version>, captured by
 * tools/sim/legacy.mjs), and the commission folders it points at. Folders are created with an index.html
 * unless they are listed in `missing`.
 */
function homeFrom(version: string, missing: string[] = []) {
  const home = mkdtempSync(join(tmpdir(), 'lamplight-upgrade-'));
  const data = join(home, 'data');
  mkdirSync(data);
  for (const f of readdirSync(join(FIXTURES, version))) {
    writeFileSync(join(data, f), readFileSync(join(FIXTURES, version, f), 'utf8').split('{HOME}').join(JSON.stringify(home).slice(1, -1)));
  }
  const memory = JSON.parse(readFileSync(join(data, 'memory.json'), 'utf8')) as Memory;
  for (const c of memory.commissions) {
    if (missing.includes(c.id)) continue;
    mkdirSync(c.folder, { recursive: true });
    writeFileSync(join(c.folder, 'check.js'), '// not the work');
    writeFileSync(join(c.folder, 'index.html'), '<!doctype html>');
  }
  return { home, data, memory };
}

const read = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;

describe('neighbours from before the shop kept count', () => {
  const at = (memory: unknown) => {
    const data = mkdtempSync(join(tmpdir(), 'lamplight-met-'));
    writeFileSync(join(data, 'data-version.json'), JSON.stringify({ data: 2 }));
    writeFileSync(join(data, 'memory.json'), JSON.stringify(memory));
    migrate(data, NOW);
    return JSON.parse(readFileSync(join(data, 'memory.json'), 'utf8')) as Memory;
  };

  it('counts them all as already known in a shop that was open before, so none is met for the first time on upgrade day', () => {
    const { shop } = at({ commissions: [], stuckNotes: [], shop: { done: 3, grown: [], told: [] } });
    expect(shop?.met?.map((m) => m.id).sort()).toEqual(['baker', 'granny', 'mechanic', 'postman', 'student']);
    expect(shop?.met?.every((m) => m.date === '')).toBe(true);
  });

  it('leaves a shop that has no history alone', () => {
    expect(at({ commissions: [], stuckNotes: [] }).shop).toBeUndefined();
  });
});

describe('every work becomes a project (1.2)', () => {
  const stat = (date: string, seconds: number, failure?: string) => ({ date, seconds, ...(failure ? { failure } : {}), helpers: {}, waits: 0, waitedSeconds: 0 });
  /** A 1.1 shop: a plain work, one changed three times, one that stopped, one in a lent folder, and one from 1.0 changed twice. */
  const shop11 = () => ({
    commissions: [
      { id: 'c1001', title: '签到页', date: '2026-11-02', result: 'done', choices: { '颜色？': '薄荷' }, folder: 'C:/works/a', main: 'index.html', summary: '做好了签到页', sessionId: 's1', rounds: [stat('2026-11-02', 80)] },
      { id: 'c1003', title: '记账表', date: '2026-11-03', result: 'failed', choices: {}, folder: 'C:/works/c', rounds: [stat('2026-11-03', 40, 'network')] },
      { id: 'c1004', title: 'Tidy my notes', date: '2026-11-04', result: 'done', choices: {}, folder: 'C:/mine', form: { want: 'tidy', inPlace: 'C:/mine' }, touched: ['a.md'], rounds: [stat('2026-11-04', 30)] },
      { id: 'c1000', title: '旧作品', date: '2026-11-05', result: 'done', choices: {}, folder: 'C:/works/old', asks: [{ ask: '大一点', date: '2026-10-01' }, { ask: '再亮一点', date: '2026-11-05' }], rounds: [stat('2026-11-05', 25)] },
      { id: 'c1002', title: '旅行攻略', date: '2026-11-06', result: 'done', choices: {}, folder: 'C:/works/b', summary: '第三轮改好了',
        asks: [{ ask: '加一天', date: '2026-11-04' }, { ask: '换个颜色', date: '2026-11-05' }, { ask: '加地图', date: '2026-11-06' }],
        rounds: [stat('2026-11-03', 100), stat('2026-11-04', 50), stat('2026-11-05', 20, 'budget'), stat('2026-11-06', 35)] },
    ],
    stuckNotes: [], shop: { done: 4, grown: [], told: [], met: [] }, greeted: 'c1002',
  });
  const at = () => {
    const data = mkdtempSync(join(tmpdir(), 'lamplight-projects-'));
    writeFileSync(join(data, 'data-version.json'), JSON.stringify({ data: 3 }));
    writeFileSync(join(data, 'memory.json'), JSON.stringify(shop11(), null, 2));
    writeFileSync(join(data, 'memory.last-good.json'), JSON.stringify(shop11(), null, 2));
    return data;
  };

  it('turns each into a project of one, keeping every commission as it was', () => {
    const data = at();
    const r = migrate(data, NOW);
    expect(r).toMatchObject({ from: 3, to: DATA_VERSION, backup: join(data, 'backup', '2026-11-04-v3') });
    expect(read(join(r.backup!, 'memory.json'))).toEqual(shop11());
    const after = read<Memory>(join(data, 'memory.json'));
    expect(after.projects.map((p) => [p.id, p.title, p.folder, p.commissions])).toEqual([
      ['p1001', '签到页', 'C:/works/a', ['c1001']], ['p1003', '记账表', 'C:/works/c', ['c1003']], ['p1004', 'Tidy my notes', 'C:/mine', ['c1004']],
      ['p1000', '旧作品', 'C:/works/old', ['c1000']], ['p1002', '旅行攻略', 'C:/works/b', ['c1002']],
    ]);
    expect(after.commissions.map(({ project, ...c }) => c)).toEqual(shop11().commissions);
    expect(after.commissions.map((c) => c.project)).toEqual(['p1001', 'p1003', 'p1004', 'p1000', 'p1002']);
    expect(after).toMatchObject({ stuckNotes: [], shop: shop11().shop, greeted: 'c1002' });
    // The spare copy goes the same way, so taking its place later brings no older notebook back.
    expect(read(join(data, 'memory.last-good.json'))).toEqual(after);
  });

  it('builds the timeline from the first round and every change, with how long each took', () => {
    const data = at();
    migrate(data, NOW);
    const p = (id: string) => read<Memory>(join(data, 'memory.json')).projects.find((x) => x.id === id)!;
    expect(p('p1001')).toEqual({ id: 'p1001', title: '签到页', folder: 'C:/works/a', created: '2026-11-02', commissions: ['c1001'], rounds: [{ n: 1, commission: 'c1001', date: '2026-11-02', summary: '做好了签到页', seconds: 80 }] });
    expect(p('p1002').created).toBe('2026-11-03');
    expect(p('p1002').rounds).toEqual([
      { n: 1, commission: 'c1002', date: '2026-11-03', seconds: 100 },
      { n: 2, commission: 'c1002', date: '2026-11-04', ask: '加一天', seconds: 50 },
      { n: 3, commission: 'c1002', date: '2026-11-05', ask: '换个颜色', seconds: 20, failure: 'budget' },
      { n: 4, commission: 'c1002', date: '2026-11-06', ask: '加地图', seconds: 35, summary: '第三轮改好了' },
    ]);
    // Changed under 1.0, then once more under 1.1: only that last round was timed.
    expect(p('p1000').rounds).toEqual([
      { n: 1, commission: 'c1000', date: '2026-10-01' },
      { n: 2, commission: 'c1000', date: '2026-10-01', ask: '大一点' },
      { n: 3, commission: 'c1000', date: '2026-11-05', ask: '再亮一点', seconds: 25 },
    ]);
    expect(p('p1000').rounds.some((r) => 'usd' in r)).toBe(false);
  });

  it('keeps a work that stopped as a stopped project, and a lent folder as lent', () => {
    const data = at();
    migrate(data, NOW);
    const { projects, commissions } = read<Memory>(join(data, 'memory.json'));
    const stopped = projects.find((x) => x.id === 'p1003')!;
    expect(stopped.rounds).toEqual([{ n: 1, commission: 'c1003', date: '2026-11-03', seconds: 40, failure: 'network' }]);
    expect(projectSettled(stopped, commissions)).toBe('stopped');
    expect(projects.find((x) => x.id === 'p1004')!.lent).toBe(true);
    expect(projects.filter((x) => x.lent).map((x) => x.id)).toEqual(['p1004']);
  });

  it('changes nothing the second time', () => {
    const data = at();
    migrate(data, NOW);
    const once = readFileSync(join(data, 'memory.json'), 'utf8');
    expect(migrate(data, NOW)).toEqual({ from: DATA_VERSION, to: DATA_VERSION, changes: [] });
    // Even with the version marker lost, running the step again finds nothing to do.
    writeFileSync(join(data, 'data-version.json'), JSON.stringify({ data: 3 }));
    expect(migrate(data, NOW).changes).toEqual([]);
    expect(readFileSync(join(data, 'memory.json'), 'utf8')).toBe(once);
  });

  it('gives every commission of the oldest shops a project', () => {
    for (const version of ['0.5.0', '0.6.1', '0.7.0']) {
      const { data, memory } = homeFrom(version);
      migrate(data, NOW);
      const after = new MemoryStore(join(data, 'memory.json')).get();
      expect(after.projects.map((p) => p.commissions)).toEqual(memory.commissions.map((c) => [c.id]));
      expect(after.commissions.every((c) => after.projects.some((p) => p.id === c.project))).toBe(true);
    }
  });
});

describe('upgrading the data folder', () => {
  for (const version of ['0.5.0', '0.6.1']) {
    it(`counts the work finished with ${version} and keeps every notebook entry`, () => {
      const { data, memory } = homeFrom(version);
      const finished = memory.commissions.filter((c) => c.result === 'done').length;
      expect(memory.shop).toBeUndefined();

      const r = migrate(data, NOW);
      expect(r).toMatchObject({ from: 1, to: DATA_VERSION });

      const after = new MemoryStore(join(data, 'memory.json'));
      const shop = after.shopState();
      expect(shop.done).toBe(finished);
      expect(shop.grown.map((g) => g.id)).toEqual(grownBy(finished));
      expect(shop.grown.every((g) => g.date === '2026-11-04')).toBe(true);
      expect(after.get().commissions.map((c) => c.id)).toEqual(memory.commissions.map((c) => c.id));
      expect(shop.works.every((w) => w.hasMain)).toBe(true);
    });
  }

  it('raises a 0.7.0 count that started from zero, keeping what the shop already gathered', () => {
    const { data, memory } = homeFrom('0.7.0');
    const finished = memory.commissions.filter((c) => c.result === 'done').length;
    expect(memory.shop!.done).toBeLessThan(finished);
    const first = memory.shop!.grown[0];

    migrate(data, NOW);
    const shop = new MemoryStore(join(data, 'memory.json')).shopState();
    expect(shop.done).toBe(finished);
    expect(shop.grown[0]).toEqual(first);
    expect(new Set(shop.grown.map((g) => g.id))).toEqual(new Set(grownBy(finished)));
  });

  it('never lowers a count that is already ahead of the notebook', () => {
    const { data } = homeFrom('0.7.0');
    const file = join(data, 'memory.json');
    const m = read<Memory>(file);
    m.shop = { done: 25, grown: [], told: ['radio'] };
    writeFileSync(file, JSON.stringify(m));
    migrate(data, NOW);
    expect(read<Memory>(file).shop).toMatchObject({ done: 25, grown: [], told: ['radio'] });
  });

  it('finds the main piece of work for old entries, and leaves entries whose folder is gone', () => {
    const { data, memory } = homeFrom('0.6.1');
    const [page, gone, research] = memory.commissions;
    // The research commission wrote a summary, not a page; another folder was deleted by the user.
    rmSync(join(research.folder, 'index.html'));
    writeFileSync(join(research.folder, 'summary.md'), '# notes');
    rmSync(gone.folder, { recursive: true });

    migrate(data, NOW);
    const after = read<Memory>(join(data, 'memory.json')).commissions;
    expect(after.find((c) => c.id === page.id)!.main).toBe('index.html');
    expect(after.find((c) => c.id === research.id)!.main).toBe('summary.md');
    expect(after.find((c) => c.id === gone.id)!.main).toBeUndefined();
  });

  it('keeps a copy of every data file as it was, and leaves settings, spending and the unfinished job alone', () => {
    const { data } = homeFrom('0.7.0');
    const before = Object.fromEntries(['settings.json', 'memory.json', 'spend.json', 'pending.json'].map((f) => [f, readFileSync(join(data, f), 'utf8')]));

    const r = migrate(data, NOW);
    expect(r.backup).toBe(join(data, 'backup', '2026-11-04-v1'));
    for (const [f, text] of Object.entries(before)) expect(readFileSync(join(r.backup!, f), 'utf8')).toBe(text);
    for (const f of ['settings.json', 'spend.json', 'pending.json']) expect(readFileSync(join(data, f), 'utf8')).toBe(before[f]);

    const settings = new SettingsStore(join(data, 'settings.json'), join(data, 'docs')).get();
    expect(settings).toMatchObject({ name: '小林', budgetUsd: 5, language: 'zh-CN', onboarded: true });
    const [job] = new PendingStore(join(data, 'pending'), join(data, 'pending.json')).load();
    expect(job?.form.template).toBe('research');
    expect(job?.sessionId).toBeTruthy();
  });

  it('runs once: a second start changes nothing and makes no second copy', () => {
    const { data } = homeFrom('0.5.0');
    migrate(data, NOW);
    const memory = readFileSync(join(data, 'memory.json'), 'utf8');
    const r = migrate(data, new Date('2026-11-05T09:00:00Z'));
    expect(r).toEqual({ from: DATA_VERSION, to: DATA_VERSION, changes: [] });
    expect(readFileSync(join(data, 'memory.json'), 'utf8')).toBe(memory);
    expect(readdirSync(join(data, 'backup'))).toEqual(['2026-11-04-v1']);
  });

  it('only marks a first start, without a backup', () => {
    const data = join(mkdtempSync(join(tmpdir(), 'lamplight-first-')), 'data');
    const r = migrate(data, NOW);
    expect(r).toEqual({ from: 1, to: DATA_VERSION, backup: undefined, changes: [] });
    expect(read(join(data, 'data-version.json'))).toEqual({ data: DATA_VERSION });
    expect(existsSync(join(data, 'backup'))).toBe(false);
  });

  it('leaves a broken notebook as it is instead of failing to start', () => {
    const data = mkdtempSync(join(tmpdir(), 'lamplight-broken-'));
    writeFileSync(join(data, 'memory.json'), '{ not json');
    const r = migrate(data, NOW);
    expect(r.to).toBe(DATA_VERSION);
    expect(readFileSync(join(data, 'memory.json'), 'utf8')).toBe('{ not json');
  });

  it('gives English titles from before 0.8.1 their spaces back, and moves their stuck notes along', () => {
    const data = mkdtempSync(join(tmpdir(), 'lamplight-titles-'));
    const memory = {
      commissions: [
        { id: 'c1', title: 'Make-me-a-small-', date: '2026-10-30', result: 'done', choices: {}, folder: '/gone/1' },
        { id: 'c2', title: 'Write-a-letter-t', date: '2026-11-01', result: 'done', choices: {}, folder: '/gone/2',
          form: { want: 'Write a letter to my landlord about moving out at the end of next month.', template: 'letter' } },
        { id: 'c3', title: '做一个番茄钟小网页', date: '2026-11-01', result: 'done', choices: {}, folder: '/gone/3' },
        { id: 'c4', title: 'expense tracker', date: '2026-11-01', result: 'done', choices: {}, folder: '/gone/4' },
      ],
      stuckNotes: [{ commission: 'Make-me-a-small-', note: 'node check.js', date: '2026-10-30' }],
    };
    writeFileSync(join(data, 'memory.json'), JSON.stringify(memory));
    migrate(data, NOW);
    const after = read<Memory>(join(data, 'memory.json'));
    expect(after.commissions.map((c) => c.title)).toEqual(['Make me a small', 'Write a letter to my landlord about moving out…', '做一个番茄钟小网页', 'expense tracker']);
    expect(after.stuckNotes[0].commission).toBe('Make me a small');
  });

  it('forgets the copy kept aside too when the notebook is cleared', () => {
    const { data } = homeFrom('0.5.0');
    const r = migrate(data, NOW);
    expect(existsSync(join(r.backup!, 'memory.json'))).toBe(true);
    new MemoryStore(join(data, 'memory.json')).clear();
    expect(existsSync(join(data, 'memory.json'))).toBe(false);
    expect(existsSync(join(r.backup!, 'memory.json'))).toBe(false);
    expect(existsSync(join(r.backup!, 'settings.json'))).toBe(true);
  });
});

describe('the old shop becomes a town (1.4)', () => {
  /** A 1.3 shop: two works, what it gathered, a story told, neighbours met, a project each. */
  const shop13 = () => ({
    commissions: [
      { id: 'c1', title: '签到页', date: '2026-11-02', result: 'done', choices: {}, folder: 'C:/works/a', main: 'index.html', project: 'p1' },
      { id: 'c2', title: 'Budget', date: '2026-11-03', result: 'done', choices: {}, folder: 'C:/works/b', main: 'budget.xlsx', project: 'p2' },
    ],
    projects: [
      { id: 'p1', title: '签到页', folder: 'C:/works/a', commissions: ['c1'], rounds: [] },
      { id: 'p2', title: 'Budget', folder: 'C:/works/b', commissions: ['c2'], rounds: [] },
    ],
    stuckNotes: [],
    shop: { done: 12, grown: [{ id: 'painting', date: '2026-10-01' }, { id: 'plant', date: '2026-10-05' }], told: ['radio'], met: [{ id: 'baker', date: '2026-10-02' }] },
    greeted: 'c2',
  });
  const at = (memory: object = shop13()) => {
    const data = mkdtempSync(join(tmpdir(), 'lamplight-town-'));
    writeFileSync(join(data, 'data-version.json'), JSON.stringify({ data: 4 }));
    writeFileSync(join(data, 'memory.json'), JSON.stringify(memory, null, 2));
    writeFileSync(join(data, 'memory.last-good.json'), JSON.stringify(memory, null, 2));
    return data;
  };

  it('is version 6', () => {
    expect(DATA_VERSION).toBe(6);
  });

  it('adds an empty town and keeps the count, what grew, the stories told, the neighbours and every work', () => {
    const data = at();
    const r = migrate(data, NOW);
    expect(r).toMatchObject({ from: 4, to: DATA_VERSION, backup: join(data, 'backup', '2026-11-04-v4') });
    expect(read(join(r.backup!, 'memory.json'))).toEqual(shop13());
    const after = read<Memory>(join(data, 'memory.json'));
    const { town, ...shop } = after.shop!;
    expect(town).toEqual(emptyTown());
    expect(town).toEqual({ shops: {}, street: [], stories: {} });
    expect(shop).toEqual(shop13().shop);
    expect({ ...after, shop }).toEqual(shop13());
    // The move has not been shown yet.
    expect(after.shop!.told).not.toContain(TOWN_MOVE);
    expect(read(join(data, 'memory.last-good.json'))).toEqual(after);
  });

  it('changes nothing the second time', () => {
    const data = at();
    migrate(data, NOW);
    const once = readFileSync(join(data, 'memory.json'), 'utf8');
    expect(migrate(data, NOW)).toEqual({ from: DATA_VERSION, to: DATA_VERSION, changes: [] });
    writeFileSync(join(data, 'data-version.json'), JSON.stringify({ data: 4 }));
    expect(migrate(data, NOW).changes).toEqual([]);
    expect(readFileSync(join(data, 'memory.json'), 'utf8')).toBe(once);
  });

  it('leaves a notebook with no shop in it alone: that shop never opened, so it starts in the town', () => {
    const { shop: _, ...noShop } = shop13();
    const data = at(noShop);
    expect(migrate(data, NOW)).toMatchObject({ from: 4, to: DATA_VERSION, changes: [] });
    expect(read(join(data, 'memory.json'))).toEqual(noShop);
  });

  it('reads back through the notebook with the town and the move still to show', () => {
    const data = at();
    migrate(data, NOW);
    const state = new MemoryStore(join(data, 'memory.json')).shopState();
    expect(state.town).toEqual(emptyTown());
    expect(state.told).toEqual(['radio']);
    expect(state.grown.map((g) => g.id)).toEqual(['painting', 'plant']);
  });
});

// plan-2.0.md J0: a second user, who started with 1.0.0 and kept the shop up to 1.9.0 (tools/sim/legacy.mjs --chain).
describe('a shop kept since 1.0.0', () => {
  it('upgrades the 1.0.0 data to the town, keeping every work, its project, the count and what grew', () => {
    const { data, memory } = homeFrom('1.0.0');
    const finished = memory.commissions.filter((c) => c.result === 'done').length;
    expect(finished).toBeGreaterThanOrEqual(2);
    expect(memory.shop?.town).toBeUndefined();

    const r = migrate(data, NOW);
    expect(r.to).toBe(DATA_VERSION);
    expect(r.from).toBeLessThan(DATA_VERSION);

    const after = new MemoryStore(join(data, 'memory.json'));
    const shop = after.shopState();
    expect(after.get().commissions.map((c) => c.id)).toEqual(memory.commissions.map((c) => c.id));
    expect(after.get().projects.flatMap((p) => p.commissions).sort()).toEqual(memory.commissions.filter((c) => c.result).map((c) => c.id).sort());
    expect(shop.done).toBe(memory.shop!.done);
    expect(shop.grown).toEqual(memory.shop!.grown);
    expect(shop.town).toEqual(emptyTown());
    expect(shop.told).not.toContain(TOWN_MOVE);
  });

  it('reads the 1.9.0 data as it is: nothing rewritten, a copy put aside for the desk of 2.1, every work and the town kept', () => {
    const { data, memory } = homeFrom('1.9.0');
    expect(memory.commissions.length).toBeGreaterThanOrEqual(4);
    expect(migrate(data, NOW)).toEqual({ from: 5, to: DATA_VERSION, backup: join(data, 'backup', '2026-11-04-v5'), changes: [] });
    expect(read(join(data, 'memory.json'))).toEqual(memory);

    const after = new MemoryStore(join(data, 'memory.json'));
    const shop = after.shopState();
    expect(after.get().commissions.map((c) => c.id)).toEqual(memory.commissions.map((c) => c.id));
    expect(shop.done).toBe(memory.shop!.done);
    expect(shop.town).toEqual(memory.shop!.town);
    // The research done with 1.9.0 went out with Xiaoju, and counts towards Xiaoju's story.
    expect(shop.crew.xiaoju).toBeGreaterThan(0);
  });
});

/**
 * The data of a shop used with 2.0 itself (a page with a second round, a piece of research, the walls painted, and a town
 * with everything in it), opened by 2.1, written in, and opened again.
 */
describe('a shop kept with 2.0', () => {
  const files = readdirSync(join(FIXTURES, '2.0.0'));

  it('has a copy put aside, and not a byte of it is rewritten by the upgrade', () => {
    const { data } = homeFrom('2.0.0');
    const before = Object.fromEntries(files.map((f) => [f, readFileSync(join(data, f), 'utf8')]));
    expect(migrate(data, NOW)).toEqual({ from: 5, to: 6, backup: join(data, 'backup', '2026-11-04-v5'), changes: [] });
    for (const f of files.filter((f) => f !== 'data-version.json')) expect(readFileSync(join(data, f), 'utf8'), f).toBe(before[f]);
    for (const f of ['memory.json', 'settings.json', 'spend.json']) expect(readFileSync(join(data, 'backup', '2026-11-04-v5', f), 'utf8'), f).toBe(before[f]);
  });

  it('keeps every field of the notebook when 2.1 writes on the desk, and again after it is opened anew', () => {
    const { data, memory } = homeFrom('2.0.0');
    migrate(data, NOW);
    const file = join(data, 'memory.json');
    expect(memory.commissions.length).toBeGreaterThanOrEqual(2);
    for (const n of [1, 2]) {
      const store = new MemoryStore(file);
      store.changeDesk({ do: 'addNote', text: `note ${n}` }, NOW);
      const { desk, ...rest } = read<Memory & { desk?: { notes: unknown[] } }>(file);
      expect(desk!.notes).toHaveLength(n);
      expect(rest).toEqual(memory);
    }
  });

  it('keeps every setting when 2.1 saves one of its own', () => {
    const { data } = homeFrom('2.0.0');
    migrate(data, NOW);
    const file = join(data, 'settings.json');
    const before = read<Record<string, unknown>>(file);
    const store = new SettingsStore(file, join(data, 'works'));
    store.update({ volume: 40 });
    expect(read(file)).toMatchObject({ ...before, volume: 40 });
  });
});

/**
 * plan-2.0.md J10: every old shop, upgraded from scratch, goes through what 2.0 writes the first time it is used (a
 * festival noted, the year's first chapter, a postcard opened) and loses nothing: every work, its project, the count,
 * what grew and when, the stories and the staff's stories, the street, the other shops. And the town's record shows all
 * of it, each on the day it came. LAMPLIGHT_OLD_DATA=<a copy of a data folder> runs the same on that copy (it is copied
 * again first, and the copy is left as it was).
 */
const LANTERN = new Date('2027-02-20T10:00:00');
const friendCard = (): Postcard =>
  makePostcard('Mei', { scene: 'study', furnish: Object.fromEntries(SCENES.map((s) => [s, DEFAULT_FURNISHING])) as Postcard['furnish'] }, { done: 3, grown: [], told: [] });

function keptWhole(data: string) {
  const look = () => {
    const store = new MemoryStore(join(data, 'memory.json'));
    const m = store.get();
    const s = store.shopState(NOW);
    return {
      works: m.commissions.map((c) => ({ id: c.id, result: c.result, title: c.title, folder: c.folder, project: c.project })),
      projects: m.projects.map((p) => ({ id: p.id, commissions: p.commissions, rounds: p.rounds.length })),
      done: s.done, grown: s.grown, told: s.told, met: s.met,
      holidays: Object.fromEntries((s.town?.holidays ?? []).map((h) => [h.id, h.date])),
      stories: s.town?.stories, staff: s.town?.staff, street: s.town?.street, shops: s.town?.shops,
      postcards: new PostcardWall(data).received(),
    };
  };
  const before = look();
  const store = new MemoryStore(join(data, 'memory.json'));
  store.noteHoliday(LANTERN);
  const chapter = store.tellYear(LANTERN);
  new PostcardWall(data).keep(friendCard(), '2027-02-20');
  const after = look();
  expect({ ...after, holidays: before.holidays, postcards: after.postcards.slice(0, before.postcards.length) }).toEqual(before);
  expect(after.holidays).toMatchObject(before.holidays);
  expect(after.postcards.slice(before.postcards.length).map((c) => c.date)).toEqual(before.postcards.some((c) => c.name === 'Mei') ? [] : ['2027-02-20']);

  const shop = new MemoryStore(join(data, 'memory.json')).shopState(NOW);
  const record = Object.fromEntries(chronicle({ shop, postcards: new PostcardWall(data).received() }).map((p) => [p.id, p.entries]));
  const dated = (part: string) => Object.fromEntries(record[part].filter((e) => e.date !== null).map((e) => [e.id, e.date]));
  expect(dated('grown')).toEqual({
    ...Object.fromEntries(before.grown.filter((g) => GROWTH.some((x) => x.id === g.id)).map((g) => [g.id, g.date])),
    ...Object.fromEntries((before.street ?? []).map((g) => [`street-${g.id}`, g.date])),
  });
  const chapters = (told: Record<string, string[]> | undefined) => Object.fromEntries(Object.entries(told ?? {}).flatMap(([who, days]) => days.map((d, i) => [`${who}-${i + 1}`, d])));
  expect(dated('stories')).toEqual(chapters(before.stories));
  expect(dated('staff')).toEqual(chapters(before.staff));
  expect(dated('holidays')).toEqual(shop.town ? { lantern: '2027-02-20', ...before.holidays } : {});
  expect(dated('year')).toEqual(chapter === 1 ? { 'year-1': '2027-02-20' } : Object.fromEntries((shop.town?.year ?? []).map((c, i) => [`year-${i + 1}`, c.day])));
  expect(record.postcards.length).toBe(after.postcards.length);
  return { before, chapter };
}

describe('2.0 opens every old shop whole (plan-2.0.md J10)', () => {
  for (const version of ['0.5.0', '0.6.1', '0.7.0', '1.0.0', '1.9.0', '2.0.0']) {
    it(`${version}: upgraded, used once by 2.0, and nothing lost; the town's record has it all`, () => {
      const { data, memory } = homeFrom(version);
      migrate(data, NOW);
      const { before, chapter } = keptWhole(data);
      expect(before.works.map((w) => w.id)).toEqual(memory.commissions.map((c) => c.id));
      // A shop with work behind it has the year's first chapter waiting on its first day.
      expect(chapter).toBe(version === '2.0.0' ? null : before.done >= 1 ? 1 : null);
    });
  }

  it.runIf(process.env.LAMPLIGHT_OLD_DATA)('a copy of a real data folder, the same way', () => {
    const data = join(mkdtempSync(join(tmpdir(), 'lamplight-real-')), 'data');
    cpSync(process.env.LAMPLIGHT_OLD_DATA!, data, { recursive: true });
    try {
      const r = migrate(data, NOW);
      const { before, chapter } = keptWhole(data);
      console.log(JSON.stringify({ migrated: [r.from, r.to], works: before.works.length, projects: before.projects.length, done: before.done, grown: before.grown.length, street: before.street?.length, stories: Object.values(before.stories ?? {}).flat().length, staff: Object.values(before.staff ?? {}).flat().length, postcards: before.postcards.length, chapter }));
    } finally {
      rmSync(join(data, '..'), { recursive: true, force: true });
    }
  });
});
