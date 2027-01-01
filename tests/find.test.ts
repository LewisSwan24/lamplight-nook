import { describe, expect, it } from 'vitest';
import { findThings, heardIn, type Findable } from '../app/shared/find';
import { LOCALES } from '../app/shared/i18n';
import { cardName } from '../app/shared/pages';
import { livesIn, PLACE_IDS } from '../app/shared/places';
import { kindLike } from '../app/shared/kindlike';

/** Somebody new in town says what they need, not what it is called here (docs/clinic.md). */
const toolsIn = (lang: 'zh-CN' | 'en'): Findable[] => {
  const also = LOCALES[lang].ui.finder.also as Record<string, string>;
  const ui = LOCALES[lang].ui as unknown as Record<string, { title?: string }>;
  return PLACE_IDS.flatMap(livesIn).map((id) => ({ id, kind: 'do', name: ui[id]?.title ?? cardName(id, id), also: also[id] }));
};
const first = (lang: 'zh-CN' | 'en', line: string) => findThings(toolsIn(lang), line)[0]?.id;

describe('what a newcomer says', () => {
  it.each([['房租要付了', 'dues'], ['要交房租', 'dues'], ['帮我写作业', 'homework'], ['明天要交的作业', 'homework']])('%s goes to %s', (line, id) => expect(first('zh-CN', line)).toBe(id));
  it.each([['my rent is due', 'dues'], ['rent', 'dues'], ['help with my homework', 'homework'], ['homework', 'homework'], ['exam next week', 'decks'], ['what did I spend this month', 'purse']])('%s goes to %s', (line, id) => expect(first('en', line)).toBe(id));
  it.each(['我咳嗽', '咳嗽三天了', '嗓子疼', '我头疼', 'my cough', 'I have a cough', 'sore throat', 'my head hurts'])('%s is a question for the clinic', (line) => expect(kindLike(line)).toBe('health'));

  it('takes an English word from its start, and letters left out within one word', () => {
    const things: Findable[] = [{ id: 'a', kind: 'do', name: 'Cut out', also: 'transparent' }, { id: 'b', kind: 'place', name: 'the counting house' }, { id: 'c', kind: 'do', name: 'Letters', also: 'mail' }];
    expect(findThings(things, 'rent')).toEqual([]);
    expect(findThings(things, 'cough')).toEqual([]);
    expect(findThings(things, 'cntng').map((t) => t.id)).toEqual(['b']);
  });

  it('keeps quiet on a slip where the word is one that many go by', () => {
    const many: Findable[] = ['a', 'b', 'c'].map((id) => ({ id, kind: 'do', name: id, also: '照片' }));
    expect(heardIn(many, '拍照片', 1, 2)).toEqual([]);
    expect(heardIn(toolsIn('zh-CN'), '房租要付了', 1, 2)[0].id).toBe('dues');
    expect(heardIn(toolsIn('zh-CN'), '写一首关于海的诗', 1, 2)).toEqual([]);
  });
});
