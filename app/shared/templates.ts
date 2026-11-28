import { FLOWERS, inSeason, seasonOfDay } from './flowers';
import type { FlowerDay } from './holidays';
import { LOCALES, fill, type Strings } from './i18n';
import type { GuestId } from './types';
import type { Shop, StreetShop } from './dispatch';

/**
 * The ready-made kinds of commission (road-to-1.1.md A7), one record each, in the order of the stickers on the form.
 * Their words stay in the locale files, looked up by id: `ui.templates.<id>` names the sticker, `<id>Fill` is
 * what it writes in the request box, `<id>Hint` explains what to pick or hand over. Adding a kind means a record
 * here, those strings, a shelf icon in works.png and, if it brings one, a growth picture.
 * Pure data and string-building: both processes read it, and the files themselves are handled in app/main.
 */

type Files = Strings['ui']['files'];

/**
 * Layouts a kind may come in besides its plain one, picked on the slip (plan-1.8.md H6): the travel guide's journal, and
 * a decoration plan's birthday or wedding (plan-2.0.md J14).
 */
export const LAYOUTS = ['journal', 'birthday', 'wedding'] as const;
export type TemplateLayout = (typeof LAYOUTS)[number];

/** What a template's prompt is built from: the shop's words for its files, and the file or folder the user picked. */
export type PromptParts = {
  language: string;
  files: Files;
  /** Name of the picked file or folder. */
  sourceName: string;
  /** What the shop calls its copy of a picked file, and the edited version. */
  original: string;
  revised: string;
  /** The layout picked on the slip, one of the template's own `layouts`; absent: the plain one. */
  layout?: TemplateLayout;
  /** The shop's day the order went in (YYYY-MM-DD): what the flower shop has in season (plan-2.0.md J14). */
  today?: string;
};

/**
 * What the user picks besides writing the request, through the main process's dialog: a file (copied into the
 * commission folder as the original) or a folder (listed into it; the shop never sees the folder itself).
 */
export type SourceKind = { kind: 'file'; extensions: readonly string[]; maxBytes: number } | { kind: 'folder' } | { kind: 'repo' };

/**
 * What the result card opens, best first, matched on file names: a page the shop made, an edited document, a chart
 * a poster, a menu or a greeting card drawn as a picture (before the page it was drawn from), revision cards, any page, a Word, Excel or PowerPoint file or a
 * PDF (never the kinds with macros), a write-up in Markdown, an email draft (C5, which opens in the mail program), then
 * a table or a letter.
 */
export const MAIN_FILES = {
  index: (name: string) => /index\.html$/i.test(name),
  revised: (name: string, files: Files) => name.startsWith(files.revisedPrefix),
  picture: (name: string, files: Files) => name === files.chartPng || name === files.posterPng || name === files.menuPng || name === files.cardPng || name === files.comicPng || name === files.flowercardPng,
  /** Revision cards (plan-1.8.md H1): their PDF, before the pages they were printed from and before the quiz. */
  cards: (name: string, files: Files) => name === files.flashcardsPdf,
  /** A travel journal (plan-1.8.md H6): its PDF, before the page it was printed from. */
  journal: (name: string, files: Files) => name === files.journalPdf,
  /** A picture book (plan-1.8.md H4): its PDF, before its cover picture and the page it was printed from. */
  book: (name: string, files: Files) => name === files.bookPdf,
  page: (name: string) => /\.html?$/i.test(name),
  office: (name: string) => /\.(docx|xlsx|pptx|pdf)$/i.test(name),
  writeup: (name: string) => /\.md$/i.test(name),
  draft: (name: string) => /\.eml$/i.test(name),
  table: (name: string) => /\.(csv|txt)$/i.test(name),
};

export type TemplateSpec = {
  id: string;
  /** Where the work is done (road-to-1.4.md D3): the order is taken at home and carried to this shop. */
  shop: Shop;
  /**
   * The shop that finishes it (plan-1.8.md H4): the round is carried on there once it is laid out as a PDF (movesOn),
   * and its piece grows there. Without one, the work stays where it starts.
   */
  then?: StreetShop;
  /** Frame in assets/sprites/works.png for the works shelf. */
  icon: number;
  source?: SourceKind;
  /** Needs at least one photo among the files handed over. */
  photos?: boolean;
  /** What it asks for on top of the request itself. File names are quoted so they are unambiguous. */
  steps: (p: PromptParts) => string[];
  /** Whether a round of changes repeats the steps: research only says how to look things up, which a change rarely needs. */
  revise: boolean;
  /** Which kind of file its result is (MAIN_FILES). */
  main: keyof typeof MAIN_FILES;
  /** A piece the shop gathers after this many of this kind (growth.ts; assets/sprites/grow-<id>.png). */
  growth?: { id: string; at: number };
  /**
   * A piece that stands in the shop along the street that does this kind of work instead, after this many of this
   * kind (plan-1.8.md H5; towngrow.ts ROOM_WORK; assets/sprites/grow-<shop>-<id>.png). Only for a street shop's work.
   */
  roomGrowth?: { id: string; at: number };
  /** A neighbour who starts dropping in once there has been one (guests.ts). */
  guest?: GuestId;
  /** Layouts the slip offers besides the plain one (plan-1.8.md H6); `ui.templates.layout.<id>` names each. */
  layouts?: readonly TemplateLayout[];
};

/**
 * Files the edit template accepts, and how big they may be: text, and since road-to-1.3.md C3 Word, Excel, PowerPoint
 * and PDF (never their kinds with macros), up to the 20 MB a file handed over may be.
 */
export const EDITABLE = ['txt', 'md', 'html', 'htm', 'csv', 'json', 'docx', 'xlsx', 'pptx', 'pdf'];
export const MAX_EDIT_BYTES = 20 * 1024 * 1024;

/**
 * The travel guide as a journal (plan-1.8.md H6): one A4 page to print and take along, the route, a list for each day
 * and a map of the route drawn on the page itself. The shop has no way to take a picture of a web map, and a page that
 * loads one would not print offline, so the map is drawn.
 */
function journalSteps(language: string, files: Files): string[] {
  return [
    'This is a travel journal: the trip on one page, to print and take along.',
    `Make it as a single self-contained page "${files.journalPage}" for one A4 page, portrait: CSS inline, no web fonts, nothing the page loads from outside this folder.`,
    'Lay it out like a hand-kept journal, the parts side by side: the route at the top, a short list for each day (where to go, what to do, what to bring), and a small map of the route.',
    'Draw the map yourself in inline SVG: the places as dots roughly where they lie to each other, joined in the order of the trip, each with its name and the day it falls on. It is a sketch, never a web map or a picture of one.',
    'Send the researcher subagent to check what changes: opening hours, ticket prices, how to get there. Give each such fact its source and the date it was checked in small print, and remind the user to check again before setting off.',
    'If something cannot be found, say so instead of guessing.',
    `Write it in ${language}.`,
    `Save it as "${files.journalPdf}" with the mcp__nook-office__make_pdf tool.`,
    'When it is saved, look at it with the Read tool: check it is one page, nothing is cut off and nothing overlaps, and fix the page and save it again if not.',
    `In your final reply, say in ${language}, in one line, which days and places it covers.`,
  ];
}

