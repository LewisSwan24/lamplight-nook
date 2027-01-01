/** The user's own recipes (plan-2.1.md K145), under `desk.recipes`. Pure. */
export type Recipe = { /** y<time> */ id: string; name: string; /** What goes in, a line each. */ need: string[]; how: string; /** For how many. */ serves?: number };
export const RECIPES_MAX = 300;
export const RECIPE_NAME = 40;
export const NEED_CHARS = 60;
export const NEED_MAX = 40;
export const HOW_CHARS = 4000;
const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
export function readRecipe(v: unknown): Recipe | null {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Recipe>;
  const name = text(r.name, RECIPE_NAME);
  if (!name || !/^y\d{1,16}$/.test(String(r.id))) return null;
  return { id: r.id!, name, need: (Array.isArray(r.need) ? r.need : []).map((n) => text(n, NEED_CHARS)).filter(Boolean).slice(0, NEED_MAX), how: text(r.how, HOW_CHARS), ...(Number.isInteger(r.serves) && r.serves! > 0 && r.serves! < 100 ? { serves: r.serves } : {}) };
}
export const readRecipes = (v: unknown): Recipe[] => (Array.isArray(v) ? v : []).flatMap((x) => readRecipe(x) ?? []).slice(0, RECIPES_MAX);

/** The dishes of one meal (plan-2.1.md K429): the whole of it when that is a recipe, or what stands between commas and plus signs. */
export function dishesIn(recipes: readonly Recipe[], meal: string): string[] {
  const is = (n: string) => recipes.some((r) => r.name.toLocaleLowerCase() === n.toLocaleLowerCase());
  const whole = meal.trim();
  if (!whole || is(whole)) return whole ? [whole] : [];
  const some = whole.split(/\s*[,\uFF0C\u3001;\uFF1B+/\u548C]\s*|\s+and\s+/i).map((p) => p.trim()).filter(Boolean);
  if (some.some(is)) return some;
  // "\u756A\u8304\u7092\u86CB \u7C73\u996D": spaces part the dishes only where one of them is known.
  const words = whole.split(/\s+/);
  return words.some(is) ? words : [whole];
}
/** 3 \u4E2A and 2 \u4E2A are 5 \u4E2A; what is measured in another way stays beside it. */
export function added(much: readonly string[]): string {
  const by = new Map<string, number>();
  const other: string[] = [];
  for (const m of much) { const p = /^(\d+(?:\.\d+)?)\s*([^\d]*)$/.exec(m.trim()); if (p) by.set(p[2].trim(), (by.get(p[2].trim()) ?? 0) + Number(p[1])); else other.push(m); }
  return [...[...by].map(([unit, n]) => [String(Math.round(n * 100) / 100), unit].filter(Boolean).join(' ')), ...other].join(' + ');
}
const MANY = '(\\d+(?:\\.\\d+)?(?:\\s+\\d\\/\\d)?\\s?[½¼¾⅓⅔]?|\\d\\/\\d|[½¼¾⅓⅔]|[一二两三四五六七八九十]{1,3}|半|\\b(?:an?|one|two|three|four|five|six|eight|ten|twelve|fifteen|twenty|thirty|forty(?:[ -]five)?)(?=\\s))';
const HOUR_WORDS = '个半小时|个半钟头|个?小时|个?钟头|hours?\\b|hrs?\\b|h(?![a-z])';
const MINUTE_WORDS = '分钟|(?<=\\d\\s?)分(?![之成量别开])|minutes?\\b|mins?\\b';
const TIMES = new RegExp('(?<![\\d./第])' + MANY + '(?:\\s*(?:-|~|\\u2013|到|至|to|or|或)\\s*' + MANY + ')?\\s*(?:(' + HOUR_WORDS + ')(?:\\s*(?:零|又|and|,)?\\s*' + MANY + '\\s*(?:' + MINUTE_WORDS + '))?|(' + MINUTE_WORDS + '))|\\bhalf an hour\\b', 'gi');
/** The times told in how a dish is made, each with where it stands: of "5 to 10 minutes" the first, so as to look in early; "1 小时 20 分钟" is one time (plan-2.1.md K487). */
export function timesIn(how: string): { at: number; end: number; minutes: number }[] {
  return [...how.matchAll(TIMES)].flatMap((m) => {
    const minutes = !m[1] ? 30 : Math.round((amountOf(m[1].trim()) * (m[3] ? 60 : 1) + (/半/.test(m[3] ?? '') ? 30 : 0) + (m[4] ? amountOf(m[4].trim()) : 0)) * 10) / 10;
    return minutes > 0 && minutes <= 1440 ? [{ at: m.index, end: m.index + m[0].trimEnd().length, minutes }] : [];
  });
}
const HAN = '一二三四五六七八九十';
const UNIT = '个|颗|粒|勺|大勺|小勺|汤匙|茶匙|片|根|瓣|斤|两|克|把|块|碗|杯|只|条|头|盒|包|袋|张|朵|棵|段|滴|撮|瓶|罐|听|串|节|束|扎|盘|匙|毫升|公斤|千克|升';
const SAID = new RegExp(`(${'[一二两三四五六七八九十半]'}{1,3})(?=\\s*(?:大|小)?(?:${UNIT}))`);
const FRACTIONS: Record<string, number> = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3 };
const TOLD_EN: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty-five': 45 };
/** 1/2, 1 1/2, ½, 1½, 三, 半 and 200 alike. */
function amountOf(s: string): number {
  const f = /^(?:(\d+)\s*)?([½¼¾⅓⅔])$/.exec(s);
  if (f) return Number(f[1] ?? 0) + FRACTIONS[f[2]];
  const over = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(s);
  if (over) return Number(over[1] ?? 0) + Number(over[2]) / Number(over[3]);
  if (/^\d/.test(s)) return Number(s);
  if (s === '半') return 0.5;
  const word = s.toLowerCase().replace(' ', '-');
  if (word in TOLD_EN) return TOLD_EN[word];
  const [tens, ones] = s.replace(/两/g, '二').includes('十') ? s.replace(/两/g, '二').split('十') : ['', s.replace(/两/g, '二')];
  const digit = (c: string) => HAN.indexOf(c) + 1;
  return (s.includes('十') ? (tens ? digit(tens) : 1) * 10 : 0) + (ones ? digit(ones) : 0);
}
const ENGLISH = 'kg|g|mg|ml|l|oz|lbs?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|cloves?|cans?|tins?|slices?|pinch(?:es)?|handfuls?|bunch(?:es)?|sticks?|pieces?|packs?|packets?|pints?|lit(?:re|er)s?|loaf|loaves|bottles?|bags?|box(?:es)?|jars?|cartons?|bars?|rolls?|tubs?|kilos?|pounds?|heads?|large|small|medium';
const SAID_EN: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, 'half a dozen': 6, 'a dozen': 12, dozen: 12 };
/** "two eggs", "a loaf of bread", "half a dozen eggs" with the number written as one; "a lemon" stays. */
const counted = (line: string): string => line.replace(new RegExp(`^(?:(half a dozen|(?:a )?dozen|two|three|four|five|six|seven|eight|nine|ten|twelve)(?=\\s+[a-z])|(an?|one)(?=\\s+(?:${ENGLISH})\\s+(?:of\\s+)?[a-z]))`, 'i'), (w) => String(SAID_EN[w.toLowerCase()]));
const FIGURE = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\s*[½¼¾⅓⅔]|\\d+(?:\\.\\d+)?(?:\\s*(?:[-–~到]|to\\b|or\\b)\\s*\\d+(?:\\.\\d+)?)?)';
const LEAD = new RegExp(`^(${FIGURE}(?=\\s*(?:(?:大|小)?(?:${UNIT})|(?:${ENGLISH})(?![a-z])|[\\u4e00-\\u9fff]))|[一二两三四五六七八九十半]{1,3}(?=\\s*(?:大|小)?(?:${UNIT})))\\s*((?:大|小)?(?:${UNIT})|(?:${ENGLISH})(?![a-z])|)\\s*的?\\s*([\\u4e00-\\u9fff].*)$`, 'i');
/** "鸡蛋 3 个", "鸡蛋三个", "flour 200 g" and "200 g of flour": what it is, and how much of it. */
export function amountIn(written: string): { name: string; much: string } {
  // "200g/7oz butter" says one amount twice, "1 (400g) can" says how large the can is, and the juice of a lemon is a lemon to buy.
  const line = counted(written.replace(/^(\d+(?:\.\d+)?\s*(?:kg|g|ml|l))\s*\/\s*[\d½¼¾⅓⅔ ./]+\s*(?:fl\.? ?oz|oz|lbs?|pints?|cups?)\b\.?/i, '$1').replace(/^(\d+)\s*[(（][^()（）]*[)）]\s*(?=[a-z])/i, '$1 ').replace(/^([\d½¼¾⅓⅔ ./]+(?:cups?|tbsps?|tsps?|cans?|tins?|packs?|packets?|sticks?|jars?))\s*[(（][^()（）]*[)）]\s*(?=[a-z])/i, '$1 ').replace(/^(?:(?:juice|zest|rind)(?: and )?)+ of (?=[\d½a-z])/i, ''));
  const by = /^(.*[^\s\d].*?)\s*[x×]\s*(\d+)$/i.exec(line);
  if (by) return { name: by[1].trim(), much: by[2] };
  // "半勺盐", "两个鸡蛋", "300ml 牛奶": the amount stands in front (plan-2.1.md K532); "三文鱼" and "五花肉" have none.
  const lead = LEAD.exec(line);
  if (lead) return { name: lead[3].trim(), much: `${/^[\d½¼¾⅓⅔]/.test(lead[1]) ? lead[1].trim() : amountOf(lead[1])} ${lead[2]}`.trim() };
  const first = new RegExp(`^(${FIGURE}\\s*(?:(?:${ENGLISH})\\b\\.?)?)\\s*(?:of\\s+)?([a-z].*)$`, 'i').exec(line);
  if (first) return { name: first[2].trim(), much: first[1].trim() };
  const cut = /^(.*?)\s*([\d½¼¾⅓⅔].*)$/.exec(line);
  if (cut?.[1].trim()) return { name: cut[1].trim(), much: cut[2].trim() };
  const said = SAID.exec(line);
  if (said && said.index > 0) return { name: line.slice(0, said.index).trim(), much: `${amountOf(said[1])}${line.slice(said.index + said[1].length)}` };
  const some = /^(.+?)\s*(?:适量|少许|若干|to taste)$/i.exec(line);
  return { name: (some?.[1] ?? line).replace(/[,，]$/, '').trim(), much: '' };
}
/** What has to be bought for these meals: the lines of every recipe named, the same thing once with its amounts one after the other. */
export function shopping(recipes: readonly Recipe[], meals: readonly string[]): { list: string[]; without: string[] } {
  const by = new Map(recipes.map((r) => [r.name.toLocaleLowerCase(), r]));
  const things = new Map<string, { name: string; much: string[] }>();
  const without: string[] = [];
  for (const meal of meals.flatMap((m) => dishesIn(recipes, m))) {
    const r = by.get(meal.toLocaleLowerCase());
    if (!r) { if (!without.includes(meal)) without.push(meal); continue; }
    for (const line of r.need) {
      // "\u9E21\u86CB 3 \u4E2A", "flour 200 g": the amount begins at the first number.
      const { name, much } = amountIn(line);
      // An egg and two eggs are one thing to buy; the longer word is the one shown.
      const key = name.toLocaleLowerCase().replace(/(?<=(?:o|ch|sh))es$|(?<=[a-z]{2}(?<!s))s$/, '');
      const got = things.get(key) ?? { name, much: [] };
      if (name.length > got.name.length) got.name = name;
      if (much) got.much.push(much.replace(/\d+\s+\d+\/\d+|\d+\/\d+|\d*[½¼¾⅓⅔]/, (f) => String(Math.round(amountOf(f) * 100) / 100)));
      things.set(key, got);
    }
  }
  return { list: [...things.values()].map((t) => [t.name, added(t.much)].filter(Boolean).join(' ')), without };
}
/** A line with its numbers for so many people instead of so many; one without a number stays. */
export const scaled = (line: string, by: number) => (by === 1 ? line : line.replace(new RegExp(`\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d*[½¼¾⅓⅔]|\\d+(?:\\.\\d+)?(?![\\d.]*%)|${SAID.source}`, 'g'), (n) => String(Math.round(amountOf(n) * by * 100) / 100)));

