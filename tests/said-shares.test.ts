import { expect, it } from 'vitest';
import { amountIn, wholeRecipe } from '../app/shared/recipes';
import { paidIn } from '../app/shared/split';

const who = ['我', '小王', '小李', '阿珍'];
const read = (line: string, names = who) => { const p = paidIn(line, names); return p && [names[p.by], p.sum / 100, p.what, p.for.map((i) => names[i]).join(' ')]; };

it('who did not eat does not pay, and who paid may be named at the end', () => {
  expect(read('阿珍买菜128，小李没吃')).toEqual(['阿珍', 128, '买菜', '我 小王 阿珍']);
  expect(read('晚饭320 小王付，阿珍不算')).toEqual(['小王', 320, '晚饭', '我 小王 小李']);
  expect(read('小王和小李的咖啡 58 我付')).toEqual(['我', 58, '咖啡', '小王 小李']);
  expect(read('晚饭小王付的320元')).toEqual(['小王', 320, '晚饭', '我 小王 小李 阿珍']);
  expect(read('小王付了晚饭 320')).toEqual(['小王', 320, '晚饭', '我 小王 小李 阿珍']);
});
it('a debt is nothing paid, and three shares are not laid on four', () => {
  expect(read('Tom owes me 20', ['Me', 'Tom', 'Amy'])).toBeNull();
  expect(read('小王欠我 20')).toBeNull();
  expect(read('机票我付2400，三个人分')).toBeNull();
  expect(read('机票我付2400，四个人分')).toEqual(['我', 2400, '机票', '我 小王 小李 阿珍']);
});
it('the time a dish takes is nothing to buy', () => {
  const r = wholeRecipe('Easy Dal\nPrep 10 mins | Cook 25 mins | Serves 4\n\n• 200g red lentils\n• 1 tsp turmeric\n\nStep 1\nRinse.\nStep 2\nSimmer.')!;
  expect(r.need).toEqual(['200g red lentils', '1 tsp turmeric']);
  expect(r.serves).toBe(4);
  const z = wholeRecipe('红烧肉的做法：\n准备时间：10分钟\n五花肉500克，老抽1勺。\n1.焯水。\n2.小火炖1小时。')!;
  expect([z.name, z.need]).toEqual(['红烧肉', ['五花肉500克', '老抽1勺']]);
  expect(amountIn('1 1/2 cups (205g) all-purpose flour')).toEqual({ name: 'all-purpose flour', much: '1 1/2 cups' });
});