/** What the edit template asks for, by the kind of file: text by hand, Office files by number with the edit tools, a PDF again as Word. */
function editSteps({ original, revised }: PromptParts): string[] {
  const kind = /\.(docx|xlsx|pptx|pdf)$/i.exec(original)?.[1].toLowerCase();
  const end = 'In your final reply, list the main changes in two to five short points.';
  if (!kind) {
    return [
      `The document to work on is "${original}" in this folder, a copy of the user's file.`,
      `Do not change "${original}". Write the edited version as "${revised}", in the same format.`,
      end,
    ];
  }
  if (kind === 'pdf') {
    return [
      `The document to work on is "${original}" in this folder, a PDF copy of the user's file. Read it with the Read tool, passing pages (at most 20 at a time).`,
      `A PDF cannot be changed as it is. Write the edited version as a Word document "${revised}" with the mcp__nook-office__make_docx tool, keeping its headings, paragraphs, lists and tables. Never write Office XML or a .docx by hand.`,
      'Say in your reply that the PDF has become a Word document.',
      end,
    ];
  }
  const what = { docx: 'paragraph', pptx: 'text box', xlsx: 'cell' }[kind];
  const steps = [
    `The document to work on is "${original}" in this folder, a copy of the user's file. Do not change it.`,
    `Read it with mcp__nook-office__read_document and numbered: true, then make the changes with mcp__nook-office__edit_${kind}, from "${original}" to "${revised}", every change in one call, each ${what} named by the number it showed. Never write Office XML or the file by hand.`,
  ];
  if (kind === 'docx') steps.push('Your changes show in Word as tracked changes the user can accept or reject one by one, so change only what the request asks for.');
  if (kind === 'xlsx') steps.push(`If edit_xlsx says it cannot change this workbook, write the changes down as "${revised.replace(/\.xlsx$/i, '.md')}" instead, as it tells you, and say so in your reply.`);
  return [...steps, end];
}

/** The flowers in season at the flower shop on `day` (plan-2.0.md J12), by their English names. */
const seasonal = (day: string): string[] => {
  const names = LOCALES.en.ui.flowers.names as Record<string, string>;
  const season = seasonOfDay(day);
  return FLOWERS.filter((f) => inSeason(f, season)).map((f) => names[f.id].toLowerCase());
};

/** A decoration plan's steps for the occasion picked on the slip (plan-2.0.md J14). */
const DECOR_FOR: Record<'birthday' | 'wedding' | 'plain', string> = {
  birthday: 'It is for a birthday: say whose and how old they turn if the user did, and plan around the cake table, a few bunches low enough to talk over, something for the birthday chair or place, and a corner for the photos.',
  wedding: 'It is for a wedding: plan the way in, the aisle or the walk to where the couple stand, an arch or backdrop there, the flowers on each guest table and the top table, the bride\'s or the couple\'s bouquets and buttonholes, and what can be moved from the ceremony to the meal.',
  plain: 'It is for a party or gathering of the user\'s own: read what kind from the request and plan for that.',
};

const office_ = (tool: string) => `mcp__nook-office__${tool}`;

