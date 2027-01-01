// Every tool of the shop, opened in the smallest usual window with a desk that has been in use for a while: nothing runs off the
// paper or the window, nothing says "undefined", and what is under "More" on the works shelf is there. Used by the `tools` scenario.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { freshHome, launch, onboarded, sleep, ROOT } from './shop.mjs';

/** Tools that leave the cards: they walk, play or take a picture. */
const NO_CARD = ['cover', 'stroll', 'street', 'lookback', 'screenshot', 'sound', 'dayPrint'];
const toolIds = () => [...new Set([...readFileSync(join(ROOT, 'app/renderer/main.ts'), 'utf8').matchAll(/\bact\('([A-Za-z]+)'/g)].map((m) => m[1]))].filter((id) => !NO_CARD.includes(id));
/** Those with a row of tabs, read off the table itself. */
const tabbed = new Set([...(/PAGES[^=]*= \{([\s\S]*?)\n\};/.exec(readFileSync(join(ROOT, 'app/shared/pages.ts'), 'utf8'))?.[1] ?? '').matchAll(/(\w+): \[([^\]]*)\]/g)].flatMap((m) => [m[1], ...[...m[2].matchAll(/'(\w+)'/g)].map((x) => x[1])]));
const hosts = new Set([...(/PAGES[^=]*= \{([\s\S]*?)\n\};/.exec(readFileSync(join(ROOT, 'app/shared/pages.ts'), 'utf8'))?.[1] ?? '').matchAll(/(\w+): \[/g)].map((m) => m[1]));
const day = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** What a few months leave on a desk. */
function used(lang) {
  const t = (zh, en) => (lang === 'en' ? en : zh);
  const buy = [[t('午饭', 'Lunch'), 3500, 'eatout'], [t('打车', 'Taxi'), 4850, 'travel'], [t('买菜', 'Groceries'), 12640, 'food'], [t('房租', 'Rent'), 320000, 'home'], [t('工资', 'Pay'), 1200000, 'pay']];
  return [
    { do: 'addNote', text: t('修窗户，要问清楚多少钱、多久能来，最好下午，家里有人', 'Fix the window: ask what it costs and when they can come, best in the afternoon'), color: 1 },
    { do: 'addNote', text: t('交房租', 'Pay the rent'), due: day(3), every: 'month' },
    ...Array.from({ length: 9 }, (_, i) => ({ do: 'addNote', text: t(`要办的第 ${i + 1} 件小事`, `Small thing number ${i + 1}`), color: i % 4 })),
    { do: 'writeDay', day: day(0), words: t('今天很安静，读了半本书。', 'A quiet day. Read half a book.') },
    { do: 'addDeck', name: t('英语单词', 'French words'), text: Array.from({ length: 24 }, (_, i) => t(`apple${i},苹果${i}`, `pomme${i},apple${i}`)).join('\n') },
    { do: 'keepLines', lines: [0, -1, -4, -28, -33, -61].flatMap((d) => buy.map(([note, sum, kind]) => ({ day: day(d), sum: sum - d * 10, kind, note }))) },
    { do: 'purseMost', key: 'all', sum: 800000 },
    { do: 'addBook', title: t('三体', 'Dune'), by: t('刘慈欣', 'Frank Herbert'), state: 'now' },
    ...[0, 1, 2, 3].flatMap((d) => [0, 1, 2].map((meal) => ({ do: 'setMeal', day: day(d), meal, words: [t('粥', 'Porridge'), t('番茄炒蛋', 'Tomato and eggs'), t('面条', 'Noodles')][meal] }))),
    { do: 'keepRecipe', recipe: { name: t('番茄炒蛋', 'Tomato and eggs'), need: [t('番茄 3 个', '3 tomatoes'), t('鸡蛋 4 个', '4 eggs')], how: t('小火炖 1 小时 20 分钟，再焖二十分钟。', 'Simmer for 1 hour 20 minutes, then rest for 20 minutes.'), serves: 2 } },
    { do: 'split', who: t('小王,小李,小张', 'Ann,Ben,Cat').split(','), paid: [{ by: 0, sum: 30000, what: t('晚饭', 'Dinner'), for: [0, 1, 2] }] },
    { do: 'keepThing', thing: { name: t('护照', 'Passport'), place: t('书桌第二个抽屉', 'Second drawer of the desk') } },
    { do: 'addChore', name: t('浇花', 'Water the plants'), every: 3 },
    { do: 'planDay', day: day(0), blocks: [{ at: '09:00', to: '10:30', text: t('写报告', 'Write the report') }, { at: '14:00', to: '15:00', text: t('开会', 'Meeting') }] },
    { do: 'setWeekly', list: [{ days: [0, 2], at: '10:00', to: '11:30', text: t('英语课', 'French class') }] },
    { do: 'addAim', name: t('买相机', 'A camera'), unit: t('元', 'dollars'), goal: 300000, by: day(120) },
    { do: 'keepPerson', name: t('妈妈', 'Mum'), born: day(5).slice(5), every: 7, note: t('喜欢百合', 'Likes lilies') },
    { do: 'addHabit', name: t('读书', 'Read'), on: [0, 1, 2, 3, 4, 5, 6], at: '21:00' },
    { do: 'addCount', name: t('考试', 'Exam'), day: day(20) },
    { do: 'keepDue', due: { text: t('房租', 'Rent'), day: day(2), every: 'month', sum: 320000, before: 3 } },
    { do: 'keepMarks', book: { name: t('三年二班', 'Year 3B'), full: 100, who: Array.from({ length: 30 }, (_, i) => t(`学生${i + 1}`, `Pupil ${i + 1}`)), tests: [t('期中', 'Midterm'), t('期末', 'Final')].map((name, k) => ({ name, got: Array.from({ length: 30 }, (_, i) => (i % 11 === 3 ? null : 55 + ((i * 7 + k * 13) % 46))) })) } },
    { do: 'keepPill', pill: { name: t('维生素 D', 'Vitamin D'), dose: t('1 粒，饭后', '1 capsule, after food'), at: ['08:00'], each: 1, left: 5, taken: [] } },
    { do: 'keepPill', pill: { name: t('按盒子上写的药名', 'A name as on the box'), who: t('奶奶', 'Grandma'), dose: t('半片', 'half a tablet'), at: ['08:00', '13:00', '19:00'], each: 0.5, left: 40, until: day(20), taken: [] } },
    { do: 'addHomework', items: [{ subject: t('语文', 'Reading'), text: t('背诵第 3 课', '20 minutes'), due: day(1) }, { subject: t('数学', 'Maths'), text: t('练习册 P12-13，写完家长签字', 'Page 12, questions 1 to 8, signed by a parent'), due: day(1) }, { text: t('带跳绳', 'Bring a skipping rope'), due: day(1), bring: true }] },
    { do: 'keepReceipt', receipt: { quote: true, no: '20261229-01', day: day(0), to: t('王姐', 'Mrs Wang'), lines: [{ what: t('生日蛋糕', 'Birthday cake'), n: 1, unit: t('个', ''), each: 16800 }, { what: t('曲奇', 'Cookies'), n: 2, unit: t('盒', 'boxes'), each: 2800 }], paid: 5000 } },
    { do: 'addWork', work: { who: t('王总', 'Ann'), what: t('改海报', 'Poster'), day: day(0), minutes: 150 } },
    { do: 'workRate', who: t('王总', 'Ann'), rate: 12000 },
    { do: 'payHours', who: t('小明妈妈', 'Sam’s mother'), minutes: 600 },
    { do: 'saveRoute', name: t('早上', 'Morning'), stops: ['dayPlan', 'habits', 'homework', 'buying'] },
    { do: 'beginWork', who: t('李姐', 'Ben'), what: t('录音', 'Recording') },
    { do: 'keepApplied', applied: { where: t('河边书店', 'Riverside Books'), post: t('店员', 'Shop assistant'), day: day(-20), stage: 'sent' } },
    { do: 'keepApplied', applied: { where: t('钟楼印刷', 'Clocktower Press'), post: t('排版', 'Typesetter'), day: day(-6), stage: 'talk', next: { day: day(1), at: '14:00' } } },
    { do: 'keepVisit', visit: { who: t('奶奶', 'Grandma'), day: day(-10), where: t('市一院 心内科', 'City Hospital'), why: t('头晕', 'Dizzy spells'), said: t('少吃盐\n一个月后再来', 'Less salt\nCome back in a month'), next: { day: day(1), at: '09:00', bring: t('病历本', 'the record book') } } },
    { do: 'keepStock', stock: { name: t('曲奇', 'cookies'), n: 4, unit: t('盒', ''), least: 6, moves: [] } },
    { do: 'keepStock', stock: { name: t('牛皮纸包装盒', 'Brown paper gift boxes'), n: 120, unit: t('个', ''), least: 20, pack: 50, moves: [] } },
    { do: 'keepBooking', booking: { who: t('王姐', 'Mrs Lee'), what: t('生日蛋糕 1 个、曲奇 2 盒', '1 birthday cake, 24 cookies'), day: day(1), at: '15:00', sum: 28800, paid: 10000, note: '138 0000 0000' } },
    { do: 'keepBooking', booking: { who: t('陈老师', 'Mr Reed'), what: t('曲奇 3 盒', '12 cookies'), day: day(1), sum: 9600 } },
    { do: 'keepBooking', booking: { who: t('小林', 'Ann'), what: t('花束 1 束', '1 bunch of flowers'), day: day(-2) } },
    { do: 'addGauge', name: t('体重', 'Weight'), unit: 'kg', mark: { day: day(-6), v: 66 } },
    { do: 'addBuy', texts: t('牛奶 2 盒,鸡蛋,牙膏,苹果 3 斤', '2 cartons of milk,Eggs,Toothpaste,6 apples').split(',') },
  ];
}

/** What is wrong with the card on top, to the eye. */
const faults = (page) => page.evaluate(() => {
  const card = [...document.querySelectorAll('.card, .dialog')].at(-1);
  if (!card) return ['no card'];
  const bad = [];
  const odd = /undefined|\[object|\bNaN\b|\{\w+\}|Infinity/.exec(card.innerText);
  if (odd) bad.push(`says ${odd[0]}`);
  const box = card.getBoundingClientRect();
  if (box.right > innerWidth + 1 || box.bottom > innerHeight + 1 || box.top < -1) bad.push('off the window');
  for (const x of card.querySelectorAll('*')) {
    const b = x.getBoundingClientRect();
    // What a closed "also here" holds is measured too, and is not seen.
    if (!b.width || !b.height || !x.checkVisibility() || getComputedStyle(x).position === 'fixed') continue;
    let cut = false;
    for (let p = x.parentElement; p && p !== card && !cut; p = p.parentElement) cut = getComputedStyle(p).overflowY !== 'visible' || getComputedStyle(p).overflowX !== 'visible';
    if (!cut && (b.bottom > box.bottom + 1 || b.right > box.right + 1 || b.left < box.left - 1)) bad.push(`past the paper: ${x.tagName.toLowerCase()} "${(x.innerText ?? '').slice(0, 20)}"`);
  }
  return [...new Set(bad)].slice(0, 3);
});

/** One line for each fault; none when every card is whole. */
export async function toolCards(lang, out) {
  const problems = [];
  const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), size: [1280, 720] });
  const { page } = shop;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const change = (c) => page.evaluate((x) => window.lamplight.changeDesk(x), c);
  try {
    for (const c of used(lang)) if (!(await change(c))) problems.push(`the desk refused ${c.do}`);
    // A table shelved as it is, so the shelf has a work: every word under "More" must come.
    await shop.pickFiles([join(ROOT, 'tests', 'fixtures', 'office', 'sample.xlsx')]);
    await page.evaluate(() => window.lamplight.shelveFiles());
    for (const id of toolIds()) {
      errors.length = 0;
      for (let k = 0; k < 6 && await page.evaluate(() => !!document.querySelector('.card, .backdrop')); k++) { await page.keyboard.press('Escape'); await sleep(120); }
      await change({ do: 'pinTool', id });
      await page.keyboard.press('Alt+Digit1');
      await page.waitForSelector('.card', { timeout: 4000 }).catch(() => {});
      await sleep(350);
      await change({ do: 'pinTool', id });
      if (id === 'shelf') {
        await page.locator('.shelf-card .work-more').first().click();
        if (!(await page.locator('.shelf-card .work-rest .work-hold').isVisible())) problems.push('shelf: nothing under "More"');
      }
      const bad = [...await faults(page), ...errors];
      // A tool that is a page of a card (plan-2.1.md D45): every page has its tab here, and each tab opens its page.
      const pages = await page.evaluate(() => [...document.querySelectorAll('.page-tabs .page-tab')].map((b) => b.dataset.page));
      if (tabbed.has(id) !== pages.length > 0 || (pages.length && (await page.locator('.page-tabs [aria-pressed=true]').getAttribute('data-page')) !== id)) bad.push(`its tabs: ${pages.join(', ') || 'none'}`);
      if (pages[0] === id) for (const to of pages.slice(1).filter((x) => !NO_CARD.includes(x))) {
        await page.locator(`.page-tabs [data-page='${to}']`).click();
        await page.waitForSelector(`.page-tabs [data-page='${to}'][aria-pressed=true]`, { timeout: 4000 }).catch(() => bad.push(`the tab ${to} does not open`));
        await page.locator(`.page-tabs [data-page='${id}']`).click();
        await page.waitForSelector(`.page-tabs [data-page='${id}'][aria-pressed=true]`, { timeout: 4000 }).catch(() => bad.push(`no way back from ${to}`));
      }
      if (bad.length) { problems.push(`${id}: ${bad.join('; ')}`); await shop.shot(join(out, `tools-${id}.png`)); }
    }
    // The list itself: a page of a card is on none of its leaves, the last one included, which takes in what is named nowhere.
    for (let k = 0; k < 6 && await page.evaluate(() => !!document.querySelector('.card, .backdrop')); k++) { await page.keyboard.press('Escape'); await sleep(120); }
    await page.keyboard.press('h');
    await page.waitForSelector('.all-card');
    const inside = [...tabbed].filter((id) => !hosts.has(id));
    for (const group of await page.locator('.all-card [data-group]:not([data-group=mine])').all()) {
      await group.click();
      const twice = await page.evaluate((ids) => ids.filter((id) => document.querySelector(`.all-things [data-pin='${id}']`)), inside);
      if (twice.length) problems.push(`the list, ${await group.innerText()}: ${twice.join(', ')} stand there as well as in their cards`);
    }
  } finally {
    await shop.close();
  }
  return problems;
}
