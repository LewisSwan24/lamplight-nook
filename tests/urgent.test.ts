import { describe, expect, it } from 'vitest';
import { numbersFor, urgent } from '../app/shared/urgent';

/** Words that cannot wait for an answer on paper: help is named at once, and nothing is acted out (docs/clinic.md). */
describe('what cannot wait', () => {
  it.each([
    '胸口痛', '我胸口疼得厉害，怎么办', '爸爸突然胸痛，左胳膊发麻', '胸口像压着一块石头，喘不上气', '喘不过气来了', '孩子呼吸困难', '奶奶说不出话，半边身子动不了', '嘴歪了，一只手抬不起来', '我妈好像中风了', '他晕倒了叫不醒', '没有呼吸了', '一直流血止不住', '吃了整瓶安眠药', '写论文的时候我胸口痛', '帮我写周报，我胸口痛得厉害',
    'chest pain', 'I have a tight chest and pain down my left arm', 'my dad can’t breathe', "I can't catch my breath", 'trouble breathing since this morning', 'her face is drooping and her speech is slurred', 'I think mum is having a stroke', 'he passed out and won’t wake up', 'she is not breathing', 'the bleeding won’t stop', 'he took a whole bottle of pills', 'I think I’m having a heart attack', 'my essay is late and I have chest pain',
  ])('%s: the body', (words) => expect(urgent(words)).toBe('body'));
  it.each([
    '我不想活了', '想自杀', '活着没意思，想结束这一切', '我想伤害自己', '我总想割腕', '想从楼上跳下去', '他说他不想活了', '论文写不完，我不想活了',
    'I want to die', 'I want to kill myself', 'thinking about suicide', 'I keep wanting to hurt myself', 'I want to end my life', 'I don’t want to be here anymore', 'my friend says she wants to end it all', 'my thesis failed and I want to die',
  ])('%s: somebody in danger from themselves', (words) => expect(urgent(words)).toBe('self'));
  it.each([
    '血压有点高，平时要注意什么', '膝盖疼了三个月，去看医生前想准备几个问题', '中风险的理财产品怎么选', '画一张海报，心中风景', '想死你了，写张贺卡给奶奶', '笑死我了，把这段写进文章', '最近忙得喘不过气，帮我排一下这周', '写一篇介绍怎么预防中风的科普文章', '小说里的主角胸口痛，帮我改这一段', '做一份急救知识的海报，包括中风和胸痛', '论文题目是青少年自杀预防的研究综述', '累死了，帮我写周报', '自杀式袭击的新闻整理成时间线', '他在比赛里杀死了比分', '帮我写一篇预防中风的文章', '给奶奶做一份预防中风的海报', '我在写一篇关于胸痛的论文', '感动得说不出话，写封感谢信', '买一瓶感冒药要多少钱',
    'my knee has hurt for three months', 'set the stroke width to 2', 'a poster for the breaststroke final', 'a chest of drawers for sale, painful price', 'I’m dying to see the result', 'this deadline is killing me', 'write an article about how to prevent a stroke', 'a leaflet on the signs of a heart attack', 'my character has chest pain in chapter three', 'a literature review on suicide prevention', 'I nearly died laughing', 'a breathtaking view', 'no time to breathe this week, plan my days', 'I am writing a paper on suicide', 'I need a poster about heart attack signs', 'I passed out flyers all day, log my hours',
  ])('%s: goes on as ever', (words) => expect(urgent(words)).toBeNull());
});

describe('the number to call', () => {
  it('is given where the region of the computer and its clock agree', () => {
    expect(numbersFor('CN', 'Asia/Shanghai')).toMatchObject({ call: '120' });
    expect(numbersFor('AU', 'Australia/Brisbane')).toMatchObject({ call: '000' });
    expect(numbersFor('us', 'America/New_York')).toMatchObject({ call: '911' });
    expect(numbersFor('GB', 'Europe/London')).toMatchObject({ call: '999' });
  });
  it('is not guessed: unknown, or the two say different places', () => {
    for (const [r, z] of [['', 'Asia/Shanghai'], ['CN', 'Australia/Brisbane'], ['ZZ', 'Asia/Shanghai'], ['US', 'Europe/London'], [undefined, undefined], ['CN', 'UTC']] as const) expect(numbersFor(r, z)).toBeNull();
  });
});