const NEED = /^[【\[#*\s]*(?:用料|材料|食材|配料|原料|主料|辅料|调料|ingredients?|you(?:'|’)?(?:ll| will) need)\s*[】\]]?\s*(?:[(（].*[)）])?\s*[:：]?\s*/i;
const HOW = /^[【\[#*\s]*(?:.{0,16}的?做法(?:步骤)?|步骤|制作(?:步骤|方法|过程)?|方法|method|directions?|instructions?|preparation|steps?)\s*[】\]]?\s*[:：]?\s*$/i;
const STEP = /^(?:第\s*[\d一二三四五六七八九十]+\s*步|步骤\s*\d+|step\s*\d+|\d{1,2}\s*[.、)）](?!(?<=[.\uFF0E])\d))\s*[:：]?\s*/i;
const ONLY_MUCH = new RegExp(`^(?:(?:${FIGURE}|[一二两三四五六七八九十半]{1,3})\\s*[a-z\\u4e00-\\u9fff]{0,4}|适量|少许|若干|to taste)$`, 'i');
/** A recipe copied whole from somewhere (plan-2.1.md K464), put into its places; null when it cannot be told what goes in and what is done. */
export function wholeRecipe(copied: string): { name: string; need: string[]; how: string; serves?: number } | null {
  const lines = copied.split(/\r?\n/).map((l) => l.replace(/^[\s\u2022\u00B7\u25CF\u25AA*\u25A1-]+(?=\S)/, '').replace(/[\t\u3000]+|\.{3,}|\u2026+/g, ' ').trim()).filter(Boolean);
  let from = lines.findIndex((l) => NEED.test(l) && l.length < 60);
  let to = lines.findIndex((l, i) => i > Math.max(0, from) && HOW.test(l));
  const steps = lines.findIndex((l, i) => i > Math.max(0, from) && STEP.test(l));
  if (to < 0) to = steps;
  if (to < 0) return null;
  const head = from >= 0;
  if (!head) from = 1;
  const need: string[] = [];
  for (const [i, raw] of lines.slice(from, to).entries()) {
    const l = NEED.test(raw) && (i === 0 && head || raw.replace(NEED, '') === '' || /[:：]/.test(raw)) ? raw.replace(NEED, '') : raw;
    // How long it takes and for how many is nothing to buy.
    if (!l || /^(?:prep|cook|total|ready|baking|serves|servings?|makes|yield|difficulty)\b[^,]*(?:\d|:)|^(?:准备|烹饪|制作|烹调|用餐|总)?(?:时间|时长|耗时|难度|份量|人数)\s*[:：]?/i.test(l)) continue;
    if (ONLY_MUCH.test(l) && need.length && !/\d|适量|少许/.test(need.at(-1)!)) { need[need.length - 1] += ` ${l}`; continue; }
    // Several on one line, as they often are.
    need.push(...l.split(/[，、;；]|,(?!\d)(?=\s*\d|\s*[\u4e00-\u9fff])/).map((p) => p.replace(/\s*[:：]\s*/, ' ').replace(/[。.]$/, '').trim()).filter(Boolean));
  }
  const how: string[] = [];
  let bare = '';
  for (const l of lines.slice(HOW.test(lines[to]) ? to + 1 : to)) {
    const mark = STEP.exec(l)?.[0];
    if (mark && !l.slice(mark.length)) { bare = `${how.length + 1}. `; continue; }
    how.push(bare + l);
    bare = '';
  }
  if (need.length < 2 || !how.length) return null;
  const serves = /(\d{1,2})\s*(?:人份|人吃|个人|servings?|people)|\bserves:?\s*(\d{1,2})/i.exec(copied);
  const title = head && from === 0 ? '' : lines[0].replace(/^[【#\s]+|[】\s]+$/g, '').replace(/\s*[（(]\s*(?:\d{1,2}\s*(?:人份|人吃|个人|servings?|people)|serves:?\s*\d{1,2})\s*[)）]/i, '').replace(/的(?:家常)?做法\s*[:：]?$/, '');
  return { name: [...title].slice(0, RECIPE_NAME).join(''), need: need.slice(0, NEED_MAX), how: how.join('\n').slice(0, HOW_CHARS), ...(serves ? { serves: Number(serves[1] ?? serves[2]) } : {}) };
}

/** What most kitchens have anyway, so that it is not told as missing. */
const ALWAYS = /^(?:盐|食盐|糖|白糖|油|食用油|水|清水|温水|热水|开水|酱油|生抽|老抽|醋|米醋|料酒|淀粉|葱|小葱|姜|蒜|大蒜|鸡精|味精|(?:白|黑)?胡椒粉?|salt|sugar|(?:olive |vegetable )?oil|water|pepper|black pepper|soy sauce|vinegar)$/i;
const bareName = (s: string) => s.toLocaleLowerCase().replace(/[(（].*?[)）]/g, '').replace(/\b([a-z]{2,}?)(?:(?<=o|ch|sh)es|(?<!s)s)\b/g, '$1').trim();
const same = (need: string, have: string) => need === have || (/[\u4e00-\u9fff]/.test(have) ? need !== '洋葱' && (need.endsWith(have) || (have.length > 1 && need.includes(have)) || (need.length > 1 && have.endsWith(need))) : new RegExp(`(?:^|\\s)${have.replace(/[^a-z0-9 ]/g, '')}(?:\\s|$)`).test(need) && !!have.replace(/[^a-z0-9 ]/g, ''));
export type CanCook = { recipe: Recipe; /** Not in the house, as far as was said. */ missing: string[] };
/** The dishes that use what there is, the ones with the least missing first (plan-2.1.md K538). */
export function canCook(recipes: readonly Recipe[], have: readonly string[]): CanCook[] {
  const got = have.map((h) => bareName(amountIn(h.trim()).name)).filter(Boolean);
  return recipes.map((recipe) => {
    const need = recipe.need.map((n) => amountIn(n).name).filter(Boolean);
    const used = got.filter((h) => need.some((n) => same(bareName(n), h)) || bareName(recipe.name).includes(h)).length;
    return { recipe, used, missing: need.filter((n) => !ALWAYS.test(n) && !got.some((h) => same(bareName(n), h))) };
  }).filter((c) => c.used > 0).sort((a, b) => b.used - a.used || a.missing.length - b.missing.length).map(({ recipe, missing }) => ({ recipe, missing }));
}
/** What is asked about the recipe book in a line: what there is to cook with, or one dish. */
export function askRecipes(line: string, recipes: readonly Recipe[]): { of: 'cook'; dishes: CanCook[] } | { of: 'needs' | 'dish'; recipe: Recipe } | null {
  if (!recipes.length) return null;
  const low = line.toLocaleLowerCase();
  const recipe = [...recipes].sort((a, b) => b.name.length - a.name.length).find((r) => low.includes(r.name.toLocaleLowerCase()));
  if (recipe) {
    const rest = low.replace(recipe.name.toLocaleLowerCase(), ' ').replace(/\s+/g, ' ').trim();
    if (/^(?:做)?\s*(?:都)?(?:要|用|需要|得)?(?:用|放|准备|买)?(?:些|点)?(?:什么|哪些|啥)(?:料|材料|食材|东西|菜)?$|^的?(?:食材|材料|用料|配料)(?:是什么|有哪些|有什么)?$|^(?:what (?:do i need|goes in(?:to)?|is in)(?: for| in| to make)?|(?:the )?ingredients (?:for|of|in))(?: (?:the|a|my))?$/.test(rest)) return { of: 'needs', recipe };
    if (/^(?:要|该)?(?:怎么|咋)(?:做|弄|烧|煮)的?$|^的?(?:做法|菜谱)$|^(?:how (?:do i|to|do you) (?:make|cook)|(?:the )?recipe (?:for|of))(?: (?:the|a|my))?$|^recipe$/.test(rest)) return { of: 'dish', recipe };
  }
  const m = /^(?:我)?(?:家里|冰箱里?|厨房里?)?(?:还)?(?:只)?(?:剩下?|有)?(?:了|一?点)?\s*(.{1,60}?)\s*(?:还)?(?:能|可以|可|该)?(?:做|炒|煮|烧)(?:点|些|个)?(?:什么|啥|哪些|哪道)(?:菜|吃的|好吃的|呢)?$/.exec(line) ?? /^what (?:can|could|should) (?:i|we) (?:cook|make)(?: for \w+)? (?:with|from|out of) (.{1,80})$/i.exec(line);
  if (!m || /^(?:今天|今晚|明天|晚上|中午|晚饭|午饭|早饭|周.|我|你)$/.test(m[1])) return null;
  const dishes = canCook(recipes, m[1].split(/[,，、;；\s]+|(?<=[\u4e00-\u9fff])(?:和|跟|还有|加)(?=[\u4e00-\u9fff])|\band\b/i).map((h) => h.replace(/^(?:some|the|a|an|有)$/i, '')).filter(Boolean));
  return dishes.length ? { of: 'cook', dishes } : null;
}
