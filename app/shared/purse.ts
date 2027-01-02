/**
 * The user's own small accounts (plan-2.1.md K116): money out and money in, a line each, under `desk.purse`. No currency is
 * asked for: a number is a number of whatever the user pays with. Kept in hundredths, so that sums come out right. Pure.
 */
export const OUT_KINDS = ['food', 'eatout', 'home', 'travel', 'clothes', 'fun', 'study', 'health', 'gift', 'other'] as const;
export const IN_KINDS = ['pay', 'refund', 'given', 'income'] as const;
export type PurseKind = (typeof OUT_KINDS)[number] | (typeof IN_KINDS)[number];
export type PurseLine = { /** a<time> */ id: string; day: string; /** Hundredths, never negative; the kind says which way it went. */ sum: number; kind: PurseKind; note?: string; /** Copied off a photo: the work it was done in, and which of its lines (closing.ts). */ from?: string };
export const PURSE_MAX = 20_000;
export const PURSE_CHARS = 60;
export const SUM_MOST = 1_000_000_000;
export const isIn = (k: PurseKind) => (IN_KINDS as readonly string[]).includes(k);

export function readLine(v: unknown): Omit<PurseLine, 'id'> | null {
  const l = (v && typeof v === 'object' ? v : {}) as Partial<PurseLine>;
  const kind = [...OUT_KINDS, ...IN_KINDS].find((k) => k === l.kind);
  if (!kind || typeof l.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(l.day) || !Number.isInteger(l.sum) || l.sum! <= 0 || l.sum! > SUM_MOST) return null;
  const note = typeof l.note === 'string' ? [...l.note.trim()].slice(0, PURSE_CHARS).join('') : '';
  return { day: l.day, sum: l.sum!, kind, ...(note ? { note } : {}), ...(typeof l.from === 'string' && /^[\w-]{1,40}:\d{1,3}$/.test(l.from) ? { from: l.from } : {}) };
}
export const readPurse = (v: unknown): PurseLine[] => (Array.isArray(v) ? v : []).flatMap((x) => { const l = readLine(x); return l && /^a\d{1,16}$/.test(x.id) ? [{ id: x.id as string, ...l }] : []; }).slice(-PURSE_MAX);

/** A month added up: its lines, the latest first, what went out and came in, and each kind's share of what went out. */
export function purseMonth(all: readonly PurseLine[], month: string) {
  const lines = all.map((l, i) => ({ l, i })).filter(({ l }) => l.day.startsWith(month)).sort((a, b) => (a.l.day === b.l.day ? b.i - a.i : a.l.day < b.l.day ? 1 : -1)).map(({ l }) => l);
  const sum = (of: readonly PurseLine[]) => of.reduce((n, l) => n + l.sum, 0);
  const out = lines.filter((l) => !isIn(l.kind));
  const kinds = OUT_KINDS.map((kind) => ({ kind, sum: sum(out.filter((l) => l.kind === kind)) })).filter((k) => k.sum).sort((a, b) => b.sum - a.sum);
  return { lines, out: sum(out), in: sum(lines.filter((l) => isIn(l.kind))), kinds };
}
/** What was written last with these words, to fill in the kind again. */
export const lastLike = (all: readonly PurseLine[], note: string) => (note.trim() ? [...all].reverse().find((l) => l.note === note.trim()) : undefined);

/** The most to go out in a month, in all or on one kind of thing (plan-2.1.md K424), in hundredths. */
export type MostKey = 'all' | (typeof OUT_KINDS)[number];
export type PurseMost = Partial<Record<MostKey, number>>;
export const MOST_KEYS: readonly MostKey[] = ['all', ...OUT_KINDS];
export const readMost = (v: unknown): PurseMost => Object.fromEntries(MOST_KEYS.flatMap((k) => { const n = (v && typeof v === 'object' ? (v as Record<string, unknown>)[k] : undefined); return Number.isInteger(n) && (n as number) > 0 && (n as number) <= SUM_MOST ? [[k, n as number]] : []; }));
/** What is left of each that is set, less than nothing when it is over. */
export function leftOf(all: readonly PurseLine[], most: PurseMost, month: string): { key: MostKey; most: number; left: number }[] {
  const m = purseMonth(all, month);
  return MOST_KEYS.flatMap((key) => (most[key] ? [{ key, most: most[key]!, left: most[key]! - (key === 'all' ? m.out : m.kinds.find((k) => k.kind === key)?.sum ?? 0) }] : []));
}
/** After a line went in: the tightest of the limits it counts against, or null. */
export const tightest = (all: readonly PurseLine[], most: PurseMost, line: Pick<PurseLine, 'day' | 'kind'>) => (isIn(line.kind) ? null : leftOf(all, most, line.day.slice(0, 7)).filter((l) => l.key === 'all' || l.key === line.kind).sort((a, b) => a.left / a.most - b.left / b.most)[0] ?? null);

