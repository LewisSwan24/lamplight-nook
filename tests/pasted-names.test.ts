import { expect, it } from 'vitest';
import { peopleIn } from '../app/shared/namelists';

const names = (text: string) => peopleIn(text, 99);

it('a sign-up copied out of a group chat is the people who signed up', () => {
  expect(names('#接龙\n元旦聚餐报名，几个人来写一下\n例 小明 2人\n\n1. 王小明妈妈 3人\n2. 李雷爸爸  2人\n3. 韩梅梅👩 1\n4. 张三+1')).toEqual(['王小明妈妈', '李雷爸爸', '韩梅梅', '张三']);
  expect(names('#Group Note\nParty sign-up\n1. Amy Lee 2\n2. Bob + 1 kid\n3. Priya 😊')).toEqual(['Amy Lee', 'Bob', 'Priya']);
});
it('messages copied out of a chat are the people who wrote them, each once', () => {
  expect(names('张老师 2026/12/27 19:20:11\n收到\n\n王小明妈妈 2026/12/27 19:21:02\n收到[OK]\n\n张老师 2026/12/27 19:22:00\n谢谢')).toEqual(['张老师', '王小明妈妈']);
  expect(names('Amy  7:20 PM\nI can come\nBob  7:21 PM\nme too')).toEqual(['Amy', 'Bob']);
});
it('surname first, as a school writes it, is one person', () => {
  expect(names('Smith, John\nO’Brien, Mary-Kate\nvan der Berg, Tom')).toEqual(['John Smith', 'Mary-Kate O’Brien', 'Tom van der Berg']);
  expect(names('Surname,First name\nSmith,John\nPatel,Priya')).toEqual(['John Smith', 'Priya Patel']);
  // Names with commas between them stay as many people.
  expect(names('Amy, Bob\nCleo, Dan')).toEqual(['Amy', 'Bob', 'Cleo', 'Dan']);
  expect(names('Amy, Bob, Cleo')).toEqual(['Amy', 'Bob', 'Cleo']);
});
it('people an email went to are called by their names', () => {
  expect(names('Jane Doe <jane@example.com>; Bob Li <bob@example.com>, "Smith, Al" <al@example.com>')).toEqual(['Jane Doe', 'Bob Li', 'Al Smith']);
  expect(names('jane@example.com\nbob@example.com')).toEqual(['jane@example.com', 'bob@example.com']);
});
it('a number written against the name, a sex, a bullet and the title of the list are not names', () => {
  expect(names('1王小明\n2李雷\n3韩梅梅')).toEqual(['王小明', '李雷', '韩梅梅']);
  expect(names('20260101王小明\n20260102李雷')).toEqual(['王小明', '李雷']);
  expect(names('韩梅梅 女\n李雷 男')).toEqual(['韩梅梅', '李雷']);
  expect(names('• Amy\n– Bob\n● Cleo\n① Dan')).toEqual(['Amy', 'Bob', 'Cleo', 'Dan']);
  expect(names('三年二班名单\n王小明\n李雷')).toEqual(['王小明', '李雷']);
  expect(names('Class 3B:\nAmy\nBob')).toEqual(['Amy', 'Bob']);
  // One thing with a number of its own is left as it is.
  expect(names('3号桌\n小王')).toEqual(['3号桌', '小王']);
});
