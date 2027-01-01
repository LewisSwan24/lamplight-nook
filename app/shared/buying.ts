import { amountIn } from './recipes';

/** What is to be bought (plan-2.1.md K364): in the order a shop is walked round, ticked off, and what is bought often within reach. Pure. */
export const AISLES = ['green', 'meat', 'cold', 'dry', 'bread', 'drink', 'snack', 'house', 'care', 'other'] as const;
export type Aisle = (typeof AISLES)[number];
export type ToBuy = { id: string; text: string; aisle: Aisle; got?: true };
export type Buying = { list: ToBuy[]; /** How often each was bought, by its name without the amount. */ often: Record<string, { n: number; aisle: Aisle }> };
export const [BUY_MOST, BUY_CHARS, OFTEN_MOST] = [150, 60, 200];
/** Words that say where a thing is kept; the first that fits, longer ones before the short ones they hold. */
const WHERE: [Aisle, RegExp][] = [
  ['care', /牙膏|牙刷|洗发|沐浴|香皂|面霜|创可贴|感冒|口罩|卫生巾|棉签|剃须|洗手液|湿巾|棉柔巾|酒精|护手霜|防晒|洗面奶|维生素|尿不湿|纸尿裤|花露水|(?<![山芍])药(?!膳)/],
  ['house', /纸巾|卷纸|抽纸|垃圾袋|洗洁精|洗衣|电池|灯泡|保鲜膜|海绵|抹布|猫粮|猫砂|狗粮|拖把|扫把|扫帚|充电|数据线|手机壳|插座|插线板|胶带|胶水|保鲜袋|纸杯|蚊香|牙签|打火机|蜡烛|毛巾|衣架|洁厕|消毒/],
  ['snack', /薯片|饼干|巧克力|糖果|瓜子|坚果|话梅|果冻|海苔|辣条|口香糖|薯条|花生(?![油酱])|开心果|腰果|核桃/],
  ['drink', /可乐|雪碧|果汁|(?<!料)酒(?!精|酿)|矿泉水|气泡水|苏打水|纯净水|椰子水|汽水|茶(?!匙)|咖啡|饮料|豆浆|豆奶/],
  ['bread', /面包|吐司|馒头|包子|蛋糕|花卷|三明治|汉堡|披萨|寿司|月饼|烧饼|煎饼|肉松饼|蛋挞/],
  ['cold', /牛奶|酸奶|奶酪|黄油|奶油|豆腐(?!乳)|冰淇淋|雪糕|速冻|饺子|芝士|汤圆|馄饨|年糕|手抓饼|粽子/],
  ['dry', /酱(?![肉牛鸭])|大米|鸡精|味精|腐乳|面粉|面条|挂面|意面|酱油|米醋|香醋|陈醋|食盐|白糖|冰糖|红糖|淀粉|花椒|八角|胡椒|料酒|蚝油|豆瓣|香油|食用油|花生油|橄榄油|罐头|红豆|绿豆|黄豆|黑豆|燕麦|小米|糯米|黑米|米粉|米线|粉丝|粉条|方便面|泡面|螺蛳粉|面$|(?:玉米|菜籽|葵花籽?|芝麻|辣椒)油|底料|咖喱|生抽|老抽|老干妈|奶粉|孜然|十三香|五香粉|蜂蜜|芝麻|枸杞|红枣|银耳|紫菜|海带|酒酿|调料|^[米盐糖油醋]$/],
  ['meat', /肉|毛肚|排骨|鸡|鸭|鱼|虾|蟹|丸|牛腩|牛腱|香肠|火腿|培根|蛋|贝|鱿/],
  ['green', /菜|葱|姜|蒜|椒|瓜|茄|豆角|豆芽|萝卜|土豆|番薯|红薯|山药|莲藕|菇|木耳|洋葱|番茄|西红柿|玉米|笋|果|苹|梨|桃|橘|橙|香蕉|葡萄|草莓|西瓜|柠檬|西兰花|毛豆|豌豆|四季豆|秋葵|莓|榴莲|荔枝|龙眼|桂圆|柚|枣|李子|杏|樱桃|莴苣|甘蔗/],
];
/** The same in English, by whole words: watermelon is no water and eggplant no egg (plan-2.1.md K477). What is called after something else comes first. */
const WHERE_EN: [Aisle, string][] = [
  ['dry', 'peanut butter|coconut milk|coconut cream|tomato (?:paste|sauce|ketchup)|(?:chicken|beef|vegetable|fish) (?:stock|sauce|broth)|oyster sauce|black pepper|white pepper|garlic powder|(?:canned|tinned) \\w+|egg noodles|baby formula|corn ?flour|baking (?:powder|soda)'],
  ['snack', 'potato chips?|rice crackers?|ice lol(?:ly|lies)|popcorn'],
  ['drink', '(?:orange|apple|grape|tomato|lemon|cranberry|pineapple) juice|ginger (?:ale|beer|tea)|lemonade|(?:green|black|milk|herbal) tea|oat milk|soy ?milk|almond milk'],
  ['house', 'dish soap|tea towels?|(?:dog|cat) treats?|wrapping paper'],
  ['meat', 'butter chicken'],
  ['care', 'nappies|diapers?|toothpaste|toothbrush(?:es)?|shampoo|conditioner|soap|plasters?|razors?|tissues?|sunscreen|deodorant|cotton (?:wool|buds?)|pads?|tampons?|wipes|vitamins?|paracetamol|ibuprofen|medicine|moisturi[sz]er|lip balm|hand cream'],
  ['house', 'toilet (?:paper|roll)s?|kitchen rolls?|paper towels?|bin bags?|bin liners?|detergent|dish ?wash\\w*|washing[ -]\\w+|laundry \\w+|batter(?:y|ies)|(?:light ?)?bulbs?|foil|cling ?(?:film|wrap)|sponges?|(?:cat|dog|pet) food|(?:cat )?litter|bleach|napkins?|candles?|(?:phone )?chargers?|cables?|sellotape|tape|matches|mops?|hangers?'],
  ['cold', 'milk|yogh?urts?|cheeses?|butter|cream|tofu|ice cream|frozen \\w+|dumplings?|hummus|kimchi|pizzas?'],
  ['snack', 'crisps|chips|biscuits?|cookies?|chocolates?|sweets|candy|nuts|almonds?|cashews?|walnuts?|crackers?'],
  ['drink', 'juice|beers?|wine|water|tea|coffee|cola|coke|soda|champagne|(?:orange|lemon) squash'],
  ['bread', 'bread|sourdough|toast|buns?|cakes?|bagels?|(?:bread )?rolls?|muffins?|croissants?|donuts?|doughnuts?|baguettes?|tortillas?|wraps?|pittas?|sandwich(?:es)?|croissants?'],
  ['meat', 'meat|beef|pork|chicken|lamb|bacon|ham|sausages?|mince|steaks?|turkey|duck|fish|salmon|tuna|cod|prawns?|shrimps?|eggs?'],
  ['dry', 'rice|flour|pasta|spaghetti|noodles?|(?:olive |cooking |vegetable )?oil|salt|sugar|vinegar|soy sauce|sauce|ketchup|mustard|honey|jam|peppercorns?|spices?|oats?|porridge|cereal|beans?|lentils?|chickpeas|tins?|stock|yeast|quinoa|couscous|curry (?:paste|powder)|ramen|seeds?|raisins?|dates'],
  ['green', 'vegetables?|veg|salad|onions?|garlic|ginger|peppers?|chill?i(?:es|s)?|tomato(?:es)?|potato(?:es)?|carrots?|cabbages?|lettuces?|spinach|broccoli|cauliflower|courgettes?|zucchinis?|eggplants?|aubergines?|celery|leeks?|peas|corn|mushrooms?|cucumbers?|avocados?|apples?|bananas?|oranges?|lemons?|limes?|grapes?|pears?|peach(?:es)?|plums?|mango(?:es)?|pineapples?|kiwis?|\\w*berr(?:y|ies)|\\w*melons?|\\w+ squash|herbs?|parsley|coriander|basil|mint|fruit'],
];
const ENGLISH = WHERE_EN.map(([a, r]) => [a, new RegExp(`\\b(?:${r})\\b`, 'i')] as const);
export const aisleOf = (text: string): Aisle => WHERE.find(([, r]) => r.test(text))?.[0] ?? ENGLISH.find(([, r]) => r.test(text))?.[0] ?? 'other';
/** "鸡蛋 6 个" is about 鸡蛋 and "6 eggs" about eggs: what comes before the first number, or after one that comes first. */
export const nameOf = (text: string): string => amountIn(text.trim()).name.replace(/^(?:an?|some)\s+(?=[a-z])/i, '') || text.trim();
/** An egg and two eggs are one thing. */
const keyOf = (text: string): string => nameOf(text).toLowerCase().replace(/(?<=(?:o|ch|sh))es$|(?<=[a-z]{2}(?<!s))s$/, '');
const clean = (v: unknown) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, BUY_CHARS).join('') : '');
const isAisle = (v: unknown): v is Aisle => AISLES.includes(v as Aisle);

