import { expect, it } from 'vitest';
import { cardsFrom } from '../app/shared/decks';
import { questionsIn } from '../app/shared/survey';
import { fixTable } from '../app/shared/tablefix';
import { listedPeople } from '../app/shared/vcard';

const asked = (text: string) => questionsIn(text).qs.map((q) => [q.text, q.kind, q.options.join('|')]);

it('boxes to tick on one line are each a choice', () => {
  expect(asked('1. 您喜欢哪些福利（多选）\n□ 下午茶 □ 体检 □ 旅游\n2. 性别：□男 □女\n3. 您的建议：____')).toEqual([
    ['您喜欢哪些福利', 'some', '下午茶|体检|旅游'], ['性别', 'one', '男|女'], ['您的建议', 'words', '']]);
  expect(asked('1. Which day suits you?\n○ Sat ○ Sun\n2. Tick all that apply\n[ ] Tea [ ] Coffee')).toEqual([
    ['Which day suits you?', 'one', 'Sat|Sun'], ['Tick all that apply', 'some', 'Tea|Coffee']]);
});
it('a mark out of ten is a number, and one out of five a score', () => {
  expect(asked('1. How likely are you to come again? (1-10)\n2. 请打分（0到10分）\n3. Rate the food (1-5)').map((q) => q[1])).toEqual(['number', 'number', 'score']);
});
it('a first and a last name in columns of their own are one name', () => {
  expect(listedPeople('First Name,Last Name,Birthday\nAnna,Smith,1990-03-05\nBob,Lee,')).toEqual([{ name: 'Anna Smith', born: '03-05' }, { name: 'Bob Lee' }]);
  expect(listedPeople('Last Name\tFirst Name\tPhone\nSmith\tAnna\t020 7946 0000')).toMatchObject([{ name: 'Anna Smith' }]);
  expect(listedPeople('姓\t名\t生日\n王\t小明\t1990/3/5')).toEqual([{ name: '王小明', born: '03-05' }]);
});
it('a word list may have the Chinese in front, and Anki\'s own marks are no words', () => {
  expect(cardsFrom('苹果 apple\n香蕉 banana').cards).toEqual([{ q: '苹果', a: 'apple' }, { q: '香蕉', a: 'banana' }]);
  expect(cardsFrom('#separator:tab\n#html:true\nfoo\tbar<br>baz &amp; <b>qux</b>\nx\ta < b').cards).toEqual([{ q: 'foo', a: 'bar baz & qux' }, { q: 'x', a: 'a < b' }]);
});
it('a total adds up what is money or a count, not the numbers of the rows, the telephones or the postcodes', () => {
  const sum = (...t: string[][]) => fixTable(t, 'sum', { sum: '合计' }).at(-1);
  expect(sum(['序号', '姓名', '电话', '金额'], ['1', '王', '138 0000 0001', '10'], ['2', '李', '139 0000 0002', '20.5'])).toEqual(['合计', '', '', '30.5']);
  expect(sum(['No.', 'Name', 'Postcode', 'Paid'], ['1', 'Ann', '3000', '1,200'], ['2', 'Bob', '3121', '800'])).toEqual(['合计', '', '', '2000']);
  expect(sum(['item', 'n'], ['a', '1'], ['b', '2'], ['c', '3'])).toEqual(['合计', '6']);
});