/**
 * The kind a few words speak of. Things whose name holds a word of another kind stand first (plan-2.1.md K480): cherries
 * (车厘子) are no journey, a wardrobe is no clothing. English goes by whole words, so that a business is no bus.
 */
const en = (words: string) => new RegExp(`\\b(?:${words})(?:s|es)?\\b`, 'i');
const KINDS: [PurseKind, RegExp, RegExp?][] = [
  ['home', /餐桌|餐椅|餐具|餐巾|饭盒|饭碗|饭锅|电饭煲|菜刀|菜板|咖啡机|茶几|衣柜|衣架|鞋柜|鞋架|洗衣|书架|书桌|书柜|车位费|药箱|牙膏|牙刷|米桶/],
  ['food', /车厘子|饭团|米饭|方便面|挂面|茶叶|咖啡豆|速溶咖啡|药膳/], ['study', /驾校|学车|证书|菜谱|游戏设计/], ['fun', /玩具|书法展|车展/],
  ['health', /药/], ['eatout', /米线|米粉店|烤肉|肉夹馍|菜馆|点菜|下馆子|聚餐|团建/],
  ['eatout', /饭|餐|外卖|咖啡|星巴克|瑞幸|喜茶|蜜雪|肯德基|麦当劳|必胜客|海底捞|啤酒|酒吧|奶茶|火锅|烧烤|面馆|小吃|夜宵|美团|饿了么/, en('lunch|dinner|breakfast|brunch|coffee|tea|takeaway|restaurant|cafe|café|menulog|doordash|deliveroo|starbucks|mcdonald.?s|kfc|nando.?s|beer|pub|bubble tea|uber ?eats|pizza|sushi')],
  ['food', /菜(?!鸟)|超市|水果|肉|大米|小米(?!手机|手环|电视|商城|之家|充电)|米面|买米|油盐|牛奶|鸡蛋|盒马|永辉|山姆|叮咚买菜|便利店/, en('grocer|grocery|groceries|supermarket|woolworths|coles|aldi|iga|costco|lidl|tesco|sainsbury.?s|vegetable|fruit|milk|bread|egg')],
  ['travel', /(?<!购物)车(?!间)|地铁|公交|打的(?![\u4e00-\u9fff])|加油|机票|火车|高铁|滴滴|过路费|高速费|酒店|民宿/, en('taxi|bus|train|tram|metro|ferry|fuel|parking|flight|uber|opal|petrol|toll|airline|hotel|car (?:rental|hire|rent)')],
  ['home', /房租|水电|电费|水费|燃气|网费|话费|物业|宽带|水电煤|家具|沙发|灯泡|中国移动|中国联通|中国电信/, en('rent|electric|electricity|water bill|internet|phone bill|telstra|optus|vodafone|energy|gas|furniture|sofa|broadband')],
  ['clothes', /衣|裤|鞋|帽|外套|裙|袜/, en('clothes|clothing|shoe|coat|shirt|dress|jacket|jeans|sock|hat')],
  ['health', /医院|挂号|牙|体检|健身房|健身卡|配眼镜/, en('medicine|doctor|dentist|dental|pharmacy|pharmacies|chemist|hospital|physio|gp|gym')],
  ['study', /书|课|学费|文具/, en('book|textbook|course(?<!of course)|class|tuition|stationery')], ['gift', /礼物|红包|份子/, en('gift|present')],
  ['fun', /电影|游戏|门票|演出|唱歌|演唱会|音乐节|KTV|剧本杀|密室|视频会员|音乐会员/i, en('movie|cinema|game|ticket|concert|netflix|spotify|steam')]];
export const kindOf = (note: string): PurseKind => KINDS.find(([, zh, words]) => zh.test(note) || words?.test(note))?.[0] ?? 'other';
/** What a bill is for: as it was written down the last time, or else by its words; most are for the home. */
export const billKind = (lines: readonly PurseLine[], text: string): PurseKind => lastLike(lines, text)?.kind ?? (kindOf(text) === 'other' ? 'home' : kindOf(text));