export function readBuying(v: unknown): Buying {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<Buying>;
  return {
    list: (Array.isArray(b.list) ? b.list : []).flatMap((t): ToBuy[] => { const text = clean(t?.text); return text && /^b\d{1,18}$/.test(String(t.id)) ? [{ id: t.id, text, aisle: isAisle(t.aisle) ? t.aisle : aisleOf(text), ...(t.got === true ? { got: true as const } : {}) }] : []; }).slice(0, BUY_MOST),
    often: Object.fromEntries(Object.entries(b.often && typeof b.often === 'object' ? b.often : {}).flatMap(([k, o]) => (clean(k) && Number.isInteger(o?.n) && o.n > 0 ? [[clean(k), { n: o.n, aisle: isAisle(o.aisle) ? o.aisle : aisleOf(k) }]] : [])).slice(-OFTEN_MOST)),
  };
}
/** Those that do not stand on the list yet, so that asking twice does not buy twice. */
export const notListed = (b: Buying, texts: readonly string[]): string[] => texts.filter((x) => !b.list.some((t) => !t.got && keyOf(t.text) === keyOf(x)));
/** Several at once, a line or a comma between. The same thing already on the list gets its amount added to; one moved to another aisle before goes there again. */
export function addToBuy(b: Buying, texts: readonly string[], now: number): Buying {
  const list = [...b.list];
  let n = 0;
  for (const raw of texts) {
    const text = clean(raw);
    if (!text) continue;
    const name = nameOf(text);
    const i = list.findIndex((t) => !t.got && keyOf(t.text) === keyOf(text));
    if (i >= 0) {
      const was = list[i].text;
      // Two boxes and one more are three (plan-2.1.md K477); other measures stand side by side.
      const [had, more] = [amountIn(was), amountIn(text)];
      const [x, y] = [had.much, more.much].map((s) => /^(\d+(?:\.\d+)?)\s*(\D*)$/.exec(s));
      const unit = (s: string) => s.toLowerCase().replace(/(?<=[a-z]{2})s$/, '');
      if (more.much && x && y && unit(x[2]) === unit(y[2])) {
        const sum = String(Math.round((Number(x[1]) + Number(y[1])) * 100) / 100);
        const much = [sum, x[2].length > y[2].length ? x[2] : y[2]].filter(Boolean).join(' ');
        const front = /^[a-z]/i.test(had.name) && !was.toLowerCase().startsWith(had.name.toLowerCase());
        list[i] = { ...list[i], text: clean(front ? `${much}${/ of /i.test(was) ? ' of' : ''} ${more.name.length > had.name.length ? more.name : had.name}` : `${had.name} ${much}`) };
      } else if (more.much) list[i] = { ...list[i], text: clean(had.much ? `${was} + ${more.much}` : text) };
      continue;
    }
    if (list.length < BUY_MOST) list.push({ id: `b${now * 1000 + n++}`, text, aisle: b.often[name]?.aisle ?? aisleOf(text) });
  }
  return { ...b, list };
}
const PAIRS = /mac and cheese|salt and pepper|fish and chips|cookies and cream|half and half/i;
/** "和" between two things, and not the one of 和牛 or 和服. */
const AND = /\s+(?:and|&)\s+|\s*(?:和(?!牛(?![奶肉油排腩腱尾蛙])|面(?![包条粉膜霜纸])|服)|还有)\s*/i;
/** Things in a row with an amount each, before or after the name: "3 斤苹果 2 盒草莓", "鸡蛋 6 个 牛奶 2 盒". */
function inARow(line: string): string[] | null {
  const front = /^\d/.test(line) ? line.split(/\s+(?=\d+(?:\.\d+)?\s*[^\d\s/.])/) : [];
  if (front.length > 1 && front.every((p) => { const { name, much } = amountIn(p); return much && name && !/\d/.test(name); })) return front;
  const back = line.match(/[^\d\s][^\d]*?\s*\d+(?:\.\d+)?\s*[^\d\s]{0,3}(?=\s|$)/g) ?? [];
  if (back.length > 1 && back.join('').replace(/\s/g, '') === line.replace(/\s/g, '') && back.every((p) => aisleOf(p) !== 'other')) return back.map((p) => p.trim());
  const spaced = /^[\u4e00-\u9fff\s]+$/.test(line) ? line.split(/\s+/) : [];
  const each = spaced.length === 1 && (/^[葱姜蒜]{2,3}$/.test(line) || line === '油盐酱醋') ? [...line] : spaced;
  return each.length > 1 && each.every((p) => aisleOf(p) !== 'other') ? each : null;
}
/**
 * A line, a comma, or in a row the last "and" parts them; by spaces, when a place is known for each (plan-2.1.md K533).
 * `said`: out of a sentence, where "and" always parts two things.
 */