export const TEMPLATES = [
  {
    id: 'page', shop: 'workshop', icon: 0, revise: true, main: 'index', growth: { id: 'monitor', at: 3 }, guest: 'mechanic',
    steps: () => [
      'Make it as a single self-contained page named "index.html": CSS and JavaScript inline, no build step, and it must work when opened straight from disk.',
      'Keep data in localStorage if the page needs to remember anything.',
    ],
  },
  {
    id: 'research', shop: 'home', icon: 1, revise: false, main: 'writeup', growth: { id: 'books', at: 2 }, guest: 'student',
    steps: ({ language, files }) => [
      'This is a research commission: do not make a web page.',
      `Send the researcher subagent to look it up, then write the findings in ${language} as two files.`,
      `"${files.summary}": a three-sentence summary first, then the key points as a list, each point followed by the numbers of its sources in brackets, such as [1][3], then the sources, numbered, with their links.`,
      `"${files.sources}": JSON, {"sources": [{"n": 1, "title": "the page's title", "url": "https://...", "checked": "YYYY-MM-DD, the day you looked", "quote": "a short line from the page (optional)"}], "unsourced": ["each conclusion you found no source for, word for word"]}.`,
      `Every key point needs at least one number. A conclusion you found no source for goes into "unsourced", and in the summary it is marked "${files.noSource}" instead of a number.`,
      'Never make up a link or a source: use only pages the search found or you opened this time.',
      'Say plainly where sources disagree or where you are unsure.',
    ],
  },
  {
    id: 'edit', shop: 'home', icon: 2, revise: true, main: 'revised', source: { kind: 'file', extensions: EDITABLE, maxBytes: MAX_EDIT_BYTES },
    steps: editSteps,
  },
  {
    id: 'tidy', shop: 'home', icon: 3, revise: true, main: 'writeup', source: { kind: 'folder' },
    steps: ({ language, files, sourceName }) => [
      `"${files.listing}" lists what is in the user's folder "${sourceName}": relative path, size in bytes, last modified date. Folders end with "/".`,
      'You cannot see that folder and must not try to look for it. Work only from the list.',
      `Write a plan for tidying it up as "${files.tidyPlan}" in ${language}: a suggested folder layout, which files go where,`,
      'and anything that looks like a duplicate, an old version or a leftover worth a look.',
      'Do not move, rename or delete anything: the user carries out the plan themselves.',
    ],
  },
  {
    id: 'letter', shop: 'home', icon: 5, revise: true, main: 'table', growth: { id: 'letters', at: 2 },
    steps: ({ language, files }) => [
      'This is a letter or an email: do not make a web page.',
      `Write it as "${files.letter}" in ${language}, as plain text the user can copy straight into an email or onto paper.`,
      'If it is an email, put a short subject line first, marked as the subject. Match the tone to who it is for; keep it warm and to the point.',
      'Where you need a fact you do not have (a date, a name, an amount), leave a clear blank in square brackets instead of making it up.',
      'Do not send it anywhere: the user sends it themselves.',
    ],
  },
  {
    id: 'sheet', shop: 'print', icon: 6, revise: true, main: 'office', growth: { id: 'ledger', at: 2 },
    steps: ({ language, files }) => [
      'This is a table: do not make a web page.',
      `Build it with the mcp__nook-office__make_xlsx tool as "${files.sheet}": give the tool the structure (sheets, columns with their formats, rows) and it makes the Excel file. Never write Office XML or an .xlsx by hand, and do not make a CSV.`,
      'Put the column names in the first row and keep that row in view (freezeHeader). Leave rows for the user to fill in where that is the point of the table.',
      'Where a total or a sum helps, use a formula cell such as {"f": "=SUM(B2:B20)"} so it updates as the user fills it in. Formulas use only this workbook. Give each column its format: money, number, date, percent or text.',
      `Write the column names and any example rows in ${language}.`,
    ],
  },
  {
    id: 'plan', shop: 'home', icon: 7, revise: true, main: 'writeup', growth: { id: 'calendar', at: 1 },
    steps: ({ language, files }) => [
      'This is a plan: do not make a web page.',
      `Write it as "${files.plan}" in ${language}: one line on the goal first, then the plan as a table by day or by week (whichever fits),`,
      'then a short checklist of what to prepare. Keep each step small enough to do in one sitting, and leave some slack for missed days.',
      'If something depends on the user (their free time, a budget, a level), say what you assumed in one line at the top.',
    ],
  },
  {
    id: 'album', shop: 'studio', icon: 8, revise: true, main: 'index', photos: true, growth: { id: 'album', at: 1 }, guest: 'granny',
    steps: ({ files }) => [
      `Make a little photo album as a single self-contained page named "index.html", using the photos in the folder "${files.materials}".`,
      `Show the photos straight from that folder with relative paths (for example "${files.materials}/photo.jpg"); do not copy, resize or change them.`,
      'Look at each photo first so the order, the captions and the title fit what is in them. Keep captions short and kind; do not guess names of people.',
      'CSS and JavaScript inline, no build step; it must work when opened straight from disk. Clicking a photo shows it large.',
    ],
  },
  {
    id: 'resume', shop: 'print', icon: 9, revise: true, main: 'page', growth: { id: 'briefcase', at: 1 },
    steps: ({ language, files }) => [
      'This is a résumé: one page, made to be printed.',
      `Make it as a single self-contained page named "${files.resume}": CSS inline, laid out for one A4 page, with print styles so that the browser's "Print to PDF" gives one clean page.`,
      `When the page is done, also save it as "${files.resumePdf}" with the mcp__nook-office__make_pdf tool, so the user has a file ready to send.`,
      `If the user handed anything over in "${files.materials}" (an old résumé, a list of what they have done), read it first and build on it.`,
      'Never invent experience, schools, dates, job titles or numbers. Where something is missing, leave a clear blank in square brackets for the user to fill in.',
      `Write it in ${language}. In your final reply, say in one or two sentences which kind of job you shaped it for.`,
    ],
  },
  {
    id: 'notes', shop: 'home', icon: 10, revise: true, main: 'writeup', growth: { id: 'readinglamp', at: 1 },
    steps: ({ language, files }) => [
      'These are reading notes: do not make a web page.',
      `Write them as "${files.notes}" in ${language}, in Markdown: a short paragraph on what the book is about, then the main ideas as a list, then quotations, then a few questions to think about.`,
      `Quote only from what the user handed over in "${files.materials}", word for word, and say where each quotation came from. Never quote the book from memory; if there is nothing to quote from, leave the quotations out and say so.`,
      'If you need basic facts about the book (its author, the year), send the researcher subagent to check them; if they cannot be found, say so instead of guessing.',
    ],
  },
  {
    id: 'travel', shop: 'home', icon: 11, revise: true, main: 'index', growth: { id: 'postcards', at: 1 }, layouts: ['journal'],
    steps: ({ language, files, layout }) => layout === 'journal' ? journalSteps(language, files) : [
      'This is a travel guide.',
      'Make it as a single self-contained page named "index.html": CSS and JavaScript inline, no build step, and it must work when opened straight from disk.',
      'Lay it out day by day, then a budget table, then a packing list. For each place give a link to it on a map; do not embed maps.',
      'Send the researcher subagent to check what changes: opening hours, ticket prices, how to get there. Next to each such fact give its source and the date it was checked, and remind the user to check again before setting off.',
      'If something cannot be found, say so instead of guessing.',
      `Write it in ${language}.`,
    ],
  },
  {
    id: 'tool', shop: 'workshop', icon: 12, revise: true, main: 'page', growth: { id: 'toolbox', at: 1 },
    steps: ({ language, files }) => [
      'This is a small tool.',
      `If it can work inside a browser (reading files the user picks, changing text, working with a table, calculating), make it as a single self-contained page named "${files.tool}": CSS and JavaScript inline, no build step, working straight from disk. It reads only the files the user picks on the page and offers its results as a download.`,
      `Only if it must change files on the computer (renaming or moving them, say), write a PowerShell script named "${files.toolScript}" instead, and next to it "${files.toolLauncher}", which runs it with a double click: powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0${files.toolScript}".`,
      'Such a script only lists what it would do, and changes nothing until it is run again with -Apply. It never deletes anything.',
      `Try it only on sample files you make in a folder named "${files.toolSamples}" inside this folder. Never point it at the user's own files.`,
      `In your final reply, say in ${language} how to use it, in two or three short steps.`,
    ],
  },
  {
    id: 'document', shop: 'print', icon: 13, revise: true, main: 'office',
    steps: ({ language, files }) => [
      'This is a Word document: do not make a web page.',
      `Build it with the mcp__nook-office__make_docx tool as "${files.document}" in ${language}: give the tool the structure (a title, headings, paragraphs, lists, tables, pictures from this folder) and it makes the file. Never write Office XML or a .docx by hand.`,
      'Shape it for what it is for: a report opens with a short summary, a notice says what, when and where first, a manual goes step by step in numbered lists.',
      `If the user handed anything over in "${files.materials}", read it first (mcp__nook-office__read_document reads Word, Excel and PowerPoint files) and build on it.`,
      'Where you need a fact you do not have (a date, a name, an amount), leave a clear blank in square brackets instead of making it up.',
    ],
  },
  {
    id: 'slides', shop: 'print', icon: 14, revise: true, main: 'office',
    steps: ({ language, files }) => [
      'This is a slide deck: do not make a web page.',
      `Build it with the mcp__nook-office__make_pptx tool as "${files.slides}" in ${language}: give the tool the structure (a title slide, then one idea per slide, pictures from this folder, notes for the speaker) and it makes the file. Never write Office XML or a .pptx by hand.`,
      'Keep each slide to a few short bullets, and put what the speaker says in the notes.',
      `If the user handed anything over in "${files.materials}", read it first (mcp__nook-office__read_document reads Word, Excel and PowerPoint files) and build on it.`,
      'Never invent figures, quotations or dates. Where one is missing, leave a clear blank in square brackets.',
    ],
  },
  {
    id: 'chart', shop: 'studio', icon: 15, revise: true, main: 'picture',
    steps: ({ language, files }) => [
      'This is a chart, drawn as a picture.',
      `Read the data first: what the user wrote in the request, or the table they handed over in "${files.materials}" (mcp__nook-office__read_document reads Excel files; read a CSV as text).`,
      `Draw it as a single self-contained page "${files.chartPage}" holding one inline SVG: no scripts from the web, no web fonts, nothing the page loads from outside this folder.`,
      'Pick the kind of chart that fits the data: bars to compare amounts, a line for change over time, a share of a whole only when the parts really add up to it.',
      'Copy every number exactly as they are in the data. Never make up a number, round one off differently or fill in a missing one; leave a gap and say so.',
      'Axes of amounts start at zero. Give the chart a title, name each axis with its units, label the values, and put where the data came from in small print at the bottom.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.chartPng}" with the mcp__nook-office__render_png tool, at 1200 by 800 unless the user asked for another size, with the page laid out to fill exactly that.`,
      'When it is saved, look at it with the Read tool: check nothing is cut off or overlapping and every number matches the data, and fix the page and draw it again if not.',
    ],
  },
  {
    id: 'poster', shop: 'studio', icon: 16, revise: true, main: 'picture',
    steps: ({ language, files }) => [
      'This is a poster, drawn as a picture.',
      'Pick its size from what it is for: A4 for printing, 794 by 1123; a square for a social post, 1080 by 1080; a wide one for a screen, 1920 by 1080. A4 if the request does not say.',
      `Lay it out as a single self-contained page "${files.posterPage}" exactly that size: CSS inline, no web fonts, nothing the page loads from outside this folder. Use photos the user handed over in "${files.materials}" by relative path; do not copy or change them.`,
      'Make the main message the biggest thing on it, then what, when and where. Keep the words few.',
      'Never make up a date, a time, a place, a price or a name. Where one is missing, leave a clear blank in square brackets.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.posterPng}" with the mcp__nook-office__render_png tool at that size. For an A4 poster, also save it as "${files.posterPdf}" with the mcp__nook-office__make_pdf tool, so it can be printed.`,
      'When it is saved, look at it with the Read tool: check nothing is cut off, overlapping or too small to read, and fix the page and draw it again if not.',
    ],
  },
  // The bakery's two kinds (plan-1.6.md F1). A menu is drawn like a poster, and every dish and price on it is the user's own.
  {
    id: 'menu', shop: 'bakery', icon: 17, revise: true, main: 'picture', growth: { id: 'chalkboard', at: 1 }, guest: 'cook',
    steps: ({ language, files }) => [
      'This is a menu or a price list, drawn as a picture.',
      `Read the dishes and prices first: what the user wrote in the request, or what they handed over in "${files.materials}" (an old menu as a photo or a PDF, which the Read tool reads; a table, which mcp__nook-office__read_document reads).`,
      'Pick its size from what it is for: A4 to print or lay on the table, 794 by 1123; a square for a social post, 1080 by 1080; a wide one for a screen in the shop, 1920 by 1080. A4 if the request does not say.',
      `Lay it out as a single self-contained page "${files.menuPage}" exactly that size: CSS inline, no web fonts, nothing the page loads from outside this folder.`,
      'Put the name of the place at the top, then the dishes in groups under short headings (what to start with, mains, sweets, drinks, or the groups the user gave), each dish on its own line with its price lined up on the right.',
      'Copy every dish and every price exactly as the user gave them, in their currency. Never make up a dish, a price, an opening time or what is in a dish. Where a price is missing, leave a clear blank in square brackets.',
      'If the user marks dishes as spicy, meatless or holding something people are allergic to, show it with a small mark next to the dish and say what each mark means at the bottom. Add no mark they did not give.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.menuPng}" with the mcp__nook-office__render_png tool at that size, and as "${files.menuPdf}" with the mcp__nook-office__make_pdf tool, so it can be printed.`,
      'When it is saved, look at it with the Read tool: check nothing is cut off, overlapping or too small to read and every price matches what the user gave, and fix the page and draw it again if not.',
    ],
  },
  {
    id: 'recipe', shop: 'bakery', icon: 18, revise: true, main: 'office', growth: { id: 'cookbook', at: 2 }, guest: 'lodger',
    steps: ({ language, files }) => [
      'This is a recipe someone will cook from, as a Word document: do not make a web page.',
      `Build it with the mcp__nook-office__make_docx tool as "${files.recipe}" in ${language}: give the tool the structure and it makes the file. Never write Office XML or a .docx by hand.`,
      'Open with the name of the dish and one line on what it is, then how many it feeds and how long it takes, the work and the cooking apart.',
      'Then what goes in, as a list, each with its amount and unit; then the steps, numbered, one thing to do in each, with the heat, the time and how to tell it is done (the colour, how it feels, how it smells).',
      'End with a short section on what to watch out for: where it goes wrong, what can be made ahead, how long it keeps and how.',
      'Use the amounts and the way of doing it the user gave. Where they gave no amounts, use everyday ones for a home kitchen and say near the top that they are a starting point to adjust to taste.',
      'Say plainly where meat, fish or eggs must be cooked through, and name what in it people are often allergic to (nuts, wheat, milk, eggs, shellfish and the like). Never claim it is good for health or for losing weight.',
      `If the user handed anything over in "${files.materials}" (a handwritten card as a photo, their own notes), read it first and keep their way of making it.`,
      `In your final reply, say in ${language}, in one line, how many it feeds and how long it takes.`,
    ],
  },
  // The post office's two kinds (plan-1.6.md F2). A card is drawn like the menu; a newsletter is a Word document with a PDF
  // beside it for the notice board, and every date and name in it is the user's own.
  {
    id: 'card', shop: 'post', icon: 19, revise: true, main: 'picture', growth: { id: 'cardline', at: 1 }, guest: 'florist',
    steps: ({ language, files }) => [
      'This is a greeting card for one person or one occasion, drawn as a picture.',
      'Read the request first: what the day is (a birthday, a wedding, a new baby, a thank-you, a holiday), who it is for and who it is from, and the words the user wants on it.',
      'Pick its size from how it will be sent: a postcard to print, 1748 by 1240 (A6 lying down); a square to send on the phone, 1080 by 1080. The postcard if the request does not say.',
      `Lay it out as a single self-contained page "${files.cardPage}" exactly that size: CSS inline, no web fonts, nothing the page loads from outside this folder. Use a photo the user handed over in "${files.materials}" by relative path; do not copy or change it.`,
      'Give it one clear greeting as the biggest thing on it, the user\'s own words under it, and who it is from at the bottom. Draw the decoration with CSS shapes and colours that suit the day; keep it calm and let the words breathe.',
      'Use the words the user gave, as they gave them. Where they gave none, write one or two plain warm lines for the day, no longer than a short sentence each. Never make up a name, an age, a date or a shared memory.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.cardPng}" with the mcp__nook-office__render_png tool at that size, and as "${files.cardPdf}" with the mcp__nook-office__make_pdf tool, so it can be printed.`,
      'When it is saved, look at it with the Read tool: check nothing is cut off, overlapping or too small to read and every name is spelled as the user gave it, and fix the page and draw it again if not.',
    ],
  },
  {
    id: 'newsletter', shop: 'post', icon: 20, revise: true, main: 'office', growth: { id: 'newsletters', at: 2 }, guest: 'organizer',
    steps: ({ language, files }) => [
      'This is a short newsletter for a building, a club, a class or a street: one issue, as a Word document with a PDF to pin up.',
      `Read what this issue covers first: what the user wrote in the request, or what they handed over in "${files.materials}" (notes, a list of dates, photos; the Read tool reads pictures and PDFs, and mcp__nook-office__read_document reads Word and Excel files).`,
      `Build it with the mcp__nook-office__make_docx tool as "${files.newsletter}" in ${language}: give the tool the structure and it makes the file. Never write Office XML or a .docx by hand.`,
      'Open with the name of the newsletter and the issue (the month, or the number the user gave), then each piece of news under its own short heading, the most important first, a few sentences each.',
      'Put every date, time and place in a short list of what is coming up at the end, so it can be read at a glance. Add a line on who to ask, only if the user gave one.',
      'Write only what the user gave. Never make up an event, a date, a time, a place, a name or a number. Where one is missing, leave a clear blank in square brackets.',
      `Then lay the same issue out as a single self-contained page "${files.newsletterPage}" for A4, CSS inline, no web fonts, nothing the page loads from outside this folder, and save it as "${files.newsletterPdf}" with the mcp__nook-office__make_pdf tool, for the notice board.`,
      `In your final reply, say in ${language}, in one line, which issue it is and how many pieces of news are in it.`,
    ],
  },
  // Revision cards (plan-1.8.md H1): a set of cards to print and cut apart, and a one-page quiz with its answers on the
  // back, both made from what the user is studying and from nothing else.
  {
    id: 'flashcards', shop: 'home', icon: 21, revise: true, main: 'cards', growth: { id: 'cardstack', at: 1 }, guest: 'pupil',
    steps: ({ language, files }) => [
      'These are revision cards and a short quiz for someone getting ready for a test, made to be printed.',
      `Read the material first: what the user handed over in "${files.materials}" (handouts, notes, a chapter; the Read tool reads text, pictures and PDFs, and mcp__nook-office__read_document reads Word, Excel and PowerPoint files), or the text in the request. If there is nothing to work from, ask for it in your reply instead of making cards from memory.`,
      'Every question and every answer must come from that material. Never add a fact it does not hold, and never correct it from memory; if something in it looks wrong, keep it as it is and say so in your reply.',
      'Pick what is worth remembering: terms and what they mean, names, dates, causes and what they led to, steps in order. One card for each, from 12 to 40 cards, fewer for a short text. A question asks one thing; its answer is a few words or one short sentence.',
      'Write them in the language of the material, unless the request asks for another.',
      `Lay the cards out as a single self-contained page "${files.flashcardsPage}" for A4: CSS inline, no web fonts, nothing the page loads from outside this folder. Eight cards to a sheet, two across and four down, each the same size with a dashed border to cut along and its number in a corner.`,
      'Follow each sheet of questions with a sheet of their answers, the two columns swapped, so that printed on both sides and flipped on the long edge every answer lands on the back of its question. Never let a card break across two pages.',
      `Save it as "${files.flashcardsPdf}" with the mcp__nook-office__make_pdf tool.`,
      `Then the quiz: ten questions on what matters most in the material, mixing a few kinds (one of four, true or false, fill in the blank, a short answer), as a page "${files.quizPage}" for A4 with the same rules. The first page holds the ten questions with room to write; the second holds the answers, numbered, each with one line on where in the material it comes from, so it prints on the back.`,
      `Save it as "${files.quizPdf}" with the mcp__nook-office__make_pdf tool.`,
      'When both are saved, look at them with the Read tool: check no card is cut off, every answer sits behind its question and the quiz fits on two pages, and fix the pages and save them again if not.',
      `In your final reply, say in ${language}, in one line, how many cards there are and what the quiz covers.`,
    ],
  },
  // A family ledger (plan-1.8.md H5): an Excel workbook a household keeps its accounts in, a sheet a month, made in the
  // print shop. Its piece, a ledger on the counter, stands in the print shop rather than at home.
  {
    id: 'ledgerbook', shop: 'print', icon: 22, revise: true, main: 'office', roomGrowth: { id: 'ledgerbook', at: 1 }, guest: 'bookkeeper',
    steps: ({ language, files }) => [
      'This is a family ledger: an Excel workbook a household keeps its accounts in, filled in by hand through the year. Do not make a web page.',
      `Build it with the mcp__nook-office__make_xlsx tool as "${files.ledgerbook}": give the tool the structure (sheets, columns, rows, lists and charts) and it makes the file. Never write Office XML or an .xlsx by hand, and do not make a CSV.`,
      'Make one sheet for each month, named after it, for twelve months from the month the request names (January if it names none); then a sheet for the whole year; then a categories sheet. Write the first month out in full and each later one in a single line like it, {name, like: the first month\'s name}, so the whole book goes in one call.',
      'The categories sheet lists the categories of money in and money out, one to a row with whether each is in or out, and rows left free below for more: the user changes them there, never in the month sheets. Take them from the request, or pick a few everyday ones for a household.',
      'Each month sheet has a row for each entry: the date, what it was, its category, money in, money out and a note, with the header kept in view (freezeHeader). The category column offers a drop-down list of the names on the categories sheet (the column\'s list).',
      'Beside the entries stands a summary that works itself out as the month fills in: money in, money out and what is left, then the spending by category. Each category\'s line takes its name from the categories sheet by formula and its amount is a SUMIF over the month, so a category renamed or added turns up by itself; with IF, a line for an empty slot stays empty instead of showing 0. Every SUM and SUMIF over the entries reaches to row 500, as far down as the drop-down list does, so a busy month never runs past them.',
      'Draw a pie chart of the spending by category on each month sheet, next to its summary. The year sheet takes each month\'s totals by formula, adds up the year, and has a column chart of the spending month by month.',
      'Formulas use only this workbook. Give each column its format: date, money or text. A cell left empty is null.',
      'Leave every entry row empty: the empty book is the finished piece, ready to fill in. Put in no example entries unless the request gives real ones.',
      `Write every sheet name, header, label and category in ${language}.`,
      'When it is saved, read it back with mcp__nook-office__read_document and check that each summary formula points at the right cells and that each chart and drop-down list draws from the right range, and make it again if not.',
      `In your final reply, say in ${language}, in one line, which months it covers and which categories it starts with.`,
    ],
  },
  // A small game (plan-1.8.md H2): one page that plays in a browser with no network, made in the workshop. Its piece, a
  // little game machine, stands in the workshop.
  {
    id: 'minigame', shop: 'workshop', icon: 23, revise: true, main: 'page', roomGrowth: { id: 'arcade', at: 1 }, guest: 'dad',
    steps: ({ language, files }) => [
      'This is a small game to play in a browser, the size of one sitting: matching pairs, whack-a-mole, snake and the like. Do not make a tool or a page of text.',
      `Make it as a single self-contained page "${files.minigame}": CSS and JavaScript inline, no libraries, no build step, no web fonts, nothing loaded from outside this folder. It must work when opened straight from disk with no network.`,
      'Give it a title, one line on how to play, a start button, a score in view and a way to play again when a round ends. It plays with a mouse or a finger, and with the keyboard too if the game needs keys.',
      'Pitch it for whoever the request says will play: for a child, big pieces, a gentle pace, nothing frightening, and no clock that punishes.',
      'It keeps nothing and sends nothing: no network, no storage beyond the page while it is open.',
      `When it is written, save a picture of its first screen as "${files.minigamePng}" with the mcp__nook-office__render_png tool at 800 by 600, and look at it with the Read tool: check the title, the line on how to play and the start button all show and nothing overlaps, and fix the page and draw it again if not.`,
      'When you ask the reviewer to check the game, give them that picture of its first screen too.',
      `In your final reply, say in ${language}, in one line, what the game is and how to play it.`,
    ],
  },
  // A four-panel comic (plan-1.8.md H3): drawn in the studio as one long picture and a PDF. Its piece, a strip of panels,
  // hangs on the studio's wall.
  {
    id: 'comic', shop: 'studio', icon: 24, revise: true, main: 'picture', roomGrowth: { id: 'strip', at: 1 }, guest: 'editor',
    steps: ({ language, files }) => [
      'This is a four-panel comic strip, drawn as one long picture.',
      'Plan it first: four panels that tell one small story, a setting up, a building, a turn and the punchline in the last. Use the user\'s own words for the dialogue where they give them; where they do not, ask the designer subagent to write it, a line or two to a bubble.',
      `Lay it out as a single self-contained page "${files.comicPage}" 800 pixels wide and 3200 high: the four panels one under another, each 800 by 800 with the same border and the same gap between them. CSS inline, no web fonts, nothing the page loads from outside this folder.`,
      'Draw each panel yourself in inline SVG: simple shapes and flat colours, and the same characters looking the same in every panel. Put the dialogue in speech bubbles over the drawing, each pointing at whoever says it, the words well inside the bubble and the bubble inside its panel.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.comicPng}" with the mcp__nook-office__render_png tool at 800 by 3200, and as "${files.comicPdf}" with the mcp__nook-office__make_pdf tool.`,
      'When it is saved, look at it with the Read tool: check the four panels line up, no word runs out of its bubble and no bubble out of its panel, and fix the page and draw it again if not.',
      `In your final reply, say in ${language}, in one line, what happens in the strip.`,
    ],
  },
  // A picture book (plan-1.8.md H4): drawn in the studio, then carried to the print shop and laid out there as a landscape
  // PDF. Its piece, a little book, sits on the print shop's windowsill.
  {
    id: 'picturebook', shop: 'studio', then: 'print', icon: 25, revise: true, main: 'book', roomGrowth: { id: 'book', at: 1 }, guest: 'mum',
    steps: ({ language, files }) => [
      'This is a picture book for a child, read aloud at bedtime: a cover and about eight pages, each a picture with a short passage of the story.',
      'Start from what the user gives: an opening to carry on, or only the child\'s name and what they love. Keep it gentle, with no villain and nothing frightening, and let it wind down to something calm at the end.',
      'Before drawing, ask the designer subagent for one description of each character, their shape, colours and clothes, and for the palette. Draw every page from that one description, so each character looks the same on every page.',
      `Lay it out as a single self-contained page "${files.bookPage}": the cover first, then one section to a page of the book, each the size of a sheet of A4 landscape (@page size A4 landscape, margin 0) with a page break after it. CSS inline, no web fonts, nothing the page loads from outside this folder.`,
      `The cover has the title and under it one line for the child, in ${language} only: never both languages. In Chinese it is "给" and the child's name, in English "For" and the child's name. With no name given, write it to "you". Use the child's name in the story too.`,
      'Draw each picture yourself in inline SVG: simple shapes and soft flat colours. Set the passage in large type that is easy to read aloud, no more than three short sentences to a page, clear of the picture.',
      `Write every word in the book in ${language}.`,
      `Save the cover as "${files.bookPng}" with the mcp__nook-office__render_png tool at 1123 by 794, and look at it with the Read tool: check the title and the line for the child show whole, and fix the page and draw it again if not.`,
      `Then lay the book out as "${files.bookPdf}" with the mcp__nook-office__make_pdf tool, one page of the book to a sheet: that part is the print shop's.`,
      'When you ask the reviewer to check the book, give them the picture of its cover too.',
      `In your final reply, say in ${language}, in one line, what the story is about and who it is for.`,
    ],
  },
  // A repair (plan-1.8.md H9): a code repository the user lends, worked on in a worktree on a branch of its own, so
  // their branches and remotes are never touched. The shop commits the work and writes the review sheet (main/repair.ts).
  {
    id: 'repair', shop: 'workshop', icon: 26, revise: false, main: 'writeup', source: { kind: 'repo' },
    steps: ({ language, files, sourceName }) => [
      `The user lent the shop their code repository. It is checked out in the folder "${sourceName}" here, on a branch of its own made for this commission. Work only inside that folder.`,
      'Read what you need to understand the code before you change it. Keep the change as small as the request allows, in the style the code already has.',
      'Leave git to the shop: do not commit, switch, make or move branches, reset, merge, rebase, stash, tag or push, and do not touch remotes. git status, diff, log and show are fine. The shop commits your work on the branch when you finish.',
      `If the project has tests, run them after the change and fix what your change broke. Run them as one command on its own line, cd "${sourceName}" && <the test command>: the user is asked before each test run, so put nothing else on that line. Install nothing new unless the tests cannot run without it.`,
      `When you are done, write "${files.repairNotes}" here, beside that folder and not inside it, as JSON: {"changes": [{"file": "<its path inside the repository, with />", "why": "<one sentence in ${language}>"}], "tests": {"ran": true or false, "command": "<the command you ran>", "passed": true or false, "note": "<one sentence in ${language}>"}}, with one entry for each file you changed, added or deleted.`,
      `In your final reply, say in ${language}, in one or two lines, what was wrong and what you changed.`,
    ],
  },
  // The river street's two kinds (plan-2.0.md J4). A flower card is a little card tucked in with a bouquet, drawn as a
  // picture like the post office's cards; its piece, a rack of cards, stands on the flower shop's wall.
  {
    id: 'flowercard', shop: 'flowershop', icon: 27, revise: true, main: 'picture', roomGrowth: { id: 'cardrack', at: 1 },
    steps: ({ language, files }) => [
      'This is a small card to tuck in with a bouquet of flowers, drawn as a picture: a few words, who it is for and who it is from.',
      'Read the request first: who the flowers are for, who sends them, what the occasion is (a birthday, a thank-you, getting well, sorry, just because) and the words the user wants on it.',
      `Lay it out as a single self-contained page "${files.flowercardPage}" 900 pixels wide and 600 high, the shape of a card lying down: CSS inline, no web fonts, nothing the page loads from outside this folder.`,
      'Put the message in the middle as the biggest thing on it, "To" and the name above it and "From" and the name below. Draw one flower or a small sprig in a corner in inline SVG, simple shapes and soft flat colours, and leave the rest of the card plain.',
      'Use the words the user gave, as they gave them. Where they gave none, write one or two plain warm lines for the occasion, no longer than a short sentence each. Never make up a name, a date or a shared memory; where a name is missing, leave a clear blank in square brackets.',
      `Write every word on it in ${language}.`,
      `Then save it as "${files.flowercardPng}" with the mcp__nook-office__render_png tool at 900 by 600, and as "${files.flowercardPdf}" with the mcp__nook-office__make_pdf tool, so it can be printed.`,
      'When it is saved, look at it with the Read tool: check nothing is cut off or overlapping and every name is spelled as the user gave it, and fix the page and draw it again if not.',
      `In your final reply, say in ${language}, in one line, who the card is for and what it says.`,
    ],
  },
  // A book list (plan-2.0.md J4): a reading list drawn up at the bookshop, as a Word document with a PDF beside it. Every
  // book on it must be real, so the researcher checks each one. Its piece, a board of lists, hangs on the bookshop's wall,
  // and it is what brings Uncle Page by to visit (J3).
  {
    id: 'booklist', shop: 'bookshop', icon: 28, revise: true, main: 'office', roomGrowth: { id: 'listboard', at: 1 }, guest: 'bookseller',
    steps: ({ language, files }) => [
      'This is a book list: a reading list for one person or one subject, as a Word document with a PDF to print.',
      `Read the request first: who it is for (their age, what they already like), what it is about, and how many books they want. Read what the user handed over in "${files.materials}" too, if anything: a list of books already read, a syllabus.`,
      'Eight books unless the request asks for another number, and never more than fifteen. Group them into two to four short sections, by theme or from easiest to hardest, with a heading each.',
      'List only books that really exist. Ask the researcher subagent to check every title, its author and the year it first came out, and drop any it cannot find. Never make up a book, an author, a year or a quotation.',
      'For each book give its title, author and year, then one or two sentences on what it is and why it suits this reader. Say nothing about prices, editions or where to buy it.',
      `Build it with the mcp__nook-office__make_docx tool as "${files.booklist}" in ${language}: give the tool the structure and it makes the file. Never write Office XML or a .docx by hand. Keep each book's title as it was published, and give its title in ${language} as well where a published translation has one.`,
      `Then lay the same list out as a single self-contained page "${files.booklistPage}" for A4, CSS inline, no web fonts, nothing the page loads from outside this folder, and save it as "${files.booklistPdf}" with the mcp__nook-office__make_pdf tool.`,
      `In your final reply, say in ${language}, in one line, who the list is for and how many books are on it.`,
    ],
  },
  // A bouquet list (plan-2.0.md J14): the bouquets for a festival or a gathering, as a workbook with a PDF, from what is
  // in season at the flower shop that day.
  {
    id: 'bouquets', shop: 'flowershop', icon: 29, revise: true, main: 'office',
    steps: ({ language, files, today }) => [
      'This is a bouquet list: the bouquets for one occasion (a festival, a party, a round of thank-yous), as an Excel workbook with a PDF to print.',
      'Read the request first: the occasion, how many bouquets and who each is for, the colours or flowers wanted, and any budget.',
      ...(today ? [`In season at the flower shop today: ${seasonal(today).join(', ')}. Build the bouquets from these; name a flower out of season only as a dearer choice, and say so.`] : []),
      'The first sheet has one row per bouquet: who or what it is for, the main flowers with how many stems of each, the filler and greenery, the colours, the wrapping, and the size (small, medium or large). The second sheet adds up the stems of each flower across every bouquet, to order from.',
      'Never make up a price. Only when the user gives a budget, add a column splitting it between the bouquets as a rough guide, and say it is one.',
      `Build it with the ${office_('make_xlsx')} tool as "${files.bouquetsXlsx}" in ${language}, both sheets named. Never write Office XML or an .xlsx by hand.`,
      `Then lay the same list out as a single self-contained page "${files.bouquetsPage}" for A4, CSS inline, no web fonts, nothing the page loads from outside this folder, and save it as "${files.bouquetsPdf}" with the ${office_('make_pdf')} tool.`,
      `In your final reply, say in ${language}, in one line, what the list is for and how many bouquets are on it.`,
    ],
  },
  // A decoration plan (plan-2.0.md J14): a birthday's or a wedding's flowers and setting-up, as a document, a floor plan
  // drawn as a picture and a PDF.
  {
    id: 'decor', shop: 'flowershop', icon: 30, revise: true, main: 'office', layouts: ['birthday', 'wedding'],
    steps: ({ language, files, layout }) => [
      'This is a decoration plan: how to dress a room or a garden for one occasion with flowers and a few simple things, as a Word document with a floor plan and a PDF.',
      DECOR_FOR[layout === 'birthday' || layout === 'wedding' ? layout : 'plain'],
      'Read the request for the place, how many people, the date and time of year, the colours and the budget. Where the user did not say how big the room is or how many are coming, leave a clear blank in square brackets instead of a number; never make one up.',
      'The document has three parts: what to get, with how many of each (flowers by stems, vases, ribbon, candles, anything else); what goes where; and a timetable for the day, from setting up to clearing away.',
      `Build it with the ${office_('make_docx')} tool as "${files.decorPlan}" in ${language}. Never write Office XML or a .docx by hand.`,
      `Draw the floor plan as a single self-contained page "${files.decorFloor}", 1200 pixels wide and 800 high: the room from above in inline SVG, simple shapes for the tables, the door and where the flowers stand, each labelled in ${language}, CSS inline, no web fonts, nothing the page loads from outside this folder. Save it as "${files.decorFloorPng}" with the ${office_('render_png')} tool at 1200 by 800, then look at it with the Read tool and fix anything cut off or overlapping.`,
      `Then save the floor plan page as "${files.decorPdf}" with the ${office_('make_pdf')} tool, so it can be printed beside the document.`,
      `In your final reply, say in ${language}, in one line, what the plan is for and roughly how many stems it needs.`,
    ],
  },
  // A book club's discussion guide (plan-2.0.md J14): one book, as a Word document with a PDF, its facts checked.
  {
    id: 'bookclub', shop: 'bookshop', icon: 31, revise: true, main: 'office',
    steps: ({ language, files }) => [
      'This is a book club guide: how to run one meeting about one book, as a Word document with a PDF to print.',
      'Read the request first: the book, how many are coming, how long the meeting is (60 to 90 minutes unless the request says otherwise) and whether everyone will have finished it.',
      'Ask the researcher subagent to check the title, the author and the year it first came out. If the book cannot be found, say so in your final reply and stop.',
      'The guide has: a few lines on the book and its author; a plan for the meeting, minute by minute; eight to twelve questions in two or three groups, from easy to deep; one small thing to do together; and, last and marked as such, the questions that would spoil the ending, so a club still reading can stop before them.',
      'Never make up a quotation. Quote a line only if you are sure of its wording; otherwise say what happens in your own words.',
      `Build it with the ${office_('make_docx')} tool as "${files.bookclub}" in ${language}. Never write Office XML or a .docx by hand.`,
      `Then lay the same guide out as a single self-contained page "${files.bookclubPage}" for A4, CSS inline, no web fonts, nothing the page loads from outside this folder, and save it as "${files.bookclubPdf}" with the ${office_('make_pdf')} tool.`,
      `In your final reply, say in ${language}, in one line, which book the guide is for and how many questions it has.`,
    ],
  },
  // A home library list (plan-2.0.md J14): the books on someone's shelves, from photos or a list, as a workbook with a PDF.
  {
    id: 'homelibrary', shop: 'bookshop', icon: 32, revise: true, main: 'office',
    steps: ({ language, files }) => [
      `This is a home library list: every book on the user's shelves, as an Excel workbook with a PDF to print. Read what they handed over in "${files.materials}": photos of the shelves, a typed list, or a spreadsheet.`,
      'Read every spine or line you can. Never guess a title or an author you cannot read: put it on its own sheet, "To check", with the photo it is in and where on the shelf.',
      'The first sheet has one row per book: title, author, kind (novel, history, cookery, children\'s and so on), where it is (the room or the shelf, if the user said or the photo shows), and whether it has been read, if the user said. Sort it by kind, then by author. The second sheet counts the books of each kind.',
      `Build it with the ${office_('make_xlsx')} tool as "${files.homelibraryXlsx}" in ${language}, every sheet named. Never write Office XML or an .xlsx by hand.`,
      `Then lay the first sheet out as a single self-contained page "${files.homelibraryPage}" for A4, CSS inline, no web fonts, nothing the page loads from outside this folder, and save it as "${files.homelibraryPdf}" with the ${office_('make_pdf')} tool.`,
      `In your final reply, say in ${language}, in one line, how many books are on the list and how many are left to check.`,
    ],
  },
] as const satisfies readonly TemplateSpec[];

