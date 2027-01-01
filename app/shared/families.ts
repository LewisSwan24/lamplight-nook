/**
 * The tools that belong together (plan-2.1.md K393): one row for each family among all things, and the rest of the family a click away on
 * every tool's own card, with what is in hand carried over. `carries`: what one of them can take from another. Pure.
 */
export const FAMILIES = {
  notes: { carries: null, tools: ['notes', 'clips', 'later'], beside: null },
  works: { carries: null, tools: ['shelf', 'portfolio', 'cover'], beside: null },
  runs: { carries: null, tools: ['queue', 'regular', 'inbox', 'sets', 'packs', 'projects'], beside: null },
  pictures: { carries: 'picture', tools: ['screenshot', 'fromvideo', 'picture', 'flatten', 'cutout', 'drawon', 'cutpic', 'joinPics', 'movingpic', 'copyout', 'seal'], beside: 'photos' },
  photos: { carries: 'picture', tools: ['photosheet', 'idphoto', 'poster', 'foldbook', 'wallcalendar'], beside: 'pictures' },
  files: { carries: null, tools: ['sortfolder', 'renamefiles', 'samefiles'], beside: null },
  words: { carries: 'text', tools: ['tidy', 'manuscript', 'manyOwn', 'applied', 'twoTexts', 'linesdrawn', 'dictation'], beside: null },
  tables: { carries: 'text', tools: ['tablefix', 'chartof', 'marks', 'twoTexts', 'survey'], beside: 'names' },
  names: { carries: 'text', tools: ['signsheet', 'seats', 'roster', 'labels', 'lots'], beside: 'tables' },
  paper: { carries: null, tools: ['ruled', 'practice', 'sums', 'papergames', 'monthPrint', 'dayPrint', 'wallcalendar'], beside: null },
  kitchen: { carries: null, tools: ['meals', 'recipes', 'buying', 'stock'], beside: null },
  money: { carries: null, tools: ['purse', 'bookings', 'receipts', 'worktime', 'split', 'claim', 'dues', 'buying', 'stock', 'reckon', 'convert'], beside: null },
  daily: { carries: null, tools: ['daylog', 'habits', 'pills', 'visits', 'gauges', 'aims', 'chores'], beside: null },
  hours: { carries: null, tools: ['dayPlan', 'focus', 'weekly', 'backward', 'counts', 'timers', 'zones', 'calendar'], beside: null },
  back: { carries: null, tools: ['week', 'spend', 'month'], beside: null },
  chance: { carries: null, tools: ['weigh', 'lots', 'scores'], beside: null },
  read: { carries: null, tools: ['homework', 'reading', 'decks', 'dictation'], beside: null },
  puzzles: { carries: null, tools: ['sudoku', 'nono', 'pairs', 'riddles', 'puzzle'], beside: null },
  help: { carries: null, tools: ['bake', 'sorting', 'wires', 'favour'], beside: null },
  river: { carries: null, tools: ['skate', 'stones', 'boats', 'clouds', 'sights', 'seeds', 'lanterns'], beside: null },
  tend: { carries: null, tools: ['pots', 'cat', 'tank'], beside: null },
  makes: { carries: null, tools: ['drawings', 'ownfilm', 'greeting', 'palette', 'qr'], beside: null },
  kin: { carries: null, tools: ['people', 'things'], beside: null },
  street: { carries: null, tools: ['gazette', 'swapshelf', 'stamps'], beside: null },
  folks: { carries: null, tools: ['folk', 'crewBook', 'letters', 'farcards', 'gomoku', 'bar'], beside: null },
  scenes: { carries: null, tools: ['record', 'camera', 'groupphoto', 'lookback', 'stroll', 'front'], beside: null },
  music: { carries: null, tools: ['records', 'tunemaker', 'sounds'], beside: null },
} as const satisfies Record<string, { carries: 'picture' | 'text' | null; tools: readonly string[]; beside: string | null }>;
export type FamilyId = keyof typeof FAMILIES;
export const toolsOf = (f: FamilyId): readonly string[] => FAMILIES[f].tools;
/** The first family a tool is in; some are in two. */
export const familyOf = (id: string): FamilyId | null => (Object.keys(FAMILIES) as FamilyId[]).find((f) => toolsOf(f).includes(id)) ?? null;