export const splitBuy = (text: string, said = false): string[] => text.split('\n').flatMap((line) => {
  const by = line.split(/[\u3001,\uFF0C;\uFF1B]/).map((p) => p.trim().replace(/^(?:and\s+|还有\s*|和(?!牛(?![奶肉油排腩腱尾蛙])|面(?![包条粉膜霜纸])|服)\s*)(?=\S)/i, '')).filter(Boolean);
  const last = by.at(-1);
  if (!last) return [];
  const two = PAIRS.test(last) ? [last] : last.split(AND).filter(Boolean);
  const all = two.length > 1 && (said || by.length > 1 || two.every((p) => aisleOf(p) !== 'other')) ? [...by.slice(0, -1), ...two] : by;
  return all.flatMap((p) => inARow(p) ?? [p]);
});
export const gotIt = (b: Buying, id: string, got: boolean): Buying => ({ ...b, list: b.list.map((t) => { if (t.id !== id) return t; const { got: _, ...rest } = t; return got ? { ...rest, got: true as const } : rest; }) });
/** Moved to where it really is, and remembered for the next time. */
export const moveBuy = (b: Buying, id: string, aisle: Aisle): Buying => { const t = b.list.find((x) => x.id === id); return !t ? b : readBuying({ list: b.list.map((x) => (x === t ? { ...x, aisle } : x)), often: { ...b.often, [nameOf(t.text)]: { n: b.often[nameOf(t.text)]?.n ?? 1, aisle } } }); };
/** Home again: what was got goes from the list and counts towards what is bought often. */
export function putAway(b: Buying): Buying {
  const often = { ...b.often };
  for (const t of b.list.filter((x) => x.got)) { const k = nameOf(t.text); const n = (often[k]?.n ?? 0) + 1; delete often[k]; often[k] = { n, aisle: t.aisle }; }
  return readBuying({ list: b.list.filter((t) => !t.got), often });
}
/** In the order of the shop, what is got at the end of its own aisle. */
export const byAisle = (b: Buying): { aisle: Aisle; list: ToBuy[] }[] => AISLES.map((aisle) => ({ aisle, list: b.list.filter((t) => t.aisle === aisle).sort((x, y) => Number(!!x.got) - Number(!!y.got)) })).filter((a) => a.list.length);
export const usual = (b: Buying, most = 14): string[] => Object.entries(b.often).filter(([k, o]) => o.n > 1 && !b.list.some((t) => nameOf(t.text) === k)).sort((x, y) => y[1].n - x[1].n).slice(0, most).map(([k]) => k);