export type TemplateId = (typeof TEMPLATES)[number]['id'];
/** The id of a growth piece some kind of work brings. */
export type BroughtId = Extract<(typeof TEMPLATES)[number], { growth: object }>['growth']['id'];
/** The id of a piece some kind of work brings into a shop along the street (plan-1.8.md H5). */
export type BroughtRoomId = Extract<(typeof TEMPLATES)[number], { roomGrowth: object }>['roomGrowth']['id'];

export const template = (id: TemplateId): TemplateSpec => TEMPLATES.find((t) => t.id === id)!;
/**
 * The kinds of work a browser on the home network may hand in (docs/plan-1.5.md E5): none that starts from a file or a
 * folder or from photos picked on this computer, which a page elsewhere cannot reach.
 */
export const FROM_AFAR: readonly TemplateId[] = TEMPLATES.filter((t) => !('source' in t) && !('photos' in t)).map((t) => t.id);
/** Which shop does a kind of work (road-to-1.4.md D3); work of no kind, and the demo, stays in the home shop. */
export const shopOf = (id: TemplateId | undefined): Shop => (id ? template(id).shop : 'home');
/** The shop that finishes a kind of work, where its piece grows (plan-1.8.md H4): the one it moves on to, if any. */
export const finishOf = (id: TemplateId | undefined): Shop => (id ? template(id).then ?? template(id).shop : 'home');
/** Where a round of this kind is played now: where it starts, until it has moved on (movesOn). */
export const workShop = (id: TemplateId | undefined, moved: boolean): Shop => (moved ? finishOf(id) : shopOf(id));
/** Whether this tool call carries a round on to the shop that finishes it: laying it out as a PDF. */
export const movesOn = (id: TemplateId | undefined, tool: string): boolean => Boolean(id && template(id).then) && tool.endsWith('__make_pdf');

/**
 * What the slip says for a bouquet list and a book club guide when there is something to start from (plan-2.0.md J14):
 * the next day for flowers, and the book borrowed from the bookshop. Without, their usual words.
 */
export function slipFills(S: Strings, at: { day?: FlowerDay; book?: string }): { bouquets: string; bookclub: string } {
  const T = S.ui.templates;
  const title = at.book ? (S.ui.books.titles as Record<string, { title: string } | undefined>)[at.book]?.title : undefined;
  return {
    bouquets: at.day ? fill(T.bouquetsFillDay, { day: S.ui.flowers.days[at.day] }) : T.bouquetsFill,
    bookclub: title ? fill(T.bookclubFillBook, { title }) : T.bookclubFill,
  };
}
