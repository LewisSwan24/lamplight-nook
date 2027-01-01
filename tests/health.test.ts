import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCitations } from '../app/main/citations';
import { MemoryStore } from '../app/main/memory';
import { shopTimeline } from '../app/shared/days';
import { emptyDesk } from '../app/shared/desk';
import { issue } from '../app/shared/gazette';
import { aboutHealth, soundsHealthy } from '../app/shared/health';
import { LOCALES } from '../app/shared/i18n';
import { kindLike } from '../app/shared/kindlike';
import { forAfar } from '../app/shared/onday';
import { template, shopOf, type TemplateId } from '../app/shared/templates';

const NOW = new Date('2026-12-30T10:00:00');
const HEALTH_WANT = '我妈最近总头晕，想先弄明白';
const memo = (title: string, want: string, tpl?: TemplateId, choices: Record<string, string> = {}) =>
  ({ title, choices, result: 'done' as const, folder: `C:/nowhere/${title}`, main: 'a.md', form: { want, ...(tpl ? { template: tpl } : {}) } });

/** Work about somebody's health stays on the shelf and is spoken of nowhere else (docs/clinic.md). */
describe('what is about health', () => {
  it.each(['我妈最近总头晕', '膝盖一直疼，挂什么科', '体检报告上尿酸偏高是什么意思', '感冒药能不能跟咖啡一起吃', '宝宝起疹子了',
    'I keep getting headaches', 'my knee hurts when I run', 'is coffee ok with antibiotics', "can't sleep for weeks", 'what are the side effects of this'])('%s', (said) => {
    expect(soundsHealthy(said)).toBe(true);
    expect(kindLike(said)).toBe('health');
  });
  it.each(['做一张周末市集的海报', '这个标题让我头大，换一个', '给老师写封感谢信', '帮我查资料：运河是怎么挖的', '一周菜单，少油一点',
    'a poster for the school fair', 'write a cover letter', 'the painting should be blue', 'plan a trip to the coast', 'a healthy-looking logo'])('not %s', (said) => {
    expect(soundsHealthy(said)).toBe(false);
    expect(kindLike(said)).not.toBe('health');
  });
  it('a thing to make keeps its own kind, and is still not spoken of', () => {
    expect(kindLike('做一张花生过敏卡')).toBe('allergycard');
    expect(aboutHealth({ title: '花生过敏卡', form: { want: '做一张花生过敏卡', template: 'allergycard' } })).toBe(true);
  });
});

describe('the kind', () => {
  it('is done at the clinic and forbids a diagnosis, stopping a medicine and a dose', () => {
    expect(shopOf('health')).toBe('clinic');
    for (const lang of ['zh-CN', 'en'] as const) {
      const files = LOCALES[lang].ui.files;
      const said = template('health').steps({ language: lang, files, sourceName: '', original: '', revised: '' }).join('\n');
      for (const must of [/Never say or guess what the person has/, /start, stop, change or combine a medicine/, /no dose/, /call for an ambulance now/, /never make up a link/i]) expect(said).toMatch(must);
      for (const head of [files.healthFound, files.healthSee, files.healthAsk, files.healthSources]) expect(said).toContain(`"${head}"`);
    }
  });
  it('asks no source of the questions for the doctor, and one of everything else', () => {
    const F = LOCALES['zh-CN'].ui.files;
    const page = `## ${F.healthFound}\n- 有出处 [1]\n- 没写出处\n## ${F.healthAsk}\n- 要不要做检查？\n## ${F.healthSee}\n- 越来越重\n## ${F.healthSources}\n1. 甲`;
    const sources = JSON.stringify({ sources: [{ n: 1, title: '甲', url: 'https://example.org/a' }], unsourced: [] });
    expect(checkCitations(page, sources, ['https://example.org/a'], F.healthAsk).unnumbered).toEqual(['没写出处', '越来越重']);
  });
});

describe('where it does not go', () => {
  const shop = () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-health-')), 'memory.json'));
    store.remember(memo('市集海报', '做一张市集海报', 'poster', { '主色用哪个？': '薄荷绿' }), [], new Date(NOW.getTime() - 60_000));
    store.finished(NOW);
    store.remember(memo('头晕的事', HEALTH_WANT, 'health', { '多久了？': '两个礼拜' }), [], NOW);
    store.finished(NOW);
    return store;
  };
  it('is on the shelf, to be opened and thrown away like any other', () => {
    expect(shop().shopState(NOW).works.map((w) => [w.title, !!w.hushed])).toEqual([['头晕的事', true], ['市集海报', false]]);
    expect(shop().finishedWorks()).toHaveLength(2);
  });
  it('is not in what the staff know, nor told to them for the next work', () => {
    const store = shop();
    expect(store.remembered().map((r) => r.a)).toEqual(['薄荷绿']);
    expect(store.promptNotes('别的')).toContain('薄荷绿');
    expect(store.promptNotes('别的')).not.toContain('两个礼拜');
    expect(store.recallForCommission('别的').vars.lastChoice).toBe('薄荷绿');
    expect(store.recentWorks().map((w) => w.title)).toEqual(['市集海报']);
    expect(store.recallOnOpen()).toEqual({ flags: [], vars: {} });
  });
  it('is not in the talk of the town, its paper or its days', () => {
    const store = shop();
    const state = store.shopState(NOW);
    expect(JSON.stringify(state.recall)).not.toContain('头晕');
    expect(JSON.stringify(state.recall)).toContain('市集海报');
    expect(issue('2026-12-28', '2026-12-01', { works: state.works, record: [], concerts: false }).works.map((w) => w.title)).toEqual(['市集海报']);
    expect(JSON.stringify(shopTimeline(store.get(), NOW))).not.toContain('头晕');
  });
  it('is not named in the book of the staff, nor when the town grows up again before one\'s eyes', () => {
    expect(readFileSync('app/renderer/ui/crewbook.ts', 'utf8')).toContain('w.id === memo.id && !w.hushed');
    expect(readFileSync('app/renderer/ui/lookback.ts', 'utf8')).toContain('w.hushed ? strings.ui.health.lookback : w.title');
  });
  it('on a phone: the numbers of the day are neither told nor answered until that phone is let', () => {
    const desk = { ...emptyDesk(), gauges: [{ id: 'g1', name: '血压', unit: '', two: true, marks: [] }] } as unknown as ReturnType<typeof emptyDesk>;
    expect(forAfar(desk).gauges).toEqual([]);
    expect(forAfar(desk, false, true).gauges).toHaveLength(1);
  });
});
