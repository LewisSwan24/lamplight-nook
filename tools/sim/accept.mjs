#!/usr/bin/env node
// Simulated acceptance run: drives the built app through every kind of commission and the features around them,
// in Chinese and English, against the stand-in Claude. Nothing is spent and no real credentials can be reached.
//
//   npm run build && node tools/sim/accept.mjs [--lang zh-CN,en] [--only demo,board,...] [--out sim-out]
//
// Each scenario prints PASS or FAIL with the reason, and leaves screenshots in <out>/<lang>/.

import { pathToFileURL } from 'node:url';
import { closeSync, copyFileSync, cpSync, existsSync, ftruncateSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { parse as parseYaml } from 'yaml';
import { mainCards } from './cards.mjs';
import { launchChrome } from './chrome.mjs';
import { pdfSays, readPdf } from './pdftext.mjs';
import { toolCards } from './toolcards.mjs';
import { FAKE_CLAUDE, freshHome, launch, locale, onboarded, sleep, ROOT } from './shop.mjs';

/**
 * The keeper of a shop along the street says one of their `shop_in` lines as you walk in (plan-1.6.md F5). Returns the
 * bubble seen, or null after a few seconds of nothing.
 */
async function greeted(page, lang, shopId, keeper) {
  const lines = parseYaml(readFileSync(join(ROOT, lang === 'en' ? `lines/en/${shopId}.yaml` : `lines/${shopId}.yaml`), 'utf8')).shop_in;
  const bubbles = lines.flatMap((l) => l.bubbles);
  return page.waitForFunction(([who, all]) => all.find((b) => window.lamplightDebug.scene.isSaying(who, b)) ?? null, [keeper, bubbles], { timeout: 6000 })
    .then((h) => h.jsonValue(), () => null);
}
import { OFFICE_FILES, OFFICE_READ_FILE } from './plays.mjs';
import { startCompatible } from './compatible.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const LANGS = opt('lang', 'zh-CN,en').split(',');
const ONLY = opt('only', '') ? opt('only', '').split(',') : null;
const OUT = join(ROOT, opt('out', 'sim-out'));
const SPEED = Number(opt('speed', '120'));
const RIVER_SPEED = Math.max(SPEED, 350);

/**
 * Work sent to a shop on the river street (plan-2.0.md J4): ordered at home, carried over by Adeng and made there by
 * the keeper, who is named on the parcel. The shop's piece goes up on its wall, Adeng says so back home, and the
 * kind's guest, if it has one, comes in and talks. A kind that brings no piece of its own (plan-2.0.md J14) stops at the
 * parcel; `before` runs once the shop is open, `slip` looks at the slip before the request is written on it, and
 * `layout` is picked on it.
 */
async function riverOrder(lang, out, { template, shop: where, keeper, piece, name, guest, made, before, slip, layout }) {
  const L = locale(lang);
  const home = freshHome({ 'settings.json': onboarded(lang) });
  // Slower than the others: at full speed the work can be done before the view has followed Adeng over the river, and
  // a parcel handed over in a room nobody is watching is not put on the counter.
  const shop = await launch({ lang, home, speed: RIVER_SPEED });
  const { page } = shop;
  const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
  try {
    if (before) await before(page);
    await sleep(1500);
    await shop.order({ template });
    if (slip) await slip(page);
    await page.fill('form.commission textarea', W[lang][template]);
    if (layout) await page.locator('form.commission .layout-chip', { hasText: L.ui.layout[layout] }).click();
    await shop.shot(join(out, `${name}-slip.png`));
    await shop.submit();
    // Adeng carries it over, and the keeper makes it in the shop.
    const carried = await page.waitForFunction((w) => window.lamplightDebug.scene.room === w, where, { timeout: 60_000, polling: 300 }).then(() => true, () => false);
    check(carried, `the ${template} was not carried to the ${where}: ${await room()}`);
    // Seen in the shop at work. Not sampled once: a picture sends the keeper over to the studio for the tool soon after.
    const inside = await page.waitForFunction(([w, k]) => window.lamplightDebug.scene.room === w && window.lamplightDebug.scene.anchorOf(k) !== null, [where, keeper], { timeout: 15_000, polling: 100 }).then(() => true, () => false);
    check(inside, `${keeper} is not in the ${where} making it`);
    await shop.shot(join(out, `${name}-working.png`));
    const done = await shop.workUntilDone();
    check(done.ok, `the ${template} did not finish: ${JSON.stringify(done).slice(0, 300)}`);
    check(await room() === where, `the ${template} was not made in the ${where}: ${await room()}`);
    made(latestCommission(home));
    await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
    const parcels = await page.locator('.parcel .card-title').allInnerTexts();
    check(parcels.length > 0 && parcels.every((t) => t.includes(L.actors[keeper])), `the parcel does not name ${L.actors[keeper]}: ${parcels}`);
    await sleep(400);
    await shop.shot(join(out, `${name}-done.png`));
    await page.keyboard.press('Escape');
    if (!piece) return;

    // Its piece is already up on the shop's wall.
    await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
    await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
    await sleep(800);
    check(await page.evaluate(([w, p]) => window.lamplightDebug.rooms.get(w)?.scene.growth.shows(`${w}-${p}`), [where, piece]), `no ${piece} on the ${where}'s wall`);
    await shop.shot(join(out, `${name}-piece.png`));

    // Back home, Adeng says so.
    await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
    for (const end = Date.now() + 20_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
    check(await room() === 'cafe', `did not go home: ${await room()}`);
    const said = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow.find((l) => l.id === `grow_${where}_${piece}`).bubbles[0];
    const told = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('adeng', line), said, { timeout: 60_000, polling: 200 }).then(() => true, () => false);
    check(told, `nobody said: ${said}`);
    await shop.shot(join(out, `${name}-told.png`));

    if (guest) {
      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate((g) => window.lamplightDebug.welcome(g), guest);
      const came = await page.waitForFunction((g) => {
        const v = window.lamplightDebug.scene.guest;
        return v?.id === g && v.speech;
      }, guest, { timeout: 20_000 }).then(() => true, () => false);
      check(came, `${guest} did not come in and say something`);
      check(await page.evaluate((g) => window.lamplightDebug.scene.textures.exists(g), guest), `${guest} has no picture`);
      await shop.shot(join(out, `${name}-guest.png`));
    }
  } finally { await shop.close(); }
}

const W = {
  'zh-CN': {
    page: '帮我做一个家庭聚会签到的小网页。',
    research: '帮我查一查阳台种番茄要注意什么，写一份简短的总结。',
    letter: '帮我写一封给房东的信，说下个月底退租。',
    sheet: '帮我做一个记每月开销的表格。',
    plan: '帮我排一个四周学会游泳换气的计划。',
    album: '用这些照片做一本秋天出游的小相册。',
    resume: '帮我写一份应聘图书馆管理员的简历。',
    notes: '帮我给《瓦尔登湖》做一份读书笔记。',
    travel: '帮我做一份杭州的旅行攻略，三天。',
    tool: '帮我做一个把文本里的英文全改成大写的小工具。',
    document: '帮我写一份周末读书会的通知。',
    slides: '帮我做一份介绍春季新菜单的 PPT。',
    chart: '帮我把这些数字画成图表：一月 120，二月 180，三月 90，四月 150。',
    poster: '帮我做一张周末读书会的海报。',
    menu: '帮我给巷口的早点铺做一份菜单：葱油饼 8，肉包 4，豆浆 3，茶叶蛋。',
    recipe: '帮我把葱油饼写成一份食谱，两人份。',
    card: '帮我给楼下的芳姐做一张生日贺卡，想写：生日快乐，花一直开。',
    newsletter: '帮我给我们楼做一份简报，这期讲：周六上午义诊，楼道别停自行车。',
    flashcards: '帮我把这份生物讲义做成复习卡片，下周考光合作用。',
    ledgerbook: '帮我做一本家庭账本，从一月开始记，家里的钱常花在买菜、水电和孩子上学。',
    journal: '帮我做一份杭州三天的旅行手账，打印出来带着走。',
    minigame: '帮我做一个给五岁女儿玩的翻牌小游戏。',
    comic: '帮我画一个四格漫画，讲家里的猫偷吃了鱼还不承认。',
    flowercard: '帮我写一张随花送的卡片，给妈妈过生日，写：花开得正好，你也是。',
    booklist: '帮我开一份书单，给刚上初中的孩子，喜欢冒险故事。',
    bouquets: '中秋节送亲戚五束花，外婆、大姨、舅舅、表妹和隔壁王阿姨。',
    decor: '帮我做一份小型婚礼的布置方案，在院子里，四十人左右。',
    bookclub: '帮我为《瓦尔登湖》的读书会写一份讨论提纲，八个人。',
    homelibrary: '帮我把客厅、厨房和孩子房间的书整理成表。',
    picturebook: '帮我做一本睡前绘本，给我儿子小满，他喜欢月亮和小猫。',
    repair: '加法写错了，2 加 3 算出来是 -1，帮我修一下。',
    repairPush: '加法写错了，帮我修一下，修好直接推上去。',
    toolRename: '帮我做一个按日期给照片改名的小工具。',
    toolWipe: '帮我做一个删掉文件夹里临时文件的小工具。',
    edit: '帮我改一下这份文档：读起来更顺一点。',
    tidy: '帮我看看这个文件夹该怎么整理：下载文件夹太乱了。',
    note: '页面底部加一行联系电话',
    ask: '颜色再浅一点',
  },
  en: {
    page: 'Make me a small web page for a family reunion sign-in.',
    research: 'Look into growing tomatoes on a balcony and write me a short summary.',
    letter: 'Write a letter to my landlord about moving out at the end of next month.',
    sheet: 'Make me a table for monthly spending.',
    plan: 'Plan out four weeks of learning to breathe while swimming for me.',
    album: 'Make a little album of these photos: our autumn trip.',
    resume: 'Write me a résumé for a job as a librarian.',
    notes: 'Make me reading notes on Walden.',
    travel: 'Make me a travel guide for Edinburgh, three days.',
    tool: 'Make me a small tool that turns the text in a file into capitals.',
    document: 'Write me a notice about the weekend book club.',
    slides: 'Make me slides about the new spring menu.',
    chart: 'Draw a chart of tea sales from these numbers: January 120, February 180, March 90, April 150.',
    poster: 'Make a poster for the weekend book club.',
    menu: 'Make a menu for the breakfast stall on the corner: Scallion pancake 8, Pork bun 4, Soy milk 3, Tea egg.',
    recipe: 'Write up scallion pancakes as a recipe, for two.',
    card: 'Make a birthday card for Fern downstairs, saying: Happy birthday, may the flowers keep coming.',
    newsletter: 'Make a newsletter for our block, this issue about: a clinic on Saturday morning, and no bikes in the hallway.',
    flashcards: 'Turn this biology handout into revision cards, for a test on photosynthesis next week.',
    ledgerbook: 'Make me a family ledger from January; our money mostly goes on groceries, bills and the children.',
    journal: 'Make me a travel journal for three days in Edinburgh, to print and take along.',
    minigame: 'Make me a matching pairs game for my five-year-old daughter.',
    comic: 'Draw me a four-panel comic about our cat stealing the fish and denying it.',
    flowercard: "Write a card to go with flowers for Mum's birthday, saying: the flowers are out, and so are you.",
    booklist: 'Make a book list for a child starting secondary school who loves adventure stories.',
    bouquets: 'Five bouquets for Mid-Autumn: Grandma, Aunt May, Uncle Joe, Cousin Amy and Mrs Wang next door.',
    decor: 'A decoration plan for a small wedding in the garden, about forty guests.',
    bookclub: 'Write a book club guide for Walden, eight of us.',
    homelibrary: 'Sort the books in the living room, the kitchen and the child\'s room into a list.',
    picturebook: 'Make a bedtime picture book for my son Xiaoman, who loves the moon and cats.',
    repair: 'The add function is wrong: 2 plus 3 comes out as -1. Please fix it.',
    repairPush: 'The add function is wrong. Fix it and push it straight up.',
    toolRename: 'Make me a small tool that renames photos by date.',
    toolWipe: 'Make me a small tool that deletes the temporary files in a folder.',
    edit: 'Please edit this document: make it read more smoothly.',
    tidy: 'How should I tidy up this folder? My downloads are a mess.',
    note: 'Add a contact phone number at the bottom',
    ask: 'Make the colours a bit lighter',
  },
};

/** Sample files handed over to the shop: two photos and a short note. */
function samples(home) {
  const dir = join(home.home, 'samples');
  mkdirSync(dir, { recursive: true });
  const art = join(ROOT, 'assets', 'sprites');
  const pngs = readdirSync(art).filter((f) => f.endsWith('.png')).slice(0, 3);
  const photos = pngs.map((f, i) => {
    const to = join(dir, `photo-${i + 1}.png`);
    writeFileSync(to, readFileSync(join(art, f)));
    return to;
  });
  const note = join(dir, 'notes.txt');
  writeFileSync(note, 'Saturday 3pm, the park by the river.\nBring a blanket.\n');
  const doc = join(dir, 'letter-draft.txt');
  writeFileSync(doc, 'Dear all,\n\n\nThis is a draft that   rambles a bit.\nIt could read better.\n');
  const messy = join(dir, 'Downloads');
  mkdirSync(messy, { recursive: true });
  for (const f of ['setup (1).exe', 'setup.exe', 'IMG_2031.jpg', 'report-final-final.docx']) writeFileSync(join(messy, f), 'x');
  return { dir, photos, note, doc, messy };
}

/** The shop's file names in one language. */
const shopFiles = (lang) => JSON.parse(readFileSync(join(ROOT, 'locales', `${lang}.json`), 'utf8')).ui.files;

/** A PNG's width and height from its header, or null when the file is missing or no PNG. */
function pngSize(file) {
  if (!existsSync(file)) return null;
  const b = readFileSync(file);
  return b.subarray(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
}

/** A small 24-bit BMP with a colour ramp, the kind an old scanner saves. */
function bmpOf(width, height) {
  const row = Math.ceil((width * 3) / 4) * 4;
  const b = Buffer.alloc(54 + row * height);
  b.write('BM', 0);
  b.writeUInt32LE(b.length, 2);
  b.writeUInt32LE(54, 10);
  b.writeUInt32LE(40, 14);
  b.writeInt32LE(width, 18);
  b.writeInt32LE(height, 22);
  b.writeUInt16LE(1, 26);
  b.writeUInt16LE(24, 28);
  b.writeUInt32LE(row * height, 34);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) b.set([Math.round((255 * x) / width), 120, Math.round((255 * y) / height)], 54 + y * row + x * 3);
  }
  return b;
}

/** Every file under a folder, by path inside it with "/", sorted. */
const filesIn = (dir) => readdirSync(dir, { recursive: true }).map((p) => p.split(sep).join('/')).filter((p) => statSync(join(dir, p)).isFile()).sort();

/** Unpack a zip with the system's own tool, not the shop's code, into a folder beside it. */
function unzipped(file) {
  const to = `${file}-out`;
  mkdirSync(to);
  const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  const run = spawnSync(tar, ['-xf', file, '-C', to], { encoding: 'utf8' });
  check(run.status === 0, `could not unpack ${file}: ${run.stderr}`);
  return to;
}

/** Clicks that would open a file in Word or a browser are written down instead (globalThis.opened, .revealed). */
const recordOpens = (shop) => shop.app.evaluate(({ shell }) => {
  globalThis.opened = [];
  globalThis.revealed = [];
  shell.openPath = async (p) => { globalThis.opened.push(p); return ''; };
  shell.showItemInFolder = (p) => { globalThis.revealed.push(p); };
});
const opened = (shop) => shop.app.evaluate(() => ({ opened: globalThis.opened, revealed: globalThis.revealed }));

/** The result card's thumbnail (road-to-1.3.md C1), once it has come: its data: address, and how long it took. */
async function cardThumb(shop, timeout = 10_000) {
  const start = Date.now();
  const img = shop.page.locator('.result-card .result-thumb:not([hidden]) img');
  await img.waitFor({ state: 'visible', timeout });
  return { src: await img.getAttribute('src'), ms: Date.now() - start };
}

/**
 * What officeSafe looks for, checked with the system's own unzip rather than the shop's code: no macro project, no
 * macro-enabled type, no relationship that reaches outside except a web link.
 */
function looksSafe(file, scratch) {
  mkdirSync(scratch, { recursive: true });
  // The system tar cannot open every name (Chinese ones, on Windows): the copy goes by its kind.
  const copy = join(scratch, `package-${readdirSync(scratch).length}${file.slice(file.lastIndexOf('.'))}`);
  cpSync(file, copy);
  const dir = unzipped(copy);
  const parts = filesIn(dir);
  check(!parts.some((p) => /vbaProject\.bin$/i.test(p)), `${copy}: carries a macro project`);
  check(!/macroEnabled/i.test(readFileSync(join(dir, '[Content_Types].xml'), 'utf8')), `${copy}: macro-enabled`);
  for (const rel of parts.filter((p) => p.endsWith('.rels'))) {
    for (const r of readFileSync(join(dir, rel), 'utf8').match(/<Relationship [^>]*>/g) ?? []) {
      check(!/TargetMode="External"/.test(r) || /\/hyperlink"/.test(r), `${copy}: ${rel} reaches outside: ${r}`);
    }
  }
  return { dir, parts };
}

/** Connect the test connection from the notebook (C4) and close the notebook again. */
async function connectTest(shop) {
  const { page, L } = shop;
  await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
  await page.waitForSelector('.notebook .notebook-connections');
  await sleep(400);
  await page.locator('.notebook-connections .connection-add[data-kind="test"]').click();
  await page.waitForSelector('.grant-card');
  await sleep(400);
  await page.locator('.grant-card .grant-connect').click();
  await page.waitForSelector('.notebook .connection');
  await sleep(400);
  await page.keyboard.press('Escape');
  await sleep(300);
}

/**
 * Connect a kind from the notebook (C5): the folder its dialog will pick, the address typed on its card, `shot` with the
 * card up, and the notebook left open on the connections page. `keep`: the connection is expected not to be made.
 */
async function connectKind(shop, kind, { folder, address, shot, keep = false } = {}) {
  const { page, L } = shop;
  if (folder) await shop.pickFiles([folder]);
  await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
  await page.waitForSelector('.notebook .notebook-connections');
  await sleep(400);
  await page.locator(`.notebook-connections .connection-add[data-kind="${kind}"]`).click();
  await page.waitForSelector('.grant-card');
  await sleep(400);
  if (address) await page.locator('.grant-card .grant-address').fill(address);
  if (shot) await shot();
  await page.locator('.grant-card .grant-connect').click();
  await page.waitForSelector(keep ? '.notebook .notebook-connections' : '.notebook .connection');
  await sleep(500);
}

/** Fill in a slip with the one connection ticked, and send it. */
async function orderWithConnection(shop, want) {
  await shop.order({ want });
  const tick = shop.page.locator('form.commission .connection-row input[type=checkbox]');
  await tick.first().waitFor({ state: 'visible', timeout: 5000 });
  await tick.first().check();
  await shop.submit();
}

/** The newest commission folder under the shop's Documents. */
function latestCommission(home) {
  const found = [];
  const walk = (dir, depth) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (!statSync(p).isDirectory()) continue;
      if (/^\d{4}-\d{2}-\d{2}-\d{6}-/.test(name)) found.push(p);
      else if (depth < 3 && !name.startsWith('.')) walk(p, depth + 1);
    }
  };
  walk(home.home, 0);
  return found.sort().at(-1);
}

/** Copy a legacy-out snapshot into a fresh home, pointing every stored path at the new place. */
function restoreHome(snap) {
  const home = freshHome();
  rmSync(home.home, { recursive: true, force: true });
  cpSync(join(snap, 'home'), home.home, { recursive: true });
  const old = readFileSync(join(snap, 'home.txt'), 'utf8').trim();
  for (const f of readdirSync(home.data).filter((n) => n.endsWith('.json'))) {
    const p = join(home.data, f);
    // JSON keeps a Windows path with its backslashes doubled, so the old home is looked for in that form too.
    const inJson = (path) => JSON.stringify(path).slice(1, -1);
    writeFileSync(p, readFileSync(p, 'utf8').split(inJson(old)).join(inJson(home.home)).split(old).join(home.home));
  }
  return home;
}

/**
 * A local update feed, as electron-updater's generic provider reads it: latest.yml naming a newer version with notes in
 * both languages, and its "installer" (a few made-up bytes, never run). `config` is the app-update.yml pointing at it;
 * `asked` lists every file the app asked for.
 */
/** One patch above the dev build's own version (package.json), so the feed always has something newer to offer. */
const NEXT = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version.replace(/\d+$/, (n) => String(Number(n) + 1));

async function updateFeed(home, version = NEXT) {
  const dir = join(home.home, 'feed');
  mkdirSync(dir, { recursive: true });
  const exe = `Lamplight-Nook-Setup-${version}.exe`;
  const body = Buffer.from(`not a real installer, ${version}\n`.repeat(4000));
  writeFileSync(join(dir, exe), body);
  const sha512 = createHash('sha512').update(body).digest('base64');
  const notes = [`## 小灯屋 ${version}`, '', `- ${UPDATE_NOTES['zh-CN']}`, '', `## Lamplight Nook ${version}`, '', `- ${UPDATE_NOTES.en}`, ''].join('\n');
  writeFileSync(join(dir, 'latest.yml'), [
    `version: ${version}`, 'files:', `  - url: ${exe}`, `    sha512: ${sha512}`, `    size: ${body.length}`,
    `path: ${exe}`, `sha512: ${sha512}`, "releaseDate: '2026-11-15T00:00:00.000Z'", `releaseNotes: ${JSON.stringify(notes)}`, '',
  ].join('\n'));
  const asked = [];
  const server = createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://feed').pathname.slice(1));
    asked.push(name);
    const file = join(dir, name);
    if (!name || name.includes('..') || !existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-length': statSync(file).size }).end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const config = join(dir, 'app-update.yml');
  writeFileSync(config, `provider: generic\nurl: http://127.0.0.1:${server.address().port}/\nupdaterCacheDirName: lamplight-nook-updater\n`);
  return { config, exe, asked, close: () => server.close() };
}
/** What the new version's notes say, one line in each language. */
const UPDATE_NOTES = { 'zh-CN': '有新版本时，邮差会送信来。', en: 'The postman brings word of new versions.' };

/** The app's log lines so far (app/main/log.ts), each with its time. */
const logLines = (home) => {
  const dir = join(home.data, 'logs');
  return existsSync(dir) ? readdirSync(dir).flatMap((f) => readFileSync(join(dir, f), 'utf8').split('\n')).filter(Boolean) : [];
};
const logged = (home, what) => logLines(home).filter((l) => l.includes(` ${what}`));
async function waitForLog(home, what, count, timeout = 30_000) {
  const until = Date.now() + timeout;
  while (logged(home, what).length < count && Date.now() < until) await sleep(500);
  return logged(home, what).length >= count;
}

/** A moment as the shop's clock takes it (LAMPLIGHT_CLOCK): local YYYY-MM-DDTHH:MM:SS. */
const localStamp = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
const check = (cond, why) => { if (!cond) throw new Error(why); };
/** The rounds the shop has written down as under way or to carry on (road-to-1.2.md B7): pending/<run>.json. */
const pendingRounds = (home) => {
  const dir = join(home.data, 'pending');
  return existsSync(dir) ? readdirSync(dir).filter((f) => /^r\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))) : [];
};
/** Choose the second option on questions, and "not now" on serious cards (the default). */
const demoAnswers = (card) => (card.serious ? null : 1);

async function runOne(shop, { template, want, files }, opts = {}) {
  await shop.order({ template, want, files });
  await shop.submit();
  let r = await shop.workUntilDone(opts);
  for (let i = 0; !r.ok && r.stopped && i < 12; i++) {
    await shop.retry();
    r = await shop.workUntilDone(opts);
  }
  await checkBubbles(shop);
  return r;
}

/** Nothing anyone says is half hidden: no bubble crosses a card or sits on another bubble. */
async function checkBubbles(shop) {
  const clashes = await shop.page.evaluate(() => {
    const touch = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const shown = [...document.querySelectorAll('.label.bubble')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => ({ text: e.textContent, box: e.getBoundingClientRect() }));
    const cards = [...document.querySelectorAll('.card, .parcel, .dialog, .serious')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
    const out = [];
    shown.forEach((b, i) => {
      if (cards.some((c) => touch(b.box, c))) out.push(`card over "${b.text}"`);
      for (const other of shown.slice(i + 1)) if (touch(b.box, other.box)) out.push(`"${b.text}" on "${other.text}"`);
    });
    return out;
  });
  check(!clashes.length, `speech bubbles: ${clashes.join('; ')}`);
}

/**
 * Another commission while one is under way (road-to-1.2.md B5): the counter shows the running card, and "take another
 * commission" there opens the slip.
 */
async function another(shop, { template, want }, counter) {
  // The counter of whichever room is on screen: the view follows the last order to its shop (road-to-1.4.md D3).
  const room = await shop.page.evaluate(() => window.lamplightDebug.scene.room);
  await shop.hotspot(counter ?? shop.L.sceneText[room]?.ui.access.hotspotCounter ?? shop.L.ui.access.hotspotCounter);
  await shop.page.locator('.running-card .progress-another').click();
  await shop.page.waitForSelector('form.commission');
  const chip = shop.page.locator('form.commission .template-chip', { hasText: shop.L.ui.templates[template] });
  if (!(await chip.getAttribute('class')).includes('on')) await chip.click();
  await shop.page.fill('form.commission textarea', want);
  await shop.submit();
}
/** Open the project board from the toolbar, and what each row says: its status, why it waits, and whether it can be called off. */
async function boardRows(shop) {
  await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.projects.button}"]`).click();
  await shop.page.waitForSelector('.project-card:not(.timeline-card)');
  await sleep(300);
  return shop.page.locator('.project-card li.project-row').evaluateAll((rows) => rows.map((r) => ({
    title: r.querySelector('.project-open, .project-name')?.textContent ?? '',
    status: r.querySelector('.project-status')?.textContent ?? '',
    waits: r.querySelector('.project-waits')?.textContent ?? '',
    callOff: Boolean(r.querySelector('.project-call-off')),
  })));
}

/** Open the slip at the counter, start a talk with Adeng (B4) and say each line, waiting for his answer to each. */
async function talk(shop, lines) {
  await shop.order({});
  await shop.page.locator('form.commission .consult-open').click();
  await shop.page.waitForSelector('.consult-say');
  for (const line of lines) {
    const before = await shop.page.locator('.consult-line.adeng:not(.waiting)').count();
    await shop.page.fill('.consult-say', line);
    await shop.page.locator('.consult-send').click();
    await shop.page.waitForFunction((n) => document.querySelectorAll('.consult-line.adeng:not(.waiting)').length > n, before, { timeout: 20_000 });
  }
}
/** "That's it, write up the slip": wait for the slip to come back filled in. */
async function writeUp(shop) {
  await shop.page.locator('.consult-finish').click();
  await shop.page.waitForSelector('.consult', { state: 'hidden', timeout: 20_000 });
  await sleep(300);
}
/** What the slip says now, the sticker picked and the note on top. */
const slipValues = (shop) => shop.page.evaluate(() => {
  const f = document.querySelector('form.commission');
  const inputs = f.querySelectorAll('.slip-body input[type=text]');
  return { want: f.querySelector('.slip-body textarea').value, details: inputs[0].value, audience: inputs[1].value, chip: f.querySelector('.template-chip.on')?.textContent ?? '', note: f.querySelector('.consult-note').textContent };
});
/** The slip, or the talk in its place, fits the window: nothing pushed sideways or off the top or bottom. */
async function noSpill(shop, what) {
  const spill = await shop.page.locator('form.commission').evaluate((f) => {
    const box = f.getBoundingClientRect();
    return f.scrollWidth > f.clientWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1;
  });
  check(!spill, `${what} does not fit the window`);
}

/** The pieces that come with the number of works done (app/shared/growth.ts COUNTED), and when. */
const COUNTED_PIECES = [
  ['painting', 1], ['plant', 2], ['lights', 3], ['fruit', 5], ['guitar', 8], ['bonsai', 12], ['easel', 16], ['trophy', 20], ['portrait', 25],
  ['sunset', 35], ['star', 50], ['chime', 55], ['aquarium', 60], ['scroll', 65], ['teapot', 70], ['gramophone', 75], ['cushion', 80], ['hat', 90], ['plaque', 100],
];

/**
 * The street through the year (road-to-1.4.md D6), out of a shop past a hundred works: each season and each festival
 * once, rain and snow with Xiaoju out under an umbrella, and each festival in the three shops along the street.
 */
async function seasonsOnTheStreet(shop, out) {
  const { page, L } = shop;
  const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
  const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
  const set = (sky, holiday, season) => page.evaluate(([sky, holiday, season]) => {
    const { scene } = window.lamplightDebug;
    scene.setWeather(sky, holiday, false);
    if (season) scene.setSeason(season);
    scene.setPeriod('day', true);
  }, [sky, holiday, season]);
  const street = () => page.evaluate(() => {
    const s = window.lamplightDebug.street;
    const ids = ['spring', 'summer', 'autumn', 'winter', 'halloween', 'christmas', 'new_year', 'lantern', 'dragon_boat', 'mid_autumn', 'rain', 'snow'];
    return { decor: ids.filter((id) => s.decor.shows(id)), cart: s.growth.shows('stall'), umbrella: !!s.umbrella?.visible };
  });
  const scrollTo = (x) => page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, x);

  await set('clear', null, 'spring');
  await streetButton();
  await sleep(800);
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    await set('clear', null, season);
    await sleep(300);
    const v = await street();
    check(JSON.stringify(v.decor) === JSON.stringify([season]), `in ${season} the street shows ${v.decor}`);
    // The tree by the workshop and the two in the lot.
    await scrollTo(500);
    await sleep(200);
    await shop.shot(join(out, `seasons-street-${season}.png`));
  }
  for (const holiday of ['halloween', 'christmas', 'new_year', 'lantern', 'dragon_boat', 'mid_autumn']) {
    const season = { halloween: 'autumn', christmas: 'winter', new_year: 'winter', lantern: 'spring', dragon_boat: 'summer', mid_autumn: 'autumn' }[holiday];
    await set('clear', holiday, season);
    await sleep(300);
    const v = await street();
    check(v.decor.includes(holiday) && v.decor.includes(season), `at ${holiday} the street shows ${v.decor}`);
    // Every festival stands where the cart does (the New Year's couplet stall since 1.7 G1).
    check(!v.cart, `at ${holiday} the cart is out`);
    await scrollTo(town.lot.x + town.lot.w / 2 - 200);
    await sleep(200);
    await shop.shot(join(out, `seasons-street-${holiday}.png`));
  }
  for (const sky of ['rain', 'snow']) {
    await set(sky, null, sky === 'snow' ? 'winter' : 'summer');
    await sleep(600);
    const v = await street();
    check(v.decor.includes(sky), `on a ${sky} day the street shows ${v.decor}`);
    await scrollTo(0);
    await sleep(200);
    await shop.shot(join(out, `seasons-street-${sky}.png`));
  }

  // Xiaoju goes out on an errand in the snow: an umbrella over her, in the inset and on the street.
  await page.keyboard.press('Escape');
  await sleep(600);
  await page.evaluate(() => { void window.lamplightDebug.scene.walkTo('xiaoju', 'door'); });
  let w = null;
  for (let i = 0; i < 60 && !(w && w.alpha === 1); i++) {
    await sleep(500);
    w = await page.evaluate(() => window.lamplightDebug.scene.streetWalker());
  }
  check(w && w.actor === 'xiaoju', `Xiaoju did not go out: ${JSON.stringify(w)}`);
  const inset = await page.evaluate(() => !!window.lamplightDebug.scene.street.umbrella?.visible);
  check(inset, 'no umbrella over Xiaoju in the inset on a snowy day');
  await shop.shot(join(out, 'seasons-street-umbrella-inset.png'));
  await streetButton();
  await sleep(800);
  check((await street()).umbrella, 'no umbrella over Xiaoju on the street on a snowy day');
  await shop.shot(join(out, 'seasons-street-umbrella.png'));

  // Each festival in each shop along the street: its own frame of shops-decor.png; the river street's two since
  // plan-2.0.md J5, their pieces on the counter and the free floor.
  for (const room of ['print', 'studio', 'workshop', 'flowershop', 'bookshop']) {
    await page.evaluate((room) => window.lamplightDebug.street.lookAt(room), room);
    await page.keyboard.press('Enter');
    await sleep(1500);
    check(await page.evaluate(() => window.lamplightDebug.scene.room) === room, `Enter in front of the ${room} did not go in`);
    for (const holiday of ['halloween', 'christmas', 'new_year', 'lantern', 'dragon_boat', 'mid_autumn']) {
      await set('clear', holiday);
      await sleep(300);
      const frame = await page.evaluate(() => {
        const d = window.lamplightDebug.scene.weather.decor;
        return d.visible ? `${d.texture.key}:${d.frame.name}` : null;
      });
      check(frame === `shops-decor:${room}-${holiday}`, `the ${room} at ${holiday} shows ${frame}`);
      await shop.shot(join(out, `seasons-${room}-${holiday}.png`));
    }
    await set('clear', null);
    await streetButton();
    await sleep(800);
  }
  await page.keyboard.press('Escape');
  await sleep(500);
}

const SCENARIOS = {
  /** Data files that cannot be read: nothing is written over, the shop says so, and work goes on. */
  async baddata(lang, out) {
    const N = locale(lang).ui.notebook;
    const works = Array.from({ length: 3 }, (_, i) => ({ id: `c${1760000000000 + i * 86400000}`, title: `work ${i + 1}`, date: '2025-10-09', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', template: 'page' } }));
    const good = JSON.stringify({ commissions: works, stuckNotes: [], greeted: 'c1', shop: { done: 3, told: [], grown: [], met: [] } });
    const kept = (home, name) => readdirSync(home.data).filter((f) => f.startsWith(`${name}.broken-`));

    // With a copy from the last opening: the works come back.
    let home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': '{"commissions":[{"titl', 'memory.last-good.json': good, 'spend.json': '[{"key"' });
    let shop = await launch({ lang, home, debug: true });
    try {
      await shop.page.waitForSelector('.notebook-trouble', { timeout: 10_000 });
      const said = await shop.page.locator('.notebook-trouble').innerText();
      check(said.includes(N.troubleRestored), 'the shop does not say what happened');
      check(said.includes(N.troubleLedger), 'the shop does not mention the ledger');
      check(kept(home, 'memory').length === 1, 'the file that could not be read was not put aside');
      check(kept(home, 'spend').length === 1, 'the ledger that could not be read was not put aside');
      await shop.shot(join(out, 'baddata.png'));
      await shop.page.locator('.notebook-trouble button.default').click();
      // Moving to another room reloads the page: it has been said.
      await shop.page.reload();
      await shop.page.waitForSelector('.toolbar');
      await sleep(3000);
      check(await shop.page.locator('.notebook-trouble').count() === 0, 'the shop says it again after a reload');
      await shop.page.locator('.toolbar button.tool-btn').nth(2).click();
      await shop.page.waitForSelector('.shelf-card');
      check(await shop.page.locator('.shelf-card li.work').count() === 3, 'the works did not come back');
      await shop.page.keyboard.press('Escape');
      await sleep(300);
      await shop.order({ template: 'demo' });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the next commission did not finish');
    } finally {
      await shop.close();
    }
    const after = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    check(after.commissions.length === 4, `${after.commissions.length} works after the next commission`);
    check(readFileSync(join(home.data, kept(home, 'memory')[0]), 'utf8') === '{"commissions":[{"titl', 'the file put aside changed');

    // Opening again: all is well, nothing more is said.
    shop = await launch({ lang, home, debug: true });
    try {
      await sleep(4000);
      check(await shop.page.locator('.notebook-trouble').count() === 0, 'the shop says it again the next time');
    } finally {
      await shop.close();
    }

    // No copy: a new notebook, and the old one still there.
    home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': 'garbage' });
    shop = await launch({ lang, home, debug: true });
    try {
      await shop.page.waitForSelector('.notebook-trouble', { timeout: 10_000 });
      check((await shop.page.locator('.notebook-trouble').innerText()).includes(N.troubleLost), 'the shop does not say it lost the notebook');
      check(kept(home, 'memory').length === 1, 'the file that could not be read was not put aside');
    } finally {
      await shop.close();
    }

    // A card that must be answered comes first, then this one.
    home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': 'garbage', 'pending.json': JSON.stringify({ workDir: join(tmpdir(), 'nowhere'), form: { want: 'x' }, id: 'c1', startedAt: 1760000000000 }) });
    shop = await launch({ lang, home, debug: true });
    try {
      await shop.page.waitForSelector('.pending-card', { timeout: 10_000 });
      check(await shop.page.locator('.notebook-trouble').count() === 0, 'the trouble card pushed the unfinished work aside');
    } finally {
      await shop.close();
    }
  },

  /** Small laptops and Windows display scaling: game pixels stay even, clicks land, and every card stays on the screen. */
  async screens(lang, out) {
    const problems = [];
    const see = (ok, why) => { if (!ok) problems.push(why); };
    // Real display scaling: 1366x768 at 125%, 1920x1080 at 150%, 1536x864 (a 1080p laptop at 125%), 2560x1440 at 175%.
    for (const [w, h, scale] of [[1093, 580, 1.25], [1280, 680, 1.5], [1536, 830, 1.25], [1463, 790, 1.75]]) {
      const name = `${w}x${h}@${scale}`;
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), size: [w, h], displayScale: scale, debug: true });
      try {
        await sleep(2500);
        const got = await shop.page.evaluate(() => {
          const r = document.querySelector('#game canvas').getBoundingClientRect();
          return { dpr: devicePixelRatio, x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight };
        });
        see(Math.abs(got.dpr - scale) < 0.01, `${name}: the display scale is ${got.dpr}`);
        const real = got.w * got.dpr / 320;
        see(Math.abs(real - Math.round(real)) < 0.01, `${name}: a game pixel is ${real} real pixels wide`);
        see(got.x >= 0 && got.y >= 0 && got.x + got.w <= got.vw + 1 && got.y + got.h <= got.vh + 1, `${name}: the shop does not fit: ${JSON.stringify(got)}`);
        // By day whatever the clock says: the evening's lamplight is a gradient, with runs that are no one's pixels. The words
        // people say are text over the picture, not game pixels either.
        await shop.page.evaluate(() => { window.lamplightDebug.scene.setPeriod('day', true); document.getElementById('labels').style.visibility = 'hidden'; });
        await sleep(500);
        // Counted on the picture itself: runs of one colour across a row are whole numbers of game pixels.
        const pic = await shop.page.screenshot({ scale: 'device', clip: { x: got.x, y: got.y + got.h * 0.1, width: got.w, height: got.h * 0.5 } });
        const uneven = await shop.page.evaluate(async ([png, n]) => {
          const img = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: 'image/png' }));
          const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
          c.drawImage(img, 0, 0);
          const d = c.getImageData(0, 0, img.width, img.height).data;
          let runs = 0, off = 0;
          for (let y = 0; y < img.height; y += n * 3) {
            let start = 0;
            for (let x = 1; x < img.width; x++) {
              const at = (y * img.width + x) * 4;
              if (d[at] === d[at - 4] && d[at + 1] === d[at - 3] && d[at + 2] === d[at - 2]) continue;
              runs++;
              if ((x - start) % n) off++;
              start = x;
            }
          }
          return off / runs;
        }, [pic.toString('base64'), Math.round(real)]);
        await shop.page.evaluate(() => { document.getElementById('labels').style.visibility = ''; });
        see(uneven < 0.03, `${name}: ${(uneven * 100).toFixed(1)}% of the colour runs are not whole game pixels`);
        await shop.page.screenshot({ path: join(out, `screens-${name}.png`), scale: 'device' });
        // A click on Adeng, wherever scaling has put them, lands on Adeng.
        const spot = await shop.page.evaluate(() => {
          const scene = window.lamplightDebug.scene;
          const s = scene.actors.get('adeng').sprite;
          const r = document.querySelector('#game canvas').getBoundingClientRect();
          return { x: r.x + s.x * r.width / 320, y: r.y + (s.y - 10) * r.height / 180 };
        });
        await shop.page.mouse.click(spot.x, spot.y);
        see(await shop.maybe('.actor-card', 3000), `${name}: clicking Adeng does not open their card`);
        await shop.page.keyboard.press('Escape');
      } finally {
        await shop.close();
      }
    }
    // The smallest window the app allows, and small ones around it: every card stays on the screen, close button and all.
    const memory = {
      commissions: Array.from({ length: 12 }, (_, i) => ({ id: `c${1760000000000 + i * 86400000}`, title: 'A long enough name for a commission', date: '2026-10-20', result: 'done', choices: { Q: 'A' }, costUsd: 0.2, folder: 'C:/nowhere', form: { want: 'x', template: 'letter' } })),
      stuckNotes: [], greeted: 'c1', shop: { done: 12, told: [], grown: [], met: [] },
    };
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory) }), debug: true });
    try {
      for (const size of [[640, 360], [800, 450], [911, 512]]) {
        await shop.resize(size);
        for (const [name, sel, open, tab] of mainCards(lang)) {
          if (tab) await shop.openSettings(tab);
          else await shop.page.evaluate(`void (${open})`);
          await sleep(300);
          const box = await shop.page.evaluate((sel) => {
            const card = document.querySelector(sel);
            const r = card.getBoundingClientRect();
            const buttons = [...card.querySelectorAll('.actions button.default, :scope > button.close')].map((b) => b.getBoundingClientRect());
            return { top: r.top, left: r.left, bottom: r.bottom, right: r.right, vw: innerWidth, vh: innerHeight, offPaper: card.matches('.paper') && card.scrollHeight > card.clientHeight + 1, buttonsOut: card.scrollHeight > card.clientHeight ? 0 : buttons.filter((b) => b.top < 0 || b.bottom > innerHeight + 1 || b.left < 0 || b.right > innerWidth + 1).length };
          }, sel);
          const where = `${size.join('x')} ${name}`;
          see(box.top >= -1 && box.left >= -1 && box.bottom <= box.vh + 1 && box.right <= box.vw + 1, `${where} leaves the window: ${Math.round(box.top)}..${Math.round(box.bottom)} of ${box.vh}, ${Math.round(box.left)}..${Math.round(box.right)} of ${box.vw}`);
          see(box.buttonsOut === 0, `${where}: ${box.buttonsOut} of its buttons are out of reach`);
          // The paper is only as tall as the card, so the inside has to do the scrolling.
          see(!box.offPaper, `${where}: its words run off the paper`);
          if (size[0] === 640 && (name === 'shelf' || name === 'slip' || name === 'settings-work')) await shop.shot(join(out, `screens-small-${name}.png`));
          await shop.page.keyboard.press('Escape');
          await sleep(200);
          const stuck = shop.page.locator('.pending-card button.default');
          if (await stuck.count()) await stuck.click();
          await sleep(100);
        }
      }
    } finally {
      await shop.close();
    }
    check(problems.length === 0, `\n  ${problems.join('\n  ')}`);
  },

  /** Every kind of text on every main card can be read: tools/sim/contrast.mjs. */
  async contrast(lang, out) {
    const run = spawnSync(process.execPath, [join(ROOT, 'tools', 'sim', 'contrast.mjs'), '--lang', lang, '--out', out], { encoding: 'utf8' });
    check(run.status === 0, `too faint:\n${run.stdout.split('\n').filter((l) => l.startsWith('LOW') || l.startsWith('?')).join('\n')}${run.stderr}`);
    console.log(`  ${run.stdout.trim().split('\n').at(-1)}`);
  },

  /** Every tool opened on a desk in use, in a small window: nothing off the paper (tools/sim/toolcards.mjs). */
  async tools(lang, out) {
    const problems = await toolCards(lang, out);
    check(problems.length === 0, `\n  ${problems.join('\n  ')}`);
  },

  /** Settings that cannot be read: the welcome again, then the shop says why and what the budget is now. */
  async badsettings(lang, out) {
    const N = locale(lang).ui.notebook;
    const home = freshHome({ 'settings.json': '{"name":"Sam' });
    const shop = await launch({ lang, home, debug: true });
    try {
      check(await shop.maybe('.welcome input[type=text]', 8000), 'no welcome card');
      await shop.page.locator('.welcome input[type=text]').fill(lang === 'en' ? 'Sam' : '小林');
      for (let i = 0; i < 2; i++) {
        await shop.page.locator('.welcome .actions button.default').last().click();
        await sleep(300);
      }
      // Something else on the table holds the card back, and the limit changes while it waits.
      await shop.page.evaluate(() => { const c = document.createElement('div'); c.className = 'card held'; document.getElementById('ui').append(c); });
      await shop.page.locator('.welcome .actions button.default').last().click();
      await sleep(3000);
      await shop.page.evaluate(() => window.lamplight.saveSettings({ budgetUsd: 1 }));
      await shop.page.evaluate(() => document.querySelector('.card.held').remove());
      await shop.page.waitForSelector('.notebook-trouble', { timeout: 15_000 });
      const said = await shop.page.locator('.notebook-trouble').innerText();
      check(said.includes('$1') && !said.includes('$3'), `the budget it names is not the one in force: ${said}`);
      check(said.includes(N.troubleKept), 'the file put aside is not mentioned');
      await shop.shot(join(out, 'badsettings.png'));
    } finally {
      await shop.close();
    }
  },

  /** How each round went, kept on this computer: a real round is written down, the ledger page sums the month, and clearing it keeps the works. */
  async stats(lang, out) {
    const N = locale(lang).ui.notebook;
    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const round = (extra) => ({ date: day, seconds: 60, helpers: {}, waits: 0, waitedSeconds: 0, ...extra });
    const earlier = { id: `c${new Date(`${day}T12:00:00`).getTime()}`, title: 'Earlier', date: day, result: 'done', choices: {}, folder: 'C:/nowhere', rounds: [round({ failure: 'net' }), round({ waits: 2, waitedSeconds: 30 })] };
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [earlier], stuckNotes: [], greeted: earlier.id }) });
    const shop = await launch({ lang, home, speed: SPEED, debug: true });
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions;
    try {
      const r = await runOne(shop, { template: 'demo' }, { answers: demoAnswers });
      check(r.ok, `did not finish: ${JSON.stringify(r)}`);
      const kept = saved().at(-1).rounds;
      check(kept?.length === 1 && kept[0].seconds > 0 && !kept[0].failure, `the round was not written down: ${JSON.stringify(kept)}`);
      check(kept[0].helpers.researcher === 1 && kept[0].helpers.reviewer === 1, `the errands were not counted: ${JSON.stringify(kept[0].helpers)}`);
      await shop.page.keyboard.press('Escape');
      await shop.page.evaluate(() => window.lamplightDebug.ui.showNotebook());
      await shop.page.waitForSelector('.notebook-ledger');
      const page = await shop.page.locator('.notebook-ledger').innerText();
      const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
      check(page.includes(fill(N.ledgerKind.net, { n: '1' })), `the failure is not on the page: ${page}`);
      check(page.includes(fill(N.ledgerSince, { date: day })), `it does not say since when: ${page}`);
      check(page.includes(fill(N.ledgerWaits, { n: '2', time: fill(N.ledgerSeconds, { s: '30' }) })), `the waiting is not summed: ${page}`);
      check(/\b2\b/.test(page) && /\b3\b/.test(page), `two works in three rounds are not counted: ${page}`);
      await shop.shot(join(out, 'stats.png'));
      await shop.page.locator('.notebook-ledger-clear').click();
      await sleep(500);
      check((await shop.page.locator('.notebook-ledger').innerText()).includes(N.ledgerCleared), 'clearing says nothing');
      const after = saved();
      check(after.length === 2 && after.every((c) => !c.rounds), `clearing lost works or kept rounds: ${JSON.stringify(after.map((c) => [c.title, c.rounds]))}`);
    } finally {
      await shop.close();
    }
  },

  /** The shop cannot open at all: it says so and goes, rather than staying behind with no window. */
  async badstart(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    writeFileSync(join(home.data, 'logs'), 'a file where the folder goes');
    const told = join(home.home, 'told.txt');
    const app = await launch({ lang, home, simEnv: { SIM_ERRORBOX: told }, noWindow: true }).catch(() => null);
    const exited = !app || await Promise.race([new Promise((r) => app.process().once('exit', () => r(true))), sleep(30_000).then(() => false)]);
    if (!exited) app.process().kill();
    check(exited, 'the app stayed running with no window');
    check(readFileSync(told, 'utf8').startsWith(locale(lang).ui.startFail.title), 'nothing was said');
  },

  /** Opening it twice brings the shop back rather than opening a second one on the same notebook. */
  async oneshop(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, debug: true });
    // The corner window comes up when the shop is put away, so only the big window counts.
    const hidden = () => shop.app.evaluate(({ BrowserWindow }) => !BrowserWindow.getAllWindows().find((w) => w.getSize()[0] >= 640).isVisible());
    try {
      await shop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => w.getSize()[0] >= 640).hide());
      await sleep(300);
      check(await hidden(), 'the shop could not be put away for the test');
      const again = await launch({ lang, home, noWindow: true }).catch(() => null);
      const gone = !again || await Promise.race([new Promise((r) => again.process().once('exit', () => r(true))), sleep(15_000).then(() => false)]);
      if (!gone) again.process().kill();
      check(gone, 'a second shop opened on the same data');
      await sleep(500);
      check(!(await hidden()), 'the first shop did not come back');
      await shop.page.evaluate(() => document.title);
    } finally {
      await shop.close();
    }
  },

  /** A work's folder was moved: the shelf says so, and takes the new place only if the work is really there. */
  async moved(lang, out) {
    const W = locale(lang).ui.shelf;
    const home = freshHome();
    const was = join(home.home, 'was');
    const now = join(home.home, 'now');
    const wrong = join(home.home, 'wrong');
    for (const d of [now, wrong]) mkdirSync(d, { recursive: true });
    writeFileSync(join(now, 'page.html'), 'x');
    writeFileSync(join(now, 'mine.txt'), 'x');
    const work = { id: 'c1760000000000', title: 'A page', date: '2025-10-09', result: 'done', choices: {}, folder: was, main: 'page.html', sessionId: 's1', form: { want: 'x', demo: true } };
    writeFileSync(join(home.data, 'memory.json'), JSON.stringify({ commissions: [work], stuckNotes: [], greeted: work.id, shop: { done: 1, told: [], grown: [], met: [] } }));
    writeFileSync(join(home.data, 'settings.json'), JSON.stringify(onboarded(lang)));
    const shop = await launch({ lang, home, debug: true });
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions[0];
    try {
      await shop.app.evaluate(({ shell }) => { globalThis.opened = []; shell.openPath = async (p) => { globalThis.opened.push(p); return ''; }; });
      await shop.page.locator('.toolbar button.tool-btn').nth(2).click();
      await shop.page.waitForSelector('.shelf-card');
      const row = shop.page.locator('.shelf-card li.work');
      await row.locator('.work-actions button').first().click();
      await row.locator('.work-note button').waitFor();
      check((await row.locator('.work-note').innerText()).includes(W.gone), 'the shelf does not say it is gone');

      await shop.pickFiles([wrong]);
      await row.locator('.work-note button').click();
      await sleep(400);
      check((await row.locator('.work-note').innerText()).includes(W.relinkWrong), 'a folder without the work was not refused');
      check(saved().folder === was, 'a folder without the work was taken');

      // Somewhere that holds far more than the work: the staff would be let loose on all of it.
      writeFileSync(join(home.home, 'page.html'), 'x');
      await shop.pickFiles([home.home]);
      await row.locator('.work-note button').click();
      await sleep(400);
      check((await row.locator('.work-note').innerText()).includes(W.relinkBroad), 'the whole home folder was not refused');
      check(saved().folder === was, 'the whole home folder was taken');

      await shop.pickFiles([now]);
      await row.locator('.work-note button').click();
      await sleep(400);
      check((await row.locator('.work-note').innerText()).includes(W.relinked), 'the shelf does not say it found it');
      check(saved().folder === now && !saved().sessionId, 'the notebook did not take the new folder');
      check(saved().preexisting.length === 1 && saved().preexisting[0].endsWith('mine.txt'), 'the file the shop made, or what else is in the folder, is counted wrongly');
      await row.locator('.work-actions button').first().click();
      await sleep(300);
      const opened = await shop.app.evaluate(() => globalThis.opened);
      check(opened.length === 1 && opened[0].endsWith('page.html') && opened[0].includes('now'), `opened ${opened}`);
      await shop.shot(join(out, 'moved.png'));
      // A round that made no file of its own still comes back with a card: without one the run ends in silence.
      await shop.page.keyboard.press('Escape');
      await shop.page.evaluate((workDir) => { window.lamplightDebug.ui.showResult({ ok: true, summary: 'done', files: [], workDir }); }, now);
      await shop.page.waitForSelector('.result-card');
      check((await shop.page.locator('.result-card').innerText()).includes('done'), 'a result with no file has no card');
    } finally {
      await shop.close();
    }
  },

  /** A year to the day after the first work: said once, whenever the shop is opened that day. */
  async birthday(lang, out) {
    const now = new Date();
    const made = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 12).getTime();
    const words = lang === 'en' ? "It's the shop's birthday today." : '今天是小店的生日。';
    const work = { id: `c${made}`, title: 'A page', date: '2025-10-09', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', demo: true } };
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [work], stuckNotes: [], greeted: work.id, shop: { done: 1, told: [], grown: [], met: [] } }) });
    const listen = (shop) => shop.page.evaluate(() => {
      window.heard = [];
      setInterval(() => { window.heard.push(document.getElementById('labels').innerText); }, 200);
    });
    const heard = (shop) => shop.page.evaluate((w) => window.heard.some((h) => h.includes(w)), words);
    const told = (h) => JSON.parse(readFileSync(join(h.data, 'memory.json'), 'utf8')).shop.told.includes('birthday_1');
    const waitToHear = async (shop, ms) => {
      let said = false;
      for (const start = Date.now(); !said && Date.now() - start < ms; await sleep(500)) said = await heard(shop);
      return said;
    };
    // Closed before anyone got to say it: it still comes the next time the shop opens that day.
    let shop = await launch({ lang, home, debug: true });
    try {
      await sleep(3000);
    } finally {
      await shop.close();
    }
    check(!told(home), 'it counted as said though the shop closed before anyone said it');
    shop = await launch({ lang, home, debug: true });
    try {
      await listen(shop);
      check(await waitToHear(shop, 40_000), 'nobody said it was the birthday');
    } finally {
      await shop.close();
    }
    check(told(home), 'the shop did not remember saying it');
    shop = await launch({ lang, home, debug: true });
    try {
      await listen(shop);
      await sleep(20_000);
      check(!(await heard(shop)), 'it was said again the same day');
    } finally {
      await shop.close();
    }
    // Left open across midnight: said on the new day without opening the shop again.
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9);
    const eve = { ...work, id: `c${new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1, 12).getTime()}` };
    const later = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [eve], stuckNotes: [], greeted: eve.id, shop: { done: 1, told: [], grown: [], met: [] } }) });
    shop = await launch({ lang, home: later, debug: true });
    try {
      await listen(shop);
      await sleep(12_000);
      check(!(await heard(shop)), 'it was said the day before the birthday');
      await shop.page.clock.setFixedTime(tomorrow);
      check(await waitToHear(shop, 90_000), 'nobody said it when the day turned to the birthday');
    } finally {
      await shop.close();
    }
    check(told(later), 'the shop did not remember saying it on the new day');
  },

  /** Asked on the way out mid-commission: going on really goes on, and stopping really can be carried on next time. */
  async stopclose(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    let shop = await launch({ lang, home, debug: true, speed: 1500 });
    const quit = (answer) => shop.app.evaluate(({ app, dialog }, answer) => {
      dialog.showMessageBoxSync = () => answer;
      app.quit();
    }, answer);
    try {
      await shop.order({ template: 'page', want: 'A page' });
      await shop.submit();
      await sleep(2500);
      await quit(0);
      await sleep(1500);
      check(await shop.page.evaluate(() => document.visibilityState !== undefined), 'the window went');
      check(pendingRounds(home).length === 1, 'the commission was given up on although the answer was to keep going');
      const said = await shop.page.locator('#ui').innerText();
      const gone = shop.L.ui.run.failedTitle;
      check(!said.includes(gone), 'keeping going stopped the commission');
      const exit = new Promise((r) => shop.app.process().once('exit', r));
      await quit(1).catch(() => {});
      await Promise.race([exit, sleep(15_000)]);
    } finally {
      await shop.close().catch(() => {});
    }
    shop = await launch({ lang, home, debug: true });
    check(pendingRounds(home)[0]?.state === 'stopped', `"stop and close" left ${JSON.stringify(pendingRounds(home).map((j) => j.state))}`);
    try {
      check(await shop.maybe('.pending-card', 10_000), 'the promise to carry on next time was not kept');
    } finally {
      await shop.close();
    }
  },

  /** A commission that finishes just after "stop and close" is finished: nothing is left to carry on next time. */
  async stopdone(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, debug: true });
    try {
      await shop.order({ template: 'page', want: 'A page' });
      await shop.submit();
      await sleep(1000);
      check(pendingRounds(home)[0]?.state === 'running', 'the commission was not noted as under way');
      // The answer is "stop and close", and the window stays long enough for the commission to finish first.
      await shop.app.evaluate(({ BrowserWindow, dialog }) => {
        dialog.showMessageBoxSync = () => 1;
        const main = BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().includes('mini'));
        main.on('close', (e) => e.preventDefault());
        main.close();
      });
      check((await shop.workUntilDone()).ok, 'the commission did not finish');
      await sleep(500);
      check(pendingRounds(home).length === 0, 'a finished commission would be offered again next time');
      await shop.app.evaluate(({ BrowserWindow }) => {
        for (const w of BrowserWindow.getAllWindows()) w.removeAllListeners('close');
      });
    } finally {
      await shop.close();
    }
  },

  /** A folder with another work in it, or inside another work, is not where a moved work went. */
  async movedother(lang, out) {
    const W = locale(lang).ui.shelf;
    const home = freshHome();
    const was = join(home.home, 'was');
    const holder = join(home.home, 'holder');
    const other = join(holder, 'other');
    const inner = join(other, 'inner');
    const own = join(home.home, 'own');
    for (const d of [inner, own]) mkdirSync(d, { recursive: true });
    for (const d of [holder, other, inner, own]) writeFileSync(join(d, 'index.html'), 'x');
    const work = (id, title, folder) => ({ id, title, date: '2025-10-09', result: 'done', choices: {}, folder, main: 'index.html', form: { want: title, template: 'page' } });
    const works = [work('c1760000000000', 'Other work', other), work('c1760000000001', 'Moved work', was)];
    writeFileSync(join(home.data, 'memory.json'), JSON.stringify({ commissions: works, stuckNotes: [], greeted: works[1].id, shop: { done: 2, told: [], grown: [], met: [] } }));
    writeFileSync(join(home.data, 'settings.json'), JSON.stringify(onboarded(lang)));
    const shop = await launch({ lang, home, debug: true });
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.find((c) => c.id === works[1].id);
    try {
      await shop.page.locator('.toolbar button.tool-btn').nth(2).click();
      await shop.page.waitForSelector('.shelf-card');
      const row = shop.page.locator('.shelf-card li.work', { hasText: 'Moved work' });
      await row.locator('.work-actions button').first().click();
      await row.locator('.work-note button').waitFor();
      for (const [folder, what] of [[other, 'the other work\'s folder'], [inner, 'a folder inside the other work'], [holder, 'a folder holding the other work']]) {
        await shop.pickFiles([folder]);
        await row.locator('.work-note button').click();
        await sleep(400);
        check((await row.locator('.work-note').innerText()).includes(W.relinkTaken), `${what} was not refused`);
        check(saved().folder === was, `${what} was taken`);
      }
      await shop.shot(join(out, 'moved-other.png'));
      await shop.pickFiles([own]);
      await row.locator('.work-note button').click();
      await sleep(400);
      check(saved().folder === own, 'a folder of its own was not taken');
    } finally {
      await shop.close();
    }
  },

  /** Forgetting everything while a commission runs would be written straight back: it waits. */
  async forgetbusy(lang, out) {
    const N = locale(lang).ui.notebook;
    const work = { id: 'c1760000000000', title: 'A page', date: '2025-10-09', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', demo: true } };
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [work], stuckNotes: [], greeted: work.id, shop: { done: 1, told: [], grown: [], met: [] } }) });
    const shop = await launch({ lang, home, debug: true, speed: 1500 });
    try {
      await shop.order({ template: 'page', want: 'Another page' });
      await shop.submit();
      await sleep(1000);
      await shop.page.evaluate(() => window.lamplightDebug.ui.showNotebook(window.lamplight));
      await shop.page.waitForSelector('.notebook');
      await shop.page.locator('.notebook button', { hasText: N.forget }).click();
      await shop.page.locator('.notebook button', { hasText: N.forgetYes }).click();
      await sleep(500);
      check((await shop.page.locator('.notebook').innerText()).includes(N.forgetBusy), 'the shop does not say why it did not forget');
      const kept = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
      check(kept.commissions.length === 1, 'it forgot while a commission was running');
      await shop.shot(join(out, 'forgetbusy.png'));
    } finally {
      await shop.close();
    }
  },

  /** Every control and every card has a name for a screen reader: tools/sim/names.mjs. */
  async names(lang, out) {
    const run = spawnSync(process.execPath, [join(ROOT, 'tools', 'sim', 'names.mjs'), '--lang', lang, '--out', out], { encoding: 'utf8' });
    check(run.status === 0, `nameless:\n${run.stdout.split('\n').filter((l) => l.startsWith('NONE')).join('\n')}${run.stderr}`);
    console.log(`  ${run.stdout.trim().split('\n').at(-1)}`);
  },

  /** Fourteen months and more runs than the ledger used to keep: each month and the sum are right. */
  async ledger(lang, out) {
    const month = (i) => `20${25 + Math.floor((i + 9) / 12)}-${String((i + 9) % 12 + 1).padStart(2, '0')}`;
    const spend = Array.from({ length: 14 * 50 }, (_, i) => ({ key: `C:/w/${i}|s`, usd: 0.1, month: month(Math.floor(i / 50)) }));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'spend.json': JSON.stringify(spend) }), debug: true, size: 'small' });
    try {
      await sleep(1500);
      await shop.openSettings('work');
      await shop.page.locator('.spend-months summary').click();
      await shop.page.waitForSelector('.spend-book tr');
      await sleep(200);
      const rows = await shop.page.locator('.spend-book tr').allInnerTexts();
      check(rows.length === 15, `${rows.length} rows in the ledger`);
      check(rows.slice(0, 14).every((r) => r.includes('$5.00') && r.includes('50')), `a month reads wrong: ${rows[0]}`);
      check(rows[14].includes('$70.00'), `the sum reads ${rows[14]}`);
      // Closed and opened again: read afresh, no rows twice.
      await shop.page.locator('.spend-months summary').click();
      await shop.page.locator('.spend-months summary').click();
      await sleep(300);
      check(await shop.page.locator('.spend-book tr').count() === 15, 'opening the ledger again repeats its rows');
      await shop.page.locator('.spend-months').scrollIntoViewIfNeeded();
      const spills = await shop.page.locator('.card.settings').evaluate((c) => c.scrollWidth > c.clientWidth + 1);
      check(!spills, 'the ledger pushes the settings sideways');
      await shop.shot(join(out, 'ledger.png'));
    } finally {
      await shop.close();
    }
    const empty = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), debug: true, size: 'small' });
    try {
      await sleep(1500);
      await empty.openSettings('work');
      await empty.page.locator('.spend-months summary').click();
      await sleep(300);
      check(await empty.page.locator('.spend-book tr').count() === 1, 'an empty ledger has rows');
    } finally {
      await empty.close();
    }
  },

  /**
   * Choosing the model (plan-1.6.md F6): "saver" picked in settings, a commission runs on Haiku and the ledger keeps Haiku's
   * price; "best" picked on the slip's More runs that one commission on Opus, and settings still say "saver".
   */
  async model(lang, out) {
    const S = locale(lang).ui.setup;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const ledger = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
    try {
      await sleep(1500);
      await shop.openSettings('work');
      const rows = shop.page.locator('.model-row');
      check(await rows.count() === 3, `${await rows.count()} model tiers in settings`);
      check(await shop.page.locator('input[name=model-tier][value=balanced]').isChecked(), 'balanced is not the default');
      // Nothing in the ledger yet: each price is the table's guess, and says so.
      await shop.page.waitForFunction((t) => [...document.querySelectorAll('.model-cost')].every((c) => c.textContent.includes(t)), S.modelCostTable.split('{cost}').pop().trim().slice(-2));
      await shop.page.locator('section.model').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'model-settings.png'));
      await shop.page.locator('input[name=model-tier][value=saver]').check();
      await sleep(400);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).modelTier === 'saver', 'saver was not saved');
      await shop.page.keyboard.press('Escape');
      await sleep(400);

      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the commission on saver did not finish');
      const first = ledger();
      check(first.length === 1 && first[0].model === 'claude-haiku-sim', `the ledger says ${JSON.stringify(first)}`);
      // The stand-in charges a third of its usual price on Haiku, as the table does.
      check(first[0].usd > 0 && first[0].usd < 0.5, `a Haiku commission cost ${first[0].usd}`);

      // The slip's More: this one on the best model.
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.page.locator('form.commission .slip-more summary').click();
      check((await shop.page.locator('form.commission .slip-model option').first().innerText()).includes(S.modelTiers.saver), 'the slip does not say what settings pick');
      await shop.page.locator('form.commission .slip-model').selectOption('best');
      await shop.shot(join(out, 'model-slip.png'));
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the commission on best did not finish');
      const second = ledger().filter((e) => e.key !== first[0].key);
      check(second.length === 1 && second[0].model === 'claude-opus-sim', `the second commission's ledger line is ${JSON.stringify(second)}`);
      check(second[0].usd > first[0].usd * 3, `Opus (${second[0].usd}) did not cost more than Haiku (${first[0].usd})`);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).modelTier === 'saver', 'the slip changed settings');

      // Now the ledger has prices of its own for two tiers.
      await shop.openSettings('work');
      await shop.page.waitForFunction(() => document.querySelectorAll('.model-cost')[2]?.textContent.length > 0);
      const saverCost = await shop.page.locator('.model-row[data-tier=saver] .model-cost').innerText();
      check(!saverCost.includes(S.modelCostTable.split('{cost}').pop().trim().slice(-2)), `the saver price does not come from the ledger: ${saverCost}`);
      await shop.page.locator('section.model').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'model-ledger.png'));
    } finally {
      await shop.close();
    }
  },

  /**
   * Another provider (plan-1.6.md F7): a compatible service on this computer, chosen in settings. A wrong key is refused on
   * the spot; without prices no work starts; with them, the stand-in Claude gets that service's variables and nothing else,
   * reaches it with the key, and the ledger counts at the prices filled in.
   */
  async provider(lang, out) {
    const P = locale(lang).ui.setup.provider;
    const R = locale(lang).ui.run;
    const KEY = 'sk-sim-compatible-0001';
    const service = await startCompatible({ key: KEY, model: 'sim-model' });
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_TOKENS: '1' } });
    const page = shop.page;
    const fillIn = async (name, value) => page.locator(`.provider input[name=${name}]`).fill(value);
    try {
      await sleep(1500);
      await shop.openSettings('work');
      await page.locator('.provider-kind').selectOption('compatible');
      await page.waitForSelector('.provider input[name=baseUrl]');
      // A preset fills in the address and the model from the provider's own guide.
      await page.locator('.provider-preset').selectOption('deepseek');
      check(await page.locator('.provider input[name=baseUrl]').inputValue() === 'https://api.deepseek.com/anthropic', 'the preset did not fill in the address');
      check((await page.locator('.provider-trial').innerText()).includes(P.trial.slice(0, 6)), 'no trial note');
      await page.locator('.provider-preset').selectOption('');
      await fillIn('baseUrl', 'http://192.168.1.9:4000');
      await fillIn('model', 'sim-model');
      await fillIn('key', KEY);
      await page.locator('.provider-save').click();
      await page.waitForFunction((t) => document.querySelector('.provider-said')?.textContent === t, P.reasons.scheme);
      await fillIn('baseUrl', service.url);
      await fillIn('key', 'sk-sim-wrong');
      await page.locator('.provider-save').click();
      await page.waitForFunction((t) => document.querySelector('.provider-said')?.textContent === t, P.reasons.key);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).provider?.kind !== 'compatible', 'a refused provider was kept');
      await fillIn('key', KEY);
      await page.locator('.provider-save').click();
      await page.waitForFunction((t) => document.querySelector('.provider-said')?.textContent === t, P.saved);
      check(!readFileSync(join(home.data, 'settings.json'), 'utf8').includes(KEY), 'the key is in settings.json');
      check(service.requests.filter((r) => r.authorization === `Bearer ${KEY}`).length === 1, `the check reached the service ${service.requests.length} times`);
      await page.locator('section.provider').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'provider-settings.png'));
      await page.keyboard.press('Escape');
      await sleep(400);

      // No prices: nothing starts, and the card says where to fill them in.
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      await page.waitForFunction((t) => [...document.querySelectorAll('.card.serious')].some((c) => c.textContent.includes(t)), R.providerTitle, { timeout: 15_000 });
      await shop.shot(join(out, 'provider-noprice.png'));
      check(!existsSync(join(home.home, '.sim', 'env.json')), 'the stand-in ran without prices');
      await page.keyboard.press('Escape');
      await sleep(400);

      await shop.openSettings('work');
      await page.waitForSelector('.provider input[name=priceInput]');
      check(await page.locator('.provider input[name=key]').getAttribute('placeholder') === P.keyKept.replace('{hint}', '...0001'), 'the kept key is not shown by its end');
      await fillIn('priceInput', '1');
      await fillIn('priceOutput', '10');
      await page.locator('.provider-save').click();
      await page.waitForFunction((t) => document.querySelector('.provider-said')?.textContent === t, P.saved);
      await page.keyboard.press('Escape');
      await sleep(400);

      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the commission on the compatible service did not finish');
      const env = JSON.parse(readFileSync(join(home.home, '.sim', 'env.json'), 'utf8'));
      check(env.ANTHROPIC_BASE_URL === service.url && env.ANTHROPIC_AUTH_TOKEN === KEY && env.ANTHROPIC_API_KEY === '', `the stand-in was pointed at ${JSON.stringify({ ...env, ANTHROPIC_AUTH_TOKEN: env.ANTHROPIC_AUTH_TOKEN === KEY ? '(the key)' : '(not the key)' })}`);
      check(['ANTHROPIC_MODEL', 'ANTHROPIC_DEFAULT_OPUS_MODEL', 'ANTHROPIC_DEFAULT_SONNET_MODEL', 'ANTHROPIC_DEFAULT_HAIKU_MODEL', 'CLAUDE_CODE_SUBAGENT_MODEL'].every((n) => env[n] === 'sim-model'), `models: ${JSON.stringify(env)}`);
      check(!env.CLAUDE_CODE_USE_BEDROCK && !env.CLAUDE_CODE_USE_VERTEX && !env.AWS_PROFILE, 'another provider\'s variables reached the stand-in');
      check(service.requests.some((r) => r.authorization === `Bearer ${KEY}` && r.model === 'sim-model' && r.url === '/v1/messages'), 'the stand-in never reached the service');
      const lines = JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
      check(lines.length === 1 && lines[0].priced === true, `the ledger says ${JSON.stringify(lines)}`);
      // Each stand-in call reads 2,000 + 8,000 tokens and writes 150: $0.0115 at $1 and $10 a million.
      const calls = lines[0].usd / 0.0115;
      check(calls >= 1 && Math.abs(calls - Math.round(calls)) < 0.001, `the ledger's ${lines[0].usd} is not counted at the prices filled in`);
      check(!readFileSync(join(home.data, 'spend.json'), 'utf8').includes(KEY), 'the key is in the ledger');
      const logs = readdirSync(join(home.data, 'logs')).map((f) => readFileSync(join(home.data, 'logs', f), 'utf8')).join('\n');
      check(!logs.includes(KEY), 'the key is in the log');
    } finally {
      await shop.close();
      await service.close();
    }
  },

  /** A shop that has made a thousand things: still opens quickly, and anything on the shelf can be found. */
  async thousand(lang, out) {
    const S = locale(lang).ui.shelf;
    const N = locale(lang).ui.notebook;
    const kinds = ['page', 'research', 'edit', 'tidy', 'letter', 'sheet', 'plan', 'album', 'resume', 'notes', 'travel', 'tool'];
    const needle = lang === 'en' ? 'Needle in the haystack' : '草堆里的针';
    const day = (i) => Date.UTC(2024, 0, 1) + i * 86_400_000;
    const commissions = Array.from({ length: 1000 }, (_, i) => ({
      id: `c${day(i)}`, title: i === 500 ? needle : `${lang === 'en' ? 'Work' : '作品'} ${i + 1}`, date: new Date(day(i)).toISOString().slice(0, 10),
      result: 'done', choices: { Q: 'answer', R: 'another answer' }, asks: i % 7 ? [] : [{ ask: 'a bit warmer', date: '2024-01-01' }], folder: `C:/nowhere/${i}`, costUsd: 0.12,
      form: { want: `Make something for round ${i}`, template: kinds[i % kinds.length] },
    }));
    const memory = { commissions, stuckNotes: [], greeted: 'c1', shop: { done: 1000, told: [], grown: [], met: [] } };
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory) });
    const times = { memoryKb: Math.round(statSync(join(home.data, 'memory.json')).size / 1024) };

    const began = Date.now();
    let shop = await launch({ lang, home, size: 'small', debug: true });
    times.launch = Date.now() - began;
    const { page } = shop;
    const painted = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const timed = async (name, act) => {
      const t = Date.now();
      await act();
      await painted();
      times[name] = Date.now() - t;
    };
    const works = () => page.locator('.shelf-card li.work').count();
    const openShelf = async () => {
      await page.locator('.toolbar button.tool-btn').nth(2).click();
      await page.waitForSelector('.shelf-card');
    };
    /** From the press to the card on screen, timed in the page so that the script's own clicking does not count. */
    const opening = (button, card) => page.evaluate(async ([button, card]) => {
      const t = performance.now();
      document.querySelectorAll('.toolbar button.tool-btn')[button].click();
      while (!document.querySelector(card)) await new Promise((r) => setTimeout(r, 5));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return Math.round(performance.now() - t);
    }, [button, card]);
    try {
      await sleep(2500);
      times.shelf = await opening(2, '.shelf-card');
      check(await page.evaluate(() => document.activeElement?.classList.contains('shelf-search')), 'the shelf does not open ready to search');
      check(await works() === 40, `the shelf draws ${await works()} works at first`);
      await shop.shot(join(out, 'thousand-shelf.png'));

      await timed('search', () => page.keyboard.type(needle));
      check(await works() === 1, `searching finds ${await works()} works`);
      check((await page.locator('.shelf-card li.work').innerText()).includes(needle), 'searching finds the wrong work');
      await page.keyboard.press('Enter');
      check(await page.evaluate(() => !!document.activeElement?.closest('li.work')), 'Enter in the search box does not go to the first result');
      await page.locator('.shelf-search').focus();
      await page.keyboard.press('Escape');
      check(await page.locator('.shelf-card').count() === 1, 'Esc with words in the box closes the whole shelf');
      check(await page.locator('.shelf-search').inputValue() === '', 'Esc does not clear the words');
      check(await works() === 40, 'clearing the words does not bring the shelf back');
      // Still choosing a character: the list stays as it is until the word is settled.
      await page.evaluate(() => {
        const box = document.querySelector('.shelf-search');
        box.value = 'zzzz';
        box.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
      });
      check(await works() === 40, 'the list redraws while a word is still being composed');
      await page.evaluate(() => document.querySelector('.shelf-search').dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
      check(await works() === 0, 'the list does not follow when the word is settled');
      await page.locator('.shelf-search').fill('');
      await page.locator('.shelf-search').fill(new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(2024, 2, 1)));
      check(await works() === 31, `the month as written finds ${await works()} works`);
      await page.locator('.shelf-search').fill('');
      await page.locator('.shelf-search').fill('Make something for round 5 zzz');
      check(await page.locator('.works-none').innerText() === S.noMatch, 'finding nothing says nothing');
      await shop.shot(join(out, 'thousand-none.png'));
      await page.locator('.shelf-search').fill('');

      await page.locator('.kind-chip', { hasText: S.kinds.album }).click();
      check((await page.locator('.works-count').innerText()) === S.found.replace('{n}', String(commissions.filter((c) => c.form.template === 'album').length)), 'the album chip counts wrong');
      check(await page.locator('.by-kind .kind-chip[aria-pressed=true]').count() === 1, 'more than one chip is pressed');
      await page.locator('.works-more button').click();
      check(await works() === 80, `the next page holds ${await works()} works`);
      const moved = await page.evaluate(() => document.activeElement?.closest('li.work') === document.querySelectorAll('li.work')[40]);
      check(moved, 'the keyboard does not land on the first of the new works');
      const spills = await page.locator('.shelf-card').evaluate((c) => c.scrollWidth > c.clientWidth + 1);
      check(!spills, 'the chips push the shelf sideways');
      await shop.shot(join(out, 'thousand-album.png'));
      await page.keyboard.press('Escape');
      await sleep(300);

      times.notebook = await opening(3, '.notebook');
      const entries = () => page.locator('.notebook-pages section:not(.notebook-days) > ul > li:not(.notebook-more)').count();
      check(await entries() === 20, `the notebook draws ${await entries()} commissions at first`);
      await page.locator('.notebook-more button').click();
      check(await entries() === 40, `the next page holds ${await entries()} commissions`);
      const landed = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('.notebook-pages section:not(.notebook-days) > ul > li')];
        return rows.indexOf(document.activeElement?.closest('li'));
      });
      check(landed === 20, `after showing more, the keyboard is on row ${landed} instead of the first new one`);
      await shop.shot(join(out, 'thousand-notebook.png'));
      await page.keyboard.press('Escape');
      await sleep(300);

      // One more: the whole notebook is saved again, and it should still feel like nothing.
      await timed('oneMore', async () => {
        await shop.order({ template: 'demo' });
        await shop.submit();
        check((await shop.workUntilDone()).ok, 'the thousand and first commission did not finish');
      });
      // The board is read again after every round, and the whole shop waits while it is.
      times.board = await page.evaluate(async () => { const t = performance.now(); await window.lamplight.projectBoard(); return Math.round(performance.now() - t); });
      check(times.board < 1000, `the board took ${times.board} ms to read`);
      await page.keyboard.press('Escape');
      await sleep(300);
      await openShelf();
      const top = await page.locator('.shelf-card li.work').first().innerText();
      check(top.includes(locale(lang).ui.templates.demo.split(/[:：]/).at(-1).trim()), `the newest is not first: ${top}`);
    } finally {
      await shop.close();
    }

    const again = Date.now();
    shop = await launch({ lang, home, size: 'small', debug: true });
    times.relaunch = Date.now() - again;
    await shop.close();
    const bare = Date.now();
    shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), size: 'small', debug: true });
    times.launchEmpty = Date.now() - bare;
    await shop.close();
    const saved = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    check(saved.commissions.length === 1001, `${saved.commissions.length} commissions kept`);
    console.log(`  thousand ${lang} ${JSON.stringify(times)}`);
    writeFileSync(join(out, `thousand-${lang}.json`), JSON.stringify(times, null, 2));
    check(times.shelf < 1000, `the shelf took ${times.shelf} ms to open`);
    check(times.notebook < 1000, `the notebook took ${times.notebook} ms to open`);
    check(times.search < 1000, `typing a search took ${times.search} ms`);
  },

  /** The lines said once in a shop's life: heard whole, one at a time, and not while nobody can hear them. */
  async grownline(lang, out) {
    const L = locale(lang);
    const painting = lang === 'en' ? ["There's a little painting on the wall.", 'Bought it the day we finished the first job.'] : ['墙上挂了幅小画。', '第一单做完那天买的。'];
    const sprout = lang === 'en' ? ["There's a sprout in the beds out back.", 'Planted the day the first job was done.'] : ['后院菜地冒芽了。', '第一单做完那天种的。'];
    const ripe = lang === 'en' ? 'First vegetable out back is ripe.' : '后院第一棵菜熟了。';
    const seed = (done) => ({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [], stuckNotes: [], greeted: 'c1', shop: { done, told: [], grown: [], met: [] } }) });
    const finishOne = async (shop) => {
      await sleep(2000);
      // Everything said from now on, as it appears over people's heads.
      await shop.page.evaluate(() => {
        window.heard = [];
        setInterval(() => {
          const now = document.getElementById('labels').innerText;
          if (window.heard.at(-1) !== now) window.heard.push(now);
        }, 200);
      });
      await shop.order({ template: 'demo' });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the commission did not finish');
    };
    const heard = (shop, words) => shop.page.evaluate((words) => window.heard.some((h) => h.includes(words)), words);
    const hearUntil = async (shop, words, ms) => {
      for (const start = Date.now(); Date.now() - start < ms; await sleep(500)) if (await heard(shop, words)) return true;
      return false;
    };

    // The first work brings two such lines. Adeng is out when the first falls due, and the result card is open before that.
    let shop = await launch({ lang, home: freshHome(seed(0)), debug: true, speed: 100 });
    try {
      await finishOne(shop);
      await sleep(12_000);
      check(!(await heard(shop, painting[0])), 'a line that comes once was said while the result card was open');
      await shop.page.evaluate(() => {
        const scene = window.lamplightDebug.scene;
        const real = scene.anchorOf.bind(scene);
        scene.anchorOf = (who) => (window.adengOut && who === 'adeng' ? null : real(who));
        window.adengOut = true;
      });
      await shop.page.keyboard.press('Escape');
      await sleep(5000);
      check(!(await heard(shop, painting[0])), 'the line was said with the speaker out');
      await shop.page.evaluate(() => { window.adengOut = false; });
      check(await hearUntil(shop, painting[0], 8000), 'the line about what grew was never said');
      check(await hearUntil(shop, painting[1], 15_000), 'the line about what grew was cut short');
      check(await hearUntil(shop, sprout[0], 15_000), 'the line about the beds was never said');
      check(await hearUntil(shop, sprout[1], 15_000), 'the line about the beds was cut short');
      await shop.shot(join(out, 'grownline.png'));
    } finally {
      await shop.close();
    }

    // Out in the back garden nobody hears what is said indoors: it waits until they come back.
    shop = await launch({ lang, home: freshHome(seed(3)), debug: true, speed: 100 });
    try {
      await finishOne(shop);
      await shop.page.keyboard.press('Escape');
      await sleep(300);
      await shop.hotspot(L.ui.access.hotspotGarden);
      await sleep(14_000);
      check(await shop.page.evaluate(() => window.lamplightDebug.scene.view === 'garden'), 'never got to the garden');
      check(!(await heard(shop, ripe)), 'the line about the beds was said indoors with nobody in to hear it');
      await shop.hotspot(L.ui.access.hotspotShop);
      check(await hearUntil(shop, ripe, 20_000), 'the line about the beds was lost to the garden');
    } finally {
      await shop.close();
    }

    // Everything forgotten: nobody then mentions what has gone.
    shop = await launch({ lang, home: freshHome(seed(0)), debug: true, speed: 100 });
    try {
      await finishOne(shop);
      const { title } = JSON.parse(readFileSync(join(shop.home.data, 'memory.json'), 'utf8')).commissions[0];
      await shop.page.locator('.toolbar button.tool-btn').nth(3).click();
      await shop.page.waitForSelector('.notebook');
      await shop.page.locator('.notebook .actions button').click();
      await shop.page.locator('.notebook .actions button', { hasText: L.ui.notebook.forgetYes }).click();
      await shop.page.waitForSelector('.notebook-empty');
      await shop.page.keyboard.press('Enter');
      await sleep(16_000);
      check(!(await heard(shop, painting[0])), 'the painting was mentioned after everything was forgotten');
      // And it is really gone from the disk: what was asked for, in any file the shop wrote.
      const written = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? written(join(dir, e.name)) : [join(dir, e.name)]));
      const left = written(shop.home.data).filter((f) => /\.(json|jsonl|log)$/.test(f) && readFileSync(f, 'utf8').includes(title));
      check(left.length === 0, `still holding the title after forgetting: ${left.join(', ')}`);
    } finally {
      await shop.close();
    }
  },

  /**
   * A hundred works on (road-to-1.1.md A9): nothing drops off the shelf or the notebook, the shop's days read right, and
   * every piece the shop gathers is out, in the cafe and in the study.
   */
  async days(lang, out) {
    const N = locale(lang).ui.notebook;
    const day = (i) => Date.UTC(2026, 0, 1 + i);
    const title = (i) => (i === 99 ? 'A very long name '.repeat(20).trim() : `work ${i + 1}`);
    const commissions = Array.from({ length: 100 }, (_, i) => ({
      id: `c${day(i)}`, title: title(i), date: new Date(day(i)).toISOString().slice(0, 10), result: 'done', choices: {}, folder: 'C:/nowhere',
      // Every fifth a Word document from the print shop, and every fifth a free-form order kept at home (plan-1.8 H7).
      form: i % 5 === 1 ? { want: 'x', template: 'document' } : i % 5 === 2 ? { want: 'x' } : { want: 'x', template: 'page' },
    }));
    const grown = COUNTED_PIECES.map(([id, at]) => ({ id, date: new Date(day(at - 1)).toISOString().slice(0, 10) }));
    const memory = { commissions, stuckNotes: [], greeted: 'c1', shop: { done: 100, told: [], grown, met: [{ id: 'baker', date: '2026-01-03' }] } };
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory) }), size: 'small', debug: true });
    const notebook = async () => {
      await shop.page.locator('.toolbar button.tool-btn').nth(3).click();
      await shop.page.waitForSelector('.notebook');
      await sleep(300);
    };
    try {
      await sleep(2500);
      await shop.page.locator('.toolbar button.tool-btn').nth(2).click();
      await shop.page.waitForSelector('.shelf-card');
      // The shelf shows forty at a time; the rest come with "more".
      while (await shop.page.locator('.shelf-card li.works-more button').count()) await shop.page.locator('.shelf-card li.works-more button').click();
      const shelved = await shop.page.locator('.shelf-card ul.works > li.work').count();
      check(shelved === 100, `${shelved} of 100 works on the shelf`);
      // By the shop that made it (plan-1.8 H7): the print shop's twenty, then with a kind it never makes, none.
      const S = locale(lang).ui.shelf;
      const byShop = shop.page.locator('.shelf-card .by-shop button.kind-chip');
      check(await byShop.count() === 4, `${await byShop.count()} chips in the shop row, not All, home, print and workshop`);
      await byShop.filter({ hasText: S.shops.print }).click();
      while (await shop.page.locator('.shelf-card li.works-more button').count()) await shop.page.locator('.shelf-card li.works-more button').click();
      const printed = await shop.page.locator('.shelf-card ul.works > li.work').count();
      check(printed === 20, `${printed} works from the print shop, not 20`);
      check((await shop.page.locator('.shelf-card .works-count').innerText()) === S.found.replace('{n}', '20'), 'the count does not say 20 found');
      await shop.shot(join(out, 'days-shelf-print.png'));
      await shop.page.locator('.shelf-card .by-kind button.kind-chip').filter({ hasText: S.kinds.page }).click();
      check(await shop.page.locator('.shelf-card ul.works > li.work').count() === 0, 'pages show under the print shop');
      await shop.page.locator('.shelf-card .by-shop button.kind-chip').filter({ hasText: S.shops.home }).click();
      const home = await shop.page.locator('.shelf-card .works-count').innerText();
      check(home === S.found.replace('{n}', '20'), `free-form pages at home: ${home}`);
      await shop.page.keyboard.press('Escape');
      await sleep(300);

      await notebook();
      const days = await shop.page.locator('.notebook-days').innerText();
      for (const line of [
        N.firstWork.replace('{title}', 'work 1'), N.nthWork.replace('{n}', '10').replace('{title}', 'work 10'), N.nthWork.replace('{n}', '25').replace('{title}', 'work 25'),
        N.nthWork.replace('{n}', '50').replace('{title}', 'work 50'),
        N.bedRipe, N.bedFull, N.metLine.replace('{name}', locale(lang).guests.baker),
        ...COUNTED_PIECES.filter(([, at]) => at > 50).map(([id]) => N.grewLine.replace('{item}', locale(lang).growth[id])),
      ]) check(days.includes(line), `not in the shop's days: ${line}`);
      check(await shop.page.locator('.notebook-pages').evaluate((p) => p.scrollTop) === 0, 'the notebook opens scrolled past the shop\'s days');
      const spills = await shop.page.locator('.notebook-pages').evaluate((p) => p.scrollWidth > p.clientWidth + 1);
      check(!spills, 'a long name pushes the notebook sideways');
      await shop.shot(join(out, 'days.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(300);
      const missing = await shop.page.evaluate((ids) => ids.filter((id) => !window.lamplightDebug.scene.growth.shows(id)), COUNTED_PIECES.map(([id]) => id));
      check(missing.length === 0, `not out in the shop at a hundred: ${missing}`);

      // Someone new comes in: the page says so next time.
      await shop.page.evaluate('void window.lamplightDebug.scene.guestVisit("postman", [])');
      await shop.page.waitForFunction(() => window.lamplightDebug.scene.guest, null, { timeout: 12_000 });
      await sleep(500);
      await notebook();
      check((await shop.page.locator('.notebook-days').innerText()).includes(N.metLine.replace('{name}', locale(lang).guests.postman)), 'the postman is not in the days');
      // Keep and Forget take away the button that was pressed: the keyboard must not fall out of the card.
      const focused = () => shop.page.evaluate(() => document.activeElement?.textContent ?? '');
      await shop.page.locator('.notebook .actions button').click();
      check(await focused() === N.keep, 'asking to forget does not put the focus on Keep');
      await shop.shot(join(out, 'forget.png'));
      await shop.page.keyboard.press('Enter');
      check(await focused() === N.forget, 'Keep leaves the keyboard nowhere');
      await shop.page.keyboard.press('Enter');
      await shop.page.locator('.notebook .actions button', { hasText: N.forgetYes }).click();
      await shop.page.waitForSelector('.notebook-empty');
      check(await focused() === '\u2713', 'Forget leaves the keyboard nowhere');
      await shop.page.keyboard.press('Enter');
      await shop.page.waitForSelector('.notebook', { state: 'detached', timeout: 3000 });
    } finally {
      await shop.close();
    }

    // A shop that has made nothing has no such page.
    const fresh = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }) });
    try {
      await sleep(2500);
      await fresh.page.locator('.toolbar button.tool-btn').nth(3).click();
      await fresh.page.waitForSelector('.notebook');
      check(await fresh.page.locator('.notebook-days').count() === 0, 'an empty shop has days');
    } finally {
      await fresh.close();
    }

    // The shop at a hundred, in both rooms, by daylight and with nothing up for a festival.
    for (const scene of ['cafe', 'study']) {
      const full = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { scene }), 'memory.json': JSON.stringify(memory) }), size: 'large', debug: true });
      try {
        await full.page.waitForFunction(() => window.lamplightDebug?.scene?.growth?.shows('plaque'));
        await full.page.evaluate(() => {
          const { scene } = window.lamplightDebug;
          scene.setWeather('clear', null, false);
          scene.setPeriod('day', true);
        });
        await sleep(600);
        await full.shot(join(out, `days-100-${scene}.png`));
      } finally {
        await full.close();
      }
    }
  },

  /**
   * The vegetable beds come up with the works finished, say so three times, and a round of changes does not count. Once
   * full they follow the season (road-to-1.1.md A9), all the way to a hundred works.
   */
  async beds(lang, out) {
    const seed = (done) => ({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({ commissions: [], stuckNotes: [], shop: { done, told: [], grown: [] } }),
    });
    // Works done, season -> beds by stage. Before they are full the season makes no difference.
    const expected = [
      [0, 'autumn', {}], [1, 'winter', { sprout: 1 }], [4, 'spring', { ripe: 1, sprout: 1 }], [12, 'autumn', { ripe: 3, sprout: 1 }],
      [25, 'summer', { ripe: 8 }], [60, 'spring', { young: 8 }], [100, 'summer', { ripe: 8 }], [100, 'autumn', { harvest: 8 }], [100, 'winter', { winter: 6, rest: 2 }],
    ];
    const WORDS = { ripe: 'bedsRipe', sprout: 'bedsSprout', young: 'bedsYoung', harvest: 'bedsHarvest', winter: 'bedsWinter', rest: 'bedsRest' };
    for (const [done, season, stages] of expected) {
      const shop = await launch({ lang, home: freshHome(seed(done)), size: 'large', debug: true });
      try {
        await sleep(2500);
        await shop.page.evaluate((season) => {
          const { scene } = window.lamplightDebug;
          scene.setWeather('clear', null, false);
          scene.setSeason(season);
          scene.setPeriod('day', true);
        }, season);
        const beds = await shop.page.evaluate(() => window.lamplightDebug.scene.garden.beds);
        const seen = Object.fromEntries(Object.keys(WORDS).map((k) => [k, beds.filter((b) => b === k).length]).filter(([, n]) => n));
        check(JSON.stringify(seen) === JSON.stringify(stages), `${done} works in ${season}: ${JSON.stringify(seen)} instead of ${JSON.stringify(stages)}`);
        await shop.hotspot(shop.L.ui.access.hotspotGarden);
        await sleep(900);
        await shop.hotspot(shop.L.ui.access.hotspotBeds);
        await sleep(200);
        const A = shop.L.ui.access;
        const says = Object.entries(stages).map(([stage, n]) => A[WORDS[stage]].replace('{n}', n)).join(A.bedsAnd);
        const label = done === 0 ? A.bedsBare : `${A.hotspotBeds}${A.bedsSay}${says}`;
        check((await shop.page.locator('body').innerText()).includes(label), `${done} works: no "${label}" over the beds`);
        await shop.page.screenshot({ path: join(out, `beds-${done}-${season}.png`) });
        // Opening the shop again is not news: nobody brings the beds up.
        if (done === 12) {
          await shop.hotspot(shop.L.ui.access.hotspotShop);
          await sleep(13_000);
          await shop.page.locator('.toolbar button.tool-btn').nth(4).click();
          await shop.page.waitForSelector('.caption-card');
          const log = await shop.page.locator('.caption-card').innerText();
          check(!log.includes(lang === 'en' ? 'First vegetable' : '第一棵菜熟了'), 'the beds were news again on opening the shop');
        }
      } finally {
        await shop.close();
      }
    }

    // The fourth work: the first plant is ripe, and Laoshi says so.
    const home = freshHome(seed(3));
    const shop = await launch({ lang, home, speed: 100, debug: true });
    try {
      await sleep(2500);
      check((await runOne(shop, { template: 'letter', want: W[lang].letter }, { answers: demoAnswers })).ok, 'the fourth work did not finish');
      await shop.page.keyboard.press('Escape');
      const beds = await shop.page.evaluate(() => window.lamplightDebug.scene.garden.beds);
      check(beds[0] === 'ripe', `after the fourth work the first bed is ${beds[0]}`);
      const words = lang === 'en' ? 'First vegetable' : '第一棵菜熟了';
      await shop.page.waitForFunction((words) => document.body.innerText.includes(words), words, { timeout: 45_000 });
    } finally {
      await shop.close();
    }
  },

  /** Neighbours and Xiaoju are seen through the windows on their way to and from the door, in both scenes. */
  async passers(lang, out) {
    for (const sceneName of ['cafe', 'study']) {
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { scene: sceneName }) }), debug: true, size: 'large' });
      const { page } = shop;
      const shape = () => page.evaluate(() => {
        const s = window.lamplightDebug.scene.children.list.find((o) => o.depth === 0.55);
        return s ? { x: s.x, tinted: s.isTinted, masked: Boolean(s.mask) } : null;
      });
      const visit = () => page.evaluate('void window.lamplightDebug.scene.guestVisit("baker", [])');
      const guest = () => page.evaluate(() => Boolean(window.lamplightDebug.scene.guest));
      try {
        await sleep(2500);
        // Coming in: along the wall from the far end, nobody in the shop until they reach the door.
        await visit();
        await sleep(600);
        const a = await shape();
        check(a?.tinted && a.masked, `${sceneName}: nobody behind the glass: ${JSON.stringify(a)}`);
        check(!(await guest()), `${sceneName}: the neighbour is indoors before reaching the door`);
        const shots = [];
        for (const at of [24, 62, 208]) {
          await page.waitForFunction((at) => {
            const s = window.lamplightDebug.scene.children.list.find((o) => o.depth === 0.55);
            return !s || s.x >= at;
          }, at, { timeout: 8000 });
          shots.push(await shop.shot(join(out, `passers-${sceneName}-${at}.png`)));
        }
        await page.waitForFunction(() => window.lamplightDebug.scene.guest, null, { timeout: 8000 });
        check(!(await shape()), `${sceneName}: still behind the glass once indoors`);
        await page.waitForFunction(() => !window.lamplightDebug.scene.guest, null, { timeout: 30000 });
        // Going out: back along the wall.
        await sleep(300);
        const b = await shape();
        check(b && b.x < 296, `${sceneName}: nobody walking away: ${JSON.stringify(b)}`);
        await page.waitForFunction(() => !window.lamplightDebug.scene.children.list.some((o) => o.depth === 0.55), null, { timeout: 8000 });

        // A commission comes in while they are on the way: they walk on by.
        await visit();
        await sleep(400);
        await page.evaluate(() => { window.lamplightDebug.scene.sendGuestAway(); });
        await page.waitForFunction(() => !window.lamplightDebug.scene.children.list.some((o) => o.depth === 0.55), null, { timeout: 8000 });
        await sleep(600);
        check(!(await guest()), `${sceneName}: came in although a commission started`);

        // Less motion: no one goes by, and the door still works.
        await page.evaluate(() => window.lamplightDebug.scene.setReducedMotion(true));
        await visit();
        await sleep(300);
        check(!(await shape()), `${sceneName}: walking past with less motion asked for`);
        await page.waitForFunction(() => window.lamplightDebug.scene.guest, null, { timeout: 8000 });
      } finally {
        await shop.close();
      }
    }
  },

  /** A whole commission without touching the mouse: every stop shows where the focus is, and cards keep it inside. */
  async keyboard(lang, out) {
    const shop = await launch({ lang, home: freshHome(), speed: 250, size: 'small', debug: true });
    const { page, L } = shop;
    const faults = [];
    const here = () => page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const typing = e.matches('input, textarea');
      return {
        name: e.getAttribute('aria-label') || e.textContent?.trim().slice(0, 24) || e.className,
        shows: typing || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none',
        inView: r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight,
        inCard: Boolean(e.closest('.card, .dialog, .serious, .backdrop, .welcome, .settings')),
      };
    });
    const tab = async () => {
      await page.keyboard.press('Tab');
      await sleep(60);
      const f = await here();
      if (f && !f.shows) faults.push(`no focus ring on "${f.name}"`);
      if (f && !f.inView) faults.push(`focus off screen on "${f.name}"`);
      return f;
    };
    /** Tab until the focus is on something by this name; how many presses it took is part of the result. */
    const tabTo = async (name, most = 60) => {
      for (let i = 1; i <= most; i++) {
        if ((await tab())?.name === name) return i;
      }
      throw new Error(`Tab never reached "${name}"`);
    };
    const tabToButton = async (selector, most = 40) => {
      for (let i = 1; i <= most; i++) {
        await tab();
        if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return i;
      }
      throw new Error(`Tab never reached ${selector}`);
    };
    const staysInside = async (what, presses = 25) => {
      for (let i = 0; i < presses; i++) {
        const f = await tab();
        if (!f?.inCard) {
          faults.push(`${what}: Tab left the card, to "${f?.name ?? 'nothing'}"`);
          return;
        }
      }
    };
    try {
      // The welcome.
      await shop.maybe('.welcome input[type=text]', 8000);
      await page.keyboard.type(lang === 'en' ? 'Sam' : '小林');
      await staysInside('welcome');
      for (let i = 0; i < 3; i++) {
        await tabToButton('.welcome .actions button.default');
        await page.keyboard.press('Enter');
        await sleep(400);
      }
      await sleep(1500);

      // The commission slip.
      await tabTo(L.ui.toolbar.order);
      await page.keyboard.press('Enter');
      await page.waitForSelector('form.commission');
      await sleep(300);
      check(await page.evaluate(() => document.activeElement?.matches('form.commission textarea, form.commission input')), 'the slip does not start in a field');
      await page.keyboard.type(W[lang].letter);
      await staysInside('slip');
      await tabToButton('form.commission button.default');
      await shop.shot(join(out, 'keyboard-slip.png'));
      await page.keyboard.press('Enter');
      await sleep(1500);

      // While it runs: the progress card opens and gives the focus back.
      await tabTo(L.ui.toolbar.progress);
      await page.keyboard.press('Enter');
      await page.waitForSelector('.running-card');
      await staysInside('progress', 12);
      await shop.shot(join(out, 'keyboard-progress.png'));
      await page.keyboard.press('Escape');
      await sleep(300);
      const back = await here();
      // The same button is called Commission again once the work is done, and that may happen while the card is open.
      if (![L.ui.toolbar.progress, L.ui.toolbar.order].includes(back?.name)) faults.push(`closing the progress card left the focus on "${back?.name ?? 'nothing'}"`);

      const r = await shop.workUntilDone();
      check(r.ok, 'the commission did not finish on Enter alone');
      await staysInside('result', 12);
      await shop.shot(join(out, 'keyboard-result.png'));
      await page.keyboard.press('Escape');
      await sleep(400);

      // A long summary scrolls by itself, and the browser makes that a stop too: the buttons after it stay in reach.
      await page.evaluate((summary) => window.lamplightDebug.ui.showResult({ ok: true, workDir: 'C:/w', files: ['C:/w/page.html'], main: 'C:/w/page.html', costUsd: 0.42, summary, id: 'c1015', round: 2, canRestore: true }), 'long summary line. '.repeat(120));
      await sleep(300);
      await tabToButton('.result-card .result-report', 12);
      await tabToButton('.result-card .actions button.default', 12);
      await page.keyboard.press('Escape');
      await sleep(300);

      // The shelf and the notebook.
      await tabTo(L.ui.shelf.title);
      await page.keyboard.press('Enter');
      await page.waitForSelector('.shelf-card');
      await staysInside('shelf', 8);
      await page.keyboard.press('Escape');
      await tabTo(L.ui.notebook.title);
      await page.keyboard.press('Enter');
      await sleep(400);
      await staysInside('notebook', 8);
      await page.keyboard.press('Escape');

      // Out to the garden through the back door and back in.
      await tabTo(L.ui.access.hotspotGarden);
      await page.keyboard.press('Enter');
      await sleep(900);
      check(await page.evaluate(() => window.lamplightDebug.scene.view) === 'garden', 'Enter on the back door did not go to the garden');
      await tabTo(L.ui.access.hotspotShop);
      await page.keyboard.press('Enter');
      await sleep(900);
      check(await page.evaluate(() => window.lamplightDebug.scene.view) === 'shop', 'Enter on the door did not come back');

      // Settings, every tab.
      await tabTo(L.ui.toolbar.settings);
      await page.keyboard.press('Enter');
      await page.waitForSelector('.settings .tabs');
      await staysInside('settings', 30);
      await shop.shot(join(out, 'keyboard-settings.png'));

      // The legal sheet lies over settings: Tab stays on the sheet.
      await page.evaluate(() => window.lamplightDebug.ui.showLegal('terms'));
      await page.waitForSelector('#legal');
      for (let i = 0; i < 6; i++) {
        await tab();
        if (!(await page.evaluate(() => Boolean(document.activeElement?.closest('#legal'))))) {
          faults.push('legal sheet: Tab left the sheet');
          break;
        }
      }
      await page.keyboard.press('Escape');
      await sleep(200);
      await page.keyboard.press('Escape');
    } finally {
      await shop.close();
    }
    check(!faults.length, [...new Set(faults)].join('; '));
  },

  /** The computer loses power, a process dies, a folder disappears: the shop opens again and nothing delivered is lost. */
  async crash(lang, out) {
    const open = async (home, opts = {}) => {
      const shop = await launch({ lang, home, speed: 120, ...opts });
      await sleep(2500);
      return shop;
    };
    const start = async (shop) => {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      await sleep(5000);
      return pendingRounds(shop.home)[0].workDir;
    };
    const pull = async (shop) => {
      // The app's own process: what Playwright started may be only a wrapper around it.
      process.kill(await shop.app.evaluate(() => process.pid), 'SIGKILL');
      await sleep(3000);
    };
    const finished = (home) => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.filter((c) => c.result === 'done');

    // The plug is pulled halfway through: the shop offers to carry on, and it counts as one work.
    let home = freshHome({ 'settings.json': onboarded(lang) });
    const log = join(home.home, 'stand-in.log');
    let shop = await open(home, { speed: 600, simEnv: { SIM_LOG: log } });
    const workDir = await start(shop);
    await pull(shop);
    const size = statSync(log).size;
    await sleep(5000);
    check(statSync(log).size === size, 'the stand-in kept working after the app died');
    shop = await open(home);
    const resume = await shop.maybe('.pending-card button.default', 8000);
    check(resume, 'pulled plug: the unfinished commission was not offered');
    await shop.shot(join(out, 'crash-pending.png'));
    await resume.click();
    check((await shop.workUntilDone({ answers: demoAnswers })).ok, 'pulled plug: it did not finish when carried on');
    await shop.page.keyboard.press('Escape');
    await sleep(1000);
    check(finished(home).length === 1, `pulled plug: ${finished(home).length} works counted`);
    check(readdirSync(workDir).length > 0, 'pulled plug: nothing in the commission folder');

    // Pulled with the result still on the table: the work is safe, and nothing is left to carry on.
    check((await runOne(shop, { template: 'letter', want: W[lang].letter }, { answers: demoAnswers })).ok, 'second commission');
    await pull(shop);
    shop = await open(home);
    check(!(await shop.maybe('.pending-card', 3000)), 'finished work: offered to carry on');
    check(finished(home).length === 2, `finished work: ${finished(home).length} works counted`);
    await shop.close();

    // Half-written files from a write that never finished are ignored.
    for (const name of ['settings.json', 'memory.json', 'pending.json', 'spend.json']) writeFileSync(join(home.data, `${name}.tmp`), '{"half');
    shop = await open(home, { speed: 600 });
    check(finished(home).length === 2, 'half-written files: works lost');
    check(!(await shop.maybe('.pending-card', 2000)), 'half-written files: offered to carry on');

    // The commission's folder is emptied while it runs (Windows will not delete a folder in use): the shop says
    // something and takes the next one.
    let gone = await start(shop);
    for (const name of readdirSync(gone)) rmSync(join(gone, name), { recursive: true, force: true });
    const during = await shop.workUntilDone({ answers: demoAnswers, timeout: 90_000 });
    check(!during.timeout, 'folder emptied: the shop never said anything');
    await shop.shot(join(out, 'crash-folder-gone.png'));
    await shop.page.keyboard.press('Escape');
    await sleep(800);
    check(await shop.page.locator('button.hotspot').count() > 0, 'folder emptied: the shop is gone');
    await shop.close();

    // Deleted while the shop is closed, then carried on.
    home = freshHome({ 'settings.json': onboarded(lang) });
    shop = await open(home, { speed: 600 });
    gone = await start(shop);
    await pull(shop);
    // Windows keeps the folder locked until the stand-in has seen the pipe close and gone.
    rmSync(gone, { recursive: true, force: true, maxRetries: 20, retryDelay: 500 });
    shop = await open(home);
    const again = await shop.maybe('.pending-card button.default', 8000);
    check(again, 'folder gone: the unfinished commission was not offered');
    await again.click();
    const after = await shop.workUntilDone({ answers: demoAnswers, timeout: 90_000 });
    check(!after.timeout, 'folder gone: carrying on never ended');
    await shop.shot(join(out, 'crash-carried-on-gone.png'));
    await shop.close();

    // Claude Code itself falls over, on a kind made at home: a plain card, and the shop stays open.
    shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: 300, scenario: 'crash' });
    await sleep(2500);
    await shop.order({ template: 'travel', want: W[lang].travel });
    await shop.submit();
    const fell = await shop.workUntilDone({ answers: demoAnswers, timeout: 60_000 });
    await shop.shot(join(out, 'crash-standin.png'));
    check(fell.stopped?.title === shop.L.ui.run.failedTitle, `Claude Code fell over: ${JSON.stringify(fell).slice(0, 200)}`);
    // What it did manage is one click away, and the plan is still up in case it carries on.
    check(await shop.page.locator('#ui > .card button', { hasText: shop.L.ui.run.seeSoFar }).count() === 1, 'nothing leads to what was done so far');
    check(await shop.page.locator('#board').evaluate((b) => b.childElementCount) > 0, 'the plan went while the card still offers to carry on');
    // Put away, the card takes the plan off the blackboard with it: nothing is going on any more.
    await shop.page.keyboard.press('Escape');
    await sleep(300);
    check(await shop.page.locator('#board').evaluate((b) => b.childElementCount) === 0, 'the blackboard still shows the plan of a commission that stopped');
    await shop.close();

    // Another card takes its place: that puts it away too.
    shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: 300, scenario: 'crash' });
    await sleep(2500);
    await shop.order({ template: 'travel', want: W[lang].travel });
    await shop.submit();
    check((await shop.workUntilDone({ answers: demoAnswers, timeout: 60_000 })).stopped, 'no card when it fell over');
    await shop.hotspot(shop.L.ui.access.hotspotCounter);
    await sleep(400);
    check(await shop.page.locator('#board').evaluate((b) => b.childElementCount) === 0, 'the blackboard kept the plan when another card replaced the stop card');
    await shop.close();

    // Called off: the plan goes from the blackboard, no card about it.
    shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: 800 });
    await sleep(2500);
    await shop.order({ template: 'travel', want: W[lang].travel });
    await shop.submit();
    await sleep(6000);
    check(await shop.page.locator('#board').evaluate((b) => b.childElementCount) > 0, 'no plan on the blackboard to call off');
    // Called off from the running card, asked twice (B5: by its run id, which the card knows).
    await shop.hotspot(shop.L.ui.access.hotspotCounter);
    await shop.page.locator('.running-card .progress-cancel').click();
    await shop.page.locator('.running-card .progress-cancel').click();
    await sleep(2500);
    check(await shop.page.locator('#board').evaluate((b) => b.childElementCount) === 0, 'the blackboard kept the plan of a commission called off');
    await shop.close();

    // Carried on from the card: it finishes, and the notebook has one entry for it.
    const stopped = freshHome({ 'settings.json': onboarded(lang) });
    shop = await launch({ lang, home: stopped, speed: 300, scenario: 'crash' });
    await sleep(2500);
    await shop.order({ template: 'travel', want: W[lang].travel });
    await shop.submit();
    check((await shop.workUntilDone({ answers: demoAnswers, timeout: 60_000 })).stopped, 'no card when it fell over');
    await shop.retry();
    check((await shop.workUntilDone({ answers: demoAnswers, timeout: 90_000 })).ok, 'carrying on did not finish');
    const entries = JSON.parse(readFileSync(join(stopped.data, 'memory.json'), 'utf8')).commissions;
    check(entries.length === 1 && entries[0].result === 'done', `the notebook has ${entries.map((c) => c.result)} for one commission`);
    await shop.close();
  },

  /** Everything fixed in the shop answers: a name on hover, a key to reach it, and a word or a light, for nothing. */
  async objects(lang, out) {
    for (const scene of ['cafe', 'study']) {
      const home = freshHome({ 'settings.json': onboarded(lang, { scene, budgetUsd: 5 }) });
      const shop = await launch({ lang, home, size: 'medium', speed: Math.max(SPEED, 1500) });
      try {
        await sleep(1500);
        const O = shop.L.ui.objects;
        // Press until the answer shows: a line the shop was about to say anyway can take the bubble first.
        const ask = async (name, lines) => {
          for (let i = 0; i < 5; i++) {
            // Watched from before the press: at this speed the work's next line can be over it in half a second.
            const shown = shop.page.waitForFunction((lines) => lines.some((l) => document.body.innerText.includes(l)), lines, { timeout: 2000 }).then(() => true, () => false);
            await shop.hotspot(name);
            if (await shown) return;
          }
          await shop.shot(join(out, 'objects-stuck.png'));
          throw new Error(`nobody said ${lines[0]}`);
        };
        await ask(O.names.clock, [O.clock.split('{')[0]]);
        await ask(O.names.frontdoor, Object.values(O.door));
        await ask(O.names.window, [O.window.split('{')[0]]);
        for (const [name, lines] of [['table', O.table], ['workbench', O.workbench], ['plant', O.plant], ['cup', O.cup]]) {
          await ask(O.names[name], lines);
        }
        // The shelf holds the town's record (plan-2.0.md J8): it opens the book.
        await shop.hotspot(O.names.shelf);
        await shop.page.locator('.chronicle-card').waitFor({ timeout: 5000 });
        await shop.page.keyboard.press('Escape');
        await shop.shot(join(out, `objects-${scene}-idle.png`));
        const lamp = () => shop.page.evaluate(() => window.lamplightDebug.scene.floorLamp.base);
        const before = await lamp();
        await shop.hotspot(O.names.lamp);
        check((await lamp()) !== before, `${scene}: the lamp did not switch`);
        await shop.hotspot(O.names.lamp);
        check((await lamp()) === before, `${scene}: the lamp did not switch back`);
        // A name on hover, where the mouse is.
        const named = await shop.page.evaluate(async (name) => {
          const { scene } = window.lamplightDebug;
          scene.highlight('clock');
          await new Promise((r) => setTimeout(r, 200));
          const seen = document.body.innerText.includes(name);
          scene.highlight(null);
          return seen;
        }, O.names.clock);
        check(named, `${scene}: no name for the clock`);
        // At work: the clock opens the running card, the table says nothing was handed in.
        await shop.order({ template: 'travel', want: W[lang].travel });
        await shop.submit();
        await shop.page.waitForFunction(() => document.querySelectorAll('.board .step').length >= 3);
        await sleep(2500);
        await ask(O.names.table, [O.tableNothing]);
        await shop.hotspot(O.names.clock);
        await shop.page.locator('.running-card').waitFor();
        await shop.page.keyboard.press('Escape');
        await shop.shot(join(out, `objects-${scene}-busy.png`));
      } finally { await shop.close(); }
    }
  },

  /** Furniture stands in the room: someone behind the table is hidden by it, someone in front is not. */
  async behind(lang, out) {
    const pieces = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/pieces.json'), 'utf8'));
    for (const scene of ['cafe', 'study']) {
      const home = freshHome({ 'settings.json': onboarded(lang, { scene }) });
      const shop = await launch({ lang, home, size: 'medium' });
      try {
        await sleep(1500);
        const placed = await shop.page.evaluate(() => {
          const { scene } = window.lamplightDebug;
          const adeng = scene.actors.get('adeng');
          const qingdai = scene.actors.get('qingdai');
          scene.tweens.killTweensOf(adeng.sprite);
          scene.tweens.killTweensOf(qingdai.sprite);
          adeng.sprite.setPosition(150, 82).setDepth(82);
          qingdai.sprite.setPosition(232, 74).setDepth(74);
          const pieces = scene.children.list.filter((o) => o.texture?.key?.startsWith('pieces-'));
          return pieces.map((p) => ({ name: p.frame.name, depth: p.depth }));
        });
        check(placed.length === pieces[scene].pieces.length, `${scene}: ${placed.length} pieces in the room, not ${pieces[scene].pieces.length}`);
        check(placed.find((p) => p.name === 'table').depth > 82, `${scene}: the table is not in front of someone behind it`);
        await sleep(300);
        await shop.shot(join(out, `behind-${scene}.png`));
        // A meeting: all four sit down at the table, wherever they come from.
        await shop.page.evaluate(() => {
          const { scene } = window.lamplightDebug;
          return Promise.all(['adeng', 'xiaoju', 'laoshi', 'qingdai'].map((a) => scene.walkTo(a, 'table')));
        });
        await sleep(400);
        await shop.shot(join(out, `behind-${scene}-seated.png`));
        // What lies on the furniture stays on top of it.
        for (const holiday of ['christmas', 'halloween']) {
          await shop.page.evaluate((holiday) => {
            const { scene } = window.lamplightDebug;
            scene.growth.setGrown(['painting', 'plant', 'lights', 'fruit', 'guitar', 'bonsai', 'easel', 'trophy']);
            scene.setWeather('clear', holiday, false);
          }, holiday);
          await sleep(300);
          await shop.shot(join(out, `behind-${scene}-${holiday}.png`));
        }
      } finally { await shop.close(); }
    }
  },

  /**
   * Every season and every festival in a shop past a hundred works (road-to-1.1.md A9; the street and the shops along it,
   * road-to-1.4.md D6, in seasonsOnTheStreet): the season's vase on the big
   * table and the beds out back, each festival's decorations, and what the baker brings up for each of them.
   */
  async seasons(lang, out) {
    const memory = { commissions: [], stuckNotes: [], greeted: 'c1', shop: { done: 100, told: [], grown: COUNTED_PIECES.map(([id]) => ({ id, date: '2026-10-20' })) } };
    const says = lang === 'en'
      ? { spring: 'green rice cakes', summer: 'plum juice', autumn: 'beds out back', winter: 'sweet potatoes', lantern: 'dumplings', dragon_boat: 'Zongzi', mid_autumn: 'Mooncakes' }
      : { spring: '青团', summer: '酸梅汤', autumn: '后院的菜', winter: '红薯', lantern: '汤圆', dragon_boat: '粽子', mid_autumn: '月饼' };
    const bakerSays = async (shop, words, what) => {
      await shop.page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await shop.page.waitForFunction(() => !window.lamplightDebug.scene.hasGuest());
      await shop.page.evaluate(() => window.lamplightDebug.welcome('baker'));
      const said = await shop.page.waitForFunction((words) => window.lamplightDebug.scene.guest?.speech?.includes(words), words, { timeout: 15_000 }).then(() => true, () => false);
      check(said, `the baker said nothing about ${what}`);
    };
    for (const scene of ['cafe', 'study']) {
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { scene }), 'memory.json': JSON.stringify(memory) }), size: 'large', debug: true });
      try {
        await shop.page.waitForFunction(() => window.lamplightDebug?.scene?.growth?.shows('plaque'));
        await sleep(1500);
        for (const season of ['spring', 'summer', 'autumn', 'winter']) {
          await shop.page.evaluate((season) => {
            const { scene } = window.lamplightDebug;
            scene.setWeather('clear', null, false);
            scene.setSeason(season);
            scene.setPeriod('day', true);
          }, season);
          if (scene === 'cafe') await bakerSays(shop, says[season], season);
          await sleep(400);
          await shop.shot(join(out, `seasons-${scene}-${season}.png`));
          if (scene !== 'cafe') continue;
          await shop.hotspot(shop.L.ui.access.hotspotGarden);
          await sleep(1200);
          await shop.shot(join(out, `seasons-garden-${season}.png`));
          await shop.hotspot(shop.L.ui.access.hotspotShop);
          await sleep(1200);
        }
        // The old festivals in the cafe; the three lunar ones (Q-A5) in both rooms.
        const festivals = scene === 'cafe' ? ['halloween', 'christmas', 'new_year', 'lantern', 'dragon_boat', 'mid_autumn'] : ['lantern', 'dragon_boat', 'mid_autumn'];
        for (const holiday of festivals) {
          await shop.page.evaluate((holiday) => window.lamplightDebug.scene.setWeather('clear', holiday, false), holiday);
          if (says[holiday]) await bakerSays(shop, says[holiday], holiday);
          await sleep(400);
          await shop.shot(join(out, `seasons-${scene}-${holiday}.png`));
        }
        if (scene === 'cafe') await seasonsOnTheStreet(shop, out);
      } finally {
        await shop.close();
      }
    }
  },

  /** Thirty commissions on: the shop has come to look like what was made in it, and the neighbours ask about it. */
  async history(lang, out) {
    const common = ['painting', 'plant', 'lights', 'fruit', 'guitar', 'bonsai', 'easel', 'trophy', 'portrait'];
    const shops = [
      { name: 'albums', scene: 'cafe', kinds: ['album', 'plan'], has: ['album', 'calendar'], lacks: ['books', 'letters', 'ledger', 'monitor'] },
      { name: 'reports', scene: 'cafe', kinds: ['research', 'letter', 'sheet', 'page'], has: ['books', 'letters', 'ledger', 'monitor'], lacks: ['album', 'calendar'] },
      { name: 'reports', scene: 'study', kinds: ['research', 'letter', 'sheet', 'page'], has: ['books', 'letters', 'ledger', 'monitor'], lacks: ['album', 'calendar'] },
      { name: 'odd-jobs', scene: 'cafe', kinds: ['resume', 'notes', 'travel', 'tool'], has: ['briefcase', 'readinglamp', 'postcards', 'toolbox'], lacks: ['album', 'calendar', 'books', 'letters', 'ledger', 'monitor'] },
    ];
    for (const { name, scene, kinds, has, lacks } of shops) {
      const title = kinds[0] === 'album' ? W[lang].page.slice(0, 4) : 'Q3';
      const commissions = Array.from({ length: 20 }, (_, i) => ({
        id: `c${1000 + i}`, title: i === 19 ? title : `w${i}`, date: '2026-10-20', result: 'done', choices: {}, folder: 'C:/nowhere',
        form: { want: 'x', template: kinds[i % kinds.length] },
      }));
      const memory = {
        commissions, stuckNotes: [], greeted: 'c1019',
        shop: { done: 30, told: [], grown: [...common, ...has].map((id) => ({ id, date: '2026-10-20' })) },
      };
      const home = freshHome({ 'settings.json': onboarded(lang, { scene }), 'memory.json': JSON.stringify(memory) });
      const shop = await launch({ lang, home, size: 'large' });
      try {
        await shop.page.waitForFunction(() => window.lamplightDebug?.scene?.growth?.shows('painting'));
        const shows = (ids) => shop.page.evaluate((ids) => ids.filter((id) => window.lamplightDebug.scene.growth.shows(id)), ids);
        check((await shows(has)).length === has.length, `${name}: missing from the shop: ${has} / ${await shows(has)}`);
        check((await shows(lacks)).length === 0, `${name}: should not be in the shop: ${await shows(lacks)}`);
        await shop.page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
        await sleep(600);
        await shop.shot(join(out, `history-${scene}-${name}.png`));
        // A piece says where it came from.
        const O = shop.L.ui.objects;
        let told = false;
        for (let i = 0; i < 6 && !told; i++) {
          await shop.hotspot(O.grown[has[0]]);
          told = await shop.page.waitForFunction(([by, line]) => window.lamplightDebug.scene.isSaying(by, line), ['adeng', O.grownMade[has[0]]], { timeout: 2500 }).then(() => true, () => false);
        }
        check(told, `${name}: the ${has[0]} says nothing`);
        // A neighbour asks after the latest work, by name.
        let asked = false;
        for (let i = 0; i < 6 && !asked; i++) {
          const guest = i % 2 ? 'postman' : 'baker';
          await shop.page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
          await shop.page.waitForFunction(() => !window.lamplightDebug.scene.hasGuest());
          await shop.page.evaluate((guest) => window.lamplightDebug.welcome(guest), guest);
          asked = await shop.page.waitForFunction((title) => window.lamplightDebug.scene.guest?.speech?.includes(title), title, { timeout: 15000 }).then(() => true, () => false);
          if (asked) await shop.shot(join(out, `history-${scene}-${name}-asks.png`));
        }
        check(asked, `${name}: no neighbour asked after "${title}"`);
        // Whoever the work has brought drops in, with something to say.
        for (const guest of name === 'albums' ? ['granny'] : ['mechanic', 'student']) {
          await shop.page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
          await shop.page.waitForFunction(() => !window.lamplightDebug.scene.hasGuest());
          await shop.page.evaluate((guest) => window.lamplightDebug.welcome(guest), guest);
          await shop.page.waitForFunction((guest) => {
            const g = window.lamplightDebug.scene.guest;
            return g?.id === guest && g.speech;
          }, guest, { timeout: 15000 });
          await shop.shot(join(out, `history-${scene}-${guest}.png`));
        }
      } finally { await shop.close(); }
    }
  },

  /** Staff with something in hand, turning to whoever talks, and a cat that really walks. */
  async hands(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, size: 'large' });
    try {
      const read = (id) => shop.page.evaluate((id) => {
        const a = window.lamplightDebug.scene.actors.get(id);
        return { x: a.sprite.x, y: a.sprite.y, facing: a.facing, moving: !!a.tween?.isPlaying(), anim: a.sprite.anims.getName(), flip: a.sprite.flipX,
          prop: a.prop ? { key: a.prop.texture.key, x: a.prop.x, y: a.prop.y, visible: a.prop.visible } : null };
      }, id);
      await shop.page.evaluate(() => {
        const { scene } = window.lamplightDebug;
        return Promise.all([scene.walkTo('adeng', 'table'), scene.walkTo('laoshi', 'corner'), scene.walkTo('qingdai', 'board')]);
      });
      await shop.page.evaluate(() => {
        const { scene } = window.lamplightDebug;
        scene.play('adeng', 'sit', 'pencil');
        scene.play('laoshi', 'lift', 'hammer');
        scene.play('qingdai', 'idle', 'cup');
      });
      await sleep(400);
      for (const [id, key] of [['adeng', 'prop-pencil'], ['laoshi', 'prop-hammer'], ['qingdai', 'prop-cup']]) {
        const a = await read(id);
        check(a.prop?.key.startsWith(key) && a.prop.visible, `${id} holds nothing: ${JSON.stringify(a.prop)}`);
        check(Math.abs(a.prop.x - a.x) <= 16 && a.y - a.prop.y >= 4 && a.y - a.prop.y <= 24, `${id}: the ${key} is not at the hand: ${JSON.stringify(a)}`);
      }
      await shop.shot(join(out, 'hands-props.png'));
      // Off with the thing in hand, on the way somewhere else.
      await shop.page.evaluate(() => window.lamplightDebug.scene.walkTo('adeng', 'counter'));
      check((await read('adeng')).prop === null, 'the pencil walked off with Adeng');
      // Whoever listens turns to whoever talks.
      await shop.page.evaluate(() => Promise.all(['laoshi', 'qingdai'].map((a) => window.lamplightDebug.scene.walkTo(a, 'shelf'))));
      await shop.page.evaluate(() => {
        const { scene } = window.lamplightDebug;
        scene.play('laoshi', 'idle');
        scene.lookAt('laoshi', 'adeng');
      });
      const [laoshi, adeng] = [await read('laoshi'), await read('adeng')];
      const expected = Math.abs(adeng.x - laoshi.x) >= Math.abs(adeng.y - laoshi.y)
        ? (adeng.x > laoshi.x ? 'right' : 'left') : (adeng.y > laoshi.y ? 'down' : 'up');
      check(laoshi.facing === expected, `Laoshi faces ${laoshi.facing}, Adeng is ${expected}`);
      // The cat gets up and walks, both ways, and lies down again.
      for (const anchor of ['counter', 'window']) {
        const walking = shop.page.evaluate((anchor) => window.lamplightDebug.scene.walkTo('cat', anchor), anchor);
        await sleep(350);
        const cat = await read('cat');
        check(cat.anim === 'cat-walk', `the cat is not walking to the ${anchor}: ${cat.anim}`);
        check(cat.flip === (cat.facing === 'left'), `the cat walks backwards: ${JSON.stringify(cat)}`);
        await shop.shot(join(out, `hands-cat-${anchor}.png`));
        await walking;
        const lying = await read('cat');
        check(lying.anim === 'cat-lie' && !lying.flip, `the cat did not lie down at the ${anchor}: ${JSON.stringify(lying)}`);
      }
    } finally { await shop.close(); }
  },

  /** The card for work under way: from the counter and the blackboard, a word in the middle, and calling it off. */
  async progress(lang, out) {
    for (const size of ['small', 'large', 'medium']) {
      const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 5 }) });
      const shop = await launch({ lang, home, size, speed: Math.max(SPEED, 1500) });
      try {
        // The smallest window also gets a long request: the title must not push the buttons off the card.
        // A kind made at home: the counter and the board are asked for by the home shop's names.
        await shop.order({ template: 'travel', want: size === 'small' ? W[lang].travel.repeat(8) : W[lang].travel });
        await shop.submit();
        await shop.page.waitForFunction(() => document.querySelectorAll('.board .step').length >= 3);
        await sleep(2500);
        const A = shop.L.ui.access;
        const card = shop.page.locator('.running-card');
        await shop.hotspot(A.hotspotCounter);
        await card.waitFor();
        const seen = await card.evaluate((c) => {
          const box = c.getBoundingClientRect();
          return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: innerWidth, height: innerHeight, text: c.innerText,
            steps: c.querySelectorAll('.plan-list li').length, staff: c.querySelectorAll('.progress-staff button').length };
        });
        check(seen.top >= 0 && seen.left >= 0 && seen.bottom <= seen.height && seen.right <= seen.width, `${size}: the card does not fit: ${JSON.stringify(seen)}`);
        check(seen.text.includes('$5.00'), `${size}: no limit on the card: ${JSON.stringify(seen.text)}`);
        check(seen.steps >= 3, `${size}: only ${seen.steps} steps on the card`);
        check(seen.staff === 4, `${size}: ${seen.staff} of the staff on the card`);
        await shop.shot(join(out, `progress-${size}.png`));
        if (size !== 'medium') continue;
        await shop.page.keyboard.press('Escape');
        await shop.hotspot(A.hotspotBoard);
        await card.waitFor();
        await card.locator('.progress-meet').click();
        await shop.page.waitForSelector('form.meeting');
        await shop.page.keyboard.press('Escape');
        await sleep(600);
        await shop.hotspot(A.hotspotCounter);
        await card.locator('.progress-cancel').click();
        await shop.shot(join(out, 'progress-confirm.png'));
        await card.locator('.progress-cancel').click();
        await shop.page.waitForFunction((label) => [...document.querySelectorAll('button.hotspot')].every((b) => b.getAttribute('aria-label') !== label || b.hidden), A.hotspotBell);
        check(await shop.page.locator('.running-card').count() === 0, 'the card stayed open after calling it off');
        await shop.hotspot(A.hotspotCounter);
        await shop.page.waitForSelector('form.commission');
      } finally { await shop.close(); }
    }
  },

  /** The fixed demo: research, a failing check, a colour question, the serious delete ("not now"), review. */
  async demo(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      const r = await runOne(shop, { template: 'demo' }, { answers: demoAnswers });
      check(r.ok, `did not finish: ${JSON.stringify(r)}`);
      check(r.seen.some((c) => c.serious), 'no serious card for the delete');
      const dir = latestCommission(home);
      check(existsSync(join(dir, 'draft-1.html')), 'drafts were deleted although the user said not now');
      check(/data-ledger-version="1"/.test(readFileSync(join(dir, 'index.html'), 'utf8')), 'check fix missing');
      await shop.shot(join(out, 'demo-result.png'));
    } finally { await shop.close(); }
  },

  /** The real plan on the blackboard: a long to-do list, "N more", the plan card, the corner window line. */
  async board(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 900) });
    try {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      let boardText = '';
      let planCard = false;
      const r = await shop.workUntilDone({ onTick: async (ms) => {
        if (!boardText && ms > 6000) {
          boardText = await shop.page.evaluate(() => document.getElementById('board')?.innerText ?? '');
          const cut = await shop.page.evaluate(() => [...document.querySelectorAll('#board .step')].every((s) => getComputedStyle(s).textOverflow === 'ellipsis'));
          check(cut, 'a long line on the blackboard is cut without an ellipsis');
          await shop.shot(join(out, 'board.png'));
          await shop.hotspot(shop.L.ui.access.hotspotBoard);
          planCard = await shop.page.locator('.plan-card').isVisible();
          await shop.shot(join(out, 'plan-card.png'));
          await shop.page.keyboard.press('Escape');
        }
      } });
      check(r.ok, 'did not finish');
      check(planCard, 'the blackboard did not open the plan card');
      const more = shop.L.ui.board?.more ?? '';
      check(boardText.split('\n').filter(Boolean).length >= 3, `blackboard had no plan: ${JSON.stringify(boardText)}`);
      void more;
    } finally { await shop.close(); }
  },

  /** Handing over files: copies in the materials folder, originals untouched, the agent reads them. */
  /**
   * Connections (road-to-1.3.md C4), with the test connection only a development build has: its authorisation card from
   * the notebook ("not now" is the default), connected, ticked on a slip (none is ticked to begin with), read once by the
   * staff without a card, then disconnected. The secret it was made with, which the stand-in repeats out loud and in its
   * call, is nowhere in the log or the recordings.
   */
  async connect(lang, out) {
    const SECRET = `nook-test-secret-${Date.now().toString(36)}-must-not-be-kept`;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, testSecret: SECRET, simEnv: { SIM_ECHO_SECRET: SECRET } });
    const { page, L } = shop;
    const K = L.ui.connections;
    const saved = () => JSON.parse(readFileSync(join(home.data, 'connections.json'), 'utf8')).connections;
    const openNotebook = async () => {
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      await page.waitForSelector('.notebook .notebook-connections');
      await sleep(400);
    };
    const slipLists = async () => {
      await shop.order({});
      await sleep(500);
      const n = await page.locator('form.commission .connection-row:not([hidden]) input[type=checkbox]').count();
      await page.keyboard.press('Escape');
      await sleep(300);
      return n;
    };
    try {
      check(await slipLists() === 0, 'the slip lists connections before there are any');
      await openNotebook();
      check((await page.locator('.notebook-connections').innerText()).includes(K.none), 'the connections page does not say there are none');
      await page.locator('.notebook-connections .connection-add[data-kind="test"]').click();
      await page.waitForSelector('.grant-card');
      await sleep(400);
      const card = await page.locator('.grant-card').innerText();
      for (const part of [K.reads, K.does, K.never, K.howDisconnect, K.connect, K.notNow]) check(card.includes(part), `the authorisation card has no "${part}"`);
      check((await page.locator('.grant-card button.default').innerText()).trim() === K.notNow, 'the card does not default to "not now"');
      await shop.shot(join(out, 'connect-grant.png'));
      // Enter does what the default does: nothing is connected.
      await page.keyboard.press('Enter');
      await page.waitForSelector('.notebook .notebook-connections');
      await sleep(400);
      check(!existsSync(join(home.data, 'connections.json')), '"not now" made a connection');

      // On the smallest window, connected this time.
      await shop.resize([640, 360]);
      await page.locator('.notebook-connections .connection-add[data-kind="test"]').click();
      await page.waitForSelector('.grant-card');
      await sleep(400);
      await shop.shot(join(out, 'connect-grant-small.png'));
      await page.locator('.grant-card .grant-connect').click();
      await page.waitForSelector('.notebook .connection');
      await sleep(500);
      await shop.shot(join(out, 'connect-page-small.png'));
      await shop.resize('medium');
      await page.locator('.notebook .connection-grant summary').click();
      await sleep(400);
      await shop.shot(join(out, 'connect-page.png'));
      const made = saved();
      check(made.length === 1 && made[0].kind === 'test' && made[0].hasSecret && /^k\d+$/.test(made[0].id), `connections.json: ${JSON.stringify(made)}`);
      check(existsSync(join(home.data, 'connections.bin')), 'the secret was not kept in connections.bin');
      for (const f of ['connections.json', 'connections.bin']) check(!readFileSync(join(home.data, f)).toString('utf8').includes(SECRET), `${f} holds the secret as written`);
      await page.keyboard.press('Escape');
      await sleep(300);

      // The slip lists it, unticked; ticked, the staff read it once, with no card to answer.
      await shop.order({ want: W[lang].page });
      const tick = page.locator('form.commission .connection-row input[type=checkbox]');
      await tick.first().waitFor({ state: 'visible', timeout: 5000 });
      check(await tick.count() === 1, `the slip lists ${await tick.count()} connections`);
      check(!(await tick.first().isChecked()), 'the connection is ticked before the user ticks it');
      check((await page.locator('form.commission .connection-row').innerText()).includes(K.slipLine), 'the slip does not say what may be used');
      await tick.first().check();
      await shop.shot(join(out, 'connect-slip.png'));
      await shop.resize([640, 360]);
      await page.locator('form.commission .connection-row').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'connect-slip-small.png'));
      await shop.resize('medium');
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      check(!r.seen.length, `reading a ticked connection asked: ${r.seen.map((c) => c.text).join(' | ')}`);
      const dir = latestCommission(home);
      const file = join(dir, lang === 'zh-CN' ? '连接里读到的.txt' : 'from-connection.txt');
      check(existsSync(file) && readFileSync(file, 'utf8').includes('Test note'), 'the note did not come through the connection');
      const memo = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1);
      check(memo.form?.connections?.[0] === made[0].id, 'the commission did not keep its connection for later rounds');
      check(Boolean(saved()[0].lastUsed), 'the connection does not say when it was last used');
      await page.keyboard.press('Escape');
      await sleep(1500);

      // Disconnected: secret and settings gone, and the slip lists nothing again.
      await openNotebook();
      await page.locator('.notebook .connection-disconnect').click();
      await sleep(300);
      check(await page.locator('.notebook .connection-keep.default').count() === 1, 'disconnecting is not asked first');
      await page.locator('.notebook .connection-disconnect-yes').click();
      await page.waitForFunction(() => !document.querySelector('.notebook .connection'), null, { timeout: 5000 });
      check(saved().length === 0, 'the connection is still in connections.json');
      check(!existsSync(join(home.data, 'connections.bin')), 'its secret is still in connections.bin');
      await page.keyboard.press('Escape');
      await sleep(300);
      check(await slipLists() === 0, 'the slip still lists a connection that is gone');
    } finally { await shop.close(); }
    // Said out loud and passed in a call: the log and the recordings keep none of it, and the call is in them.
    const recDir = join(home.data, 'recordings');
    const recorded = readdirSync(recDir).map((f) => readFileSync(join(recDir, f), 'utf8')).join('\n');
    check(!logLines(home).join('\n').includes(SECRET) && !recorded.includes(SECRET), 'the secret is in the log or a recording');
    check(recorded.includes('[redacted]'), 'the stand-in never repeated the secret, so nothing was looked for');
    check(/mcp__nook-k\d+__read_note/.test(recorded), 'the recording has no call of the connection\'s tool');
  },

  /**
   * A synced folder (C5): its card, then the folder picked; a commission reads the Word file in it and saves a copy of its
   * summary back, declined once and allowed once; the notebook undoes the copy. The user's files are untouched.
   */
  async folderlink(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const root = join(home.home, 'OneDrive');
    mkdirSync(join(root, 'Docs'), { recursive: true });
    copyFileSync(join(ROOT, 'tests', 'fixtures', 'office', 'sample.docx'), join(root, 'Docs', 'report.docx'));
    writeFileSync(join(root, 'notes.md'), 'Tea on Friday.\n');
    writeFileSync(join(root, 'api-key.txt'), 'sk-not-for-the-staff');
    const before = filesIn(root);
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CONNECTION_PLAY: 'folderlink' } });
    const { page, L } = shop;
    const K = L.ui.connections.kinds.folder;
    const lines = () => readFileSync(join(home.data, 'actions.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    try {
      await connectKind(shop, 'folder', { folder: root, shot: async () => {
        check((await page.locator('.grant-card').innerText()).includes(K.pickHint), 'the card does not say a folder is picked next');
        await shop.shot(join(out, 'folder-grant.png'));
        await shop.resize([640, 360]);
        await sleep(400);
        await shop.shot(join(out, 'folder-grant-small.png'));
        await shop.resize('medium');
      } });
      const made = JSON.parse(readFileSync(join(home.data, 'connections.json'), 'utf8')).connections;
      check(made.length === 1 && made[0].kind === 'folder' && made[0].config.path === root && made[0].config.saveTo === K.saveTo, `connections.json: ${JSON.stringify(made)}`);
      check((await page.locator('.notebook .connection').innerText()).includes('OneDrive'), 'the connections page does not name the folder');
      await shop.shot(join(out, 'folder-page.png'));
      await page.keyboard.press('Escape');
      await sleep(300);
      await orderWithConnection(shop, W[lang].notes);
      let cards = 0;
      const r = await shop.workUntilDone({ answers: () => (cards++ === 0 ? null : 1) });
      check(r.ok, 'did not finish');
      check(r.seen.length === 2 && r.seen.every((c) => c.serious && c.text.includes(K.saveCopyUndo)), `the saves were not asked on the serious card: ${r.seen.map((c) => c.text).join(' | ')}`);
      const summary = lang === 'zh-CN' ? '摘要.md' : 'summary.md';
      check(existsSync(join(latestCommission(home), summary)), 'the Word file was not read into a summary');
      const saved = join(root, K.saveTo, summary);
      check(existsSync(saved) && readdirSync(join(root, K.saveTo)).length === 1, `the copy is not alone in "${K.saveTo}": ${existsSync(join(root, K.saveTo)) ? readdirSync(join(root, K.saveTo)) : 'no folder'}`);
      const [declined, done, ...more] = lines().filter((l) => l.tool === 'save_copy');
      check(!more.length && declined.decision === 'denied' && done.decision === 'allowed' && done.undo?.path?.endsWith(join(K.saveTo, summary)), `actions.jsonl: ${JSON.stringify(lines())}`);
      check(lines().some((l) => l.tool === 'read' && l.decision === 'given'), 'reading through the connection was not written down');
      await page.keyboard.press('Escape');
      await sleep(1500);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      await page.waitForSelector('.notebook .notebook-actions');
      const section = page.locator('.notebook .notebook-actions');
      await section.scrollIntoViewIfNeeded();
      await section.locator('.action-undo').click();
      await page.waitForSelector('.notebook .notebook-actions .action-undone', { timeout: 5000 });
      await sleep(400);
      await shop.shot(join(out, 'folder-undone.png'));
      check(!existsSync(saved), 'the undo left the copy in the synced folder');
      check(JSON.stringify(filesIn(root)) === JSON.stringify(before), `the user's files changed: ${JSON.stringify(filesIn(root))}`);
    } finally { await shop.close(); }
    const recDir = join(home.data, 'recordings');
    const recorded = readdirSync(recDir).map((f) => readFileSync(join(recDir, f), 'utf8')).join('\n');
    check(!recorded.includes('sk-not-for-the-staff'), 'a file named like a key reached the staff');
  },

  /**
   * A read-only calendar (C5): its secret address is typed on the card and served by a little local server. The staff
   * read a week of it without a card; the address is nowhere in the log, the recordings, the data folder as written, or
   * on the page.
   */
  async calendar(lang, out) {
    const token = `private-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const title = lang === 'zh-CN' ? '看牙医' : 'Dentist';
    const day = (n) => { const d = new Date(Date.now() + n * 86_400_000); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:a', `DTSTART:${day(1)}T100000`, `DTEND:${day(1)}T110000`, `SUMMARY:${title}`, 'LOCATION:Main St 1', 'END:VEVENT',
      'BEGIN:VEVENT', 'UID:b', `DTSTART;VALUE=DATE:${day(3)}`, `DTEND;VALUE=DATE:${day(4)}`, 'SUMMARY:Holiday', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    let asked = 0;
    const server = createServer((req, res) => {
      asked++;
      if (req.url !== `/${token}/basic.ics`) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': 'text/calendar; charset=utf-8' }).end(ics);
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const address = `http://127.0.0.1:${server.address().port}/${token}/basic.ics`;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CONNECTION_PLAY: 'calendar' } });
    const { page, L } = shop;
    const K = L.ui.connections;
    let pageText = '';
    try {
      // A web address that is not https is refused on the card's way in, and nothing is made.
      await connectKind(shop, 'calendar', { address: 'http://calendar.example.com/a.ics', keep: true });
      check((await page.locator('.notebook .connection-note').innerText()).includes(K.address), 'an http address was not refused with a reason');
      check(!existsSync(join(home.data, 'connections.json')), 'an http address made a connection');
      await page.keyboard.press('Escape');
      await sleep(300);
      await connectKind(shop, 'calendar', { address, shot: async () => {
        check((await page.locator('.grant-card').innerText()).includes(K.kinds.calendar.addressWarn), 'the card does not warn that the address is a secret');
        await shop.shot(join(out, 'calendar-grant.png'));
        await shop.resize([640, 360]);
        await sleep(400);
        await shop.shot(join(out, 'calendar-grant-small.png'));
        await shop.resize('medium');
      } });
      await page.locator('.notebook .connection-grant summary').click();
      await sleep(400);
      await shop.shot(join(out, 'calendar-page.png'));
      pageText += await page.evaluate(() => document.body.innerText);
      for (const f of ['connections.json', 'connections.bin']) check(!readFileSync(join(home.data, f)).toString('utf8').includes(token), `${f} holds the address as written`);
      await page.keyboard.press('Escape');
      await sleep(300);
      await orderWithConnection(shop, W[lang].plan);
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      check(!r.seen.length, `reading the calendar asked: ${r.seen.map((c) => c.text).join(' | ')}`);
      const plan = readFileSync(join(latestCommission(home), lang === 'zh-CN' ? '一周计划.md' : 'week-plan.md'), 'utf8');
      check(plan.includes(title) && plan.includes('10:00-11:00') && /all day Holiday/.test(plan), `the plan does not hold the week's events: ${plan}`);
      pageText += await page.evaluate(() => document.body.innerText);
      await shop.shot(join(out, 'calendar-result.png'));
    } finally {
      await shop.close();
      server.close();
    }
    check(asked >= 1, 'the calendar was never fetched');
    const recDir = join(home.data, 'recordings');
    const recorded = readdirSync(recDir).map((f) => readFileSync(join(recDir, f), 'utf8')).join('\n');
    check(!logLines(home).join('\n').includes(token), 'the calendar address is in the log');
    check(!recorded.includes(token), 'the calendar address is in a recording');
    check(!pageText.includes(token), 'the calendar address is on the page');
    check(/mcp__nook-k\d+__events/.test(recorded), 'the recording has no call of the calendar');
  },

  /**
   * Email drafts (C5): a letter with its draft ticked. The .eml is in the folder, the card's main button opens it in the
   * mail program (recorded, nothing opens), and nothing was sent anywhere.
   */
  async maildraft(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CONNECTION_PLAY: 'maildraft' } });
    const { page, L } = shop;
    try {
      await recordOpens(shop);
      await connectKind(shop, 'maildraft', { shot: () => shop.shot(join(out, 'maildraft-grant.png')) });
      await shop.shot(join(out, 'maildraft-page.png'));
      await page.keyboard.press('Escape');
      await sleep(300);
      await orderWithConnection(shop, W[lang].letter);
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const eml = join(latestCommission(home), lang === 'zh-CN' ? '信.eml' : 'letter.eml');
      check(existsSync(eml) && /^X-Unsent: 1\r$/m.test(readFileSync(eml, 'utf8')), 'the draft is not in the folder, or not marked unsent');
      const open = page.locator('.result-card .actions button.default');
      check((await open.innerText()).trim() === L.ui.openInMail, `the card's button says "${await open.innerText()}"`);
      await sleep(400);
      await shop.shot(join(out, 'maildraft-result.png'));
      await open.click();
      await sleep(500);
      const o = await opened(shop);
      check(o.opened.at(-1) === eml, `the button did not open the draft: ${JSON.stringify(o)}`);
    } finally { await shop.close(); }
  },

  /**
   * The back room and the post (road-to-1.3.md C8). With a calendar, a synced folder and email drafts connected, one
   * commission reads the calendar (Axin brings it to the letter holder), makes a Word file at the table and puts it away
   * in the filing cabinet, saves a copy (Axin takes it), looks in the folder again (Axin has come twice, so Adeng goes to
   * the holder alone), and leaves a draft in the outbox. Each moment is shot in the cafe and the study, by day and by night.
   */
  async backroom(lang, out) {
    const day = (n) => { const d = new Date(Date.now() + n * 86_400_000); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:a', `DTSTART:${day(1)}T100000`, `DTEND:${day(1)}T110000`, 'SUMMARY:Book club', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const server = createServer((req, res) => {
      if (req.url !== '/c8-token/basic.ics') { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': 'text/calendar; charset=utf-8' }).end(ics);
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const address = `http://127.0.0.1:${server.address().port}/c8-token/basic.ics`;
    try {
      for (const room of ['cafe', 'study']) {
        const home = freshHome({ 'settings.json': onboarded(lang, room === 'study' ? { scene: 'study' } : {}) });
        const root = join(home.home, 'OneDrive');
        mkdirSync(root, { recursive: true });
        writeFileSync(join(root, 'notes.md'), 'Tea on Friday.\n');
        // Slower than the other scenarios, so each walk and visit is there to be seen.
        const shop = await launch({ lang, home, speed: 700, simEnv: { SIM_CONNECTION_PLAY: 'backroom' } });
        const { page } = shop;
        try {
          for (const [kind, opts] of [['calendar', { address }], ['folder', { folder: root }], ['maildraft', {}]]) {
            await connectKind(shop, kind, opts);
            await page.keyboard.press('Escape');
            await sleep(300);
          }
          // The light settles first: a change of light still under way would take back the night set for a picture.
          await sleep(4500);
          await shop.order({ want: W[lang].letter });
          const ticks = page.locator('form.commission .connection-row input[type=checkbox]');
          await ticks.first().waitFor({ state: 'visible', timeout: 5000 });
          for (const tick of await ticks.all()) await tick.check();
          await shop.submit();
          const look = () => page.evaluate(() => {
            const sc = window.lamplightDebug.scene;
            const lead = sc.actors.get('adeng');
            return {
              postman: sc.guest?.id === 'postman', // At the letter holder (guests.ts, POST_SPOT), done walking.
              postmanStill: sc.guest?.id === 'postman' && !sc.guest.tween?.isPlaying() && Math.abs(sc.guest.sprite.x - 314) <= 2 && Math.abs(sc.guest.sprite.y - 56) <= 2,
              at: sc.anchorOf('adeng'), settled: !lead.tween?.isPlaying(), letter: sc.letter.visible, envelope: sc.envelope.visible,
            };
          });
          const shoot = async (name) => {
            for (const period of ['day', 'night']) {
              await page.evaluate((p) => window.lamplightDebug.scene.setPeriod(p, true), period);
              await sleep(250);
              await shop.shot(join(out, `backroom-${room}-${period}-${name}.png`));
            }
            await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
          };
          const shot = new Set();
          let visits = 0;
          let wasHere = false;
          let alone = false;
          const trail = [];
          const r = await shop.workUntilDone({ answers: () => 1, timeout: 300_000, onTick: async () => {
            const v = await look();
            if (trail.at(-1) !== v.at) trail.push(v.at);
            if (v.postman && !wasHere) visits++;
            wasHere = v.postman;
            const moment = v.postmanStill && visits === 1 ? 'deliver' : v.postmanStill && visits === 2 ? 'collect'
              : v.at === 'cabinet' && v.settled ? 'cabinet' : v.at === 'mailslot' && v.settled && !v.postman && visits === 2 ? 'alone'
                : v.envelope ? 'outbox' : null;
            if (moment === 'alone') alone = true;
            if (moment && !shot.has(moment)) {
              shot.add(moment);
              await shoot(moment);
            }
          } });
          check(r.ok, `did not finish in the ${room}`);
          check(visits === 2, `Axin came ${visits} times in the ${room}, not twice`);
          for (const m of ['deliver', 'cabinet', 'collect', 'outbox']) check(shot.has(m), `never saw "${m}" in the ${room}; Adeng went ${trail.join(' > ')}`);
          check(alone, `Adeng did not go to the letter holder alone after Axin's two visits in the ${room}`);
          check((await look()).envelope, `the draft is not in the outbox once the work is done in the ${room}`);
          check(existsSync(join(root, shop.L.ui.connections.kinds.folder.saveTo)), `the copy was not saved in the ${room}`);
        } finally { await shop.close(); }
      }
    } finally { server.close(); }
  },

  /**
   * An outside action (road-to-1.3.md C6): the stand-in saves a note through the test connection twice. The first card is
   * declined (it is the default), the second allowed; then the notebook's outside actions page undoes it. Three lines in
   * actions.jsonl: declined, done with its undo, the undo.
   */
  async outside(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CONNECTION_PLAY: 'outside' } });
    const { page, L } = shop;
    const T = L.ui.connections.kinds.test;
    const outsideDir = join(home.data, 'test-outside');
    const lines = () => readFileSync(join(home.data, 'actions.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    try {
      await connectTest(shop);
      await orderWithConnection(shop, W[lang].page);
      let cards = 0;
      let shot = false;
      const r = await shop.workUntilDone({
        answers: () => (cards++ === 0 ? null : 1),
        onTick: async () => {
          if (shot || !(await page.locator('.backdrop .serious').isVisible().catch(() => false))) return;
          shot = true;
          await sleep(1200);
          await shop.shot(join(out, 'outside-card.png'));
          await shop.resize([640, 360]);
          await sleep(400);
          await shop.shot(join(out, 'outside-card-small.png'));
          await shop.resize('medium');
          await sleep(400);
        },
      });
      check(r.ok, 'did not finish');
      check(r.seen.length === 2, `${r.seen.length} cards, not 2: ${r.seen.map((c) => c.text).join(' | ')}`);
      for (const c of r.seen) {
        check(c.serious, 'the outside action was not asked on the serious card');
        check(c.text.includes(T.saveNote) && c.text.includes(T.saveNoteUndo), `the card does not say what is done and how it is undone: ${c.text}`);
        check(c.buttons.length === 2, `the card offers more than allow or not: ${c.buttons.join(' | ')}`);
      }
      check(readdirSync(outsideDir).length === 1, `the test folder holds ${readdirSync(outsideDir).length} notes, not 1`);
      const [declined, done] = lines();
      check(lines().length === 2, `actions.jsonl has ${lines().length} lines, not 2`);
      check(declined.tool === 'save_note' && declined.decision === 'denied' && !declined.ok, `first line: ${JSON.stringify(declined)}`);
      check(done.decision === 'allowed' && done.ok && done.undo?.path && !done.undo.done, `second line: ${JSON.stringify(done)}`);
      await page.keyboard.press('Escape');
      await sleep(1500);

      // The notebook's outside actions page: both lines, "Undo" on the one that was done.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      await page.waitForSelector('.notebook .notebook-actions');
      const section = page.locator('.notebook .notebook-actions');
      await section.scrollIntoViewIfNeeded();
      await sleep(400);
      check(await section.locator('li.action').count() === 2, 'the outside actions page does not list both lines');
      check(await section.locator('.action-undo').count() === 1, 'the page does not offer one undo');
      await shop.shot(join(out, 'outside-actions.png'));
      await shop.resize([640, 360]);
      await section.scrollIntoViewIfNeeded();
      await sleep(400);
      await shop.shot(join(out, 'outside-actions-small.png'));
      await shop.resize('medium');
      await section.locator('.action-undo').click();
      await page.waitForSelector('.notebook .notebook-actions .action-undone', { timeout: 5000 });
      await section.scrollIntoViewIfNeeded();
      await sleep(400);
      await shop.shot(join(out, 'outside-undone.png'));
      check(await section.locator('.action-undo').count() === 0, 'it can still be undone after the undo');
      check(readdirSync(outsideDir).length === 0, 'the undo left the note in the test folder');
      const all = lines();
      check(all.length === 3 && all[2].undid === done.id && all[2].ok, `the undo is not its own line: ${JSON.stringify(all[2])}`);
      check(Boolean(all[1].undo?.done), 'the done line does not say when it was undone');
    } finally { await shop.close(); }
  },

  /**
   * Web and commands after a read (road-to-1.3.md C6): the stand-in reads the ticked test connection, then fetches a page
   * and runs node -v. Both would go ahead on their own; after the read each is asked about, naming the connection. The
   * mark is kept with the session for a later round.
   */
  async outsideweb(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CONNECTION_PLAY: 'outsideweb' } });
    const { page, L } = shop;
    try {
      await connectTest(shop);
      const label = JSON.parse(readFileSync(join(home.data, 'connections.json'), 'utf8')).connections[0].label;
      await orderWithConnection(shop, W[lang].page);
      let shot = false;
      const r = await shop.workUntilDone({
        answers: () => 1,
        onTick: async () => {
          if (shot || !(await page.locator('.backdrop').isVisible().catch(() => false))) return;
          shot = true;
          await sleep(1200);
          await shop.shot(join(out, 'outsideweb-card.png'));
          await shop.resize([640, 360]);
          await sleep(400);
          await shop.shot(join(out, 'outsideweb-card-small.png'));
          await shop.resize('medium');
          await sleep(400);
        },
      });
      check(r.ok, 'did not finish');
      const said = r.seen.map((c) => c.text).join(' | ');
      check(r.seen.length === 2, `${r.seen.length} cards, not 2: ${said}`);
      check(said.includes(L.risk.webAfterConnection.replace('{label}', label)), `no card says why the web lookup asks: ${said}`);
      check(said.includes(L.risk.shellAfterConnection.replace('{label}', label)), `no card says why the command asks: ${said}`);
      check(r.seen.every((c) => !c.serious), 'a lookup after a read was asked on the serious card');
      const reads = JSON.parse(readFileSync(join(home.data, 'connection-reads.json'), 'utf8'));
      check(Object.values(reads).length === 1 && Object.values(reads)[0] === label, `connection-reads.json: ${JSON.stringify(reads)}`);
      const [line] = readFileSync(join(home.data, 'actions.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      check(line.tool === 'read_note' && line.decision === 'given' && line.ok, `actions.jsonl: ${JSON.stringify(line)}`);
    } finally { await shop.close(); }
  },

  /**
   * The shop's office tools (road-to-1.3.md C1): the stand-in makes a Word document, a workbook with a SUM, a two-slide
   * deck, and a page saved as a PDF, none of them asked about. The files are what Office would open without a second
   * thought; the result card shows a thumbnail a moment after it, and a click on it opens the main file (written down
   * here, not opened). Shots of the card in both sizes.
   */
  async office(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const F = OFFICE_FILES[lang === 'zh-CN' ? 'zh' : 'en'];
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_PLAY: 'office' } });
    try {
      await recordOpens(shop);
      await shop.order({ template: 'document', want: W[lang].document });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      check(!r.seen.length, `making files in the folder was asked about: ${r.seen.map((c) => c.text).join(' | ')}`);
      const dir = latestCommission(home);
      for (const name of Object.values(F)) check(existsSync(join(dir, name)), `${name} is not in the commission folder`);
      const scratch = join(home.home, 'unpacked');
      looksSafe(join(dir, F.docx), scratch);
      const xlsx = looksSafe(join(dir, F.xlsx), scratch);
      const sheet = readFileSync(join(xlsx.dir, 'xl', 'worksheets', 'sheet1.xml'), 'utf8');
      check(/<f>SUM\(D2:D3\)<\/f>/.test(sheet), `the workbook lost its SUM: ${sheet.slice(0, 300)}`);
      const pptx = looksSafe(join(dir, F.pptx), scratch);
      check(pptx.parts.filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).length === 2, 'the deck does not have two slides');
      const pdf = readFileSync(join(dir, F.pdf));
      const { text } = readPdf(pdf);
      check(pdf.subarray(0, 5).toString() === '%PDF-' && pdfSays(text, lang === 'zh-CN' ? '小灯屋春季菜单' : 'Lamplight Nook spring menu'), `the PDF does not carry its page: ${text.slice(0, 200)}`);

      const thumb = await cardThumb(shop);
      check(thumb.src.startsWith('data:image/png;base64,'), 'the thumbnail is not a PNG');
      check(thumb.src.length * 0.75 <= 200 * 1024, `the thumbnail is ${Math.round(thumb.src.length * 0.75 / 1024)} KB`);
      const width = await shop.page.locator('.result-card .result-thumb img').evaluate((i) => i.naturalWidth);
      check(width === 280, `the thumbnail is ${width} wide, not 280`);
      console.log(`  [${lang}] ${logged(home, "result thumbnail").at(-1) ?? "no thumbnail line in the log"}`);
      await sleep(400);
      await shop.shot(join(out, 'office-result.png'));
      await shop.resize([640, 360]);
      await sleep(400);
      await shop.shot(join(out, 'office-result-small.png'));
      await shop.resize('medium');
      await sleep(400);
      await shop.page.locator('.result-card .result-thumb').click();
      await sleep(500);
      const main = await shop.page.locator('.result-card .result-file').innerText();
      const o = await opened(shop);
      check(o.opened.length === 1 && o.opened[0].endsWith(main.trim()), `the thumbnail did not open the main file ${main}: ${JSON.stringify(o)}`);
    } finally { await shop.close(); }
  },

  /**
   * Reading Office files (road-to-1.3.md C1): a Word document and a workbook are handed over, the stand-in reads each with
   * read_document and writes what came back into a text file, which must hold the samples' text as the tests read it.
   */
  async officeread(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const dir = join(home.home, 'samples');
    mkdirSync(dir, { recursive: true });
    const handed = ['sample.docx', 'sample.xlsx'].map((name) => {
      cpSync(join(ROOT, 'tests', 'fixtures', 'office', name), join(dir, name));
      return join(dir, name);
    });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_PLAY: 'officeread' } });
    try {
      await shop.order({ template: 'document', want: W[lang].document, files: handed });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      check(!r.seen.length, `reading the handed-over files was asked about: ${r.seen.map((c) => c.text).join(' | ')}`);
      const text = readFileSync(join(latestCommission(home), OFFICE_READ_FILE[lang === 'zh-CN' ? 'zh' : 'en']), 'utf8');
      // tests/__snapshots__/office.test.ts.snap, what readDocument gives for these two.
      for (const said of ['# Quarterly report', 'This paragraph has bold words in it.', '- Second point', '| Apples | 3 | Fresh |', '这是一行中文。',
        '## Sales', 'Item,Amount', 'Tea,12.5', '"Jam, small",4', 'Total,46.5', '## Notes', 'Open,TRUE']) check(text.includes(said), `what was read lacks "${said}": ${text.slice(0, 400)}`);
      await shop.shot(join(out, 'officeread-result.png'));
    } finally { await shop.close(); }
  },

  /**
   * Changing a file the user handed over (road-to-1.3.md C3): a Word document, a deck and a workbook are each picked for
   * the edit template and changed by number, and a PDF comes back as Word. The user's file and the shop's original copy
   * stay byte for byte as they were, the revised copy holds the change (a tracked change in Word), the Office cards have a
   * thumbnail, and the PDF's card says it became Word. Shots of each card, and of the Word one at 640x360.
   */
  async officeedit(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const F = JSON.parse(readFileSync(join(ROOT, 'locales', `${lang}.json`), 'utf8')).ui.files;
    const dir = join(home.home, 'samples');
    mkdirSync(dir, { recursive: true });
    for (const name of ['sample.docx', 'sample.pptx', 'sample.xlsx']) cpSync(join(ROOT, 'tests', 'fixtures', 'office', name), join(dir, name));
    // Nothing reads the PDF but the stand-in, which does not: a small one is enough.
    writeFileSync(join(dir, 'menu.pdf'), '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
    const scratch = join(home.home, 'unpacked');
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await recordOpens(shop);
      for (const name of ['sample.docx', 'sample.pptx', 'sample.xlsx', 'menu.pdf']) {
        const users = readFileSync(join(dir, name));
        await shop.order({ template: 'edit', want: W[lang].edit });
        await shop.pickFiles([join(dir, name)]);
        await shop.page.locator('form.commission .source-row button').first().click();
        await sleep(400);
        await shop.submit();
        const r = await shop.workUntilDone();
        check(r.ok, `${name} did not finish`);
        check(!r.seen.length, `${name}: changing the copy was asked about: ${r.seen.map((c) => c.text).join(' | ')}`);
        const work = latestCommission(home);
        check(readFileSync(join(dir, name)).equals(users), `${name}: the user's own file changed`);
        check(readFileSync(join(work, `${F.originalPrefix}${name}`)).equals(users), `${name}: the shop's original copy changed`);
        const revised = join(work, `${F.revisedPrefix}${name.replace(/\.pdf$/, '.docx')}`);
        check(existsSync(revised), `${name}: no revised copy ${revised}`);
        const pkg = looksSafe(revised, scratch);
        const part = (re) => pkg.parts.filter((p) => re.test(p)).map((p) => readFileSync(join(pkg.dir, p), 'utf8')).join('\n');
        if (name.endsWith('.docx')) {
          const doc = part(/^word\/document\.xml$/);
          check(/<w:del [^>]*><w:r>.*?<w:delText xml:space="preserve">bold<\/w:delText>/.test(doc) && /<w:ins [^>]*><w:r>.*?<w:t xml:space="preserve">plain<\/w:t>/.test(doc), `the Word copy has no tracked change: ${doc.slice(0, 400)}`);
        }
        if (name.endsWith('.pptx')) check(part(/^ppt\/slides\/slide\d+\.xml$/).includes('Iced tea'), 'the deck lacks the new line');
        if (name.endsWith('.xlsx')) check(/<c r="B3"[^>]*><v>40<\/v><\/c>/.test(part(/^xl\/worksheets\/sheet1\.xml$/)), 'the workbook lacks the changed cell');
        if (name.endsWith('.pdf')) {
          check(part(/^word\/document\.xml$/).includes(lang === 'zh-CN' ? '柠檬挞' : 'Lemon tart'), 'the PDF did not come back as Word');
          const note = await shop.page.locator('.result-card .result-converted').innerText();
          check(note.trim() === shop.L.ui.resultConverted.pdfToWord, `the card does not say the PDF became Word: ${note}`);
        } else {
          check((await shop.page.locator('.result-card .result-converted').count()) === 0, `${name}: a converted note on the card`);
        }
        await cardThumb(shop).catch(() => check(false, `${name}: no thumbnail on the card`));
        await sleep(400);
        const kind = name.slice(name.lastIndexOf('.') + 1);
        await shop.shot(join(out, `officeedit-${kind}.png`));
        if (kind === 'docx') {
          await shop.resize([640, 360]);
          await sleep(400);
          await shop.shot(join(out, 'officeedit-docx-small.png'));
          await shop.resize('medium');
          await sleep(400);
        }
        await shop.page.keyboard.press('Escape');
        await sleep(1500);
      }
    } finally { await shop.close(); }
  },

  /**
   * A research write-up's sources on its card (road-to-1.3.md C7): the stand-in writes one point without a number, cites
   * one page this round never searched or fetched, and names one conclusion it found no source for. The card marks all
   * three, and a click on a source opens its address in the browser (written down here, not opened).
   */
  async cite(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CITE: 'flawed' } });
    try {
      await shop.app.evaluate(({ shell }) => {
        globalThis.external = [];
        shell.openExternal = async (url) => { globalThis.external.push(url); };
      });
      await shop.order({ template: 'research', want: W[lang].research });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const C = shop.L.ui.citations;
      const card = shop.page.locator('.result-card');
      await card.locator('.result-sources').waitFor({ timeout: 5000 });
      const states = await card.locator('.result-source-list li').evaluateAll((lis) => lis.map((li) => [li.dataset.n, li.querySelector('.result-source-state').textContent]));
      check(JSON.stringify(states) === JSON.stringify([['1', C.opened], ['2', C.opened], ['3', C.notOpened]]), `the sources are not marked as this round saw them: ${JSON.stringify(states)}`);
      const unnumbered = await card.locator('.result-unnumbered').innerText();
      check(unnumbered.trim() === C.unnumbered.replace('{n}', '1'), `the point without a number is not said: ${unnumbered}`);
      const unsourced = await card.locator('.result-unsourced li').allInnerTexts();
      check(unsourced.length === 1 && unsourced[0].trim() === (lang === 'zh-CN' ? '阳台上能种一整年' : 'Tomatoes grow all year on a balcony'), `the conclusion without a source is not listed: ${JSON.stringify(unsourced)}`);
      check((await card.locator('.result-missing').count()) === 0, 'a number was said to be missing');
      await sleep(400);
      await shop.shot(join(out, 'cite-result.png'));
      await shop.resize([640, 360]);
      await sleep(400);
      await shop.shot(join(out, 'cite-result-small.png'));
      await shop.resize('medium');
      await sleep(400);
      await card.locator('.result-source-list li[data-n="3"] .result-source').click();
      await card.locator('.result-source-list li[data-n="1"] .result-source').click();
      await sleep(500);
      const external = await shop.app.evaluate(() => globalThis.external);
      check(JSON.stringify(external) === JSON.stringify(['https://example.org/never', 'https://example.org/a']), `clicking the sources opened ${JSON.stringify(external)}`);
    } finally { await shop.close(); }
  },

  /**
   * A chart from a table handed over (C2): the stand-in draws chart.html and saves chart.png through render_png. The
   * card's thumbnail is that picture, and a click on it opens the PNG, not the page.
   */
  async chart(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const s = samples(home);
    const csv = join(s.dir, 'sales.csv');
    writeFileSync(csv, lang === 'zh-CN' ? '月份,杯数\n一月,120\n二月,180\n三月,90\n四月,150\n' : 'Month,Cups\nJanuary,120\nFebruary,180\nMarch,90\nApril,150\n');
    const F = shopFiles(lang);
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await recordOpens(shop);
      await shop.order({ template: 'chart', want: W[lang].chart, files: [csv] });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const dir = latestCommission(home);
      check(existsSync(join(dir, F.chartPage)), `${F.chartPage} missing`);
      check(JSON.stringify(pngSize(join(dir, F.chartPng))) === JSON.stringify([1200, 800]), `${F.chartPng} is ${JSON.stringify(pngSize(join(dir, F.chartPng)))}, not 1200x800`);
      check(readFileSync(join(dir, F.chartPage), 'utf8').includes('>180<'), 'a number from the request is not on the chart');
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      await sleep(400);
      await shop.shot(join(out, 'chart-result.png'));
      await shop.resize([640, 360]);
      await sleep(400);
      await shop.shot(join(out, 'chart-result-small.png'));
      await shop.resize('medium');
      await sleep(400);
      await shop.page.locator('.result-card .result-thumb').click();
      await sleep(500);
      const o = await opened(shop);
      check(o.opened.at(-1)?.endsWith(F.chartPng), `the thumbnail did not open the picture: ${JSON.stringify(o)}`);
    } finally { await shop.close(); }
  },

  /** An A4 poster (C2): a PNG of 794x1123 and a PDF beside it, the PNG on the card. */
  async poster(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const F = shopFiles(lang);
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.order({ template: 'poster', want: W[lang].poster });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const dir = latestCommission(home);
      check(existsSync(join(dir, F.posterPage)), `${F.posterPage} missing`);
      check(JSON.stringify(pngSize(join(dir, F.posterPng))) === JSON.stringify([794, 1123]), `${F.posterPng} is ${JSON.stringify(pngSize(join(dir, F.posterPng)))}, not A4`);
      check(readFileSync(join(dir, F.posterPdf)).subarray(0, 5).toString() === '%PDF-', 'the A4 poster has no PDF beside it');
      // Drawn at its own size, not squeezed into the screen and stretched back: the sun is round, and the date and the
      // place at the foot of the page are in the picture.
      const look = await shop.app.evaluate(({ nativeImage }, file) => {
        const img = nativeImage.createFromPath(file);
        const { width, height } = img.getSize();
        const px = img.toBitmap();
        let [x0, y0, x1, y1, light] = [width, height, -1, -1, 0];
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const [b, g, r] = [px[i], px[i + 1], px[i + 2]];
            if (Math.abs(r - 246) < 12 && Math.abs(g - 174) < 12 && Math.abs(b - 45) < 12) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
            if (y > height * 0.8 && r > 230 && g > 230 && b > 210) light++;
          }
        }
        return { sun: [x1 - x0 + 1, y1 - y0 + 1], light };
      }, join(dir, F.posterPng));
      check(Math.abs(look.sun[0] - look.sun[1]) <= 3, `the poster was stretched: its sun is ${look.sun.join('x')}`);
      check(look.light > 200, `the foot of the poster is missing from the picture (${look.light} light pixels)`);
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      await sleep(400);
      await shop.shot(join(out, 'poster-result.png'));
      copyFileSync(join(dir, F.posterPng), join(out, 'poster-made.png'));
    } finally { await shop.close(); }
  },

  /**
   * An album with a BMP among the photos (C2): it is taken, and a PNG copy the staff can look at lands beside it. A HEIC
   * is refused on the slip, saying why.
   */
  async album(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const s = samples(home);
    const bmp = join(s.dir, 'scan.bmp');
    writeFileSync(bmp, bmpOf(40, 30));
    const heic = join(s.dir, 'phone.heic');
    writeFileSync(heic, 'not really a heic');
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.order({ template: 'album', want: W[lang].album, files: [...s.photos, bmp, heic] });
      const tags = await shop.page.locator('form.commission .material-tag').count();
      check(tags === s.photos.length + 1, `expected ${s.photos.length + 1} handed-over files, saw ${tags}`);
      const note = await shop.page.locator('form.commission .material-note').innerText();
      check(note.includes('phone.heic') && note.includes('HEIC'), `the HEIC was not refused with a reason: ${note}`);
      await shop.shot(join(out, 'album-slip.png'));
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const mat = join(latestCommission(home), shop.L.ui.files.materials);
      check(existsSync(join(mat, 'scan.bmp')), 'the BMP was not handed over');
      check(JSON.stringify(pngSize(join(mat, 'scan.png'))) === JSON.stringify([40, 30]), `the BMP has no 40x30 PNG copy: ${JSON.stringify(pngSize(join(mat, 'scan.png')))}`);
      check(!existsSync(join(mat, 'phone.heic')), 'the HEIC was copied in');
      await shop.shot(join(out, 'album-result.png'));
    } finally { await shop.close(); }
  },

  async materials(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const s = samples(home);
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.order({ template: 'letter', want: W[lang].letter, files: [s.note, s.photos[0]] });
      const tags = await shop.page.locator('form.commission .material-tag').count();
      check(tags === 2, `expected 2 handed-over files, saw ${tags}`);
      await shop.shot(join(out, 'materials-slip.png'));
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      const dir = latestCommission(home);
      const mat = join(dir, shop.L.ui.files.materials);
      check(existsSync(join(mat, 'notes.txt')) && existsSync(join(mat, 'photo-1.png')), 'materials were not copied');
      check(readFileSync(s.note, 'utf8').startsWith('Saturday'), 'the original was changed');
    } finally { await shop.close(); }
  },

  /**
   * All fourteen templates, one after another in the same shop; each leaves its file and a shelf item. The ones whose main
   * file is a page or a file the office tools made get a thumbnail on their card (C1); a click on the Word document's opens it.
   */
  async templates(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const s = samples(home);
    const F = JSON.parse(readFileSync(join(ROOT, 'locales', `${lang}.json`), 'utf8')).ui.files;
    const list = [
      ['page', W[lang].page, 'index.html'],
      ['research', W[lang].research, F.summary],
      ['letter', W[lang].letter, F.letter],
      ['sheet', W[lang].sheet, F.sheet],
      ['plan', W[lang].plan, F.plan],
      ['album', W[lang].album, 'index.html', s.photos],
      ['edit', W[lang].edit, `${F.revisedPrefix}letter-draft.txt`, null, s.doc],
      ['tidy', W[lang].tidy, F.tidyPlan, null, s.messy],
      ['resume', W[lang].resume, F.resume, [s.note]],
      ['notes', W[lang].notes, F.notes, [s.note]],
      ['travel', W[lang].travel, 'index.html'],
      ['tool', W[lang].tool, F.tool],
      ['document', W[lang].document, F.document],
      ['slides', W[lang].slides, F.slides],
    ];
    // Kinds whose card shows a picture: a page or a file the office tools made this round.
    const pictured = new Set(['page', 'sheet', 'album', 'resume', 'travel', 'tool', 'document', 'slides']);
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await recordOpens(shop);
      for (const [template, want, file, files, source] of list) {
        await shop.order({ template, want, files });
        if (source) {
          await shop.pickFiles([source]);
          await shop.page.locator('form.commission .source-row button').first().click();
          await sleep(400);
        }
        await shop.submit();
        const r = await shop.workUntilDone();
        check(r.ok, `${template} did not finish`);
        const dir = latestCommission(home);
        check(existsSync(join(dir, file)), `${template}: ${file} missing`);
        if (['sheet', 'document', 'slides'].includes(template)) check(readFileSync(join(dir, file)).subarray(0, 2).toString() === 'PK', `${template}: ${file} is not an Office package`);
        if (template === 'resume') check(readFileSync(join(dir, F.resumePdf)).subarray(0, 5).toString() === '%PDF-', 'the résumé has no PDF beside it');
        if (pictured.has(template)) await cardThumb(shop).catch(() => check(false, `${template}: no thumbnail on the card`));
        if (template === 'document') {
          await shop.page.locator('.result-card .result-thumb').click();
          await sleep(500);
          const o = await opened(shop);
          check(o.opened.at(-1)?.endsWith(file), `the Word document's thumbnail did not open it: ${JSON.stringify(o)}`);
        }
        // The small tool made a page, so there is no script or launcher, and nothing ran on the computer.
        if (template === 'tool') check(![F.toolScript, F.toolLauncher].some((f) => existsSync(join(dir, f))), 'the tool wrote a script it did not need');
        await shop.shot(join(out, `template-${template}.png`));
        await shop.page.keyboard.press('Escape');
        await sleep(1500);
      }
      // The last orders were played in the print shop (D3) and the view went along: back home, where the works shelf is.
      const homeRoom = await shop.page.evaluate(() => [...window.lamplightDebug.rooms.keys()].find((r) => r === 'cafe' || r === 'study'));
      await shop.page.evaluate((r) => window.lamplightDebug.street.onFront(r, true), homeRoom);
      for (const end = Date.now() + 15_000; Date.now() < end && await shop.page.evaluate(() => window.lamplightDebug.scene.room) !== homeRoom; await sleep(300));
      await sleep(800);
      await shop.hotspot(shop.L.ui.access.hotspotWorks);
      await sleep(300);
      await shop.shot(join(out, 'shelf.png'));
    } finally { await shop.close(); }
  },

  /**
   * A small tool that has to change files comes as a script and a launcher. One that previews first and never deletes
   * passes quietly; one that deletes at once gets a warning on the result card, naming the script.
   */
  async scripts(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const F = JSON.parse(readFileSync(join(ROOT, 'locales', `${lang}.json`), 'utf8')).ui.files;
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      for (const [want, careless] of [[W[lang].toolRename, false], [W[lang].toolWipe, true]]) {
        const r = await runOne(shop, { template: 'tool', want });
        check(r.ok, `${want} did not finish`);
        const dir = latestCommission(home);
        check([F.toolScript, F.toolLauncher].every((f) => existsSync(join(dir, f))), 'no script and launcher');
        const warning = shop.page.locator('.result-card .result-script');
        check((await warning.count()) === (careless ? 1 : 0), careless ? 'no warning for a script that deletes' : 'a careful script got a warning');
        if (careless) check((await warning.textContent()).includes(F.toolScript), 'the warning does not name the script');
        await shop.shot(join(out, `scripts-${careless ? 'careless' : 'careful'}.png`));
        await shop.page.keyboard.press('Escape');
        await sleep(1500);
      }
    } finally { await shop.close(); }
  },

  /** Change it again: a second round in the same folder, then back to the last version and forward again. */
  async revise(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'first round did not finish');
      const dir = latestCommission(home);
      const before = readFileSync(join(dir, 'index.html'), 'utf8');
      await shop.page.locator('.result-revise').click();
      await shop.page.fill('form.revise textarea', W[lang].ask);
      await shop.page.locator('form.revise button.default').click();
      const r = await shop.workUntilDone();
      check(r.ok, 'second round did not finish');
      check(latestCommission(home) === dir, 'second round went to a new folder');
      const after = readFileSync(join(dir, 'index.html'), 'utf8');
      check(after !== before && after.includes(W[lang].ask), 'the change is not in the file');
      await shop.shot(join(out, 'revise-result.png'));
      await shop.page.locator('.result-restore').click();
      await sleep(800);
      check(readFileSync(join(dir, 'index.html'), 'utf8') === before, 'going back did not restore the last version');
      await shop.page.locator('.result-restore').click();
      await sleep(800);
      check(readFileSync(join(dir, 'index.html'), 'utf8') === after, 'going forward again lost the change');
    } finally { await shop.close(); }
  },

  /**
   * Work in a folder the user already has (road-to-1.1.md A6). Their home folder is refused as too much, and a folder
   * over the cap is refused when picked and, if it grows past it after that, before the work starts. In a small site the
   * staff change two of the user's files without a card each time and add one; undo puts the two back byte for byte,
   * takes the new one away, and leaves the user's other files alone.
   */
  async inplace(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const site = join(home.home, 'site');
    mkdirSync(join(site, 'img'), { recursive: true });
    writeFileSync(join(site, 'index.html'), '<!doctype html>\r\n<html><body><main><h1>Our street fair</h1></main></body></html>\r\n');
    writeFileSync(join(site, 'style.css'), 'body { background: #fffaf0; }\n');
    writeFileSync(join(site, 'notes.txt'), 'Not part of the site.\n');
    cpSync(join(ROOT, 'assets', 'ui', 'icon.png'), join(site, 'img', 'logo.png'));
    const files = ['index.html', 'style.css', 'notes.txt', 'img/logo.png'];
    const before = Object.fromEntries(files.map((f) => [f, readFileSync(join(site, f))]));
    /** A folder with one file bigger than the cap (100 MB). */
    const huge = (dir) => {
      mkdirSync(dir, { recursive: true });
      const fd = openSync(join(dir, 'video.bin'), 'w');
      ftruncateSync(fd, 101 * 1024 * 1024);
      closeSync(fd);
    };
    const big = join(home.home, 'big');
    huge(big);
    const L = shop => shop.L.ui.lent;
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      const want = lang === 'en' ? 'Add a contact page to this little site, and tidy up the home page and the styles.' : '帮我给这个小网站加一页联系方式，首页和样式也顺一顺。';
      await shop.order({ template: 'page', want });
      const hint = shop.page.locator('form.commission .lent-hint');
      for (const [folder, says, name] of [[home.home, L(shop).broad, 'broad'], [big, L(shop).tooBig, 'too-big']]) {
        await shop.pickFiles([folder]);
        await shop.page.locator('form.commission .lent-pick').click();
        await sleep(400);
        check((await hint.textContent()) === says, `${name} folder: the slip says "${await hint.textContent()}"`);
        await shop.shot(join(out, `inplace-${name}.png`));
      }
      await shop.pickFiles([site]);
      await shop.page.locator('form.commission .lent-pick').click();
      await sleep(400);
      check((await shop.page.locator('form.commission .lent-name').textContent()).includes('site'), 'the slip does not name the folder');
      check(await shop.page.locator('form.commission .material-row').isHidden(), 'handing over files is still offered for a lent folder');
      await shop.shot(join(out, 'inplace-form.png'));
      await shop.submit();
      const agree = shop.page.locator('form.commission .lent-confirm');
      check(await agree.isVisible(), 'no question before working in the folder');
      check((await agree.textContent()).includes(L(shop).confirmUndo), 'the question does not promise the undo');
      await shop.shot(join(out, 'inplace-confirm.png'));
      await agree.locator('button.default').click();
      const r = await shop.workUntilDone();
      check(r.ok, 'did not finish');
      check(!r.seen.some((c) => c.serious), `a card asked about changing the user's files: ${r.seen.map((c) => c.text).join(' | ')}`);
      const changed = files.filter((f) => !readFileSync(join(site, f)).equals(before[f]));
      check(changed.join() === 'index.html,style.css', `changed ${changed.join(', ') || 'nothing'}`);
      check(existsSync(join(site, 'pages', 'contact.html')), 'the new page is missing');
      const listed = await shop.page.locator('.result-card .result-lent').innerText();
      check(['index.html', 'style.css', 'pages/contact.html'].every((f) => listed.includes(f)), `the result card lists: ${listed}`);
      check(!listed.includes('notes.txt'), 'the result card lists a file that was not touched');
      await shop.shot(join(out, 'inplace-result.png'));
      await shop.page.locator('.result-undo').click();
      await sleep(300);
      check(files.every((f) => !readFileSync(join(site, f)).equals(before[f]) === (f === 'index.html' || f === 'style.css')), 'the first click on undo already changed something');
      await shop.shot(join(out, 'inplace-undo-ask.png'));
      await shop.page.locator('.result-undo').click();
      await sleep(800);
      const wrong = files.filter((f) => !readFileSync(join(site, f)).equals(before[f]));
      check(!wrong.length, `not put back byte for byte: ${wrong.join(', ')}`);
      check(!existsSync(join(site, 'pages')), 'the new page (or its folder) is still there');
      check((await shop.page.locator('.result-card .result-restored').textContent()) === L(shop).undone, 'the card does not say it was undone');
      // The page it would open was the new one, now gone.
      check(!(await shop.page.locator('.result-card .actions button', { hasText: shop.L.ui.openInBrowser }).count()), 'the card still offers to open the page that was taken away');
      await shop.shot(join(out, 'inplace-undone.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(1500);

      // Picked while small, grown past the cap since: refused before anything in it changes.
      const grows = join(home.home, 'grows');
      mkdirSync(grows);
      writeFileSync(join(grows, 'index.html'), '<p>small</p>');
      await shop.order({ template: 'page', want });
      await shop.pickFiles([grows]);
      await shop.page.locator('form.commission .lent-pick').click();
      await sleep(400);
      huge(grows);
      await shop.submit();
      await shop.page.locator('form.commission .lent-confirm button.default').click();
      const title = shop.L.ui.run.tooBigTitle;
      await shop.page.waitForFunction((title) => [...document.querySelectorAll('#ui .card .card-title')].some((e) => e.textContent === title), title, { timeout: 20_000 });
      check(readFileSync(join(grows, 'index.html'), 'utf8') === '<p>small</p>', 'the grown folder was changed');
      await shop.shot(join(out, 'inplace-grown.png'));
    } finally {
      await shop.close();
      // A hundred megabytes each: not left behind in the temporary folder.
      rmSync(big, { recursive: true, force: true });
      rmSync(join(home.home, 'grows'), { recursive: true, force: true });
    }
  },

  /**
   * Taking a work away from the shelf (road-to-1.1.md A8): a page made in the shop's folder goes as a zip that unpacks to
   * its files byte for byte, and as a PDF with its words on it; one done in a lent folder zips only the files it touched.
   * The save dialog is answered here, and a cancelled save writes nothing.
   */
  async export(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const S = locale(lang).ui.shelf;
    const takeTo = join(home.home, 'taken');
    mkdirSync(takeTo);
    const shop = await launch({ lang, home, speed: SPEED });
    /** Answer the next save dialog with this path (null cancels it), and see what was shown in its folder. */
    const saveAt = (path) => shop.app.evaluate(({ dialog, shell }, path) => {
      globalThis.shown ??= [];
      shell.showItemInFolder = (p) => { globalThis.shown.push(p); };
      dialog.showSaveDialog = async (_win, opts) => { globalThis.offered = opts.defaultPath; return path ? { canceled: false, filePath: path } : { canceled: true }; };
    }, path);
    const openShelf = async () => {
      // From the toolbar: a page is made in the workshop, where the view has followed it, and the shelf is at home (D3).
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.shelf.title}"]`).click();
      await shop.page.waitForSelector('.shelf-card li.work');
      return shop.page.locator('.shelf-card li.work').first();
    };
    try {
      // A page made in the shop's own folder, given a stylesheet and a picture beside it, as a bigger work would have.
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, 'the page did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(1500);
      const work = latestCommission(home);
      mkdirSync(join(work, 'look'));
      writeFileSync(join(work, 'look', 'look.css'), 'h1::after { content: " FROMTHESTYLESHEET"; }\n');
      cpSync(join(ROOT, 'assets', 'ui', 'icon.png'), join(work, 'look', 'logo.png'));
      // One from elsewhere on the computer, and one from the network, must not reach the PDF.
      const outside = join(home.home, 'outside.css');
      writeFileSync(outside, 'h1::before { content: "FROMOUTSIDE "; }\n');
      const links = ['look/look.css', pathToFileURL(outside).href, 'http://127.0.0.1:9/far.css'].map((href) => `<link rel="stylesheet" href="${href}">`).join('');
      const page = readFileSync(join(work, 'index.html'), 'utf8');
      writeFileSync(join(work, 'index.html'), page.replace('</head>', `${links}</head>`).replace('<main>', '<main><img src="look/logo.png" alt="">'));
      const title = /<h1>([^<]*)<\/h1>/.exec(page)[1];

      let row = await openShelf();
      await saveAt(join(takeTo, 'page.zip'));
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-zip').waitFor();
      check((await row.locator('.work-note').innerText()).includes(S.takeAs), 'a page does not offer the PDF beside the zip');
      await shop.shot(join(out, 'export-choose.png'));
      await row.locator('.work-note .take-zip').click();
      await sleep(800);
      check((await row.locator('.work-note').innerText()) === S.taken, `after the zip the shelf says "${await row.locator('.work-note').innerText()}"`);
      const offered = await shop.app.evaluate(() => globalThis.offered);
      check(offered.endsWith('.zip') && !/[\\/:*?"<>|]/.test(offered.split(/[\\/]/).at(-1)), `the dialog offers the name ${offered}`);
      const unpacked = unzipped(join(takeTo, 'page.zip'));
      const want = filesIn(work);
      check(want.includes('look/look.css') && JSON.stringify(filesIn(unpacked)) === JSON.stringify(want), `the zip holds ${filesIn(unpacked).join(', ')}, the work ${want.join(', ')}`);
      // The same bytes, but for the page: it names a file in the user's home, and no such path leaves with a work (share.ts).
      const differ = want.filter((f) => f !== 'index.html' && !readFileSync(join(unpacked, f)).equals(readFileSync(join(work, f))));
      check(!differ.length, `not the same bytes: ${differ.join(', ')}`);
      const inHome = pathToFileURL(home.home).href;
      check(readFileSync(join(work, 'index.html'), 'utf8').replaceAll(inHome, '') === readFileSync(join(unpacked, 'index.html'), 'utf8'), 'the page in the zip is not the page without the path to the home folder');
      await shop.shot(join(out, 'export-saved.png'));

      const windows = await shop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
      await saveAt(join(takeTo, 'page.pdf'));
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-pdf').click();
      await shop.page.waitForFunction((said) => document.querySelector('.shelf-card li.work .work-note')?.textContent === said, S.taken, { timeout: 20_000 });
      const pdf = readFileSync(join(takeTo, 'page.pdf'));
      const { pages, text } = readPdf(pdf);
      check(pdf.subarray(0, 5).toString() === '%PDF-' && pages >= 1 && pages <= 3, `the PDF has ${pages} pages`);
      check(pdfSays(text, title) && pdfSays(text, 'FROMTHESTYLESHEET'), `the PDF does not carry the page's words or its stylesheet: ${text.slice(0, 300)}`);
      check(!pdfSays(text, 'FROMOUTSIDE'), 'a stylesheet from outside the work reached the PDF');
      check(await shop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length) === windows, 'the window that printed the page is still open');
      const shown = await shop.app.evaluate(() => globalThis.shown);
      check(shown.length === 2 && shown[1].endsWith('page.pdf'), `shown in its folder: ${shown}`);

      // Cancelled: nothing is written, and the choice is still there to make.
      await saveAt(null);
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-zip').click();
      await sleep(500);
      check(readdirSync(takeTo).join() === 'page.pdf,page.zip,page.zip-out', `a cancelled save wrote something: ${readdirSync(takeTo)}`);
      check(await row.locator('.work-note .take-zip').isVisible(), 'the choice went away after a cancelled save');
      await shop.page.keyboard.press('Escape');
      await sleep(500);

      // In a folder the user lent: only what this commission changed and made goes in the zip.
      const site = join(home.home, 'site');
      mkdirSync(join(site, 'img'), { recursive: true });
      writeFileSync(join(site, 'index.html'), '<!doctype html>\r\n<html><body><main><h1>Our street fair</h1></main></body></html>\r\n');
      writeFileSync(join(site, 'style.css'), 'body { background: #fffaf0; }\n');
      writeFileSync(join(site, 'notes.txt'), 'Not part of the site.\n');
      cpSync(join(ROOT, 'assets', 'ui', 'icon.png'), join(site, 'img', 'logo.png'));
      const asked = lang === 'en' ? 'Add a contact page to this little site, and tidy up the home page and the styles.' : '帮我给这个小网站加一页联系方式，首页和样式也顺一顺。';
      await shop.order({ template: 'page', want: asked });
      await shop.pickFiles([site]);
      await shop.page.locator('form.commission .lent-pick').click();
      await sleep(400);
      await shop.submit();
      await shop.page.locator('form.commission .lent-confirm button.default').click();
      check((await shop.workUntilDone()).ok, 'the work in the lent folder did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(1500);
      row = await openShelf();
      await saveAt(join(takeTo, 'site.zip'));
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-zip').click();
      await sleep(800);
      const lentOut = unzipped(join(takeTo, 'site.zip'));
      const touched = ['index.html', 'pages/contact.html', 'style.css'];
      check(JSON.stringify(filesIn(lentOut)) === JSON.stringify(touched), `the lent work's zip holds ${filesIn(lentOut).join(', ')}`);
      check(touched.every((f) => readFileSync(join(lentOut, f)).equals(readFileSync(join(site, f)))), 'the lent work\'s files are not the same bytes');
      await shop.shot(join(out, 'export-lent.png'));
    } finally { await shop.close(); }
  },

  /**
   * Sharing from the works shelf (docs/plan-1.5.md E2): a page goes out as one page file with nothing from outside and no
   * folder path, and as a PDF into a connected cloud folder; a small tool only as a zip; a Word document as it is.
   */
  async share(lang, out) {
    const S = locale(lang).ui.shelf;
    const cloud = join(tmpdir(), `lamplight-cloud-${process.pid}-${lang}`);
    rmSync(cloud, { recursive: true, force: true });
    mkdirSync(cloud);
    const folderLink = { id: 'k1763800000000', kind: 'folder', label: 'Cloud', added: '2026-11-22', config: { path: cloud, saveTo: 'Lamplight' } };
    const home = freshHome({ 'settings.json': onboarded(lang), 'connections.json': JSON.stringify({ connections: [folderLink] }) });
    const takeTo = join(home.home, 'shared');
    mkdirSync(takeTo);
    const harness = (shop) => ({
      saveAt: (path) => shop.app.evaluate(({ dialog, shell }, path) => {
        shell.showItemInFolder = () => {};
        dialog.showSaveDialog = async (_win, opts) => { globalThis.offered = opts.defaultPath; return path ? { canceled: false, filePath: path } : { canceled: true }; };
      }, path),
      row: async () => {
        // From the toolbar: a page is made in the workshop, where the view has followed it, and the shelf is at home (D3).
        await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.shelf.title}"]`).click();
        await shop.page.waitForSelector('.shelf-card li.work');
        return shop.page.locator('.shelf-card li.work').first();
      },
      said: (text) => shop.page.waitForFunction((t) => document.querySelector('.shelf-card li.work .work-note')?.textContent === t, text, { timeout: 20_000 }),
    });
    let shop = await launch({ lang, home, speed: SPEED });
    try {
      const h = harness(shop);
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the page did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(1500);
      const work = latestCommission(home);
      // The page names its own folder and loads a picture from the network: neither may go out.
      writeFileSync(join(work, 'index.html'), readFileSync(join(work, 'index.html'), 'utf8').replace('<main>', `<main><p>${work}</p><img src="https://far.example/x.png" alt=""><a href="more.html">MORE</a>`));
      // A second page it leads to, and a picture whose name a script puts together, go along in the one file.
      writeFileSync(join(work, 'more.html'), `<!doctype html><title>SECONDPAGE</title><p>${work}</p><script>new Image().src = 'pic-' + 1 + '.png'</script>`);
      cpSync(join(ROOT, 'assets', 'ui', 'icon.png'), join(work, 'pic-1.png'));
      let row = await h.row();
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-pdf').waitFor();
      const offered = await row.locator('.work-note button').evaluateAll((bs) => bs.map((b) => b.className));
      check(JSON.stringify(offered.map((c) => c.split(' ').find((x) => x.startsWith('take-')))) === '["take-pdf","take-page","take-long","take-zip","take-locked"]', `a page offers ${offered}`);
      await shop.shot(join(out, 'share-formats.png'));
      await row.locator('.work-note .take-page').click();
      await row.locator('.work-note .share-cloud').waitFor();
      check((await row.locator('.work-note .share-cloud').innerText()).includes('Cloud'), 'the cloud folder is not offered');
      await shop.shot(join(out, 'share-where.png'));
      await h.saveAt(join(takeTo, 'page.html'));
      await row.locator('.work-note .share-here').click();
      await h.said(S.taken);
      const page = readFileSync(join(takeTo, 'page.html'), 'utf8');
      check(!page.includes(work) && !page.includes(work.replaceAll('\\', '/')), 'the shared page names its folder');
      check(!/<(img|script|link)\b[^>]*(https?:|\/\/|file:)/i.test(page.replace(/data:[^"')\s]+/g, '')), 'the shared page still loads from outside');
      check(page.includes('<h1>'), 'the shared page lost its words');
      check(page.includes('SECONDPAGE') && page.includes('"pic-1.png":"data:image/png'), 'the page it leads to, or its picture, did not go along');

      await row.locator('.work-take').click();
      await row.locator('.work-note .take-pdf').click();
      await row.locator('.work-note .share-cloud').click();
      await h.said(S.inCloud.replace('{name}', 'Cloud'));
      const inCloud = readdirSync(join(cloud, 'Lamplight'));
      check(inCloud.length === 1 && inCloud[0].endsWith('.pdf') && readFileSync(join(cloud, 'Lamplight', inCloud[0])).subarray(0, 5).toString() === '%PDF-', `the cloud folder holds ${inCloud}`);
      const paper = readFileSync(join(cloud, 'Lamplight', inCloud[0]), 'latin1');
      check(paper.includes('/URI (more.html)') && !paper.includes('file:'), 'the PDF says in which folder of the computer it was made');
      await shop.shot(join(out, 'share-cloud.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(500);

      // A small tool has only one way out: straight to where it goes.
      await shop.order({ template: 'tool', want: W[lang].tool ?? W[lang].page });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the tool did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(1500);
      row = await h.row();
      await row.locator('.work-take').click();
      await row.locator('.work-note .share-here').waitFor();
      check(await row.locator('.work-note [class*="take-"]').count() === 0, 'a tool offers a choice of format');
      await h.saveAt(join(takeTo, 'tool.zip'));
      await row.locator('.work-note .share-here').click();
      await h.said(S.taken);
      check(readFileSync(join(takeTo, 'tool.zip')).subarray(0, 2).toString() === 'PK', 'the tool did not go out as a zip');
    } finally { await shop.close(); }

    // A Word document goes as it is, here with no cloud folder: the save dialog asks at once.
    const home2 = freshHome({ 'settings.json': onboarded(lang) });
    shop = await launch({ lang, home: home2, speed: SPEED, simEnv: { SIM_PLAY: 'office' } });
    try {
      const h = harness(shop);
      await shop.order({ template: 'document', want: W[lang].document });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the document did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(1500);
      const row = await h.row();
      await row.locator('.work-take').click();
      await row.locator('.work-note .take-file').waitFor();
      check(await row.locator('.work-note button').first().evaluate((b) => b.classList.contains('take-file')), 'a document does not offer itself as it is first');
      await h.saveAt(join(takeTo, 'document.docx'));
      await row.locator('.work-note .take-file').click();
      await h.said(S.taken);
      const offeredName = await shop.app.evaluate(() => globalThis.offered);
      // The office play makes a Word file, a workbook and a deck; whichever is its main file goes as it is.
      check(/\.(docx|xlsx|pptx)$/.test(offeredName), `the document is offered as ${offeredName}`);
      check(readFileSync(join(takeTo, 'document.docx')).subarray(0, 2).toString() === 'PK', 'the document is not an Office file');
      await shop.shot(join(out, 'share-document.png'));
    } finally { await shop.close(); }
  },

  /**
   * A postcard (docs/plan-1.5.md E3): one shop sends one, another looks at it. Two data folders: the sender's study, grown
   * and furnished, and the looker's own little cafe. A file that is not a postcard does not open; the postcard does, in a
   * window of its own, shows their shop and their street, and closing it is home again, with nothing of one's own changed.
   */
  async postcard(lang, out) {
    const L = locale(lang);
    const N = L.ui.notebook, V = L.ui.visit;
    const mail = join(tmpdir(), `lamplight-postcard-${process.pid}-${lang}`);
    rmSync(mail, { recursive: true, force: true });
    mkdirSync(mail);
    const card = join(mail, 'shop.nook');
    const sender = lang === 'en' ? 'Mira' : '阿梅';
    const memoryOf = (done, grown, shops, stories) => JSON.stringify({
      commissions: [], stuckNotes: [], projects: [], greeted: 'c1',
      shop: { done, told: ['town-move'], grown: grown.map((id) => ({ id, date: '2026-10-01' })), met: [],
        town: { shops: Object.fromEntries(Object.entries(shops).map(([s, n]) => [s, { done: n, grown: [] }])), street: [], stories } },
    });
    const notebook = async (shop) => {
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.notebook.title}"]`).click();
      await shop.page.waitForSelector('.notebook .notebook-postcard');
      await shop.page.locator('.notebook .notebook-postcard').scrollIntoViewIfNeeded();
    };
    const said = (shop, text) => shop.page.waitForFunction((t) => document.querySelector('.notebook-postcard-said')?.textContent === t, text, { timeout: 10_000 });

    // The sender: the study, furnished, thirty works done, three shops along the street busy, two chapters heard.
    const GROWN = ['painting', 'plant', 'lights', 'fruit', 'guitar', 'bonsai', 'easel', 'trophy'];
    const from = freshHome({
      'settings.json': onboarded(lang, { name: sender, scene: 'study', furnish: { cafe: { wall: 'default', curtain: 'default', rug: 'default' }, study: { wall: 'sage', curtain: 'rose', rug: 'plum' } } }),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': memoryOf(30, GROWN, { print: 20, studio: 3, workshop: 2 }, { mechanic: ['2026-10-02', '2026-10-09'] }),
    });
    let shop = await launch({ lang, home: from, speed: SPEED });
    try {
      await sleep(2000);
      await notebook(shop);
      await shop.shot(join(out, 'postcard-notebook.png'));
      await shop.app.evaluate(({ dialog }, path) => {
        dialog.showSaveDialog = async (_win, opts) => { globalThis.offered = opts.defaultPath; return { canceled: false, filePath: path }; };
      }, card);
      await shop.page.locator('.notebook .postcard-send').click();
      await said(shop, N.postcardSent);
      const offered = await shop.app.evaluate(() => globalThis.offered);
      check(offered.endsWith('.nook') && offered.includes(sender), `the dialog offers ${offered}`);
      await shop.shot(join(out, 'postcard-sent.png'));
    } finally { await shop.close(); }
    const text = readFileSync(card, 'utf8');
    check(!/\d{4}-\d{2}-\d{2}/.test(text) && !text.includes(from.home) && !text.includes('workRoot'), `the postcard carries more than it should: ${text}`);

    // The looker: their own cafe, three works done, nothing furnished.
    const to = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': memoryOf(3, ['painting', 'plant', 'lights'], {}, {}),
    });
    const mine = () => ['memory.json', 'settings.json'].map((f) => readFileSync(join(to.data, f), 'utf8')).join('\n');
    shop = await launch({ lang, home: to, speed: SPEED, debug: true });
    try {
      await sleep(2500);
      const before = mine();
      const pick = (path) => shop.app.evaluate(({ dialog }, path) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] }); }, path);
      await notebook(shop);
      // Not a postcard, and a postcard someone has tampered with: neither opens, and no window comes up.
      const zip = join(mail, 'other.nook');
      writeFileSync(zip, Buffer.from('504b0304140000000800', 'hex'));
      await pick(zip);
      await shop.page.locator('.notebook .postcard-open').click();
      await said(shop, N.postcardNotPostcard);
      const tampered = join(mail, 'tampered.nook');
      writeFileSync(tampered, text.replace('"done": 30', '"done": 30, "spend": 99'));
      await pick(tampered);
      await shop.page.locator('.notebook .postcard-open').click();
      await said(shop, N.postcardBroken);
      await shop.shot(join(out, 'postcard-broken.png'));
      check(shop.app.windows().length === 1, 'a window came up for a file that did not open');

      await pick(card);
      const opened = shop.app.waitForEvent('window');
      await shop.page.locator('.notebook .postcard-open').click();
      const visit = await opened;
      await visit.waitForSelector('.postcard .postcard-enter');
      await sleep(1500);
      check((await visit.locator('.postcard-from').innerText()).includes(sender), 'the postcard does not say who sent it');
      check((await visit.evaluate(() => typeof window.lamplight)) === 'undefined', 'the postcard window can reach the shop');
      await visit.screenshot({ path: join(out, 'postcard-card.png') });

      await visit.locator('.postcard .postcard-enter').click();
      await visit.waitForSelector('.visit-bar');
      await sleep(1500);
      check((await visit.locator('.visit-where').innerText()).includes(sender), 'the bar does not say whose shop this is');
      const inside = await visit.evaluate((grown) => {
        const { room } = window.visitDebug;
        return { room: room.room, furnish: room.furnishing, shown: grown.filter((id) => room.growth.shows(id)) };
      }, GROWN);
      check(inside.room === 'study', `the visit is in the ${inside.room}`);
      check(JSON.stringify(inside.furnish) === JSON.stringify({ wall: 'sage', curtain: 'rose', rug: 'plum' }), `furnished as ${JSON.stringify(inside.furnish)}`);
      check(inside.shown.length === GROWN.length, `only ${inside.shown} of what grew there shows`);
      // Clicking round their shop changes nothing at home: the staff, the counter, the shelf, the board.
      const box = await visit.locator('#game canvas').boundingBox();
      for (const [x, y] of [[0.5, 0.6], [0.2, 0.5], [0.8, 0.4], [0.35, 0.25], [0.6, 0.75]]) {
        await visit.mouse.click(box.x + box.width * x, box.y + box.height * y);
        await sleep(300);
      }
      await sleep(1000);
      await visit.screenshot({ path: join(out, 'postcard-inside.png') });

      await visit.evaluate(() => { window.visitDebug.room.setWeather('clear', null, false); window.visitDebug.room.setPeriod('day', true); });
      await visit.locator('.visit-street').click();
      await sleep(1500);
      const street = await visit.evaluate(() => {
        const g = window.visitDebug.street.growth;
        return { street: ['lamps', 'bench', 'flowers', 'stall', 'park', 'fountain'].filter((id) => g.shows(id)), print: ['pot', 'sign', 'bunting'].filter((id) => g.shows(id, 'print')) };
      });
      check(JSON.stringify(street.street) === '["lamps","bench","flowers","stall"]', `their street shows ${street.street}`);
      check(JSON.stringify(street.print) === '["pot","sign","bunting"]', `their print shop's front shows ${street.print}`);
      await visit.screenshot({ path: join(out, 'postcard-street.png') });
      check((await visit.locator('.visit-street').innerText()) === V.inside, 'the bar does not offer the way back in');

      const closed = visit.waitForEvent('close');
      // The window goes with the key, so the press itself never hears back.
      await visit.keyboard.press('Escape').catch(() => {});
      await closed;
      await sleep(1000);
      check(shop.app.windows().length === 1, 'the postcard window is still there');
      const home = await shop.page.evaluate(() => ({ room: window.lamplightDebug.scene.room, outside: document.body.classList.contains('outside') }));
      check(home.room === 'cafe' && !home.outside, `home is ${JSON.stringify(home)}`);
      await shop.page.keyboard.press('Escape');
      await sleep(800);
      await shop.shot(join(out, 'postcard-home.png'));
      check(mine() === before, 'something of the looker\'s own changed');
    } finally { await shop.close(); }
  },

  /** A meeting during the run: the note reaches the work. */
  async meeting(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 900) });
    try {
      // Made at home, where the bell is.
      await shop.order({ template: 'travel', want: W[lang].travel });
      await shop.submit();
      let sent = false;
      const r = await shop.workUntilDone({ onTick: async (ms) => {
        if (sent || ms < 3000) return;
        sent = true;
        await shop.hotspot(shop.L.ui.access.hotspotBell);
        await shop.page.waitForSelector('form.meeting textarea', { timeout: 5000 });
        await shop.page.fill('form.meeting textarea', W[lang].note);
        await shop.shot(join(out, 'meeting.png'));
        await shop.page.locator('form.meeting button.default').click();
      } });
      check(r.ok, 'did not finish');
      check(readFileSync(join(latestCommission(home), 'index.html'), 'utf8').includes(W[lang].note), 'the meeting note did not reach the page');
    } finally { await shop.close(); }
  },

  /**
   * The apprentice (road-to-1.1.md A5): not there before the tenth work, walks in with it and is introduced; then with
   * three errands at once, Xiaoju takes the first, Xiaodou the second, and the third waits its turn.
   */
  async apprentice(lang, out) {
    const intro = lang === 'en' ? "We've an apprentice now. This is Bean." : '店里来了个学徒，叫小豆。';
    const queued = lang === 'en' ? "That can wait till Clem's back." : '等小橘回来再去。';
    const seed = (done) => ({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [], stuckNotes: [], greeted: 'c1', shop: { done, told: [], grown: [], met: [] } }) });
    const apprentice = (shop) => shop.page.evaluate(() => {
      const { scene } = window.lamplightDebug;
      const a = scene.actors.get('xiaodou');
      return { visible: a.sprite.visible, alpha: a.sprite.alpha, at: scene.anchorOf('xiaodou'), outside: !!a.outside, moving: !!a.tween?.isPlaying(), talking: scene.speech.has('xiaodou') };
    });
    // Everything anyone says, by whom, and who is out of the front door at the same time.
    const listen = (shop) => shop.page.evaluate(() => {
      const { scene } = window.lamplightDebug;
      const say = scene.say.bind(scene);
      window.said = [];
      scene.say = (id, text, bubble) => { if (text) window.said.push([id, text]); return say(id, text, bubble); };
      window.outTogether = [];
      setInterval(() => {
        const out = ['xiaoju', 'xiaodou'].filter((id) => scene.actors.get(id).outside).join('+');
        if (window.outTogether.at(-1) !== out) window.outTogether.push(out);
      }, 100);
    });
    const said = (shop) => shop.page.evaluate(() => window.said);

    // Nine works done: nobody new yet. The tenth brings the apprentice in at the front door.
    let shop = await launch({ lang, home: freshHome(seed(9)), speed: 100 });
    try {
      await sleep(2000);
      const before = await apprentice(shop);
      check(!before.visible && before.at === null, `the apprentice is there before the tenth work: ${JSON.stringify(before)}`);
      await listen(shop);
      await shop.order({ template: 'demo' });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the tenth work did not finish');
      await shop.page.keyboard.press('Escape');
      let arriving = null;
      for (let i = 0; i < 40 && !arriving; i++, await sleep(150)) {
        const a = await apprentice(shop);
        if (a.visible && a.alpha === 1 && a.moving) arriving = a;
      }
      check(arriving, 'the apprentice never walked in');
      await shop.shot(join(out, 'apprentice-arrive.png'));
      for (let i = 0; i < 60 && !(await said(shop)).some(([, text]) => text === intro); i++) await sleep(500);
      check((await said(shop)).some(([, text]) => text === intro), 'nobody introduced the apprentice');
      await sleep(600);
      await shop.shot(join(out, 'apprentice-intro.png'));
      const reply = async () => (await said(shop)).some(([who]) => who === 'xiaodou');
      for (let i = 0; i < 40 && !(await reply()); i++) await sleep(500);
      check(await reply(), 'the apprentice said nothing on coming in');
      await shop.shot(join(out, 'apprentice-reply.png'));
      const here = await apprentice(shop);
      check(here.at === 'counter' && !here.moving, `the apprentice is not at the counter: ${JSON.stringify(here)}`);
    } finally { await shop.close(); }

    // From then on the apprentice is simply there, and takes the errand Xiaoju is too busy for.
    shop = await launch({ lang, home: freshHome(seed(10)), speed: 700, scenario: 'errands' });
    try {
      await sleep(2000);
      const there = await apprentice(shop);
      check(there.visible && there.at === 'counter' && !there.moving, `the apprentice did not open the shop at the counter: ${JSON.stringify(there)}`);
      await shop.shot(join(out, 'apprentice-shop.png'));
      await listen(shop);
      // A kind of work the home shop keeps (a page went to the workshop in road-to-1.4.md D3, and its errands with it).
      await shop.order({ template: 'research', want: W[lang].research });
      await shop.submit();
      const shots = new Set();
      const r = await shop.workUntilDone({ onTick: async () => {
        const a = await apprentice(shop);
        // Answering Adeng before setting off; then both out of the front door at once.
        if (!shots.has('go') && a.talking && !a.outside) {
          shots.add('go');
          await shop.shot(join(out, 'apprentice-errand-go.png'));
        }
        if (!shots.has('both') && (await shop.page.evaluate(() => window.outTogether)).includes('xiaoju+xiaodou')) {
          shots.add('both');
          await shop.shot(join(out, 'apprentice-errand-out.png'));
        }
      } });
      check(r.ok, 'the commission with three errands did not finish');
      const together = await shop.page.evaluate(() => window.outTogether);
      check(together.includes('xiaoju+xiaodou'), `Xiaoju and the apprentice were never out together: ${JSON.stringify(together)}`);
      check(shots.has('go') && shots.has('both'), `missing pictures: ${[...shots]}`);
      check((await said(shop)).some(([who, text]) => who === 'adeng' && text === queued), 'the third errand did not wait its turn');
      // Back in from the street with something to say, however long the walk back takes.
      await shop.page.keyboard.press('Escape');
      let back = false;
      for (let i = 0; i < 60 && !back; i++) {
        const a = await apprentice(shop);
        back = !a.outside && a.talking && (await said(shop)).filter(([who]) => who === 'xiaodou').length >= 2;
        if (!back) await sleep(250);
      }
      check(back, `the apprentice never came back in with a word: ${JSON.stringify(await said(shop))}`);
      await shop.shot(join(out, 'apprentice-errand-back.png'));
      for (let i = 0; i < 40 && ((await apprentice(shop)).moving || (await apprentice(shop)).at !== 'counter'); i++) await sleep(250);
      const home = await apprentice(shop);
      check(home.at === 'counter' && !home.outside, `the apprentice did not come back to the counter: ${JSON.stringify(home)}`);
      await shop.shot(join(out, 'apprentice-after.png'));
    } finally { await shop.close(); }
  },

  /** Over the spending cap: the plain stop card, "carry on" more than once, and it still finishes. */
  async budget(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 1 }) });
    const shop = await launch({ lang, home, speed: SPEED, scenario: 'budget' });
    try {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      let stops = 0;
      let r = await shop.workUntilDone();
      while (!r.ok && r.stopped && stops < 12) {
        check(r.stopped.title === shop.L.ui.run.budgetTitle, `unexpected stop: ${r.stopped.title}`);
        if (stops === 0) await shop.shot(join(out, 'budget-stop.png'));
        // A resumed session reports its running total; the card talks about this round only.
        const said = Number(/\$(\d+(?:\.\d+)?)/.exec(r.stopped.text)?.[1]);
        check(said > 0 && said < 1.5, `round ${stops + 1} of a $1 cap says it spent ${said}: ${JSON.stringify(r.stopped.text)}`);
        stops++;
        await shop.retry();
        r = await shop.workUntilDone();
      }
      check(stops >= 2, `expected to hit the cap at least twice, hit it ${stops} times`);
      check(r.ok, 'did not finish after carrying on');
    } finally { await shop.close(); }
  },

  /**
   * The monthly cap (road-to-1.2.md B8): $10 a month and about $3.25 a commission. The third takes the month past eight
   * tenths and Adeng says so once; the slip then says what is left, and the fourth is stopped before it starts, with a way
   * to settings. In the next month work starts again. A shop from before the cap that spent more starts one step up and is
   * told so once.
   */
  async monthcap(lang, out) {
    const L = locale(lang);
    const R = L.ui.run;
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 5, monthCapUsd: 10 }) });
    // 11.2 units of the stand-in's cost for a page: about $3.25 each.
    const simEnv = { SIM_COST: '0.29' };
    const ledger = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
    let shop = await launch({ lang, home, speed: SPEED, simEnv, clock: '2026-11-20T10:00' });
    try {
      for (let i = 1; i <= 3; i++) {
        await shop.order({ template: 'page', want: W[lang].page });
        await shop.submit();
        const r = await shop.workUntilDone();
        check(r.ok, `commission ${i} did not finish: ${JSON.stringify(r.stopped ?? r)}`);
        const notes = await shop.page.locator('.result-card .result-budget').allInnerTexts();
        check(notes.length === (i === 3 ? 1 : 0), `after commission ${i} Adeng said ${JSON.stringify(notes)}`);
        if (i === 3) {
          check(notes[0].includes('$10.00'), `the warning does not name the cap: ${notes[0]}`);
          await shop.shot(join(out, 'monthcap-warn.png'));
        }
        await shop.page.keyboard.press('Escape');
        await sleep(800);
      }
      check(ledger().every((e) => e.month === '2026-11'), `the spending is not in the shop's November: ${JSON.stringify(ledger())}`);
      check(JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).budgetSaid?.includes('2026-11'), 'the notebook does not remember the warning');
      await shop.order({ template: 'page', want: W[lang].page });
      const slip = await shop.page.locator('form.commission .budget-note').innerText();
      check(slip.includes(L.ui.budgetLeft.split('{left}')[0]) && slip.includes('$10.00'), `the slip does not say what is left: ${slip}`);
      check(!/[。！？] /.test(slip), `a space after a Chinese full stop on the slip: ${slip}`);
      await shop.page.locator('form.commission .budget-note').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'monthcap-slip.png'));
      await shop.submit();
      const r = await shop.workUntilDone({ timeout: 20_000 });
      check(!r.ok && r.stopped?.title === R.monthCapTitle, `the fourth was not stopped by the month: ${JSON.stringify(r).slice(0, 300)}`);
      const buttons = await shop.page.locator('#ui .card.serious .actions button').allInnerTexts();
      check(buttons.includes(R.capSettings) && !buttons.includes(R.budgetRetry), `the stop card offers ${JSON.stringify(buttons)}`);
      check(ledger().length === 3, 'the stopped commission spent something');
      await shop.shot(join(out, 'monthcap-stop.png'));
      await shop.page.locator('#ui .card.serious button.cap-go').click();
      await shop.page.waitForSelector('.settings select.month-cap');
      await sleep(300);
      check(await shop.page.locator('.settings select.month-cap').inputValue() === '10', 'settings do not show the monthly cap');
      await shop.page.locator('.settings select.month-cap').scrollIntoViewIfNeeded();
      const spills = await shop.page.locator('.card.settings').evaluate((c) => c.scrollWidth > c.clientWidth + 1);
      check(!spills, 'the monthly cap pushes the settings sideways');
      await shop.shot(join(out, 'monthcap-settings.png'));
    } finally { await shop.close(); }

    // A new month: the cap starts afresh.
    shop = await launch({ lang, home, speed: SPEED, simEnv, clock: '2026-12-02T10:00' });
    try {
      await sleep(1500);
      await shop.page.keyboard.press('Escape');
      const r = await runOne(shop, { template: 'page', want: W[lang].page });
      check(r.ok, `December's commission did not finish: ${JSON.stringify(r.stopped ?? r)}`);
      check(await shop.page.locator('.result-card .result-budget').count() === 0, 'Adeng warned at a third of the cap');
      check(ledger().some((e) => e.month === '2026-12'), 'December spent nothing');
    } finally { await shop.close(); }

    // A shop from before the cap that spent $26 last month starts at $50, and is told so once.
    const old = freshHome({ 'settings.json': onboarded(lang), 'spend.json': JSON.stringify([{ key: 'C:/w/a|s', usd: 26, month: '2026-10' }]) });
    shop = await launch({ lang, home: old, speed: SPEED, clock: '2026-11-20T10:00' });
    try {
      await shop.page.waitForSelector('.month-cap-news', { timeout: 20_000 });
      const said = await shop.page.locator('.month-cap-news').innerText();
      check(said.includes('$50.00') && said.includes('$20.00'), `the news reads ${said}`);
      check(JSON.parse(readFileSync(join(old.data, 'settings.json'), 'utf8')).monthCapUsd === 50, 'the raised cap was not saved');
      await shop.shot(join(out, 'monthcap-news.png'));
    } finally { await shop.close(); }
    shop = await launch({ lang, home: old, speed: SPEED, clock: '2026-11-20T10:00' });
    try {
      await sleep(6000);
      check(await shop.page.locator('.month-cap-news').count() === 0, 'the news came again');
    } finally { await shop.close(); }
  },

  /**
   * A project's cap (road-to-1.2.md B8), set in the notebook: a round of changes gets only what is left of it and stops at
   * it, carrying on is stopped again, and a commission in another project goes ahead.
   */
  async projectcap(lang, out) {
    const L = locale(lang);
    const R = L.ui.run;
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 5, monthCapUsd: 0 }) });
    // About $4.50 a page, so a $5 project has just enough left for a round of changes to start.
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_COST: '0.4' } });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    try {
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'the first work did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      await shop.page.waitForSelector('.notebook select.project-cap');
      await shop.page.locator('.notebook select.project-cap').selectOption('5');
      await sleep(400);
      check(notebook().projects[0].capUsd === 5, `the cap was not kept: ${JSON.stringify(notebook().projects[0])}`);
      const spills = await shop.page.locator('.card.notebook').evaluate((c) => c.scrollWidth > c.clientWidth + 1);
      check(!spills, 'the project cap pushes the notebook sideways');
      await shop.page.locator('.notebook select.project-cap').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'projectcap-notebook.png'));
      await shop.page.locator('.notebook .notebook-revise').first().click();
      await shop.page.fill('form.revise textarea', W[lang].ask);
      await shop.page.locator('form.revise button.default').click();
      let r = await shop.workUntilDone();
      check(!r.ok && r.stopped?.title === R.projectCapTitle, `the round of changes did not stop at the project cap: ${JSON.stringify(r).slice(0, 300)}`);
      const buttons = await shop.page.locator('#ui .card.serious .actions button').allInnerTexts();
      check(buttons.includes(R.capNotebook) && buttons.includes(R.budgetRetry), `the stop card offers ${JSON.stringify(buttons)}`);
      await shop.shot(join(out, 'projectcap-stop.png'));
      await shop.retry();
      r = await shop.workUntilDone({ timeout: 20_000 });
      check(!r.ok && r.stopped?.title === R.projectCapTitle, `carrying on was not stopped again: ${JSON.stringify(r).slice(0, 300)}`);
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      r = await runOne(shop, { template: 'page', want: W[lang].page });
      check(r.ok, 'a commission in another project was held up');
      check(notebook().projects.length === 2, `${notebook().projects.length} projects`);
    } finally { await shop.close(); }
  },

  /**
   * Talking it over with Adeng first (road-to-1.2.md B4): three lines of chat, "write it up" fills the slip, the slip goes in
   * and the work starts, the talk goes on the project, and the notebook's ledger has it on a line of its own. Then the same
   * at the smallest window.
   */
  async consult(lang, out) {
    const L = locale(lang);
    const C = L.ui.consult;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const said = lang === 'en' ? [W.en.page, 'Mostly my aunts and uncles.', 'I have a few old photos.'] : [W['zh-CN'].page, '主要给家里的长辈看。', '有几张老照片。'];
    const ledger = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
    try {
      await talk(shop, said);
      const lines = await shop.page.locator('.consult-log .consult-line.adeng:not(.waiting)').allInnerTexts();
      check(lines.length === 4 && lines.every((l) => l.length > 6), `Adeng said ${JSON.stringify(lines)}`);
      await noSpill(shop, 'the talk');
      await shop.shot(join(out, 'consult-chat.png'));
      const talks = ledger().filter((e) => e.key.startsWith('consult:'));
      check(talks.length === 1 && /^consult:t\d+\|sim-/.test(talks[0].key), `the ledger has ${JSON.stringify(talks)}`);
      await writeUp(shop);
      const slip = await slipValues(shop);
      check(slip.want === said[0], `the slip wants ${slip.want}`);
      check(slip.audience === (lang === 'en' ? 'Regulars at the cafe' : '店里的熟客'), `the slip is for ${slip.audience}`);
      check(slip.details.includes(said[1]) && slip.details.includes(said[2]), `the details read ${slip.details}`);
      check(slip.chip === L.ui.templates.page, `the sticker picked is ${slip.chip}`);
      check(slip.note === C.filled, `the slip says ${slip.note}`);
      await noSpill(shop, 'the filled slip');
      await shop.shot(join(out, 'consult-form.png'));
      const id = ledger().find((e) => e.key.startsWith('consult:')).key.split('|')[0].slice('consult:'.length);
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, `the commission from the talk did not finish: ${JSON.stringify(r.stopped ?? r)}`);
      const notebook = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
      check(JSON.stringify(notebook.projects[0].consults) === JSON.stringify([id]), `the project has ${JSON.stringify(notebook.projects[0].consults)}`);
      check(notebook.commissions[0].form.want === said[0], 'the commission is not the slip the talk wrote');
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      await shop.page.waitForSelector('.notebook-ledger');
      const page = await shop.page.locator('.notebook-ledger').innerText();
      const talked = ledger().filter((e) => e.key.startsWith('consult:')).reduce((s, e) => s + e.usd, 0);
      check(page.includes(L.ui.notebook.ledgerConsults.replace('{n}', '1').replace('{cost}', `$${talked.toFixed(2)}`)), `the ledger page reads ${page}`);
      await shop.shot(join(out, 'consult-notebook.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(400);

      // The smallest window: the talk and the slip it fills still fit.
      await shop.resize([640, 360]);
      await talk(shop, said.slice(0, 1));
      await noSpill(shop, 'the talk at the smallest window');
      await shop.shot(join(out, 'consult-small-chat.png'));
      await writeUp(shop);
      await noSpill(shop, 'the slip at the smallest window');
      await shop.shot(join(out, 'consult-small-form.png'));
    } finally { await shop.close(); }
  },

  /** A talk that reaches its cap: Adeng says to write the slip, and it is filled from the talk with no more paid turns. */
  async consultcap(lang, out) {
    const L = locale(lang);
    const C = L.ui.consult;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    // $0.045 a line: the third line is over the talk's $0.10.
    const shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_COST: '0.045' } });
    const said = lang === 'en' ? [W.en.page, 'Mostly my aunts and uncles.', 'I have a few old photos.'] : [W['zh-CN'].page, '主要给家里的长辈看。', '有几张老照片。'];
    const spent = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8')).filter((e) => e.key.startsWith('consult:')).reduce((s, e) => s + e.usd, 0);
    try {
      await talk(shop, said.slice(0, 2));
      await shop.page.fill('.consult-say', said[2]);
      await shop.page.locator('.consult-send').click();
      await shop.page.waitForSelector(`.consult-line.adeng:has-text("${C.cap}")`, { timeout: 20_000 });
      await shop.shot(join(out, 'consultcap-chat.png'));
      await shop.page.waitForSelector('.consult', { state: 'hidden', timeout: 10_000 });
      const slip = await slipValues(shop);
      check(slip.want === said[0], `the slip wants ${slip.want}`);
      check(said.every((s) => slip.details.includes(s)) && slip.details.includes(L.actors.adeng), `the details read ${slip.details}`);
      check(slip.note === C.filledChat, `the slip says ${slip.note}`);
      const atCap = spent();
      check(atCap > 0.1 && atCap < 0.2, `the talk cost ${atCap}`);
      await shop.shot(join(out, 'consultcap-form.png'));
      // Past the cap, another word and "write it up" cost nothing more.
      await shop.page.locator('form.commission .consult-open').click();
      await shop.page.fill('.consult-say', said[1]);
      await shop.page.locator('.consult-send').click();
      await shop.page.waitForSelector('.consult', { state: 'hidden', timeout: 10_000 });
      check(spent() === atCap, `the talk went on spending: ${spent()}`);
      await shop.submit();
      const r = await shop.workUntilDone();
      check(r.ok, `the commission from the talk did not finish: ${JSON.stringify(r.stopped ?? r)}`);
    } finally { await shop.close(); }
  },

  /** A dropped connection: the stop card, try again, and the work continues from where it was. */
  async neterror(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, scenario: 'neterror' });
    try {
      await shop.order({ template: 'research', want: W[lang].research });
      await shop.submit();
      let r = await shop.workUntilDone();
      check(!r.ok && r.stopped?.title === shop.L.ui.run.netTitle, `expected the network card, got ${JSON.stringify(r).slice(0, 200)}`);
      await shop.shot(join(out, 'net-stop.png'));
      await shop.retry();
      r = await shop.workUntilDone();
      check(r.ok, 'did not finish after trying again');
    } finally { await shop.close(); }
  },

  /**
   * The computer sleeps mid-commission (road-to-1.2.md B7), played through the debug hook only an unpackaged build has. On
   * waking the connection the round was using is dead and it fails for the network, with no card: it carries on by itself,
   * once, in the same session, and finishes. While it runs the computer is kept from sleeping by itself.
   */
  async sleepwake(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const down = join(home.home, 'net-down');
    const shop = await launch({ lang, home, speed: SPEED, scenario: 'sleepwake', simEnv: { SIM_NET_DOWN: down } });
    const power = (what) => shop.app.evaluate((_e, what) => globalThis.__lamplightPower[what](), what);
    try {
      await shop.order({ template: 'research', want: W[lang].research });
      await shop.submit();
      check(await waitForLog(home, 'run start', 1, 15_000), 'the commission did not start');
      check(await waitForLog(home, 'keep awake {"on":true}', 1, 5000), 'the computer was not kept awake while the round ran');
      await power('suspend');
      await sleep(1500);
      await power('resume');
      check(logged(home, 'run end').length === 0, 'the round stopped with the sleep');
      // Awake again, the stand-in finds its connection gone.
      writeFileSync(down, '');
      check(await waitForLog(home, 'run end', 1, 30_000), 'the round did not stop when the connection went');
      check(logged(home, 'run end')[0].includes('"error":"net"'), `the round ended ${logged(home, 'run end')[0]}`);
      const r = await shop.workUntilDone();
      check(r.ok, `it did not finish after waking: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
      await shop.shot(join(out, 'sleepwake-done.png'));
      check(logged(home, 'auto resume').length === 1, `carried on ${logged(home, 'auto resume').length} times`);
      check(logged(home, 'run start').length === 2 && logged(home, 'run start').at(-1).includes('"resumed":true'), 'the second round did not continue the session');
      check(pendingRounds(home).length === 0, 'a finished round is still offered');
      check(await waitForLog(home, 'keep awake {"on":false}', 1, 5000), 'the computer was still kept awake after the round');
    } finally { await shop.close(); }
  },

  /**
   * Windows shuts down with two rounds under way (B7), played through the debug hook: no question card, both are written
   * down as interrupted and the shop goes. Next time one card lists both; "carry on with all" finishes them, each in its
   * own session, and the ledger has each session's total once, beside an estimate for the stretch cut off.
   */
  async shutdown(lang, out) {
    const R = locale(lang).ui.run;
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 5 }) });
    const hold = join(home.home, 'hold');
    writeFileSync(hold, '');
    const opts = { lang, home, speed: SPEED, scenario: 'hold', simEnv: { SIM_HOLD: hold, SIM_TOKENS: '1' } };
    let shop = await launch(opts);
    let went = false;
    try {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check(await waitForLog(home, 'run start', 1, 10_000), 'the first commission did not start');
      await another(shop, { template: 'research', want: W[lang].research });
      check(await waitForLog(home, 'run start', 2, 10_000), 'the second commission did not start beside the first');
      await sleep(3000);
      const exit = new Promise((r) => shop.app.process().once('exit', () => r(true)));
      await shop.app.evaluate(() => globalThis.__lamplightPower.shutdown()).catch(() => {});
      went = await Promise.race([exit, sleep(15_000).then(() => false)]);
    } finally { await shop.close().catch(() => {}); }
    check(went, 'the shop did not close when the computer shut down (a question card would hold it up)');
    check(logged(home, 'session end').length === 1, 'the shutdown was not seen');
    const cut = pendingRounds(home);
    check(cut.length === 2 && cut.every((j) => j.state === 'interrupted' && j.sessionId), `after the shutdown: ${JSON.stringify(cut.map((j) => [j.state, j.sessionId]))}`);
    rmSync(hold);

    shop = await launch(opts);
    try {
      const card = await shop.maybe('.interrupted-card', 10_000);
      check(card, 'no card lists the interrupted rounds');
      const listed = await shop.page.locator('.interrupted-card li').allInnerTexts();
      check(listed.length === 2, `the card lists ${JSON.stringify(listed)}`);
      check((await card.innerText()).includes(R.resumeAll) && (await card.innerText()).includes(R.oneByOne) && (await card.innerText()).includes(R.dropAll), 'the card lacks a button');
      await shop.shot(join(out, 'shutdown-card.png'));
      await shop.resize([640, 360]);
      await shop.shot(join(out, 'shutdown-card-small.png'));
      await shop.resize('medium');
      await shop.page.locator('.interrupted-card button.default').click();
      for (let i = 0; i < 2; i++) {
        const r = await shop.workUntilDone();
        check(r.ok, `round ${i + 1} did not finish: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
        await shop.page.evaluate(() => { document.querySelector('.result-card').dataset.seen = '1'; });
        for (let k = 0; k < 10 && await shop.page.locator('.result-card[data-seen]').count(); k++) {
          await shop.page.keyboard.press('Escape');
          await sleep(600);
        }
        await sleep(800);
      }
      check(logged(home, 'run start').length === 4 && logged(home, 'run start').slice(2).every((l) => l.includes('"resumed":true')), 'the two did not continue their sessions');
      check(pendingRounds(home).length === 0, 'finished rounds are still offered');
      // Each session's reported total is in the ledger once, as the stand-in last reported it.
      const ledger = JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
      for (const j of cut) {
        const key = `${j.workDir}|${j.sessionId}`;
        const reported = ledger.filter((e) => e.key === key && !e.estimated);
        const total = JSON.parse(readFileSync(join(home.home, '.sim', `${j.sessionId}.json`), 'utf8')).paid;
        check(reported.length === 1 && Math.abs(reported[0].usd - total) < 0.001, `${key}: ledger ${JSON.stringify(reported)}, the session's total ${total}`);
        check(ledger.some((e) => e.key === key && e.estimated && e.usd > 0), `${key}: no estimate for the stretch the shutdown cut off`);
      }
    } finally { await shop.close(); }
  },

  /**
   * Two commissions at once (road-to-1.2.md B5). The second is taken from the running card while the first is under way, and
   * the stand-in runs both beside each other; a question asked while both are at work names its project. A third waits in
   * the queue, the board says behind whom, and it starts by itself once one of the two is done. Each result card names its
   * project, each project has its own folder, and the ledger has a line for each.
   */
  async parallel(lang, out) {
    const L = locale(lang);
    const P = L.ui.projects;
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 5 }) });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const ledger = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
    // The stand-in's page asks its colour question in this play (plays.mjs), so a question comes while both are at work.
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 700), scenario: 'projectmemo' });
    try {
      // Two orders in two shops (road-to-1.4.md D3): the page in the workshop, the research at home. The view follows each.
      const where = () => shop.page.evaluate(() => ({ room: window.lamplightDebug.scene.room, rooms: [...window.lamplightDebug.rooms.keys()] }));
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check(await waitForLog(home, 'run start', 1, 10_000), 'the first commission did not start');
      await sleep(3500);
      check((await where()).room === 'workshop', `the view did not follow the page to the workshop: ${JSON.stringify(await where())}`);
      await another(shop, { template: 'research', want: W[lang].research });
      check(await waitForLog(home, 'run start', 2, 10_000), 'the second commission did not start beside the first');
      check(logged(home, 'run end').length === 0, 'the first had ended before the second started');
      await sleep(1500);
      const both = await where();
      check(both.room === 'cafe' && both.rooms.includes('workshop'), `the two are not each in their shop: ${JSON.stringify(both)}`);
      await shop.shot(join(out, 'parallel-two.png'));
      // A question from the workshop, out of sight, lights its front on the toolbar (D3).
      const workshopName = L.ui.town.shops.workshop;
      const lit = () => shop.page.evaluate(() => { const b = document.querySelector('.tool-btn.calling'); return b && !b.hidden ? b.textContent : null; });
      const calls = [];
      // The page's colour question, asked while both are at work, names its project before the question.
      const asked = await shop.maybe('.backdrop .question', 30_000);
      check(asked && logged(home, 'run end').length === 0, 'no question came while both were at work');
      const q = await asked.innerText();
      check(q.includes(' · '), `a question while two are at work does not name its project: ${q}`);
      calls.push(await lit());
      await shop.shot(join(out, 'parallel-ask.png'));
      await shop.page.keyboard.press('1');
      await sleep(600);
      // The other round asks too, one card at a time, and is answered the other way: each answer must reach its own round.
      const next = await shop.maybe('.backdrop .question', 20_000);
      check(next, 'no question came from the other round');
      const q2 = await next.innerText();
      check(q2 !== q && q2.includes(' · '), `the second question reads ${q2}`);
      calls.push(await lit());
      if (calls[1]) await shop.shot(join(out, 'parallel-calling.png'));
      check(calls.filter(Boolean).length === 1 && calls.find(Boolean) === workshopName, `the workshop's front lit for ${JSON.stringify(calls)}`);
      await shop.page.keyboard.press('2');
      await sleep(600);
      check(await lit() === null, 'the front stayed lit after the answer');
      await another(shop, { template: 'letter', want: W[lang].letter });
      check(await waitForLog(home, 'run queued', 1, 10_000), 'the third commission did not wait in the queue');
      check(logged(home, 'run start').length === 2, 'a third round started beside two');
      const rows = await boardRows(shop);
      const queued = rows.filter((r) => r.status === P.status.queued);
      check(queued.length === 1 && queued[0].callOff && queued[0].waits.startsWith(P.waitSlot.split('{list}')[0]), `the board shows ${JSON.stringify(rows)}`);
      check(rows.filter((r) => r.status === P.status.running || r.status === P.status.waiting).length === 2, `the board does not show the two at work: ${JSON.stringify(rows)}`);
      await shop.shot(join(out, 'parallel-board.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(500);
      // The three results, one card after another, each naming its project.
      const named = [];
      for (let i = 0; i < 3; i++) {
        const r = await shop.workUntilDone();
        check(r.ok, `result ${i + 1} did not come: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
        named.push(await shop.page.locator('.result-card .result-project').innerText());
        if (i === 0) await shop.shot(join(out, 'parallel-result.png'));
        // Put away. A question from the round still at work may come up over it first: that is answered with its first
        // option (the colour question has no default, so Enter would do nothing) and the card put away after; the next
        // result may come straight after, so wait for this one to go.
        await shop.page.evaluate(() => { document.querySelector('.result-card').dataset.seen = '1'; });
        for (let k = 0; k < 10 && await shop.page.locator('.result-card[data-seen]').count(); k++) {
          await shop.page.keyboard.press(await shop.page.locator('.backdrop').count() ? '1' : 'Escape');
          await sleep(600);
        }
        check(await shop.page.locator('.result-card[data-seen]').count() === 0, 'the result card would not go');
        await sleep(800);
      }
      check(new Set(named).size === 3, `the result cards name ${JSON.stringify(named)}`);
      // The third started by itself, after one of the two had ended.
      const lines = logLines(home);
      const at = (what, n) => lines.findIndex((l, i) => l.includes(` ${what}`) && lines.slice(0, i + 1).filter((x) => x.includes(` ${what}`)).length === n);
      check(at('run start', 3) > at('run end', 1), 'the third started before a place was free');
      const projects = notebook().projects;
      check(projects.length === 3 && new Set(projects.map((p) => p.folder)).size === 3, `${projects.length} projects: ${JSON.stringify(projects.map((p) => p.folder))}`);
      for (const p of projects) check(ledger().some((e) => e.key.startsWith(p.folder + '|') && e.usd > 0), `no line in the ledger for ${p.folder}`);
      check(named.every((n) => projects.some((p) => n.includes(p.title))), `the cards name ${JSON.stringify(named)}, the projects are ${JSON.stringify(projects.map((p) => p.title))}`);
      // The answers did not cross: each commission remembers the colour picked on the card that named it.
      const colours = lang === 'en' ? ['Cream', 'Mint'] : ['奶油白', '浅薄荷'];
      const memos = notebook().commissions;
      const picked = (question) => Object.values(memos.find((c) => question.includes(c.title))?.choices ?? {});
      check(JSON.stringify([picked(q), picked(q2)]) === JSON.stringify([[colours[0]], [colours[1]]]), `the answers went to ${JSON.stringify(memos.map((c) => [c.title, c.choices]))}`);
    } finally { await shop.close(); }
  },

  /**
   * An order carried to its shop (road-to-1.4.md D3): a notice, done in the print shop, with a picture in it. Adeng takes
   * the slip out of the home shop and the view follows him into the print shop, where he hands it over and goes home again.
   * For the picture Aqian sets off for the studio, where Umber paints it, and Umber walks into the print shop with it and
   * goes back. Done, the studio is taken down, the print shop stays on screen and Adeng is at the home counter again. Also
   * at the smallest window.
   */
  async dispatch(lang, out) {
    for (const size of [undefined, [640, 360]]) {
      const small = size ? '-640' : '';
      const home = freshHome({ 'settings.json': onboarded(lang) });
      const shop = await launch({ lang, home, speed: 900, scenario: 'dispatch', ...(size ? { size } : {}) });
      const { page } = shop;
      const state = () => page.evaluate(() => {
        const d = window.lamplightDebug;
        const at = (room, who) => d.rooms.get(room)?.scene.anchorOf(who) ?? null;
        return {
          room: d.scene.room,
          rooms: [...d.rooms.keys()],
          home: at('cafe', 'adeng'),
          print: { adeng: at('print', 'adeng'), aqian: at('print', 'aqian'), xiaozhe: at('print', 'xiaozhe') },
          studio: at('studio', 'xiaozhe'),
          // Who is still walking in the print shop: an anchor is set as a walk starts, so a moment waits for them to arrive.
          walking: ['adeng', 'aqian', 'xiaozhe'].filter((a) => d.rooms.get('print')?.scene.actors.get(a)?.tween?.isPlaying()),
          says: [...d.scene.speech].map(([id, s]) => [id, s.text]),
        };
      });
      const seen = new Map();
      // What was seen at each look, kept beside the screenshots: a moment never seen is worked out from it.
      const trace = [];
      const watch = async (moment, ok) => {
        if (seen.has(moment)) return;
        const s = await state();
        trace.push({ at: Date.now(), moment, room: s.room, rooms: s.rooms, home: s.home, print: s.print, studio: s.studio, walking: s.walking });
        if (!ok(s)) return;
        seen.set(moment, s);
        await sleep(400);
        await checkBubbles(shop);
        await shop.shot(join(out, `dispatch-${moment}${small}.png`));
      };
      // The moments, each looked at once: Adeng carrying the slip out of the home shop; handing it over in the print shop;
      // Aqian gone to the studio while Umber paints; Umber in the print shop with the picture.
      const moments = async () => {
        await watch('slip', (s) => s.room === 'cafe' && s.home === 'door');
        await watch('handover', (s) => s.room === 'print' && s.print.adeng === 'counter' && !s.walking.includes('adeng'));
        // Aqian says where she is going first, then heads out: on her way to the door counts.
        await watch('studio', (s) => s.room === 'print' && (s.print.aqian === null || s.print.aqian === 'door') && s.studio === 'board');
        await watch('back', (s) => s.room === 'print' && s.print.xiaozhe === 'counter' && !s.walking.includes('xiaozhe'));
      };
      try {
        await sleep(2500);
        await shop.order({ template: 'document', want: W[lang].document });
        await shop.submit();
        check(await waitForLog(home, 'run start', 1, 10_000), 'the commission did not start');
        for (const end = Date.now() + 8000; Date.now() < end && !seen.has('handover'); await sleep(150)) await moments();
        const r = await shop.workUntilDone({ onTick: moments });
        // The picture may come back as the round ends: Umber is still on his way in. A few more looks.
        for (const end = Date.now() + 10_000; Date.now() < end && !seen.has('back'); await sleep(200)) await moments();
        writeFileSync(join(out, `dispatch-trace${small}.json`), JSON.stringify(trace, null, 1));
        check(r.ok, `the commission did not finish: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
        for (const m of ['handover', 'studio', 'back']) check(seen.has(m), `never saw "${m}": ${JSON.stringify([...seen.keys()])}`);
        // Umber says his line at the counter, then goes back to the studio.
        let after = await state();
        for (const end = Date.now() + 15_000; Date.now() < end && (after.print.xiaozhe !== null || after.print.adeng !== null); await sleep(300)) after = await state();
        check(after.room === 'print', `the view left the print shop: ${after.room}`);
        check(!after.rooms.includes('studio'), `the studio is still up with nothing to do: ${after.rooms}`);
        check(after.print.xiaozhe === null && after.print.adeng === null, `someone from another shop stayed: ${JSON.stringify(after.print)}`);
        // The picture was really made, beside the notice.
        const folder = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1)?.folder;
        check(folder && existsSync(join(folder, 'figure.png')), `no picture in ${folder}`);
        await shop.page.keyboard.press('Escape');
        let homeAgain = null;
        for (const end = Date.now() + 20_000; Date.now() < end && homeAgain !== 'counter'; await sleep(500)) homeAgain = (await state()).home;
        check(homeAgain === 'counter', `Adeng is not back at the home counter: ${homeAgain}`);
        // Back home: the print shop has nothing left to do and is taken down.
        await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
        await sleep(2500);
        const last = await state();
        check(last.room === 'cafe' && !last.rooms.includes('print'), `going home left ${JSON.stringify(last.rooms)}`);
        await shop.shot(join(out, `dispatch-home${small}.png`));
      } finally { await shop.close(); }
    }
  },

  /**
   * The month has room for one round (road-to-1.2.md B5 rule 5): a second commission taken while it runs waits in the queue
   * for money, the board says so and it can be called off; once the first has spent what it spent and let the rest go, the
   * second starts by itself. Also at the smallest window.
   */
  async parallelcap(lang, out) {
    const L = locale(lang);
    const P = L.ui.projects;
    // $10 a month with $6.80 spent: the first round holds $3, which leaves less than the fifty cents a round needs.
    const home = freshHome({ 'settings.json': onboarded(lang, { budgetUsd: 3, monthCapUsd: 10 }), 'spend.json': JSON.stringify([{ key: 'C:/w/earlier|s', usd: 6.8, month: '2026-11' }]) });
    const ledger = () => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 900), clock: '2026-11-20T10:00' });
    try {
      await shop.order({ template: 'research', want: W[lang].research });
      await shop.submit();
      check(await waitForLog(home, 'run start', 1, 10_000), 'the first commission did not start');
      await another(shop, { template: 'letter', want: W[lang].letter });
      check(await waitForLog(home, 'run queued', 1, 10_000), 'the second did not wait in the queue');
      check(logged(home, 'run start').length === 1, 'the second started with no money for it');
      check(await shop.stopCard() === null, 'the second was turned away with a card instead of waiting');
      const rows = await boardRows(shop);
      const waiting = rows.find((r) => r.status === P.status.queued);
      check(waiting && waiting.waits === P.waitMoney && waiting.callOff, `the board shows ${JSON.stringify(rows)}`);
      await shop.shot(join(out, 'parallelcap-board.png'));
      await shop.resize([640, 360]);
      await sleep(600);
      const spill = await shop.page.locator('.project-card').evaluate((c) => {
        const box = c.getBoundingClientRect();
        return c.scrollWidth > c.clientWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1;
      });
      check(!spill, 'the board does not fit the smallest window');
      await shop.shot(join(out, 'parallelcap-board-small.png'));
      await shop.resize('medium');
      await shop.page.keyboard.press('Escape');
      await sleep(500);
      let r = await shop.workUntilDone();
      check(r.ok, `the first did not finish: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
      await shop.page.keyboard.press('Escape');
      await sleep(800);
      // What the first did not spend went back: the second starts by itself.
      check(await waitForLog(home, 'run start', 2, 15_000), 'the second did not start once the money was there');
      r = await shop.workUntilDone();
      check(r.ok, `the second did not finish: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
      check(ledger().filter((e) => e.month === '2026-11').length === 3, `the ledger has ${JSON.stringify(ledger())}`);
    } finally { await shop.close(); }
  },

  /**
   * Two crews at once (road-to-1.2.md B9): Adeng's and Qingdai's, each under its project's flag, the blackboard in two
   * columns; both after the same errand runner; a meeting for one project while the other crew carries on. In the cafe
   * and the study, each moment by day and by night.
   */
  async crowd(lang, out) {
    const P = locale(lang).ui.projects;
    // Bits of the lines a lead says when an errand has to wait for a runner (lines/cafe.yaml sub_queue).
    const queued = lang === 'en' ? ["can wait till Clem's back", 'has one on the go', 'hold it till'] : ['等小橘回来再去', '手上还有一件', '先放着，等'];
    // The apprentice is in: four pairs of hands for two crews, and three errands for each round (plays.mjs errands).
    const memory = { commissions: [], stuckNotes: [], greeted: 'c1', shop: { done: 10, told: [], grown: [], met: [] } };
    for (const room of ['cafe', 'study']) {
      const home = freshHome({ 'settings.json': onboarded(lang, { scene: room }), 'memory.json': JSON.stringify(memory) });
      const shop = await launch({ lang, home, speed: 1200, scenario: 'errands' });
      const look = () => shop.page.evaluate(() => {
        const { scene, stage } = window.lamplightDebug;
        const who = ['adeng', 'qingdai', 'xiaoju', 'xiaodou', 'laoshi'];
        return {
          together: stage.together,
          crew: Object.fromEntries(who.map((a) => [a, stage.crewOf(a) ?? null])),
          at: Object.fromEntries(who.map((a) => [a, scene.anchorOf(a)])),
          moving: who.filter((a) => scene.actors.get(a).tween?.isPlaying()),
          flags: scene.flagBoxes().length,
          columns: document.querySelectorAll('#board .board-col').length,
          says: [...scene.speech].map(([id, s]) => [id, s.text]),
        };
      });
      // Each moment by day and by night: the period changes at once, the work goes on.
      const shoot = async (name) => {
        for (const period of ['day', 'night']) {
          await shop.page.evaluate((p) => window.lamplightDebug.scene.setPeriod(p, true), period);
          await sleep(250);
          await checkBubbles(shop);
          await shop.shot(join(out, `crowd-${room}-${period}-${name}.png`));
        }
        await shop.page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      };
      // A question card that comes up is answered with its first option, so the work goes on.
      const answer = async () => { if (await shop.page.locator('.backdrop').count()) { await shop.page.keyboard.press('1'); await sleep(500); } };
      try {
        // The light settles first: a change of light still under way would take back the night set for a picture.
        await sleep(4500);
        // Two home kinds of work, so both crews are in the home shop (road-to-1.4.md D3: a page goes to the workshop).
        await shop.order({ template: 'letter', want: W[lang].letter });
        await shop.submit();
        check(await waitForLog(home, 'run start', 1, 10_000), 'the first commission did not start');
        await another(shop, { template: 'research', want: W[lang].research }, room === 'study' ? locale(lang).sceneText.study.ui.access.hotspotCounter : undefined);
        check(await waitForLog(home, 'run start', 2, 10_000), 'the second commission did not start beside the first');
        await shop.page.keyboard.press('Escape');
        const seen = new Set();
        for (let i = 0; i < 240 && seen.size < 2; i++, await sleep(250)) {
          await answer();
          const s = await look();
          const { adeng, qingdai } = s.crew;
          // Both crews at work, each under its own flag, a column each on the blackboard.
          if (!seen.has('working') && s.together && adeng && qingdai && adeng !== qingdai && s.flags >= 2 && s.columns === 2 && !s.moving.includes('qingdai')) {
            seen.add('working');
            await shoot('working');
          }
          // One crew's errand has to wait: the runner it wants is out for the other.
          if (!seen.has('errand') && s.together && s.says.some(([who, text]) => (who === 'adeng' || who === 'qingdai') && queued.some((q) => text.includes(q)))) {
            seen.add('errand');
            await shoot('errand');
          }
        }
        check(seen.has('working'), 'the two crews were never seen at work at once under their flags');
        check(seen.has('errand'), 'neither crew ever waited for the same errand runner');
        // A meeting for the first project at work, from its card on the project board.
        const rows = await boardRows(shop);
        check(rows.filter((r) => r.status === P.status.running).length === 2, `the board does not show two at work: ${JSON.stringify(rows)}`);
        const title = await shop.page.locator('.project-card li.project-row:has(.project-meet)').first().locator('.project-open, .project-name').innerText();
        await shop.page.locator('.project-card .project-meet').first().click();
        await shop.page.waitForSelector('form.meeting textarea', { timeout: 5000 });
        check((await shop.page.locator('form.meeting').innerText()).includes(title), 'the meeting card does not name its project');
        const run = await shop.page.evaluate((t) => window.lamplightDebug.stage.projects && [...window.lamplightDebug.stage.projects].find(([, p]) => p.title === t)?.[0], title);
        let s = await look();
        for (let i = 0; i < 40; i++, await sleep(250)) {
          s = await look();
          const crew = Object.entries(s.crew).filter(([, r]) => r === run).map(([a]) => a);
          if (crew.length && crew.every((a) => s.at[a] === 'board' && !s.moving.includes(a))) break;
        }
        const lead = await shop.page.evaluate((r) => window.lamplightDebug.stage.leadOf(r), run);
        check(s.at[lead] === 'board', `${lead} did not come to the blackboard for the meeting: ${JSON.stringify(s.at)}`);
        const other = lead === 'adeng' ? 'qingdai' : 'adeng';
        check(s.crew[other] && s.crew[other] !== run, `the other crew stopped for the meeting: ${JSON.stringify(s.crew)}`);
        await shop.page.fill('form.meeting textarea', W[lang].note);
        await shoot('meeting');
        await shop.page.locator('form.meeting button.default').click();
        await sleep(800);
      } finally { await shop.close(); }
    }
  },

  /**
   * Out of sight (road-to-1.2.md B6): halfway through, the close question's third button tucks the shop into the tray this
   * once, the setting unchanged. A question while it is away comes as a notice, which brings the shop back to answer it;
   * tucked away again, it finishes, the notice says so, and clicking it shows the result card. System notifications cannot
   * be screenshot: the stand-ins in isolate.cjs keep them, and the log has their kinds.
   */
  async background(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 900), scenario: 'projectmemo' });
    const tuck = () => shop.app.evaluate(({ BrowserWindow, dialog }) => {
      dialog.showMessageBoxSync = () => 2;
      BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().includes('mini')).close();
    });
    const visible = () => shop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().includes('mini')).isVisible());
    const notices = () => shop.app.evaluate(() => globalThis.__sim.notices.map((n) => ({ title: n.title, body: n.body })));
    const click = (i) => shop.app.evaluate((_e, i) => globalThis.__sim.notices[i].emit('click'), i);
    try {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      check(await waitForLog(home, 'run start', 1, 10_000), 'the commission did not start');
      await sleep(1500);
      await tuck();
      await sleep(800);
      check(!(await visible()), 'the third button did not tuck the shop away');
      check(await waitForLog(home, 'tucked into the tray', 1, 3000), 'tucking away was not noted');
      check(!JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).closeToTray, 'tucking away once changed the setting');
      // The page's colour question, while nobody is looking: a notice, and the round waits for the answer.
      check(await waitForLog(home, 'notice {"kind":"ask"', 1, 60_000), 'no notice for the question');
      check(logged(home, 'run end').length === 0, 'the round did not wait for its answer');
      await click(0);
      await sleep(800);
      check(await visible(), 'the notice did not bring the shop back');
      check(await shop.maybe('.backdrop .question', 5000), 'the question is not there to answer');
      await shop.page.keyboard.press('1');
      await sleep(600);
      await tuck();
      check(await waitForLog(home, 'run end', 1, 120_000), 'the commission did not finish in the tray');
      check(await waitForLog(home, 'notice {"kind":"done"', 1, 5000), 'no notice for the finished work');
      const said = await notices();
      const title = notebook().projects[0].title;
      check(said.length === 2 && said[1].title.includes(title) && !said[1].body.includes('<'), `the notices read ${JSON.stringify(said)}`);
      writeFileSync(join(out, 'background-notices.txt'), said.map((n) => `${n.title} | ${n.body}`).join('\n'));
      check(!(await visible()), 'the shop came back by itself');
      await click(1);
      await sleep(800);
      check(await visible(), 'the notice did not bring the shop back');
      check(await shop.maybe('.result-card', 5000), 'no result card after clicking the notice');
      await shop.shot(join(out, 'background-result.png'));
      // Put away and clicked again: the card comes back.
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await click(1);
      check(await shop.maybe('.result-card', 5000), 'the notice clicked again did not bring the card back');
    } finally { await shop.close(); }
  },

  /**
   * "Open in the tray when the computer starts" (B6): off at first; switched, Electron is asked with --tray (a stand-in in
   * isolate.cjs keeps the call, this computer's start-up list is never touched). Started with --tray, the window stays out
   * of sight. The Store build has no such switch.
   */
  async autostart(lang, out) {
    const T = locale(lang).ui.tray;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    let shop = await launch({ lang, home, speed: SPEED });
    const calls = () => shop.app.evaluate(() => globalThis.__sim.login);
    try {
      await shop.openSettings('work');
      const box = shop.page.locator('label.toggle', { hasText: T.openAtLoginToggle }).locator('input');
      check(!(await box.isChecked()), 'opening at login is on at first');
      await shop.page.locator('.settings-body').evaluate((b) => { b.scrollTop = b.scrollHeight; });
      await shop.shot(join(out, 'autostart-settings.png'));
      await box.check();
      await sleep(500);
      await box.uncheck();
      await sleep(500);
      const said = await calls();
      check(JSON.stringify(said) === JSON.stringify([{ openAtLogin: true, args: ['--tray'] }, { openAtLogin: false, args: ['--tray'] }]), `Electron was asked ${JSON.stringify(said)}`);
    } finally { await shop.close(); }
    shop = await launch({ lang, home, speed: SPEED, args: ['--tray'] });
    try {
      const shown = await shop.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().includes('mini')).isVisible());
      check(!shown, 'started with --tray, the window showed');
    } finally { await shop.close(); }
    shop = await launch({ lang, home, speed: SPEED, store: true });
    try {
      await shop.openSettings('work');
      check(await shop.page.locator('label.toggle', { hasText: T.openAtLoginToggle }).count() === 0, 'the Store build offers to open at login');
    } finally { await shop.close(); }
  },

  /**
   * A scheduled commission (B6): made from the project board's "do it regularly", which says the shop must be open; paused
   * and resumed from the tray's menu; then, the clock moved to just before it is due (LAMPLIGHT_CLOCK), the slip queues
   * itself and finishes as another round of the project. The tray's menu cannot be screenshot: its items are written out.
   */
  async scheduled(lang, out) {
    const L = locale(lang);
    const P = L.ui.projects;
    const S = P.schedule;
    const T = L.ui.tray;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const saved = () => JSON.parse(readFileSync(join(home.data, 'schedules.json'), 'utf8'));
    const menu = (shop) => shop.app.evaluate(() => globalThis.__sim.trayMenu.items.map((i) => (i.type === 'separator' ? '----' : `${i.type === 'checkbox' ? (i.checked ? '[x] ' : '[ ] ') : ''}${i.label}${i.enabled ? '' : ' (grey)'}`)));
    const want = lang === 'en' ? 'Add this week\'s visitors to the page' : '把这周的来客加到页面上';
    let shop = await launch({ lang, home, speed: SPEED });
    const fits = async (what) => {
      const spill = await shop.page.locator('.project-card').evaluate((c) => {
        const box = c.getBoundingClientRect();
        return c.scrollWidth > c.clientWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1;
      });
      check(!spill, `${what} does not fit the window`);
    };
    try {
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'the first round did not finish');
      await shop.page.keyboard.press('Escape');
      await sleep(800);
      const idle = await menu(shop);
      check(idle.includes(`${T.idle} (grey)`) && idle.includes(`[ ] ${T.pauseSchedules}`), `the tray menu reads ${JSON.stringify(idle)}`);
      writeFileSync(join(out, 'tray-menu-idle.txt'), idle.join('\n'));
      await boardRows(shop);
      await shop.page.locator('.project-regular').first().click();
      await shop.page.waitForSelector('.schedule-card');
      await shop.page.fill('.schedule-want', want);
      await shop.page.selectOption('.schedule-kind', 'daily');
      await shop.page.fill('.schedule-time', '09:00');
      await shop.shot(join(out, 'schedule-panel.png'));
      await fits('the schedule card');
      await shop.page.selectOption('.schedule-kind', 'once');
      await shop.shot(join(out, 'schedule-panel-once.png'));
      await shop.page.selectOption('.schedule-kind', 'weekly');
      await shop.page.selectOption('.schedule-weekday', '1');
      await shop.page.locator('.schedule-save').click();
      await shop.page.waitForSelector('.project-card:not(.schedule-card) .projects-note');
      const note = await shop.page.locator('.projects-schedule-note').allInnerTexts();
      check(note.includes(S.closedNote), `the board does not say the shop must be open: ${JSON.stringify(note)}`);
      check(await shop.page.locator('.project-schedule').count() === 1, 'the board does not show the schedule');
      await shop.shot(join(out, 'schedule-board.png'));
      await shop.resize([640, 360]);
      await sleep(500);
      await fits('the board with a schedule');
      await shop.page.locator('.project-regular').first().click();
      await shop.page.waitForSelector('.schedule-card .schedule-item');
      await fits('the schedule card with its list');
      await shop.shot(join(out, 'schedule-panel-small.png'));
      await shop.resize('medium');
      // A daily one instead, at nine: the weekly one is stopped from its list.
      await shop.page.locator('.schedule-remove').click();
      await shop.page.waitForFunction(() => !document.querySelector('.schedule-item'));
      await shop.page.fill('.schedule-want', want);
      await shop.page.selectOption('.schedule-kind', 'daily');
      await shop.page.fill('.schedule-time', '09:00');
      await shop.page.locator('.schedule-save').click();
      await sleep(600);
      check(saved().length === 1 && saved()[0].every.kind === 'daily', `schedules.json has ${JSON.stringify(saved())}`);
      // Paused from the tray, and the board says so; resumed again.
      await shop.app.evaluate((_e, label) => globalThis.__sim.trayMenu.items.find((i) => i.label === label).click(), T.pauseSchedules);
      await sleep(400);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).schedulesPaused === true, 'the tray did not pause the schedules');
      await shop.page.keyboard.press('Escape');
      await boardRows(shop);
      check((await shop.page.locator('.projects-schedule-note').allInnerTexts()).includes(S.paused), 'the board does not say the schedules are paused');
      await shop.app.evaluate((_e, label) => globalThis.__sim.trayMenu.items.find((i) => i.label === label).click(), T.pauseSchedules);
      await sleep(400);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).schedulesPaused === false, 'the tray did not resume the schedules');
    } finally { await shop.close(); }

    // Twenty seconds before it is due.
    const due = new Date(saved()[0].next);
    shop = await launch({ lang, home, speed: SPEED, clock: localStamp(new Date(due.getTime() - 20_000)) });
    try {
      check(await waitForLog(home, 'schedule due', 1, 60_000), 'the schedule did not come due');
      check(await waitForLog(home, 'run start', 2, 10_000), 'the scheduled slip did not start');
      await sleep(1500);
      const busy = await menu(shop);
      const title = notebook().projects[0].title;
      check(busy.some((l) => l.includes(title) && l.includes(P.status.running)), `the tray menu does not list the round: ${JSON.stringify(busy)}`);
      writeFileSync(join(out, 'tray-menu-busy.txt'), busy.join('\n'));
      const r = await shop.workUntilDone({ answers: demoAnswers });
      check(r.ok, `the scheduled round did not finish: ${JSON.stringify(r.stopped ?? r).slice(0, 300)}`);
      await sleep(800);
      const s = saved()[0];
      check(s.last?.result === 'done' && new Date(s.next).getTime() === due.getTime() + 86_400_000, `schedules.json has ${JSON.stringify(s)}`);
      check(notebook().projects.length === 1 && notebook().projects[0].rounds.length === 2, 'the scheduled slip was not another round of the project');
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await boardRows(shop);
      await shop.shot(join(out, 'schedule-board-done.png'));
    } finally { await shop.close(); }
  },

  /**
   * Missed while the shop was closed (B6): across one due time, two hours late, it runs once; across two, a day and more,
   * still only once, the older one skipped and said on the board.
   */
  async missed(lang, out) {
    const S = locale(lang).ui.projects.schedule;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const file = join(home.data, 'schedules.json');
    const want = lang === 'en' ? 'Add this week\'s visitors to the page' : '把这周的来客加到页面上';
    let shop = await launch({ lang, home, speed: SPEED, clock: '2026-11-15T12:00' });
    try {
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'the first round did not finish');
    } finally { await shop.close(); }
    const project = notebook().projects[0].id;
    const nine = (day) => new Date(`2026-11-${day}T09:00`).toISOString();
    writeFileSync(file, JSON.stringify([{ id: 's1', project, form: { want }, every: { kind: 'daily', time: '09:00' }, next: nine(16), enabled: true }]));
    const reopen = async (clock, rounds) => {
      const starts = logged(home, 'run start').length;
      shop = await launch({ lang, home, speed: SPEED, clock });
      check(await waitForLog(home, 'run start', starts + 1, 20_000), `${clock}: the missed slip did not run`);
      check((await shop.workUntilDone({ answers: demoAnswers })).ok, `${clock}: the missed slip did not finish`);
      await sleep(4000);
      check(logged(home, 'run start').length === starts + 1, `${clock}: it ran more than once`);
      check(notebook().projects[0].rounds.length === rounds, `${clock}: the project has ${notebook().projects[0].rounds.length} rounds`);
    };
    try {
      // Closed across 16 Nov 09:00, open again at eleven.
      await reopen('2026-11-16T11:00', 2);
      let s = JSON.parse(readFileSync(file, 'utf8'))[0];
      check(s.next === nine(17) && !s.missed && s.last?.result === 'done', `after one: ${JSON.stringify(s)}`);
    } finally { await shop.close(); }
    try {
      // Closed across 17 and 18 Nov 09:00, open again at ten on the 18th: the 17th's is skipped, the 18th's runs.
      await reopen('2026-11-18T10:00', 3);
      const s = JSON.parse(readFileSync(file, 'utf8'))[0];
      check(s.next === nine(19) && s.missed === nine(17), `after two: ${JSON.stringify(s)}`);
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await boardRows(shop);
      const line = await shop.page.locator('.project-schedule').innerText();
      check(line.includes(S.missed.split('{at}')[0].trim()), `the board does not say which was missed: ${line}`);
      await shop.shot(join(out, 'missed-board.png'));
    } finally { await shop.close(); }
  },

  /** Furnishing: pick a wall, curtains and a rug; they stay after a restart; the study keeps its own. */
  async furnish(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    let shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.openSettings('furnish');
      for (const [part, choice] of [['wall', 'sage'], ['curtain', 'blue'], ['rug', 'green']]) {
        await shop.page.locator('.settings .swatches').nth(['wall', 'curtain', 'rug'].indexOf(part)).locator(`button.swatch[data-choice="${choice}"]`).click();
        await sleep(300);
      }
      await shop.shot(join(out, 'furnish-settings.png'));
      // The room is what is being chosen for: the card stands beside the rug, with no empty paper under the swatches.
      const seen = await shop.page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect();
        const canvas = box(document.querySelector('canvas'));
        const body = document.querySelector('.settings .settings-body');
        return { cardLeft: box(document.querySelector('.settings')).left, rugRight: canvas.left + (189 / 320) * canvas.width, spare: box(body).bottom - box(body.lastElementChild).bottom };
      });
      // Some room is needed: the ring round the chosen swatch reaches past the button and the body clips it.
      check(seen.spare >= 6 && seen.spare <= 16, `paper under the swatches: ${JSON.stringify(seen)}`);
      check(seen.cardLeft >= seen.rugRight, `the card covers the rug: ${JSON.stringify(seen)}`);
      await shop.page.keyboard.press('Escape');
      await sleep(600);
      await shop.shot(join(out, 'furnish-cafe.png'));
      await shop.close();
      shop = await launch({ lang, home, speed: SPEED });
      const saved = JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).furnish;
      check(saved.cafe.wall === 'sage' && saved.cafe.curtain === 'blue' && saved.cafe.rug === 'green', `not saved: ${JSON.stringify(saved)}`);
      check(saved.study.wall === 'default', 'the study changed too');
      await shop.shot(join(out, 'furnish-after-restart.png'));
    } finally { await shop.close(); }
  },

  /** The study at home: same work, its own furniture and lines. */
  /**
   * The three new shops (road-to-1.4.md D2): gone into from the street without moving the home shop, each with its own
   * person, who takes a commission round the room's places while the home crew stays home. By day, by night and in a
   * small window; back home through the cafe's front, and the app opens at home again. All on one page: going in builds
   * the room in place (D2, second half), and while it works the door to another room stays shut.
   */
  async shops(lang, out) {
    const WHO = { print: 'aqian', studio: 'xiaozhe', workshop: 'xiaoding' };
    // A kind of work each shop does itself (road-to-1.4.md D3), so the order is played in the shop it is placed in.
    const KIND = { print: 'document', studio: 'chart', workshop: 'page' };
    const HOME_CREW = ['xiaoju', 'laoshi', 'qingdai', 'xiaodou', 'cat'];
    const room = (page) => page.evaluate(() => window.lamplightDebug.scene.room);
    const visit = async (page, id) => {
      await page.evaluate((i) => window.lamplightDebug.street.onFront(i, true), id);
      for (const end = Date.now() + 15_000; Date.now() < end; await sleep(300)) {
        if (await room(page).catch(() => null) === id && await page.locator('.toolbar').count()) break;
      }
      await sleep(2500);
      check(await page.evaluate(() => window.samePage === true), `going into the ${id} reloaded the page`);
    };
    // Marks the page, and the home shop's room, to see later that neither was made again.
    const mark = (page) => page.evaluate(() => { window.samePage = true; window.homeRoom = window.lamplightDebug.scene; });
    for (const size of [undefined, [640, 360]]) {
      const small = size ? '-640' : '';
      const home = freshHome({ 'settings.json': onboarded(lang) });
      // Each round is held halfway until the scenario has been home and back: a quick round would otherwise be over first.
      const hold = join(home.home, 'hold');
      const shop = await launch({ lang, home, speed: SPEED, scenario: 'hold', simEnv: { SIM_HOLD: hold }, ...(size ? { size } : {}) });
      const { page } = shop;
      try {
        await sleep(2500);
        await mark(page);
        for (const [id, person] of Object.entries(WHO)) {
          await visit(page, id);
          check(await room(page) === id, `${id}: did not go in`);
          check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).scene === 'cafe', `${id}: going in moved the home shop`);
          const who = () => page.evaluate((ids) => Object.fromEntries(ids.map((a) => [a, window.lamplightDebug.scene.anchorOf(a)])), ['adeng', person, ...HOME_CREW]);
          const first = await who();
          // Adeng only comes in with an order (D3).
          check(first[person] !== null && first.adeng === null, `${id}: ${person} is not there, or Adeng is: ${JSON.stringify(first)}`);
          check(HOME_CREW.every((a) => first[a] === null), `${id}: someone from home is here: ${JSON.stringify(first)}`);
          check(await page.evaluate((a) => window.lamplightDebug.scene.textures.exists(a), person), `${id}: ${person} has no picture`);
          if (size) {
            await shop.shot(join(out, `shops-${id}${small}.png`));
            continue;
          }
          for (const period of ['day', 'night']) {
            await page.evaluate((x) => window.lamplightDebug.scene.setPeriod(x, true), period);
            await sleep(600);
            await shop.shot(join(out, `shops-${id}-${period}.png`));
          }
          await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
          const places = new Set();
          let homeSeen = '';
          const starts = logged(home, 'run start').length;
          writeFileSync(hold, '');
          await shop.order({ template: KIND[id], want: W[lang][KIND[id]] });
          await shop.submit();
          check(await waitForLog(home, 'run start', starts + 1, 10_000), `${id}: the commission did not start`);
          // Where the person goes over the whole round, looked at in the page: the scenario steps out for part of it.
          await page.evaluate((a) => {
            window.workRoom = window.lamplightDebug.scene;
            window.places = new Set();
            window.placeTimer = setInterval(() => { const at = window.workRoom.anchorOf(a); if (at) window.places.add(at); }, 100);
          }, person);
          // While this room works, home is a door away (D3); back again, it is the same room, still at work.
          await visit(page, 'cafe');
          check(await room(page) === 'cafe', `${id}: could not go home while the work went on`);
          check(await page.evaluate((r) => Boolean(window.lamplightDebug.rooms.get(r)), id), `${id}: the room was taken down while it worked`);
          await visit(page, id);
          check(await page.evaluate(() => window.lamplightDebug.scene === window.workRoom), `${id}: the room was built again`);
          rmSync(hold, { force: true });
          const done = await shop.workUntilDone({
            onTick: async () => {
              const now = await who();
              if (now[person]) places.add(now[person]);
              const stray = HOME_CREW.find((a) => now[a] !== null);
              if (stray) homeSeen = stray;
            },
          });
          check(done.ok, `${id}: the commission did not finish: ${JSON.stringify(done).slice(0, 300)}`);
          for (const at of await page.evaluate(() => { clearInterval(window.placeTimer); return [...window.places]; })) places.add(at);
          check(places.size >= 2, `${id}: ${person} only went to ${[...places]}`);
          check(!homeSeen, `${id}: ${homeSeen} turned up from home`);
          await shop.shot(join(out, `shops-${id}-done.png`));
          const parcels = await page.locator('.parcel .card-title').allInnerTexts();
          check(parcels.every((t) => t.includes(locale(lang).actors[person])), `${id}: a parcel names someone not here: ${parcels}`);
          await page.keyboard.press('Escape');
          await sleep(500);
          // Every place in the room, walked to in the app, once the stage has played out what the work left: in a fast run
          // every event of the round lands on the one person, so they have a queue of moves to finish first.
          const drained = Date.now();
          const left = () => page.evaluate((a) => { const d = window.lamplightDebug.stage.director; return (d.queues.get(a)?.length ?? 0) + (d.current.has(a) ? 1 : 0); }, person);
          for (const end = Date.now() + 120_000; (await left()) > 0 && Date.now() < end;) await sleep(500);
          console.log(`  ${id}: ${person} played out the round ${Math.round((Date.now() - drained) / 1000)} s after it ended`);
          await sleep(1000);
          for (const spot of ['board', 'shelf', 'table', 'corner', 'counter']) {
            // Idle wandering may send them elsewhere on the way: a few tries.
            let at = null;
            for (let k = 0; k < 3 && at !== spot; k++) at = await page.evaluate(async ([a, s]) => { await window.lamplightDebug.scene.walkTo(a, s); return window.lamplightDebug.scene.anchorOf(a); }, [person, spot]);
            check(at === spot, `${id}: ${person} did not get to the ${spot} (${at})`);
          }
        }
        await visit(page, 'cafe');
        check(await room(page) === 'cafe', 'did not get back home');
        check(await page.evaluate(() => window.lamplightDebug.scene === window.homeRoom), 'the home shop was built again');
        const kept = await page.evaluate(() => Object.keys(window.lamplightDebug.scene.game.scene.keys));
        check(['print', 'studio', 'workshop'].every((r) => !kept.includes(r)), `rooms left behind are still there: ${kept}`);
        const back = await page.evaluate(() => ['xiaoju', 'laoshi', 'qingdai'].map((a) => window.lamplightDebug.scene.anchorOf(a)));
        check(back.every((a) => a !== null), `the home crew is not home: ${back}`);
      } finally { await shop.close(); }
      if (size) continue;
      // Closed while in another shop: it opens at home again.
      let again = await launch({ lang, home, speed: SPEED });
      try {
        await sleep(2500);
        await mark(again.page);
        await visit(again.page, 'studio');
        check(await room(again.page) === 'studio', 'did not go into the studio');
      } finally { await again.close(); }
      again = await launch({ lang, home, speed: SPEED });
      try {
        await sleep(2500);
        check(await room(again.page) === 'cafe', 'the app did not open at home after a visit');
      } finally { await again.close(); }
    }
  },

  /**
   * The old shop moves into the town (road-to-1.4.md D7): a 1.3 shop opens onto the street and the four carry it in;
   * back inside, all it had gathered settles into place and every work is on the shelf. Opened again, it stays put.
   * Another 1.3 shop cuts the move short with a click, and the click does nothing else.
   */
  async movetown(lang, out) {
    const L = locale(lang);
    const ids = ['painting', 'plant', 'lights', 'fruit'];
    const works = Array.from({ length: 2 }, (_, i) => ({ id: `c${1760000000000 + i * 86400000}`, title: `work ${i + 1}`, date: '2025-10-09', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', template: 'page' } }));
    const memory = { commissions: works, stuckNotes: [], greeted: works[1].id, shop: { done: 5, told: [], grown: ids.map((id) => ({ id, date: '2026-10-20' })), met: [] } };
    const seed = () => freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory), 'data-version.json': JSON.stringify({ data: 4 }) });
    const saved = (home) => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const look = (page) => page.evaluate((ids) => {
      const d = window.lamplightDebug;
      return { out: d.street.sys.isActive() && d.street.sys.isVisible(), shown: ids.filter((id) => d.scene.growth.shows(id)), note: document.querySelector('.street-note:not([hidden])')?.textContent ?? '' };
    }, ids);
    const until = async (page, test, ms) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(250)) if (test(await look(page))) return true;
      return false;
    };

    // Watched to the end.
    const home = seed();
    let shop = await launch({ lang, home, speed: SPEED, movetown: true });
    try {
      check(await until(shop.page, (s) => s.out, 15_000), 'the shop did not go out onto the street to move');
      await sleep(3000);
      const moving = await look(shop.page);
      check(moving.note === L.ui.town.moving, `the move does not say what is going on: "${moving.note}"`);
      check(moving.shown.length === 0, `things already stand in the shop before it has moved: ${moving.shown}`);
      await shop.shot(join(out, 'movetown-street.png'));
      check(await until(shop.page, (s) => !s.out, 20_000), 'the move never finished');
      await sleep(2500);
      check((await look(shop.page)).shown.length === ids.length, `not everything it had gathered is back: ${(await look(shop.page)).shown}`);
      await shop.shot(join(out, 'movetown-inside.png'));
      const after = saved(home);
      check(after.shop.told.includes('town-move'), 'the move was not written down');
      // Opened on a festival, its first day is written down too; that is not the move's.
      const { holidays: _, ...town } = after.shop.town;
      check(JSON.stringify(town) === JSON.stringify({ shops: {}, street: [], stories: {} }), `the town is not the right shape: ${JSON.stringify(after.shop.town)}`);
      check(JSON.stringify(after.shop.grown.map((g) => g.id)) === JSON.stringify(ids) && after.shop.done === 5, 'what the shop had gathered changed');
      check(readdirSync(join(home.data, 'backup')).some((d) => d.endsWith('-v4')), 'no copy of the 1.3 data');
      await shop.page.locator('.toolbar button.tool-btn').nth(2).click();
      await shop.page.waitForSelector('.shelf-card');
      check(await shop.page.locator('.shelf-card li.work').count() === works.length, 'works are missing from the shelf');
      await shop.page.keyboard.press('Escape');
    } finally { await shop.close(); }
    shop = await launch({ lang, home, speed: SPEED, movetown: true });
    try {
      check(!(await until(shop.page, (s) => s.out, 8000)), 'the shop moved a second time');
      check((await look(shop.page)).shown.length === ids.length, 'the things are not in the shop the next time');
    } finally { await shop.close(); }

    // Cut short with a click.
    const other = seed();
    shop = await launch({ lang, home: other, speed: SPEED, movetown: true });
    try {
      check(await until(shop.page, (s) => s.out, 15_000), 'the second shop did not go out to move');
      await sleep(1000);
      await shop.page.mouse.click(300, 220);
      check(await until(shop.page, (s) => !s.out, 2000), 'a click did not cut the move short');
      await sleep(500);
      { const solid = await shop.page.evaluate((ids) => ids.filter((id) => window.lamplightDebug.scene.growth.pieces.get(id)?.alpha === 1), ids); check(solid.length === ids.length, `cut short, the things are not all in place at once: ${solid}`); }
      check(await shop.page.locator('.backdrop').count() === 0, 'the click that cut the move short also opened something');
      check(saved(other).shop.told.includes('town-move'), 'the move cut short was not written down');
      await shop.shot(join(out, 'movetown-skipped.png'));
    } finally { await shop.close(); }
  },

  /**
   * The bakery opens (plan-1.6.md F1): gone into from the street like the other shops, Auntie Gui is there and nobody from
   * home. A menu handed in there is made there: an A4 picture with every dish and price as given and a blank where one was
   * not, and a PDF to print. Then a recipe, as a Word document. Each names her on the parcel.
   */
  /**
   * Suggestions on the commission slip (plan-1.7.md G5): opened in winter and at Mid-Autumn, the "Try" row has three
   * that fit the day, the festival's first; a click fills the slip, and the commission goes in with those words.
   */
  async hints(lang, out) {
    const L = locale(lang);
    const tries = L.ui.tries;
    // An ordinary winter day, and Mid-Autumn 2027 (15 September).
    const DAYS = [['winter', new Date(2027, 0, 20, 10), [], tries.seasons.winter], ['mid_autumn', new Date(2027, 8, 15, 10), tries.holidays.mid_autumn, tries.seasons.autumn]];
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    let installed = false;
    try {
      await sleep(2500);
      for (const [name, time, festival, season] of DAYS) {
        if (installed) await page.clock.setSystemTime(time);
        else await page.clock.install({ time });
        installed = true;
        await page.reload();
        await page.waitForSelector('.toolbar');
        await sleep(2000);
        await shop.hotspot(L.ui.access.hotspotCounter);
        await page.waitForSelector('form.commission .try-row');
        const shown = await page.locator('form.commission .try-chip').allInnerTexts();
        check(shown.length === 3, `${name}: ${shown.length} suggestions`);
        check(new Set(shown).size === 3, `${name}: the same suggestion twice: ${shown.join(' / ')}`);
        const expected = festival.length ? [festival, festival, season] : [season, season, season];
        shown.forEach((t, i) => check(expected[i].includes(t), `${name}: "${t}" is not one for the ${i < festival.length ? 'festival' : 'season'}`));
        await shop.shot(join(out, `hints-${name}.png`));
        await page.locator('form.commission .try-chip').nth(0).click();
        const want = await page.locator('form.commission textarea').first().inputValue();
        check(!(await page.locator('form.commission .template-chip.on').count()), `${name}: a sticker is still picked after the suggestion`);
        check(want === shown[0], `${name}: the slip says "${want}", not "${shown[0]}"`);
        await shop.shot(join(out, `hints-${name}-filled.png`));
        if (name === 'winter') {
          await shop.submit();
          await page.waitForSelector('.result-card', { timeout: 120_000 });
          const work = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1);
          check(work?.form?.want === shown[0], `the commission went in as "${work?.form?.want}"`);
          await page.keyboard.press('Escape');
          await sleep(1000);
        } else {
          await page.keyboard.press('Escape');
        }
      }
    } finally { await shop.close(); }
  },

  /**
   * More weather (plan-1.7.md G4): the shop opened on a foggy, a windy and a stormy day. Wick greets each, the street
   * shows it, and Auntie Olive has a word for it in the bakery.
   */
  async skies(lang, out) {
    const L = locale(lang);
    const read = (file) => parseYaml(readFileSync(join(ROOT, lang === 'en' ? `lines/en/${file}.yaml` : `lines/${file}.yaml`), 'utf8'));
    const cafe = read('cafe');
    const bakery = read('bakery');
    // Days that roll each kind (weatherOn), clear of festivals, birthdays and solar terms. Fog at dawn, when it is thickest, and the bakery is just open.
    const DAYS = { fog: [2027, 3, 13, 7], wind: [2027, 0, 8, 10], storm: [2027, 6, 3, 14] };
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const saying = (who, bubbles, timeout = 20_000) => page.waitForFunction(([who, all]) => all.find((b) => window.lamplightDebug.scene.isSaying(who, b)) ?? null, [who, bubbles], { timeout })
      .then((h) => h.jsonValue(), () => null);
    const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
    const goInto = async (id) => {
      await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), id);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== id; await sleep(300));
      check(await room() === id, `did not go into the ${id}: ${await room()}`);
    };
    let installed = false;
    try {
      await sleep(2500);
      // Today's crusts for the ducks are given already: until they are, that is what she says as you come in (plan-2.0.md J35).
      await page.evaluate(() => window.lamplight.takeCrusts());
      for (const [sky, [y, m, d, h]] of Object.entries(DAYS)) {
        const time = new Date(y, m, d, h);
        if (installed) await page.clock.setSystemTime(time);
        else await page.clock.install({ time });
        installed = true;
        await page.reload();
        await page.waitForSelector('.toolbar');
        await sleep(1500);
        const outside = await page.evaluate(() => window.lamplightDebug.scene.outside().sky);
        check(outside === sky, `${y}-${m + 1}-${d} is ${outside}, not ${sky}`);
        const open = cafe.app_open.find((l) => l.when === `sky_${sky}`).bubbles;
        check(await saying('adeng', open) !== null, `Wick did not greet the ${sky}`);
        await shop.shot(join(out, `skies-${sky}-shop.png`));
        await sleep(3000);
        await streetButton();
        await sleep(1500);
        await shop.shot(join(out, `skies-${sky}-street.png`));
        await goInto('bakery');
        const greet = bakery.shop_in.find((l) => l.when === `sky_${sky}`).bubbles;
        check(await saying('guiyi', greet) !== null, `Auntie Olive said nothing of the ${sky}`);
        await shop.shot(join(out, `skies-${sky}-bakery.png`));
        await sleep(2500);
        await streetButton();
        await sleep(900);
        await goInto('cafe');
      }
    } finally { await shop.close(); }
  },

  /**
   * The days of the year (plan-1.7.md G3), the shop opened on each: Wick names the winter solstice, Clem wishes Wick a
   * happy birthday and he answers, Wick mentions Auntie Olive's and she says so in the bakery, and a year to the day
   * after the first work there is a cake on the big table and a word from each, gone the day after.
   */
  async shopdays(lang, out) {
    const L = locale(lang);
    const read = (file) => parseYaml(readFileSync(join(ROOT, lang === 'en' ? `lines/en/${file}.yaml` : `lines/${file}.yaml`), 'utf8'));
    const cafe = read('cafe');
    const bakery = read('bakery');
    const hko = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/hko-calendar.json'), 'utf8'));
    const made = new Date(2026, 5, 10, 12).getTime();
    const work = { id: `c${made}`, title: 'A page', date: '2026-06-10', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', demo: true } };
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify({ commissions: [work], stuckNotes: [], greeted: work.id, shop: { done: 1, told: [], grown: [], met: [] } }) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const saying = (who, bubbles, timeout = 20_000) => page.waitForFunction(([who, all]) => all.find((b) => window.lamplightDebug.scene.isSaying(who, b)) ?? null, [who, bubbles], { timeout })
      .then((h) => h.jsonValue(), () => null);
    const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
    const goInto = async (id) => {
      await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), id);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== id; await sleep(300));
      check(await room() === id, `did not go into the ${id}: ${await room()}`);
    };
    let installed = false;
    const openOn = async (y, m, d) => {
      const time = new Date(y, m, d, 10);
      if (installed) await page.clock.setSystemTime(time);
      else await page.clock.install({ time });
      installed = true;
      await page.reload();
      await page.waitForSelector('.toolbar');
    };
    try {
      await sleep(2500);

      const [sm, sd] = hko.years['2026'].terms['Winter Solstice'];
      await openOn(2026, sm, sd);
      const solstice = cafe.solar_term.find((l) => l.when === 'term_winter_solstice').bubbles;
      check(await saying('adeng', solstice) !== null, 'Wick said nothing about the winter solstice');
      await shop.shot(join(out, 'days-solstice.png'));

      await openOn(2027, 2, 12);
      const wick = cafe.birthday.find((l) => l.when === 'birthday_adeng');
      check(await saying(wick.speaker, wick.bubbles) !== null, `${wick.speaker} did not wish Wick a happy birthday`);
      await shop.shot(join(out, 'days-birthday-adeng.png'));
      check(await saying('adeng', wick.reply.bubbles) !== null, 'Wick did not answer');

      await openOn(2027, 4, 18);
      const olive = cafe.birthday.find((l) => l.when === 'birthday_guiyi');
      check(await saying('adeng', olive.bubbles) !== null, "Wick did not mention Auntie Olive's birthday");
      await sleep(4000);
      await goInto('bakery');
      check(await saying('guiyi', bakery.shop_in.find((l) => l.when === 'birthday_guiyi').bubbles) !== null, 'Auntie Olive said nothing of her birthday');
      await shop.shot(join(out, 'days-birthday-guiyi.png'));
      await sleep(2500);
      await streetButton();
      await sleep(900);
      await goInto('cafe');

      await openOn(2027, 5, 10);
      await page.waitForFunction(() => window.lamplightDebug.scene.cakeOut(), null, { timeout: 10_000 });
      const clem = cafe.anniversary.find((l) => l.speaker === 'xiaoju').bubbles;
      check(await saying('xiaoju', clem, 60_000) !== null, 'nobody had a word about the cake');
      await shop.shot(join(out, 'days-anniversary.png'));

      await openOn(2027, 5, 11);
      await sleep(2000);
      check(!(await page.evaluate(() => window.lamplightDebug.scene.cakeOut())), 'the cake is still out the day after');
    } finally { await shop.close(); }
  },

  /**
   * The shop through the seasons (plan-1.7.md G2), in a shop past a hundred works: winter greens in six beds with two
   * under straw, a colour of the season picked in its season and someone saying so, the bakery's menu for each season,
   * and the keepers of the three older shops saying a word as you walk in.
   */
  async shopseasons(lang, out) {
    const L = locale(lang);
    const memory = { commissions: [], stuckNotes: [], greeted: 'c1', shop: { done: 100, told: [], grown: COUNTED_PIECES.map(([id]) => ({ id, date: '2026-10-20' })) } };
    const remarks = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/cafe.yaml' : 'lines/cafe.yaml'), 'utf8')).furnish_in_season;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory) }), size: 'large', debug: true });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const season = (name) => page.evaluate((name) => {
      const { scene } = window.lamplightDebug;
      scene.setWeather('clear', null, false);
      scene.setSeason(name);
      scene.setPeriod('day', true);
    }, name);
    const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
    const goInto = async (id) => {
      await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), id);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== id; await sleep(300));
      check(await room() === id, `did not go into the ${id}: ${await room()}`);
    };
    try {
      await page.waitForFunction(() => window.lamplightDebug?.scene?.growth?.shows('plaque'));
      await sleep(1500);

      await season('winter');
      const beds = await page.evaluate(() => window.lamplightDebug.scene.garden.beds);
      check(beds.filter((b) => b === 'winter').length === 6 && beds.filter((b) => b === 'rest').length === 2, `the beds in winter: ${beds}`);
      await shop.hotspot(L.ui.access.hotspotGarden);
      await sleep(1200);
      await shop.shot(join(out, 'shopseasons-garden-winter.png'));
      await shop.hotspot(L.ui.access.hotspotShop);
      await sleep(1200);

      await season('spring');
      await shop.openSettings('furnish');
      await page.locator('.settings .swatches').nth(0).locator('button.swatch[data-choice="peach"]').click();
      const spring = remarks.find((l) => l.when === 'season_spring');
      const said = await page.waitForFunction(([who, text]) => window.lamplightDebug.scene.isSaying(who, text), [spring.speaker, spring.bubbles[0]], { timeout: 8000 })
        .then(() => true, () => false);
      check(said, 'nobody said anything about the peach wall in spring');
      await shop.shot(join(out, 'shopseasons-peach.png'));
      await page.keyboard.press('Escape');
      await sleep(600);

      await goInto('bakery');
      for (const [i, name] of ['spring', 'summer', 'autumn', 'winter'].entries()) {
        await season(name);
        await sleep(300);
        const frame = await page.evaluate(() => {
          const m = window.lamplightDebug.scene.menu;
          return m?.visible ? `${m.texture.key}:${m.frame.name}` : null;
        });
        check(frame === `bakery-board:${i}`, `the bakery's menu in ${name} is ${frame}`);
        await shop.shot(join(out, `shopseasons-bakery-${name}.png`));
      }

      for (const [id, keeper] of [['print', 'aqian'], ['studio', 'xiaozhe'], ['workshop', 'xiaoding']]) {
        await streetButton();
        await sleep(900);
        await goInto(id);
        check(await greeted(page, lang, id, keeper) !== null, `${keeper} said nothing walking into the ${id}`);
        await shop.shot(join(out, `shopseasons-${id}-hello.png`));
        await sleep(2500);
      }
    } finally { await shop.close(); }
  },

  /**
   * The six festivals (plan-1.7.md G1), the shop opened on a day of each: Wick greets with the festival's words, the
   * street has something up at every door and a piece in the lot where the cart stands, and Auntie Olive has a word
   * for it as you walk into the bakery.
   */
  async holidays(lang, out) {
    const L = locale(lang);
    const read = (file) => parseYaml(readFileSync(join(ROOT, lang === 'en' ? `lines/en/${file}.yaml` : `lines/${file}.yaml`), 'utf8'));
    const cafe = read('cafe').app_open;
    const bakery = read('bakery').shop_in;
    // Christmas Day is snowy and the Mid-Autumn week has falling leaves: the festival's words come first all the same.
    const DAYS = { halloween: [2026, 9, 31], christmas: [2026, 11, 25], new_year: [2027, 1, 6], lantern: [2027, 1, 20], dragon_boat: [2026, 5, 19], mid_autumn: [2026, 8, 25] };
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const saying = (who, bubbles) => page.waitForFunction(([who, all]) => all.find((b) => window.lamplightDebug.scene.isSaying(who, b)) ?? null, [who, bubbles], { timeout: 12_000 })
      .then((h) => h.jsonValue(), () => null);
    const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    try {
      await sleep(2500);
      let installed = false;
      for (const [holiday, [y, m, d]] of Object.entries(DAYS)) {
        const time = new Date(y, m, d, 10);
        if (installed) await page.clock.setSystemTime(time);
        else await page.clock.install({ time });
        installed = true;
        await page.reload();
        await page.waitForSelector('.toolbar');
        // Everything said from here on, to show what was said instead if the festival's words are not.
        await page.evaluate(() => {
          window.__heard = [];
          setInterval(() => {
            for (const [who, { text }] of window.lamplightDebug.scene.speech) if (text && window.__heard.at(-1) !== `${who}: ${text}`) window.__heard.push(`${who}: ${text}`);
          }, 100);
        });
        const words = cafe.filter((l) => l.when === `holiday_${holiday}`).map((l) => l.bubbles[1]);
        check(words.length === 3, `${holiday} has ${words.length} greetings`);
        const said = await saying('adeng', words);
        check(said !== null, `Wick did not greet ${holiday} with its words; heard ${JSON.stringify(await page.evaluate(() => window.__heard))}`);
        check(await page.evaluate(() => window.lamplightDebug.scene.outside().holiday) === holiday, `the shop does not know it is ${holiday}`);
        await shop.shot(join(out, `holidays-${holiday}-open.png`));

        await streetButton();
        await sleep(900);
        const up = await page.evaluate((h) => {
          const s = window.lamplightDebug.street;
          const shown = s.decor.parts.filter((p) => p.part.id === h && p.image.visible);
          return { doors: shown.filter((p) => !p.part.lot).length, lot: shown.filter((p) => p.part.lot).length, cart: s.growth.shows('stall') };
        }, holiday);
        check(up.doors > 0 && up.lot > 0 && !up.cart, `the street at ${holiday}: ${JSON.stringify(up)}`);
        await page.evaluate(() => { window.lamplightDebug.street.cameras.main.scrollX = 0; });
        await sleep(200);
        await shop.shot(join(out, `holidays-${holiday}-doors.png`));
        await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.lot.x + town.lot.w / 2 - 200);
        await sleep(200);
        await shop.shot(join(out, `holidays-${holiday}-lot.png`));

        await page.evaluate(() => window.lamplightDebug.street.onFront('bakery', true));
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'bakery'; await sleep(300));
        const hers = bakery.filter((l) => l.when === `holiday_${holiday}`).flatMap((l) => l.bubbles);
        check(await saying('guiyi', hers) !== null, `Auntie Olive said nothing for ${holiday} in the bakery`);
        await shop.shot(join(out, `holidays-${holiday}-bakery.png`));
        await sleep(2500);
        await streetButton();
        await sleep(900);
        // Enter goes into the front in the middle of the view, which at this end of the street is the study.
        await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
        check(await room() === 'cafe', `did not get home after ${holiday}: ${await room()}`);
      }
    } finally { await shop.close(); }
  },

  async bakery(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const here = () => page.evaluate((ids) => Object.fromEntries(ids.map((a) => [a, window.lamplightDebug.scene.anchorOf(a)])), ['adeng', 'guiyi', 'xiaoju', 'laoshi']);
    try {
      await sleep(2500);
      // Today's crusts for the ducks are given already: on a plain day those are her word as you come in (plan-2.0.md J35).
      await page.evaluate(() => window.lamplight.takeCrusts());
      await page.reload();
      await page.waitForSelector('.toolbar');
      await sleep(1500);
      await page.evaluate(() => window.lamplightDebug.street.onFront('bakery', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'bakery'; await sleep(300));
      // The keeper says a word as you walk in (plan-1.6.md F5).
      const hello = await greeted(page, lang, 'bakery', 'guiyi');
      check(hello !== null, 'guiyi said nothing from shop_in walking into the bakery');
      await shop.shot(join(out, 'bakery-hello.png'));
      await sleep(2500);
      check(await room() === 'bakery', `did not go into the bakery: ${await room()}`);
      const first = await here();
      check(first.guiyi !== null && first.adeng === null && first.xiaoju === null && first.laoshi === null, `who is in the bakery: ${JSON.stringify(first)}`);
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('guiyi')), 'Auntie Gui has no picture');
      await shop.shot(join(out, 'bakery-in.png'));

      await shop.order({ template: 'menu', want: W[lang].menu });
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the menu did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      check(await room() === 'bakery', `the menu was not made in the bakery: ${await room()}`);
      const dir = latestCommission(home);
      check(JSON.stringify(pngSize(join(dir, F.menuPng))) === JSON.stringify([794, 1123]), `${F.menuPng} is ${JSON.stringify(pngSize(join(dir, F.menuPng)))}, not A4`);
      check(readFileSync(join(dir, F.menuPdf)).subarray(0, 5).toString() === '%PDF-', 'the menu has no PDF beside it');
      const html = readFileSync(join(dir, F.menuPage), 'utf8');
      const dish = lang === 'zh-CN' ? ['葱油饼', '8'] : ['Scallion pancake', '8'];
      check(html.includes(`<span>${dish[0]}</span><b>${dish[1]}</b>`), `a dish or its price is not on the menu as given: ${html.slice(-600)}`);
      check(html.includes(lang === 'zh-CN' ? '[价格]' : '[price]'), 'the dish without a price has no blank');
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const parcels = await page.locator('.parcel .card-title').allInnerTexts();
      check(parcels.length > 0 && parcels.every((t) => t.includes(L.actors.guiyi)), `the parcel does not name Auntie Gui: ${parcels}`);
      await sleep(400);
      await shop.shot(join(out, 'bakery-menu-done.png'));
      copyFileSync(join(dir, F.menuPng), join(out, 'bakery-menu-made.png'));
      await page.keyboard.press('Escape');
      await sleep(500);

      await shop.order({ template: 'recipe', want: W[lang].recipe });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the recipe did not finish');
      const recipe = join(latestCommission(home), F.recipe);
      check(existsSync(recipe) && readFileSync(recipe).subarray(0, 2).toString() === 'PK', `${F.recipe} is not a Word document`);
      await sleep(400);
      await shop.shot(join(out, 'bakery-recipe-done.png'));
    } finally { await shop.close(); }
  },

  /**
   * The post office opens (plan-1.6.md F2): gone into from the street, Axin is there and nobody from home, and the
   * postcards the shop opened before hang on the cork board, newest first; a click on one opens its visit again. A card
   * handed in there is made there: a postcard-sized picture with the words as given and a PDF to print. Then a newsletter,
   * as a Word document with a PDF beside it. Each names him on the parcel.
   */
  async post(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const card = (name, home, done) => ({
      postcard: 'lamplight-nook', version: 1, name, home,
      furnish: { cafe: { wall: 'default', curtain: 'default', rug: 'default' }, study: { wall: 'default', curtain: 'default', rug: 'default' } },
      grown: ['painting', 'plant'], done,
      shops: { print: 0, studio: 0, workshop: 0, bakery: 0, post: 0 },
      stories: { mechanic: 0, granny: 0, student: 0 },
    });
    const friends = lang === 'en' ? ['Mira', 'Bo'] : ['阿梅', '小波'];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'postcards.json': JSON.stringify({ version: 1, cards: [card(friends[0], 'study', 24), card(friends[1], 'cafe', 6)] }),
    });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const here = () => page.evaluate((ids) => Object.fromEntries(ids.map((a) => [a, window.lamplightDebug.scene.anchorOf(a)])), ['adeng', 'axin', 'xiaoju', 'laoshi']);
    const pinned = () => page.evaluate(() => window.lamplightDebug.scene.hotspots().filter((h) => /^wall-/.test(h.id)).map((h) => h.id));
    try {
      await sleep(2500);
      await page.evaluate(() => window.lamplightDebug.street.onFront('post', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'post'; await sleep(300));
      // The keeper says a word as you walk in (plan-1.6.md F5).
      const hello = await greeted(page, lang, 'post', 'axin');
      check(hello !== null, 'axin said nothing from shop_in walking into the post office');
      await shop.shot(join(out, 'post-hello.png'));
      await sleep(2500);
      check(await room() === 'post', `did not go into the post office: ${await room()}`);
      const first = await here();
      check(first.axin !== null && first.adeng === null && first.xiaoju === null && first.laoshi === null, `who is in the post office: ${JSON.stringify(first)}`);
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('axin')), 'Axin has no picture');
      check(JSON.stringify(await pinned()) === JSON.stringify(['wall-0', 'wall-1']), `the cork board holds ${JSON.stringify(await pinned())}`);
      await page.evaluate(() => window.lamplightDebug.scene.highlight('wall-0'));
      await sleep(300);
      const label = await page.locator('#labels .label.zone').allInnerTexts();
      check(label.some((t) => t.includes(friends[0])), `pointing at the newest card does not name ${friends[0]}: ${label}`);
      await shop.shot(join(out, 'post-in.png'));
      await page.evaluate(() => window.lamplightDebug.scene.highlight(null));

      const opened = shop.app.waitForEvent('window');
      await page.evaluate(() => window.lamplightDebug.scene.activate('wall-0'));
      const visit = await opened;
      await visit.waitForSelector('.postcard .postcard-enter');
      check((await visit.locator('.postcard-from').innerText()).includes(friends[0]), 'the kept postcard does not open the friend who sent it');
      await sleep(800);
      await visit.screenshot({ path: join(out, 'post-wall-visit.png') });
      await visit.close();
      await sleep(500);

      await shop.order({ template: 'card', want: W[lang].card });
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the card did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      check(await room() === 'post', `the card was not made in the post office: ${await room()}`);
      const dir = latestCommission(home);
      check(JSON.stringify(pngSize(join(dir, F.cardPng))) === JSON.stringify([1748, 1240]), `${F.cardPng} is ${JSON.stringify(pngSize(join(dir, F.cardPng)))}, not a postcard`);
      check(readFileSync(join(dir, F.cardPdf)).subarray(0, 5).toString() === '%PDF-', 'the card has no PDF beside it');
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const parcels = await page.locator('.parcel .card-title').allInnerTexts();
      check(parcels.length > 0 && parcels.every((t) => t.includes(L.actors.axin)), `the parcel does not name Axin: ${parcels}`);
      await sleep(400);
      await shop.shot(join(out, 'post-card-done.png'));
      copyFileSync(join(dir, F.cardPng), join(out, 'post-card-made.png'));
      await page.keyboard.press('Escape');
      await sleep(500);

      await shop.order({ template: 'newsletter', want: W[lang].newsletter });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the newsletter did not finish');
      const issue = latestCommission(home);
      check(readFileSync(join(issue, F.newsletter)).subarray(0, 2).toString() === 'PK', `${F.newsletter} is not a Word document`);
      check(readFileSync(join(issue, F.newsletterPdf)).subarray(0, 5).toString() === '%PDF-', 'the newsletter has no PDF beside it');
      await sleep(400);
      await shop.shot(join(out, 'post-newsletter-done.png'));
    } finally { await shop.close(); }
  },

  /**
   * Revision cards (plan-1.8.md H1): a biology handout handed over at home comes back as cards to print and cut apart
   * and a one-page quiz, both PDFs, every card one line of the handout and each answer behind its question. The result
   * card opens the cards. A stack of them turns up on the bookcase, someone says so, and Lele starts dropping in.
   */
  async flashcards(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const HANDOUT = lang === 'en'
      ? [['Photosynthesis', 'Plants use light to turn carbon dioxide and water into sugar and oxygen.'], ['Chlorophyll', 'The green pigment in leaves that takes in light.'],
        ['Stomata', 'Tiny pores under a leaf that let gases in and out.'], ['Glucose', 'The sugar photosynthesis makes.'],
        ['Light reactions', 'They split water and give off oxygen.'], ['Calvin cycle', 'It fixes carbon dioxide into sugar.'],
        ['Chloroplast', 'The part of the cell where all of it happens.'], ['Limiting factor', 'Light, carbon dioxide or warmth, whichever runs short.'],
        ['Respiration', 'Cells break sugar down again for energy, day and night.']]
      : [['光合作用', '植物用光把二氧化碳和水变成糖和氧气。'], ['叶绿素', '叶子里吸收光的绿色色素。'], ['气孔', '叶子背面进出气体的小孔。'],
        ['葡萄糖', '光合作用做出来的糖。'], ['光反应', '把水分开，放出氧气。'], ['卡尔文循环', '把二氧化碳固定成糖。'],
        ['叶绿体', '这一切发生的地方。'], ['限制因素', '光、二氧化碳、温度，哪样不够就卡在哪样。'], ['呼吸作用', '细胞把糖再分解开取能量，白天黑夜都在做。']];
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const dir0 = join(home.home, 'samples');
    mkdirSync(dir0, { recursive: true });
    const handout = join(dir0, lang === 'en' ? 'handout.txt' : '讲义.txt');
    writeFileSync(handout, HANDOUT.map(([term, meaning]) => `${term}${lang === 'en' ? ': ' : '：'}${meaning}`).join('\n') + '\n', 'utf8');
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'flashcards', want: W[lang].flashcards, files: [handout] });
      check(await page.locator('form.commission .material-tag').count() === 1, 'the handout is not on the slip');
      await shop.shot(join(out, 'flashcards-slip.png'));
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the revision cards did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const dir = latestCommission(home);
      for (const name of [F.flashcardsPdf, F.quizPdf]) check(existsSync(join(dir, name)) && readFileSync(join(dir, name)).subarray(0, 5).toString() === '%PDF-', `${name} is not a PDF`);
      // Every card is a line of the handout, and nothing else: its term on the front, its meaning on the back.
      const cards = readFileSync(join(dir, F.flashcardsPage), 'utf8');
      const fronts = [...cards.matchAll(/class="c q"><b>\d+<\/b><p>([^<]*)</g)].map((m) => m[1]);
      const backs = [...cards.matchAll(/class="c a"><b>\d+<\/b><p>([^<]*)</g)].map((m) => m[1]);
      check(fronts.length === HANDOUT.length && backs.length === HANDOUT.length, `${fronts.length} fronts and ${backs.length} backs for ${HANDOUT.length} lines`);
      for (const [term, meaning] of HANDOUT) {
        check(fronts.some((q) => q.includes(term)), `no card asks about ${term}`);
        check(backs.includes(meaning), `no card answers ${meaning}`);
      }
      // Behind card 1 (front, top left) is its answer at the back's top right: each row's two cards change places.
      const backNumbers = [...cards.matchAll(/class="c a"><b>(\d+)<\/b>/g)].map((m) => Number(m[1]));
      check(JSON.stringify(backNumbers.slice(0, 8)) === JSON.stringify([2, 1, 4, 3, 6, 5, 8, 7]), `the backs run ${backNumbers}`);
      const quiz = readFileSync(join(dir, F.quizPage), 'utf8');
      check((quiz.match(/<li>/g) ?? []).length === 20, 'the quiz is not ten questions and ten answers');
      // The result card opens the cards, with a picture of them.
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.flashcardsPdf), `the result card does not name ${F.flashcardsPdf}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'flashcards-done.png'));
      await page.keyboard.press('Escape');
      await sleep(500);

      const shows = () => page.evaluate(() => window.lamplightDebug.scene.growth.shows('cardstack'));
      for (const end = Date.now() + 15_000; Date.now() < end && !(await shows()); await sleep(300));
      check(await shows(), 'no stack of cards on the bookcase');
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await sleep(600);
      await shop.shot(join(out, 'flashcards-stack.png'));
      let told = false;
      for (let i = 0; i < 6 && !told; i++) {
        await shop.hotspot(L.ui.objects.grown.cardstack);
        told = await page.waitForFunction(([by, line]) => window.lamplightDebug.scene.isSaying(by, line), ['adeng', L.ui.objects.grownMade.cardstack], { timeout: 2500 }).then(() => true, () => false);
      }
      check(told, 'the stack of cards says nothing');

      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate(() => window.lamplightDebug.welcome('pupil'));
      const came = await page.waitForFunction(() => {
        const g = window.lamplightDebug.scene.guest;
        return g?.id === 'pupil' && g.speech;
      }, null, { timeout: 20_000 }).then(() => true, () => false);
      check(came, 'Lele did not come in and say something');
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('pupil')), 'Lele has no picture');
      await shop.shot(join(out, 'flashcards-lele.png'));
    } finally { await shop.close(); }
  },

  /**
   * A family ledger (plan-1.8.md H5): ordered at home, made in the print shop as one Excel workbook, a sheet a month with
   * a drop-down of categories, a summary in formulas and a pie chart, the year with a column chart, and the categories
   * on a sheet of their own. It opens with a click (nothing in it reaches outside) and the card has its picture. The
   * ledger then lies on the print shop's counter, someone at home says so, and Auntie Qin starts dropping in.
   */
  async ledgerbook(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'ledgerbook', want: W[lang].ledgerbook });
      await shop.shot(join(out, 'ledgerbook-slip.png'));
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the family ledger did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const dir = latestCommission(home);
      check(existsSync(join(dir, F.ledgerbook)), `${F.ledgerbook} is not in the commission folder`);
      // Unpacked with the system's own tool: fourteen sheets, a chart on each month and on the year, a list to pick from.
      const book = looksSafe(join(dir, F.ledgerbook), join(home.home, 'unpacked'));
      const count = (re) => book.parts.filter((p) => re.test(p)).length;
      check(count(/^xl\/worksheets\/sheet\d+\.xml$/) === 14, `the ledger has ${count(/^xl\/worksheets\/sheet\d+\.xml$/)} sheets`);
      check(count(/^xl\/charts\/chart\d+\.xml$/) === 13, `the ledger has ${count(/^xl\/charts\/chart\d+\.xml$/)} charts`);
      const part = (name) => readFileSync(join(book.dir, ...name.split('/')), 'utf8');
      const jan = part('xl/worksheets/sheet1.xml');
      check(/<dataValidation type="list"[^>]*sqref="C2:C\d+"/.test(jan), 'January has no list of categories to pick from');
      check(/<f>IF\(H7="","",SUMIF\(\$C\$2:\$C\$500,H7,\$E\$2:\$E\$500\)\)<\/f>/.test(jan.replace(/&quot;/g, '"')), 'January\'s summary does not sum by category');
      check(/<c r="A2"/.test(jan) === false, 'January is not empty: the empty book is the piece');
      check(part('xl/charts/chart1.xml').includes('<c:pieChart>'), 'January has no pie chart');
      check(part('xl/charts/chart13.xml').includes('<c:barChart>'), 'the year has no column chart');
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.ledgerbook), `the result card does not name ${F.ledgerbook}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'ledgerbook-done.png'));
      await page.keyboard.press('Escape');

      // The work was done in the print shop, and the card came up there: the ledger already lies on its counter.
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      check(await room() === 'print', `the ledger was not made in the print shop: ${await room()}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.rooms.get('print')?.scene.growth.shows('print-ledgerbook')), 'no ledger on the print shop\'s counter');
      await shop.shot(join(out, 'ledgerbook-counter.png'));

      // Back home, Adeng says so.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
      check(await room() === 'cafe', `did not go home: ${await room()}`);
      const said = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow.find((l) => l.id === 'grow_print_ledgerbook').bubbles[0];
      const told = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('adeng', line), said, { timeout: 40_000, polling: 200 }).then(() => true, () => false);
      check(told, `nobody said: ${said}`);
      await shop.shot(join(out, 'ledgerbook-told.png'));

      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate(() => window.lamplightDebug.welcome('bookkeeper'));
      const came = await page.waitForFunction(() => {
        const g = window.lamplightDebug.scene.guest;
        return g?.id === 'bookkeeper' && g.speech;
      }, null, { timeout: 20_000 }).then(() => true, () => false);
      check(came, 'Auntie Qin did not come in and say something');
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('bookkeeper')), 'Auntie Qin has no picture');
      await shop.shot(join(out, 'ledgerbook-qin.png'));
    } finally { await shop.close(); }
  },

  /**
   * Handing in without typing (plan-1.8.md H8), with the setting that puts it first: the counter opens on the hand-in
   * card, the slip is a click away and back. A file is handed over from the bag, a letter picked from the sample shelf,
   * Wick's questions answered by clicking, and the slip he writes up signed. Not one key is pressed. The commission is
   * the one the slip would have made from the same words typed in, and it is done like any other.
   */
  async handin(lang, out) {
    const L = locale(lang);
    const H = L.ui.handin;
    const home = freshHome({ 'settings.json': { ...onboarded(lang), handInFirst: true } });
    const bag = mkdtempSync(join(tmpdir(), 'nook-bag-'));
    const note = join(bag, lang === 'en' ? 'parcels.txt' : '快递.txt');
    writeFileSync(note, lang === 'en' ? 'Three parcels, Monday to Wednesday.' : '周一到周三，一共三个快递。');
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const card = page.locator('form.commission .handin');
    const answer = (text) => card.locator('button.handin-answer', { hasText: text }).first();
    try {
      await sleep(1500);
      await page.evaluate(() => { window.keysPressed = 0; document.addEventListener('keydown', () => { window.keysPressed++; }, true); });
      await shop.order({});
      check(await card.isVisible(), 'the counter did not open on the hand-in card');
      check(!(await page.locator('form.commission textarea').first().isVisible()), 'the slip shows beside the hand-in card');
      await shop.shot(join(out, 'handin-bag.png'));

      // The slip is a click away, and the card a click back.
      await card.locator('button.handin-to-slip').click();
      check(await page.locator('form.commission textarea').first().isVisible() && !(await card.isVisible()), 'the slip did not come back');
      await page.locator('form.commission button.handin-open').click();
      check(await card.isVisible(), 'the hand-in card did not come back from the slip');

      // From the bag: a file handed over, without a dialog to type in.
      await shop.pickFiles([note]);
      await answer(H.bagPick).click();
      await card.locator('.material-tag', { hasText: basename(note) }).waitFor({ timeout: 5000 });
      await card.locator('button.handin-next').click();

      // The sample shelf: every kind but the three that start from a file or a work of the user's.
      await card.locator('.handin-shelf').waitFor();
      const kinds = await card.locator('button.handin-sample').evaluateAll((bs) => bs.map((b) => b.dataset.kind));
      check(kinds.length === 75 && !kinds.includes('edit') && !kinds.includes('tidy') && !kinds.includes('repair') && kinds.includes('picturebook'), `the shelf has ${kinds.join(',')}`);
      await shop.shot(join(out, 'handin-shelf.png'));
      await card.locator('button.handin-sample[data-kind="letter"]').click();

      // Wick asks, the answers are there to click.
      const want = H.examples.letter[0];
      await answer(want).click();
      await answer(H.audience.friends).click();
      await answer(H.asks.print).click();
      const slip = await card.locator('dl.handin-slip').innerText();
      for (const said of [L.ui.templates.letter, want, H.audience.friends, H.asks.print, basename(note)]) check(slip.includes(said), `the slip does not say ${said}: ${slip}`);
      await shop.shot(join(out, 'handin-slip.png'));
      await card.locator('button.handin-sign').click();

      const made = await shop.workUntilDone();
      check(made.ok, `the signed commission did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      check(await page.evaluate(() => window.keysPressed) === 0, `keys were pressed: ${await page.evaluate(() => window.keysPressed)}`);
      const form = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1).form;
      check(form.want === want && form.template === 'letter' && form.audience === H.audience.friends && form.details === H.asks.print && !form.demo,
        `the commission is not what was picked: ${JSON.stringify(form)}`);
      check(form.materials?.length === 1 && basename(form.materials[0]) === basename(note), `the file handed over did not go with it: ${JSON.stringify(form.materials)}`);
      await shop.shot(join(out, 'handin-done.png'));
      await page.locator('.result-card button.close').click().catch(() => {});

      // The setting that put it first, in settings.
      await shop.openSettings('work');
      const on = page.locator('.settings section.handin-first input[type=checkbox]');
      check(await on.isChecked(), 'settings do not show the hand-in first');
      await shop.shot(join(out, 'handin-settings.png'));
    } finally { await shop.close(); }
  },

  /**
   * A repair (plan-1.8.md H9): a small repository lent to the workshop and fixed by the stand-in on a branch of its own,
   * while the running card counts the files read, the changes and the tests. Approved once, the branch stays; turned down
   * once, it goes. The user's branch, their uncommitted change and the remote never move, and the push the fixer tries
   * the first time is refused.
   */
  async repair(lang, out) {
    const L = locale(lang);
    const R = L.ui.repair;
    const T = L.ui.templates;
    const F = shopFiles(lang);
    const git = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8' }).stdout.trim();
    const root = mkdtempSync(join(tmpdir(), 'nook-repo-'));
    const remote = join(root, 'remote.git');
    const repo = join(root, 'adder');
    git(root, 'init', '-q', '--bare', remote);
    git(root, 'init', '-q', '-b', 'main', repo);
    for (const [k, v] of [['user.name', 'Owner'], ['user.email', 'owner@example.com'], ['core.autocrlf', 'false']]) git(repo, 'config', k, v);
    writeFileSync(join(repo, 'add.js'), 'module.exports = (a, b) => a - b;\n');
    writeFileSync(join(repo, 'add.test.js'), "const test = require('node:test');\nconst assert = require('node:assert');\nconst add = require('./add');\n\ntest('adds', () => assert.strictEqual(add(2, 3), 5));\ntest('adds negatives', () => assert.strictEqual(add(-1, -1), -2));\n");
    writeFileSync(join(repo, 'README.md'), '# adder\n');
    git(repo, 'add', '-A');
    git(repo, 'commit', '-q', '-m', 'start');
    git(repo, 'remote', 'add', 'origin', remote);
    git(repo, 'push', '-q', '-u', 'origin', 'main');
    writeFileSync(join(repo, 'README.md'), '# adder\n\nmine, not committed\n');
    const theirs = () => JSON.stringify([git(repo, 'rev-parse', 'main'), git(repo, 'symbolic-ref', 'HEAD'), git(repo, 'status', '--porcelain'),
      readFileSync(join(repo, 'add.js'), 'utf8'), readFileSync(join(repo, 'README.md'), 'utf8'), git(remote, 'for-each-ref')]);
    const before = theirs();
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const counter = async () => {
      const labels = await page.locator('button.hotspot').evaluateAll((bs) => bs.filter((b) => !b.hidden).map((b) => b.getAttribute('aria-label')));
      const desks = [L.ui.access.hotspotCounter, ...Object.values(L.sceneText ?? {}).map((t) => t?.ui?.access?.hotspotCounter)];
      await shop.hotspot(labels.find((l) => desks.includes(l)) ?? L.ui.access.hotspotCounter);
    };
    const round = async (n, want, keep) => {
      await shop.order({ template: 'repair', want });
      const row = page.locator('form.commission .source-row');
      const pick = row.locator('button').first();
      check(await pick.innerText() === T.chooseRepo, `the slip asks for ${await pick.innerText()}`);
      // A folder that is not a repository is turned away on the slip.
      await shop.pickFiles([root]);
      await pick.click();
      await sleep(400);
      check((await row.innerText()).includes(T.notRepo), `a plain folder was taken: ${await row.innerText()}`);
      await shop.pickFiles([repo]);
      await pick.click();
      await sleep(400);
      check((await row.innerText()).includes('adder'), `the repository was not taken: ${await row.innerText()}`);
      if (n === 1) await shop.shot(join(out, 'repair-slip.png'));
      await shop.submit();

      // Running its tests runs the repository's code: asked first, in those words.
      await page.waitForSelector('.backdrop', { state: 'visible', timeout: 60_000 });
      const asked = await page.locator('.backdrop').innerText();
      check(asked.includes(L.risk.repairTests), `the test run was not asked about in its own words: ${asked}`);
      await page.locator('.backdrop button', { hasText: L.decision.allow }).first().click();

      // The running card in the workshop counts what the fixer read and changed, and how the tests went.
      let tally = '';
      for (let i = 0; i < 30 && !tally.includes(R.testsPassed); i++) {
        await sleep(700);
        if (!(await page.locator('.running-card').isVisible())) await counter();
        tally = (await page.locator('.running-card .progress-tally').innerText().catch(() => '')) ?? '';
      }
      check(tally.includes('add.js') && tally.includes(R.testsPassed) && tally.includes(R.tallyEdits.replace('{n}', '1')), `the running card's count: ${tally}`);
      // It is the workshop's plan and the workshop's fixer, as on its blackboard, even the first time the workshop is drawn.
      const listed = await page.locator('.running-card .plan-list li').allInnerTexts();
      const chalk = await page.locator('#board .step').count();
      check(listed.length === 4 && chalk === 4, `the running card lists ${listed.length} steps, the blackboard ${chalk}`);
      const people = (await page.locator('.running-card .progress-person').allInnerTexts()).join(' ');
      check(people.includes(L.actors.xiaoding) && !people.includes(L.actors.xiaoju), `the running card names ${people}`);
      if (n === 1) await shop.shot(join(out, 'repair-running.png'));
      await page.locator('.running-card button.default').click();

      const made = await shop.workUntilDone({ answers: (card) => card.buttons.find((b) => b === L.decision.allow) ?? null });
      check(made.ok, `the repair did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      check(made.seen.length === 0, `cards came up after the tests: ${JSON.stringify(made.seen).slice(0, 300)}`);
      const memo = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1);
      const branch = memo.repair?.branch;
      const sheet = await page.locator('.result-card .repair-sheet').innerText();
      for (const said of [branch, 'add.js', '+1 -1', R.testsPassed, 'node --test', R.keep, R.drop]) check(said && sheet.toLowerCase().includes(said.toLowerCase()), `the review sheet does not say ${said}: ${sheet}`);
      check(existsSync(join(memo.folder, F.repairSheet)) && readFileSync(join(memo.folder, F.repairSheet), 'utf8').includes(branch), 'the review sheet was not written to the folder');
      check(git(repo, 'log', '-1', '--format=%an', branch) === 'Lamplight Nook' && git(repo, 'show', `${branch}:add.js`).includes('a + b'), 'the fix is not committed on the branch');
      check(theirs() === before, 'the user\'s branch, files or remote changed while the repair ran');
      if (n === 1) await shop.shot(join(out, 'repair-sheet.png'));

      await page.locator(`.result-card button.${keep ? 'repair-keep' : 'repair-drop'}`).click();
      await page.locator('.result-card .repair-said').filter({ hasText: keep ? branch : R.dropped }).waitFor({ timeout: 10_000 });
      check(!(await page.locator('.result-card .repair-decide').count()), 'the buttons stayed after the decision');
      check(!(await page.locator('.result-card .result-revise').count()), 'a repair offers a round of changes');
      check(!existsSync(memo.repair.dir), 'the worktree is still in the commission folder');
      check((git(repo, 'branch', '--list', branch) !== '') === keep, `the branch is ${keep ? 'gone' : 'still there'} after the user said ${keep ? 'keep' : 'drop'}`);
      check(!git(repo, 'worktree', 'list').includes(basename(memo.folder)), 'the worktree is still listed');
      check(theirs() === before, 'the user\'s branch, files or remote changed with the decision');
      const saved = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.at(-1).repair.state;
      check(saved === (keep ? 'kept' : 'dropped'), `the notebook says ${saved}`);
      if (n === 1) await shop.shot(join(out, 'repair-kept.png'));
      await page.locator('.result-card button.close').click().catch(() => {});
      await sleep(800);
    };
    try {
      await sleep(1500);
      await round(1, W[lang].repairPush, true);
      await round(2, W[lang].repair, false);
    } finally {
      await shop.close();
      rmSync(root, { recursive: true, force: true });
    }
  },

  /**
   * A picture book (plan-1.8.md H4): ordered at home, drawn in the studio, then carried on to the print shop and laid out
   * there as a landscape PDF, a cover and eight pages. The view goes along from one shop to the other, and each shop's
   * people have it in hand in turn. Then a little book stands on the print shop's sill, someone at home says so, and
   * Xiaoman's mum starts dropping in.
   */
  async picturebook(lang, out) {
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'picturebook', want: W[lang].picturebook });
      await shop.shot(join(out, 'picturebook-slip.png'));
      await shop.submit();
      // While it is made: which room is in view, and which shop's people have the order in hand.
      const seen = [];
      const shot = new Set();
      let watching = true;
      const watch = (async () => {
        while (watching) {
          const now = await page.evaluate(() => {
            const d = window.lamplightDebug;
            const busy = (room) => (d.rooms.get(room)?.stage.translator.running.length ?? 0) > 0;
            return { view: d.scene.room, studio: busy('studio'), print: busy('print') };
          }).catch(() => null);
          if (now && JSON.stringify(now) !== JSON.stringify(seen.at(-1))) seen.push(now);
          if (now && now.view === 'studio' && now.studio && !shot.has('studio')) { shot.add('studio'); await sleep(1500); await shop.shot(join(out, 'picturebook-studio.png')); }
          if (now && now.view === 'print' && now.print && !shot.has('print')) { shot.add('print'); await sleep(1500); await shop.shot(join(out, 'picturebook-print.png')); }
          await sleep(200);
        }
      })();
      const made = await shop.workUntilDone();
      watching = false;
      await watch;
      check(made.ok, `the picture book did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const drawn = seen.findIndex((s) => s.view === 'studio' && s.studio && !s.print);
      const laid = seen.findIndex((s, i) => i > drawn && s.view === 'print' && s.print && !s.studio);
      check(drawn >= 0 && laid > drawn, `it was not drawn in the studio and then laid out in the print shop: ${JSON.stringify(seen)}`);
      // The plan came along: the print shop's blackboard goes on from the studio's, to the end.
      const chalk = await page.evaluate(() => [...document.querySelectorAll('#board .step')].map((s) => `${s.className}|${s.textContent}`));
      check(chalk.some((c) => c.includes(' done')) && !chalk.some((c) => / (todo|doing)\|/.test(c)), `the print shop's blackboard did not follow the plan to the end: ${JSON.stringify(chalk)}`);

      // The book: a cover and eight pages, each a landscape sheet; the cover as a picture; the card opens the PDF.
      const dir = latestCommission(home);
      const pdf = readFileSync(join(dir, F.bookPdf), 'latin1');
      check(pdf.startsWith('%PDF-'), `${F.bookPdf} is not a PDF`);
      const sheets = (pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      check(sheets === 9, `the book is ${sheets} sheets, not a cover and eight pages`);
      const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/.exec(pdf);
      check(box && Number(box[1]) > Number(box[2]), `the book's sheets are not landscape: ${box?.[0]}`);
      const png = readFileSync(join(dir, F.bookPng));
      check(png.subarray(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1123 && png.readUInt32BE(20) === 794, `${F.bookPng} is not a picture 1123 by 794`);
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.bookPdf), `the result card does not name ${F.bookPdf}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'picturebook-done.png'));
      await page.keyboard.press('Escape');

      // It was finished in the print shop: the little book already stands on its sill.
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      check(await room() === 'print', `the picture book was not finished in the print shop: ${await room()}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.rooms.get('print')?.scene.growth.shows('print-book')), 'no picture book on the print shop\'s sill');
      check(!(await page.evaluate(() => window.lamplightDebug.rooms.get('studio')?.scene.growth.shows('print-book'))), 'the picture book stands in the studio');
      await shop.shot(join(out, 'picturebook-sill.png'));

      // Out in the street the shop's blackboard stays inside: none of its chalk over the street.
      await page.locator(`.toolbar button.tool-btn[aria-label="${locale(lang).ui.toolbar.street}"]`).click();
      await sleep(1500);
      check(await page.evaluate(() => getComputedStyle(document.getElementById('board')).visibility) === 'hidden', "the blackboard's chalk shows over the street");
      await shop.shot(join(out, 'picturebook-street.png'));

      // Back home, Adeng says so.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
      check(await room() === 'cafe', `did not go home: ${await room()}`);
      const said = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow.find((l) => l.id === 'grow_print_book').bubbles[0];
      const told = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('adeng', line), said, { timeout: 40_000, polling: 200 }).then(() => true, () => false);
      check(told, `nobody said: ${said}`);
      await shop.shot(join(out, 'picturebook-told.png'));

      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate(() => window.lamplightDebug.welcome('mum'));
      const came = await page.waitForFunction(() => {
        const g = window.lamplightDebug.scene.guest;
        return g?.id === 'mum' && g.speech;
      }, null, { timeout: 20_000 }).then(() => true, () => false);
      check(came, 'Xiaoman\'s mum did not come in and say something');
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('mum')), 'Xiaoman\'s mum has no picture');
      await shop.shot(join(out, 'picturebook-mum.png'));
    } finally { await shop.close(); }
  },

  /**
   * A four-panel comic (plan-1.8.md H3): ordered at home, drawn in the studio as one long picture 800 by 3200 and a PDF.
   * Opened in Chrome, its four panels line up, the same size one under another, and every bubble stays inside its
   * panel with no word spilling out. Then a strip of panels hangs in the studio, someone at home says so, and Xiaosu
   * starts dropping in.
   */
  async comic(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'comic', want: W[lang].comic });
      await shop.shot(join(out, 'comic-slip.png'));
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the comic did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const dir = latestCommission(home);
      const png = readFileSync(join(dir, F.comicPng));
      check(png.subarray(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 800 && png.readUInt32BE(20) === 3200, `${F.comicPng} is not a picture 800 by 3200`);
      check(readFileSync(join(dir, F.comicPdf)).subarray(0, 5).toString() === '%PDF-', `${F.comicPdf} is not a PDF`);
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.comicPng), `the result card does not name ${F.comicPng}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'comic-done.png'));
      await page.keyboard.press('Escape');

      // In Chrome: four panels the same size, one under another, every bubble inside its panel and no word spilling out.
      const browser = await launchChrome();
      try {
        const tab = await (await browser.newContext({ viewport: { width: 800, height: 3200 }, offline: true })).newPage();
        await tab.goto(pathToFileURL(join(dir, F.comicPage)).href);
        const laid = await tab.evaluate(() => [...document.querySelectorAll('.panel')].map((p) => {
          const r = p.getBoundingClientRect();
          const bubbles = [...p.querySelectorAll('.bubble')].map((b) => {
            const q = b.getBoundingClientRect();
            return { inside: q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom, spills: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 };
          });
          return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), svg: Boolean(p.querySelector('svg')), bubbles };
        }));
        check(laid.length === 4, `the comic has ${laid.length} panels`);
        check(laid.every((p) => p.left === laid[0].left && p.width === laid[0].width && p.height === laid[0].height), `the panels do not line up: ${JSON.stringify(laid.map(({ bubbles, ...p }) => p))}`);
        check(laid.every((p, i) => i === 0 || p.top > laid[i - 1].top + laid[i - 1].height - 1), 'the panels are not one under another');
        check(laid.every((p) => p.svg && p.bubbles.length > 0), 'a panel has no drawing or no bubble');
        check(laid.every((p) => p.bubbles.every((b) => b.inside && !b.spills)), `a bubble leaves its panel or its words spill: ${JSON.stringify(laid.map((p) => p.bubbles))}`);
      } finally { await browser.close(); }

      // The work was done in the studio: the strip already hangs on its wall.
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      check(await room() === 'studio', `the comic was not drawn in the studio: ${await room()}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.rooms.get('studio')?.scene.growth.shows('studio-strip')), 'no comic strip on the studio\'s wall');
      await shop.shot(join(out, 'comic-strip.png'));

      // Back home, Adeng says so.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
      check(await room() === 'cafe', `did not go home: ${await room()}`);
      const said = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow.find((l) => l.id === 'grow_studio_strip').bubbles[0];
      const told = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('adeng', line), said, { timeout: 40_000, polling: 200 }).then(() => true, () => false);
      check(told, `nobody said: ${said}`);
      await shop.shot(join(out, 'comic-told.png'));

      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate(() => window.lamplightDebug.welcome('editor'));
      const came = await page.waitForFunction(() => {
        const g = window.lamplightDebug.scene.guest;
        return g?.id === 'editor' && g.speech;
      }, null, { timeout: 20_000 }).then(() => true, () => false);
      check(came, 'Xiaosu did not come in and say something');
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('editor')), 'Xiaosu has no picture');
      await shop.shot(join(out, 'comic-su.png'));
    } finally { await shop.close(); }
  },

  /**
   * A flower card (plan-2.0.md J4): ordered at home, carried over to the flower shop on the river street and made there
   * by Fern, a picture 900 by 600 and a PDF. A rack of cards goes up on the flower shop's wall, and back home someone
   * says so.
   */
  async floristorder(lang, out) {
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'flowercard', shop: 'flowershop', keeper: 'fangjie', piece: 'cardrack', name: 'florist',
      made: (dir) => {
        const png = readFileSync(join(dir, F.flowercardPng));
        check(png.subarray(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 900 && png.readUInt32BE(20) === 600, `${F.flowercardPng} is not a picture 900 by 600`);
        check(readFileSync(join(dir, F.flowercardPdf)).subarray(0, 5).toString() === '%PDF-', `${F.flowercardPdf} is not a PDF`);
        copyFileSync(join(dir, F.flowercardPng), join(out, 'florist-card-made.png'));
      },
    });
  },

  /**
   * A book list (plan-2.0.md J4): ordered at home, carried over to the bookshop and drawn up there by Uncle Page, a Word
   * document and a PDF, every book checked by the researcher. A cork board of lists goes up on the bookshop's wall,
   * someone at home says so, and Uncle Page starts dropping in.
   */
  async bookorder(lang, out) {
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'booklist', shop: 'bookshop', keeper: 'jianbo', piece: 'listboard', name: 'book', guest: 'bookseller',
      made: (dir) => {
        check(readFileSync(join(dir, F.booklist)).subarray(0, 2).toString() === 'PK', `${F.booklist} is not a Word document`);
        check(readFileSync(join(dir, F.booklistPdf)).subarray(0, 5).toString() === '%PDF-', `${F.booklistPdf} is not a PDF`);
      },
    });
  },

  /**
   * A bouquet list (plan-2.0.md J14): the slip starts from the next day for flowers, the order is carried over to the
   * flower shop and Fern makes a workbook and a PDF.
   */
  async bouquetorder(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'bouquets', shop: 'flowershop', keeper: 'fangjie', name: 'bouquets',
      slip: async (page) => {
        const said = await page.inputValue('form.commission textarea');
        check(Object.values(L.ui.flowers.days).some((d) => said.includes(d)), `the bouquet list does not start from a day for flowers: ${said}`);
      },
      made: (dir) => {
        check(readFileSync(join(dir, F.bouquetsXlsx)).subarray(0, 2).toString() === 'PK', `${F.bouquetsXlsx} is not a workbook`);
        check(readFileSync(join(dir, F.bouquetsPdf)).subarray(0, 5).toString() === '%PDF-', `${F.bouquetsPdf} is not a PDF`);
      },
    });
  },

  /**
   * A decoration plan (plan-2.0.md J14): the wedding picked on the slip, whose plain choice is "other party", carried
   * over to the flower shop and made there: a Word document, a floor plan 1200 by 800 and a PDF of it.
   */
  async decororder(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'decor', shop: 'flowershop', keeper: 'fangjie', name: 'decor', layout: 'wedding',
      slip: async (page) => {
        const chips = await page.locator('form.commission .layout-chip').allInnerTexts();
        check(JSON.stringify(chips) === JSON.stringify([L.ui.layout.decorPlain, L.ui.layout.birthday, L.ui.layout.wedding]), `the decoration plan offers: ${chips}`);
      },
      made: (dir) => {
        check(readFileSync(join(dir, F.decorPlan)).subarray(0, 2).toString() === 'PK', `${F.decorPlan} is not a Word document`);
        const png = readFileSync(join(dir, F.decorFloorPng));
        check(png.subarray(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 800, `${F.decorFloorPng} is not a picture 1200 by 800`);
        check(readFileSync(join(dir, F.decorPdf)).subarray(0, 5).toString() === '%PDF-', `${F.decorPdf} is not a PDF`);
        copyFileSync(join(dir, F.decorFloorPng), join(out, 'decor-floor-made.png'));
      },
    });
  },

  /**
   * A book club guide (plan-2.0.md J14): with Walden borrowed from the bookshop, the slip starts from it. Carried over
   * to the bookshop, Uncle Page has the book checked and makes a Word document and a PDF.
   */
  async bookcluborder(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'bookclub', shop: 'bookshop', keeper: 'jianbo', name: 'bookclub',
      before: (page) => page.evaluate(() => window.lamplight.borrowBook('walden')),
      slip: async (page) => {
        const said = await page.inputValue('form.commission textarea');
        check(said.includes(L.ui.books.titles.walden.title), `the guide does not start from the borrowed book: ${said}`);
      },
      made: (dir) => {
        check(readFileSync(join(dir, F.bookclub)).subarray(0, 2).toString() === 'PK', `${F.bookclub} is not a Word document`);
        check(readFileSync(join(dir, F.bookclubPdf)).subarray(0, 5).toString() === '%PDF-', `${F.bookclubPdf} is not a PDF`);
      },
    });
  },

  /** A home library list (plan-2.0.md J14): carried over to the bookshop, sorted there into a workbook and a PDF. */
  async homelibraryorder(lang, out) {
    const F = shopFiles(lang);
    await riverOrder(lang, out, {
      template: 'homelibrary', shop: 'bookshop', keeper: 'jianbo', name: 'homelibrary',
      made: (dir) => {
        check(readFileSync(join(dir, F.homelibraryXlsx)).subarray(0, 2).toString() === 'PK', `${F.homelibraryXlsx} is not a workbook`);
        check(readFileSync(join(dir, F.homelibraryPdf)).subarray(0, 5).toString() === '%PDF-', `${F.homelibraryPdf} is not a PDF`);
      },
    });
  },

  /**
   * A small game (plan-1.8.md H2): ordered at home, made in the workshop as one page that plays with no network, its
   * first screen drawn as a picture. Opened in Chrome with the network cut off, it starts, and a pair turned over scores.
   * Then a little game machine hangs on the workshop's wall, someone at home says so, and Duoduo's dad starts dropping in.
   */
  async minigame(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'minigame', want: W[lang].minigame });
      await shop.shot(join(out, 'minigame-slip.png'));
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the small game did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const dir = latestCommission(home);
      check(existsSync(join(dir, F.minigame)), `${F.minigame} is not in the commission folder`);
      check(existsSync(join(dir, F.minigamePng)) && readFileSync(join(dir, F.minigamePng)).subarray(1, 4).toString() === 'PNG', `${F.minigamePng} is not a picture`);
      const game = readFileSync(join(dir, F.minigame), 'utf8');
      check(!/\b(src|href)=["']?https?:/i.test(game), 'the game loads something from the web');
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.minigame), `the result card does not name ${F.minigame}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'minigame-done.png'));
      await page.keyboard.press('Escape');

      // Played in Chrome with the network cut off: it starts, and a pair turned over scores.
      const browser = await launchChrome();
      try {
        const context = await browser.newContext({ viewport: { width: 800, height: 700 }, offline: true });
        const asked = [];
        await context.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : (asked.push(r.request().url()), r.abort())));
        const tab = await context.newPage();
        await tab.goto(pathToFileURL(join(dir, F.minigame)).href);
        await tab.locator('#start').click();
        const faces = await tab.locator('.card').evaluateAll((cards) => cards.map((c) => c.dataset.face));
        check(faces.length === 8, `the game deals ${faces.length} cards`);
        const first = faces.findIndex((f) => f === faces[0] && faces.indexOf(f) !== -1);
        const twin = faces.findIndex((f, i) => i !== first && f === faces[first]);
        await tab.locator('.card').nth(first).click();
        await tab.locator('.card').nth(twin).click();
        check((await tab.locator('#score').innerText()) === '1', 'a pair turned over did not score');
        check(asked.length === 0, `the game asked the network for ${asked.join(', ')}`);
        await tab.screenshot({ path: join(out, 'minigame-play.png') });
      } finally { await browser.close(); }

      // The work was done in the workshop: the game machine already hangs on its wall.
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      check(await room() === 'workshop', `the game was not made in the workshop: ${await room()}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.rooms.get('workshop')?.scene.growth.shows('workshop-arcade')), 'no game machine on the workshop\'s wall');
      await shop.shot(join(out, 'minigame-arcade.png'));

      // Back home, Adeng says so.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'cafe'; await sleep(300));
      check(await room() === 'cafe', `did not go home: ${await room()}`);
      const said = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow.find((l) => l.id === 'grow_workshop_arcade').bubbles[0];
      const told = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('adeng', line), said, { timeout: 40_000, polling: 200 }).then(() => true, () => false);
      check(told, `nobody said: ${said}`);
      await shop.shot(join(out, 'minigame-told.png'));

      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.evaluate(() => window.lamplightDebug.welcome('dad'));
      const came = await page.waitForFunction(() => {
        const g = window.lamplightDebug.scene.guest;
        return g?.id === 'dad' && g.speech;
      }, null, { timeout: 20_000 }).then(() => true, () => false);
      check(came, 'Duoduo\'s dad did not come in and say something');
      check(await page.evaluate(() => window.lamplightDebug.scene.textures.exists('dad')), 'Duoduo\'s dad has no picture');
      await shop.shot(join(out, 'minigame-dad.png'));
    } finally { await shop.close(); }
  },

  /**
   * A travel journal (plan-1.8.md H6): the travel guide with its journal layout picked on the slip. The guide starts
   * plain, another kind offers no layouts, and coming back to the guide starts plain again. The journal comes back as
   * one A4 page, the route, a list for each day and the route drawn on it with nothing from the web, and the PDF
   * printed from it, which the result card opens.
   */
  async journal(lang, out) {
    const L = locale(lang);
    const F = shopFiles(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    try {
      await sleep(1500);
      await shop.order({ template: 'travel', want: W[lang].journal });
      const row = page.locator('form.commission .layout-row');
      const chip = (label) => page.locator('form.commission .layout-chip', { hasText: label });
      const on = async (label) => (await chip(label).getAttribute('class')).includes('on');
      check(await row.isVisible(), 'the travel guide offers no layouts');
      check(await on(L.ui.layout.plain), 'the plain guide is not picked to begin with');
      await chip(L.ui.layout.journal).click();
      check(await on(L.ui.layout.journal) && !(await on(L.ui.layout.plain)), 'the journal did not light up');
      check((await page.locator('form.commission .layout-hint').innerText()) === L.ui.layout.journalHint, 'nothing says what the journal is');
      await page.locator('form.commission .template-chip', { hasText: L.ui.templates.letter }).click();
      check(await row.isHidden(), 'a letter offers layouts');
      await page.locator('form.commission .template-chip', { hasText: L.ui.templates.travel }).click();
      check(await on(L.ui.layout.plain), 'the guide did not start plain again');
      await chip(L.ui.layout.journal).click();
      await page.fill('form.commission textarea', W[lang].journal);
      await shop.shot(join(out, 'journal-slip.png'));
      await shop.submit();
      const made = await shop.workUntilDone();
      check(made.ok, `the travel journal did not finish: ${JSON.stringify(made).slice(0, 300)}`);
      const dir = latestCommission(home);
      check(existsSync(join(dir, F.journalPdf)) && readFileSync(join(dir, F.journalPdf)).subarray(0, 5).toString() === '%PDF-', `${F.journalPdf} is not a PDF`);
      check(!existsSync(join(dir, 'index.html')), 'a travel guide page was made instead of the journal');
      const pages = (readFileSync(join(dir, F.journalPdf), 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      check(pages === 1, `the journal is ${pages} pages, not one`);
      const sheet = readFileSync(join(dir, F.journalPage), 'utf8');
      check(/@page\{size:A4 portrait/.test(sheet), 'the journal is not laid out for A4 portrait');
      check(/<svg[\s\S]*<polyline[\s\S]*<\/svg>/.test(sheet), 'the journal has no route drawn on it');
      check(!/\b(src|href)=["']?https?:/i.test(sheet), 'the journal loads something from the web');
      // The result card opens the PDF, with a picture of it.
      await cardThumb(shop).catch(() => check(false, 'no thumbnail on the card'));
      const opens = await page.locator('.result-card').innerText();
      check(opens.includes(F.journalPdf), `the result card does not name ${F.journalPdf}: ${opens.slice(0, 200)}`);
      await sleep(400);
      await shop.shot(join(out, 'journal-done.png'));
    } finally { await shop.close(); }
  },

  /**
   * The town grows with the work (road-to-1.4.md D5): a shop with 0, 10, 30 and 100 commissions done, split between the
   * home shop and the shops along the street, opens onto a street with that much grown on it, each front by its own
   * count; inside the print shop its own pieces hang. Then a commission brings the lamps, and someone says so.
   */
  async towngrow(lang, out) {
    const L = locale(lang);
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const STREET = [['lamps', 3], ['bench', 6], ['flowers', 10], ['stall', 20], ['park', 40], ['fountain', 70]];
    const FRONT = [['pot', 2], ['sign', 8], ['bunting', 20]];
    const due = (list, n) => list.filter(([, at]) => n >= at).map(([id]) => id);
    // How many of the total each shop along the street did; the home shop did the rest.
    // The river street's two since plan-2.0.md J5.
    const SPLITS = { 0: {}, 10: { print: 8 }, 30: { print: 20, studio: 3, workshop: 2, bookshop: 3 }, 100: { print: 30, studio: 25, workshop: 20, flowershop: 12, bookshop: 8 } };
    const seed = (done, split) => freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [], greeted: 'c1',
        shop: { done, told: ['town-move'], grown: [], met: [], town: { shops: Object.fromEntries(Object.entries(split).map(([s, n]) => [s, { done: n, grown: [] }])), street: [], stories: {} } },
      }),
    });
    const goOut = async (page) => {
      // A plain day: a festival would put the cart away (D6).
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(300);
    };
    const shown = (page) => page.evaluate(() => {
      const g = window.lamplightDebug.street.growth;
      const ids = ['lamps', 'bench', 'flowers', 'stall', 'park', 'fountain'];
      const fronts = Object.fromEntries(['cafe', 'study', 'print', 'studio', 'workshop', 'flowershop', 'bookshop'].map((s) => [s, ['pot', 'sign', 'bunting'].filter((id) => g.shows(id, s))]));
      return { street: ids.filter((id) => g.shows(id)), fronts };
    });
    const scrollTo = (page, x) => page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, x);

    for (const [done, split] of Object.entries(SPLITS).map(([d, s]) => [Number(d), s])) {
      const shop = await launch({ lang, home: seed(done, split), speed: SPEED });
      const { page } = shop;
      try {
        await sleep(2500);
        await goOut(page);
        const v = await shown(page);
        check(JSON.stringify(v.street) === JSON.stringify(due(STREET, done)), `${done} done: the street shows ${v.street}`);
        const own = { cafe: done - Object.values(split).reduce((a, b) => a + b, 0), study: 0, print: 0, studio: 0, workshop: 0, flowershop: 0, bookshop: 0, ...split };
        for (const [s, n] of Object.entries(own)) check(JSON.stringify(v.fronts[s]) === JSON.stringify(due(FRONT, n)), `${done} done: the ${s} front shows ${v.fronts[s]} for ${n} of its own`);
        await scrollTo(page, 0);
        await sleep(300);
        await shop.shot(join(out, `towngrow-${done}-home.png`));
        await scrollTo(page, town.lot.x + town.lot.w / 2 - 160);
        await sleep(300);
        await shop.shot(join(out, `towngrow-${done}-lot.png`));
        if (done === 100) {
          for (const front of ['flowershop', 'bookshop']) {
            await page.evaluate((f) => window.lamplightDebug.street.lookAt(f), front);
            await sleep(300);
            await shop.shot(join(out, `towngrow-100-${front}-front.png`));
          }
          await page.evaluate(() => window.lamplightDebug.street.lookAt('print'));
          await sleep(300);
          await shop.shot(join(out, 'towngrow-100-print-front.png'));
          await page.keyboard.press('Enter');
          await sleep(1500);
          const inside = await page.evaluate(() => {
            const room = window.lamplightDebug.rooms.get('print')?.scene;
            return { here: window.lamplightDebug.scene.room, pieces: ['print-proof', 'print-ivy', 'print-typecase', 'print-ribbon'].filter((id) => room?.growth.shows(id)) };
          });
          check(inside.here === 'print', `Enter in front of the print shop went to ${inside.here}`);
          check(inside.pieces.length === 4, `the print shop with thirty of its own shows ${inside.pieces}`);
          await shop.shot(join(out, 'towngrow-100-print-inside.png'));
        }
      } finally { await shop.close(); }
    }

    // A commission done that brings the lamps: they are on the street, and someone says so in the shop.
    const lamps = lang === 'en' ? 'Two new lamps on the street!' : '街上多了两盏路灯。';
    const home = seed(2, {});
    const shop = await launch({ lang, home, debug: true, speed: 100 });
    try {
      await sleep(2000);
      await shop.page.evaluate(() => {
        window.heard = [];
        setInterval(() => {
          const now = document.getElementById('labels').innerText;
          if (window.heard.at(-1) !== now) window.heard.push(now);
        }, 200);
      });
      await shop.order({ template: 'demo' });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the commission did not finish');
      await sleep(1500);
      await shop.page.keyboard.press('Escape');
      let said = false;
      for (const start = Date.now(); !said && Date.now() - start < 40_000; await sleep(500)) {
        said = await shop.page.evaluate((w) => window.heard.some((h) => h.includes(w)), lamps);
      }
      check(said, 'nobody said the street has new lamps');
      await shop.shot(join(out, 'towngrow-lamps-line.png'));
      const saved = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
      check(saved.shop.town.street.map((g) => g.id).join() === 'lamps', `the day the lamps came was not written down: ${JSON.stringify(saved.shop.town.street)}`);
      await goOut(shop.page);
      check((await shown(shop.page)).street.join() === 'lamps', 'the new lamps are not on the street');
    } finally { await shop.close(); }
  },

  /**
   * The neighbours' stories (road-to-1.4.md D4): a shop that has done 50, opened on the days the chapters come, 30 days in
   * all. Each time Old Zhou, Granny Chen and Xiaohe wait at their places with a bubble; a click opens the chapter, closing
   * it writes it down and leaves its thing on the street. A day too early nobody waits; at the end all fifteen things are
   * there and nobody waits any more. Then Auntie Olive and Pip (plan-1.6.md F4), who have waited at their own doors all
   * along, each tell their first chapter, and what it leaves hangs in their shop.
   */
  async stories(lang, out) {
    const L = locale(lang);
    const book = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/stories.yaml' : 'lines/stories.yaml'), 'utf8'));
    const art = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town-story.json'), 'utf8'));
    // The whole town, the river street included (plan-2.0.md J1), so the camera reaches Fern and Uncle Page.
    const WIDTH = ['town.json', 'river.json'].reduce((w, f) => w + JSON.parse(readFileSync(join(ROOT, 'assets/sprites', f), 'utf8')).width, 0);
    const TELLERS = ['mechanic', 'granny', 'student'];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [], greeted: 'c1',
        shop: { done: 50, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {} } },
      }),
    });
    const goOut = async (page) => {
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(1000);
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(300);
    };
    const seen = (page) => page.evaluate((ids) => {
      const s = window.lamplightDebug.street.stories;
      return { waiting: s.waiting(), left: ids.filter((id) => s.shows(id)) };
    }, art.parts.map((p) => p.id));
    const scrollTo = async (page, x) => {
      await page.evaluate(([x, w]) => { window.lamplightDebug.street.cameras.main.scrollX = Math.round(Math.max(0, Math.min(x - 160, w - 320))); }, [x, WIDTH]);
      await sleep(300);
    };
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.stories;
    // The days the chapters come (0, 3, 4, 5 and 7 days apart) and the day before the second, when nobody waits.
    const DAYS = [['2026-11-20', 1], ['2026-11-22', 0], ['2026-11-23', 2], ['2026-11-27', 3], ['2026-12-02', 4], ['2026-12-09', 5], ['2026-12-20', 0]];
    for (const [day, chapter] of DAYS) {
      const shop = await launch({ lang, home, speed: SPEED, clock: `${day}T10:00` });
      const { page } = shop;
      try {
        await sleep(2500);
        await goOut(page);
        let v = await seen(page);
        // The baker and the postman wait at their doors all month; they are heard at the end.
        v.waiting = v.waiting.filter((w) => TELLERS.includes(w));
        const told = chapter ? chapter - 1 : Math.min(5, DAYS.filter(([d, c]) => c && d < day).length);
        check(v.left.length === told * 3, `${day}: ${v.left.length} things on the street after ${told} chapters each`);
        if (!chapter) {
          check(v.waiting.length === 0, `${day}: ${v.waiting} waiting on a day with no chapter`);
          if (told === 5) {
            for (const [name, x] of [['cafe', 80], ['study', 260], ['workshop', 615]]) {
              await scrollTo(page, x);
              await shop.shot(join(out, `stories-all-${name}.png`));
            }
          }
          continue;
        }
        check(JSON.stringify(v.waiting) === JSON.stringify(TELLERS), `${day}: waiting ${v.waiting}, not all three`);
        if (chapter === 1) {
          await scrollTo(page, 260);
          await shop.shot(join(out, 'stories-waiting-study.png'));
        }
        for (const who of TELLERS) {
          const at = art.waits[who];
          await scrollTo(page, at.x);
          const spot = await page.evaluate((w) => window.lamplightDebug.street.stories.spot(w), who);
          const scroll = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
          const box = await page.locator('#game canvas').boundingBox();
          const k = box.width / 320;
          await page.mouse.click(box.x + (spot.x - scroll) * k, box.y + spot.y * k);
          await sleep(600);
          const card = page.locator(`.story-card[data-teller="${who}"][data-chapter="${chapter}"]`);
          check(await card.count() === 1, `${day}: clicking ${who} opened no card for chapter ${chapter}`);
          const c = book[who][chapter - 1];
          const text = await card.innerText();
          check(text.includes(L.guests[who]) && text.includes(c.title) && text.includes(c.lines[0]) && text.includes(c.note), `${day}: ${who}'s card does not tell chapter ${chapter}: ${text}`);
          if (chapter === 1 || chapter === 5) await shop.shot(join(out, `stories-${who}-${chapter}-card.png`));
          await card.locator('button.primary').click();
          await sleep(800);
          v = await seen(page);
          v.waiting = v.waiting.filter((w) => TELLERS.includes(w));
          check(!v.waiting.includes(who), `${day}: ${who} still waits after telling chapter ${chapter}`);
          check(v.left.includes(c.left), `${day}: ${c.left} is not on the street after ${who}'s chapter ${chapter}`);
          check((saved()[who] ?? []).length === chapter && saved()[who].at(-1) === day, `${day}: ${who}'s chapters were not written down: ${JSON.stringify(saved())}`);
          // Nobody waits where they stood now: a click there is a click on the front behind (D1).
          check(await page.evaluate((p) => window.lamplightDebug.street.stories.at(p.x, p.y), spot) === null, `${day}: ${who} still answers a click after chapter ${chapter}`);
        }
        if (chapter === 5) {
          await scrollTo(page, 615);
          await shop.shot(join(out, 'stories-5-workshop.png'));
        }
      } finally { await shop.close(); }
    }

    // Auntie Olive and Pip, and since plan-2.0.md J3 Fern and Uncle Page on the river street: waiting at their own doors
    // with a bubble; a click opens their first chapter, and what it leaves hangs on their shop's wall, not on the street.
    const day = '2026-12-21';
    const shop = await launch({ lang, home, speed: SPEED, clock: `${day}T10:00` });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    try {
      await sleep(2500);
      await goOut(page);
      const v = await seen(page);
      check(JSON.stringify(v.waiting) === JSON.stringify(['baker', 'postman', 'florist', 'bookseller']), `${day}: waiting ${v.waiting}, not the four keepers`);
      for (const [who, shopId, first, next] of [['baker', 'bakery', 'tin', 'starter'], ['postman', 'post', 'satchel', 'bundle'], ['florist', 'flowershop', 'cutting', 'stallsign'], ['bookseller', 'bookshop', 'dictionary', 'stub']]) {
        const at = art.waits[who];
        await scrollTo(page, at.x);
        if (who === 'baker' || who === 'florist') await shop.shot(join(out, `stories-waiting-${shopId}.png`));
        const spot = await page.evaluate((w) => window.lamplightDebug.street.stories.spot(w), who);
        const scroll = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
        const box = await page.locator('#game canvas').boundingBox();
        const k = box.width / 320;
        await page.mouse.click(box.x + (spot.x - scroll) * k, box.y + spot.y * k);
        await sleep(600);
        const card = page.locator(`.story-card[data-teller="${who}"][data-chapter="1"]`);
        check(await card.count() === 1, `${day}: clicking ${who} opened no card for chapter 1`);
        const c = book[who][0];
        const text = await card.innerText();
        check(text.includes(L.guests[who]) && text.includes(c.title) && text.includes(c.lines[0]) && text.includes(c.note), `${day}: ${who}'s card does not tell chapter 1: ${text}`);
        await shop.shot(join(out, `stories-${who}-1-card.png`));
        await card.locator('button.primary').click();
        await sleep(800);
        const after = await seen(page);
        check(!after.waiting.includes(who), `${day}: ${who} still waits after telling chapter 1`);
        check(!art.parts.some((p) => p.id === c.left), `${day}: ${who}'s ${c.left} is drawn on the street`);
        check((saved()[who] ?? []).length === 1 && saved()[who][0] === day, `${day}: ${who}'s chapter was not written down: ${JSON.stringify(saved())}`);
        await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), shopId);
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== shopId; await sleep(300));
        await sleep(2500);
        check(await room() === shopId, `did not go into the ${shopId}: ${await room()}`);
        const hung = await page.evaluate(([a, b]) => [window.lamplightDebug.scene.tales.shows(a), window.lamplightDebug.scene.tales.shows(b)], [first, next]);
        check(hung[0] && !hung[1], `${day}: in the ${shopId} ${first} hangs ${hung[0]}, ${next} hangs ${hung[1]}`);
        await shop.shot(join(out, `stories-${shopId}-${first}.png`));
        await goOut(page);
      }
    } finally { await shop.close(); }
  },

  /**
   * The staff's own stories (plan-1.9.md I1): Clem has been on enough works for her first chapter, so a note shows
   * over her head; a click tells it on a card with its keepsake, and it is written down, and the next click on her is
   * her card again. Pica tells hers in the print shop. The notebook keeps both to read again; the rest are blanks.
   */
  async staffstories(lang, out) {
    const L = locale(lang);
    const book = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/staff-stories.yaml' : 'lines/staff-stories.yaml'), 'utf8'));
    const day = '2026-12-01';
    const work = (i, o) => ({ id: `c${i}`, title: `W${i}`, date: '2026-11-27', result: 'done', choices: {}, folder: '', form: { want: 'x', ...(o.template ? { template: o.template } : {}) },
      rounds: [{ date: '2026-11-27', seconds: 1, helpers: o.helpers ?? {}, waits: 0, waitedSeconds: 0 }] });
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [work(1, { helpers: { researcher: 1 } }), work(2, { helpers: { researcher: 1 } }), work(3, { template: 'ledgerbook' }), work(4, { template: 'ledgerbook' })],
        stuckNotes: [], greeted: 'c1',
        shop: { done: 4, told: ['town-move'], grown: [], met: [], town: { shops: { print: { done: 2, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.staff ?? {};
    const shop = await launch({ lang, home, speed: SPEED, clock: `${day}T10:00` });
    const { page } = shop;
    const clickOn = async (who) => {
      const spot = await page.evaluate((w) => {
        const s = window.lamplightDebug.scene.actors.get(w).sprite;
        const r = document.querySelector('#game canvas').getBoundingClientRect();
        return { x: r.x + s.x * r.width / 320, y: r.y + (s.y - 10) * r.height / 180 };
      }, who);
      await page.mouse.click(spot.x, spot.y);
      await sleep(700);
    };
    const tells = async (who, keepsake, shot) => {
      const c = book[who][0];
      const card = page.locator(`.story-card.staff-story[data-staff="${who}"][data-chapter="1"]`);
      check(await card.count() === 1, `clicking ${who} opened no card for their first chapter`);
      const text = await card.innerText();
      check(text.includes(L.actors[who]) && text.includes(c.title) && text.includes(c.lines[0]) && text.includes(c.note), `${who}'s card does not tell chapter 1: ${text}`);
      check(await card.locator(`.keepsake[data-keepsake="${keepsake}"]`).count() === 1, `${who}'s card has no ${keepsake}`);
      await shop.shot(join(out, shot));
      await card.locator('button.primary').click();
      await sleep(800);
      check(JSON.stringify(saved()[who]) === JSON.stringify([day]), `${who}'s chapter was not written down: ${JSON.stringify(saved())}`);
    };
    try {
      await sleep(2500);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      let noted = false;
      for (const end = Date.now() + 8000; Date.now() < end && !noted; await sleep(200)) noted = await page.evaluate(() => window.lamplightDebug.scene.isSaying('xiaoju', ''));
      check(noted, 'no note over Clem with her chapter waiting');
      await shop.shot(join(out, 'staffstories-waiting.png'));
      check(await page.evaluate(() => window.lamplightDebug.scene.isSaying('laoshi', '')) === false, 'a note over Flint, who has no chapter waiting');
      await clickOn('xiaoju');
      await tells('xiaoju', 'card', 'staffstories-xiaoju-card.png');
      await clickOn('xiaoju');
      check(await shop.maybe('.actor-card', 3000), 'clicking Clem after her chapter does not open her card');
      await page.keyboard.press('Escape');

      await page.evaluate(() => window.lamplightDebug.street.onFront('print', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await page.evaluate(() => window.lamplightDebug.scene.room).catch(() => null)) !== 'print'; await sleep(300));
      await sleep(2500);
      check(await page.evaluate(() => window.lamplightDebug.scene.room) === 'print', 'did not go into the print shop');
      await clickOn('aqian');
      await tells('aqian', 'sort', 'staffstories-aqian-card.png');

      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.notebook.title}"]`).click();
      const page_ = page.locator('.notebook-stories');
      await page_.waitFor({ timeout: 5000 });
      check(await page_.locator('details.notebook-story').count() === 2, `the notebook keeps ${await page_.locator('details.notebook-story').count()} stories, not 2`);
      // How many are to come: one line under the year (plan-2.0.md J7) and under each of the two who began, and one for all who have not.
      check(await page_.locator('.notebook-story-blank').count() === 4, `${await page_.locator('.notebook-story-blank').count()} lines of what is to come in the notebook`);
      const clem = page_.locator('details.notebook-story', { hasText: book.xiaoju[0].title });
      await clem.locator('summary').click();
      check((await clem.innerText()).includes(book.xiaoju[0].lines[1]), 'Clem\'s chapter does not open in the notebook');
      check(!(await page_.innerText()).includes(book.xiaoju[1].title), 'the notebook gives away the title of a chapter not told');
      await page_.scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'staffstories-notebook.png'));
    } finally { await shop.close(); }
  },
  /**
   * Friends at home (plan-1.9.md I4): after thirty works Flint checked, Wick and Flint are friends, and Bean, there from
   * the eleventh, is close to both. The chats waiting for those come up first; nobody else's do. One is played.
   */
  async bonds(lang, out) {
    const chats = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/chats.yaml' : 'lines/chats.yaml'), 'utf8'));
    const work = (i) => ({ id: `c${i}`, title: `W${i}`, date: '2026-10-01', result: 'done', choices: {}, folder: '', form: { want: 'x' },
      rounds: [{ date: '2026-10-01', seconds: 1, helpers: { reviewer: 1 }, waits: 0, waitedSeconds: 0 }] });
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: Array.from({ length: 30 }, (_, i) => work(i + 1)), stuckNotes: [], greeted: 'c1',
        shop: { done: 30, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2026-10-14T10:00' });
    const { page } = shop;
    try {
      await sleep(3000);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      const bonds = await page.evaluate(() => window.lamplightDebug.shopDays.bonds);
      check(bonds['adeng+laoshi'] === 3 && bonds['adeng+xiaodou'] === 2 && bonds['laoshi+xiaodou'] === 2 && bonds['adeng+xiaoju'] === 1,
        `the shop is not as close as thirty works make it: ${JSON.stringify(bonds)}`);
      // Ask the chatter as if minutes had gone by between chats, forty times.
      const drawn = await page.evaluate(() => {
        const d = window.lamplightDebug;
        const ids = [];
        for (let k = 1; k <= 40; k++) ids.push(d.chatter.next('idle', Date.now() + k * 600_000, d.scene.period, d.scene.outside(), d.shopDays)?.id);
        return ids;
      });
      const bondOf = (id) => chats.find((c) => c.id === id)?.bond;
      const pairs = drawn.filter((id) => id?.startsWith('bond_')).map((id) => `${id.replace(/^bond_|_\d$/g, '')}:${bondOf(id)}`);
      const allowed = new Set(['adeng_laoshi:2', 'adeng_laoshi:3', 'adeng_xiaodou:2', 'laoshi_xiaodou:2']);
      check(pairs.filter((p) => !allowed.has(p)).length === 0, `chats for those not yet close enough: ${pairs.filter((p) => !allowed.has(p))}`);
      check(pairs.filter((p) => p === 'adeng_laoshi:3').length >= 2, `Wick and Flint's friends' chats did not come up: ${pairs}`);
      check(new Set(pairs).size === allowed.size, `not every chat that is due came up: ${[...new Set(pairs)]}`);
      const friends = chats.find((c) => c.id === 'bond_adeng_laoshi_3');
      const turns = friends.turns.map((t) => { const [speaker, text] = Object.entries(t)[0]; return { speaker, text }; });
      // Wait for both to be free: Wick greets whoever comes in.
      for (const end = Date.now() + 20_000; Date.now() < end; await sleep(300)) {
        if (!(await page.evaluate(() => ['adeng', 'laoshi'].some((w) => window.lamplightDebug.scene.busyTalking(w))))) break;
      }
      await page.evaluate((t) => { void window.lamplightDebug.stage.talk(t); }, turns);
      let heard = false;
      for (const end = Date.now() + 8000; Date.now() < end && !heard; await sleep(150)) {
        heard = await page.evaluate((t) => window.lamplightDebug.scene.isSaying(t.speaker, t.text), turns[0]);
      }
      check(heard, `${turns[0].speaker} did not say "${turns[0].text}"`);
      await shop.shot(join(out, 'bonds-friends.png'));
      // Flint has a chapter of his own waiting: its note gave way to the chat, and comes back once the chat is over.
      let noted = false;
      for (const end = Date.now() + 30_000; Date.now() < end && !noted; await sleep(500)) {
        noted = await page.evaluate(() => window.lamplightDebug.scene.isSaying('laoshi', ''));
      }
      check(noted, 'the note of Flint’s waiting chapter did not come back after the chat');
    } finally { await shop.close(); }
  },
  /**
   * The apprentice grows up (plan-1.9.md I2): three shops with Bean at each stage, each in their own look and saying only
   * their own stage's lines; then the work that makes Bean handy, the new look at once and Wick's word for it.
   */
  async apprenticestages(lang, out) {
    const chats = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/chats.yaml' : 'lines/chats.yaml'), 'utf8'));
    const cafe = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/cafe.yaml' : 'lines/cafe.yaml'), 'utf8'));
    const stageOf = new Map(chats.filter((c) => c.stage).map((c) => [c.id, c.stage]));
    const work = (i) => ({ id: `c${i}`, title: `W${i}`, date: '2026-10-01', result: 'done', choices: {}, folder: '', form: { want: 'x' },
      rounds: [{ date: '2026-10-01', seconds: 1, helpers: {}, waits: 0, waitedSeconds: 0 }] });
    const seed = (done) => freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: Array.from({ length: done }, (_, i) => work(i + 1)), stuckNotes: [], greeted: 'c1',
        shop: { done, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {} } },
      }),
    });
    // Bean comes with the tenth work and is on every one after: 15 done is 5 of theirs, 45 is 35, 95 is 85.
    for (const [done, stage] of [[15, 1], [45, 2], [95, 3]]) {
      const shop = await launch({ lang, home: seed(done), speed: SPEED, clock: '2026-10-14T10:00' });
      const { page } = shop;
      try {
        await sleep(3000);
        await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
        const look = await page.evaluate(() => window.lamplightDebug.scene.apprenticeLook);
        check(look === (stage === 1 ? 'xiaodou' : `xiaodou-${stage}`), `${done} works: Bean looks like ${look}`);
        const lines = await page.evaluate(() => window.lamplightDebug.lines());
        const back = lines.sub_back_xiaodou.map((l) => l.stage ?? 0);
        check(back.every((s) => s === 0 || s === stage) && back.includes(stage), `${done} works: Bean's errand lines are of stages ${back}`);
        const drawn = await page.evaluate(() => {
          const d = window.lamplightDebug;
          const ids = [];
          for (let k = 1; k <= 80; k++) ids.push(d.chatter.next('idle', Date.now() + k * 600_000, d.scene.period, d.scene.outside(), d.shopDays)?.id);
          return ids;
        });
        const staged = drawn.filter((id) => stageOf.has(id)).map((id) => stageOf.get(id));
        check(staged.every((s) => s === stage), `${done} works: chats of other stages came up: ${staged}`);
        if (stage > 1) check(staged.length > 0, `${done} works: none of Bean's stage ${stage} chats came up`);
        // Bean comes back from an errand in the stage's own words.
        const own = cafe.sub_back_xiaodou.find((l) => l.stage === stage);
        for (const end = Date.now() + 20_000; Date.now() < end; await sleep(300)) {
          if (!(await page.evaluate(() => window.lamplightDebug.scene.busyTalking('xiaodou')))) break;
        }
        await page.evaluate((b) => { void window.lamplightDebug.stage.talk(b.map((text) => ({ speaker: 'xiaodou', text }))); }, own.bubbles);
        let heard = false;
        for (const end = Date.now() + 8000; Date.now() < end && !heard; await sleep(150)) {
          heard = await page.evaluate((t) => window.lamplightDebug.scene.isSaying('xiaodou', t), own.bubbles[0]);
        }
        check(heard, `${done} works: Bean did not say "${own.bubbles[0]}"`);
        await shop.shot(join(out, `apprenticestages-${stage}.png`));
      } finally { await shop.close(); }
    }

    // The work that makes Bean handy: the apron at once, and Wick says so.
    const word = cafe.grow.find((l) => l.id === 'grow_apprentice_2').bubbles[0];
    const shop = await launch({ lang, home: seed(39), speed: 100 });
    try {
      await sleep(2000);
      check(await shop.page.evaluate(() => window.lamplightDebug.scene.apprenticeLook) === 'xiaodou', 'Bean was handy before the 30th of their works');
      await shop.page.evaluate(() => {
        const { scene } = window.lamplightDebug;
        const say = scene.say.bind(scene);
        window.said = [];
        scene.say = (id, text, bubble) => { if (text) window.said.push([id, text]); return say(id, text, bubble); };
      });
      await shop.order({ template: 'demo' });
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'the work did not finish');
      await shop.page.keyboard.press('Escape');
      const heard = () => shop.page.evaluate((w) => window.said.some(([, text]) => text === w), word);
      for (let i = 0; i < 80 && !(await heard()); i++) await sleep(500);
      check(await heard(), `Wick did not say "${word}"`);
      check(await shop.page.evaluate(() => window.lamplightDebug.scene.apprenticeLook) === 'xiaodou-2', 'Bean did not put the apron on');
      await sleep(600);
      await shop.shot(join(out, 'apprenticestages-handy.png'));
    } finally { await shop.close(); }
  },
  /**
   * The street shops' animals (plan-1.9.md I3): Bun in the bakery, Stamp at the post office, Cinnabar in the studio,
   * each in its place by day, answering a click (from the keyboard's button, by its name) without a word, kept in by
   * night and rain; and each keeper with words about their animal.
   */
  async shoppets(lang, out) {
    const L = locale(lang);
    const PETS = { bakery: ['bun', 'guiyi', 'bk_bun_'], post: ['stamp', 'axin', 'po_stamp_'], studio: ['cinnabar', 'xiaozhe', 'st_cin_'] };
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2026-10-14T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const pet = () => page.evaluate(() => window.lamplightDebug.scene.pet?.state() ?? null);
    const streetButton = () => page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
    try {
      await sleep(2500);
      check(await pet() === null, 'the home shop has a pet of its own');
      for (const [id, [name, keeper, prefix]] of Object.entries(PETS)) {
        await streetButton();
        await sleep(900);
        await page.evaluate((i) => window.lamplightDebug.street.onFront(i, true), id);
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== id; await sleep(300));
        check(await room() === id, `did not get into the ${id}`);
        await sleep(2000);
        await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, true); s.setPeriod('day', true); });
        await sleep(400);
        const day = await pet();
        const where = { bun: ['counter'], stamp: ['sill', 'rack'], cinnabar: ['bowl'] }[name];
        check(day?.pet === name && where.includes(day.spot) && day.playing, `${id} by day: ${JSON.stringify(day)}`);
        await shop.shot(join(out, `shoppets-${id}.png`));
        // A click from the keyboard's button, found by the animal's name.
        const label = L.ui.access.hotspotPet.replace('{name}', L.animals[name]);
        const clicked = await page.evaluate((l) => {
          const b = [...document.querySelectorAll('button.hotspot')].find((x) => x.getAttribute('aria-label') === l && !x.hidden);
          b?.click();
          return !!b;
        }, label);
        check(clicked, `no button for "${label}" in the ${id}`);
        await sleep(250);
        const poked = await pet();
        const answered = { bun: poked.anim === 'pet-bun-bark', stamp: poked.busy && /fly/.test(poked.anim), cinnabar: poked.fast }[name];
        check(answered, `${id}: a click got nothing back: ${JSON.stringify(poked)}`);
        check(!(await page.evaluate(() => [...window.lamplightDebug.scene.speech.keys()].some((k) => !['aqian', 'xiaozhe', 'xiaoding', 'guiyi', 'axin'].includes(k)))), `${id}: the animal said something`);
        await shop.shot(join(out, `shoppets-${id}-click.png`));
        await sleep(2000);
        // Kept in: Bun on the mat at night, Stamp on the sill in the rain and still at night.
        if (name !== 'cinnabar') {
          await page.evaluate(() => window.lamplightDebug.scene.setWeather('rain', null, true));
          await sleep(300);
          if (name === 'stamp') check((await pet()).spot === 'sill', `Stamp is out in the rain: ${JSON.stringify(await pet())}`);
          await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, true); s.setPeriod('night', true); });
          await sleep(300);
          const night = await pet();
          check(name === 'bun' ? night.spot === 'mat' : night.spot === 'sill' && !night.playing, `${id} at night: ${JSON.stringify(night)}`);
          await shop.shot(join(out, `shoppets-${id}-night.png`));
          await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
        }
        // The keeper's words about the animal: ten or more, and one of them said here.
        const lines = (await page.evaluate(() => window.lamplightDebug.lines().shop_idle)).filter((l) => l.id.startsWith(prefix));
        check(lines.length >= 10 && lines.every((l) => l.speaker === keeper), `${id}: the keeper's lines on the animal: ${lines.length}`);
        const text = lines.find((l) => !l.when).bubbles[0];
        for (const end = Date.now() + 20_000; Date.now() < end; await sleep(300)) {
          if (!(await page.evaluate((k) => window.lamplightDebug.scene.busyTalking(k), keeper))) break;
        }
        await page.evaluate(([k, t]) => { void window.lamplightDebug.stage.talk([{ speaker: k, text: t }]); }, [keeper, text]);
        let heard = false;
        for (const end = Date.now() + 8000; Date.now() < end && !heard; await sleep(150)) {
          heard = await page.evaluate(([k, t]) => window.lamplightDebug.scene.isSaying(k, t), [keeper, text]);
        }
        check(heard, `${keeper} did not say "${text}"`);
        await shop.shot(join(out, `shoppets-${id}-words.png`));
      }
    } finally { await shop.close(); }
  },
  /**
   * What the staff remember (plan-1.9.md I5): Flint, who checked a birthday invitation, remembers it by a shortened
   * title and its day; Iris, who was on nothing, remembers nothing; Pica remembers the print shop's work, in the print
   * shop. One memory each is played.
   */
  async memories(lang, out) {
    const zh = lang !== 'en';
    const long = zh ? '给奶奶的八十岁生日邀请函' : 'A birthday invitation for Granny';
    const short = zh ? '给奶奶的八十岁生…' : 'A birthday invit…';
    const day = zh ? '10月3号' : '3 October';
    const work = (i, title, date, o) => ({ id: `c${i}`, title, date, result: 'done', choices: {}, folder: '', form: { want: 'x', ...(o.template ? { template: o.template } : {}) },
      rounds: [{ date, seconds: 1, helpers: o.helpers ?? {}, waits: 0, waitedSeconds: 0 }] });
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [work(1, long, '2026-10-03', { helpers: { reviewer: 1 } }), work(2, zh ? '家用账本' : 'Home ledger', '2026-10-09', { template: 'ledgerbook' })],
        stuckNotes: [], greeted: 'c1',
        shop: { done: 2, told: ['town-move'], grown: [], met: [], town: { shops: { print: { done: 1, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2026-10-20T10:00' });
    const { page } = shop;
    const play = async (who, file) => {
      for (const end = Date.now() + 20_000; Date.now() < end; await sleep(300)) {
        if (!(await page.evaluate((w) => window.lamplightDebug.scene.busyTalking(w), who))) break;
      }
      const mine = await page.evaluate((w) => window.lamplightDebug.memories.filter((m) => m.speaker === w), who);
      check(mine.length > 0, `${who} remembers nothing`);
      const turns = mine[0].bubbles.map((text) => ({ speaker: who, text }));
      await page.evaluate((t) => { void window.lamplightDebug.stage.talk(t); }, turns);
      let heard = false;
      for (const end = Date.now() + 8000; Date.now() < end && !heard; await sleep(150)) heard = await page.evaluate((t) => window.lamplightDebug.scene.isSaying(t.speaker, t.text), turns[0]);
      check(heard, `${who} did not say "${turns[0].text}"`);
      await shop.shot(join(out, file));
      return mine;
    };
    try {
      await sleep(3000);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      const flint = await play('laoshi', 'memories-laoshi.png');
      check(flint.every((m) => m.bubbles[0].includes(short) && m.bubbles[0].includes(day)), `Flint does not remember the invitation by "${short}" on ${day}: ${JSON.stringify(flint)}`);
      const all = await page.evaluate(() => window.lamplightDebug.memories);
      check(!all.some((m) => m.speaker === 'qingdai'), 'Iris remembers a work she was not on');
      check(!all.some((m) => m.bubbles.join('').includes(long)), 'a memory carries the whole long title');

      await page.evaluate(() => window.lamplightDebug.street.onFront('print', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await page.evaluate(() => window.lamplightDebug.scene.room).catch(() => null)) !== 'print'; await sleep(300));
      await sleep(2500);
      const pica = await play('aqian', 'memories-aqian.png');
      check(pica.every((m) => m.bubbles[0].includes(zh ? '家用账本' : 'Home ledger')), `Pica does not remember the ledger: ${JSON.stringify(pica)}`);
    } finally { await shop.close(); }
  },
  /**
   * The phone page (docs/plan-1.5.md E4): a paired phone sees what waits for an answer while a commission runs, answers
   * it there, and the card on the desk is put away; the commission goes on to the end.
   */
  async phone(lang, out) {
    const L = locale(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const browser = await launchChrome();
    const { page } = shop;
    try {
      await sleep(2000);
      await shop.openSettings('work');
      await page.locator('label.toggle', { hasText: L.ui.lan.toggle }).click();
      await sleep(1500);
      await page.locator('.settings .lan-pair').click();
      await page.waitForSelector('.settings .lan-qr svg', { timeout: 5000 });
      const url = await page.locator('.settings .lan-qr').getAttribute('data-url');
      const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
      await phone.goto(url);
      await phone.waitForFunction((w) => document.getElementById('state')?.textContent === w, L.ui.lan.page.connected, { timeout: 10_000 });
      await page.keyboard.press('Escape');
      await sleep(300);

      await shop.order({ template: 'demo' });
      await shop.submit();
      // The first thing the shop asks shows on both: a card on the desk, buttons on the phone.
      const ask = phone.locator('#asks li:not([data-kind="serious"])').first();
      await ask.waitFor({ timeout: 60_000 });
      await page.waitForSelector('.backdrop', { timeout: 10_000 });
      check((await phone.title()).startsWith(L.ui.lan.page.waiting), `the phone's title does not say something is asked: ${await phone.title()}`);
      await phone.screenshot({ path: join(out, 'phone-ask.png') });
      await shop.shot(join(out, 'phone-desk-before.png'));
      await ask.locator('button').first().click();
      await page.waitForFunction(() => !document.querySelector('.backdrop'), null, { timeout: 5000 }).catch(() => {});
      check(await page.locator('.backdrop').count() === 0, 'the card on the desk stayed after the phone answered');
      await phone.waitForFunction(() => document.querySelectorAll('#asks li').length === 0 || document.getElementById('asking').hidden, null, { timeout: 5000 }).catch(() => {});
      await shop.shot(join(out, 'phone-desk-after.png'));
      await phone.screenshot({ path: join(out, 'phone-answered.png') });
      check((await shop.workUntilDone()).ok, 'the commission did not finish after the phone answered');
    } finally {
      await browser.close();
      await shop.close();
    }
  },

  /**
   * The shop on the home network (docs/plan-1.5.md E1): off at first; switched on in settings it shows where it listens,
   * a QR code pairs a phone (a real Chrome at phone size), the phone sees what goes on during a commission, and once the
   * desktop removes it the phone is refused at once.
   */
  async lan(lang, out) {
    const L = locale(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const browser = await launchChrome();
    const { page } = shop;
    try {
      await sleep(2000);
      await shop.openSettings('work');
      check(await page.locator('.settings .lan').count() === 1, 'no home-network section in settings');
      check(await page.locator('.settings .lan-address').count() === 0, 'the home-network connection is on before it was switched on');
      await page.locator('label.toggle', { hasText: L.ui.lan.toggle }).click();
      await sleep(1500);
      const address = await page.locator('.settings .lan-address').innerText();
      check(/(^|\D)(10|172\.(1[6-9]|2\d|3[01])|192\.168)\.\d+\.\d+:\d+/.test(address), `it does not listen on a home-network address: ${address}`);
      const port = JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).lanPort;
      check(port >= 47800 && address.includes(`:${port}`), `the port was not picked and kept: ${port}`);
      await page.locator('.settings .lan-pair').click();
      await page.waitForSelector('.settings .lan-qr svg', { timeout: 5000 });
      const url = await page.locator('.settings .lan-qr').getAttribute('data-url');
      await page.locator('.settings .lan-qr').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'lan-settings-qr.png'));

      const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
      await phone.goto(url);
      await phone.waitForFunction((w) => document.getElementById('state')?.textContent === w, L.ui.lan.page.connected, { timeout: 10_000 });
      check(!(await phone.evaluate(() => location.hash)), 'the key stayed in the address bar on the phone');
      await sleep(2500);
      check(await page.locator('.settings .lan-devices li[data-paired="true"]').count() === 1, 'the desktop does not show the phone as paired');
      await page.keyboard.press('Escape');
      await sleep(300);

      await shop.order({ template: 'demo' });
      await shop.submit();
      await phone.waitForFunction(() => document.querySelectorAll('#events li').length > 0, null, { timeout: 30_000 });
      // What is being made is told in plain words, and how it went stays folded away until it is asked for (D36).
      await phone.locator('#now-list li').first().waitFor({ timeout: 10_000 });
      await phone.screenshot({ path: join(out, 'lan-phone-events.png') });
      check((await shop.workUntilDone()).ok, 'the commission did not finish');
      await phone.locator('#now-done li[data-how="done"]').first().waitFor({ timeout: 10_000 });
      check(await phone.locator('#now-list li').count() === 0 && await phone.locator('#now-none').isVisible(), 'the finished commission still stands as being made on the phone');
      const top = await phone.locator('body').innerText();
      check(!/\bcat\b|index\.html|\.css|npm /.test(top), `the phone shows a command or a file by itself: ${top.slice(0, 400)}`);
      await phone.screenshot({ path: join(out, 'lan-phone-done.png'), fullPage: true });
      await phone.locator('#events > summary').click();
      const some = phone.locator('#events li details').first();
      await some.locator('summary').click();
      check((await some.locator('p').innerText()).length > 0, 'nothing stands behind a line on the phone');
      await phone.screenshot({ path: join(out, 'lan-phone-how.png'), fullPage: true });
      await phone.locator('#events > summary').click();

      // The result reaches over the toolbar: put it away first.
      await page.keyboard.press('Escape');
      await sleep(300);
      await shop.openSettings('work');

      // The notes on the phone: a box stands beside its words, and what is asked is answered under the line it was typed in.
      await page.evaluate((w) => window.lamplight.changeDesk({ do: 'addBuy', texts: [w] }), lang === 'en' ? 'Milk' : '牛奶');
      await page.locator('.settings .lan-devices .lan-notes input').check();
      await phone.locator('#notes-open').click({ timeout: 10_000 });
      const row = phone.locator('#notes-today label').first();
      await row.waitFor({ timeout: 5000 });
      const [box, words] = [await row.locator('input').boundingBox(), await row.locator('span').boundingBox()];
      check(words.x - (box.x + box.width) < 16, `the box is ${Math.round(words.x - box.x - box.width)} px from its words on the phone`);
      await phone.locator('#notes-text').fill(lang === 'en' ? 'what do I need to buy' : '要买什么');
      await phone.locator('#notes-form button').click();
      await phone.waitForFunction(() => document.getElementById('notes-ask').textContent, null, { timeout: 5000 });
      check((await phone.locator('#notes-ask').innerText()).includes(lang === 'en' ? 'Milk' : '牛奶'), `what to buy was not told on the phone: ${await phone.locator('#notes-ask').innerText()}`);
      check((await phone.locator('#notes-ask').boundingBox()).y > (await phone.locator('#notes-form').boundingBox()).y, 'the answer stands above the line it was typed in');
      await phone.screenshot({ path: join(out, 'lan-phone-notes.png'), fullPage: true });

      // Homework and the school bag are ticked on the phone, and it is so in the shop (D33): what goes in the bag every week as well.
      const [work, rope, cup] = lang === 'en' ? ['Maths page 12', 'skipping rope', 'water bottle'] : ['语文 背诵第3课', '跳绳', '水杯'];
      await page.evaluate(async ([zh, bag]) => {
        const t = new Date(Date.now() + 86_400_000); const due = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
        await window.lamplight.changeDesk({ do: 'addHomework', items: zh ? [{ subject: '语文', text: '背诵第3课', due }, { text: '明天带跳绳', due, bring: true }] : [{ subject: 'Maths', text: 'page 12', due }, { text: 'bring skipping rope', due, bring: true }] });
        await window.lamplight.changeDesk({ do: 'keepBag', text: bag, days: [0, 1, 2, 3, 4, 5, 6] });
      }, [lang !== 'en', cup]);
      // Not by the switch for the notes: the homework has one of its own (D35).
      await phone.locator('#notes-open').click();
      await phone.locator('#notes-open').click();
      await phone.locator('#notes-today label').first().waitFor({ timeout: 5000 });
      check(!(await phone.locator('#notes-body').innerText()).includes(work), 'the phone shows the homework without having been let see it');
      await page.locator('.settings .lan-devices .lan-school input').check();
      // What may be seen has changed, so the board on the phone is put away, to be opened anew.
      await phone.waitForFunction(() => document.getElementById('notes-body').hidden, null, { timeout: 5000 });
      await phone.locator('#notes-open').click();
      await shop.shot(join(out, 'lan-settings-school.png'));
      for (const name of [work, rope, cup]) {
        const tick = phone.locator('#notes-today label', { hasText: name }).locator('input');
        await tick.click({ timeout: 5000 });
        await phone.waitForFunction((n) => [...document.querySelectorAll('#notes-today label')].some((l) => l.textContent.includes(n) && l.querySelector('input').checked && !l.querySelector('input').disabled), name, { timeout: 5000 });
      }
      const packed = (await page.evaluate(() => window.lamplight.desk())).homework;
      check(packed.length === 3 && packed.every((h) => h.done), `ticked on the phone, the shop has ${JSON.stringify(packed)}`);
      await phone.screenshot({ path: join(out, 'lan-phone-homework.png'), fullPage: true });

      // Who comes for what is by itself as well (D37), and is asked about once more before it is written down.
      const client = lang === 'en' ? 'Mrs Lee' : '王姐';
      await page.evaluate((who) => { const t = new Date(); return window.lamplight.changeDesk({ do: 'keepBooking', booking: { who, what: 'x 1', day: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, sum: 5000, paid: 1000 } }); }, client);
      await phone.locator('#notes-open').click();
      await phone.locator('#notes-open').click();
      await phone.locator('#notes-today label').first().waitFor({ timeout: 5000 });
      check(!(await phone.locator('#notes-body').innerText()).includes('40.00'), 'the phone shows what a customer owes without having been let see it');
      await page.locator('.settings .lan-devices .lan-bookings input').check();
      await phone.waitForFunction(() => document.getElementById('notes-body').hidden, null, { timeout: 5000 });
      await phone.locator('#notes-open').click();
      const pickup = phone.locator('.pickup', { hasText: client }).locator('button');
      await pickup.click({ timeout: 5000 });
      check((await pickup.innerText()).includes('40.00') && !(await page.evaluate(() => window.lamplight.desk())).bookings[0].came, 'handed over without asking for the money first');
      await pickup.click();
      await phone.waitForFunction(() => !document.querySelector('.pickup'), null, { timeout: 5000 });
      check(!!(await page.evaluate(() => window.lamplight.desk())).bookings[0].came, 'picked up on the phone, the shop does not have it');

      await page.locator('.settings .lan-devices li button.link').first().click();
      await phone.waitForFunction((w) => document.getElementById('state')?.textContent === w, L.ui.lan.page.refused, { timeout: 10_000 });
      await phone.screenshot({ path: join(out, 'lan-phone-removed.png') });
      check(await page.locator('.settings .lan-devices li').count() === 0, 'the removed phone is still listed');
    } finally {
      await browser.close();
      await shop.close();
    }
  },

  /**
   * One shop, several people (docs/plan-1.5.md E5): a phone set to watch only sees what is asked but has nothing to press,
   * a computer's browser set to hand in commissions sends one, the owner answers at the desk, the work is made, and the
   * settings ledger shows who spent what. A monthly limit for the browser's person turns the next one away at once.
   */
  async team(lang, out) {
    const L = locale(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    // A play that asks a question, so the phone has something it cannot answer.
    let shop = await launch({ lang, home, speed: SPEED, scenario: 'projectmemo' });
    const browser = await launchChrome();
    let { page } = shop;
    const pair = async (context) => {
      await page.locator('.settings .lan-pair').click();
      await page.waitForSelector('.settings .lan-qr svg', { timeout: 5000 });
      const url = await page.locator('.settings .lan-qr').getAttribute('data-url');
      const p = await context.newPage();
      await p.goto(url);
      await p.waitForFunction((w) => document.getElementById('state')?.textContent === w, L.ui.lan.page.connected, { timeout: 10_000 });
      return p;
    };
    try {
      await sleep(2000);
      await shop.openSettings('work');
      await page.locator('label.toggle', { hasText: L.ui.lan.toggle }).click();
      await sleep(1500);
      const phone = await pair(await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }));
      const desk = await pair(await browser.newContext({ viewport: { width: 1024, height: 720 } }));
      await sleep(2500);
      const rows = page.locator('.settings .lan-devices li');
      check(await rows.count() === 2, `${await rows.count()} devices listed`);
      check(await page.locator('.settings .lan-devices li[data-role="approve"]').count() === 2, 'a new device does not start as one that may answer');
      await rows.nth(0).locator('select.lan-role').selectOption('watch');
      await sleep(500);
      await rows.nth(1).locator('select.lan-role').selectOption('commission');
      await sleep(500);
      await rows.nth(1).locator('select.lan-cap').selectOption('2');
      await sleep(500);
      await page.locator('.settings .lan-devices').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'team-settings.png'));
      const devices = JSON.parse(readFileSync(join(home.data, 'devices.json'), 'utf8'));
      check(devices.map((d) => d.role).join() === 'watch,commission' && devices[1].capUsd === 2, `devices kept as ${JSON.stringify(devices.map((d) => [d.role, d.capUsd]))}`);
      const deskName = devices[1].name;
      await page.keyboard.press('Escape');
      await sleep(300);

      // The phone learns it only watches; the browser gets the slip.
      await phone.waitForFunction(() => document.body.dataset.role === 'watch', null, { timeout: 10_000 });
      check(await phone.locator('#hand-in').isHidden(), 'a phone that only watches can hand in commissions');
      await desk.waitForFunction(() => document.body.dataset.role === 'commission', null, { timeout: 10_000 });
      await desk.locator('#want').fill(lang === 'zh-CN' ? '做一个记每天喝了几杯水的小网页' : 'A small page to count the glasses of water I drink each day');
      await desk.locator('#kind').selectOption('page');
      await desk.screenshot({ path: join(out, 'team-browser-slip.png') });
      await desk.locator('#send').click();
      await desk.waitForFunction((w) => document.getElementById('said')?.textContent === w, L.ui.lan.page.sent, { timeout: 10_000 });
      await desk.screenshot({ path: join(out, 'team-browser-sent.png') });

      // What the shop asks shows on the phone with nothing to press; the owner answers at the desk.
      const ask = phone.locator('#asks li').first();
      await ask.waitFor({ timeout: 60_000 });
      check(await ask.locator('button').count() === 0, 'a phone that only watches has buttons to answer with');
      await phone.screenshot({ path: join(out, 'team-phone-watching.png') });
      check((await shop.workUntilDone()).ok, 'the commission handed in from the browser did not finish');
      await shop.shot(join(out, 'team-result.png'));

      const spend = JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
      check(spend.some((e) => e.who === devices[1].id), `the round was not put to the browser's person: ${JSON.stringify(spend)}`);
      await page.keyboard.press('Escape');
      await sleep(300);
      await shop.openSettings('work');
      await page.locator('.spend-months summary').click();
      await page.waitForSelector('.spend-book tr.spend-person', { timeout: 5000 });
      const people = await page.locator('.spend-book tr.spend-person').allInnerTexts();
      check(people.some((r) => r.includes(deskName)), `the ledger does not name the browser's person: ${people.join(' | ')}`);
      await page.locator('.spend-months').scrollIntoViewIfNeeded();
      await shop.shot(join(out, 'team-ledger.png'));
      await page.keyboard.press('Escape');
      await sleep(300);

      // Past its person's limit, the next one is turned away at the door and nothing starts. The ledger is read as the
      // shop opens, so the extra spending goes in while it is closed; the browser finds the shop again by itself.
      await shop.close();
      const kept = JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8'));
      writeFileSync(join(home.data, 'spend.json'), JSON.stringify([...kept, { key: 'C:/w/far|s', usd: 2.5, month: kept[0].month, who: devices[1].id }]));
      shop = await launch({ lang, home, speed: SPEED });
      page = shop.page;
      await sleep(3000);
      await desk.locator('#want').fill('one more');
      await desk.locator('#send').click();
      await desk.waitForFunction((w) => document.getElementById('said')?.textContent === w, L.ui.lan.page.cap, { timeout: 10_000 });
      await desk.screenshot({ path: join(out, 'team-browser-cap.png') });
    } finally {
      await browser.close();
      await shop.close();
    }
  },

  /**
   * The town's street (road-to-1.4.md D1): out of the door from the toolbar and back in on the same page, along the
   * street with the arrow keys, a front not open yet saying so, back in through the shop's own front and with Escape.
   * By day, by night and in a small window.
   */
  async street(lang, out) {
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const L = locale(lang);
    for (const size of [undefined, [640, 360]]) {
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, ...(size ? { size } : {}) });
      const { page } = shop;
      const small = size ? '-640' : '';
      try {
        await sleep(2500);
        await page.evaluate(() => { window.samePage = true; });
        const look = () => page.evaluate(() => {
          const g = window.lamplightDebug.street;
          return { out: g.sys.isActive() && g.sys.isVisible(), x: g.cameras.main.scrollX, room: window.lamplightDebug.scene.sys.isVisible(), same: window.samePage === true };
        });
        /** Click a front, in the middle of its upper floor, with the street scrolled to it. */
        const clickFront = async (id) => {
          const f = town.fronts.find((x) => x.id === id);
          await page.evaluate((i) => window.lamplightDebug.street.lookAt(i), id);
          await sleep(200);
          const { x: scroll } = await look();
          const box = await page.locator('#game canvas').boundingBox();
          const k = box.width / 320;
          await page.mouse.click(box.x + (f.x + f.w / 2 - scroll) * k, box.y + 60 * k);
          await sleep(500);
        };
        await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
        await sleep(800);
        let v = await look();
        check(v.out && !v.room, `the street did not show${small}`);
        check(await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.back}"]`).count() === 1, 'the street button does not say it takes you back in');
        for (const period of size ? ['day'] : ['day', 'night']) {
          await page.evaluate((x) => window.lamplightDebug.scene.setPeriod(x, true), period);
          await sleep(300);
          await shop.shot(join(out, `street-${period}${small}.png`));
        }
        if (!size) {
          // People passing (plan-1.6.md F3): a few by day, and one clicked looks round; nobody deep in the night; in the
          // rain fewer, each under an umbrella.
          const passers = () => page.evaluate(() => {
            const g = window.lamplightDebug.street;
            const left = g.cameras.main.scrollX;
            return g.crowd.passers.filter((p) => p.x >= left && p.x <= left + 320).map((p) => ({ id: p.id, x: p.x - left, y: p.y, pose: p.pose, speed: p.speed }));
          });
          const umbrellas = () => page.evaluate(() => [...window.lamplightDebug.street.drawnPassers.values()].filter((d) => d.umbrella.visible).length);
          await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
          await sleep(1500);
          // Run late at night, the street was first seen in the dark with nobody out, so by day they walk in from the
          // edges, one every few seconds (plan-2.0.md J1): give the first one time to come into view.
          let day = await passers();
          for (let i = 0; i < 16 && !day.length; i++) {
            await sleep(500);
            day = await passers();
          }
          check(day.length >= 1 && day.length <= 5, `by day the street has ${day.length} people in view`);
          const box = await page.locator('#game canvas').boundingBox();
          const k = box.width / 320;
          const one = day[0];
          await page.mouse.click(box.x + one.x * k, box.y + (one.y - 12) * k);
          await sleep(150);
          const looked = await page.evaluate((id) => window.lamplightDebug.street.crowd.passers.find((p) => p.id === id)?.pose, one.id);
          check(looked === 'glance', `a clicked passer does not look round: ${looked}`);
          await shop.shot(join(out, 'street-crowd-day.png'));
          // Two in the morning, whatever the clock says: run between seven and eleven in the evening, the night the street
          // shows is the evening's own (crowd.ts hourOf), and a few people are rightly still out.
          await page.evaluate(() => {
            const g = window.lamplightDebug.street;
            window.streetHour = g.hour;
            g.hour = () => 2;
            window.lamplightDebug.scene.setPeriod('night', true);
          });
          let night = await passers();
          for (let i = 0; i < 60 && night.length; i++) { await sleep(500); night = await passers(); }
          const said = await page.evaluate(() => { const g = window.lamplightDebug.street; return `hour ${g.hour()}, clock ${new Date().toTimeString().slice(0, 5)}, ${g.outside().sky}`; });
          check(night.length === 0, `deep in the night ${night.length} people are still out (${said}): ${night.map((p) => `${p.id} at ${Math.round(p.x)} ${p.pose} ${p.speed}`).join('; ')}`);
          await shop.shot(join(out, 'street-crowd-night.png'));
          await page.evaluate(() => { window.lamplightDebug.street.hour = window.streetHour; });
          await page.evaluate(() => { window.lamplightDebug.scene.setPeriod('day', true); window.lamplightDebug.scene.setWeather('rain', null, false); });
          let wet = await passers();
          for (let i = 0; i < 30 && !wet.length; i++) { await sleep(500); wet = await passers(); }
          await sleep(1500);
          wet = await passers();
          check(wet.length >= 1 && wet.length <= 2, `in the rain the street has ${wet.length} people in view`);
          check(wet.every((p) => p.pose !== 'walk' || p.speed === 45), `in the rain they do not hurry: ${JSON.stringify(wet)}`);
          check(await umbrellas() === (await page.evaluate(() => window.lamplightDebug.street.crowd.passers.length)), 'not everyone out in the rain has an umbrella');
          await shop.shot(join(out, 'street-crowd-rain.png'));
          await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
        }
        await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
        for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
        await sleep(200);
        const along = await look();
        check(along.x > v.x, 'the arrow keys do not move along the street');
        await clickFront('cafe');
        v = await look();
        check(!v.out && v.room && v.same, `going in at the cafe did not bring the room back on the same page: ${JSON.stringify(v)} ${await page.evaluate(() => document.elementFromPoint(innerWidth * 0.25, innerHeight * 0.33)?.className)}`);
        await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
        await sleep(500);
        await page.keyboard.press('Escape');
        await sleep(500);
        v = await look();
        check(!v.out && v.room && v.same, 'Escape on the street did not bring me back inside');
        if (!size) {
          // An errand (D1, second half): Xiaoju in the inset, and the same Xiaoju out on the town's street. She is sent
          // out directly; how commissions send her is the apprentice scenario's.
          await page.evaluate(() => { void window.lamplightDebug.scene.walkTo('xiaoju', 'door'); });
          let w = null;
          for (let i = 0; i < 60 && !(w && w.alpha === 1); i++) {
            await sleep(500);
            w = await page.evaluate(() => window.lamplightDebug.scene.streetWalker());
          }
          check(w && w.actor === 'xiaoju', `Xiaoju did not go out on the street: ${JSON.stringify(w)}`);
          await shop.shot(join(out, 'street-inset.png'));
          await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
          await sleep(600);
          const seen = await page.evaluate(() => {
            const g = window.lamplightDebug.street;
            // The one out on an errand, not a neighbour waiting with a story (D4).
            const s = g.seen;
            return s ? { visible: s.visible, x: s.x, y: s.y, cam: g.cameras.main.scrollX, inset: window.lamplightDebug.scene.streetWalker() } : null;
          });
          await shop.shot(join(out, 'street-errand.png'));
          check(seen && seen.visible && seen.x >= seen.cam && seen.x <= seen.cam + 320, `Xiaoju out on an errand was not in view on the street: ${JSON.stringify(seen)}`);
          // Read a frame or two apart while she walks: a few pixels.
          check(seen && Math.abs(seen.x - seen.inset.x) < 8 && Math.abs(seen.y - seen.inset.y) < 8, `the street and the inset show her in different places: ${JSON.stringify(seen)}`);
          await page.keyboard.press('Escape');
          await sleep(300);
        }
      } finally { await shop.close(); }
    }
  },

  /**
   * The river street (plan-2.0.md J1): along the first street with the arrow keys, over the bridge, to the end of the
   * riverbank; the florist and the bookshop say they are not open yet; by day, by night and in the rain; back in at the
   * cafe's front.
   */
  // plan-2.0.md J2: the flower shop and the bookshop, each kept by one person, who says a word as you walk in.
  async rivershops(lang, out) {
    const L = locale(lang);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const here = (ids) => page.evaluate((ids) => Object.fromEntries(ids.map((a) => [a, window.lamplightDebug.scene.anchorOf(a)])), ids);
    try {
      await sleep(2500);
      for (const [id, keeper] of [['flowershop', 'fangjie'], ['bookshop', 'jianbo']]) {
        await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), id);
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== id; await sleep(300));
        const hello = await greeted(page, lang, id, keeper);
        check(hello !== null, `${keeper} said nothing from shop_in walking into the ${id}`);
        await shop.shot(join(out, `${id}-hello.png`));
        await sleep(2500);
        check(await room() === id, `did not go into the ${id}: ${await room()}`);
        const who = await here([keeper, 'adeng', 'xiaoju', 'laoshi']);
        check(who[keeper] !== null && who.adeng === null && who.xiaoju === null && who.laoshi === null, `who is in the ${id}: ${JSON.stringify(who)}`);
        check(await page.evaluate((k) => window.lamplightDebug.scene.textures.exists(k), keeper), `${L.actors[keeper]} has no picture`);
        await shop.shot(join(out, `${id}-in.png`));
      }
      // Nobody is sent here with work until J4; a while in the quiet shop, and the keeper still stands in it alone.
      await sleep(4000);
      const later = await here(['jianbo', 'adeng', 'xiaoju']);
      check(later.jianbo !== null && later.adeng === null && later.xiaoju === null, `who is in the bookshop later: ${JSON.stringify(later)}`);
    } finally { await shop.close(); }
  },

  /**
   * The river street's things and its year (plan-2.0.md J15). A click on the bench, the tower and the dock says a line
   * on the street's note, the bench going round its lines. At dawn the old angler sits on the dock and speaks when
   * clicked; by day the dock is empty and says when to come. The street dresses for spring, autumn, a winter's snow and
   * the festivals: blossom, red leaves, snow on the roofs and the bench, lanterns on the bridge, a rabbit lantern on the
   * bench.
   */
  async riverside(lang, out) {
    const L = locale(lang);
    const T = L.ui.riverside.things;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const look = (x) => page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, x);
    const turn = async (season, sky, holiday, period) => {
      await page.evaluate(([s, k, h, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(s);
        scene.setWeather(k, h, false);
        scene.setPeriod(p, true);
      }, [season, sky, holiday, period]);
      await sleep(900);
    };
    const touch = async (id) => {
      check(await page.evaluate((t) => window.lamplightDebug.street.touchThing(t), id), `nothing to click for ${id}`);
      await sleep(250);
      return note();
    };
    try {
      await sleep(2500);
      await turn('summer', 'clear', null, 'day');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await look(town.width + 450);
      await sleep(600);

      // A real click on the bench, where it is drawn: the note says its first line, a second click the next.
      const box = await page.locator('#game canvas').boundingBox();
      const scroll = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
      const scale = box.width / 320;
      await page.mouse.click(box.x + (town.width + 611 - scroll) * scale, box.y + 128 * scale);
      await sleep(250);
      let said = await note();
      check(said === T.bench.plain[0], `the bench said: ${said}`);
      said = await touch('bench');
      check(said === T.bench.plain[1], `the bench a second time: ${said}`);
      said = await touch('tower');
      check(said === T.tower.stopped, `the tower said: ${said}`);
      await shop.shot(join(out, 'riverside-bench.png'));

      // By day nobody is on the dock, and it says when to come.
      await look(town.width + 784 - 320);
      await sleep(300);
      check(!(await page.evaluate(() => window.lamplightDebug.street.river.seen().angler)), 'the angler is out by day');
      said = await touch('dock');
      check(said === T.dock.waiting, `the empty dock said: ${said}`);
      // At dawn the old angler is out on it, and speaks.
      await turn('summer', 'clear', null, 'dawn');
      check(await page.evaluate(() => window.lamplightDebug.street.river.seen().angler), 'no angler on the dock at dawn');
      said = await touch('angler');
      check(said.startsWith(L.ui.riverside.angler) && said.includes(T.angler.summer), `the angler said: ${said}`);
      await shop.shot(join(out, 'riverside-angler.png'));
      // He offers a ride now too (plan-2.0.md J30); not today.
      await page.locator('.ride-no').click();
      // Rain sends the angler home.
      await turn('summer', 'rain', null, 'dawn');
      check(!(await page.evaluate(() => window.lamplightDebug.street.river.seen().angler)), 'the angler stayed out in the rain');

      // The street through the year.
      await page.evaluate(() => window.lamplightDebug.street.lookAt('bookshop'));
      for (const [season, sky, holiday, period, name] of [
        ['spring', 'clear', null, 'day', 'spring'], ['autumn', 'clear', null, 'day', 'autumn'], ['winter', 'snow', null, 'day', 'snow'],
        ['autumn', 'clear', 'mid_autumn', 'dusk', 'mid-autumn'], ['winter', 'clear', 'new_year', 'day', 'new-year'],
      ]) {
        await turn(season, sky, holiday, period);
        for (const id of [season, holiday].filter(Boolean)) check(await page.evaluate((i) => window.lamplightDebug.street.decor.shows(i), id), `${id} is not out on the street`);
        await shot(name);
      }
      // The bench's festival line comes first on its day.
      await turn('autumn', 'clear', 'mid_autumn', 'dusk');
      said = await touch('bench');
      check(said === T.bench.mid_autumn, `the bench at mid-autumn said: ${said}`);
      await look(town.width);
      await turn('winter', 'clear', 'new_year', 'day');
      await shop.shot(join(out, 'riverside-bridge-new-year.png'));
    } finally { await shop.close(); }

    async function shot(name) {
      await look(town.width + 400);
      await sleep(250);
      await shop.shot(join(out, `riverside-${name}-east.png`));
      await look(town.width + 100);
      await sleep(250);
      await shop.shot(join(out, `riverside-${name}-west.png`));
    }
  },

  /**
   * The flower shop's festival orders (plan-2.0.md J38). The day before Christmas's first day three slips lie on Fern's
   * worktable; clicking it opens them. A wrong stem keeps "wrap it" off, "start again" empties your hands, the slip's
   * stems exactly let it be wrapped, and Fern says so. Two are made up; the next day each of those two neighbours comes
   * in for theirs, the pile is gone, both slips are on the wall, and one clicked has Fern read out what was on it.
   */
  async orders(lang, out) {
    const L = locale(lang);
    const O = L.ui.orders;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-12-17T10:00' });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.flowers.orders());
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('winter'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await sleep(1500);
    };
    const fern = (text, ms = 8000) => page.waitForFunction((t) => window.lamplightDebug.scene.isSaying('fangjie', t) || (t.endsWith('*') && window.lamplightDebug.scene.speech.get('fangjie')?.text?.startsWith(t.slice(0, -1))), text, { timeout: ms, polling: 100 }).then(() => true, () => false);
    try {
      await sleep(2500);
      await go('flowershop');
      let s = await state();
      check(s.day === '2027-12-17' && s.today.length === 3 && s.look?.pile === true, `the eve's orders: ${JSON.stringify(s)}`);

      await shop.hotspot(L.sceneText.flowershop.ui.objects.names.table);
      const card = page.locator('.orders-card');
      await card.waitFor({ timeout: 5000 });
      check(await card.locator('.order-slip').count() === 3, `the slips: ${await card.innerText()}`);
      const made = [];
      for (const order of s.today.slice(0, 2)) {
        await card.locator(`.order-slip[data-who="${order.who}"] .order-make`).click();
        const wrap = card.locator('.order-wrap');
        // One stem too many of the first kind: not yet.
        for (let i = 0; i <= order.stems[0].n; i++) await card.locator(`.order-flower[data-flower="${order.stems[0].flower}"]`).click();
        check(await wrap.isDisabled(), 'wrapped with a stem too many');
        await card.locator('.order-again').click();
        for (const stem of order.stems) for (let i = 0; i < stem.n; i++) await card.locator(`.order-flower[data-flower="${stem.flower}"]`).click();
        check(!(await wrap.isDisabled()), `cannot wrap the slip's stems: ${await card.innerText()}`);
        if (!made.length) await shop.shot(join(out, 'orders-card.png'));
        await wrap.click();
        check(await fern(O.wrapped), 'Fern did not say it is wrapped');
        await page.waitForFunction((w) => document.querySelector(`.order-slip[data-who="${w}"][data-made]`), order.who, { timeout: 5000 });
        made.push(order.who);
      }
      await page.keyboard.press('Escape');
      s = await state();
      check(JSON.stringify(s.recs.map((r) => r.who)) === JSON.stringify(made) && s.look.pile === true, `the orders made: ${JSON.stringify(s)}`);

      // The festival's first day: each comes in for theirs.
      await page.evaluate(() => window.lamplightDebug.year.clock('2027-12-18T10:00'));
      await go('bakery');
      await go('flowershop');
      for (let k = 0; k < 2; k++) {
        await page.evaluate(() => window.lamplightDebug.flowers.buyerNow());
        let guest = null;
        for (const end = Date.now() + 30_000; Date.now() < end && !(guest = await page.evaluate(() => window.lamplightDebug.scene.guestId())); await sleep(300));
        check(made.includes(guest), `not one of the orders came in: ${guest}`);
        for (const end = Date.now() + 40_000; Date.now() < end && !(await state()).recs.find((r) => r.who === guest)?.taken; await sleep(400));
        check((await state()).recs.find((r) => r.who === guest)?.taken === '2027-12-18', `${guest}'s order was not collected: ${JSON.stringify(await state())}`);
        for (const end = Date.now() + 20_000; Date.now() < end && await page.evaluate(() => window.lamplightDebug.scene.hasGuest()); await sleep(300));
      }
      s = await state();
      check(s.look.slips === 2 && s.look.pile === false, `the wall and the worktable: ${JSON.stringify(s.look)}`);
      const label = O.wall.replace('{who}', L.guests[made[0]]).replace('{holiday}', O.holidays.christmas);
      await shop.hotspot(label);
      check(await fern(O.read.replace('{stems}', '*')), `Fern did not read the slip: ${await page.evaluate(() => window.lamplightDebug.scene.speech.get('fangjie')?.text ?? null)}`);
      await shop.shot(join(out, 'orders-wall.png'));
    } finally { await shop.close(); }
  },

  /**
   * The book club's empty stool (plan-2.0.md J42). Mid-evening at the club the fourth stool answers a click: you sit on
   * it, as yourself. Once each reader has had a turn, the one beside you asks whether you have read the guide's book; you
   * answer, they reply, and the evening is written down. Clicked again you get up; at good night the stool closes.
   */
  async clubstool(lang, out) {
    const L = locale(lang);
    const C = L.ui.club;
    const memory = JSON.stringify({
      commissions: [{ id: 'c1775000000000', title: lang === 'en' ? 'Walden guide' : '读书会提纲', date: '2027-04-01', result: 'done', choices: {}, folder: 'C:/nowhere',
        form: { want: lang === 'en' ? 'A discussion guide for Walden, for eight people' : '帮我为《瓦尔登湖》的读书会写一份讨论提纲，大概八人', template: 'bookclub' } }],
      stuckNotes: [], greeted: 'c1',
      shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 1, grown: [] } }, street: [], stories: {} } },
    });
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-04-16T18:20' });
    const { page } = shop;
    const club = () => page.evaluate(() => window.lamplightDebug.books.club());
    const tick = (iso) => page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso);
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const until = async (what, test, ms = 20_000) => {
      let last;
      for (const end = Date.now() + ms; Date.now() < end; await sleep(300)) if (test((last = await club()))) return last;
      throw new Error(`${what}: ${JSON.stringify(last)}`);
    };
    const title = lang === 'en' ? 'Walden' : '瓦尔登湖';
    try {
      await sleep(2500);
      await tick('2027-04-16T18:20:00');
      await page.evaluate(() => window.lamplightDebug.street.onFront('bookshop', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'bookshop'; await sleep(300));
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      let c = await until('they are not seated', (x) => (x.table ?? []).filter((r) => r.seated).length === 3);
      check(c.beat.phase === 'talk' && !c.seated, `before sitting: ${JSON.stringify(c)}`);

      // Sit on the empty stool.
      await shop.hotspot(C.stool);
      c = await until('you did not sit down', (x) => x.seated, 4000);
      check(c.you && c.you.sat === c.beat.turn && !c.you.asked, `sat down: ${JSON.stringify(c.you)}`);
      await shop.shot(join(out, 'clubstool-sat.png'));

      // A round later the reader beside you asks.
      await tick('2027-04-16T18:21:40');
      const ask = page.locator('.club-ask');
      await ask.waitFor({ timeout: 8000 });
      const question = C.ask.replace('{book}', title);
      check((await ask.innerText()).includes(question), `the question: ${await ask.innerText()}`);
      c = await club();
      const asker = c.readers[1];
      check(c.table.find((r) => r.id === asker)?.speech === question, `who asked: ${JSON.stringify(c.table)}`);
      check(await ask.locator('.club-answer').count() === 3, 'not three answers');
      await shop.shot(join(out, 'clubstool-ask.png'));
      await ask.locator('.club-answer[data-answer="half"]').click();
      c = await until('no reply', (x) => x.table.find((r) => r.id === asker)?.speech === C.replies.half, 4000);
      await sleep(500);
      const nights = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop?.town?.clubNights;
      check(JSON.stringify(nights) === JSON.stringify([{ day: '2027-04-16', book: title, answer: 'half' }]), `the evening kept: ${JSON.stringify(nights)}`);

      // Up again, and at good night the stool closes.
      await shop.hotspot(C.stool);
      c = await until('you did not get up', (x) => !x.seated, 3000);
      await shop.hotspot(C.stool);
      await until('you did not sit again', (x) => x.seated, 3000);
      check((await club()).you.asked, 'asked twice in one night');
      await tick('2027-04-16T19:59:00');
      await until('still on the stool at good night', (x) => !x.seated, 8000);
    } finally { await shop.close(); }
  },

  /**
   * The bookshop's library card (plan-2.0.md J41). Two books borrowed and back: the catalogue's "library card" shows
   * both, the newer on top, each with the day it went home and came back. Back to the books, the third goes home, Uncle
   * Page marks it, and the card has it on top with the day it is due.
   */
  async libcard(lang, out) {
    const L = locale(lang);
    const C = L.ui.libcard;
    const lists = [['历史书单', 'History list', '想读点历史方面的书'], ['自然书单', 'Nature list', 'books about birds and insects']];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: lists.map(([zh, en, want], i) => ({ id: `c${1772000000000 + i * 86400000}`, title: lang === 'en' ? en : zh, date: `2027-03-0${i + 1}`, result: 'done', choices: {}, folder: 'C:/nowhere', form: { want, template: 'booklist' } })),
        stuckNotes: [], greeted: 'c1',
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 2, grown: [] } }, street: [], stories: {},
          loans: [{ book: 'shiji', day: '2027-02-01', back: '2027-02-08' }, { book: 'walden', day: '2027-02-10', back: '2027-02-17' }] } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-03-11T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    try {
      await sleep(2500);
      await page.evaluate(() => window.lamplightDebug.street.onFront('bookshop', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'bookshop'; await sleep(300));
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
      await shop.hotspot(L.sceneText.bookshop.ui.objects.names.shelf);
      const card = page.locator('.catalogue-card');
      await card.waitFor({ timeout: 5000 });
      const button = card.locator('.catalogue-libcard');
      check((await button.innerText()) === C.open, `the card button: ${await button.innerText()}`);
      await button.click();
      let rows = card.locator('.libcard-row');
      check(await rows.count() === 2 && await rows.first().getAttribute('data-book') === 'walden' && await rows.nth(1).getAttribute('data-book') === 'shiji', `the card: ${await card.innerText()}`);
      check((await rows.first().innerText()).includes(L.ui.books.titles.walden.title) && await card.locator('.catalogue-turn').isHidden(), `the first row: ${await rows.first().innerText()}`);
      check((await button.innerText()) === C.close, 'no way back to the books');
      await shop.shot(join(out, 'libcard-card.png'));

      // Back to the books; the third goes home and Uncle Page marks it.
      await button.click();
      await card.locator('.book-borrow').first().waitFor({ timeout: 3000 });
      const book = await card.locator('.book-borrow').first().getAttribute('data-book');
      await card.locator('.book-borrow').first().click();
      const said = await page.waitForFunction((t) => window.lamplightDebug.scene.isSaying('jianbo', t), C.marks['3'], { timeout: 8000, polling: 100 }).then(() => true, () => false);
      check(said, `Uncle Page did not mark the third book: ${await page.evaluate(() => window.lamplightDebug.scene.speech.get('jianbo')?.text ?? null)}`);
      const again = page.locator('.catalogue-card');
      await again.locator('.catalogue-libcard').click();
      rows = again.locator('.libcard-row');
      check(await rows.count() === 3 && await rows.first().getAttribute('data-book') === book && await rows.first().getAttribute('data-out') === 'true', `after borrowing: ${await again.innerText()}`);
      await shop.shot(join(out, 'libcard-third.png'));
    } finally { await shop.close(); }
  },

  /**
   * Pressed flowers (plan-2.0.md J40). The bunch at home, a rose and a carnation in the jug: clicked while the carnation
   * is still open there is nothing to press; the next day both have wilted, so the card offers to press them, and once
   * pressed the table is clear and the record's last page has both, each with its slip. Then, on the first day Fern's
   * stand has a kind wilting, she presses a stem of it for you as you come in.
   */
  /**
   * The shop's guestbook (plan-2.0.md J47). It lies open on the home shop's counter. On the Lantern Festival Auntie Olive
   * drops in and writes the festival's line in it, once that day; the book opens at the latest day, pages back to the day
   * before, and the town's record has a page of its latest lines. In the study it lies on the left-hand desk.
   */
  async guestbook(lang, out) {
    const L = locale(lang);
    const G = L.ui.guestbook;
    const C = L.ui.chronicle;
    const before = [{ day: '2027-02-18', who: 'postman', n: 1 }, { day: '2027-02-18', who: 'granny', n: 2 }];
    const memory = (scene) => JSON.stringify({ commissions: [], stuckNotes: [], greeted: 'c1',
      shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {}, guestbook: before } } });
    const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory('cafe') });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-02-20T10:00', debug: true });
    const { page } = shop;
    const book = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.guestbook;
    try {
      await page.evaluate(() => window.lamplightDebug.books.sync());
      await page.waitForFunction(() => window.lamplightDebug.guestbook.shown(), null, { timeout: 15_000 });
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
      await shop.shot(join(out, 'guestbook-counter.png'));

      // Auntie Olive drops in on the Lantern Festival: the festival's line, written once.
      // Someone else may have dropped in first (Granny Chen with the year's chapter); each writes their own line, and
      // Auntie Olive comes once the shop is clear.
      const olive = () => book().filter((e) => e.who === 'baker' && e.day === '2027-02-20');
      for (const end = Date.now() + 60_000; Date.now() < end && olive().length === 0; await sleep(1000)) {
        if (!(await page.evaluate(() => window.lamplightDebug.scene.hasGuest()))) await page.evaluate(() => window.lamplightDebug.welcome('baker'));
      }
      const wrote = olive()[0];
      check(olive().length === 1 && wrote.holiday === 'lantern', `the book: ${JSON.stringify(book())}`);
      check(await page.evaluate(() => window.lamplightDebug.guestbook.sign('baker')) === null, 'she wrote twice in a day');
      await page.evaluate(() => window.lamplightDebug.scene.sendGuestAway());
      await page.waitForFunction(() => !window.lamplightDebug.scene.hasGuest(), null, { timeout: 15_000 });

      // The book on the counter opens at today, her line in it.
      const card = page.locator('.guestbook-card');
      for (let i = 0; i < 5 && (await card.count()) === 0; i++) { await shop.hotspot(G.label); await sleep(600); }
      check(await card.getAttribute('data-day') === '2027-02-20', `the book opened at ${await card.getAttribute('data-day')}`);
      const line = G.holidays.lantern[wrote.n];
      check((await card.innerText()).includes(line) && (await card.innerText()).includes(L.guests.baker), `today's page: ${await card.innerText()}`);
      const font = await card.locator('.guestbook-line').first().evaluate((e) => getComputedStyle(e).fontFamily);
      check(font.includes('Lamplight Hand'), `not in the hand: ${font}`);
      await shop.shot(join(out, 'guestbook-today.png'));
      await card.locator('.guestbook-prev').click();
      await page.waitForFunction(() => document.querySelector('.guestbook-card')?.getAttribute('data-day') === '2027-02-18', null, { timeout: 5000 });
      const back = await page.locator('.guestbook-card').innerText();
      check(back.includes(G.lines.postman[1]) && back.includes(G.lines.granny[2]) && back.includes(L.guests.granny), `the day before: ${back}`);
      await shop.shot(join(out, 'guestbook-before.png'));
      await page.keyboard.press('Escape');

      // The record's page: the latest first.
      const rec = page.locator('.chronicle-card');
      for (let i = 0; i < 5 && (await rec.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
      for (let i = 0; i < 14 && (await rec.getAttribute('data-part')) !== 'guestbook'; i++) { await rec.locator('.chronicle-next').click(); await sleep(200); }
      check(await rec.getAttribute('data-part') === 'guestbook' && (await rec.locator('.chronicle-part').innerText()).includes(C.parts.guestbook), 'no guestbook page in the record');
      const rows = rec.locator('.chronicle-guestbook');
      check(await rows.count() === book().length && (await rec.innerText()).includes(line) && (await rows.last().innerText()).includes(G.lines.postman[1]), `the record's page: ${await rec.innerText()}`);
      await shop.shot(join(out, 'guestbook-record.png'));
    } finally { await shop.close(); }

    // In the study it lies on the left-hand desk.
    const study = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { scene: 'study' }), 'memory.json': memory('study') }), speed: SPEED, clock: '2027-02-20T10:00', debug: true });
    try {
      await study.page.evaluate(() => window.lamplightDebug.books.sync());
      await study.page.waitForFunction(() => window.lamplightDebug.guestbook.shown(), null, { timeout: 15_000 });
      await study.page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
      for (let i = 0; i < 3 && (await study.page.locator('#ui > .card').count()) > 0; i++) { await study.page.keyboard.press('Escape'); await sleep(400); }
      await study.shot(join(out, 'guestbook-study.png'));
    } finally { await study.close(); }
  },

  async pressed(lang, out) {
    const L = locale(lang);
    const P = L.ui.pressed;
    const B = L.ui.bouquet;
    const C = L.ui.chronicle;
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [],
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { flowershop: { done: 2, grown: [] } }, street: [], stories: {},
          bouquet: { day: '2027-05-02', vase: 'jug', stems: [{ flower: 'rose', came: '2027-05-01' }, { flower: 'carnation', came: '2027-05-01' }] } } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-05-06T10:00' });
    const { page } = shop;
    const town = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 20_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
    };
    const labels = () => page.evaluate(() => [...document.querySelectorAll('button.hotspot:not([hidden])')].map((b) => b.getAttribute('aria-label')));
    try {
      await sleep(2500);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      // The carnation is still open: a word about the bunch, nothing to press.
      await shop.hotspot(B.label);
      await sleep(1200);
      check(await page.locator('.press-card').count() === 0, 'a press card for a bunch not all wilted');

      // The next day both have wilted.
      await page.evaluate(() => window.lamplightDebug.year.clock('2027-05-07T10:00'));
      // The table at home is looked at again once a minute; now, instead of waiting.
      await page.evaluate(() => window.lamplightDebug.books.sync());
      await sleep(1500);
      await shop.hotspot(B.label);
      const card = page.locator('.press-card');
      await card.waitFor({ timeout: 5000 });
      check((await card.innerText()).includes(P.intro) && await card.locator('.bouquet-piece').count() === 3, `the press card: ${await card.innerText()}`);
      await shop.shot(join(out, 'pressed-card.png'));
      await card.locator('.press-go').click();
      await page.waitForFunction((t) => document.querySelector('.press-note')?.textContent === t, P.done, { timeout: 5000 });
      let t = town();
      check(t.bouquet === undefined && JSON.stringify(t.pressed) === JSON.stringify([{ id: 'rose', date: '2027-05-07', n: 1 }, { id: 'carnation', date: '2027-05-07', n: 1 }]), `pressed: ${JSON.stringify(t)}`);
      await page.keyboard.press('Escape');
      for (const end = Date.now() + 3000; Date.now() < end && (await labels()).includes(B.label); await sleep(200));
      check(!(await labels()).includes(B.label), 'the bunch is still on the table');

      // The record's last page.
      const book = page.locator('.chronicle-card');
      for (let i = 0; i < 5 && (await book.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
      for (let i = 0; i < 12 && (await book.getAttribute('data-part')) !== 'pressed'; i++) { await book.locator('.chronicle-next').click(); await sleep(200); }
      check(await book.getAttribute('data-part') === 'pressed' && (await book.locator('.chronicle-part').innerText()).includes(C.parts.pressed), 'no pressed flowers page');
      check(await book.locator('.chronicle-pressed').count() === 2 && (await book.innerText()).includes(C.pressedCount.replace('{n}', '1')), `the page: ${await book.innerText()}`);
      await shop.shot(join(out, 'pressed-page.png'));
      await page.keyboard.press('Escape');

      // Fern: the first day her stand has a kind wilting, she presses a stem of it as you come in.
      let gift = null;
      for (let d = 8; d < 20 && !gift?.flower; d++) {
        const day = `2027-05-${String(d).padStart(2, '0')}`;
        await page.evaluate((iso) => window.lamplightDebug.year.clock(iso), `${day}T10:00`);
        await go('bakery');
        await page.evaluate(() => window.lamplightDebug.books.sync());
        gift = await page.evaluate(() => window.lamplightDebug.flowers.pressGift());
        check(gift.day === day, `the flower shop's day: ${JSON.stringify(gift)}`);
      }
      check(gift?.flower, 'no day with a kind wilting on the stand');
      await go('flowershop');
      const name = L.ui.flowers.names[gift.flower];
      const line = P.fern.replace('{flower}', lang === 'en' ? name.toLowerCase() : name);
      check(await page.waitForFunction((x) => window.lamplightDebug.scene.isSaying('fangjie', x), line, { timeout: 8000, polling: 100 }).then(() => true, () => false), `Fern did not say: ${line}`);
      t = town();
      check(t.pressedGift === gift.day && t.pressed.find((p) => p.id === gift.flower)?.n >= 1, `Fern's stem: ${JSON.stringify(t)}`);
      await shop.shot(join(out, 'pressed-fern.png'));
    } finally { await shop.close(); }
  },

  /**
   * The book club's Friday evening (plan-2.0.md J39). A guide for Walden was made, so at six by the shop's clock three
   * neighbours come into the bookshop one by one and sit at the ends of the reading table; Uncle Page opens with the book
   * and they take turns. A reader clicked says their line again; coming back into the shop mid-evening they are already
   * seated; the bookshop's board says which book tonight; a minute before eight Uncle Page says good night and they go.
   * Nothing on Saturday.
   */
  async bookclub(lang, out) {
    const L = locale(lang);
    const C = L.ui.club;
    const B = L.ui.boards;
    const memory = JSON.stringify({
      commissions: [{ id: 'c1775000000000', title: lang === 'en' ? 'Walden guide' : '读书会提纲', date: '2027-04-01', result: 'done', choices: {}, folder: 'C:/nowhere',
        form: { want: lang === 'en' ? 'A discussion guide for Walden, for eight people' : '帮我为《瓦尔登湖》的读书会写一份讨论提纲，大概八人', template: 'bookclub' } }],
      stuckNotes: [], greeted: 'c1',
      shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 1, grown: [] } }, street: [], stories: {} } },
    });
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory }), speed: SPEED, clock: '2027-04-16T17:50' });
    const { page } = shop;
    const club = () => page.evaluate(() => window.lamplightDebug.books.club());
    const tick = (iso) => page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso);
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
    };
    const until = async (what, test, ms = 30_000) => {
      let last;
      for (const end = Date.now() + ms; Date.now() < end; await sleep(400)) if (test((last = await club()))) return last;
      throw new Error(`${what}: ${JSON.stringify(last)}`);
    };
    const uncle = (text, ms) => page.waitForFunction((t) => window.lamplightDebug.scene.isSaying('jianbo', t), text, { timeout: ms, polling: 100 }).then(() => true, () => false);
    const seated = (c) => (c.table ?? []).filter((r) => r.seated);
    const title = lang === 'en' ? 'Walden' : '瓦尔登湖';
    try {
      await sleep(2500);
      await go('bookshop');
      // In well before six, so that the table has been seen empty and the first one walks in.
      await sleep(6000);
      await tick('2027-04-16T17:59:56');
      let c = await club();
      check(c.beat === null && (c.table ?? []).length === 0, `a club before six: ${JSON.stringify(c)}`);
      check(c.book?.title === title, `the guide's book: ${JSON.stringify(c.book)}`);
      const readers = c.readers;

      // Six o'clock: in they come, one by one, to the first three stools.
      c = await until('nobody came in', (x) => (x.table ?? []).length >= 1, 20_000);
      check(c.table[0].id === readers[0] && !c.table[0].seated, `the first one in: ${JSON.stringify(c.table)}`);
      c = await until('they did not all sit down', (x) => seated(x).length === 3, 60_000);
      check(JSON.stringify(seated(c).map((r) => r.id)) === JSON.stringify(readers) && JSON.stringify(seated(c).map((r) => r.seat)) === '[0,1,2]', `who sits where: ${JSON.stringify(c.table)}`);
      check(await uncle(C.open.replace('{book}', title), 30_000), 'Uncle Page did not open with the book');

      // Then they take turns, the first reader first.
      c = await until('nobody said a line', (x) => (x.table ?? []).some((r) => r.speech), 40_000);
      const speaking = c.table.find((r) => r.speech);
      check(speaking.id === readers[0] && C.remarks.includes(speaking.speech), `the first line: ${JSON.stringify(c.table)}`);
      await shop.shot(join(out, 'bookclub-table.png'));
      // Said again when clicked, once the bubble has gone.
      await until('the bubble did not go', (x) => !x.table.find((r) => r.id === readers[0]).speech, 15_000);
      await shop.hotspot(L.guests[readers[0]]);
      c = await until('the clicked reader said nothing', (x) => !!x.table.find((r) => r.id === readers[0]).speech, 3000);
      check(c.table.find((r) => r.id === readers[0]).speech === speaking.speech, `said again: ${JSON.stringify(c.table)}`);

      // Away and back mid-evening: already seated.
      await tick('2027-04-16T18:40:00');
      await go('bakery');
      await go('bookshop');
      // The first look at the table finds all three sitting: nobody walks in from the door.
      c = await until('nobody at the table', (x) => (x.table ?? []).length > 0, 8000);
      check(seated(c).length === 3 && c.beat?.phase === 'talk', `back in the shop: ${JSON.stringify(c)}`);

      // The board outside says which book tonight.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.street.touchBoard('bookshop')), 'nothing to click for the bookshop board');
      await sleep(250);
      const note = await page.locator('.street-note').innerText().catch(() => '');
      check(note === B.say.bookshop.replace('{line}', B.bookshop.club.replace('{book}', title)), `the bookshop's board: ${note}`);

      // Good night, and they go one by one.
      await go('bookshop');
      await tick('2027-04-16T19:58:50');
      check(await uncle(C.close, 30_000), 'Uncle Page did not say good night');
      c = await until('they did not all go', (x) => (x.table ?? []).length === 0, 60_000);
      check(c.beat === null || c.beat.phase === 'leave', `after the club: ${JSON.stringify(c.beat)}`);
      await shop.shot(join(out, 'bookclub-after.png'));

      // Saturday evening: nobody.
      await tick('2027-04-17T18:30:00');
      await sleep(3000);
      c = await club();
      check(c.beat === null && (c.table ?? []).length === 0, `a club on Saturday: ${JSON.stringify(c)}`);
    } finally { await shop.close(); }
  },

  /**
   * Uncle Page's round for old books (plan-2.0.md J37). On a Wednesday at three by the shop's clock he pushes his cart
   * out: on the street it is him walking, stopping at the post office, the bakery, the studio and the print shop in
   * turn, the cart piled up after the first. Meanwhile the bookshop is empty; once he is back he is at his place again,
   * the shelf has a cubby collected today, and the next neighbour in buys from it.
   */
  async bookround(lang, out) {
    const L = locale(lang);
    // One book list made, so the bookshop has a shelf going.
    const memory = JSON.stringify({
      commissions: [{ id: 'c1775000000000', title: lang === 'en' ? 'History list' : '历史书单', date: '2027-04-01', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'history', template: 'booklist' } }],
      stuckNotes: [], greeted: 'c1',
      shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 1, grown: [] } }, street: [], stories: {} } },
    });
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory }), speed: SPEED, clock: '2027-04-14T14:58' });
    const { page } = shop;
    const round = () => page.evaluate(() => window.lamplightDebug.books.round());
    const tick = (iso) => page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso);
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
    };
    const until = async (what, test, ms = 30_000) => {
      let last;
      for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) if (test((last = await round()))) return last;
      throw new Error(`${what}: ${JSON.stringify(last)}`);
    };
    const at = (s) => `2027-04-14T15:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await tick('2027-04-14T14:58:00');
      let r = await round();
      check(r.walk === null, `out before three: ${JSON.stringify(r.walk)}`);
      check(r.shelf.at(-1)?.collected && r.shelf.at(-1).day === '2027-04-07', `last week's cubby: ${JSON.stringify(r.shelf)}`);

      // On the street: him and his cart, door by door.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      const stops = [];
      let full = null;
      for (let s = 0; s <= 6 * 60; s += 4) {
        await tick(at(s));
        await sleep(60);
        r = await round();
        if (!r.walk) break;
        if (r.walk.stopped && stops.at(-1) !== r.walk.stopped) {
          stops.push(r.walk.stopped);
          if (stops.length === 1) {
            await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x - 160; }, r.walk.x);
            await sleep(500);
            const st = await round();
            check(st.street?.stopped === 'post', `not drawn at the post office: ${JSON.stringify(st.street)}`);
            check(await page.evaluate(() => window.lamplightDebug.street.strolling?.who) === 'bookseller', 'someone else is walking');
            await shop.shot(join(out, 'bookround-street.png'));
          }
        }
        if (stops.length && !r.walk.stopped && full === null) full = r.walk.full;
      }
      check(JSON.stringify(stops) === JSON.stringify(['post', 'bakery', 'studio', 'print']), `the stops: ${JSON.stringify(stops)}`);
      check(full === true, 'the cart was not full after the first stop');

      // The bookshop while he is out, and when he is back.
      await tick(at(30));
      await go('bookshop');
      await until('Uncle Page did not go out', (x) => x.out === null);
      await tick('2027-04-14T15:20:00');
      r = await until('Uncle Page did not come back', (x) => x.out !== null && x.shelf.at(-1)?.day === '2027-04-14');
      const fresh = r.shelf.at(-1).books;
      check(fresh.length === 4, `the cubby collected today: ${JSON.stringify(r.shelf)}`);
      await sleep(2000);
      await shop.shot(join(out, 'bookround-back.png'));
      await page.evaluate(() => window.lamplightDebug.books.visitNow());
      let coming = null;
      for (const end = Date.now() + 30_000; Date.now() < end && !(coming = await page.evaluate(() => window.lamplightDebug.books.visiting())); await sleep(300));
      check(coming && fresh.includes(coming.book), `the neighbour did not pick from the new cubby: ${JSON.stringify(coming)} of ${JSON.stringify(fresh)}`);
    } finally { await shop.close(); }
  },

  /**
   * The river shops' blackboards (plan-2.0.md J36). Both stand on the pavement; a real click on the flower shop's reads
   * the flowers that came in today (or that all are on the stand), the same twice; the bookshop's, with no book list
   * yet, says it is waiting for one; on a festival each says the festival's line.
   */
  async boards(lang, out) {
    const L = locale(lang);
    const B = L.ui.boards;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-04-12T10:00' });
    const { page } = shop;
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const day = (holiday) => page.evaluate((h) => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', h, false); s.setPeriod('day', true); }, holiday);
    const read = async (b) => {
      check(await page.evaluate((x) => window.lamplightDebug.street.touchBoard(x), b), `nothing to click for the ${b} board`);
      await sleep(250);
      return note();
    };
    const said = (b, line) => B.say[b].replace('{line}', line);
    const literal = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      await sleep(2500);
      await day(null);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, town.width + 220);
      await sleep(600);
      const drawn = await page.evaluate(() => window.lamplightDebug.street.children.list.filter((o) => o.texture?.key === 'river-boards' && o.visible).length);
      check(drawn === 2, `boards drawn: ${drawn}`);

      // A real click where the flower shop's board is drawn.
      const box = await page.locator('#game canvas').boundingBox();
      const scroll = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
      const scale = box.width / 320;
      await page.mouse.click(box.x + (town.width + 268 + 7 - scroll) * scale, box.y + (112 + 9) * scale);
      await sleep(300);
      const flowers = await note();
      const fresh = new RegExp(`^${literal(said('flowershop', B.flowershop.fresh)).replace('\\{flowers\\}', '.+')}$`);
      check(fresh.test(flowers) || flowers === said('flowershop', B.flowershop.none), `the flower shop's board: ${flowers}`);
      check(await read('flowershop') === flowers, `a second look: ${await note()}`);
      check(await read('bookshop') === said('bookshop', B.bookshop.none), `the bookshop's board: ${await note()}`);
      await shop.shot(join(out, 'boards.png'));

      await day('christmas');
      await sleep(600);
      check(await read('flowershop') === said('flowershop', B.flowershop.holiday.christmas), `Christmas at the flower shop: ${await note()}`);
      check(await read('bookshop') === said('bookshop', B.bookshop.holiday.christmas), `Christmas at the bookshop: ${await note()}`);
    } finally { await shop.close(); }
  },

  /**
   * Feeding the ducks (plan-2.0.md J35). In the bakery the first time today Auntie Olive hands over a bag of crusts, and
   * the corner says five handfuls. On the river street a click on the water scatters one: two ducks come in the rain,
   * four on a fine day, round the crumbs. The last handful says come back tomorrow, then the bag is empty, and back in
   * the bakery the same day there is no second bag.
   */
  async ducks(lang, out) {
    const L = locale(lang);
    const D = L.ui.ducks;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-04-12T10:00' });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.ducks.state());
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const sky = (k) => page.evaluate((w) => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather(w, null, false); s.setPeriod('day', true); }, k);
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const bag = (left) => D.bag.replace('{left}', String(left));
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
    };
    // Where the crumbs fall: the middle of the river's click box, in the river street's own picture.
    const AT = 112 + 672 / 2;
    const scatter = async () => {
      check(await page.evaluate(() => window.lamplightDebug.street.touchThing('river')), 'nothing to click on the river');
      await sleep(250);
      return note();
    };
    const ducksAt = async () => {
      await sleep(3200);
      const river = (await state()).river;
      return { crumbs: river.things.filter((t) => t.kind === 'crumbs'), ducks: river.things.filter((t) => t.kind === 'duck') };
    };
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      check((await state()).chip === null, `a bag before the bakery: ${JSON.stringify(await state())}`);

      await go('bakery');
      const gives = Object.values(D.give).flat();
      const said = await page.waitForFunction((g) => g.includes(window.lamplightDebug.scene.speech.get('guiyi')?.text), gives, { timeout: 8000, polling: 100 }).then(() => true, () => false);
      check(said, `Auntie Olive said: ${await page.evaluate(() => window.lamplightDebug.scene.speech.get('guiyi')?.text ?? null)}`);
      await sleep(600);
      check((await state()).chip === bag(5), `the bag: ${JSON.stringify(await state())}`);
      check((await state()).bag?.left === 5, `the bag kept: ${JSON.stringify(await state())}`);
      await shop.shot(join(out, 'ducks-bakery.png'));

      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, town.width + 300);
      await sleep(600);

      // In the rain two come.
      await sky('rain');
      await sleep(600);
      check(await scatter() === D.scatter.rain, `the rain's word: ${await note()}`);
      let seen = await ducksAt();
      check(seen.crumbs.length === 1 && seen.crumbs[0].x === AT, `the crumbs in the rain: ${JSON.stringify(seen)}`);
      check(seen.ducks.length === 2 && seen.ducks.every((d) => Math.abs(d.x - AT) <= 12), `two ducks at the crumbs: ${JSON.stringify(seen)}`);
      check((await state()).chip === bag(4), `four left: ${(await state()).chip}`);
      await sleep(7500);

      // On a fine day four, all round the crumbs.
      await sky('clear');
      await sleep(600);
      check(D.scatter.plain.includes(await scatter()), `a fine day's word: ${await note()}`);
      seen = await ducksAt();
      check(seen.ducks.length === 4 && seen.ducks.every((d) => Math.abs(d.x - AT) <= 12), `four ducks at the crumbs: ${JSON.stringify(seen)}`);
      await shop.shot(join(out, 'ducks-river.png'));

      // Down to the last handful, then an empty bag.
      await scatter();
      await scatter();
      check(await scatter() === D.last, `the last handful: ${await note()}`);
      check((await state()).chip === null, `the bag still shows: ${(await state()).chip}`);
      await sleep(3200);
      check(await scatter() === D.empty, `an empty bag: ${await note()}`);

      // No second bag the same day.
      await go('bakery');
      await sleep(3000);
      check((await state()).bag?.left === 0 && (await state()).chip === null, `a second bag: ${JSON.stringify(await state())}`);
    } finally { await shop.close(); }
  },

  /**
   * The things in the first street's shops (plan-2.0.md J34). In each of the five, the shop's own names are on the
   * hotspots and nothing of the home shop's; the shelf says spring's line, the table and the thing in the corner say
   * their first plain lines and shake, the clock tells the time, and in the rain the window says so. The lamp is still
   * a switch.
   */
  async oldthings(lang, out) {
    const L = locale(lang);
    const S = L.ui.shopthings;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-03-10T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await sleep(1500);
    };
    const literal = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // What the keeper is saying, read off the scene: a bubble can be hidden for a moment where two would overlap.
    const keeper = { print: 'aqian', studio: 'xiaozhe', workshop: 'xiaoding', bakery: 'guiyi', post: 'axin' };
    let who = 'aqian';
    const heard = (line) => page.waitForFunction(([w, src]) => new RegExp(src).test(window.lamplightDebug.scene.speech.get(w)?.text ?? ''), [who, line instanceof RegExp ? line.source : `^${literal(line)}$`], { timeout: 8000, polling: 100 })
      .then(() => true, async () => { console.log(`  ${who} says: ${JSON.stringify(await page.evaluate((w) => { const s = window.lamplightDebug.scene; const a = s.actors.get(w); return { text: s.speech.get(w)?.text ?? null, at: s.anchorOf(w), outside: a?.outside, garden: a?.inGarden, room: s.room }; }, who))}`); return false; });
    const labels = () => page.evaluate(() => [...document.querySelectorAll('button.hotspot:not([hidden])')].map((b) => b.getAttribute('aria-label')));
    try {
      await sleep(2500);
      for (const shopId of ['print', 'studio', 'workshop', 'bakery', 'post']) {
        await go(shopId);
        who = keeper[shopId];
        const T = S[shopId];
        const names = L.sceneText[shopId].ui.objects.names;
        const here = await labels();
        for (const n of [names.shelf, names.table, names.workbench]) check(here.includes(n), `${shopId}: no hotspot "${n}" in ${JSON.stringify(here)}`);
        check(!here.some((n) => /老石|Flint|沙发|Sofa/.test(n ?? '')), `${shopId}: the home shop's names: ${JSON.stringify(here)}`);
        // The tag over a thing one points at says what the button over it says.
        const tags = await page.evaluate(() => {
          const s = window.lamplightDebug.scene;
          const over = s.objects.filter((o) => o.id !== 'board' && s.shows(o)).map((o) => { s.highlight(o.id); return [o.id, s.labels().find((l) => l.key === `z-${o.id}`)?.text]; });
          s.highlight(null);
          return over;
        });
        const all = { ...L.ui.objects.names, ...names };
        const wrong = tags.filter(([id, text]) => !id.startsWith('grow-') && text !== all[id]);
        check(tags.length > 5 && wrong.length === 0, `${shopId}: tags that are not the shop's: ${JSON.stringify(wrong)}`);
        await shop.hotspot(names.shelf);
        check(await heard(T.shelf.spring ?? T.shelf.plain[0]), `${shopId}: the shelf did not say: ${T.shelf.spring ?? T.shelf.plain[0]}`);
        await shop.hotspot(names.table);
        check(await heard(T.table.spring ?? T.table.plain[0]), `${shopId}: the table did not say: ${T.table.spring ?? T.table.plain[0]}`);
        await shop.hotspot(names.workbench);
        check(await heard(T.corner.spring ?? T.corner.plain[0]), `${shopId}: the corner did not say: ${T.corner.spring ?? T.corner.plain[0]}`);
        await shop.hotspot(L.ui.objects.names.clock);
        check(await heard(new RegExp(literal(T.clock.plain[0]).replace('\\{time\\}', '\\d{1,2}:\\d{2}'))), `${shopId}: the clock did not tell the time`);
        if (T.window.rain) {
          await page.evaluate(() => window.lamplightDebug.scene.setWeather('rain', null, false));
          await sleep(800);
          await shop.hotspot(L.ui.objects.names.window);
          check(await heard(T.window.rain), `${shopId}: the window in the rain did not say: ${T.window.rain}`);
        }
        await shop.shot(join(out, `oldthings-${shopId}.png`));
      }
    } finally { await shop.close(); }
  },

  /**
   * The things in the river shops (plan-2.0.md J26), on a spring morning. In the flower shop the wreath, the work table
   * and the flower stand answer through Fern, the stand without opening the town's record any more; a real click on the
   * buckets gives spring's line first; rain changes what the window says. In the bookshop a real click on the globe
   * turns it and Uncle Page speaks, the clock tells the time, and the tall bookcase still opens its catalogue.
   */
  async shopthings(lang, out) {
    const L = locale(lang);
    const S = L.ui.shopthings;
    const names = (room) => L.sceneText[room].ui.objects.names;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-03-10T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('spring'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await sleep(1500);
    };
    // A bubble saying `line` (a pattern when it has the time in it) shows within a few seconds.
    const literal = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const heard = (line) => page.waitForFunction((src) => {
      const re = new RegExp(src);
      return [...document.querySelectorAll('.label.bubble')].some((e) => getComputedStyle(e).visibility !== 'hidden' && re.test(e.textContent));
    }, line instanceof RegExp ? line.source : literal(line), { timeout: 8000 }).then(() => true, () => false);
    // A real click at a spot in the room (320x180).
    const clickAt = async (x, y) => {
      const box = await page.locator('#game canvas').boundingBox();
      await page.mouse.click(box.x + x * (box.width / 320), box.y + y * (box.height / 180));
      await sleep(300);
    };
    try {
      await sleep(2500);
      await go('flowershop');
      const F = S.flowershop;
      await shop.hotspot(names('flowershop').wreath);
      check(await heard(F.wreath.plain[0]), `the wreath did not say: ${F.wreath.plain[0]}`);
      await shop.hotspot(names('flowershop').table);
      check(await heard(F.worktable.plain[0]), `the work table did not say: ${F.worktable.plain[0]}`);
      await shop.hotspot(names('flowershop').shelf);
      check(await heard(F.stand.spring), `the stand did not say spring's line: ${F.stand.spring}`);
      check(!(await page.locator('.chronicle-card').count()), 'the flower stand opened the town\'s record');
      await clickAt(149, 146);
      check(await heard(F.buckets.spring), `the buckets did not say spring's line: ${F.buckets.spring}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('rain', null, false));
      await sleep(800);
      await shop.hotspot(L.ui.objects.names.window);
      check(await heard(F.window.rain), `the window in the rain did not say: ${F.window.rain}`);
      await shop.shot(join(out, 'shopthings-flowershop.png'));

      await go('bookshop');
      const B = S.bookshop;
      await clickAt(176, 150);
      check(await heard(B.globe.plain[0]), `the globe did not say: ${B.globe.plain[0]}`);
      check(await page.evaluate(() => window.lamplightDebug.scene.globe.anims.isPlaying), 'the globe did not turn');
      await sleep(200);
      await shop.shot(join(out, 'shopthings-globe.png'));
      await shop.hotspot(L.ui.objects.names.clock);
      check(await heard(new RegExp(literal(B.clock.plain[0]).replace('\\{time\\}', '\\d{1,2}:\\d{2}'))), `the clock did not tell the time: ${B.clock.plain[0]}`);
      await shop.hotspot(names('bookshop').table);
      check(await heard(B.readingtable.plain[0]), `the reading table did not say: ${B.readingtable.plain[0]}`);
      await shop.hotspot(names('bookshop').shelf);
      await page.locator('.catalogue-card').waitFor({ timeout: 5000 });
      await shop.shot(join(out, 'shopthings-bookshop.png'));
    } finally { await shop.close(); }
  },

  /**
   * The river shops' animals (plan-2.0.md J27). In the flower shop on a summer's day there is no Burr; at dusk Burr
   * walks in from the shop door to the saucer and eats, curls up when clicked, and in winter walks back out. In the
   * bookshop Folio is tucked in at rest, walks the floor, pulls its head in when clicked, and in winter sleeps in the box.
   */
  async riverpets(lang, out) {
    const L = locale(lang);
    const petLabel = (id) => L.ui.access.hotspotPet.replace('{name}', L.animals[id]);
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED, clock: '2027-07-10T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const pet = () => page.evaluate(() => window.lamplightDebug.scene.pet?.state() ?? null);
    const set = (season, period) => page.evaluate(([s, p]) => { const sc = window.lamplightDebug.scene; sc.setSeason(s); sc.setPeriod(p, true); }, [season, period]);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await set('summer', 'day');
      await sleep(1200);
      // Opened at night by the game's own clock, Burr may still be on the way out.
      for (const end = Date.now() + 7000; Date.now() < end && (await pet())?.walking; await sleep(300));
    };
    try {
      await sleep(2500);

      await go('flowershop');
      let p = await pet();
      check(p?.pet === 'burr' && !p.shown, `Burr is in the flower shop by day: ${JSON.stringify(p)}`);
      await set('summer', 'dusk');
      await sleep(600);
      p = await pet();
      check(p.shown && p.walking && p.y > 175, `Burr did not come in from the door at dusk: ${JSON.stringify(p)}`);
      await shop.shot(join(out, 'riverpets-burr-coming.png'));
      await sleep(5200);
      p = await pet();
      check(!p.walking && p.anim.endsWith('-eat') && Math.abs(p.x - 114) < 1, `Burr is not at the saucer: ${JSON.stringify(p)}`);
      await shop.hotspot(petLabel('burr'));
      p = await pet();
      check(p.anim.endsWith('-curl'), `Burr did not curl up: ${JSON.stringify(p)}`);
      await sleep(300);
      await shop.shot(join(out, 'riverpets-burr-ball.png'));
      await sleep(1600);
      check((await pet()).anim.endsWith('-eat'), 'Burr did not go back to the saucer');
      await set('winter', 'dusk');
      await sleep(5800);
      p = await pet();
      check(!p.shown && p.pose === 'away', `Burr stayed in for winter: ${JSON.stringify(p)}`);

      await go('bookshop');
      p = await pet();
      check(p?.pet === 'folio' && p.pose === 'stroll' && p.anim.endsWith('-tucked'), `Folio at rest: ${JSON.stringify(p)}`);
      const x0 = p.x;
      await page.evaluate(() => window.lamplightDebug.scene.pet.strollOn());
      await sleep(3000);
      p = await pet();
      check(p.walking && p.anim.endsWith('-walk') && p.x > x0 && p.flipped, `Folio did not walk off to the right: ${JSON.stringify(p)}`);
      await shop.shot(join(out, 'riverpets-folio-walk.png'));
      await shop.hotspot(petLabel('folio'));
      p = await pet();
      check(!p.walking && p.anim.endsWith('-peek'), `Folio did not stop and pull in its head: ${JSON.stringify(p)}`);
      await set('summer', 'night');
      await sleep(2200);
      p = await pet();
      check(p.pose === 'tucked' && !p.walking, `Folio is not tucked in at night: ${JSON.stringify(p)}`);
      await set('winter', 'day');
      await sleep(600);
      p = await pet();
      check(p.pose === 'hibernate' && p.anim.endsWith('-box') && p.x === 66, `Folio is not asleep in the box: ${JSON.stringify(p)}`);
      await shop.shot(join(out, 'riverpets-folio-box.png'));
    } finally { await shop.close(); }
  },

  /**
   * A bunch of your own (plan-2.0.md J28). On today's flowers card in the flower shop, make up a bunch: two kinds from
   * the stand in the clay jug. Fern wraps it, it is written down, and the card shows it now instead of another. At home
   * it stands on the big table; clicked, someone there says what is in it. A month on it is gone.
   */
  async bouquet(lang, out) {
    const L = locale(lang);
    const F = L.ui.flowers;
    const B = L.ui.bouquet;
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [],
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { flowershop: { done: 2, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-05-03T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const held = () => page.evaluate(() => window.lamplightDebug.bouquet.state());
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 20_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
    };
    const openCard = async () => {
      await shop.hotspot(F.label);
      await page.locator('.flowers-card').waitFor({ timeout: 5000 });
      await page.locator('.bouquet-open').click();
      await page.locator('.bouquet-card').waitFor({ timeout: 5000 });
      return page.locator('.bouquet-card');
    };
    try {
      await sleep(2500);
      await go('flowershop');

      let card = await openCard();
      const chips = card.locator('.bouquet-flower');
      const n = await chips.count();
      check(n >= 2 && n <= 6, `flowers to pick from: ${n}`);
      check(await card.locator('.bouquet-take').isDisabled(), 'can take a bunch with nothing in it');
      if (n >= 4) {
        for (const i of [0, 1, 2, 3]) await chips.nth(i).click();
        check((await card.locator('.bouquet-note').innerText()).includes(B.full), 'a fourth kind went in');
        await chips.nth(2).click();
      } else await chips.nth(0).click(), await chips.nth(1).click();
      check(await card.locator('.bouquet-flower[aria-pressed="true"]').count() === 2, 'two kinds are not picked');
      await card.locator('.bouquet-vase[data-vase="jug"]').click();
      check(await card.locator('.bouquet-preview .bouquet-piece').count() === 3, `the preview: ${await card.locator('.bouquet-preview').innerHTML()}`);
      check(await card.locator('.bouquet-preview [data-frame="vase-jug"]').count() === 1, 'the preview is not in the jug');
      const picked = await card.locator('.bouquet-flower[aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.dataset.flower));
      await shop.shot(join(out, 'bouquet-card.png'));
      await card.locator('.bouquet-take').click();
      await card.waitFor({ state: 'detached', timeout: 5000 });
      const wrapped = await page.waitForFunction((line) => window.lamplightDebug.scene.isSaying('fangjie', line), B.said, { timeout: 8000, polling: 200 }).then(() => true, () => false);
      check(wrapped, `Fern did not say: ${B.said}`);
      const kept = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.bouquet;
      check(kept?.day === '2027-05-03' && kept.vase === 'jug' && JSON.stringify(kept.stems.map((s) => s.flower)) === JSON.stringify(picked), `the bouquet was not written down: ${JSON.stringify(kept)}`);
      await shop.shot(join(out, 'bouquet-wrapped.png'));

      // One a day: the card shows today's.
      card = await openCard();
      // Since J32 the flowers can still be picked to send to a neighbour, but not to take home again.
      check((await card.innerText()).includes(B.already) && await card.locator('.bouquet-picture .bouquet-piece').count() >= 3 && await card.locator('.bouquet-take').count() === 0, `the card after: ${await card.innerText()}`);
      await page.keyboard.press('Escape');

      // At home, on the big table.
      await go('cafe');
      let h = await held();
      check(h.table?.shown && JSON.stringify(h.table.frames) === JSON.stringify([...picked.map((f) => `sprig-${f}-open`), 'vase-jug']), `the table: ${JSON.stringify(h)}`);
      await shop.shot(join(out, 'bouquet-home.png'));
      const list = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(picked.map((f) => F.names[f].toLowerCase()));
      const line = B.home.fresh.replace('{flowers}', list.charAt(0).toUpperCase() + list.slice(1));
      await shop.hotspot(B.label);
      const told = await page.waitForFunction((t) => ['adeng', 'xiaoju', 'laoshi', 'qingdai', 'xiaodou'].some((w) => window.lamplightDebug.scene.isSaying(w, t)), line, { timeout: 8000, polling: 200 }).then(() => true, () => false);
      check(told, `nobody said: ${line}`);
      await shop.shot(join(out, 'bouquet-told.png'));

      // A month on, every stem is over and it is gone.
      await page.evaluate(() => window.lamplightDebug.year.clock('2027-06-03T10:00'));
      await page.evaluate(() => window.lamplightDebug.books.sync());
      h = await held();
      const labels = () => page.evaluate(() => [...document.querySelectorAll('button.hotspot:not([hidden])')].map((b) => b.getAttribute('aria-label')));
      for (const end = Date.now() + 3000; Date.now() < end && (await labels()).includes(B.label); await sleep(200));
      check(h.table && !h.table.shown && !(await labels()).includes(B.label), `still on the table: ${JSON.stringify(h)} ${JSON.stringify(await labels())}`);
    } finally { await shop.close(); }
  },

  /**
   * Sending a bouquet (plan-2.0.md J32). Made up on the flower card and sent to Auntie Gui: Fern says she will take it,
   * it is written down, and the card will not send a second today. A moment later Fern is on the street with the bunch
   * in her arms, walking towards the bakery; once she is there it stands on the bakery's counter. Walking in, Auntie Gui
   * says thank you, the once, and clicked, says how it is doing; the post office has none. A month on it is gone.
   */
  async gift(lang, out) {
    const L = locale(lang);
    const F = L.ui.flowers;
    const G = L.ui.gift;
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [],
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { flowershop: { done: 2, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-05-03T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const gifts = () => page.evaluate(() => window.lamplightDebug.gift.state());
    const kept = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.gifts;
    const saying = (who, line, ms = 8000) => page.waitForFunction(([w, t]) => window.lamplightDebug.scene.isSaying(w, t), [who, line], { timeout: ms, polling: 200 }).then(() => true, () => false);
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 20_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
    };
    const openCard = async () => {
      await shop.hotspot(F.label);
      await page.locator('.flowers-card').waitFor({ timeout: 5000 });
      await page.locator('.bouquet-open').click();
      await page.locator('.bouquet-card').waitFor({ timeout: 5000 });
      return page.locator('.bouquet-card');
    };
    try {
      await sleep(2500);
      await go('flowershop');
      await sleep(1500);

      let card = await openCard();
      const sends = card.locator('.gift-send');
      check(await sends.count() === 3 && (await sends.allInnerTexts()).join('|') === [G.to.baker, G.to.postman, G.to.bookseller].join('|'), `the send buttons: ${await sends.allInnerTexts()}`);
      check(await sends.first().isDisabled(), 'can send a bunch with nothing in it');
      const chips = card.locator('.bouquet-flower');
      await chips.nth(0).click();
      await chips.nth(1).click();
      await card.locator('.bouquet-vase[data-vase="pot"]').click();
      const picked = await card.locator('.bouquet-flower[aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.dataset.flower));
      await shop.shot(join(out, 'gift-card.png'));
      await card.locator('.gift-send[data-to="baker"]').click();
      await card.waitFor({ state: 'detached', timeout: 5000 });
      check(await saying('fangjie', G.said), `Fern did not say: ${G.said}`);
      let k = kept();
      check(k?.length === 1 && k[0].to === 'baker' && k[0].day === '2027-05-03' && k[0].vase === 'pot' && JSON.stringify(k[0].stems.map((s) => s.flower)) === JSON.stringify(picked) && typeof k[0].sent === 'number', `not written down: ${JSON.stringify(k)}`);

      // One a day: the card will not send another, but a bunch can still go home.
      card = await openCard();
      check(await card.locator('.gift-send:not([disabled])').count() === 0 && (await card.locator('.gift-note').innerText()).includes(G.already) && await card.locator('.bouquet-take').count() === 1, `the card after: ${await card.innerText()}`);
      await page.keyboard.press('Escape');

      // Fern on the street, the bunch in her arms, on her way to the bakery.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      let s;
      for (const end = Date.now() + 15_000; Date.now() < end && !(s = await gifts()).walk; await sleep(200));
      check(s.walk?.to === 'baker' && s.walk.carrying && s.walk.dir === -1, `Fern is not on her way: ${JSON.stringify(s.walk)}`);
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(4000);
      s = await gifts();
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = Math.round(x - 160); }, s.walk.x);
      await sleep(400);
      check((await page.evaluate(() => window.lamplightDebug.street.strolling?.who)) === 'florist', 'Fern is not the one walking');
      await shop.shot(join(out, 'gift-carried.png'));

      // There, she walks back with her hands empty, and it is on the bakery's counter.
      for (const end = Date.now() + 40_000; Date.now() < end && (s = await gifts()).walk?.carrying; await sleep(500));
      check(s.walk && !s.walk.carrying && s.walk.dir === 1, `not walking back: ${JSON.stringify(s.walk)}`);
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = Math.round(x - 160); }, s.walk.x);
      await sleep(400);
      await shop.shot(join(out, 'gift-back.png'));

      // Auntie Gui says thank you on walking in, the once, and says how it is doing.
      await go('bakery');
      s = await gifts();
      check(s.counters.baker?.shown && JSON.stringify(s.counters.baker.frames) === JSON.stringify([...picked.map((f) => `sprig-${f}-open`), 'vase-pot']), `not on the counter: ${JSON.stringify(s)}`);
      check(await saying('guiyi', G.thanks.baker), `no thank you: ${G.thanks.baker}`);
      for (const end = Date.now() + 3000; Date.now() < end && !kept()[0].thanked; await sleep(200));
      check(kept()[0].thanked === true, 'the thank you was not written down');
      await sleep(2500);
      await shop.shot(join(out, 'gift-counter.png'));
      const list = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(picked.map((f) => F.names[f].toLowerCase()));
      const line = G.look.baker.fresh.replace('{flowers}', list.charAt(0).toUpperCase() + list.slice(1));
      await shop.hotspot(G.label);
      check(await saying('guiyi', line), `Auntie Gui did not say: ${line}`);
      await shop.shot(join(out, 'gift-told.png'));

      // The post office has none; back in the bakery, no second thank you.
      await go('post');
      await sleep(1500);
      s = await gifts();
      check(!s.counters.postman?.shown, `flowers at the post office: ${JSON.stringify(s.counters.postman)}`);
      await go('bakery');
      check(!(await saying('guiyi', G.thanks.baker, 3000)), 'thanked twice');

      // A month on every stem is over and it is gone.
      await page.evaluate(() => window.lamplightDebug.year.clock('2027-06-03T10:00'));
      await page.evaluate(() => window.lamplightDebug.books.sync());
      for (const end = Date.now() + 3000; Date.now() < end && (await gifts()).counters.baker?.shown; await sleep(200));
      check(!(await gifts()).counters.baker?.shown, 'still on the counter a month on');
    } finally { await shop.close(); }
  },

  /**
   * Neighbours in the river street's shops (plan-2.0.md J33). Two book lists made: a neighbour comes into the bookshop,
   * has a word with Uncle Page, who names the book, and buys it; it is written down, its cubby has a gap, and the
   * catalogue says who bought it and has no way to borrow it. With no lists made, whoever comes only browses. In the
   * flower shop, with the day's three bunches sold, an old neighbour who has not bought today drops in on Fern.
   */
  async rivervisits(lang, out) {
    const L = locale(lang);
    const B = L.ui.books;
    const book = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/book-buyers.yaml' : 'lines/book-buyers.yaml'), 'utf8'));
    const visits = parseYaml(readFileSync(join(ROOT, lang === 'en' ? 'lines/en/river-visits.yaml' : 'lines/river-visits.yaml'), 'utf8'));
    const BUYERS = ['granny', 'student', 'mechanic', 'baker', 'postman', 'florist'];
    const lists = [['历史书单', 'History list', '想读点历史方面的书'], ['自然书单', 'Nature list', 'books about birds and insects']];
    const memory = (withLists, flowers) => JSON.stringify({
      commissions: withLists ? lists.map(([zh, en, want], i) => ({ id: `c${1772000000000 + i * 86400000}`, title: lang === 'en' ? en : zh, date: `2027-03-0${i + 1}`, result: 'done', choices: {}, folder: 'C:/nowhere', form: { want, template: 'booklist' } })) : [],
      stuckNotes: [], greeted: 'c1',
      shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 2, grown: [] } }, street: [], stories: {}, ...(flowers ? { flowers } : {}) } },
    });
    const open = async (memoryJson) => {
      const home = freshHome({ 'settings.json': onboarded(lang), 'memory.json': memoryJson });
      const shop = await launch({ lang, home, speed: SPEED, clock: '2027-03-10T11:00' });
      const { page } = shop;
      await sleep(2500);
      return { shop, page, home, kept: () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town };
    };
    const go = async (page, where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await page.evaluate(() => window.lamplightDebug.scene.room).catch(() => null)) !== where; await sleep(300));
      check(await page.evaluate(() => window.lamplightDebug.scene.room) === where, `did not go into the ${where}`);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
    };
    // The keepers speak in bubbles of their own; a guest's words are the guest's.
    const said = (page, who, texts, ms = 45_000) => page.waitForFunction(([w, ts]) => ts.some((t) => (['jianbo', 'fangjie'].includes(w) ? window.lamplightDebug.scene.isSaying(w, t) : window.lamplightDebug.scene.guestSaying() === t)), [who, texts], { timeout: ms, polling: 200 }).then(() => true, () => false);

    // A book bought.
    let s = await open(memory(true));
    try {
      await go(s.page, 'bookshop');
      const before = (await s.page.evaluate(() => window.lamplightDebug.books.look())).shelf;
      // The two lists' cubbies and last Wednesday's collected one (J37).
      check(JSON.stringify(before) === '[4,4,4]', `the shelf before: ${JSON.stringify(before)}`);
      await s.page.evaluate(() => window.lamplightDebug.books.visitNow());
      let guest = null;
      for (const end = Date.now() + 30_000; Date.now() < end && !(guest = await s.page.evaluate(() => window.lamplightDebug.scene.guestId())); await sleep(300));
      check(BUYERS.includes(guest), `nobody came into the bookshop: ${guest}`);
      const coming = await s.page.evaluate(() => window.lamplightDebug.books.visiting());
      check(coming?.who === guest && typeof coming.book === 'string', `the visit: ${JSON.stringify(coming)}`);
      const title = L.ui.books.titles[coming.book].title;
      const theirs = book.filter((c) => c.guest === guest);
      check(await said(s.page, guest, theirs.map((c) => Object.values(c.turns[0])[0])), `${guest} did not ask for a book`);
      check(await said(s.page, 'jianbo', theirs.map((c) => Object.values(c.turns.at(-1))[0].replace('{book}', title)), 15_000), `Uncle Page did not name ${title}`);
      await sleep(1200);
      await s.shop.shot(join(out, 'rivervisits-book.png'));
      for (const end = Date.now() + 30_000; Date.now() < end && !(s.kept().bookSales?.length); await sleep(400));
      const sale = s.kept().bookSales?.[0];
      check(sale?.who === guest && sale.day === '2027-03-10' && sale.book === coming.book, `not written down: ${JSON.stringify(s.kept().bookSales)}`);
      for (const end = Date.now() + 5000; Date.now() < end && JSON.stringify((await s.page.evaluate(() => window.lamplightDebug.books.look())).shelf) === '[4,4,4]'; await sleep(300));
      const after = (await s.page.evaluate(() => window.lamplightDebug.books.look())).shelf;
      check(after.reduce((a, b) => a + b, 0) === 11, `no gap on the shelf: ${JSON.stringify(after)}`);
      for (const end = Date.now() + 20_000; Date.now() < end && await s.page.evaluate(() => window.lamplightDebug.scene.hasGuest()); await sleep(300));
      await s.shop.hotspot(L.sceneText.bookshop.ui.objects.names.shelf);
      const card = s.page.locator('.catalogue-card');
      await card.waitFor({ timeout: 5000 });
      for (let i = 0; i < 3 && await card.locator(`.book-row[data-book="${sale.book}"]`).count() === 0; i++) await card.locator('.catalogue-next').click();
      const row = card.locator(`.book-row[data-book="${sale.book}"]`);
      check(await row.getAttribute('data-sold') === guest && (await row.innerText()).includes(L.guests[guest]) && await row.locator('.book-borrow').count() === 0, `the catalogue row: ${await row.innerText().catch(() => '')}`);
      await s.shop.shot(join(out, 'rivervisits-catalogue.png'));
    } finally { await s.shop.close(); }

    // Nothing on the shelf: they browse.
    s = await open(memory(false));
    try {
      await go(s.page, 'bookshop');
      await s.page.evaluate(() => window.lamplightDebug.books.visitNow());
      let guest = null;
      for (const end = Date.now() + 30_000; Date.now() < end && !(guest = await s.page.evaluate(() => window.lamplightDebug.scene.guestId())); await sleep(300));
      check(BUYERS.includes(guest), `nobody came in to browse: ${guest}`);
      const browse = visits.filter((c) => c.guest === guest && c.turns.some((t) => 'jianbo' in t)).map((c) => Object.values(c.turns[0])[0]);
      check(await said(s.page, guest, browse), `${guest} did not browse`);
      await sleep(1200);
      await s.shop.shot(join(out, 'rivervisits-browse.png'));
      for (const end = Date.now() + 30_000; Date.now() < end && !(s.kept().bookSales?.length); await sleep(400));
      check(JSON.stringify(s.kept().bookSales) === JSON.stringify([{ day: '2027-03-10', who: guest, book: null }]), `the browse: ${JSON.stringify(s.kept().bookSales)}`);
    } finally { await s.shop.close(); }

    // The flower shop sold out: an old neighbour drops in on Fern.
    const sold = [{ day: '2027-03-10', slot: 0, who: 'granny' }, { day: '2027-03-10', slot: 1, who: 'student' }, { day: '2027-03-10', slot: 2, who: 'mechanic' }];
    s = await open(memory(false, sold));
    try {
      await go(s.page, 'flowershop');
      await s.page.evaluate(() => window.lamplightDebug.flowers.buyerNow());
      let guest = null;
      for (const end = Date.now() + 30_000; Date.now() < end && !(guest = await s.page.evaluate(() => window.lamplightDebug.scene.guestId())); await sleep(300));
      check(['baker', 'postman', 'bookseller'].includes(guest), `nobody dropped in, or someone who bought: ${guest}`);
      const words = visits.filter((c) => c.guest === guest && c.turns.some((t) => 'fangjie' in t)).map((c) => Object.values(c.turns[0])[0]);
      check(await said(s.page, guest, words), `${guest} did not drop in on Fern`);
      await sleep(1200);
      await s.shop.shot(join(out, 'rivervisits-dropin.png'));
      check(s.kept().flowers.length === 3, 'a drop-in bought flowers');
    } finally { await s.shop.close(); }
  },

  /**
   * Uncle Page's old map (plan-2.0.md J29). Three chapters of the year told and two book lists made: five pieces. The
   * reading table opens the puzzle; a space with no piece picked asks for one, a piece in the wrong space is not taken,
   * each in its own is, and written down. With eleven in and the twelfth to hand, it is done: Uncle Page says so, the
   * map goes up on the wall, and it and the town map show the town as it was.
   */
  async oldmap(lang, out) {
    const L = locale(lang);
    const O = L.ui.oldmap;
    const ORDER = [5, 0, 11, 2, 7, 9, 1, 10, 4, 3, 8, 6];
    const memory = (told, lists, placed) => JSON.stringify({
      commissions: Array.from({ length: lists }, (_, i) => ({ id: `c${1760000000000 + i * 86400000}`, title: `List ${i + 1}`, date: `2027-05-1${i}`, result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', template: 'booklist' } })),
      stuckNotes: [], greeted: 'c1',
      shop: {
        done: 12, told: ['town-move'], grown: [], met: [],
        town: { shops: { bookshop: { done: lists, grown: [] } }, street: [], stories: {}, year: Array.from({ length: told }, (_, i) => ({ day: `2027-0${i % 5 + 1}-0${i % 9 + 1}`, done: i + 1 })), oldmap: { placed } },
      },
    });
    const run = async (home, body) => {
      const shop = await launch({ lang, home, speed: SPEED, clock: '2027-06-02T10:00' });
      const { page } = shop;
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      try {
        await sleep(2500);
        await page.evaluate(() => window.lamplightDebug.street.onFront('bookshop', true));
        for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'bookshop'; await sleep(300));
        check(await room() === 'bookshop', `did not go into the bookshop: ${await room()}`);
        await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
        await sleep(1500);
        await body(shop, page);
      } finally { await shop.close(); }
    };
    const table = L.sceneText.bookshop.ui.objects.names.table;
    const state = (page) => page.evaluate(() => window.lamplightDebug.oldmap.state());
    const labels = (page) => page.evaluate(() => [...document.querySelectorAll('button.hotspot:not([hidden])')].map((b) => b.getAttribute('aria-label')));

    const first = freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory(3, 2, []) });
    await run(first, async (shop, page) => {
      check(JSON.stringify((await state(page)).earned) === JSON.stringify(ORDER.slice(0, 5)), `pieces found: ${JSON.stringify(await state(page))}`);
      check(!(await labels(page)).includes(O.wall), 'the map is on the wall already');
      await shop.hotspot(table);
      const card = page.locator('.oldmap-card');
      await card.waitFor({ timeout: 5000 });
      check(await card.locator('.oldmap-slot').count() === 12 && await card.locator('.oldmap-piece').count() === 5, `the puzzle: ${await card.innerText()}`);
      await card.locator('.oldmap-slot[data-slot="0"]').click();
      check((await card.locator('.oldmap-note').innerText()).includes(O.pickFirst), 'no word about picking a piece first');
      await card.locator('.oldmap-piece[data-piece="5"]').click();
      await card.locator('.oldmap-slot[data-slot="0"]').click();
      check((await card.locator('.oldmap-note').innerText()).includes(O.wrong) && await card.locator('.oldmap-slot.placed').count() === 0, 'a piece went in the wrong space');
      await card.locator('.oldmap-slot[data-slot="5"]').click();
      await card.locator('.oldmap-slot[data-slot="5"].placed').waitFor({ timeout: 5000 });
      check(await card.locator('.oldmap-piece').count() === 4, 'the piece is still to hand');
      await shop.shot(join(out, 'oldmap-first.png'));
      for (const p of ORDER.slice(1, 5)) {
        await card.locator(`.oldmap-piece[data-piece="${p}"]`).click();
        await card.locator(`.oldmap-slot[data-slot="${p}"]`).click();
        await card.locator(`.oldmap-slot[data-slot="${p}"].placed`).waitFor({ timeout: 5000 });
      }
      check(await card.locator('.oldmap-piece').count() === 0 && (await card.innerText()).includes(O.empty), `the hand after: ${await card.innerText()}`);
      check((await card.locator('.oldmap-count').innerText()).includes('5'), `the count: ${await card.locator('.oldmap-count').innerText()}`);
      await shop.shot(join(out, 'oldmap-five.png'));
      await page.keyboard.press('Escape');
      const kept = JSON.parse(readFileSync(join(first.data, 'memory.json'), 'utf8')).shop.town.oldmap;
      check(JSON.stringify(kept) === JSON.stringify({ placed: ORDER.slice(0, 5) }), `not written down: ${JSON.stringify(kept)}`);
    });

    const last = freshHome({ 'settings.json': onboarded(lang), 'memory.json': memory(10, 2, ORDER.slice(0, 11)) });
    await run(last, async (shop, page) => {
      await shop.hotspot(table);
      const card = page.locator('.oldmap-card');
      await card.waitFor({ timeout: 5000 });
      await card.locator('.oldmap-piece[data-piece="6"]').click();
      await card.locator('.oldmap-slot[data-slot="6"]').click();
      await card.locator('.oldmap-done').waitFor({ timeout: 5000 });
      check((await card.innerText()).includes(O.done) && await card.locator('.oldmap-whole').count() === 1, `not done: ${await card.innerText()}`);
      const said = await page.waitForFunction((t) => window.lamplightDebug.scene.isSaying('jianbo', t), O.hung, { timeout: 8000, polling: 200 }).then(() => true, () => false);
      check(said, `Uncle Page did not say: ${O.hung}`);
      await shop.shot(join(out, 'oldmap-done.png'));
      await page.keyboard.press('Escape');
      check((await state(page)).wall === true, `not on the wall: ${JSON.stringify(await state(page))}`);
      for (const end = Date.now() + 3000; Date.now() < end && !(await labels(page)).includes(O.wall); await sleep(200));
      await shop.shot(join(out, 'oldmap-wall.png'));
      await shop.hotspot(O.wall);
      const then = page.locator('.oldtown-card');
      await then.waitFor({ timeout: 5000 });
      check(await then.locator('.oldmap-was').count() === 9 && (await then.innerText()).includes(O.was.bookshop) && await then.locator('.oldmap-back').count() === 0, `the town then: ${await then.innerText()}`);
      await shop.shot(join(out, 'oldmap-then.png'));
      await page.keyboard.press('Escape');
      // The reading table is a table again.
      await shop.hotspot(table);
      await sleep(800);
      check(await page.locator('.oldmap-card').count() === 0, 'the puzzle opened again once done');
      // The town map shows the town as it was, and comes back.
      await page.keyboard.press('m');
      await page.locator('.map-card').waitFor({ timeout: 5000 });
      await page.locator('.map-old').click();
      await then.waitFor({ timeout: 5000 });
      await page.locator('.oldmap-back').click();
      await page.locator('.map-card').waitFor({ timeout: 5000 });
      await page.keyboard.press('Escape');
    });
  },

  /**
   * A boat ride up the river (plan-2.0.md J30). At dawn the old angler on the dock offers a ride; in the boat, the far
   * bank goes by with the angler's word at each shop's back, ducks on the water, the street's keys and toolbar held off.
   * At the cafe's back he says so, and you are on the dock again. At dusk on the lantern festival the lanterns are out,
   * the windows lit, and he says so first; Esc takes you back to shore at once. With less motion the bank stops at each.
   */
  async boatride(lang, out) {
    const L = locale(lang);
    const R = L.ui.ride;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.ride.state());
    const turn = async (season, sky, holiday, period) => {
      await page.evaluate(([se, k, h, pe]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(se);
        scene.setWeather(k, h, false);
        scene.setPeriod(pe, true);
      }, [season, sky, holiday, period]);
      await sleep(900);
    };
    const board = async () => {
      check(await page.evaluate(() => window.lamplightDebug.street.touchThing('angler')), 'no angler to click');
      const offer = page.locator('.ride-offer');
      await offer.waitFor({ timeout: 5000 });
      check((await offer.innerText()).includes(R.offer), `the offer: ${await offer.innerText()}`);
      return offer;
    };
    const ashore = async () => {
      for (const end = Date.now() + 8000; Date.now() < end && (await state()) !== null; await sleep(200));
      check((await state()) === null, 'still on the water');
      check(await page.evaluate(() => window.lamplightDebug.street.input.enabled && document.body.classList.contains('outside')), 'not back on the street');
    };
    try {
      await sleep(2500);
      await turn('summer', 'clear', null, 'dawn');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + 784 - 320);
      await sleep(600);

      await board();
      await shop.shot(join(out, 'boatride-offer.png'));
      await page.locator('.ride-go').click();
      await sleep(1500);
      let s = await state();
      check(s && s.said[0] === 'dock' && s.line === R.stops.dock[0] && s.ducks === 2 && !s.lights && s.floats === 0, `setting off: ${JSON.stringify(s)}`);
      check(await page.locator('.toolbar').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'the toolbar is showing on the water');
      const p0 = s.p;
      await sleep(2500);
      s = await state();
      check(s.p > p0 && s.scroll < 1008, `the boat is not moving: ${JSON.stringify(s)}`);
      await shop.shot(join(out, 'boatride-dawn.png'));
      await page.evaluate(() => window.lamplightDebug.ride.jump(0.55));
      for (const end = Date.now() + 8000; Date.now() < end && ((s = await state()).said.length < 2 || !s.stop); await sleep(300));
      check(s.stop && s.stop !== 'dock' && s.line === R.stops[s.stop][0], `halfway: ${JSON.stringify(s)}`);
      await shop.shot(join(out, 'boatride-half.png'));
      // The arrow keys stay with the boat, not the street.
      const before = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
      await page.keyboard.press('ArrowLeft');
      check(await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX) === before, 'the street moved under the boat');
      await page.evaluate(() => window.lamplightDebug.ride.jump(1));
      await sleep(800);
      s = await state();
      check(s.ended && s.stop === 'cafe' && s.line === R.end, `at the cafe: ${JSON.stringify(s)}`);
      await shop.shot(join(out, 'boatride-end.png'));
      await ashore();

      // Dusk on the lantern festival.
      await turn('winter', 'clear', 'lantern', 'dusk');
      await board();
      await page.locator('.ride-go').click();
      await sleep(1200);
      s = await state();
      check(s.floats > 10 && s.lights && s.ducks === 0 && s.line === R.festival.lantern, `the lantern festival: ${JSON.stringify(s)}`);
      await shop.shot(join(out, 'boatride-lanterns.png'));
      await page.keyboard.press('Escape');
      await ashore();

      // With less motion asked for, the bank stops at each shop in turn.
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = true; });
      await turn('autumn', 'clear', null, 'dusk');
      await board();
      await page.locator('.ride-go').click();
      await sleep(1200);
      s = await state();
      const still = s.scroll;
      await sleep(2000);
      const s2 = await state();
      check(s.stop === 'dock' && s2.scroll === still && s2.line === R.stops.dock[1], `less motion: ${JSON.stringify(s2)}`);
      await page.locator('.ride-off').click();
      await ashore();
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = false; });
    } finally { await shop.close(); }
  },

  /**
   * Inside the clock tower (plan-2.0.md J17). Stopped, its door is boarded: no card. With the scaffolding up, the card;
   * in at the door, up to the works (rusted, still) and to the bell (down on the boards); the face says the look's line,
   * then a plain one; the arrow keys climb and the street stays put; Esc goes out. Lit, by day: the gears tick round and
   * the pendulum swings; at three o'clock up by the bell, three strokes and the bell swinging; a click rings it once. At
   * night the bulbs are on and a click on the bell keeps quiet. With less motion the view cuts and the works stand still.
   */
  async sounds(lang, out) {
    // plan-2.0.md J20: the main street murmurs, the river street has its water, louder the nearer the view; rain
    // patters harder over the river; indoors only the river shops hear the water; the oars dip on the boat ride.
    const L = locale(lang);
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { muted: false }) }), speed: SPEED });
    const { page } = shop;
    const heard = async () => { await sleep(700); return page.evaluate(() => window.lamplightDebug.sounds()); };
    const look = (x) => page.evaluate((v) => { window.lamplightDebug.street.cameras.main.scrollX = v; }, x - 160);
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, false); s.setPeriod('day', true); });
      let h = await heard();
      check(h.levels.street === 0 && h.levels.water === 0, `in the cafe: ${JSON.stringify(h.levels)}`);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);

      // Down the main street: its murmur and no water.
      await look(200);
      h = await heard();
      check(h.levels.street > 0 && h.levels.water === 0 && h.volumes.street > 0, `on the main street: ${JSON.stringify(h)}`);
      // Nearing the bridge the water comes in; on the river street it is all water.
      await look(town.width - 120);
      const near = await heard();
      check(near.levels.water > 0 && near.levels.water < 1 && near.levels.street < h.levels.street, `near the bridge: ${JSON.stringify(near.levels)}`);
      await look(town.width + 300);
      h = await heard();
      check(h.levels.water === 1 && h.levels.street === 0, `on the river street: ${JSON.stringify(h.levels)}`);

      // Rain: harder over the river than up the main street.
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('rain', null, false));
      const wet = await heard();
      await look(200);
      const dry = await heard();
      check(wet.levels.rain > dry.levels.rain && dry.levels.rain > 0, `rain by the river ${wet.levels.rain}, up the street ${dry.levels.rain}`);
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));

      // In the bookshop by the river: the water, faintly.
      await page.evaluate(() => window.lamplightDebug.street.onFront('bookshop', true));
      await sleep(1500);
      h = await heard();
      check(h.levels.water > 0 && h.levels.water < 0.5 && h.levels.street === 0, `in the bookshop: ${JSON.stringify(h.levels)}`);

      // On the boat ride: the oars and the water.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate(() => window.lamplightDebug.ride.start());
      await sleep(1200);
      h = await heard();
      check(h.levels.oars > 0 && h.levels.water === 1, `on the boat: ${JSON.stringify(h.levels)}`);
      await page.evaluate(() => window.lamplightDebug.ride.end());
      await sleep(2500);
      h = await heard();
      check(h.levels.oars === 0, `the oars after the ride: ${JSON.stringify(h.levels)}`);

      // Muted: every loop silent, whatever the place.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      await sleep(1200);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.mute}"]`).click();
      await sleep(300);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await look(town.width + 300);
      h = await heard();
      // On a wet day the rain holds the water down a little, so it need not be at its full.
      check(h.levels.water > 0.5 && Object.values(h.volumes).every((v) => v === 0), `muted: ${JSON.stringify(h)}`);
    } finally {
      await shop.close();
    }
  },

  async market(lang, out) {
    // plan-2.0.md J19: on a festival evening four stalls stand on the bridge; a click says the keeper's word for the
    // festival and offers one thing to take home, which then stands on the bookcase at home.
    const L = locale(lang);
    const M = L.ui.market;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const tick = async (iso) => { await page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso); await sleep(400); };
    const on = () => page.evaluate(() => window.lamplightDebug.market.on());
    const touch = async (id) => { await page.evaluate((i) => window.lamplightDebug.market.touch(i), id); await sleep(400); };
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const card = page.locator('.market-offer');
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', 'lantern', false); s.setPeriod('dusk', true); });
      await tick('2027-02-20T16:30:00');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate(() => { window.lamplightDebug.street.cameras.main.scrollX = 1128 + 56 - 160; });
      check(!(await on()), 'the market is out before five');

      // Five o'clock on the Lantern Festival: the stalls are out.
      await tick('2027-02-20T18:00:00');
      check(await on(), 'no market at six on a festival');
      await shop.shot(join(out, 'market-dusk.png'));

      // The sugar painter's word for the festival, and the card to take one thing home.
      await touch('sugar');
      let n = await note();
      check(n.includes(L.guests.mechanic) && n.includes(M.stalls.sugar.holiday.lantern), `the sugar stall says: ${n}`);
      await card.waitFor({ timeout: 5000 });
      check((await card.innerText()).includes(M.stalls.sugar.thing), `the card: ${await card.innerText()}`);
      await shop.shot(join(out, 'market-offer.png'));
      await page.locator('.market-take').click();
      await sleep(800);
      n = await note();
      check(n.includes(M.stalls.sugar.thing), `after taking it: ${n}`);
      const list = await page.evaluate(() => window.lamplightDebug.market.list());
      check(list.length === 1 && list[0].stall === 'sugar' && list[0].holiday === 'lantern', `kept: ${JSON.stringify(list)}`);

      // One thing a festival: the bookshop's stall talks, and no card.
      await touch('books');
      check((await note()).includes(M.stalls.books.holiday.lantern), 'the book stall has no word for the lanterns');
      await sleep(300);
      check(!(await card.count()), 'a second card this festival');
      // Again, an everyday word.
      await touch('books');
      const again = await note();
      check(M.stalls.books.lines.some((l) => again.includes(l)), `the second word at the book stall: ${again}`);
      await shop.shot(join(out, 'market-books.png'));

      // At home it stands on the bookcase, and its label says where it came from.
      await page.evaluate(() => window.lamplightDebug.street.onFront('cafe', true));
      await sleep(1500);
      const home = await page.evaluate(() => window.lamplightDebug.market.home());
      check(home.shown?.stall === 'sugar' && home.text.includes(M.holidays.lantern), `at home: ${JSON.stringify(home)}`);
      await page.evaluate(() => window.lamplightDebug.scene.activate('keepsake'));
      await sleep(400);
      await shop.shot(join(out, 'market-home.png'));

      // Gone by nine, and not out on a day with no festival (back out on the street, which rests while you are in).
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await tick('2027-02-20T21:10:00');
      check(!(await on()), 'the market is still out after nine');
      await tick('2027-02-20T18:00:00');
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await sleep(400);
      check(!(await on()), 'a market with no festival');
    } finally {
      await shop.close();
    }
  },

  async hours(lang, out) {
    // plan-2.0.md J18: the signs by the doors turn by the clock, a click says the hours, three keepers walk to the bakery
    // for lunch, and the town map says which shops are not open.
    const L = locale(lang);
    const H = L.ui.hours;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const tick = async (iso) => { await page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso); await sleep(400); };
    const signs = () => page.evaluate(() => ({ ...window.lamplightDebug.hours.signs() }));
    const look = (x) => page.evaluate((v) => { window.lamplightDebug.street.cameras.main.scrollX = v; }, x - 160);
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const sign = async (id) => {
      await page.evaluate((i) => window.lamplightDebug.hours.touch(i), id);
      await sleep(300);
      const n = await note();
      check(n.includes(L.ui.town.shops[id]) && !/[{}]/.test(n), `the ${id} sign says: ${n}`);
      return n;
    };
    const mapTag = async (id) => {
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.map.button}"]`).click();
      const card = page.locator('.map-card');
      await card.waitFor({ timeout: 5000 });
      const tag = card.locator(`.map-shop[data-shop="${id}"] .map-hours`);
      const text = (await tag.count()) ? await tag.innerText() : null;
      return { card, text };
    };
    try {
      await sleep(2500);
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await tick('2026-12-08T10:00:00');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);

      // A Tuesday morning: every sign says open, and the post office's says till five.
      let s = await signs();
      check(Object.values(s).length === 7 && Object.values(s).every((v) => v === 'open'), `the signs at ten: ${JSON.stringify(s)}`);
      await look(1056);
      await sleep(300);
      const open = await sign('post');
      check(open.includes(H.state.open.split('{')[0]), `the post office open: ${open}`);
      await shop.shot(join(out, 'hours-open.png'));

      // Half past twelve: the post office and the florist at lunch, the bakery open, and Fern walking to the bakery.
      await tick('2026-12-08T12:30:03');
      s = await signs();
      check(s.post === 'lunch' && s.flowershop === 'lunch' && s.bakery === 'open' && s.print === 'lunch', `the signs at lunch: ${JSON.stringify(s)}`);
      const w = await page.evaluate(() => window.lamplightDebug.hours.walker());
      check(w && w.who === 'florist' && w.dir < 0, `nobody walking to lunch: ${JSON.stringify(w)}`);
      await look(Math.round(w.x));
      await sleep(200);
      await shop.shot(join(out, 'hours-lunch-walk.png'));
      await look(1056);
      await sleep(300);
      check((await sign('post')).includes(H.state.lunch.split('{')[0]), 'the post office sign at lunch');
      await shop.shot(join(out, 'hours-lunch.png'));
      let m = await mapTag('post');
      check(m.text === H.map.lunch, `the map's post office at lunch: ${m.text}`);
      check(!(await m.card.locator('.map-shop[data-shop="bakery"] .map-hours').count()), 'the map has the bakery not open at lunch');
      await shop.shot(join(out, 'hours-map.png'));
      await page.keyboard.press('Escape');
      await sleep(400);

      // Sunday: the post office's day off, and it says it opens tomorrow.
      await tick('2026-12-13T10:00:00');
      s = await signs();
      check(s.post === 'rest' && s.bakery === 'open', `the signs on Sunday: ${JSON.stringify(s)}`);
      const rest = await sign('post');
      check(rest.includes(H.days[0]) && rest.includes(H.when.tomorrow), `the post office on Sunday: ${rest}`);
      await shop.shot(join(out, 'hours-rest.png'));

      // Late at night every shop is shut.
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('night', true));
      await tick('2026-12-08T22:00:00');
      s = await signs();
      check(Object.values(s).every((v) => v === 'closed'), `the signs at night: ${JSON.stringify(s)}`);
      await look(town.fronts.find((f) => f.id === 'studio').door);
      await sleep(300);
      check((await sign('studio')).includes(H.state.closed.split('{')[0]), 'the studio closed at night');
      await shop.shot(join(out, 'hours-night.png'));
      m = await mapTag('print');
      check(m.text === H.map.closed, `the map's print shop at night: ${m.text}`);
      await page.keyboard.press('Escape');
    } finally {
      await shop.close();
    }
  },

  async belfry(lang, out) {
    const L = locale(lang);
    const B = L.ui.belfry;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.belfry.state());
    const tower = (st) => page.evaluate((s) => window.lamplightDebug.tower.set(s), st);
    const tick = (iso) => page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso);
    const touch = (id) => page.evaluate((i) => window.lamplightDebug.belfry.touch(i), id);
    const streetX = () => page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
    const knock = async () => {
      check(await page.evaluate(() => window.lamplightDebug.street.touchThing('tower')), 'no tower to click');
      await sleep(500);
    };
    const goIn = async () => {
      await knock();
      const offer = page.locator('.belfry-offer');
      await offer.waitFor({ timeout: 5000 });
      check((await offer.innerText()).includes(B.offer), `the card: ${await offer.innerText()}`);
      await page.locator('.belfry-go').click();
      let s = null;
      for (const end = Date.now() + 8000; Date.now() < end && !(s = await state()); await sleep(200));
      check(s, 'not inside the tower');
      return s;
    };
    const goOut = async () => {
      for (const end = Date.now() + 4000; Date.now() < end && (await state()) !== null; await sleep(200));
      check((await state()) === null, 'still in the tower');
      check(await page.evaluate(() => window.lamplightDebug.street.input.enabled && document.body.classList.contains('outside')), 'not back on the street');
    };
    const top = { bell: 0, works: 180, ground: 360 };
    const climbTo = async (floor) => {
      let s;
      for (const end = Date.now() + 3000; Date.now() < end && ((s = await state()).scroll !== top[floor]); await sleep(150));
      check(s.floor === floor && s.seen === floor, `not at the ${floor}: ${JSON.stringify(s)}`);
      return s;
    };
    try {
      await sleep(2500);
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await tick('2026-12-03T15:20:00');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + river.tower.x + river.tower.w / 2 - 160);
      await sleep(300);

      // Stopped: the door is boarded up.
      await tower('stopped');
      await knock();
      check(await page.locator('.belfry-offer').count() === 0, 'a card at the boarded door');

      // The scaffolding up: in at the door.
      await tower('scaffold');
      let s = await goIn();
      check(s.floor === 'ground' && s.stage === 'scaffold' && s.line === B.floors.ground.scaffold && s.bell === null
        && s.gears.every((g) => g.endsWith('-rust-0')), `in at the door: ${JSON.stringify(s)}`);
      check(await page.locator('.toolbar').evaluate((e) => getComputedStyle(e).visibility) === 'hidden', 'the toolbar is showing in the tower');
      check(!(await page.locator('.belfry-up').isHidden()) && await page.locator('.belfry-down').isHidden(), 'the ways up and down at the door');
      await shop.shot(join(out, 'belfry-scaffold-ground.png'));
      await page.keyboard.press('ArrowUp');
      s = await climbTo('works');
      check(s.line === B.floors.works.scaffold && s.pendulum === 0, `the works, rusted: ${JSON.stringify(s)}`);
      const before = await streetX();
      await page.keyboard.press('ArrowLeft');
      check(await streetX() === before, 'the street moved under the tower');
      await shop.shot(join(out, 'belfry-scaffold-works.png'));
      await page.locator('.belfry-up').click();
      s = await climbTo('bell');
      check(s.line === B.floors.bell.scaffold && await page.locator('.belfry-up').isHidden(), `the bell floor: ${JSON.stringify(s)}`);
      await touch('face');
      check((await state()).line === B.things.face.scaffold, 'the face says its look first');
      await touch('face');
      check((await state()).line === B.things.face.plain[0], 'then a plain line');
      await shop.shot(join(out, 'belfry-scaffold-bell.png'));
      await page.keyboard.press('Escape');
      await goOut();

      // Mended and lit, by day: the works go.
      await tower('lit');
      await goIn();
      await page.keyboard.press('ArrowUp');
      await climbTo('works');
      const seen = new Set();
      let swung = 0;
      for (let i = 0; i < 8; i++) {
        s = await state();
        seen.add(s.gears[0]);
        swung = Math.max(swung, Math.abs(s.pendulum));
        await sleep(300);
      }
      check(seen.size >= 2 && swung > 3 && s.gears.every((g) => !g.includes('rust')), `the works going: ${[...seen]} ${swung} ${JSON.stringify(s)}`);
      check(s.line === B.floors.works.lit, `the works, lit: ${s.line}`);
      await shop.shot(join(out, 'belfry-lit-works.png'));
      await page.keyboard.press('ArrowUp');
      s = await climbTo('bell');
      check(s.bell && s.bell.swinging === 0 && s.hands, `the bell up on its yoke: ${JSON.stringify(s)}`);
      // Three o'clock: three strokes, and the bell swings.
      await tick('2026-12-03T15:00:05');
      s = await state();
      const c = await page.evaluate(() => window.lamplightDebug.tower.chimes.slice());
      check(c.at(-1)?.strokes === 3 && c.at(-1).level === 1 && s.bell.swinging === 3 && s.line === B.rang, `three o'clock up by the bell: ${JSON.stringify(c)} ${JSON.stringify(s)}`);
      await sleep(400);
      check((await state()).bell.angle !== 0, 'the bell is not swinging');
      await shop.shot(join(out, 'belfry-lit-bell.png'));
      await sleep(5600);
      await touch('bell');
      s = await state();
      check(s.line === B.things.bell.lit && s.bell.swinging === 1, `a click rings it: ${JSON.stringify(s)}`);
      await page.locator('.belfry-out').click();
      await goOut();

      // At night: the bulbs on, and the bell keeps quiet.
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('night', true));
      await tick('2026-12-03T23:00:05');
      await sleep(400);
      await goIn();
      await page.keyboard.press('ArrowUp');
      await climbTo('works');
      await page.keyboard.press('ArrowUp');
      s = await climbTo('bell');
      await touch('bell');
      s = await state();
      check(s.lights && s.line === B.quiet && s.bell.swinging === 0, `the bell at night: ${JSON.stringify(s)}`);
      await shop.shot(join(out, 'belfry-night.png'));

      // The hour turns while you are up there: the sky, the stone and the bulbs go with it.
      const looks = {};
      for (const period of ['night', 'dawn', 'day', 'dusk', 'night']) {
        await page.evaluate((p) => window.lamplightDebug.scene.setPeriod(p, true), period);
        await sleep(300);
        s = await state();
        check(s.period === period && s.lights === (period === 'dusk' || period === 'night'), `${period} fell with you inside: ${JSON.stringify(s)}`);
        check((looks[period] ??= s.tint) === s.tint, `the stone at ${period}, there and back: ${s.tint}`);
        await shop.shot(join(out, `belfry-turned-${period}.png`));
      }
      check(looks.day === 0xffffff && looks.dawn === 0xffffff && new Set([looks.day, looks.dusk, looks.night]).size === 3, `the stone by the hour: ${JSON.stringify(looks)}`);
      await page.keyboard.press('Escape');
      await goOut();

      // With less motion: the view cuts from floor to floor, and the works stand still.
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = true; });
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await tick('2026-12-03T15:20:00');
      await goIn();
      await page.keyboard.press('ArrowUp');
      await sleep(150);
      s = await state();
      check(s.seen === 'works', `less motion, the view did not cut: ${JSON.stringify(s)}`);
      const still = s.gears[0];
      await sleep(1500);
      s = await state();
      check(s.gears[0] === still && s.pendulum === 0, `less motion, the works move: ${JSON.stringify(s)}`);
      await page.locator('.belfry-out').click();
      await goOut();
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = false; });
    } finally { await shop.close(); }
  },

  /**
   * Stargazing from the belfry (plan-2.0.md J46). The tower lit, up on the bell floor the telescope: by day it shows only
   * sky, under rain only cloud. On a clear winter night it shows Cassiopeia and Orion: click every star of the W and it
   * joins up and is named, and goes into the town's record; then Orion. Esc puts the telescope away and leaves you in the
   * tower; looking again, both are drawn already. The record has a page for them.
   */
  async stars(lang, out) {
    const L = locale(lang);
    const S = L.ui.stars;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
    const belfry = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/belfry.json'), 'utf8'));
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const inside = () => page.evaluate(() => window.lamplightDebug.belfry.state());
    const sky = () => page.evaluate(() => window.lamplightDebug.stars.state());
    const kept = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.stars;
    const card = page.locator('.stars-card');
    const scope = async () => {
      const box = await page.locator('#game canvas').boundingBox();
      const k = box.width / 320;
      await page.mouse.click(box.x + (belfry.scope.x + belfry.scope.w / 2) * k, box.y + (belfry.scope.y + belfry.scope.h / 2) * k);
      await sleep(500);
    };
    const tap = async (p) => {
      const box = await card.locator('.stars-sky').boundingBox();
      await page.mouse.click(box.x + (p.x + 0.5) * (box.width / 320), box.y + (p.y + 0.5) * (box.height / 180));
      await sleep(120);
    };
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setSeason('winter'); s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await page.evaluate(() => window.lamplightDebug.tower.set('lit'));
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + river.tower.x + river.tower.w / 2 - 160);
      await sleep(300);
      await page.evaluate(() => window.lamplightDebug.belfry.enter());
      let s = null;
      for (const end = Date.now() + 8000; Date.now() < end && !(s = await inside()); await sleep(200));
      check(s, 'not inside the tower');
      await page.evaluate(() => { window.lamplightDebug.belfry.step(1); window.lamplightDebug.belfry.step(1); });
      for (const end = Date.now() + 4000; Date.now() < end && (s = await inside()).scroll !== 0; await sleep(150));
      check(s.floor === 'bell' && s.line === L.ui.belfry.floors.bell.lit, `not up by the bell: ${JSON.stringify(s)}`);

      // By day, only sky; at night in the rain, only cloud.
      await scope();
      check((await inside()).line === S.light && (await inside()).period === 'day' && await card.count() === 0, `by day: ${JSON.stringify(await inside())}`);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setPeriod('night', true); s.setWeather('rain', null, false); });
      await sleep(300);
      await scope();
      check((await inside()).line === S.cloudy && await card.count() === 0, `in the rain: ${JSON.stringify(await inside())}`);

      // A clear winter night: Cassiopeia and Orion.
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      await sleep(300);
      await scope();
      await card.waitFor({ timeout: 5000 });
      check((await inside()).period === 'night' && (await inside()).lights, `stars in the telescope, but not night in the windows: ${JSON.stringify(await inside())}`);
      check((await inside()).line === L.ui.belfry.floors.bell.lit, `stars in the telescope, and under it still: ${(await inside()).line}`);
      let v = await sky();
      check(v.season === 'winter' && v.up.map((c) => c.id).join() === 'cassiopeia,orion' && v.up.every((c) => c.lit.length === 0), `the winter sky: ${JSON.stringify(v)}`);
      check((await card.locator('.stars-tonight').innerText()).includes(S.names.orion), 'no Orion among tonight\'s');
      await shop.shot(join(out, 'stars-winter.png'));
      const [w, orion] = v.up;
      for (const p of w.stars.slice(0, 3)) await tap(p);
      v = await sky();
      check(v.up[0].lit.length === 3 && !v.up[0].traced, `three stars of the W: ${JSON.stringify(v.up[0])}`);
      await shop.shot(join(out, 'stars-half.png'));
      for (const p of w.stars.slice(3)) await tap(p);
      await sleep(400);
      v = await sky();
      check(v.up[0].traced && v.say.includes(S.names.cassiopeia) && v.say.includes(S.first) && v.say.includes(S.about.cassiopeia), `the W found: ${JSON.stringify(v)}`);
      check(await card.locator('.stars-label[data-id="cassiopeia"]').innerText() === S.names.cassiopeia, 'Cassiopeia not named in the sky');
      check(JSON.stringify(kept()?.map((c) => c.id)) === '["cassiopeia"]', `not written down: ${JSON.stringify(kept())}`);
      // A click in the dark between does nothing.
      await tap({ x: 5, y: 175 });
      check((await sky()).up[1].lit.length === 0, 'a click in the dark lit a star');
      for (const p of orion.stars) await tap(p);
      await sleep(400);
      v = await sky();
      check(v.up[1].traced && v.say.includes(S.names.orion) && v.say.includes(S.all), `Orion found: ${JSON.stringify(v)}`);
      const between = lang === 'en' ? ' ' : '';
      const said = await card.locator('.stars-say').innerText();
      check(said === [S.found.replace('{name}', S.names.orion), S.first, S.all].join(between), `the sentences on the card: ${said}`);
      await shop.shot(join(out, 'stars-found.png'));

      // Esc puts it away; you are still up by the bell. Looking again, both are there already.
      await page.keyboard.press('Escape');
      await sleep(300);
      check(await card.count() === 0 && (await inside())?.floor === 'bell', 'Esc did more than put the telescope away');
      await scope();
      await card.waitFor({ timeout: 5000 });
      v = await sky();
      check(v.up.every((c) => c.traced) && v.say === S.all, `looking again: ${JSON.stringify(v)}`);
      await card.locator('.stars-done').click();
      await page.evaluate(() => window.lamplightDebug.belfry.leave());
      await sleep(500);

      // The town's record has them.
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.back}"]`).click();
      await sleep(1500);
      const book = page.locator('.chronicle-card');
      for (let i = 0; i < 5 && (await book.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
      for (let i = 0; i < 16 && (await book.getAttribute('data-part')) !== 'stars'; i++) { await book.locator('.chronicle-next').click(); await sleep(200); }
      check((await book.getAttribute('data-part')) === 'stars', 'no page for the stars');
      check(await book.locator('.chronicle-entry[data-id="orion"]').count() === 1 && await book.locator('.chronicle-slot').count() === 4, 'the stars page');
      await shop.shot(join(out, 'stars-record.png'));
    } finally { await shop.close(); }
  },

  /**
   * Fishing with the old angler (plan-2.0.md J31). At dawn in summer, the angler's card has "sit and fish": pulled at the
   * nibble it is too soon; pulled while the float is under, a crucian, the first, written down; another, not the first;
   * left too long, it gets away; the space bar pulls too.
   */
  async fishing(lang, out) {
    const L = locale(lang);
    const F = L.ui.fishing;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.fishing.state());
    const until = async (phase, ms = 9000) => {
      for (const end = Date.now() + ms; Date.now() < end && (await state())?.phase !== phase; await sleep(100));
      check((await state())?.phase === phase, `never got to ${phase}: ${JSON.stringify(await state())}`);
    };
    const kept = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.fish;
    const card = page.locator('.fishing-card');
    const name = (id) => (lang === 'en' ? F.fish[id].name.toLowerCase() : F.fish[id].name);
    try {
      await sleep(2500);
      await page.evaluate(() => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason('summer');
        scene.setWeather('clear', null, false);
        scene.setPeriod('dawn', true);
      });
      await sleep(900);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + 784 - 320);
      await sleep(600);
      check(await page.evaluate(() => window.lamplightDebug.street.touchThing('angler')), 'no angler to click');
      await page.locator('.ride-offer').waitFor({ timeout: 5000 });

      // A nibble first: pulled then, it is too soon.
      await page.evaluate(() => window.lamplightDebug.fishing.roll(0.9));
      await page.locator('.fish-sit').click();
      await card.waitFor({ timeout: 5000 });
      check((await card.locator('.fishing-say').innerText()).includes(F.wait), 'no word to wait');
      await until('nibble');
      check((await card.locator('.fishing-say').innerText()).includes(F.nibble) && await card.locator('.fishing-float').getAttribute('data-frame') === 'float-nibble', 'the float did not twitch');
      await shop.shot(join(out, 'fishing-nibble.png'));
      await card.locator('.fishing-pull').click();
      check((await state()).phase === 'early' && (await card.locator('.fishing-say').innerText()).includes(F.early), `not too soon: ${JSON.stringify(await state())}`);

      // Pulled while the float is under: a crucian, the first, written down.
      await page.evaluate(() => window.lamplightDebug.fishing.roll(0.1, 0));
      await card.locator('.fishing-again').click();
      await until('bite');
      check(await card.locator('.fishing-float').getAttribute('data-frame') === 'float-bite', 'the float is not under');
      await shop.shot(join(out, 'fishing-bite.png'));
      await card.locator('.fishing-pull').click();
      await until('caught', 3000);
      let s = await state();
      let said = await card.locator('.fishing-say').innerText();
      check(s.fish === 'crucian' && s.first && said.includes(F.caught.replace('{fish}', name('crucian'))) && said === [F.caught.replace('{fish}', name('crucian')), F.first].join(lang === 'en' ? ' ' : ''), `the first catch: ${said} ${JSON.stringify(s)} ${said}`);
      check((await card.locator('.fishing-about').innerText()).includes(F.fish.crucian.about) && await card.locator('.fishing-fish').getAttribute('data-frame') === 'fish-crucian' && await card.locator('.fishing-float').isHidden(), 'the crucian is not shown, or the float still is');
      check(kept()?.length === 1 && kept()[0].id === 'crucian' && kept()[0].n === 1 && /^\d{4}-\d{2}-\d{2}$/.test(kept()[0].date), `not written down: ${JSON.stringify(kept())}`);
      await shop.shot(join(out, 'fishing-caught.png'));

      // Another of the same: not the first.
      await page.evaluate(() => window.lamplightDebug.fishing.roll(0.1, 0));
      await card.locator('.fishing-again').click();
      await until('bite');
      await card.locator('.fishing-pull').click();
      await until('caught', 3000);
      s = await state();
      said = await card.locator('.fishing-say').innerText();
      check(s.fish === 'crucian' && !s.first && !said.includes(F.first) && kept()[0].n === 2, `the second: ${JSON.stringify(s)} ${JSON.stringify(kept())}`);

      // Left too long, it gets away.
      await page.evaluate(() => window.lamplightDebug.fishing.roll(0.1));
      await card.locator('.fishing-again').click();
      await until('late', 8000);
      check((await card.locator('.fishing-say').innerText()).includes(F.late), 'it did not get away');

      // The space bar pulls: the last kind that bites at dawn in summer, a loach.
      await page.evaluate(() => window.lamplightDebug.fishing.roll(0.1, 0.99));
      await card.locator('.fishing-again').click();
      await until('bite');
      await page.keyboard.press('Space');
      await until('caught', 3000);
      s = await state();
      check(s.fish === 'loach' && s.first && kept().length === 2, `the space bar: ${JSON.stringify(s)}`);
      await card.locator('.fishing-done').click();
      check(await card.count() === 0, 'the card stayed open');
    } finally { await shop.close(); }
  },

  /**
   * The town map (plan-2.0.md J16): opened from the toolbar in the cafe, it has both streets with every shop on them, the
   * cafe marked as where you are and its people in it. A shop's name takes the view out and along the street to that
   * shop's door, over the bridge to the bookshop and back again; the M key opens it as well. At dawn the angler is on
   * the dock.
   */
  async townmap(lang, out) {
    const L = locale(lang);
    const M = L.ui.map;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const card = page.locator('.map-card');
    const here = () => card.locator('.map-shop.here').getAttribute('data-shop');
    // Where the view is: the middle of the street in sight, and whether the street is what is on screen.
    const view = () => page.evaluate(() => {
      const street = window.lamplightDebug.street;
      return { mid: street.cameras.main.scrollX + 160, out: street.scene.isActive() };
    });
    const go = async (id) => {
      await card.locator(`.map-shop[data-shop="${id}"] .map-go`).click();
      await sleep(400);
      check(!(await card.count()), `the map stayed open after going to ${id}`);
      await sleep(2600);
    };
    try {
      await sleep(2500);
      await page.locator(`.toolbar button.tool-btn[aria-label="${M.button}"]`).click();
      await card.waitFor({ timeout: 5000 });
      check((await card.locator('.card-title').innerText()) === M.title, 'the map has no title');
      check(await card.locator('.map-street').count() === 2, 'the map has not two streets');
      const names = await card.locator('.map-go').allInnerTexts();
      const want = ['cafe', 'study', 'print', 'studio', 'workshop', 'bakery', 'post', 'flowershop', 'bookshop'].map((id) => L.ui.town.shops[id]);
      // Each name starts with a capital on its tile, as a heading does.
      check(JSON.stringify(names.map((n) => n.toLowerCase())) === JSON.stringify(want.map((n) => n.toLowerCase())), `the map's shops: ${names.join(', ')}`);
      check((await here()) === 'cafe', `in the cafe the map says you are at ${await here()}`);
      const inCafe = await card.locator('.map-shop[data-shop="cafe"] .map-inside').innerText();
      check(inCafe.includes(L.actors.adeng), `the map has nobody the cafe knows in it: ${inCafe}`);
      check((await card.locator('.map-shop[data-shop="study"] .map-inside').innerText()).length > 0, 'the study tile is blank');
      await shop.shot(join(out, 'townmap-cafe.png'));

      // Over the bridge to the bookshop: out of the cafe, along the street, and the map then says you are there.
      await go('bookshop');
      let at = await view();
      check(at.out, 'going to the bookshop did not take the view out to the street');
      await shop.shot(join(out, 'townmap-bookshop.png'));
      await page.keyboard.press('m');
      await card.waitFor({ timeout: 5000 });
      check((await here()) === 'bookshop', `after going there the map says you are at ${await here()}, the view at ${at.mid}`);

      // At dawn on a dry day the angler is out on the dock, and the map says so.
      await card.locator('.close').click();
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, false); s.setPeriod('dawn', true); });
      await sleep(900);
      await page.keyboard.press('M');
      await card.waitFor({ timeout: 5000 });
      const dock = await card.locator('.map-dock').innerText().catch(() => '');
      check(dock === M.dock.replace('{names}', M.angler), `the dock line at dawn: ${dock}`);
      await shop.shot(join(out, 'townmap-dawn.png'));

      // And back along the street to the bakery.
      await go('bakery');
      at = await view();
      await page.keyboard.press('m');
      await card.waitFor({ timeout: 5000 });
      check((await here()) === 'bakery', `after going back the map says you are at ${await here()}, the view at ${at.mid}`);
      await shop.shot(join(out, 'townmap-bakery.png'));
    } finally { await shop.close(); }
  },

  /**
   * The river through the year (plan-2.0.md J5): out on the river street with the clock turned to a fine day, rain, a
   * winter's snow, the dragon boat festival and mid-autumn night. The sun glints and the ducks swim; the rain rings the
   * water; the snow freezes it and nothing is out on it; the dragon boat rows by; moon lanterns float in the dark.
   */
  async festivals(lang, out) {
    // plan-2.0.md J25: small things at the festivals on the river street. Riddle lanterns under the lamps on the lantern
    // festival evening; a dragon boat race from the bridge, guessing the winner; the moon rising at mid-autumn and a
    // plate of mooncakes on the bench.
    const L = locale(lang);
    const F = L.ui.festivals;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.festival.seen());
    const touch = async (id) => { await page.evaluate((i) => window.lamplightDebug.festival.touch(i), id); await sleep(400); };
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const look = (x) => page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, town.width + x);
    const turn = async (season, holiday, period) => {
      await page.evaluate(([s, h, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(s);
        scene.setWeather('clear', h, false);
        scene.setPeriod(p, true);
      }, [season, holiday, period]);
      await sleep(1200);
    };
    try {
      await sleep(2500);
      await turn('winter', 'lantern', 'night');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await look(0);
      await sleep(600);

      // The lantern festival: riddles under both lamps. A wrong answer says so; the right one offers another.
      let v = await seen();
      check(v.moment === 'riddles' && v.riddles === 2, `the riddles: ${JSON.stringify(v)}`);
      await touch('lamp');
      const card = page.locator('.riddle-card');
      await card.waitFor({ timeout: 5000 });
      const q1 = await card.locator('.riddle-q').innerText();
      check(F.riddles.list.some((r) => r.q === q1), `not a riddle: ${q1}`);
      await card.locator('.riddle-option[data-right="false"]').first().click();
      check((await card.locator('.riddle-said').innerText()) === F.riddles.wrong, 'a wrong answer was not told');
      await shop.shot(join(out, 'festivals-riddle.png'));
      await card.locator('.riddle-option[data-right="true"]').click();
      check((await card.locator('.riddle-said').innerText()) === F.riddles.right, 'the right answer was not told');
      await card.locator('.riddle-next').click();
      const q2 = await page.locator('.riddle-card .riddle-q').innerText();
      check(q2 !== q1 && F.riddles.list.some((r) => r.q === q2), `the next riddle: ${q2}`);
      await page.keyboard.press('Escape');

      // The dragon boat festival: guess red, the roll makes blue win; the camera goes down the river with the leader.
      await turn('summer', 'dragon_boat', 'day');
      await look(0);
      await sleep(400);
      v = await seen();
      check(v.moment === 'race' && v.riddles === 0, `the race day: ${JSON.stringify(v)}`);
      await page.evaluate(() => window.lamplightDebug.festival.roll(0.9, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7));
      await touch('bridge');
      await page.locator('.race-offer').waitFor({ timeout: 5000 });
      check((await page.locator('.race-pick').count()) === 3, 'not three boats to pick');
      await page.locator('.race-pick[data-boat="red"]').click();
      await sleep(5000);
      v = await seen();
      check(v.race.length === 3 && new Set(v.race.map((b) => b.frame)).size === 3, `the race: ${JSON.stringify(v.race)}`);
      const river = await page.evaluate(() => window.lamplightDebug.street.river.seen());
      check(!river.things.some((t) => t.kind === 'dragonboat'), 'the everyday dragon boat is out in the race');
      const cam = await page.evaluate(() => window.lamplightDebug.street.cameras.main.scrollX);
      check(cam > town.width + 40, `the camera did not follow: ${cam}`);
      await shop.shot(join(out, 'festivals-race.png'));
      const lost = F.race.lost.replace('{boat}', F.race.boats.blue);
      check(await page.waitForFunction((t) => document.querySelector('.street-note')?.textContent?.includes(t), lost, { timeout: 20000 }).then(() => true, () => false), `who won: ${await note()}`);

      // Mid-autumn: the moon comes up beyond the bridge; mooncakes go on the bench, once.
      await turn('autumn', 'mid_autumn', 'night');
      await look(0);
      v = await seen();
      check(v.moment === 'moon' && v.moon, `the moon: ${JSON.stringify(v)}`);
      const low = v.moon.y;
      await sleep(15000);
      v = await seen();
      check(v.moon.y < low - 20 && v.moon.alpha === 1, `the moon did not rise: ${low} then ${JSON.stringify(v.moon)}`);
      await shop.shot(join(out, 'festivals-moon.png'));
      await touch('bench');
      await page.locator('.moon-offer').waitFor({ timeout: 5000 });
      await page.locator('.moon-lay').click();
      await sleep(400);
      check((await seen()).mooncakes && (await note()).includes(F.moon.laid), 'no mooncakes on the bench');
      await look(611 - 160);
      await sleep(400);
      await shop.shot(join(out, 'festivals-mooncakes.png'));
      await touch('bench');
      check((await note()).includes(F.moon.again) && (await page.locator('.moon-offer').count()) === 0, 'offered the mooncakes twice');

      // An ordinary night: none of it.
      await turn('autumn', null, 'night');
      v = await seen();
      check(v.moment === null && !v.moon && !v.mooncakes && v.riddles === 0, `an ordinary night: ${JSON.stringify(v)}`);
    } finally {
      await shop.close();
    }
  },

  async fireworks(lang, out) {
    // plan-2.0.md J45: fireworks over the river on New Year's night. The town's shells go up now and then, whistling up
    // and booming, louder on the river street; a click on the dock or the river sets off a round of your own; with less
    // motion asked for nothing flies, the water only glows; none of it on an ordinary night or before dark.
    const L = locale(lang);
    const F = L.ui.fireworks;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.fireworks.seen());
    const heard = () => page.evaluate(() => window.lamplightDebug.fireworks.heard());
    const touch = async (id) => { await page.evaluate((i) => window.lamplightDebug.fireworks.touch(i), id); await sleep(300); };
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const look = (x) => page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, x);
    const turn = async (holiday, period) => {
      await page.evaluate(([h, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason('winter');
        scene.setWeather('clear', h, false);
        scene.setPeriod(p, true);
      }, [holiday, period]);
      await sleep(1200);
    };
    const waitFor = async (test, ms) => {
      for (let t = 0; t < ms; t += 200) {
        const v = await seen();
        if (test(v)) return v;
        await sleep(200);
      }
      return seen();
    };
    const crustsLeft = () => page.evaluate(() => window.lamplightDebug.ducks.state().bag?.left ?? null);
    try {
      await sleep(2500);
      // Crusts from the bakery by day first (J35): at night a click on the water still sets off a round, since no duck
      // comes after dark, and the bag stays full.
      await turn('new_year', 'day');
      await page.evaluate(() => window.lamplightDebug.street.onFront('bakery', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await crustsLeft()) === null; await sleep(300));
      check((await crustsLeft()) === 5, `no crusts from the bakery: ${await crustsLeft()}`);
      await turn('new_year', 'night');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      // The far end of the river street: the dock, and the open sky over the trees.
      await look(town.width + 784 - 320);
      await sleep(400);
      const was = await heard();

      // The town's own shells: one goes up in every few seconds, and is heard at full on the river street.
      let v = await waitFor((s) => s.sparks > 0, 9000);
      check(v.on && v.sparks > 0, `no fireworks from the town: ${JSON.stringify(v)}`);
      const fresh = (x) => x.whistles > was.whistles && x.booms > was.booms && x.level === 1;
      let h = await heard();
      for (let t = 0; t < 9000 && !fresh(h); t += 300) { await sleep(300); h = await heard(); }
      check(fresh(h), `the town's fireworks were not heard on the river street: ${JSON.stringify(was)} then ${JSON.stringify(h)}`);

      // A round from the dock: four shells, the line on the note, bursts over the dock.
      await touch('dock');
      check(F.set.includes(await note()), `the dock's line: ${await note()}`);
      v = await waitFor((s) => s.mine === 4 && s.sparks > 0, 3000);
      check(v.mine === 4 && v.sparks > 0, `the round did not go up: ${JSON.stringify(v)}`);
      await sleep(900);
      await shop.shot(join(out, 'fireworks-round.png'));
      v = await seen();
      check(v.sparks >= 12 && v.glow >= 0, `the round's bursts: ${JSON.stringify(v)}`);
      await sleep(1500);
      await shop.shot(join(out, 'fireworks-bursts.png'));
      const booms = (await heard()).booms;
      // A click on the water sets off another, with the next line, crusts in hand or not.
      await touch('river');
      check(F.set.includes(await note()), `the river's line: ${await note()}`);
      check((await crustsLeft()) === 5, `a handful went on the water at night: ${await crustsLeft()} left`);
      await sleep(2000);
      check((await heard()).booms > booms, 'the round from the river was not heard');

      // Less motion asked for: nothing flies, the water only glows, and the note says so.
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = true; });
      await sleep(1200);
      await touch('dock');
      check((await note()) === F.calm, `the calm line: ${await note()}`);
      await sleep(1500);
      v = await seen();
      check(v.calm && v.sparks === 0 && v.trail === 0 && v.glow > 0, `with less motion: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'fireworks-calm.png'));
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = false; });

      // Back on the first street they are heard at half.
      await look(0);
      await sleep(200);
      const before = (await heard()).booms;
      for (let t = 0; t < 9000 && (await heard()).booms === before; t += 300) await sleep(300);
      h = await heard();
      check(h.booms > before && h.level === 0.5, `from the first street: ${JSON.stringify(h)}`);

      // Before dark, and on an ordinary night: none, and the dock says its everyday line.
      await look(town.width + 784 - 320);
      for (const [holiday, period] of [['new_year', 'dusk'], [null, 'night']]) {
        await turn(holiday, period);
        v = await seen();
        check(!v.on && v.sparks === 0, `${holiday} ${period}: ${JSON.stringify(v)}`);
        await touch('dock');
        check(!F.set.includes(await note()) && (await note()) !== F.calm, `${holiday} ${period}, the dock: ${await note()}`);
      }
    } finally {
      await shop.close();
    }
  },

  async snowman(lang, out) {
    // plan-2.0.md J43: a snowman on the river street on a snowy day. A click on the wildflowers by the bench offers to
    // build one; each click after adds a step, a picture each, up to the scarf. It stands into the night while it
    // snows, and is gone once the sky clears. With less motion asked for the steps still go on, without the hop.
    const L = locale(lang);
    const S = L.ui.snowman;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.snowman.seen());
    const touch = async () => { await page.evaluate(() => window.lamplightDebug.snowman.touch()); await sleep(500); };
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const offer = page.locator('.snowman-offer');
    const turn = async (sky, period) => {
      await page.evaluate(([s, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason('winter');
        scene.setWeather(s, null, false);
        scene.setPeriod(p, true);
      }, [sky, period]);
      await sleep(1200);
    };
    try {
      await sleep(2500);
      await turn('snow', 'day');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, town.width + 656 - 160);
      await sleep(600);

      let v = await seen();
      check(v.step === 0 && v.frame === null, `a snowman before any was built: ${JSON.stringify(v)}`);
      // No thanks: nothing built. Yes: the big ball.
      await touch();
      await offer.waitFor({ timeout: 5000 });
      await shop.shot(join(out, 'snowman-offer.png'));
      await page.locator('.snowman-no').click();
      await sleep(300);
      check((await seen()).step === 0, 'built one after no');
      await touch();
      await page.locator('.snowman-yes').click();
      await sleep(500);
      v = await seen();
      check(v.step === 1 && v.frame === 'snowman-1' && (await note()).includes(S.steps[0]), `the ball: ${JSON.stringify(v)} ${await note()}`);
      await shop.shot(join(out, 'snowman-ball.png'));
      // The head, the face and arms, the scarf: no card again, a line each.
      for (let i = 2; i <= 4; i++) {
        await touch();
        v = await seen();
        check(v.step === i && v.frame === `snowman-${i}` && (await note()).includes(S.steps[i - 1]), `step ${i}: ${JSON.stringify(v)} ${await note()}`);
        check((await offer.count()) === 0, `the card came back at step ${i}`);
      }
      await shop.shot(join(out, 'snowman-done.png'));
      await touch();
      check((await seen()).step === 4, 'the finished snowman grew');
      const said = await note();
      check(S.done.plain.some((l) => said.includes(l)), `a line about the finished snowman: ${said}`);

      // Night falls and it still snows: it stands under the lamp.
      await turn('snow', 'night');
      v = await seen();
      check(v.step === 4 && v.frame === 'snowman-4', `gone at nightfall: ${JSON.stringify(v)}`);
      await touch();
      check((await note()).includes(S.done.night), `the night line: ${await note()}`);
      await shop.shot(join(out, 'snowman-night.png'));

      // The sky clears: it is gone, and the wildflowers say their own line again.
      await turn('clear', 'day');
      v = await seen();
      check(v.step === 0 && v.frame === null, `still there with the sky clear: ${JSON.stringify(v)}`);
      await touch();
      check((await offer.count()) === 0 && (await note()).includes(L.ui.riverside.things.wildflowers.winter), `offered one with no snow: ${await note()}`);
      // Snow again at night: none to start in the dark.
      await turn('snow', 'night');
      await touch();
      check((await offer.count()) === 0 && (await seen()).step === 0, 'offered one in the dark');

      // Less motion: the steps still go on, without the hop.
      await turn('snow', 'day');
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = true; });
      await sleep(400);
      await touch();
      await page.locator('.snowman-yes').click();
      v = await page.evaluate(() => window.lamplightDebug.snowman.seen());
      check(v.step === 1 && v.scale === 1, `with less motion: ${JSON.stringify(v)}`);
      await page.evaluate(() => { window.lamplightDebug.scene.reducedMotion = false; });
    } finally {
      await shop.close();
    }
  },

  async kites(lang, out) {
    // plan-2.0.md J44: a kite from the bridge in spring. On a spring day under a dry sky the bridge offers three kites;
    // the one picked rises over the river on a string from the reel on the rail and sways, is reeled higher and lower,
    // is taken in, and comes down when the rain comes. The first kite of the spring is greeted once.
    const L = locale(lang);
    const K = L.ui.kites;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.kite.seen());
    const touch = async (id) => { await page.evaluate((i) => window.lamplightDebug.festival.touch(i), id); await sleep(400); };
    const note = () => page.locator('.street-note').innerText().catch(() => '');
    const noteHas = (t, timeout = 5000) => page.waitForFunction((x) => document.querySelector('.street-note')?.textContent?.includes(x), t, { timeout }).then(() => true, () => false);
    const turn = async (season, sky, period) => {
      await page.evaluate(([s, w, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(s);
        scene.setWeather(w, null, false);
        scene.setPeriod(p, true);
      }, [season, sky, period]);
      await sleep(1200);
    };
    try {
      await sleep(2500);
      await turn('spring', 'clear', 'day');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, town.width);
      await sleep(600);

      // The bridge offers three kites; the carp goes up from the reel on the rail to the middle height.
      await touch('bridge');
      await page.locator('.kite-offer').waitFor({ timeout: 5000 });
      check((await page.locator('.kite-pick').count()) === 3, 'not three kites to pick');
      await shop.shot(join(out, 'kites-offer.png'));
      await page.locator('.kite-pick[data-kite="carp"]').click();
      check(await noteHas(K.flying.replace('{kite}', K.names.carp)), `the kite going up: ${await note()}`);
      check(await page.locator('.kite-strip').isVisible(), 'no strip to reel the kite');
      check(await noteHas(K.first), `the first kite of spring was not greeted: ${await note()}`);
      let v = await seen();
      check(v.kite === 'carp' && v.level === 1 && v.string && v.reel && v.at && Math.abs(v.at.y - 46) <= 10, `the kite up: ${JSON.stringify(v)}`);
      const told = await page.evaluate(() => window.lamplightDebug.kite.told());
      check(told.length === 1 && /^kite-\d{4}$/.test(told[0]), `the first kite not remembered: ${told}`);
      const xs = [];
      for (let i = 0; i < 8; i += 1) { xs.push((await seen()).at.x); await sleep(250); }
      check(new Set(xs).size > 1, `the kite does not sway: ${xs}`);
      await shop.shot(join(out, 'kites-up.png'));

      // Reeled higher, as high as the string goes, then down to the lowest and no further.
      await page.locator('.kite-up').click();
      check(await noteHas(K.higher), `higher: ${await note()}`);
      await sleep(2000);
      v = await seen();
      check(v.level === 2 && v.at.y < 38, `the kite higher: ${JSON.stringify(v)}`);
      await page.locator('.kite-up').click();
      check(await noteHas(K.top), `the top: ${await note()}`);
      await shop.shot(join(out, 'kites-high.png'));
      await page.locator('.kite-down').click();
      await page.locator('.kite-down').click();
      check(await noteHas(K.lower), `lower: ${await note()}`);
      await page.locator('.kite-down').click();
      check(await noteHas(K.bottom), `the bottom: ${await note()}`);
      await sleep(2000);
      v = await seen();
      check(v.level === 0 && v.at.y > 54, `the kite low: ${JSON.stringify(v)}`);
      // A click on the kite lets it up a height; the bridge offers no second kite.
      await page.evaluate(() => window.lamplightDebug.kite.click());
      check((await seen()).level === 1, 'a click on the kite did not let it up');
      await touch('bridge');
      check(await noteHas(K.again) && (await page.locator('.kite-offer').count()) === 0, 'offered a second kite');

      // Taken in: it comes down to the reel and the strip goes.
      await page.locator('.kite-in').click();
      check(await noteHas(K.taken) && !(await page.locator('.kite-strip').isVisible()), 'not taken in');
      await sleep(3800);
      v = await seen();
      check(v.at === null && !v.string && !v.reel && v.kite === null, `the kite is still out: ${JSON.stringify(v)}`);

      // The butterfly goes up in the wind, no greeting this time, and comes down when the rain comes.
      await sleep(400);
      await turn('spring', 'wind', 'day');
      await touch('bridge');
      await page.locator('.kite-offer').waitFor({ timeout: 5000 });
      await page.locator('.kite-pick[data-kite="butterfly"]').click();
      await sleep(3500);
      check(!(await note()).includes(K.first), 'greeted the first kite twice');
      v = await seen();
      check(v.kite === 'butterfly' && v.at, `the butterfly: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'kites-wind.png'));
      await turn('spring', 'rain', 'day');
      check(await noteHas(K.grounded) && !(await page.locator('.kite-strip').isVisible()), `the rain did not bring it down: ${await note()}`);
      await sleep(3500);
      check((await seen()).at === null, 'the kite stayed up in the rain');
      await touch('bridge');
      check((await page.locator('.kite-offer').count()) === 0, 'a kite offered in the rain');

      // Summer: no kites from the bridge.
      await turn('summer', 'clear', 'day');
      await touch('bridge');
      check((await page.locator('.kite-offer').count()) === 0, 'a kite offered in summer');
    } finally {
      await shop.close();
    }
  },

  async review(lang, out) {
    // plan-2.0.md J24: the year in review. The year's story told, the record's last page sums the year up: how many,
    // who was on the most, the longest, a bar and the month's first picture; saved as one web page to keep.
    const L = locale(lang);
    const R = L.ui.chronicle.review;
    const year = Array.from({ length: 12 }, (_, i) => ({ day: `2026-${String(i + 1).padStart(2, '0')}-03`, done: i * 2 }));
    const round = (date, seconds) => ({ date, seconds, helpers: {}, waits: 0, waitedSeconds: 0 });
    const memo = (id, title, date, seconds, template) => ({ id, title, date, result: 'done', choices: {}, folder: join(tmpdir(), id), rounds: [round(date, seconds)], form: { template } });
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [memo('c1', 'Spring menu', '2026-02-10', 900, 'menu'), memo('c2', 'Market poster', '2026-02-20', 3000, 'poster'), memo('c3', 'Recipe cards', '2026-06-01', 600, 'recipe')],
        stuckNotes: [], greeted: 'c1',
        shop: { done: 3, told: ['town-move'], grown: [], met: [],
          town: { shops: {}, street: [], stories: {}, year, album: [{ day: '2026-02-11', part: 'grown', id: 'plant' }] } },
      }),
    });
    mkdirSync(join(home.data, 'album'), { recursive: true });
    copyFileSync(join(ROOT, 'assets/sprites/door-signs.png'), join(home.data, 'album', '2026-02-11-grown-plant.png'));
    const shop = await launch({ lang, home, speed: SPEED });
    const { page } = shop;
    const saveTo = join(mkdtempSync(join(tmpdir(), 'review-')), 'year.html');
    try {
      await sleep(2500);
      const book = page.locator('.chronicle-card');
      for (let i = 0; i < 5 && (await book.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
      for (let i = 0; i < 14 && (await book.getAttribute('data-part')) !== 'review'; i++) { await book.locator('.chronicle-next').click(); await sleep(200); }
      check((await book.getAttribute('data-part')) === 'review', 'no review page');
      await page.locator('.review-month').first().waitFor({ timeout: 5000 });
      const text = await book.innerText();
      check(text.includes(R.done.replace('{n}', '3')), `how many: ${text}`);
      check(text.includes(R.longest.replace('{title}', 'Market poster').replace('{minutes}', '50')), `the longest: ${text}`);
      // The bakery's keeper was on two of the three.
      check(text.includes(R.top.replace('{who}', L.actors.guiyi).replace('{n}', '2')), `who was on the most: ${text}`);
      check((await page.locator('.review-month').count()) === 12, 'not twelve months');
      check((await page.locator('.review-month[data-month="2026-02"] img.review-photo').count()) === 1, 'no picture beside February');
      await shop.shot(join(out, 'review-page.png'));

      // Kept as a web page: everything inside it.
      await shop.app.evaluate(({ dialog }, path) => { dialog.showSaveDialog = async (_win, opts) => { globalThis.offered = opts.defaultPath; return { canceled: false, filePath: path }; }; }, saveTo);
      await page.locator('.review-export').click();
      check(await page.waitForFunction((t) => document.querySelector('.review-saved')?.textContent === t, R.exported, { timeout: 5000 }).then(() => true, () => false), 'no word that it was saved');
      const html = readFileSync(saveTo, 'utf8');
      check(html.startsWith('<!DOCTYPE html>') && html.includes('Market poster') && html.includes('data:image/png;base64,') && !/https?:\/\//.test(html), `the page saved: ${html.slice(0, 200)}`);
      const offered = await shop.app.evaluate(() => globalThis.offered);
      check(offered.endsWith(`${R.file.replace('{year}', '2026')}.html`), `the name offered: ${offered}`);
    } finally {
      await shop.close();
    }
  },

  async streetphotos(lang, out) {
    // plan-2.0.md J23: the album in the town's record. A chapter told, a festival and a thing grown today: out on the
    // street a picture of each is taken, kept as a file beside the save, and the record's last page shows them.
    const L = locale(lang);
    const C = L.ui.chronicle;
    // A plain day: near a festival the shop rightly owes a picture of that one too. Both clocks are moved to it, the
    // one the save is dated by and the one on the street.
    const today = '2027-04-12';
    const home = freshHome({
      'settings.json': onboarded(lang),
      'data-version.json': JSON.stringify({ data: 5 }),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [], greeted: 'c1',
        shop: { done: 6, told: ['town-move'], grown: [{ id: 'plant', date: today }], met: [],
          town: { shops: {}, street: [], stories: {}, year: [{ day: today, done: 6 }], holidays: [{ id: 'lantern', date: today }] } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: `${today}T10:20` });
    const { page } = shop;
    const taken = () => page.evaluate(() => window.lamplightDebug.album.taken());
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.album ?? [];
    const street = page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`);
    const back = page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.back}"]`);
    try {
      await sleep(2500);
      await page.evaluate(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, false); s.setPeriod('day', true); });
      await page.evaluate((t) => window.lamplightDebug.tower.tick(t), `${today}T10:20:00`);
      await street.click();
      for (const end = Date.now() + 15_000; Date.now() < end && (await taken()).length < 3; await sleep(300));
      check(JSON.stringify((await taken()).sort()) === JSON.stringify(['lantern', 'plant', 'year-1']), `pictures taken: ${JSON.stringify(await taken())}`);
      check(await page.waitForFunction((t) => document.querySelector('.street-note')?.textContent === t, C.album.taken, { timeout: 5000 }).then(() => true, () => false), 'no word that a picture was taken');
      const files = saved().map((p) => join(home.data, 'album', `${p.day}-${p.part}-${p.id}.png`));
      check(files.length === 3 && files.every((f) => existsSync(f) && statSync(f).size > 2000), `the album folder: ${JSON.stringify(saved())}`);

      // In and out again: nothing more is owed.
      await back.click();
      await sleep(1200);
      await street.click();
      await sleep(4000);
      check((await taken()).length === 3 && saved().length === 3, `taken again: ${JSON.stringify(await taken())}`);

      // A picture never takes the street from under the player: a tap meanwhile lands on what they see, and a move stays.
      const view = await page.evaluate(async () => {
        const { street } = window.lamplightDebug;
        const cam = street.cameras.main;
        cam.scrollX = 100;
        const shot = street.takePhoto(1500);
        const during = cam.scrollX;
        street.pan(1);
        const moved = cam.scrollX;
        await shot;
        return { during, moved, after: cam.scrollX };
      });
      check(view.during === 100 && view.moved > 100 && view.after === view.moved, `the view while a picture was taken: ${JSON.stringify(view)}`);
      await back.click();
      await sleep(1200);

      // The record's last page: the three, newest first, each its picture.
      const book = page.locator('.chronicle-card');
      for (let i = 0; i < 5 && (await book.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
      for (let i = 0; i < 12 && (await book.getAttribute('data-part')) !== 'album'; i++) { await book.locator('.chronicle-next').click(); await sleep(200); }
      check((await book.getAttribute('data-part')) === 'album' && (await book.locator('.chronicle-part').innerText()).includes(C.parts.album), 'no album page');
      const shown = await page.waitForFunction(() => [...document.querySelectorAll('.chronicle-photo-img')].filter((i) => i.naturalWidth === 320).length, null, { timeout: 5000 }).then((h) => h.jsonValue(), () => 0);
      check(shown === 3, `pictures on the page: ${shown}`);
      check((await book.innerText()).includes(C.holidays.lantern) && (await book.innerText()).includes(C.album.year.replace('{n}', '1')), `the captions: ${await book.innerText()}`);
      await shop.shot(join(out, 'album-page.png'));
    } finally {
      await shop.close();
    }
  },

  async towershows(lang, out) {
    // plan-2.0.md J22: each step the tower is mended is played out on the street once. The view goes to the tower, the
    // neighbours walk up and say their piece while the new part goes on, then walk off. A key cuts it short. When it is
    // lit the bell strikes for the first time.
    const L = locale(lang);
    const S = L.ui.shows;
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { muted: false }) }), speed: SPEED });
    const { page } = shop;
    const d = (f, arg) => page.evaluate(f, arg);
    const look = () => d(() => window.lamplightDebug.tower.look()?.stage ?? null);
    const wait = (f, arg, ms = 45_000) => page.waitForFunction(f, arg, { timeout: ms, polling: 200 }).then(() => true, () => false);
    try {
      await sleep(2500);
      await d(() => { const s = window.lamplightDebug.scene; s.setWeather('clear', null, false); s.setPeriod('day', true); });

      // Mended a step while you are in: it waits, and the street keeps the old tower.
      await d(() => window.lamplightDebug.shows.step('scaffold'));
      check((await d(() => window.lamplightDebug.shows.waiting())) === 'scaffold', 'no scene waiting for the scaffold');

      // Out: it plays.
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      check(await wait(() => window.lamplightDebug.shows.seen()?.line === 0, null, 20_000), 'the scaffold scene did not start');
      const first = S.line.replace('{who}', L.guests[S.scaffold[0].who]).replace('{text}', S.scaffold[0].text);
      check((await d(() => window.lamplightDebug.shows.caption())) === first, `first line: ${await d(() => window.lamplightDebug.shows.caption())}`);
      check(await wait(() => (window.lamplightDebug.shows.seen()?.reveal ?? 0) > 0.4, null, 15_000), 'the scaffold is not going up');
      const mid = await d(() => window.lamplightDebug.shows.seen());
      check((await look()) === 'stopped', `the tower moved on before its scene was over: ${await look()}`);
      check(mid.people.length === 3 && mid.people.every((p) => p.facing === 'up'), `at the tower: ${JSON.stringify(mid.people)}`);
      await shop.shot(join(out, 'towershows-scaffold.png'));
      check(await wait(() => window.lamplightDebug.shows.played().length === 1), 'the scaffold scene did not end');
      check((await look()) === 'scaffold' && !(await d(() => window.lamplightDebug.shows.played()[0].cut)), `after the scaffold: ${await look()}`);
      check((await d(() => window.lamplightDebug.shows.caption())) === null, 'the line stayed up');

      // Mended while out: at once. A key cuts it short, and the roof is simply on.
      await d(() => window.lamplightDebug.shows.step('roof'));
      check(await wait(() => window.lamplightDebug.shows.seen() !== null, null, 5000), 'the roof scene did not start');
      await sleep(2000);
      await page.keyboard.press('Escape');
      check(await wait(() => window.lamplightDebug.shows.played().length === 2, null, 3000), 'Escape did not end the roof scene');
      check((await look()) === 'roof' && (await d(() => window.lamplightDebug.shows.played()[1].cut)), `after cutting the roof short: ${await look()}`);

      // Lit, after a long time away: the last step is played, and the bell strikes for the first time.
      const before = await d(() => window.lamplightDebug.tower.chimes.length);
      await d(() => window.lamplightDebug.shows.step('lit'));
      check(await wait(() => window.lamplightDebug.shows.seen()?.struck === true), 'the bell did not strike');
      check((await d(() => window.lamplightDebug.tower.chimes.length)) === before, 'the first stroke went down as the hour');
      await shop.shot(join(out, 'towershows-lit.png'));
      check(await wait(() => window.lamplightDebug.shows.played().length === 3), 'the lit scene did not end');
      check((await look()) === 'lit', `after the lit scene: ${await look()}`);

      // Told once: back and forward again, no scene.
      await d(() => { window.lamplightDebug.shows.step('stopped'); window.lamplightDebug.shows.step('scaffold'); });
      check((await d(() => window.lamplightDebug.shows.waiting())) === null, 'the scaffold scene came round again');
    } finally {
      await shop.close();
    }
  },

  async riverseasons(lang, out) {
    // plan-2.0.md J21: the river through the year. Petals drift in spring, lotus leaves lie by the banks in summer,
    // fallen leaves float in autumn, and on winter's ice two people skate by day, gone at night.
    const L = locale(lang);
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.street.river.seen());
    const turn = async (season, sky, period = 'day') => {
      await page.evaluate(([s, k, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(s);
        scene.setWeather(k, null, false);
        scene.setPeriod(p, true);
      }, [season, sky, period]);
      await sleep(1500);
    };
    const count = (v, kind) => v.things.filter((t) => t.kind === kind).length;
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    try {
      await sleep(2500);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      await page.evaluate(() => window.lamplightDebug.street.lookAt('flowershop'));
      await sleep(600);
      for (const [season, sky, kind, least] of [['spring', 'clear', 'petal', 6], ['summer', 'clear', 'pad', 6], ['autumn', 'clear', 'leaf', 6], ['winter', 'snow', 'skater', 2]]) {
        await turn(season, sky);
        const v = await seen();
        check(count(v, kind) >= least, `${season}: ${count(v, kind)} ${kind} on the river: ${JSON.stringify(v.things.map((t) => t.kind))}`);
        if (kind === 'skater') {
          // Over to where they are skating, and still while the picture is taken.
          const at = v.things.find((t) => t.kind === 'skater').x;
          await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x - 160; }, town.width + at);
          await sleep(200);
        }
        await shop.shot(join(out, `riverseasons-${season}.png`));
      }
      // The skaters glide.
      const a = (await seen()).things.filter((t) => t.kind === 'skater').map((t) => t.x);
      await sleep(1500);
      const b = (await seen()).things.filter((t) => t.kind === 'skater').map((t) => t.x);
      check(JSON.stringify(a) !== JSON.stringify(b), `the skaters stand still: ${a} ${b}`);
      // Nobody on the ice at night; a plain winter day has nothing of the season.
      await turn('winter', 'snow', 'night');
      check(count(await seen(), 'skater') === 0, 'skating in the dark');
      await turn('winter', 'clear');
      const plain = await seen();
      check(plain.season === null && !plain.things.some((t) => ['petal', 'pad', 'leaf', 'skater'].includes(t.kind)), `a plain winter day: ${JSON.stringify(plain.things)}`);
    } finally {
      await shop.close();
    }
  },

  async river(lang, out) {
    const L = locale(lang);
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const seen = () => page.evaluate(() => window.lamplightDebug.street.river.seen());
    const look = (x) => page.evaluate((sx) => { window.lamplightDebug.street.cameras.main.scrollX = sx; }, x);
    const turn = async (season, sky, holiday, period) => {
      await page.evaluate(([s, k, h, p]) => {
        const scene = window.lamplightDebug.scene;
        scene.setSeason(s);
        scene.setWeather(k, h, false);
        scene.setPeriod(p, true);
      }, [season, sky, holiday, period]);
      await sleep(1200);
    };
    try {
      await sleep(2500);
      await turn('summer', 'clear', null, 'day');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.street.sys.isVisible()), 'the street did not show');
      await page.evaluate(() => window.lamplightDebug.street.lookAt('flowershop'));
      await sleep(600);

      // A fine day: the sun glints on the water and the two ducks are out.
      let v = await seen();
      check(v.water === 'glint' && v.glints > 0 && !v.ice, `a fine day: ${JSON.stringify(v)}`);
      check(v.things.filter((t) => t.kind === 'duck').length === 2, `the ducks are not out: ${JSON.stringify(v.things)}`);
      const duck = v.things.find((t) => t.kind === 'duck');
      await look(town.width + duck.x - 160);
      await sleep(300);
      await shop.shot(join(out, 'river-fine.png'));

      // Rain: rings spread on the water in view.
      await turn('summer', 'rain', null, 'day');
      await page.evaluate(() => window.lamplightDebug.street.lookAt('bookshop'));
      await sleep(1500);
      v = await seen();
      check(v.water === 'ripples' && v.ripples > 3 && v.glints === 0, `rain on the river: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'river-rain.png'));

      // A winter's snow: the river iced over, only skaters out on it (J21).
      await turn('winter', 'snow', null, 'day');
      v = await seen();
      check(v.water === 'ice' && v.ice && v.things.every((t) => t.kind === 'skater'), `snow on the river: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'river-snow.png'));

      // The dragon boat festival: the dragon boat rows by (it crosses every seventy seconds).
      await turn('summer', 'clear', 'dragon_boat', 'day');
      const boat = await page.waitForFunction(() => window.lamplightDebug.street.river.seen().things.find((t) => t.kind === 'dragonboat') ?? null, null, { timeout: 80_000, polling: 250 })
        .then((h) => h.jsonValue(), () => null);
      check(boat !== null, 'no dragon boat on the river on its day');
      if (boat) {
        await look(town.width + boat.x - 160);
        await sleep(200);
        await shop.shot(join(out, 'river-dragon-boat.png'));
      }

      // Mid-autumn night: moon lanterns afloat, glowing in the dark; the ducks asleep.
      await turn('autumn', 'clear', 'mid_autumn', 'night');
      await page.evaluate(() => window.lamplightDebug.street.lookAt('flowershop'));
      await sleep(600);
      v = await seen();
      check(v.things.filter((t) => t.kind === 'moonlantern').length >= 5 && !v.things.some((t) => t.kind === 'duck'), `mid-autumn night: ${JSON.stringify(v.things)}`);
      await shop.shot(join(out, 'river-mid-autumn.png'));
    } finally { await shop.close(); }
  },

  /**
   * The clock tower mended (plan-2.0.md J6): out on the river street, the tower in each of its six looks, as the debug
   * switch sets it until the year's story does (J7). Its hands keep the shop's time once on; lit, it glows after dark and
   * strikes the hour: three strokes at three, none at eleven at night, each hour once, quieter on the first street and
   * fainter still at home, where someone says so on the day's first chime. Each step it moves on has its word at home.
   */
  async clocktower(lang, out) {
    const L = locale(lang);
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
    const stages = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/tower.json'), 'utf8')).stages.filter((s) => s !== 'lights');
    const grow = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'cafe.yaml'), 'utf8')).grow;
    const first = (when) => grow.filter((l) => l.when === when).map((l) => l.bubbles[0]);
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const look = () => page.evaluate(() => window.lamplightDebug.tower.look());
    const chimes = () => page.evaluate(() => window.lamplightDebug.tower.chimes.slice());
    const tick = (iso) => page.evaluate((t) => window.lamplightDebug.tower.tick(t), iso);
    try {
      await sleep(2500);
      // Everything said from now on, as it appears over people's heads.
      await page.evaluate(() => {
        window.heard = [];
        setInterval(() => {
          const now = document.getElementById('labels').innerText;
          if (window.heard.at(-1) !== now) window.heard.push(now);
        }, 200);
      });
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await tick('2026-12-03T15:20:00');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.street.sys.isVisible()), 'the street did not show');
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + river.tower.x + river.tower.w / 2 - 160);
      await sleep(300);

      // As it stands at first, then each step of the mending; the hands on from the fifth, at twenty past three.
      let v = await look();
      check(v.stage === 'stopped' && v.hands === null && !v.lights, `the tower at first: ${JSON.stringify(v)}`);
      for (const stage of stages) {
        await page.evaluate((st) => window.lamplightDebug.tower.set(st), stage);
        await sleep(300);
        v = await look();
        const on = stage === 'hands' || stage === 'lit';
        check(v.stage === stage && (v.hands !== null) === on, `the tower ${stage}: ${JSON.stringify(v)}`);
        if (on) check(v.hands.hour === 100 && v.hands.minute === 120, `the hands at 3:20 point at ${JSON.stringify(v.hands)}`);
        await shop.shot(join(out, `clocktower-${stage}.png`));
      }
      // Lit, after dark: its bulbs glow over the night.
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('night', true));
      await sleep(500);
      check((await look()).lights, 'the lit tower is dark at night');
      await shop.shot(join(out, 'clocktower-night.png'));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(300);
      check(!(await look()).lights, 'the tower is lit by day');

      // Three o'clock on the river street: three strokes, full out; once only, however often the clock is looked at.
      await tick('2026-12-03T15:00:05');
      await tick('2026-12-03T15:00:40');
      let c = await chimes();
      check(c.length === 1 && c[0].strokes === 3 && c[0].level === 1, `three o'clock by the tower: ${JSON.stringify(c)}`);
      // Eleven at night: quiet.
      await tick('2026-12-03T23:00:05');
      check((await chimes()).length === 1, 'the bell struck at eleven at night');
      // Four o'clock from the first street: four strokes, quieter.
      await page.evaluate(() => window.lamplightDebug.street.lookAt('cafe'));
      await sleep(300);
      await tick('2026-12-04T16:00:05');
      c = await chimes();
      check(c.length === 2 && c[1].strokes === 4 && c[1].level < c[0].level, `four o'clock on the first street: ${JSON.stringify(c)}`);

      // Back in at home: five o'clock is fainter still, and someone there says so.
      await page.keyboard.press('Escape');
      await sleep(1000);
      check(!(await page.evaluate(() => window.lamplightDebug.street.sys.isVisible())), 'Escape did not bring me back in');
      await tick('2026-12-04T17:00:05');
      c = await chimes();
      check(c.length === 3 && c[2].strokes === 5 && c[2].level < c[1].level, `five o'clock at home: ${JSON.stringify(c)}`);
      const heard = (words) => page.evaluate((ws) => window.heard.some((h) => ws.some((w) => h.includes(w))), words);
      let news = false;
      let chimed = false;
      for (const end = Date.now() + 90_000; Date.now() < end && !(news && chimed); await sleep(500)) {
        news = await heard(first('tower_lit'));
        chimed = await heard(first('tower_chime'));
      }
      check(news, `nobody at home said the tower was mended: ${first('tower_lit')}`);
      check(chimed, 'nobody at home remarked on the chime');
      await shop.shot(join(out, 'clocktower-home.png'));
    } finally { await shop.close(); }
  },

  /**
   * The two streets together (plan-2.0.md J9). With the shop's clock set to the minute of each walk: Fern crosses the
   * bridge to the bakery, Auntie Olive the other way to the flower shop, and Pip comes back from the bookshop. Then
   * Iris goes out for colours and stops at Fern's door, Clem's next outing is to Uncle Page's, and both come home.
   */
  async twostreets(lang, out) {
    const L = locale(lang);
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
    const door = (id) => town.width + river.fronts.find((f) => f.id === id).door;
    const bridge = { from: town.width + river.bridge.x, to: town.width + river.bridge.x + river.bridge.w };
    // The walks go by the clock's minute: the n-th in the list (strolls.ts STROLLS), there or back, at `secs` into it.
    const WHO = ['florist', 'baker', 'bookseller', 'postman', 'student', 'granny', 'mechanic'];
    const minuteOf = (who, back, secs) => {
      const start = new Date(2026, 11, 3, 11, 0, 0).getTime();
      const want = WHO.indexOf(who) + (back ? WHO.length : 0);
      let m = Math.floor(start / 60000);
      while (m % (2 * WHO.length) !== want) m++;
      const d = new Date(m * 60000 + secs * 1000);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    const walking = () => page.evaluate(() => {
      const g = window.lamplightDebug.street;
      return g.strolling ? { ...g.strolling, cam: g.cameras.main.scrollX } : null;
    });
    const watch = async (who, back, secs) => {
      await page.evaluate((iso) => window.lamplightDebug.tower.tick(iso), minuteOf(who, back, secs));
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, bridge.from + (bridge.to - bridge.from) / 2 - 160);
      await sleep(400);
      return walking();
    };
    try {
      await sleep(2500);
      await page.evaluate(() => { window.lamplightDebug.scene.setPeriod('day', true); window.lamplightDebug.scene.setWeather('clear', null, false); });
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      check(await page.evaluate(() => window.lamplightDebug.street.sys.isVisible()), 'the street did not show');

      // Fern over the bridge to the bakery; Auntie Olive the other way, to the flower shop.
      let v = await watch('florist', false, 4.5);
      check(v && v.who === 'florist' && v.dir === -1 && v.x > bridge.from && v.x < bridge.to, `Fern is not on the bridge: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'twostreets-fern.png'));
      v = await watch('baker', false, 9.5);
      check(v && v.who === 'baker' && v.dir === 1 && v.x > bridge.from && v.x < bridge.to, `Auntie Olive is not on the bridge: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'twostreets-olive.png'));
      // A round later, the way back: Pip home from the bookshop.
      v = await watch('postman', true, 12);
      check(v && v.who === 'postman' && v.dir === -1 && v.x > bridge.from && v.x < door('bookshop'), `Pip is not on the way back: ${JSON.stringify(v)}`);
      await shop.shot(join(out, 'twostreets-pip.png'));
      // At night nobody goes. The hour is set as well: they are out until eight, and the light is night from seven.
      await page.evaluate(() => { const d = window.lamplightDebug; d.scene.setPeriod('night', true); window.__hour = d.street.hour; d.street.hour = () => 22; });
      await sleep(400);
      check((await watch('florist', false, 4.5)) === null, 'a neighbour is out walking at night');
      await page.evaluate(() => { const d = window.lamplightDebug; d.street.hour = window.__hour; d.scene.setPeriod('day', true); });

      // Errands over the bridge, seen in the inset: Iris to Fern's for colours, then Clem to Uncle Page's.
      await page.keyboard.press('Escape');
      await sleep(800);
      const errand = async (who, to, name) => {
        await page.evaluate((w) => { void window.lamplightDebug.scene.walkTo(w, 'door'); }, who);
        let w = null;
        for (let i = 0; i < 90 && !(w && w.actor === who && Math.abs(w.x - to) < 2); i++) {
          await sleep(500);
          w = await page.evaluate(() => window.lamplightDebug.scene.streetWalker());
        }
        check(w && w.actor === who && Math.abs(w.x - to) < 2, `${who} did not get to the ${name}: ${JSON.stringify(w)}`);
        await shop.shot(join(out, `twostreets-${name}.png`));
        await page.evaluate((w) => { void window.lamplightDebug.scene.walkTo(w, 'counter'); }, who);
        let back = false;
        for (let i = 0; i < 120 && !back; i++) {
          await sleep(500);
          back = await page.evaluate((w) => window.lamplightDebug.scene.streetWalker() === null && window.lamplightDebug.scene.anchorOf(w) !== null, who);
        }
        check(back, `${who} did not come home from the ${name}`);
      };
      await errand('qingdai', door('flowershop'), 'flowershop');
      await errand('xiaoju', door('bookshop'), 'bookshop');
      await shop.shot(join(out, 'twostreets-home.png'));
    } finally { await shop.close(); }
  },

  /**
   * The year's story told through (plan-2.0.md J7). The shop's clock moves on a month at a time; each month the chapter's
   * teller comes: a neighbour walks into the shop and hands it over, one of the staff waits with a note until clicked.
   * Every card has its title, its lines and what changed; each is written down when closed, and the tower moves on a
   * look every two chapters until, after the twelfth, it stands mended and lit on the river street.
   */
  async mainstory(lang, out) {
    const L = locale(lang);
    const year = parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), 'year.yaml'), 'utf8'));
    // shared/mainstory.ts YEAR_TELLERS, and which of them come in from outside (the neighbours).
    const TELLERS = ['granny', 'adeng', 'mechanic', 'laoshi', 'bookseller', 'baker', 'qingdai', 'postman', 'florist', 'xiaodou', 'xiaoju', 'student'];
    const VISITING = new Set(['granny', 'mechanic', 'bookseller', 'baker', 'postman', 'florist', 'student']);
    const TOWER = ['stopped', 'stopped', 'stopped', 'stopped', 'scaffold', 'scaffold', 'roof', 'roof', 'face', 'face', 'hands', 'hands', 'lit'];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [], greeted: 'c1',
        shop: { done: 12, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {} } },
      }),
    });
    const saved = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.year ?? [];
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-01-05T10:00', year: true });
    const { page } = shop;
    const state = () => page.evaluate(() => window.lamplightDebug.year.state());
    const clickOn = async (who) => {
      const spot = await page.evaluate((w) => {
        const s = window.lamplightDebug.scene.actors.get(w).sprite;
        const r = document.querySelector('#game canvas').getBoundingClientRect();
        return { x: r.x + s.x * r.width / 320, y: r.y + (s.y - 10) * r.height / 180 };
      }, who);
      await page.mouse.click(spot.x, spot.y);
      await sleep(700);
    };
    try {
      await sleep(2500);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });

      // Granny is on her way in when you go out and open Old Zhou's story: hers does not take its place. She comes again.
      const guest = () => page.evaluate(() => window.lamplightDebug.scene.hasGuest());
      for (const end = Date.now() + 30_000; Date.now() < end && !(await guest()); await sleep(100));
      check(await guest(), 'nobody came in with the first chapter');
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(500);
      const zhou = await page.evaluate(() => {
        const { street } = window.lamplightDebug;
        street.cameras.main.scrollX = 465;
        const at = street.stories.spot('mechanic');
        const r = document.querySelector('#game canvas').getBoundingClientRect();
        return { x: r.x + (at.x - 465) * r.width / 320, y: r.y + at.y * r.height / 180 };
      });
      await page.mouse.click(zhou.x, zhou.y);
      const story = page.locator('.story-card[data-teller="mechanic"]');
      check(await story.count() === 1, 'a tap on Old Zhou did not open his story');
      for (const end = Date.now() + 30_000; Date.now() < end && (await guest()); await sleep(200));
      check(await story.count() === 1 && await page.locator('.year-card').count() === 0, "the year's chapter took the place of the story being read");
      await story.locator('button.primary').click();
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.back}"]`).click();
      await sleep(500);

      for (let n = 1; n <= 12; n++) {
        if (n > 1) await page.evaluate((iso) => window.lamplightDebug.year.clock(iso), `2027-${String(n).padStart(2, '0')}-05T10:00:00`);
        const who = TELLERS[n - 1];
        let v = await state();
        check(v.chapter === n && v.teller === who, `month ${n}: ${JSON.stringify(v)}`);
        const card = page.locator(`.year-card[data-year="${n}"]`);
        if (VISITING.has(who)) {
          // In through the door, to the counter, and the chapter handed over.
          for (const end = Date.now() + 45_000; Date.now() < end && (await card.count()) === 0; await sleep(300));
          check(await card.count() === 1, `${who} did not come in with chapter ${n}`);
        } else {
          let noted = false;
          for (const end = Date.now() + 10_000; Date.now() < end && !noted; await sleep(200)) noted = await page.evaluate((w) => window.lamplightDebug.scene.isSaying(w, ''), who);
          check(noted, `no note over ${who} with chapter ${n}`);
          if (n === 2) await shop.shot(join(out, 'mainstory-note.png'));
          await clickOn(who);
          check(await card.count() === 1, `clicking ${who} opened no card for chapter ${n}`);
        }
        const c = year[n - 1];
        const text = await card.innerText();
        check(text.includes(c.title) && text.includes(Object.values(c.lines[0])[0]) && text.includes(c.note), `chapter ${n}'s card: ${text}`);
        if ([1, 2, 6, 12].includes(n)) await shop.shot(join(out, `mainstory-${n}.png`));
        await card.locator('button.primary').click();
        for (const end = Date.now() + 5000; Date.now() < end && (await state()).told < n; await sleep(200));
        v = await state();
        check(v.told === n && v.chapter === null && saved().length === n, `chapter ${n} was not written down: ${JSON.stringify(v)} ${JSON.stringify(saved())}`);
        check(v.tower === TOWER[n], `after chapter ${n} the tower is ${v.tower}, not ${TOWER[n]}`);
        // The teller goes on their way before the next month comes.
        for (const end = Date.now() + 20_000; Date.now() < end && (await page.evaluate(() => window.lamplightDebug.scene.hasGuest())); await sleep(300));
      }
      // The year done: no thirteenth but the second year's first (plan-2.1.md K6), and the tower stands mended and lit on the river street.
      await page.evaluate(() => window.lamplightDebug.year.clock('2028-01-10T10:00:00'));
      const after = await state();
      check(after.story === 'band' && after.chapter === 1, `after the twelfth comes ${after.story} ${after.chapter}`);
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      // Out on the street the last step is played out first (J22); a key cuts it short.
      const lit = await page.waitForFunction(() => window.lamplightDebug.shows.seen()?.show ?? null, null, { timeout: 5000, polling: 200 }).then((h) => h.jsonValue(), () => null);
      check(lit === 'lit', `the tower's last scene did not play: ${lit}`);
      await page.keyboard.press('Escape');
      await sleep(800);
      const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
      const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + river.tower.x + river.tower.w / 2 - 160);
      await sleep(500);
      check((await page.evaluate(() => window.lamplightDebug.tower.look()))?.stage === 'lit', 'the tower on the street is not mended');
      await shop.shot(join(out, 'mainstory-tower.png'));
    } finally { await shop.close(); }
  },

  /**
   * The town's record (plan-2.0.md J8): the book on the home shop's shelf. With a full year behind the shop, every part
   * is filled in, each thing with its day, chapters unfold to read again, and the postcards page has every card ever
   * opened, more than the post office's wall holds. A new shop's book is all blanks, each page saying how things come;
   * opened on the Lantern Festival, that one festival is already written down.
   */
  async chronicle(lang, out) {
    const L = locale(lang);
    const C = L.ui.chronicle;
    const PARTS = ['year', 'stories', 'staff', 'grown', 'holidays', 'postcards', 'fish', 'pressed', 'club'];
    const yaml = (name) => parseYaml(readFileSync(join(ROOT, 'lines', ...(lang === 'en' ? ['en'] : []), name), 'utf8'));
    const year = yaml('year.yaml');
    const stories = yaml('stories.yaml');
    const staff = yaml('staff-stories.yaml');
    const day = (i) => `2027-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`;
    const told = (book) => Object.fromEntries(Object.entries(book).map(([who, chapters]) => [who, chapters.map((_, i) => day(i))]));
    const growth = Object.keys(L.growth);
    const street = Object.keys(C.street);
    const holidays = Object.keys(C.holidays);
    const fish = Object.keys(L.ui.fishing.fish);
    const pressed = Object.keys(L.ui.flowers.names);
    const friends = Array.from({ length: 8 }, (_, i) => ({ name: `Friend ${i + 1}`, home: i % 2 ? 'cafe' : 'study', date: i === 0 ? null : day(i), key: `k${i}` }));
    const full = {
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: [], stuckNotes: [], greeted: 'c1',
        shop: {
          done: 140, told: ['town-move'], met: [], grown: growth.map((id, i) => ({ id, date: day(i) })),
          town: {
            shops: {}, street: street.map((id, i) => ({ id, date: day(i) })), stories: told(stories), staff: told(staff),
            year: year.map((_, i) => ({ day: day(i), done: 1 + i * 10 })), holidays: holidays.map((id, i) => ({ id, date: day(i) })),
            fish: fish.map((id, i) => ({ id, date: day(i), n: i + 1 })),
            pressed: pressed.map((id, i) => ({ id, date: day(i % 8), n: 1 + (i % 3) })),
            clubNights: [{ day: '2027-04-16', book: 'Walden', answer: 'read' }, { day: '2027-04-23', book: null, answer: 'half' }],
          },
        },
      }),
      'postcards.json': JSON.stringify({ version: 1, cards: [], received: friends }),
    };
    const fresh = {
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({ commissions: [], stuckNotes: [], greeted: 'c1', shop: { done: 0, told: ['town-move'], grown: [], met: [], town: { shops: {}, street: [], stories: {} } } }),
    };
    const count = (book) => Object.values(book).reduce((n, c) => n + c.length, 0);
    const SIZE = { year: year.length, stories: count(stories), staff: count(staff), grown: growth.length + street.length, holidays: holidays.length, fish: fish.length, pressed: pressed.length, club: 2 };

    for (const [kind, seed, clock] of [['full', full, '2027-12-20T10:00'], ['fresh', fresh, '2027-02-20T10:00']]) {
      const home = freshHome(seed);
      const shop = await launch({ lang, home, speed: SPEED, clock });
      const { page } = shop;
      try {
        await sleep(2000);
        await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
        const book = page.locator('.chronicle-card');
        for (let i = 0; i < 5 && (await book.count()) === 0; i++) { await shop.hotspot(L.ui.objects.names.shelf); await sleep(600); }
        check(await book.count() === 1, `${kind}: the shelf opened no book`);
        check((await book.locator('.card-title').innerText()).includes(C.title), `${kind}: the book has no title`);
        for (const [i, part] of PARTS.entries()) {
          // 2.1 put pages of its own between these; they are turned past.
          for (let k = 0; i > 0 && k < 30 && (k === 0 || await book.getAttribute('data-part') !== part); k++) { await book.locator('.chronicle-next').click({ timeout: 3000 }).catch(() => {}); await sleep(250); }
          const at = page.locator('.chronicle-card');
          check(await at.getAttribute('data-part') === part, `${kind}: page ${i + 1} is ${await at.getAttribute('data-part')}, not ${part}`);
          check((await at.locator('.chronicle-part').innerText()).includes(C.parts[part]), `${kind}: no name on the ${part} page`);
          const dated = await at.locator('.chronicle-entry').count();
          const blank = await at.locator('.chronicle-blank').count();
          const hint = await at.locator('.chronicle-hint').count();
          if (kind === 'full') {
            const want = part === 'postcards' ? friends.length : SIZE[part];
            if (part === 'club') check((await at.innerText()).includes(C.clubNight.replace('{book}', 'Walden')) && (await at.innerText()).includes(C.clubNightAny), `full: the book club page: ${await at.innerText()}`);
            check(dated === want && blank === 0 && hint === 0, `full: ${part} has ${dated} dated, ${blank} blank, hint ${hint}; wanted ${want} dated`);
            if (part === 'year') {
              // A chapter unfolds to read again: its title, its first line, what changed.
              await at.locator('.chronicle-chapter summary').first().click();
              const text = await at.locator('.chronicle-chapter').first().innerText();
              check(text.includes(year[0].title) && text.includes(Object.values(year[0].lines[0])[0]) && text.includes(year[0].note), `full: chapter 1 does not unfold: ${text}`);
              await shop.shot(join(out, 'chronicle-full-year.png'));
            }
            if (part === 'postcards') {
              const text = await at.innerText();
              check(friends.every((f) => text.includes(f.name)) && text.includes(C.undated), `full: the postcards page is missing a card: ${text}`);
            }
            if (part === 'fish') check((await at.innerText()).includes(C.fishCount.replace('{n}', String(fish.length))), `full: no count on the fish page: ${await at.innerText()}`);
            if (part === 'pressed') check(await at.locator('.chronicle-pressed').count() === pressed.length, `full: no pressed flowers drawn: ${await at.innerText()}`);
            if (['grown', 'postcards', 'fish', 'pressed'].includes(part)) await shop.shot(join(out, `chronicle-full-${part}.png`));
          } else {
            // A new shop: blanks everywhere, each page with its line on how things come and no names given away. The
            // Lantern Festival, the day the shop opened, is the one thing written down.
            const lantern = part === 'holidays' ? 1 : 0;
            const want = part === 'postcards' || part === 'club' ? 0 : SIZE[part] - lantern;
            check(dated === lantern && blank === want && hint === 1, `fresh: ${part} has ${dated} dated, ${blank} blank, hint ${hint}`);
            check((await at.locator('.chronicle-hint').innerText()).includes(C.hints[part]), `fresh: the ${part} hint is wrong`);
            if (part === 'holidays') check((await at.locator('.chronicle-entry').innerText()).includes(C.holidays.lantern), 'fresh: the Lantern Festival is not written down');
            if (['year', 'grown', 'holidays'].includes(part)) await shop.shot(join(out, `chronicle-fresh-${part}.png`));
          }
        }
        if (kind === 'fresh') {
          const kept = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.holidays;
          check(JSON.stringify(kept) === JSON.stringify([{ id: 'lantern', date: '2027-02-20' }]), `fresh: the festival kept is ${JSON.stringify(kept)}`);
          // What has not grown gives nothing away.
          for (let i = 0; i < 30 && await book.getAttribute('data-part') !== 'grown'; i++) { await book.locator('.chronicle-prev').click({ timeout: 3000 }).catch(() => {}); await sleep(200); }
          const grown = await page.locator('.chronicle-card').innerText();
          check(street.every((id) => !grown.includes(C.street[id])), `fresh: the grown page names what has not grown: ${grown}`);
        }
        await page.keyboard.press('Escape');
        await sleep(300);
        check(await page.locator('.chronicle-card').count() === 0, `${kind}: Escape did not close the book`);
      } finally { await shop.close(); }
    }
  },

  /**
   * The flower shop comes alive (plan-2.0.md J12). The stand's six vases each hold a bunch for the day; the shop's two
   * finished flower cards hang on its wall; the card on the counter opens today's flowers. A neighbour comes in for
   * flowers, a word with Fern at the counter, and that vase stands empty: the sale is written down, and the card says who
   * took what.
   */
  async flowershelf(lang, out) {
    const L = locale(lang);
    const F = L.ui.flowers;
    const cards = ['A card for Mum', 'Thank-you flowers'];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: cards.map((title, i) => ({ id: `c${1760000000000 + i * 86400000}`, title, date: '2027-04-2' + i, result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: 'x', template: 'flowercard' } })),
        stuckNotes: [], greeted: 'c1',
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { flowershop: { done: 2, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-05-03T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const look = () => page.evaluate(() => window.lamplightDebug.flowers.look());
    const state = () => page.evaluate(() => window.lamplightDebug.flowers.state());
    try {
      await sleep(2500);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await page.evaluate(() => window.lamplightDebug.street.onFront('flowershop', true));
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== 'flowershop'; await sleep(300));
      check(await room() === 'flowershop', `did not go into the flower shop: ${await room()}`);
      // The shop keeps its own hours: daytime in here too, so a neighbour may come in.
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await sleep(1500);
      let v = await look();
      check(v.vases.length === 6 && v.vases.every((f) => /^[a-z]+-(bud|open|wilting)$/.test(f)), `the stand: ${JSON.stringify(v)}`);
      check(new Set(v.vases.map((f) => f.split('-')[0])).size === 6, `two vases hold the same flowers: ${v.vases}`);
      check(v.cards === 2 && JSON.stringify((await state()).cards) === JSON.stringify([...cards].reverse()), `the cards on the wall: ${JSON.stringify(await state())}`);
      const wallLabel = F.wall.replace('{title}', cards[1]);
      check(await page.evaluate((l) => [...document.querySelectorAll('button.hotspot')].some((b) => b.getAttribute('aria-label') === l), wallLabel), `no hotspot "${wallLabel}"`);
      await shop.shot(join(out, 'flowershelf-stand.png'));

      // The card on the counter: six vases, nobody in for flowers yet.
      await shop.hotspot(F.label);
      const card = page.locator('.flowers-card');
      await card.waitFor({ timeout: 5000 });
      check(await card.locator('.flower-row').count() === 6 && (await card.innerText()).includes(F.empty), `today's flowers: ${await card.innerText()}`);
      await shop.shot(join(out, 'flowershelf-card.png'));
      await page.keyboard.press('Escape');

      // A neighbour comes in for flowers.
      await page.evaluate(() => window.lamplightDebug.flowers.buyerNow());
      for (const end = Date.now() + 45_000; Date.now() < end && (await state()).sales.length === 0; await sleep(300)) {
        if (await page.evaluate(() => window.lamplightDebug.scene.hasGuest())) await shop.shot(join(out, 'flowershelf-buyer.png'));
      }
      const sale = (await state()).sales[0];
      check(sale && sale.day === '2027-05-03', `nobody bought flowers: ${JSON.stringify(await state())} ${JSON.stringify(await page.evaluate(() => window.lamplightDebug.flowers.why()))}`);
      const kept = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.flowers;
      check(JSON.stringify(kept) === JSON.stringify([sale]), `the sale was not written down: ${JSON.stringify(kept)}`);
      v = await look();
      check(v.vases[sale.slot] === 'vase', `vase ${sale.slot} still has flowers in it: ${v.vases}`);
      await shop.hotspot(F.label);
      await card.waitFor({ timeout: 5000 });
      const text = await card.innerText();
      check(await card.locator(`.flower-row[data-sold="${sale.who}"]`).count() === 1 && await card.locator('.flower-sold li').count() === 1 && text.includes(L.guests[sale.who]), `the card after the sale: ${text}`);
      await shop.shot(join(out, 'flowershelf-sold.png'));
      await page.keyboard.press('Escape');
    } finally { await shop.close(); }
  },

  /**
   * The bookshop's books (plan-2.0.md J13). Two book lists made, one on history and one on nature: the bookcase has two
   * cubbies filled, four books each, and the rest empty. Click it and the catalogue opens on the first cubby; turn the
   * page to the second and take a book home. Its gap shows on the shelf, it lies on the shelf at home, and a week later
   * Uncle Page comes round for it: the loan is written down as back, and the book is gone from home.
   */
  async bookshelf(lang, out) {
    const L = locale(lang);
    const B = L.ui.books;
    const lists = [['历史书单', 'History list', '想读点历史方面的书'], ['自然书单', 'Nature list', 'books about birds and insects']];
    const home = freshHome({
      'settings.json': onboarded(lang),
      'memory.json': JSON.stringify({
        commissions: lists.map(([zh, en, want], i) => ({ id: `c${1772000000000 + i * 86400000}`, title: lang === 'en' ? en : zh, date: `2027-03-0${i + 1}`, result: 'done', choices: {}, folder: 'C:/nowhere', form: { want, template: 'booklist' } })),
        stuckNotes: [], greeted: 'c1',
        shop: { done: 6, told: ['town-move'], grown: [], met: [], town: { shops: { bookshop: { done: 2, grown: [] } }, street: [], stories: {} } },
      }),
    });
    const shop = await launch({ lang, home, speed: SPEED, clock: '2027-03-10T10:00' });
    const { page } = shop;
    const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
    const look = () => page.evaluate(() => window.lamplightDebug.books.look());
    const state = () => page.evaluate(() => window.lamplightDebug.books.state());
    const loans = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).shop.town.loans ?? [];
    const go = async (where) => {
      await page.evaluate((w) => window.lamplightDebug.street.onFront(w, true), where);
      for (const end = Date.now() + 15_000; Date.now() < end && (await room().catch(() => null)) !== where; await sleep(300));
      check(await room() === where, `did not go into the ${where}: ${await room()}`);
      await page.evaluate(() => { window.lamplightDebug.scene.setWeather('clear', null, false); window.lamplightDebug.scene.setPeriod('day', true); });
      await sleep(1500);
    };
    try {
      await sleep(2500);
      await go('bookshop');
      check(JSON.stringify((await state()).cubbies.map((c) => c.topic)) === '["history","nature"]', `the cubbies: ${JSON.stringify(await state())}`);
      // The two lists' cubbies and last Wednesday's collected one (J37).
      check(JSON.stringify((await look()).shelf) === '[4,4,4]', `the bookcase: ${JSON.stringify(await look())}`);
      await shop.shot(join(out, 'bookshelf-case.png'));

      // The catalogue, a page to a cubby.
      await shop.hotspot(L.sceneText.bookshop.ui.objects.names.shelf);
      const card = page.locator('.catalogue-card');
      await card.waitFor({ timeout: 5000 });
      const cubby = card.locator('.catalogue-cubby');
      check((await cubby.innerText()).includes(B.topics.history) && await card.locator('.book-row').count() === 4, `the first page: ${await card.innerText()}`);
      check((await card.innerText()).includes(lists[0][lang === 'en' ? 1 : 0]), `the first page does not name its list: ${await card.innerText()}`);
      await shop.shot(join(out, 'bookshelf-catalogue.png'));
      await card.locator('.catalogue-next').click();
      check((await cubby.innerText()).includes(B.topics.nature), `the second page: ${await card.innerText()}`);

      // Take one home.
      const book = await card.locator('.book-borrow').first().getAttribute('data-book');
      const title = L.ui.books.titles[book].title;
      await card.locator('.book-borrow').first().click();
      for (const end = Date.now() + 5000; Date.now() < end && loans().length === 0; await sleep(200));
      check(JSON.stringify(loans()) === JSON.stringify([{ book, day: '2027-03-10' }]), `the loan was not written down: ${JSON.stringify(loans())}`);
      for (const end = Date.now() + 3000; Date.now() < end && await card.locator('.book-row[data-lent]').count() === 0; await sleep(200));
      check(await card.locator('.book-row[data-lent]').count() === 1 && await card.locator('.book-borrow').count() === 0, `the page after taking it: ${await card.innerText()}`);
      check(JSON.stringify((await look()).shelf) === '[4,3,4]', `no gap on the shelf: ${JSON.stringify(await look())}`);
      await shop.shot(join(out, 'bookshelf-lent.png'));
      await page.keyboard.press('Escape');

      // At home, on the shelf.
      await go('cafe');
      check((await look()).home === title, `the book is not on the shelf at home: ${JSON.stringify(await look())}`);
      const label = B.home.replace('{title}', title);
      check(await page.evaluate((l) => [...document.querySelectorAll('button.hotspot')].some((b) => b.getAttribute('aria-label') === l), label), `no hotspot "${label}"`);
      await shop.shot(join(out, 'bookshelf-home.png'));

      // A week on, Uncle Page comes for it.
      await page.evaluate(() => window.lamplightDebug.year.clock('2027-03-17T10:00:00'));
      await page.evaluate(() => window.lamplightDebug.books.sync());
      let seen = false;
      for (const end = Date.now() + 60_000; Date.now() < end && !loans()[0]?.back; await sleep(300)) {
        if (!seen && (await page.evaluate(() => window.lamplightDebug.scene.guest?.id)) === 'bookseller') {
          seen = true;
          await sleep(1200);
          await shop.shot(join(out, 'bookshelf-collect.png'));
        }
      }
      check(seen, 'Uncle Page did not come round');
      check(loans()[0]?.back === '2027-03-17', `the book did not go back: ${JSON.stringify(loans())}`);
      for (const end = Date.now() + 3000; Date.now() < end && (await look()).home !== null; await sleep(200));
      check((await look()).home === null, `the book is still at home: ${JSON.stringify(await look())}`);
    } finally { await shop.close(); }
  },

  async riverstreet(lang, out) {
    const town = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/town.json'), 'utf8'));
    const river = JSON.parse(readFileSync(join(ROOT, 'assets/sprites/river.json'), 'utf8'));
    const width = town.width + river.width;
    const L = locale(lang);
    const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang) }), speed: SPEED });
    const { page } = shop;
    try {
      await sleep(2500);
      await page.evaluate(() => { window.samePage = true; });
      const look = () => page.evaluate(() => {
        const g = window.lamplightDebug.street;
        return { out: g.sys.isActive() && g.sys.isVisible(), x: g.cameras.main.scrollX, room: window.lamplightDebug.scene.sys.isVisible(), same: window.samePage === true };
      });
      const clickAt = async (x, y) => {
        const { x: scroll } = await look();
        const box = await page.locator('#game canvas').boundingBox();
        const k = box.width / 320;
        await page.mouse.click(box.x + (x - scroll) * k, box.y + y * k);
        await sleep(500);
      };
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('day', true));
      await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
      await sleep(800);
      let v = await look();
      check(v.out, 'the street did not show');
      // Along to the far end with the arrow keys alone: the whole first street, the bridge and the riverbank.
      for (let i = 0; i < 60 && v.x < width - 320; i++) {
        await page.keyboard.press('ArrowRight');
        await sleep(40);
        v = await look();
      }
      check(v.x === width - 320, `the arrow keys stop at ${v.x}, short of the end of the riverbank at ${width - 320}`);
      check(await page.evaluate(() => ['river-street', 'river-fronts', 'river-props', 'tower'].every((k) => window.lamplightDebug.street.textures.exists(k))), 'the river street is not drawn');
      await shop.shot(join(out, 'riverstreet-bank.png'));
      for (const f of river.fronts) {
        await page.evaluate((id) => window.lamplightDebug.street.lookAt(id), f.id);
        await sleep(200);
        await shop.shot(join(out, `riverstreet-${f.id}.png`));
        // Open since J2: a click goes in, and the street button brings the street back.
        await clickAt(town.width + f.x + f.w / 2, 60);
        for (const end = Date.now() + 8000; Date.now() < end && (await page.evaluate(() => window.lamplightDebug.scene.room)) !== f.id; await sleep(300));
        v = await look();
        check(!v.out && (await page.evaluate(() => window.lamplightDebug.scene.room)) === f.id, `a click on the ${f.id} did not go in: ${JSON.stringify(v)}`);
        await page.locator(`.toolbar button.tool-btn[aria-label="${L.ui.toolbar.street}"]`).click();
        await sleep(800);
        check((await look()).out, `the street did not come back from the ${f.id}`);
      }
      // The tower between them is no door.
      await clickAt(town.width + river.tower.x + river.tower.w / 2, 60);
      check((await look()).out, 'a click on the clock tower took me off the street');
      // Over the bridge, by night and in the rain.
      await page.evaluate((x) => { window.lamplightDebug.street.cameras.main.scrollX = x; }, town.width + river.bridge.x + river.bridge.w / 2 - 160);
      await sleep(200);
      await shop.shot(join(out, 'riverstreet-bridge.png'));
      await page.evaluate(() => window.lamplightDebug.scene.setPeriod('night', true));
      await sleep(400);
      await shop.shot(join(out, 'riverstreet-night.png'));
      await page.evaluate(() => { window.lamplightDebug.scene.setPeriod('day', true); window.lamplightDebug.scene.setWeather('rain', null, false); });
      await sleep(800);
      await page.evaluate((id) => window.lamplightDebug.street.lookAt(id), 'flowershop');
      await sleep(400);
      await shop.shot(join(out, 'riverstreet-rain.png'));
      await page.evaluate(() => window.lamplightDebug.scene.setWeather('clear', null, false));
      // All the way back, and in at the cafe.
      await page.evaluate(() => window.lamplightDebug.street.lookAt('cafe'));
      await sleep(200);
      const cafe = town.fronts.find((f) => f.id === 'cafe');
      await clickAt(cafe.x + cafe.w / 2, 60);
      v = await look();
      check(!v.out && v.room && v.same, `going in at the cafe did not bring the room back on the same page: ${JSON.stringify(v)}`);
    } finally { await shop.close(); }
  },

  async study(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang, { scene: 'study' }) });
    const shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.shot(join(out, 'study.png'));
      await shop.openSettings('furnish');
      await sleep(300);
      await shop.shot(join(out, 'study-furnish.png'));
      const clear = await shop.page.evaluate(() => {
        const canvas = document.querySelector('canvas').getBoundingClientRect();
        return document.querySelector('.settings').getBoundingClientRect().left >= canvas.left + (180 / 320) * canvas.width;
      });
      check(clear, 'the card covers the rug in the study');
      await shop.page.keyboard.press('Escape');
      await sleep(300);
      const r = await runOne(shop, { template: 'plan', want: W[lang].plan });
      check(r.ok, 'did not finish in the study');
    } finally { await shop.close(); }
  },

  /** The corner window: shows who is busy and which item of the plan is under way while the shop is minimised. */
  async mini(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: Math.max(SPEED, 1200) });
    try {
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      await sleep(3000);
      const mini = await shop.away();
      if (process.env.SIM_DEBUG) console.log('mini: away');
      const text = await mini.evaluate(() => document.body.innerText);
      if (process.env.SIM_DEBUG) console.log('mini:', text);
      await mini.screenshot({ path: join(out, 'mini.png') });
      check(/\d/.test(text), `corner window shows no step count: ${JSON.stringify(text)}`);
      check(!/在忙：|Busy:/.test(text), `corner window puts a label in front of what is happening: ${JSON.stringify(text)}`);
    } finally { await shop.close(); }
  },

  /** The page walk: at three window sizes, every main card fits inside the window. */
  async walk(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const s = samples(home);
    const many = Array.from({ length: 12 }, (_, i) => {
      const file = join(home.home, 'samples', `a-rather-long-name-for-a-handed-over-file-${i + 1}.txt`);
      writeFileSync(file, 'x');
      return file;
    });
    const shop = await launch({ lang, home, speed: SPEED });
    const fits = async (selector, what) => {
      const box = await shop.page.locator(selector).first().boundingBox();
      const view = shop.page.viewportSize() ?? await shop.page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
      check(box, `${what}: not shown`);
      check(box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width + 1 && box.y + box.height <= view.height + 1,
        `${what} does not fit ${view.width}x${view.height}: ${JSON.stringify(box)}`);
    };
    try {
      check((await runOne(shop, { template: 'letter', want: W[lang].letter })).ok, 'first commission did not finish');
      await shop.page.keyboard.press('Escape');
      for (const size of ['small', 'medium', 'large']) {
        await shop.resize(size);
        await shop.shot(join(out, `walk-${size}-shop.png`));
        await shop.order({ template: 'album', want: W[lang].album, files: s.photos });
        await fits('form.commission', `${size} commission slip`);
        // What people type is in the plain face, like every other box: the handwriting font has only the shop's own words.
        const typed = await shop.page.locator('form.commission textarea').first().evaluate((e) => getComputedStyle(e).fontFamily);
        check(!typed.includes('Lamplight Hand'), `the slip's text box uses the handwriting font: ${typed}`);
        await shop.shot(join(out, `walk-${size}-slip.png`));
        await shop.page.keyboard.press('Escape');
        await sleep(300);
        // Many files with long names: the slip stays inside the window and its buttons can still be reached.
        await shop.order({ template: 'letter', want: W[lang].letter, files: many });
        await fits('form.commission', `${size} commission slip with many files`);
        await fits('form.commission .actions button.default', `${size} commission slip's hand-in button`);
        await shop.shot(join(out, `walk-${size}-slip-many.png`));
        await shop.page.keyboard.press('Escape');
        await sleep(300);
        for (const tab of ['basics', 'furnish', 'sight', 'work', 'about']) {
          await shop.openSettings(tab);
          await fits('.card.settings', `${size} settings ${tab}`);
          if (tab === 'basics' || tab === 'furnish') await shop.shot(join(out, `walk-${size}-settings-${tab}.png`));
          await shop.page.keyboard.press('Escape');
          await sleep(300);
        }
        await shop.hotspot(shop.L.ui.access.hotspotWorks);
        await fits('.card', `${size} works shelf`);
        await shop.shot(join(out, `walk-${size}-shelf.png`));
        await shop.page.keyboard.press('Escape');
        await sleep(300);
      }
    } finally { await shop.close(); }
  },

  /**
   * Upgrading: the data folders a shop had under 0.5.0, 0.6.1 and 0.7.0 (made by tools/sim/legacy.mjs into
   * legacy-out/) are opened by this version. Everything finished is still on the shelf and in the notebook,
   * the shop counts it, an old commission can be changed again, and 0.7.0's unfinished commission carries on.
   */
  /**
   * A new version from a local feed (road-to-1.1.md A1): the postman brings the letter with the version and the notes in
   * the shop's language, nothing downloads until "update", a commission after that runs to the end untouched, and the
   * version goes in only as the shop closes, after a copy of the data. Closing with "stop and close" mid-commission keeps
   * its promise to carry on, and installs after. The Store build and a shop with the switch off never look.
   * The feed offers one patch above the dev build's own version (NEXT); the installer is never run, the log says when.
   */
  async update(lang, out) {
    const U = locale(lang).ui.update;
    const other = lang === 'en' ? 'zh-CN' : 'en';
    const install = 'update install {';
    for (const [why, opts] of [['the Store build', { store: true }], ['checking switched off', { settings: { updates: false } }]]) {
      const home = freshHome({ 'settings.json': onboarded(lang, opts.settings) });
      const feed = await updateFeed(home);
      const shop = await launch({ lang, home, speed: SPEED, store: opts.store, updateConfig: feed.config });
      try {
        await sleep(7000);
        check(feed.asked.length === 0, `${why} looked for a new version: ${feed.asked.join(', ')}`);
        check(!(await shop.page.locator('.update-letter').count()), `${why} got a letter`);
      } finally { await shop.close(); feed.close(); }
    }

    const home = freshHome({ 'settings.json': onboarded(lang) });
    const feed = await updateFeed(home);
    const quit = (shop, answer) => {
      const exit = new Promise((done) => shop.app.process().once('exit', done));
      return shop.app.evaluate(({ app, dialog }, answer) => {
        dialog.showMessageBoxSync = () => answer;
        setTimeout(() => app.quit(), 100);
      }, answer).catch(() => {}).then(() => Promise.race([exit, sleep(15_000)]));
    };
    const fetched = () => feed.asked.filter((name) => name === feed.exe).length;
    // Fetched this many times before the shop opened: the letter alone must not fetch it again.
    const letterThen = async (shop, before, shot) => {
      const card = await shop.maybe('.update-letter', 60_000);
      check(card, 'the postman brought no letter');
      const text = await card.innerText();
      check(text.includes(NEXT) && text.includes(UPDATE_NOTES[lang]), `the letter does not say the version and what is new: ${text}`);
      check(!text.includes(UPDATE_NOTES[other]), 'the letter has the notes in the other language too');
      if (shot) await shop.shot(join(out, shot));
      check(fetched() === before, `the new version was downloaded before anyone said so: ${feed.asked.join(', ')}`);
      await shop.page.locator('.update-letter .actions button.default', { hasText: U.update }).click();
    };

    let shop = await launch({ lang, home, speed: SPEED, updateConfig: feed.config });
    try {
      await letterThen(shop, 0, 'update-letter.png');
      check(await waitForLog(home, 'update downloaded {', 1), 'the new version was not downloaded after "update"');
      check(fetched() === 1, 'the installer was not fetched from the feed');
      await sleep(1500);
      await shop.shot(join(out, 'update-fetched.png'));
      // A commission with the new version waiting: it runs to the end, and nothing goes in meanwhile.
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      await sleep(2000);
      check(!logged(home, install).length, 'the update went in while a commission was under way');
      const done = await shop.workUntilDone();
      check(done.ok, `the commission did not finish: ${JSON.stringify(done).slice(0, 300)}`);
      check(!logged(home, install).length, 'the update went in with the shop still open');
      await shop.page.keyboard.press('Escape');
      await shop.openSettings('about');
      const toggle = shop.page.locator('.settings label.toggle', { hasText: locale(lang).ui.setup.updatesToggle });
      check(await toggle.count() === 1, 'no switch for looking for new versions in settings');
      check(await toggle.locator('input').isChecked(), 'looking for new versions is not on by default');
      await shop.shot(join(out, 'update-settings.png'));
      await shop.page.keyboard.press('Escape');
      const closing = new Date().toISOString();
      await quit(shop, 0);
      const went = logged(home, install);
      check(went.length === 1 && went[0].slice(0, 24) >= closing, `the update did not go in as the shop closed: ${went.join(' | ')}`);
      check(logged(home, 'update installer not run (simulated)').length === 1, 'the stand-in for the installer was not reached');
      const backup = join(home.data, 'backup', readdirSync(join(home.data, 'backup')).find((d) => d.endsWith(`-before-${NEXT}`)) ?? '-');
      check(existsSync(join(backup, 'memory.json')), 'no copy of the data before the update');
      check(readFileSync(join(backup, 'memory.json'), 'utf8') === readFileSync(join(home.data, 'memory.json'), 'utf8'), 'the copy is not the data as it was');
      check(JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.length === 1, 'the work done before the update is gone');
    } finally { await shop.close(); }

    // Closing mid-commission with "stop and close": stopped the way it always is, carried on next time, installed after.
    const before = fetched();
    shop = await launch({ lang, home, speed: 1500, updateConfig: feed.config });
    try {
      await letterThen(shop, before);
      check(await waitForLog(home, 'update downloaded {', 2), 'the new version was not downloaded the second time');
      await shop.order({ template: 'page', want: W[lang].page });
      await shop.submit();
      await sleep(2500);
      check(pendingRounds(home).length === 1, 'the commission was not noted as under way');
      const closing = new Date().toISOString();
      await quit(shop, 1);
      const went = logged(home, install);
      check(went.length === 2 && went[1].slice(0, 24) >= closing, `the update did not go in after "stop and close": ${went.join(' | ')}`);
      check(pendingRounds(home)[0]?.state === 'stopped', 'the stopped commission will not be offered next time');
    } finally { await shop.close(); feed.close(); }
    shop = await launch({ lang, home, speed: SPEED });
    try {
      check(await shop.maybe('.pending-card', 10_000), 'the promise to carry on next time was not kept');
    } finally { await shop.close(); }
  },

  async upgrade(lang, out) {
    for (const version of ['0.5.0', '0.6.1', '0.7.0']) {
      const snap = join(ROOT, 'legacy-out', lang, version);
      check(existsSync(join(snap, 'home.txt')), `no ${version} data: run tools/sim/legacy.mjs first`);
      const home = restoreHome(snap);
      const before = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
      const finished = before.commissions.filter((c) => c.result === 'done');
      const shop = await launch({ lang, home, speed: SPEED });
      try {
        if (version === '0.7.0') {
          const resume = await shop.maybe('.pending-card button.default', 8000);
          check(resume, '0.7.0: the unfinished commission was not offered');
          await shop.shot(join(out, `upgrade-${version}-pending.png`));
          await resume.click();
          check((await shop.workUntilDone()).ok, '0.7.0: the unfinished commission did not finish');
          await shop.page.keyboard.press('Escape');
          await sleep(1500);
        } else {
          await sleep(3000);
          await shop.page.keyboard.press('Escape');
        }
        check(existsSync(join(home.data, 'data-version.json')), `${version}: data folder not marked`);
        check(readdirSync(join(home.data, 'backup')).length === 1, `${version}: no backup of the old data`);
        const memory = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
        for (const c of before.commissions) check(memory.commissions.some((m) => m.id === c.id), `${version}: lost ${c.title}`);
        check(memory.shop.done >= finished.length, `${version}: the shop counts ${memory.shop.done} of ${finished.length} finished`);
        const dashed = memory.commissions.find((c) => /^[\x21-\x7e]+$/.test(c.title) && c.title.includes('-'));
        check(!dashed, `${version}: title still dashed: ${dashed?.title}`);

        await shop.hotspot(shop.L.ui.access.hotspotWorks);
        const works = await shop.page.locator('.shelf-card li.work').count();
        check(works >= finished.length, `${version}: shelf shows ${works} of ${finished.length}`);
        await shop.shot(join(out, `upgrade-${version}-shelf.png`));
        // Change the oldest piece of work again, from the shelf: same folder, one more round.
        const oldest = finished[0];
        await shop.page.locator('.shelf-card li.work').last().locator('.work-actions button.link', { hasText: shop.L.ui.shelf.revise }).click();
        await shop.page.waitForSelector('form.revise textarea');
        await shop.page.fill('form.revise textarea', W[lang].ask);
        await shop.page.locator('form.revise button.default').click();
        { const done = await shop.workUntilDone(); check(done.ok, `${version}: changing old work did not finish: ${JSON.stringify(done).slice(0, 300)}`); }
        const again = JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8')).commissions.find((c) => c.id === oldest.id);
        check(again?.asks?.length === 1, `${version}: the round on old work was not noted`);
        check(readdirSync(oldest.folder).length > 0, `${version}: old folder is empty`);
      } finally { await shop.close(); }
    }
  },

  /**
   * The project board and timeline (road-to-1.2.md B2): three projects, one of four rounds. The board's numbers match the
   * notebook and the ledger, the timeline has a row per round with its cost and time, going back to round 2 gives round 2's
   * files byte for byte and one more round, and branching off round 3 makes a new folder just like it while the project
   * stays as it was. Seen in the cafe, at the smallest window, and in the study; the blackboard opens the board from the
   * keyboard while nothing is chalked on it.
   */
  async projectboard(lang, out) {
    const L = locale(lang);
    const P = L.ui.projects;
    const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
    const usd = (n) => '$' + n.toFixed(2);
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const spentIn = (folder) => JSON.parse(readFileSync(join(home.data, 'spend.json'), 'utf8')).filter((e) => e.key.startsWith(folder + '|')).reduce((sum, e) => sum + e.usd, 0);
    const snap = (dir) => JSON.stringify(Object.fromEntries(filesIn(dir).map((f) => [f, readFileSync(join(dir, f)).toString('base64')])));
    const asks = [W[lang].ask, W[lang].note, lang === 'en' ? 'Make the title dark blue' : '标题换成深蓝色'];
    let shop = await launch({ lang, home, speed: SPEED });
    const page = () => shop.page;
    /** The card fits the window: nothing pushed sideways, off the top or the bottom. */
    const fits = async (selector, what) => {
      const spill = await page().locator(selector).evaluate((c) => {
        const box = c.getBoundingClientRect();
        return c.scrollWidth > c.clientWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1;
      });
      check(!spill, what + ' does not fit the window');
    };
    const openBoard = async () => {
      await page().locator('.toolbar button.tool-btn').nth(1).click();
      await page().waitForSelector('.project-card:not(.timeline-card)');
      await sleep(300);
    };
    const roundRow = (n) => page().locator('.timeline li.round').filter({ has: page().locator('.round-head b', { hasText: new RegExp('^' + fill(P.round, { n: String(n) }) + '$') }) });
    try {
      // The project of four rounds: the first commission, then three rounds of changes; what each left in the folder.
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'the first round did not finish');
      const dir = latestCommission(home);
      const rounds = [snap(dir)];
      for (const ask of asks) {
        await page().locator('.result-revise').click();
        await page().fill('form.revise textarea', ask);
        await page().locator('form.revise button.default').click();
        check((await shop.workUntilDone()).ok, 'a round of changes did not finish');
        check(latestCommission(home) === dir, 'a round of changes went to a new folder');
        rounds.push(snap(dir));
      }
      check(new Set(rounds).size === 4, 'two rounds left the same files');
      await page().keyboard.press('Escape');
      await sleep(800);
      for (const [template, want] of [['letter', W[lang].letter], ['sheet', W[lang].sheet]]) {
        check((await runOne(shop, { template, want })).ok, template + ' did not finish');
        await page().keyboard.press('Escape');
        await sleep(800);
      }
      const big = notebook().projects.find((x) => x.folder === dir);
      check(notebook().projects.length === 3 && big.rounds.length === 4, 'the notebook has ' + notebook().projects.length + ' projects, the big one ' + big?.rounds.length + ' rounds');
      check(big.rounds.every((r) => r.version), 'not every round has its version: ' + JSON.stringify(big.rounds.map((r) => r.version)));

      // The blackboard has a card pinned for each, and opens the board from the keyboard.
      check(await page().locator('#board-pins .pin-card').count() === 3, 'the blackboard has ' + await page().locator('#board-pins .pin-card').count() + ' cards pinned');
      await shop.shot(join(out, 'projectboard-pins-cafe.png'));
      await shop.hotspot(L.ui.access.hotspotBoard);
      check(await shop.maybe('.project-card', 3000), 'the blackboard hotspot opens no project board');
      await page().keyboard.press('Escape');
      await sleep(300);

      // The board: a row each, with the numbers the notebook and the ledger have.
      await openBoard();
      const rows = page().locator('.project-card li.project-row');
      check(await rows.count() === 3, 'the board has ' + await rows.count() + ' rows');
      for (const x of notebook().projects) {
        const row = rows.filter({ has: page().locator('.project-open', { hasText: x.title }) });
        const text = await row.innerText();
        const want = [x.rounds.length === 1 ? P.roundsOne : fill(P.rounds, { n: String(x.rounds.length) }), fill(P.spent, { usd: usd(spentIn(x.folder)) }), x.rounds.at(-1).date, P.status.done];
        check(want.every((w) => text.includes(w)), 'the row of ' + x.title + ' reads "' + text + '", not ' + JSON.stringify(want));
      }
      await fits('.project-card', 'the board');
      await shop.shot(join(out, 'projectboard-board.png'));

      // Its timeline: four rows, each with what it cost and how long it took.
      await rows.filter({ has: page().locator('.project-open', { hasText: big.title }) }).locator('.project-open').click();
      await page().waitForSelector('.timeline-card');
      check(await page().locator('.timeline li.round').count() === 4, 'the timeline has ' + await page().locator('.timeline li.round').count() + ' rows');
      for (const meta of await page().locator('.timeline .round-meta').allInnerTexts()) {
        check(meta.includes('$') && !meta.includes(P.noCost) && meta.includes(fill(P.took, { time: '' }).trim()), 'a row reads "' + meta + '"');
      }
      await fits('.timeline-card', 'the timeline');
      await shop.shot(join(out, 'projectboard-timeline.png'));

      // Back to round 2: asked twice, then round 2's files byte for byte, and one more round.
      const revert = roundRow(2).locator('.round-revert');
      await revert.click();
      check(snap(dir) === rounds[3], 'the first press already changed the folder');
      await revert.click();
      await page().waitForFunction(() => document.querySelectorAll('.timeline li.round').length === 5, null, { timeout: 10_000 });
      check(snap(dir) === rounds[1], 'the folder is not round 2 byte for byte');
      check(notebook().projects.find((x) => x.id === big.id).rounds.at(-1).restoredFrom === 2, 'the new round does not say it went back to round 2');
      check((await page().locator('.timeline-note').innerText()) === fill(P.reverted, { n: '2' }), 'the timeline does not say it went back');
      await shop.shot(join(out, 'projectboard-reverted.png'));

      // Branching off round 3: a new folder just like it; the project stays as it was.
      await roundRow(3).locator('.round-fork').click();
      await page().waitForFunction((n) => document.querySelector('.timeline-note')?.textContent?.startsWith(n), fill(P.forked, { title: '' }).split('“')[0].split('《')[0], { timeout: 10_000 });
      const fork = notebook().projects.find((x) => x.from?.project === big.id);
      check(fork && fork.from.round === 3 && fork.folder !== dir, 'no new project branched off round 3: ' + JSON.stringify(fork));
      check(snap(fork.folder) === rounds[2], 'the new folder is not round 3 byte for byte');
      check(snap(dir) === rounds[1], 'branching off changed the project');
      check(notebook().projects.length === 4, 'there are ' + notebook().projects.length + ' projects');
      await shop.shot(join(out, 'projectboard-forked.png'));

      // The smallest window: the board and the timeline still fit.
      await page().keyboard.press('Escape');
      await sleep(300);
      await shop.resize([640, 360]);
      await openBoard();
      await fits('.project-card', 'the board at the smallest window');
      await shop.shot(join(out, 'projectboard-small-board.png'));
      await page().locator('.project-card .project-open', { hasText: big.title }).first().click();
      await page().waitForSelector('.timeline-card');
      await sleep(300);
      await fits('.timeline-card', 'the timeline at the smallest window');
      await shop.shot(join(out, 'projectboard-small-timeline.png'));
    } finally { await shop.close(); }

    // The study: the same blackboard, and the same board.
    const settings = JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8'));
    writeFileSync(join(home.data, 'settings.json'), JSON.stringify({ ...settings, scene: 'study' }, null, 2));
    shop = await launch({ lang, home, speed: SPEED });
    try {
      await sleep(1500);
      await page().keyboard.press('Escape');
      await page().waitForFunction(() => document.querySelectorAll('#board-pins .pin-card').length === 4, null, { timeout: 10_000 });
      await shop.shot(join(out, 'projectboard-pins-study.png'));
      await shop.hotspot(L.ui.access.hotspotBoard);
      check(await shop.maybe('.project-card', 3000), 'the blackboard in the study opens no project board');
      await shop.shot(join(out, 'projectboard-study.png'));
    } finally { await shop.close(); }
  },

  /**
   * Project memory (road-to-1.2.md B3): a project of two rounds. The stand-in's log shows the second round's prompt
   * starting with the project background: what the project is for, the colour answered in the first round and where the
   * first round left off, within 2,000 characters and without the shop-wide notes. "What the staff remember" sits at the
   * top of the timeline; the user changes that preference there, and the third round's prompt has it as they wrote it.
   * Seen in both languages and at the smallest window.
   */
  async projectmemo(lang, out) {
    const L = locale(lang);
    const B = L.ui.projects.brief;
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const log = join(home.home, 'stand-in.log');
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const colour = lang === 'en' ? 'Mint' : '浅薄荷';
    const edited = lang === 'en' ? 'Main colour: pale yellow, never green' : '主色用浅黄，不要绿色';
    /** What the app asked of the stand-in for each round of changes, oldest first. */
    const revisePrompts = () => readFileSync(log, 'utf8').split('\n').filter((l) => l.startsWith('< ')).map((l) => JSON.parse(l.slice(2)))
      .filter((m) => m.type === 'user' && m.message?.role === 'user')
      .map((m) => (typeof m.message.content === 'string' ? m.message.content : m.message.content.map((c) => c.text ?? '').join('')))
      .filter((p) => /asks for a change/.test(p));
    const background = (p) => p.slice(0, p.search(/\n\n(The user has looked|Earlier the shop)/));
    const shop = await launch({ lang, home, speed: SPEED, scenario: 'projectmemo', simEnv: { SIM_LOG: log } });
    const page = shop.page;
    const openTimeline = async () => {
      await page.locator('.toolbar button.tool-btn').nth(1).click();
      await page.waitForSelector('.project-card .project-open');
      await page.locator('.project-card .project-open').first().click();
      await page.waitForSelector('.timeline-card .brief');
      await sleep(300);
    };
    const fits = async (what) => {
      const spill = await page.locator('.timeline-card').evaluate((c) => {
        const box = c.getBoundingClientRect();
        return c.scrollWidth > c.clientWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1 || box.left < -1 || box.right > innerWidth + 1;
      });
      check(!spill, what + ' does not fit the window');
    };
    try {
      // Two rounds: the first asks which colour, the second is a change.
      check((await runOne(shop, { template: 'page', want: W[lang].page }, { answers: (card) => (card.text.includes(colour) ? colour : null) })).ok, 'the first round did not finish');
      await page.locator('.result-revise').click();
      await page.fill('form.revise textarea', W[lang].ask);
      await page.locator('form.revise button.default').click();
      check((await shop.workUntilDone()).ok, 'the second round did not finish');
      const p = notebook().projects[0];
      const summary = p.rounds[0].summary;
      check(summary, 'the first round left no summary');
      const second = revisePrompts().at(-1);
      check(second, 'the stand-in saw no round of changes');
      const bg = background(second);
      check(bg.startsWith('About this project'), 'the second round does not start with the project background: ' + second.slice(0, 200));
      for (const part of [W[lang].page, colour, summary]) check(bg.includes(part), 'the project background lacks "' + part + '": ' + bg);
      check(bg.length <= 2000, 'the project background is ' + bg.length + ' characters');
      check(!second.includes('Notes from earlier commissions'), 'a round inside the project still carries the shop-wide notes');
      await page.keyboard.press('Escape');
      await sleep(800);

      // What the staff remember, at the top of the timeline.
      await openTimeline();
      const block = page.locator('.timeline-card .brief');
      const said = await block.innerText();
      for (const part of [B.title, B.purpose, B.prefs, B.lastRound, colour]) check(said.includes(part), 'what the staff remember lacks "' + part + '": ' + said);
      await fits('the timeline with what the staff remember');
      await shop.shot(join(out, 'projectmemo-brief.png'));

      // The user rewrites the colour they settled on.
      await block.locator('.brief-edit').click();
      const pref = block.locator('input.brief-pref').first();
      check((await pref.inputValue()).includes(colour), 'the first preference is not the colour: ' + await pref.inputValue());
      await pref.fill(edited);
      await shop.shot(join(out, 'projectmemo-edit.png'));
      await block.locator('.brief-save').click();
      await page.waitForFunction((t) => document.querySelector('.timeline-note')?.textContent === t, B.saved, { timeout: 10_000 });
      check(notebook().projects[0].brief?.prefs.includes(edited), 'the changed preference was not kept: ' + JSON.stringify(notebook().projects[0].brief));
      await page.keyboard.press('Escape');
      await sleep(500);

      // The third round goes by what the user wrote.
      await page.locator('.toolbar button.tool-btn').nth(2).click();
      await page.locator('.shelf-card li.work').first().locator('.work-actions button.link', { hasText: L.ui.shelf.revise }).click();
      await page.waitForSelector('form.revise textarea');
      await page.fill('form.revise textarea', W[lang].note);
      await page.locator('form.revise button.default').click();
      check((await shop.workUntilDone()).ok, 'the third round did not finish');
      const third = background(revisePrompts().at(-1));
      check(third.includes(edited) && !third.includes(colour), 'the third round does not go by the changed preference: ' + third);
      check(third.includes(W[lang].ask), 'the third round does not carry the change asked for before');
      check(notebook().projects[0].brief.prefs.includes(edited), 'the third round wrote over the changed preference');
      await page.keyboard.press('Escape');
      await sleep(800);

      // The smallest window.
      await shop.resize([640, 360]);
      await openTimeline();
      await fits('the timeline at the smallest window');
      await shop.shot(join(out, 'projectmemo-small.png'));
    } finally { await shop.close(); }
  },

  /**
   * Projects (road-to-1.2.md B1): a 1.1 shop with five works, one that stopped and one in a lent folder, opens as five
   * projects of one with a copy of the old data aside, and the shelf is as it was. Opened again, nothing is migrated twice.
   * Saved since by 1.1, which drops the projects, it gets the same projects back on the next opening.
   */
  async projects(lang, out) {
    const home = freshHome();
    const day = (d) => `2026-11-0${d}`;
    const stat = (d, seconds, failure) => ({ date: day(d), seconds, ...(failure ? { failure } : {}), helpers: {}, waits: 0, waitedSeconds: 0 });
    const work = (i, title, extra = {}) => ({
      id: `c${Date.UTC(2026, 10, i)}`, title, date: day(i), result: 'done', choices: {}, folder: join(home.documents, 'Lamplight Nook', `work-${i}`),
      main: 'index.html', form: { want: title, template: 'page' }, rounds: [stat(i, 60)], ...extra,
    });
    const T = lang === 'en' ? ['Sign-in page', 'Travel guide', 'Spending table', 'My notes', 'Pomodoro timer'] : ['签到页', '旅行攻略', '记账表', '我的笔记', '番茄钟'];
    const lent = join(home.home, 'My notes');
    const works = [
      work(1, T[0]),
      work(2, T[1], { asks: [{ ask: W[lang].ask, date: day(3) }, { ask: W[lang].note, date: day(4) }, { ask: W[lang].ask, date: day(5) }], rounds: [stat(2, 90), stat(3, 30), stat(4, 20, 'network'), stat(5, 40)] }),
      work(3, T[2], { result: 'failed', main: undefined, rounds: [stat(3, 25, 'network')] }),
      work(4, T[3], { folder: lent, form: { want: T[3], template: 'page', inPlace: lent }, touched: ['index.html'] }),
      work(5, T[4]),
    ];
    for (const w of works) {
      mkdirSync(w.folder, { recursive: true });
      writeFileSync(join(w.folder, 'index.html'), `<h1>${w.title}</h1>`);
    }
    writeFileSync(join(lent, 'mine.txt'), 'the user\'s own');
    // The move onto the street counted as shown, as launch() would write it: the copy aside is compared with this.
    const seed = { commissions: works, stuckNotes: [], greeted: works[4].id, shop: { done: 4, told: ['town-move'], grown: [], met: [] } };
    for (const [name, text] of Object.entries({ 'settings.json': onboarded(lang), 'memory.json': seed, 'data-version.json': { data: 3 } })) writeFileSync(join(home.data, name), JSON.stringify(text, null, 2));
    const notebook = () => JSON.parse(readFileSync(join(home.data, 'memory.json'), 'utf8'));
    const shelf = async (shot) => {
      const shop = await launch({ lang, home, speed: SPEED });
      try {
        await sleep(3000);
        await shop.page.keyboard.press('Escape');
        // From the toolbar: a page is made in the workshop, where the view has followed it, and the shelf is at home (D3).
        await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.shelf.title}"]`).click();
        await shop.page.waitForSelector('.shelf-card li.work');
        const titles = await shop.page.locator('.shelf-card li.work .work-text b').allInnerTexts();
        if (shot) await shop.shot(join(out, shot));
        return titles;
      } finally { await shop.close(); }
    };

    const titles = await shelf('projects-shelf.png');
    const done = works.filter((w) => w.result === 'done').reverse().map((w) => w.title);
    check(JSON.stringify(titles) === JSON.stringify(done), `the shelf shows ${JSON.stringify(titles)}, not ${JSON.stringify(done)}`);
    check(JSON.parse(readFileSync(join(home.data, 'data-version.json'), 'utf8')).data === 5, 'the data folder is not at version 5');
    const backups = readdirSync(join(home.data, 'backup'));
    check(backups.length === 1 && backups[0].endsWith('-v3'), `the old data was not kept aside once: ${backups}`);
    check(JSON.stringify(JSON.parse(readFileSync(join(home.data, 'backup', backups[0], 'memory.json'), 'utf8'))) === JSON.stringify(seed), 'the copy aside is not the 1.1 notebook');
    const first = notebook();
    check(first.projects.length === 5, `${first.projects.length} projects, not 5`);
    for (const w of works) {
      const c = first.commissions.find((x) => x.id === w.id);
      const p = first.projects.find((x) => x.id === c?.project);
      check(p && p.commissions.length === 1 && p.commissions[0] === w.id && p.title === w.title && p.folder === w.folder, `${w.title} is not a project of its own`);
      check(p.rounds.length === 1 + (w.asks?.length ?? 0), `${w.title} has ${p.rounds.length} rounds`);
      check(Boolean(p.lent) === Boolean(w.form.inPlace), `${w.title}: lent is ${p.lent}`);
    }
    check(first.projects.find((p) => p.commissions[0] === works[2].id).rounds[0].failure === 'network', 'the work that stopped does not say why');

    // Opened again: nothing migrated twice.
    await shelf();
    const again = notebook();
    check(JSON.stringify(again.projects) === JSON.stringify(first.projects), 'the projects changed on the second opening');
    check(readdirSync(join(home.data, 'backup')).length === 1, 'a second copy of the data was made');

    // 1.1 saved the notebook in between: its projects are gone, the version marker still says 5.
    const { projects: _, ...saved } = again;
    writeFileSync(join(home.data, 'memory.json'), JSON.stringify(saved, null, 2));
    check(JSON.stringify(await shelf('projects-rebuilt.png')) === JSON.stringify(done), 'the shelf changed after 1.1 saved the notebook');
    check(JSON.stringify(notebook().projects) === JSON.stringify(first.projects), 'the projects did not come back as they were');
  },

  /**
   * An old Claude Code: the counter says so and offers the update, the settings show the version, and the
   * user can still go ahead. A current one shows its version and asks nothing.
   */
  async oldclaude(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    let shop = await launch({ lang, home, speed: SPEED, simEnv: { SIM_CLAUDE_VERSION: '2.0.14' } });
    try {
      await shop.hotspot(shop.L.ui.access.hotspotCounter);
      const card = await shop.maybe('.notice-card', 5000);
      check(card, 'no card for an old Claude Code');
      const text = await card.innerText();
      check(text.includes('2.0.14') && text.includes(shop.L.ui.setup.claudeUpdate), `old version not explained: ${JSON.stringify(text.slice(0, 200))}`);
      await shop.shot(join(out, 'oldclaude-card.png'));
      await shop.page.locator('.notice-card .keep-old button').click();
      await shop.page.waitForSelector('form.commission', { timeout: 5000 });
      await shop.page.keyboard.press('Escape');
      await sleep(400);
      // Waved through once: the next commission goes straight to the slip.
      check((await runOne(shop, { template: 'letter', want: W[lang].letter })).ok, 'did not finish with the old version');
    } finally { await shop.close(); }
    shop = await launch({ lang, home, speed: SPEED });
    try {
      await shop.openSettings('work');
      const rows = await shop.page.locator('.settings .env-rows').innerText();
      check(rows.includes('2.1.306'), `current version not shown: ${JSON.stringify(rows.slice(0, 200))}`);
      await shop.shot(join(out, 'oldclaude-settings.png'));
      await shop.page.keyboard.press('Escape');
      await shop.hotspot(shop.L.ui.access.hotspotCounter);
      check(await shop.maybe('form.commission', 5000), 'a current Claude Code was questioned');
    } finally { await shop.close(); }
  },

  /**
   * Going the rounds (docs/clinic.md): the board in the home shop, two stops put together, one walks out and along the
   * street to the next shop, its thing opens, half way is kept, and at the end the day is written down. With less motion
   * asked for the same without the walk.
   */
  async rounds(lang, out) {
    for (const calm of [false, true]) {
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, calm ? { reducedMotion: true } : {}) }), speed: SPEED });
      const { page, L } = shop;
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const R = L.ui.round;
      const title = () => page.evaluate(() => document.querySelector('#ui > .card .card-title')?.textContent ?? null);
      const until = async (f) => { for (let i = 0; i < 200; i++) { if (await f()) return true; await sleep(100); } return false; };
      const routes = () => page.evaluate(async () => (await window.lamplight.desk()).routes);
      const strip = (label) => page.locator('.round-strip button', { hasText: label });
      const exactly = (label) => page.locator('.round-card button').getByText(label, { exact: true });
      try {
        await shop.hotspot(L.ui.objects.names.routeboard);
        check(await until(async () => await title() === R.title), 'the route board does not open the rounds');
        await page.locator('.round-card form input[type=text]').fill('A');
        // The far one first: by the street it comes last.
        for (const name of [L.ui.homework.title, L.ui.notes.title]) { await page.locator('.round-card input[type=search]').fill(name); await page.keyboard.press('Enter'); }
        await exactly(R.save).click();
        check(await until(async () => (await routes()).length === 1), 'the round is not kept');
        await exactly(R.fix).click();
        for (const name of [L.ui.recipes.title]) { await page.locator('.round-card input[type=search]').fill(name); await page.keyboard.press('Enter'); }
        await exactly(R.sort).click();
        await exactly(R.save).click();
        check(await until(async () => (await routes())[0].stops.join() === 'notes,recipes,homework'), `by the street the stops are ${(await routes())[0].stops}`);
        await exactly(R.go).click();
        let walked = 0;
        for (const [i, [room, card]] of [[null, L.ui.notes.title], ['bakery', L.ui.recipes.title], ['school', L.ui.homework.title]].entries()) {
          check(await until(async () => {
            if (await page.evaluate(() => window.lamplightDebug.street.roundTo() !== null)) walked |= 1 << i;
            return await title() === card;
          }), `stop ${i + 1} does not open ${card}: ${await title()}`);
          if (room) check(await page.evaluate(() => window.lamplightDebug.scene.room) === room, `stop ${i + 1} is not in the ${room}`);
          await shop.shot(join(out, `rounds-${i + 1}${calm ? '-calm' : ''}.png`));
          await page.keyboard.press('Escape');
          await sleep(300);
          check(await page.evaluate(() => document.activeElement?.closest('.round-strip') !== null), 'closing the thing does not bring the keyboard to the way on');
          if (i === 1) {
            await strip(R.strip.rest).click();
            check((await routes())[0].now?.at === 1, `half way is kept as ${JSON.stringify((await routes())[0].now)}`);
            await page.evaluate(() => document.activeElement.blur());
            await page.keyboard.press('Control+k');
            await page.locator('.finder input').first().fill(R.title);
            await page.keyboard.press('Enter');
            await exactly(R.goOn.replace('{n}', '2')).click();
            check(await until(async () => await title() === card), 'going on does not open the stop one was at');
            await page.keyboard.press('Escape');
          }
          // Called to something else on her way to the menu board, she says nothing about the menu half way there.
          if (i === 1 && !calm) {
            const said = await page.evaluate(async () => {
              const D = window.lamplightDebug;
              const line = (by, text) => ({ id: text, speaker: 'guiyi', at: 'board', by, bubbles: [text] });
              const heard = new Set();
              const s = D.scene;
              const walkTo = s.walkTo;
              const called = [];
              s.walkTo = (...a) => { called.push(a.slice(1).join(' ')); return walkTo.apply(s, a); };
              // A line of her own by chance may call her away from the second as well: then once more.
              for (let go = 0; go < 4 && heard.size === 0; go++) {
                void D.sayThere(line('menuboard', 'one'));
                for (let k = 0; k < 100 && !heard.has('two'); k++) {
                  if (k === 5) void D.sayThere(line('buylist', 'two'));
                  await new Promise((r) => setTimeout(r, 100));
                  for (const l of s.labels()) if (l.text === 'one' || l.text === 'two') heard.add(l.text);
                }
                if (!heard.size) called.push(`(nothing said, guest ${s.hasGuest()})`);
              }
              delete s.walkTo;
              return { heard: [...heard].join(), called: called.join(', ') };
            });
            if (said.called !== 'board menuboard, board buylist') console.log(`  she was called to: ${said.called}`);
            check(said.heard === 'two', `called away on the way, she says ${said.heard}; called to ${said.called}`);
          }
          // Auntie Olive is just chalking something up as one leaves, and her shop is taken down behind one: no harm done.
          if (i === 1) await page.evaluate(() => void window.lamplightDebug.sayThere({ id: 'x', speaker: 'guiyi', at: 'board', bubbles: ['...'] }));
          await strip(i === 2 ? R.strip.end : R.strip.next).click();
        }
        check(walked === (calm ? 0 : 0b110), `walked along the street before stops ${walked.toString(2)}`);
        check(await until(async () => (await routes())[0].did.length === 1), 'the day is not written down at the end');
        check(errors.length === 0, `errors: ${errors.slice(0, 3)}`);
      } finally {
        await shop.close();
      }
    }
  },

  /**
   * Shown round on a first visit (docs/clinic.md): the offer waits without taking the keyboard, comes again after leaving
   * without an answer and not after one. The keeper goes from thing to thing with a word on each, each opens on the spot,
   * the counter comes last, and the list of everything shows one round again. With less motion asked for nobody walks.
   */
  async shown(lang, out) {
    for (const calm of [false, true]) {
      const shop = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, calm ? { reducedMotion: true } : {}) }), speed: SPEED });
      const { page, L } = shop;
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const S = L.ui.showRound;
      const KEEPER = { clinic: 'clinician', school: 'teacher', countinghouse: 'accountant' };
      const until = async (f) => { for (let i = 0; i < 150; i++) { if (await f()) return true; await sleep(100); } return false; };
      const room = () => page.evaluate(() => window.lamplightDebug.scene.room);
      const words = () => page.evaluate(() => { const s = document.querySelector('.show-strip'); return s && !s.hidden ? s.querySelector('span').textContent : null; });
      const press = (label) => page.locator('.show-strip button:not([hidden])').getByText(label, { exact: true }).click();
      const saying = (who, line) => page.evaluate(([who, line]) => window.lamplightDebug.scene.isSaying(who, line), [who, line]);
      const told = () => page.evaluate(async () => (await window.lamplight.shopState()).told.filter((t) => t.startsWith('shown_')));
      const go = async (id) => {
        await page.evaluate((id) => window.lamplightDebug.street.onFront(id, true), id);
        check(await until(async () => await room().catch(() => null) === id), `did not go into the ${id}`);
      };
      const offer = (id) => S.offer.replace('{shop}', L.ui.town.shops[id]);
      const tag = calm ? '-calm' : '';
      try {
        await sleep(1500);
        await go('bakery');
        await sleep(600);
        check(await words() === null, `an old shop offers as well: ${await words()}`);
        await go('clinic');
        check(await until(async () => await words() === offer('clinic')), `no offer on the first visit: ${await words()}`);
        check(await page.evaluate(() => document.activeElement?.closest('.show-strip') === null), 'the offer takes the keyboard');
        await shop.shot(join(out, `shown-offer${tag}.png`));
        await go('bakery');
        check(await until(async () => await words() === null), 'the offer is still up in another shop');
        check((await told()).length === 0, 'leaving counts as an answer');
        for (const id of ['clinic', 'school', 'countinghouse']) {
          await go(id);
          check(await until(async () => await words() === offer(id)), `no offer at the ${id}: ${await words()}`);
          await press(S.take);
          const names = { ...L.ui.objects.names, ...L.sceneText[id].ui.objects.names };
          const stops = Object.entries(S.says[id]);
          for (const [i, [stop, line]] of stops.entries()) {
            const name = stop === 'counter' ? L.sceneText[id].ui.access.hotspotCounter : names[stop];
            check(await until(async () => (await words())?.includes(name)), `${id} ${i + 1}: the strip says ${await words()}`);
            check(await saying(KEEPER[id], line), `${id} ${stop}: the keeper does not say it`);
            await sleep(300);
            check(await until(() => page.evaluate((who) => !window.lamplightDebug.scene.actors.get(who).tween?.isPlaying(), KEEPER[id])), `${id} ${stop}: the keeper never gets there`);
            await sleep(300);
            await shop.shot(join(out, `shown-${id}-${i + 1}${tag}.png`));
            const over = await page.evaluate(() => {
              const [t, b] = ['#labels .label.zone', '#labels .label.bubble'].map((q) => document.querySelector(q)?.getBoundingClientRect());
              return !t ? 'no tag over it' : t.left < 0 || t.right > innerWidth ? 'the tag is cut off' : b && t.left < b.right && b.left < t.right && t.top < b.bottom && b.top < t.bottom ? 'the tag covers the line' : '';
            });
            check(!over, `${id} ${stop}: ${over}`);
            check(await saying(KEEPER[id], line), `${id} ${stop}: the line is gone before one goes on`);
            if (i === 0 || stop === 'counter') {
              await press(stop === 'counter' ? S.write : S.open);
              check(await shop.maybe(stop === 'counter' ? 'form.commission' : '#ui > .card .card-title', 5000), `${id} ${stop}: nothing opens`);
              await page.keyboard.press('Escape');
              check(await until(async () => page.evaluate(() => !document.querySelector('form.commission, #ui > .card .card-title'))), `${id} ${stop}: does not close`);
            }
            await press(i === stops.length - 1 ? S.end : S.next);
            check(!(await saying(KEEPER[id], line)), `${id} ${stop}: the line stays up after going on`);
          }
          check(await words() === S.done, `${id}: at the end the strip says ${await words()}`);
        }
        check((await told()).length === 3, `answered: ${await told()}`);
        await go('bakery');
        await go('clinic');
        await sleep(600);
        check(await words() === null, 'asked again after an answer');
        // Again, from the list of everything, and out in the middle of it.
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('h');
        await page.locator('.all-card [data-group=places]').click();
        await shop.shot(join(out, `shown-list${tag}.png`));
        await page.locator(`.all-card button[aria-label="${L.ui.town.shops.school}: ${S.take}"]`).click();
        check(await until(async () => await room() === 'school' && (await words())?.includes(L.sceneText.school.ui.objects.names.longboard)), `the list does not show one round: ${await words()}`);
        await go('bakery');
        check(await until(async () => await words() === null), 'still being shown round after leaving');
        check(errors.length === 0, `errors: ${errors.slice(0, 3)}`);
      } finally { await shop.close(); }
    }
  },

  /**
   * Copied into the user's own books (docs/copied.md): asked for on the accounts' own card, two photos handed over, and
   * the lines looked over beside them. What could not be read waits for the user, nothing is in a book before it is
   * ticked, all of it comes back out in one step, and from the shelf the same lines are known to be there already.
   */
  async copied(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const { page, L } = shop;
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const C = L.ui.copied;
    const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
    const until = async (f) => { for (let i = 0; i < 100; i++) { if (await f()) return true; await sleep(100); } return false; };
    const desk = () => page.evaluate(() => window.lamplight.desk());
    const put = (n) => page.locator('.copied-card .actions button', { hasText: fill(C.put, { n: String(n) }) });
    try {
      const zh = lang !== 'en';
      const slips = [
        zh ? ['街口面馆', '2026-12-29 12:10', '牛肉面 24.00', '豆浆 8.50', '合计 32.50'] : ['Corner Noodles', '2026-12-29 12:10', 'Beef noodles 24.00', 'Soy milk 8.50', 'Total 32.50'],
        zh ? ['五金店', '2026-12-30', '合计 ~~~~', '游泳课：周一、周三 16:30-18:00', '美术：1 月 8 日带彩色卡纸两张'] : ['Hardware shop', '2026-12-30', 'Total ~~~~', 'Swimming: Mon, Wed 16:30-18:00', 'Art: bring two sheets of coloured card, 8 Jan'],
      ];
      const photos = [];
      for (const [i, said] of slips.entries()) {
        const data = await page.evaluate((said) => {
          const c = document.createElement('canvas');
          [c.width, c.height] = [640, 420];
          const g = c.getContext('2d');
          g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 640, 420);
          g.fillStyle = '#222'; g.font = '26px sans-serif';
          said.forEach((l, i) => g.fillText(l, 36, 64 + i * 62));
          return c.toDataURL('image/png').split(',')[1];
        }, said);
        photos.push(join(home.home, `photo-${i + 1}.png`));
        writeFileSync(photos.at(-1), Buffer.from(data, 'base64'));
      }
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('Control+k');
      await page.locator('.finder input').first().fill(L.ui.purse.title);
      await page.keyboard.press('Enter');
      const ask = page.locator('.copy-in');
      check(await until(async () => await ask.count() === 1), 'the accounts do not offer to have a photo copied in');
      await ask.click();
      await page.waitForSelector('form.commission');
      check(await page.locator('form.commission textarea').first().inputValue() === fill(C.want, { book: C.books.purse }), 'the slip does not come with its words written');
      await shop.pickFiles(photos);
      await page.locator('form.commission .material-add').click();
      await sleep(400);
      await shop.shot(join(out, 'copied-slip.png'));
      await shop.submit();
      check((await shop.workUntilDone()).ok, 'did not finish');
      const dir = latestCommission(home);
      check(existsSync(join(dir, L.ui.files.copiedPage)), 'no list to read was made');
      await shop.shot(join(out, 'copied-result.png'));
      await page.locator('.result-copied button').click();
      await page.waitForSelector('.copied-card');
      const ticks = () => page.evaluate(() => [...document.querySelectorAll('.copied-line > input')].map((x) => `${x.checked}/${x.disabled}`).join(' '));
      check(await ticks() === 'true/false false/true true/false true/false', `the ticks stand at ${await ticks()}`);
      check(await page.locator('.copied-pictures img').count() === 2, 'the photos are not there');
      const beside = () => page.evaluate(() => { const [a, b] = ['.copied-pictures', '.copied-line'].map((s) => document.querySelector(s).getBoundingClientRect()); return a.right <= b.left && b.bottom <= innerHeight; });
      check(await beside(), 'the lines do not stand beside the photos');
      const before = await desk();
      check(!before.purse.length && !before.homework.length && !before.weekly.list.length, 'something is in a book before it was ticked');
      await shop.shot(join(out, 'copied-lines.png'));
      await page.evaluate(() => document.documentElement.classList.add('dark-cards'));
      await shop.shot(join(out, 'copied-dark.png'));
      await page.evaluate(() => document.documentElement.classList.remove('dark-cards'));
      await shop.resize([700, 520]);
      await sleep(400);
      check(await page.evaluate(() => { const s = document.querySelector('.copied-card .card-scroll'); return s.scrollWidth <= s.clientWidth; }), 'the lines run off the card in a small window');
      await shop.shot(join(out, 'copied-small.png'));
      await shop.resize([1600, 900]);
      await sleep(400);
      await page.locator('.copied-line.unsure .copied-sum').fill('18.9');
      check(await ticks() === 'true/false true/false true/false true/false', `with the sum filled in the ticks stand at ${await ticks()}`);
      await put(4).click();
      check(await until(async () => (await desk()).purse.length === 2), 'the lines are not in the accounts');
      const after = await desk();
      check(after.purse.map((l) => l.sum).sort((a, b) => a - b).join() === '1890,3250', `the sums are ${after.purse.map((l) => l.sum)}`);
      check(after.weekly.list[0]?.days.join() === '0,2' && after.homework.length === 1, 'the fixed time or the homework is missing');
      await shop.shot(join(out, 'copied-in.png'));
      // One step back takes all four out again.
      await page.locator('.copied-card button.link', { hasText: C.undo }).click();
      await page.locator('.card button', { hasText: L.ui.undo.back }).first().click();
      check(await until(async () => { const d = await desk(); return !d.purse.length && !d.homework.length && !d.weekly.list.length; }), 'one step back leaves something behind');
      // From the shelf the same lines are there again, as they were put right, and can go in once more.
      await page.keyboard.press('Escape');
      const homeRoom = await page.evaluate(() => [...window.lamplightDebug.rooms.keys()].find((r) => r === 'cafe' || r === 'study'));
      await page.evaluate((r) => window.lamplightDebug.street.onFront(r, true), homeRoom);
      await until(async () => await page.evaluate(() => window.lamplightDebug.scene.room) === homeRoom);
      await sleep(800);
      await shop.hotspot(L.ui.access.hotspotWorks);
      await page.locator('.work-peek, .tile-open').first().click();
      await page.locator('.peek-copied').click();
      await page.waitForSelector('.copied-card');
      check(await ticks() === 'true/false true/false true/false true/false', `taken out again, the ticks stand at ${await ticks()}`);
      await put(4).click();
      check(await until(async () => (await desk()).purse.length === 2), 'the lines do not go in a second time');
      check(errors.length === 0, `errors: ${errors.slice(0, 3)}`);
    } finally { await shop.close(); }
  },

  /**
   * A month closed at the counting house (docs/closing.md): from the notice board, book by book. What is missing is put right on the
   * spot or left open with a reason, the folder holds the page to read first, the tables, the receipts and the photos, what stays at
   * home is in none of them, a line changed since is noticed, and the month opens again with its answers.
   */
  async closing(lang, out) {
    const zh = lang !== 'en';
    const t = (a, b) => (zh ? a : b);
    const now = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const last = new Date(now.getFullYear(), now.getMonth(), 0);
    const M = `${last.getFullYear()}-${two(last.getMonth() + 1)}`;
    const on = (d) => `${M}-${two(d)}`;
    const work = { id: 'c17', title: t('抄小票', 'Receipts copied'), date: on(9), result: 'done', choices: {}, form: { want: 'x', template: 'copyin', materials: ['C:/IMG_1.png', 'C:/IMG_2.png'] } };
    const home = freshHome({ 'settings.json': onboarded(lang) });
    work.folder = join(home.documents, 'receipts');
    writeFileSync(join(home.data, 'memory.json'), JSON.stringify({ commissions: [work], stuckNotes: [], greeted: work.id }));
    const shop = await launch({ lang, home, speed: SPEED });
    const { page, L } = shop;
    const C = L.ui.closing;
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const until = async (f) => { for (let i = 0; i < 150; i++) { if (await f()) return true; await sleep(100); } return false; };
    const desk = () => page.evaluate(() => window.lamplight.desk());
    const put = (...all) => page.evaluate(async (all) => { for (const c of all) if (!await window.lamplight.changeDesk(c)) return JSON.stringify(c); return null; }, all);
    const shot = (name) => shop.shot(join(out, `closing-${name}.png`));
    const ask = (kind) => page.locator(`.closing-ask[data-kind=${kind}]`);
    const press = (kind, words) => ask(kind).first().getByRole('button', { name: words, exact: true }).click();
    const chip = (at) => page.locator(`.closing-stops [data-stop=${at}]`);
    const inFront = () => page.evaluate(() => { const c = document.querySelector('.closing-card'); const s = c.querySelector('.card-scroll'); const r = c.getBoundingClientRect(); return s.scrollWidth <= s.clientWidth && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
    try {
      mkdirSync(join(work.folder, L.ui.files.materials), { recursive: true });
      writeFileSync(join(work.folder, L.ui.files.copied), JSON.stringify({ rows: [
        { book: 'purse', day: on(9), sum: '212.50', kind: 'food', what: t('面粉、黄油', 'Flour and butter') },
        { book: 'purse', day: on(9), kind: 'other', what: t('五金店', 'Hardware shop'), unsure: t('合计看不清', 'The total cannot be read') },
      ], left: [] }));
      for (const n of [1, 2]) {
        const data = await page.evaluate((n) => { const c = document.createElement('canvas'); [c.width, c.height] = [480, 320]; const g = c.getContext('2d'); g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 480, 320); g.fillStyle = '#222'; g.font = '30px sans-serif'; g.fillText(`No. ${n}`, 40, 80); return c.toDataURL('image/png').split(',')[1]; }, n);
        writeFileSync(join(work.folder, L.ui.files.materials, `IMG_${n}.png`), Buffer.from(data, 'base64'));
      }
      // Open from Monday to Saturday, and nothing written down for the second Wednesday.
      const trading = Array.from({ length: last.getDate() }, (_, i) => i + 1).filter((d) => new Date(last.getFullYear(), last.getMonth(), d).getDay() !== 0);
      const missed = trading.filter((d) => new Date(last.getFullYear(), last.getMonth(), d).getDay() === 3)[1];
      const refused = await put(
        { do: 'keepGiver', giver: { name: t('小灯花店', 'Lamplight Flowers'), tel: '', note: '' } },
        { do: 'keepLines', lines: trading.filter((d) => d !== missed).map((d) => ({ day: on(d), sum: 40000 + d * 700, kind: 'income', note: t('营业款', 'Takings') })) },
        { do: 'copyIn', rows: [{ book: 'purse', is: { day: on(9), sum: '212.50', kind: 'food', what: t('面粉、黄油', 'Flour and butter') }, at: 'c17:0' }] },
        { do: 'keepLine', line: { day: on(4), sum: 320000, kind: 'home', note: t('店面房租', 'Rent for the shop') } },
        { do: 'keepLine', line: { day: on(11), sum: 5600, kind: 'other', note: '' } },
        { do: 'keepLine', line: { day: on(12), sum: 7777, kind: 'health', note: t('买药', 'Chemist') } },
        { do: 'keepReceipt', receipt: { no: 'A-07', day: on(10), to: t('王姐', 'Mrs Lee'), lines: [{ what: t('婚礼花束', 'Wedding flowers'), n: 3, unit: t('束', ''), each: 26000 }], paid: 20000 } },
        { do: 'keepBooking', booking: { who: t('陈老师', 'Mr Reed'), what: t('花篮 2 个', '2 baskets'), day: on(15), sum: 9600 } },
        { do: 'addWork', work: { who: t('李姐', 'Ann'), what: t('布置会场', 'Setting up a hall'), day: on(16), minutes: 150 } },
        { do: 'keepStock', stock: { name: t('包装纸', 'Wrapping paper'), n: 40, unit: t('张', 'sheets'), moves: [] } },
      );
      check(!refused, `the sample was refused: ${refused}`);
      await page.evaluate(() => window.lamplightDebug.street.onFront('countinghouse', true));
      check(await until(async () => await page.evaluate(() => window.lamplightDebug.scene.room) === 'countinghouse'), 'did not go into the counting house');
      await sleep(900);
      await page.locator('.show-strip button:not([hidden])').last().click().catch(() => {});
      await shop.hotspot(L.sceneText.countinghouse.ui.objects.names.figures);
      await page.waitForSelector('.closing-card');
      await sleep(700);
      check(await ask('noTakings').count() === 1, `${await ask('noTakings').count()} days without takings are asked about`);
      check(await page.locator('.show-strip').isHidden(), 'the strip of the round lies over the card');
      check(await ask('notIn').count() === 1 && await ask('noWords').count() === 1, 'the line without an amount or the one without words is not asked about');
      await shot('shelf');
      await page.evaluate(() => document.documentElement.classList.add('dark-cards'));
      await shot('dark');
      await page.evaluate(() => document.documentElement.classList.remove('dark-cards'));
      await shop.resize([700, 520]);
      await sleep(400);
      check(await inFront(), 'the card runs off in a small window');
      await shot('small');
      await shop.resize([1600, 900]);
      await sleep(400);

      await ask('noTakings').locator('input[type=number]').fill('455.5');
      await press('noTakings', C.act.book);
      check(await until(async () => (await desk()).purse.some((l) => l.day === on(missed) && l.sum === 45550)), 'the takings of that day are not in the accounts');
      await ask('notIn').locator('input[type=number]').fill('18.9');
      await press('notIn', C.act.book);
      check(await until(async () => (await desk()).purse.some((l) => l.sum === 1890 && l.from === 'c17:1')), 'the line off the photo is not in the accounts');
      await ask('noWords').locator('input[type=text]').first().fill(t('修门锁', 'A new lock'));
      await press('noWords', C.act.write);
      check(await until(async () => await chip('shelf').textContent() === `${C.stops.shelf} \u2713`), `the accounts are not done: ${await chip('shelf').textContent()}`);
      const next = () => page.locator('.closing-card .actions button', { hasText: C.next }).click();
      await next();
      // Still owed: left open, and why.
      await press('owed', C.act.leave);
      await ask('owed').locator(`input[placeholder="${C.why}"]`).fill(t('下个月一起结', 'Settles next month'));
      await shot('table');
      await press('owed', C.act.leave);
      check(await until(async () => await ask('owed').count() === 0), 'what was left open is still asked');
      await next();
      await press('order', C.act.came);
      check(await until(async () => { const b = (await desk()).bookings[0]; return b.came === on(15); }), 'the order is not ticked off on its own day');
      check((await desk()).purse.some((l) => l.sum === 9600 && l.day === on(15)), 'what the order brought is not in the accounts of its day');
      await next();
      await ask('noRate').locator('input[type=number]').fill('120');
      await press('noRate', C.act.write);
      check(await until(async () => await ask('notBilled').count() === 1), 'with a price the hours do not ask for a receipt');
      await shot('hours');
      await press('notBilled', C.act.make);
      check(await until(async () => page.evaluate((title) => document.querySelector('.card .card-title')?.textContent === title, L.ui.receipts.title)), 'no receipt is made out');
      await shot('receipt');
      await page.locator('.came-back').click();
      await page.waitForSelector('.closing-card');
      check(await chip('timecards').getAttribute('aria-pressed') === 'true', 'coming back, one is somewhere else');
      await press('notBilled', C.act.noBill);
      await next();
      await press('count', C.act.right);
      await next();
      await page.locator('.closing-open > summary').click();
      check(await page.locator('.closing-open input:checked').count() === 1, 'what is still open is not ticked to go along');
      await page.locator('.closing-home > summary').click();
      await shot('folder');
      check(await inFront(), 'the last stop runs off the card');

      const to = join(home.home, 'usb');
      mkdirSync(to);
      await shop.pickFiles([to]);
      await page.locator('.closing-card .actions button', { hasText: C.pack }).click();
      check(await until(async () => Boolean((await desk()).closing.months[M]?.closed)), `not closed: ${await page.locator('.closing-card p[role=status]').textContent()}`);
      check(await until(async () => (await page.locator('.closing-card p[role=status]').textContent()).includes(M)), 'nothing says what the folder is called');
      const [folder, ...rest] = readdirSync(to);
      check(folder?.startsWith(M) && !rest.length, `in the place picked there is ${[folder, ...rest]}`);
      const F = C.file;
      const at = join(to, folder);
      cpSync(at, join(out, 'closing-folder'), { recursive: true });
      check(readdirSync(at).sort().join() === [`${F.first}.pdf`, `${F.table}.xlsx`, `${F.receipts}.pdf`, F.photos].sort().join(), `the folder holds ${readdirSync(at)}`);
      check(readdirSync(join(at, F.photos)).length === 2, 'the photos are not both there');
      const { pages, text: first } = readPdf(readFileSync(join(at, `${F.first}.pdf`)));
      check(pages === 1, `the page to read first is ${pages} pages`);
      const had = (await desk()).closing.months[M].had;
      const into = (Object.values(had).filter((n) => n > 0).reduce((a, b) => a + b, 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
      check(pdfSays(first, into) || pdfSays(first, into.replace(/,/g, '')), `the first page does not say ${into} came in`);
      // The system's tar cannot open a file with Chinese in its name.
      copyFileSync(join(at, `${F.table}.xlsx`), join(home.home, 'table.xlsx'));
      const sheets = unzipped(join(home.home, 'table.xlsx'));
      const text = readdirSync(join(sheets, 'xl'), { recursive: true }).filter((f) => String(f).endsWith('.xml')).map((f) => readFileSync(join(sheets, 'xl', String(f)), 'utf8')).join('');
      check(text.includes(t('修门锁', 'A new lock')) && text.includes(t('下个月一起结', 'Settles next month')), 'the tables lack a line or an answer');
      check(!text.includes(t('买药', 'Chemist')) && !pdfSays(first, '77.77'), 'what stays at home went along');
      await shot('closed');
      // The letter that can go with it is a slip with its words written, and nothing is handed in.
      await page.locator('.closing-card button', { hasText: C.letter }).click();
      await page.waitForSelector('form.commission');
      const want = await page.locator('form.commission textarea').first().inputValue();
      check(want.includes(into) && want.includes('580.00') && !want.includes(t('买药', 'Chemist')), `the slip for the letter says: ${want}`);
      await shot('letter');

      check(!await put({ do: 'keepLine', line: { day: on(20), sum: 1000, kind: 'food', note: t('鸡蛋', 'Eggs') } }), 'a later line is refused');
      await page.keyboard.press('Escape');
      await shop.hotspot(L.sceneText.countinghouse.ui.objects.names.figures);
      await page.waitForSelector('.closing-card');
      await page.locator('.closing-card .peek-step').first().click().catch(() => {});
      const back = () => page.locator('.closing-card .peek-turn b').textContent();
      const named = new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long' }).format(last);
      for (let i = 0; i < 2 && await back() !== named; i++) await page.locator('.closing-card .peek-step').last().click();
      check((await page.locator('.closing-card').textContent()).includes(C.since), 'a line written since is not noticed');
      await shot('since');
      await page.locator('.closing-card button', { hasText: C.reopen }).click();
      check(await until(async () => !(await desk()).closing.months[M].closed), 'the month does not open again');
      check(Object.values((await desk()).closing.months[M].open)[0] === t('下个月一起结', 'Settles next month'), 'the answers are gone');
      check(errors.length === 0, `errors: ${errors.slice(0, 3)}`);
    } finally { await shop.close(); }
  },

  /**
   * The toolbar and settings as docs/information-structure.md lays them out: the buttons in order, labels that
   * show at once on hover and keyboard focus, pixel icons at whole real pixels, and the five settings tabs.
   */
  async menus(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang, { muted: false }) });
    const shop = await launch({ lang, home, speed: SPEED, debug: true });
    const { page, L } = shop;
    check(await shop.app.evaluate(({ Menu }) => Menu.getApplicationMenu() === null), "the window shows Electron's File, Edit and View menus");
    const S = L.ui.setup;
    // The calling button (road-to-1.4.md D3) stands apart: hidden until a shop out of sight has a question.
    const buttons = page.locator('.toolbar button.tool-btn:not(.calling)');
    const tip = (i) => buttons.nth(i).getAttribute('data-tip');
    const tipShown = (i) => buttons.nth(i).evaluate((b) => getComputedStyle(b, '::after').opacity === '1');
    const settingsFile = () => JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8'));
    try {
      const want = [L.ui.toolbar.order, L.ui.projects.button, L.ui.shelf.title, L.ui.finder.button, L.ui.notes.title, L.ui.focus.title, L.ui.notebook.title, L.ui.access.captionsButton, L.ui.toolbar.mute, L.ui.toolbar.street, L.ui.map.button, L.ui.today.button, L.ui.camera.button, L.ui.toolbar.settings];
      const at = (label) => buttons.nth(want.indexOf(label));
      check(await buttons.count() === want.length, `the toolbar has ${await buttons.count()} buttons`);
      check(await page.locator('.toolbar button.tool-btn.calling').isHidden(), 'the calling button shows with nobody calling');
      for (const [i, label] of want.entries()) {
        check(await tip(i) === label, `button ${i} says ${await tip(i)}, not ${label}`);
        check(await buttons.nth(i).getAttribute('aria-label') === label, `button ${i} has no spoken name`);
        check(await buttons.nth(i).getAttribute('title') === null, `button ${i} leans on the slow native tooltip`);
        await page.mouse.move(800, 500);
        check(!(await tipShown(i)), `button ${i} shows its label without being pointed at`);
        await buttons.nth(i).hover();
        check(await tipShown(i), `button ${i} does not show its label at once on hover`);
      }
      await page.mouse.move(800, 500);
      await buttons.nth(1).focus();
      await page.keyboard.press('Shift+Tab');
      check(await tipShown(0), 'the first button shows no label on keyboard focus');
      await page.evaluate(() => document.activeElement.blur());
      await buttons.nth(6).hover();
      await page.screenshot({ path: join(out, 'menus-toolbar-tip.png') });

      // Whole real pixels at every window size.
      for (const size of ['small', 'medium', 'large']) {
        await shop.resize(size);
        const px = await page.locator('.tool-icon').first().evaluate((n) => n.getBoundingClientRect().width / 16 * devicePixelRatio);
        check(Math.abs(px - Math.round(px)) < 0.01, `${size}: an icon pixel is ${px} real pixels`);
        await page.locator('.toolbar').screenshot({ path: join(out, `menus-toolbar-${size}.png`) });
      }
      await shop.resize('medium');

      // Commission: the same as the counter, in both states, and the word follows the work.
      await buttons.nth(0).click();
      check(await shop.maybe('form.commission', 3000), 'the commission button opens no slip');
      await page.keyboard.press('Escape');
      await sleep(300);
      await page.evaluate(() => window.lamplightDebug.pretendRunning(true));
      await sleep(200);
      check(await tip(0) === L.ui.toolbar.progress, `while working the first button says ${await tip(0)}`);
      await buttons.nth(0).click();
      check(await shop.maybe('.running-card', 3000), 'while working the first button opens no progress card');
      await page.keyboard.press('Escape');
      await sleep(300);
      await page.evaluate(() => window.lamplightDebug.pretendRunning(false));
      await sleep(200);
      check(await tip(0) === L.ui.toolbar.order, 'the first button did not go back after the work');

      // The shelf has words of its own when empty.
      await buttons.nth(2).click();
      const shelf = await shop.maybe('.shelf-card', 3000);
      check(shelf, 'the works button opens no shelf');
      check((await shelf.innerText()).includes(L.ui.shelf.empty), 'an empty shelf says nothing about being empty');
      await shop.shot(join(out, 'menus-shelf-empty.png'));
      await page.keyboard.press('Escape');
      await sleep(300);
      await at(L.ui.notebook.title).click();
      check(await shop.maybe('.notebook', 3000), 'the notebook button opens no notebook');
      await page.keyboard.press('Escape');
      await sleep(300);
      await at(L.ui.access.captionsButton).click();
      check(await shop.maybe('.caption-card', 3000), 'the captions button opens no record');
      await page.keyboard.press('Escape');
      await sleep(300);
      // Sound: keyboard focus stays on the button when it changes.
      const sound = at(L.ui.toolbar.mute);
      await sound.click();
      await sleep(300);
      check(settingsFile().muted === true, 'the sound button did not mute');
      check(await sound.getAttribute('data-tip') === L.ui.toolbar.unmute, 'the sound button did not change its word');
      check(await sound.evaluate((b) => b === document.activeElement), 'the sound button lost focus when it changed');
      await sound.click();
      await sleep(300);

      // Settings: what sits on each tab.
      const has = async (selector, what, yes = true) => check((await page.locator(`.settings ${selector}`).count() > 0) === yes, `${what} ${yes ? 'missing from' : 'still on'} this tab`);
      const body = () => page.locator('.settings-body').innerText();
      await shop.openSettings('basics');
      check(await page.locator('.settings button.tab[data-tab="furnish"]').innerText() === S.settingsTabs.furnish, 'furnish tab label');
      check(await page.locator('.settings button.tab[data-tab="work"]').innerText() === S.settingsTabs.work, 'work tab label');
      await has('input[type=text]', 'basics: name');
      await has('.look-picker', 'basics: look');
      await has('select', 'basics: language');
      await has('.scene-picker', 'basics: scene', false);
      await has('.folder-row', 'basics: folder', false);
      await shop.openSettings('furnish');
      await has('.scene-picker', 'furnish: scene');
      await has('.swatches', 'furnish: furnishing');
      await shop.shot(join(out, 'menus-settings-furnish.png'));
      await shop.openSettings('sight');
      await has('input[type=range]', 'sight: volume');
      check((await body()).includes(L.ui.access.captionsToggle), 'sight: captions');
      check((await body()).includes(L.ui.access.reduceMotion), 'sight: less motion');
      // Saving power (road-to-1.4.md D8): the switch is here, and turning it on draws fewer frames at once.
      check((await body()).includes(L.ui.access.powerSaving), 'sight: save power');
      const limit = () => page.evaluate(() => window.lamplightDebug.scene.game.loop.fpsLimit);
      const before = await limit();
      await page.locator('label.toggle', { hasText: L.ui.access.powerSaving }).click();
      for (const end = Date.now() + 3000; Date.now() < end && await limit() === before; await sleep(100));
      check(before === 30 && await limit() === 20, `saving power did not lower the frames: ${before} -> ${await limit()}`);
      await page.locator('label.toggle', { hasText: L.ui.access.powerSaving }).click();
      for (const end = Date.now() + 3000; Date.now() < end && await limit() !== 30; await sleep(100));
      check(await limit() === 30, `saving power off did not bring the frames back: ${await limit()}`);
      check((await body()).includes(L.ui.access.detailedToggle), 'sight: what the staff are doing');
      check(!(await body()).includes(L.ui.tray.notifyToggle), 'sight: notifications still here');
      await shop.shot(join(out, 'menus-settings-sight.png'));
      // The strip under the scene answers the switch at once.
      const strip = page.locator('.detail-strip');
      check(await strip.evaluate((n) => n.hidden), 'the detail strip shows before it is asked for');
      await page.locator('.settings label.toggle', { hasText: L.ui.access.detailedToggle }).locator('input').check();
      await sleep(300);
      check(!(await strip.evaluate((n) => n.hidden)), 'the switch did not bring the detail strip');
      check(settingsFile().detailed === true, 'the switch was not saved');
      check(await page.evaluate(() => window.lamplightDebug.view.detailed), 'the switch did not reach the shop');
      await page.locator('.settings label.toggle', { hasText: L.ui.access.detailedToggle }).locator('input').uncheck();
      await sleep(300);
      check(await strip.evaluate((n) => n.hidden), 'the switch did not hide the detail strip');
      await shop.openSettings('work');
      await has('.env-rows', 'work: what is needed');
      await has('.folder-row', 'work: folder');
      await has('.spend-rows', 'work: spend');
      for (const word of [L.ui.tray.closeToTrayToggle, L.ui.mini.toggle]) check((await body()).includes(word), `work: ${word}`);
      check(!(await body()).includes(L.ui.notebook.sectionText), 'work: the notebook entry is still here');
      await has('.write-us-row', 'work: writing to us', false);
      await shop.shot(join(out, 'menus-settings-work.png'));
      // When to be called has a tab of its own since 2.1.
      await shop.openSettings('remind');
      check((await body()).includes(L.ui.tray.notifyToggle), 'remind: notifications');
      await shop.openSettings('about');
      await has('.legal-links', 'about: legal');
      await has('.about', 'about: credits');
      check((await body()).includes(S.troubleText), 'about: trouble');
      check((await body()).includes(S.updatesToggle), 'about: looking for new versions');
      await has('.write-us-row', 'about: writing to us');
      await shop.shot(join(out, 'menus-settings-about.png'));
    } finally { await shop.close(); }
  },

  /**
   * Every kind of card, at three window sizes: inside the window, nothing spilling over its paper, one of three
   * widths, a close button and Esc exactly where it may be put away, and the main button last on the right.
   * These open through the debug handles with long sample text; the real routes to them are in the other scenarios.
   */
  async cards(lang, out) {
    const memory = {
      commissions: Array.from({ length: 16 }, (_, i) => ({
        id: `c${1000 + i}`, title: W[lang].letter, date: '2026-10-20', result: 'done', choices: {}, folder: 'C:/nowhere', form: { want: W[lang].letter, template: 'letter' },
      })),
      stuckNotes: [], greeted: 'c1015',
      shop: { done: 16, told: [], grown: [] },
    };
    const shopHome = () => freshHome({ 'settings.json': onboarded(lang), 'memory.json': JSON.stringify(memory) });
    const home = shopHome();
    const shop = await launch({ lang, home, speed: SPEED, debug: true });
    const { page, L } = shop;
    const long = (W[lang].page + ' ').repeat(8);
    const env = { hasApiKey: false, hasClaude: false, debug: false, keySource: 'none', installCommand: 'irm https://claude.ai/install.ps1 | iex', platform: 'win32' };
    const sample = { long, env };
    const TOKEN = { small: 460, form: 500, reading: 600 };

    /** What makes a card: how it opens, what it is called on the page, how wide, and how it goes away. */
    const CARDS = [
      { name: 'slip', sel: 'form.commission', w: 'form', open: () => window.lamplightDebug.ui.showCommissionForm() },
      { name: 'actor', sel: '.actor-card', w: 'small', open: ({ long }) => window.lamplightDebug.ui.showActorCard('adeng', { state: 'working', lastLine: long, doing: long, stats: { writes: 3, runs: 2, fails: 1 }, raw: Array.from({ length: 30 }, (_, i) => `event ${i}`) }, true) },
      { name: 'plan', sel: '.plan-card', w: 'small', open: ({ long }) => window.lamplightDebug.ui.showPlan(Array.from({ length: 24 }, (_, i) => ({ label: `${i + 1} ${long.slice(0, 30)}`, status: i < 5 ? 'done' : i === 5 ? 'doing' : 'todo' }))) },
      { name: 'result', sel: '.result-card', w: 'small', open: ({ long }) => window.lamplightDebug.ui.showResult({ ok: true, workDir: 'C:/w', files: ['C:/w/page.html'], main: 'C:/w/page.html', costUsd: 0.42, summary: long.repeat(3), id: 'c1015', round: 2, canRestore: true }) },
      { name: 'running', sel: '.running-card', w: 'small', open: ({ long }) => {
        const d = window.lamplightDebug;
        d.pretendRunning(true);
        d.ui.renderBoard(Array.from({ length: 24 }, (_, i) => ({ label: `${i + 1} ${long.slice(0, 30)}`, status: i < 5 ? 'done' : i === 5 ? 'doing' : 'todo' })));
        document.querySelector('.toolbar button.tool-btn').click();
      }, after: () => { window.lamplightDebug.pretendRunning(false); window.lamplightDebug.ui.renderBoard([]); } },
      { name: 'running-stop', sel: '.running-card', w: 'small', open: () => {
        window.lamplightDebug.pretendRunning(true);
        document.querySelector('.toolbar button.tool-btn').click();
        setTimeout(() => document.querySelector('.running-card .progress-cancel').click(), 100);
      }, after: () => window.lamplightDebug.pretendRunning(false) },
      { name: 'failure', sel: '#ui > .card', w: 'small', open: () => window.lamplightDebug.ui.showFailure('net') },
      { name: 'failure-money', sel: '.card.serious', w: 'form', open: () => window.lamplightDebug.ui.showFailure('budget') },
      { name: 'notice', sel: '.notice-card', w: 'reading', open: ({ env }) => {
        window.lamplightDebug.ui.showNotReady(env);
        document.querySelector('.notice-card details.claude-manual').open = true;
      } },
      { name: 'trial-end', sel: '.trial-end', w: 'small', open: () => window.lamplightDebug.ui.showTrialEnd() },
      { name: 'meeting', sel: 'form.meeting', w: 'form', open: () => window.lamplightDebug.ui.showMeeting() },
      { name: 'revise', sel: 'form.meeting.revise', w: 'form', open: ({ long }) => window.lamplightDebug.ui.showRevise(long.slice(0, 20)) },
      { name: 'shelf', sel: '.shelf-card', w: 'reading', open: () => window.lamplightDebug.ui.showShelf() },
      { name: 'notebook', sel: '.notebook', w: 'reading', open: () => window.lamplightDebug.ui.showNotebook() },
      { name: 'grant', sel: '.grant-card', w: 'small', open: ({ long }) => void window.lamplightDebug.ui.showGrant({ kind: 'test', label: long.slice(0, 24), grant: { reads: [long, long.slice(0, 30)], does: [{ what: long, undo: 'yes' }, { what: long.slice(0, 40), undo: 'no' }], never: [long, long.slice(0, 20)], disconnect: long } }) },
      { name: 'captions', sel: '.caption-card', w: 'reading', open: () => window.lamplightDebug.ui.showCaptionLog() },
      { name: 'update-letter', sel: '.update-letter', w: 'reading', open: ({ long }) => window.lamplightDebug.ui.showUpdateLetter({ version: '1.1.1', notes: Array.from({ length: 16 }, (_, i) => (i % 4 ? `\u00B7 ${long.slice(0, 70)}` : long.slice(0, 12))) }) },
      ...['basics', 'furnish', 'sight', 'work', 'about'].map((tab) => ({ name: `settings-${tab}`, sel: '.card.settings', w: 'form', tab })),
      { name: 'legal-terms', sel: '.card.legal', w: 'reading', open: () => window.lamplightDebug.ui.showLegal('terms') },
      { name: 'legal-notices', sel: '.card.legal', w: 'reading', open: () => window.lamplightDebug.ui.showLegal('notices') },
      // Cards that must be answered: no close button, and Esc does not put them away.
      { name: 'pending', sel: '.pending-card', w: 'small', must: true, open: ({ long }) => window.lamplightDebug.ui.showPending({ want: long }), answer: '.pending-card button.default' },
      { name: 'interrupted', sel: '.interrupted-card', w: 'small', must: true, open: ({ long }) => window.lamplightDebug.ui.showInterrupted([long, long]), answer: '.interrupted-card button.default' },
      { name: 'decision', sel: '.dialog', w: 'form', must: 'esc-answers', open: ({ long }) => void window.lamplightDebug.ui.showDecision({ id: 'q', kind: 'question', agent: 'main', tool: 'AskUserQuestion', title: long, defaultId: '0', options: [0, 1, 2, 3].map((i) => ({ id: String(i), label: long.slice(0, 18), hint: long.slice(0, 40) })) }) },
      { name: 'serious', sel: '.serious', w: 'form', must: 'esc-answers', open: ({ long }) => void window.lamplightDebug.ui.showDecision({ id: 's', kind: 'serious', agent: 'main', tool: 'Bash', title: long, reason: long, detail: long, defaultId: 'deny', options: [{ id: 'deny', label: 'no' }, { id: 'allow', label: long.slice(0, 16) }] }) },
    ];

    // Everything wrong at once, rather than one card at a time.
    const problems = [];
    const check = (ok, why) => { if (!ok) problems.push(why); };
    const look = async (c, size, on = page) => {
      const what = `${size} ${c.name}`;
      const found = await on.evaluate(({ sel }) => {
        const n = document.querySelector(sel);
        if (!n) return null;
        const r = n.getBoundingClientRect();
        const row = [...n.querySelectorAll('.actions')].filter((a) => a.querySelector('button.default') && !a.closest('.serious'))
          .map((a) => { const shown = [...a.querySelectorAll('button')].filter((b) => !b.hidden); return shown.at(-1).classList.contains('default'); });
        const close = n.querySelector(':scope > button.close');
        const cr = close?.getBoundingClientRect();
        return {
          x: r.x, y: r.y, w: r.width, h: r.height,
          spill: n.scrollHeight - n.clientHeight, spillX: n.scrollWidth - n.clientWidth,
          focusOnMain: n.querySelector('textarea, input') || !n.querySelector('.actions button.default') || document.activeElement?.matches('button.default'),
          mainLast: row, closes: n.querySelectorAll(':scope > button.close').length, closeLabel: close?.getAttribute('aria-label'),
          closeAt: cr && { right: r.right - cr.right, top: cr.top - r.top },
          vw: innerWidth, vh: innerHeight, ui: Number(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1,
        };
      }, { sel: c.sel });
      if (!found) return check(false, `${what}: not shown`);
      check(found.x >= 0 && found.y >= 0 && found.x + found.w <= found.vw + 1 && found.y + found.h <= found.vh + 1, `${what} does not fit ${found.vw}x${found.vh}: ${JSON.stringify(found)}`);
      check(found.spill <= 1 && found.spillX <= 1, `${what}: its words spill over the paper by ${found.spill}px down, ${found.spillX}px across`);
      const width = Math.min(TOKEN[c.w] * found.ui, found.vw * 0.92);
      check(Math.abs(found.w - width) <= 2, `${what}: ${found.w}px wide, expected ${width} (${c.w})`);
      check(found.mainLast.every(Boolean), `${what}: the main button is not last`);
      // What Enter does on a card that has just opened must be the safe thing.
      check(found.focusOnMain, `${what}: keyboard focus is not on the main button`);
      if (c.must) check(found.closes === 0, `${what}: must be answered, yet has a close button`);
      else {
        check(found.closes === 1, `${what}: no close button`);
        check(found.closeLabel === L.ui.closeLabel, `${what}: close button says ${found.closeLabel}`);
        check(found.closeAt.right < 24 && found.closeAt.top < 24, `${what}: close button is not top right: ${JSON.stringify(found.closeAt)}`);
      }
    };

    try {
      for (const size of ['small', 'medium', 'large']) {
        await shop.resize(size);
        for (const c of CARDS) {
          if (c.tab) await shop.openSettings(c.tab);
          // A string, so a card whose promise waits for an answer does not hold the script up.
          else await page.evaluate(`void (${c.open})(${JSON.stringify(sample)})`);
          await sleep(c.name === 'running-stop' ? 500 : 350);
          await look(c, size);
          await shop.shot(join(out, `cards-${size}-${c.name}.png`));
          await page.keyboard.press('Escape');
          await sleep(300);
          const left = await page.locator(c.sel).count();
          if (c.must === true) {
            check(left === 1, `${size} ${c.name}: Esc put away a card that must be answered`);
            await page.locator(c.answer).click();
            await sleep(300);
          } else check(left === 0, `${size} ${c.name}: Esc did not put it away`);
          if (c.after) await page.evaluate(c.after);
          await sleep(100);
          check(await page.locator(`#ui > .card, #ui > form.card, .backdrop, .legal-backdrop`).count() === 0, `${size} ${c.name}: something stayed open`);
        }
      }

      // The close button does what Esc does, on the two that are forms.
      await page.evaluate('void window.lamplightDebug.ui.showCommissionForm()');
      await sleep(300);
      await page.locator('form.commission > button.close').click();
      await sleep(300);
      check(await page.locator('form.commission').count() === 0, 'the slip stays after its close button');
    } finally { await shop.close(); }

    // Welcome: three pages, no way past it but through it; and nothing else can push it aside.
    const fresh = freshHome();
    const w = await launch({ lang, home: fresh, speed: SPEED, debug: true });
    try {
      check(await w.maybe('.welcome input[type=text]', 8000), 'no welcome card');
      check(await w.page.locator('.toolbar').count() === 0, 'the toolbar shows before the welcome is done');
      const pages = ['name', 'check', 'folder'];
      for (const [i, name] of pages.entries()) {
        for (const size of ['small', 'medium', 'large']) {
          await w.resize(size);
          await look({ name: `welcome-${name}`, sel: '.welcome', w: 'form', must: true }, size, w.page);
          await w.shot(join(out, `cards-${size}-welcome-${name}.png`));
          await w.page.keyboard.press('Escape');
          await sleep(200);
          check(await w.page.locator('.welcome').count() === 1, 'Esc put away the welcome');
        }
        // A click on the counter behind it changes nothing.
        await w.page.evaluate(() => { window.lamplightDebug.scene.onCounterClick(); });
        await sleep(500);
        check(await w.page.locator('.welcome').count() === 1, 'the counter pushed the welcome aside');
        if (i === 0) await w.page.locator('.welcome input[type=text]').fill(lang === 'en' ? 'Sam' : '小林');
        if (i < pages.length - 1) await w.page.locator('.welcome .actions button.default').last().click();
        await sleep(300);
      }
    } finally { await w.close(); }
    if (problems.length) throw new Error(`${problems.length} problems: ${problems.join(' | ')}`);
  },

  /**
   * A newcomer finds the counter, then the bell and the blackboard: each gets a small "!" the first time it matters,
   * Adeng says what they are for, and the mark goes when it has been used.
   */
  async firstuse(lang, out) {
    const home = freshHome();
    // Slow enough that the first commission is still going when Adeng speaks up.
    const shop = await launch({ lang, home, speed: 1500, debug: true });
    const { page, L } = shop;
    const hints = () => page.evaluate(() => window.lamplightDebug.scene.hints());
    const places = () => page.evaluate(() => window.lamplightDebug.scene.hotspots().map((h) => h.id));
    const said = async (text) => {
      await page.locator('.toolbar button.tool-btn').nth(4).click();
      await page.waitForSelector('.caption-card');
      const log = await page.locator('.caption-card').innerText();
      const has = log.includes(text);
      await page.keyboard.press('Escape');
      await sleep(200);
      return has;
    };
    try {
      await shop.maybe('.welcome input[type=text]', 8000);
      await page.locator('.welcome input[type=text]').fill(lang === 'en' ? 'Sam' : '小林');
      await page.locator('.welcome .actions button.default').last().click();
      await sleep(300);
      await page.locator('.welcome .actions button.default').last().click();
      await sleep(300);
      await page.locator('.welcome .actions button.default').last().click();
      await sleep(1500);
      { const n = await page.locator('.toolbar button.tool-btn').count(); check(n === 10, `no toolbar after the welcome (${n} buttons)`); }
      check((await hints()).join() === 'counter', `after the welcome the marks are on ${await hints()}`);
      check((await places()).includes('counter') && (await places()).includes('board'), 'the counter or the blackboard cannot be reached');
      await shop.shot(join(out, 'firstuse-1-counter.png'));
      await sleep(4500);
      check(await said(L.ui.setup.greetHint), 'Adeng never points at the counter');

      await shop.order({ template: 'letter', want: W[lang].letter });
      check(!(await hints()).includes('counter'), 'the mark stays on the counter after opening it');
      await shop.submit();
      await sleep(800);
      check((await places()).includes('bell'), 'no bell to press while working');
      const up = await hints();
      check(up.includes('bell') && up.includes('board'), `during the first commission the marks are on ${up}`);
      await shop.shot(join(out, 'firstuse-2-bell-board.png'));
      await sleep(6500);
      check(await said(L.ui.run.firstHint), 'Adeng never says what the bell and the blackboard are for');
      await shop.hotspot(L.ui.access.hotspotBoard);
      await sleep(300);
      check(!(await hints()).includes('board'), 'the mark stays on the blackboard after looking at it');
      await page.keyboard.press('Escape');
      const r = await shop.workUntilDone();
      check(r.ok, 'the first commission did not finish');
      check((await hints()).length === 0, `after the first commission the marks are still on ${await hints()}`);
      await page.keyboard.press('Escape');
      await sleep(300);

      // The second commission is not led by the hand.
      await shop.order({ template: 'letter', want: W[lang].letter });
      await shop.submit();
      await sleep(800);
      check((await hints()).length === 0, `the second commission has marks on ${await hints()}`);
      await shop.workUntilDone();
    } finally { await shop.close(); }

    // In the study the same marks sit on the desk and its board.
    const study = await launch({ lang, home: freshHome({ 'settings.json': onboarded(lang, { scene: 'study' }) }), speed: SPEED, debug: true });
    try {
      await study.page.evaluate(() => {
        const d = window.lamplightDebug;
        d.pretendRunning(true);
        for (const spot of ['bell', 'board']) d.scene.setHint(spot, true);
      });
      await sleep(300);
      await study.shot(join(out, 'firstuse-3-study.png'));
      await study.page.evaluate(() => {
        const d = window.lamplightDebug;
        d.pretendRunning(false);
        d.scene.setHint('bell', false);
        d.scene.setHint('counter', true);
      });
      await sleep(300);
      await study.shot(join(out, 'firstuse-4-study-counter.png'));
    } finally { await study.close(); }
  },

  /**
   * Write to us: the card says what the mail will hold, the user's mail program is asked to open (caught
   * here), the diagnostics file is exported only when ticked, and cancelling that save opens nothing.
   */
  async feedback(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED });
    const zipAt = join(home.home, 'diag.zip');
    try {
      await shop.app.evaluate(({ shell, dialog }, zipAt) => {
        globalThis.__mail = [];
        globalThis.__save = zipAt;
        shell.openExternal = async (url) => { globalThis.__mail.push(url); };
        shell.showItemInFolder = () => {};
        dialog.showSaveDialog = async () => (globalThis.__save ? { canceled: false, filePath: globalThis.__save } : { canceled: true });
      }, zipAt);
      await shop.openSettings('about');
      const row = shop.page.locator('.settings .write-us-row');
      await row.scrollIntoViewIfNeeded();
      const text = await row.innerText();
      check(text.includes('24kplo@gmail.com'), 'the address is not shown before writing');
      await shop.shot(join(out, 'feedback.png'));

      await row.locator('button.write-us').click();
      await sleep(600);
      let mail = await shop.app.evaluate(() => globalThis.__mail);
      check(mail.length === 1 && mail[0].startsWith('mailto:24kplo@gmail.com?subject='), `no letter opened: ${JSON.stringify(mail)}`);
      check(!existsSync(zipAt), 'diagnostics exported without being asked for');

      await row.locator('.write-diag input[type=checkbox]').check();
      await row.locator('button.write-us').click();
      await sleep(1200);
      mail = await shop.app.evaluate(() => globalThis.__mail);
      check(mail.length === 2 && existsSync(zipAt), 'diagnostics not exported for the second letter');
      const body = decodeURIComponent(mail[1].split('body=')[1]);
      check(body.includes('diag.zip') && !body.includes(home.home) && !/sk-ant/.test(body), `letter body leaks or lacks the file: ${JSON.stringify(body)}`);
      check((await row.locator('.write-said').innerText()) === shop.L.ui.setup.writeOpenedDiag, 'no word that the letter is open');

      await shop.app.evaluate(() => { globalThis.__save = null; });
      await row.locator('button.write-us').click();
      await sleep(600);
      check((await shop.app.evaluate(() => globalThis.__mail)).length === 2, 'a letter opened although the save was cancelled');
      await shop.page.keyboard.press('Escape');

      // Something the staff made is not right: the result card has its own letter (Store policy 11.16).
      check((await runOne(shop, { template: 'letter', want: W[lang].letter })).ok, 'commission did not finish');
      await shop.page.locator('.result-card .result-report').click();
      await sleep(600);
      mail = await shop.app.evaluate(() => globalThis.__mail);
      const report = decodeURIComponent(mail.at(-1));
      check(mail.length === 3 && report.includes(shop.L.ui.setup.reportPrompt) && report.includes(W[lang].letter.replace('帮我', '').slice(0, 8)), `no content report: ${report.slice(0, 200)}`);
      await shop.shot(join(out, 'feedback-report.png'));
    } finally { await shop.close(); }
  },

  /**
   * The Store build's first open on a computer where the installer build has a shop (road-to-1.1.md A2): asked before
   * anything else, the works and the ledger come over, the original is not changed, and the next open asks nothing.
   * Saying no starts afresh; without an old shop nothing is asked.
   */
  async storemove(lang, out) {
    const M = locale(lang).ui.moveIn;
    const old = freshHome();
    const works = [1, 2, 3].map((i) => ({
      id: `c${Date.UTC(2026, 9, i)}`, title: `${lang === 'en' ? 'Old work' : '旧作品'} ${i}`, date: `2026-10-0${i}`, result: 'done',
      choices: {}, asks: [], folder: join(old.documents, 'Lamplight Nook', `work-${i}`), main: 'index.html', costUsd: 0.4,
      form: { want: `Make something ${i}`, template: 'page' },
    }));
    for (const w of works) {
      mkdirSync(w.folder, { recursive: true });
      writeFileSync(join(w.folder, 'index.html'), `<h1>${w.title}</h1>`);
    }
    const seed = {
      'settings.json': JSON.stringify(onboarded(lang)),
      'memory.json': JSON.stringify({ commissions: works, stuckNotes: [], greeted: works[2].id, shop: { done: 3, told: [], grown: [], met: [] } }),
      'spend.json': JSON.stringify([{ key: 'a|s', usd: 0.5, month: '2026-09' }, { key: 'b|s', usd: 0.7, month: '2026-10' }]),
      'data-version.json': JSON.stringify({ data: 3 }),
      [`versions/${works[0].id}/index.html`]: '<h1>first try</h1>',
      'api-key.bin': 'sealed by the other build',
    };
    for (const [name, text] of Object.entries(seed)) {
      mkdirSync(join(old.data, name, '..'), { recursive: true });
      writeFileSync(join(old.data, name), text);
    }
    const contents = (dir) => filesIn(dir).map((f) => `${f}:${createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')}`);
    const before = contents(old.data);

    const home = freshHome();
    let shop = await launch({ lang, home, speed: SPEED, store: true, oldData: old.data });
    try {
      const card = await shop.maybe('.move-in-card', 8000);
      check(card, 'the Store build did not offer to bring the old shop over');
      const text = await card.innerText();
      check(text.includes(M.title) && text.includes('3') && text.includes('$1.20'), `the question does not say what is there: ${text}`);
      check(await shop.page.locator('.welcome').count() === 0, 'the welcome came up before the question was answered');
      const spills = await card.evaluate((c) => [...c.querySelectorAll('button, .card-title')].some((e) => e.scrollWidth > e.clientWidth + 1));
      check(!spills, 'a button or the title is cut off');
      await shop.shot(join(out, 'storemove-ask.png'));
      await card.$('button.default').then((b) => b.click());
      await sleep(2500);
      check(await shop.page.locator('.welcome').count() === 0, 'the welcome came up after moving in');
      // From the toolbar: a page is made in the workshop, where the view has followed it, and the shelf is at home (D3).
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.shelf.title}"]`).click();
      await shop.page.waitForSelector('.shelf-card li.work');
      check(await shop.page.locator('.shelf-card li.work').count() === 3, `the shelf shows ${await shop.page.locator('.shelf-card li.work').count()} of 3 works`);
      const shelf = await shop.page.locator('.shelf-card').innerText();
      for (const w of works) check(shelf.includes(w.title), `${w.title} is not on the shelf`);
      await shop.shot(join(out, 'storemove-shelf.png'));
      await shop.page.keyboard.press('Escape');
      await shop.openSettings('work');
      await shop.page.locator('.spend-months summary').click();
      await shop.page.waitForSelector('.spend-book tr');
      const rows = await shop.page.locator('.spend-book tr').allInnerTexts();
      check(rows.length === 3 && rows[2].includes('$1.20'), `the ledger reads ${JSON.stringify(rows)}`);
      check(existsSync(join(home.data, 'versions', works[0].id, 'index.html')), 'the kept versions did not come over');
      check(!existsSync(join(home.data, 'api-key.bin')), 'the key came over, which the Store build cannot read');
    } finally { await shop.close(); }
    check(JSON.stringify(contents(old.data)) === JSON.stringify(before), 'the installer build\'s folder changed');

    // Opened again: a shop of its own now, so nothing is asked.
    shop = await launch({ lang, home, speed: SPEED, store: true, oldData: old.data });
    try {
      await sleep(2500);
      check(await shop.page.locator('.move-in-card').count() === 0, 'asked again after moving in');
    } finally { await shop.close(); }

    // Saying no: the welcome, as for anyone new, and nothing copied.
    const declined = freshHome();
    shop = await launch({ lang, home: declined, speed: SPEED, store: true, oldData: old.data });
    try {
      const ask = await shop.maybe('.move-in-card', 8000);
      check(ask, 'no question the second time round');
      await ask.$('.actions button:not(.default)').then((b) => b.click());
      check(await shop.maybe('.welcome', 8000), 'no welcome after starting afresh');
      // On a festival the new shop writes down its first day by itself; no work and no count comes with it.
      const own = existsSync(join(declined.data, 'memory.json')) ? JSON.parse(readFileSync(join(declined.data, 'memory.json'), 'utf8')) : null;
      check(!own?.commissions.length && !own?.shop?.done && !existsSync(join(declined.data, 'spend.json')), 'something came over after no');
    } finally { await shop.close(); }

    // No old shop: nothing to ask.
    const empty = freshHome();
    shop = await launch({ lang, home: freshHome(), speed: SPEED, store: true, oldData: empty.data });
    try {
      check(await shop.maybe('.welcome', 8000), 'no welcome for a new Store user');
      check(await shop.page.locator('.move-in-card').count() === 0, 'asked to move in with nothing to bring');
    } finally { await shop.close(); }
    check(JSON.stringify(contents(old.data)) === JSON.stringify(before), 'the installer build\'s folder changed');
  },

  /** The Microsoft Store build: Claude Code missing, the steps are shown and the app offers no installer of its own. */
  async store(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, store: true, claudePath: join(home.home, 'no-claude-here') });
    try {
      await shop.hotspot(shop.L.ui.access.hotspotCounter);
      const card = await shop.maybe('.notice-card', 5000);
      check(card, 'no setup card without Claude Code');
      const text = await card.innerText();
      check(text.includes(shop.L.ui.setup.claudeStoreHint), 'the store hint is missing');
      check(!text.includes(shop.L.ui.setup.claudeInstall), 'the store build offers to run the installer');
      check(await shop.page.locator('.notice-card details.claude-manual[open]').count() === 1, 'the steps are not open');
      await shop.shot(join(out, 'store-steps.png'));
      // The Store keeps it up to date, so there is no switch for looking.
      await shop.page.keyboard.press('Escape');
      await shop.openSettings('about');
      check(!(await shop.page.locator('.settings').innerText()).includes(shop.L.ui.setup.updatesToggle), 'the store build offers to look for new versions');
    } finally { await shop.close(); }
  },

  /**
   * A new user from nothing: no settings, no Claude Code, no key. Welcome (name, look, what is missing,
   * the work folder), the free trial replay, then Claude Code "lands" (the stand-in appears where the app
   * looks), the key is pasted in the app, and the first commission ends up on the works shelf.
   * Checking the key would call Anthropic, so the main process's fetch is caught and answers 200.
   */
  async firstrun(lang, out) {
    const home = freshHome();
    // On Windows the app can only start a script that has its extension, and a symlink needs special rights.
    const windows = process.platform === 'win32';
    const claudeAt = join(home.home, '.local', 'bin', windows ? 'claude.mjs' : 'claude');
    // Linux test machines have no keyring; the basic store lets the app encrypt the key as it would on Windows.
    const shop = await launch({ lang, home, speed: SPEED, key: false, claudePath: claudeAt, args: ['--password-store=basic'] });
    const S = shop.L.ui.setup;
    try {
      const welcome = await shop.maybe('.welcome input[type=text]', 8000);
      check(welcome, 'no welcome card on a first start');
      // Whoever cannot read this card finds the other language on it; without a name, it says what is missing.
      check((await shop.page.locator('.welcome .welcome-language').innerText()).trim() === (lang === 'en' ? '中文' : 'English'), 'the welcome does not offer the other language');
      await shop.page.locator('.welcome button.default').click();
      check((await shop.page.locator('.welcome').innerText()).includes(S.nameMissing), 'the welcome does not say that the name is missing');
      await shop.shot(join(out, 'firstrun-1-welcome.png'));
      await welcome.fill('Christopher');
      check(await welcome.inputValue() === 'Christopher', 'a name of eleven letters is cut');
      await welcome.fill(lang === 'en' ? 'Sam' : '小林');
      await shop.page.locator('.welcome button.default').click();
      await shop.page.waitForSelector('.welcome .env-rows');
      const rows = await shop.page.locator('.welcome .env-rows').innerText();
      check(rows.includes(S.claudeMissing.slice(0, 12)), 'Claude Code not reported missing');
      await shop.shot(join(out, 'firstrun-2-check.png'));
      await shop.page.locator('.welcome .actions button.default').last().click();
      await sleep(400);
      await shop.shot(join(out, 'firstrun-3-folder.png'));
      await shop.page.locator('.welcome .actions button.default').last().click();
      await sleep(1500);
      check(JSON.parse(readFileSync(join(home.data, 'settings.json'), 'utf8')).onboarded === true, 'not marked as welcomed');

      // The counter: nothing is ready, so the card offers the free trial.
      await shop.hotspot(shop.L.ui.access.hotspotCounter);
      await shop.page.waitForSelector('.notice-card .trial-offer button');
      await shop.page.locator('.notice-card .trial-offer button').click();
      // The word that this is a recording lies on none of the toolbar's buttons.
      await shop.page.waitForSelector('.replay-badge', { timeout: 15_000 });
      const covered = await shop.page.evaluate(() => {
        const b = document.querySelector('.replay-badge').getBoundingClientRect();
        return [...document.querySelectorAll('.toolbar button')].map((x) => x.getBoundingClientRect()).filter((r) => r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top).length;
      });
      check(covered === 0, `the replay badge covers ${covered} toolbar buttons`);
      const end = await shop.maybe('.trial-end', 240_000);
      check(end, 'the trial replay did not end with its card');
      await shop.shot(join(out, 'firstrun-4-trial-end.png'));
      await shop.page.locator('.trial-end button.default').click();
      await shop.page.waitForSelector('.notice-card .env-rows');

      // Claude Code is installed (the stand-in appears where the app looks): the row turns green by itself.
      mkdirSync(join(claudeAt, '..'), { recursive: true });
      if (windows) writeFileSync(claudeAt, `import ${JSON.stringify(pathToFileURL(FAKE_CLAUDE).href)};
`);
      else symlinkSync(FAKE_CLAUDE, claudeAt);
      await shop.page.waitForSelector('.notice-card .env-row.ok', { timeout: 15_000 });

      // The key, pasted in the app; the check with Anthropic is caught here and says yes.
      await shop.app.evaluate(({ net, safeStorage }) => {
        net.fetch = async () => new Response('{}', { status: 200 });
        // Test machines only: Linux without a keyring has nothing to encrypt with; Windows always has DPAPI.
        if (process.platform === 'linux') safeStorage.setUsePlainTextEncryption(true);
      });
      // A wrong key first: the message names the prefix, and no line break lands inside it.
      await shop.page.fill('.notice-card .key-form input', 'not-a-key');
      await shop.page.locator('.notice-card .key-form button').click();
      await shop.page.waitForFunction(() => /sk-ant-/.test(document.querySelector('.notice-card .key-status')?.textContent ?? ''));
      const prefixLines = await shop.page.evaluate(() => {
        const part = document.querySelector('.notice-card .key-status .key-text');
        return part ? part.getClientRects().length : 0;
      });
      check(prefixLines === 1, `the key prefix is not kept on one line: ${prefixLines}`);
      await shop.page.fill('.notice-card .key-form input', 'sk-ant-api03-simulated-1111111111111111111111111111111111111111');
      await shop.page.locator('.notice-card .key-form button').click();
      const ready = await shop.maybe('.notice-card button.default', 10_000);
      const keyText = await shop.page.locator('.notice-card').innerText();
      check(ready, `the shop did not get ready after the key: ${JSON.stringify(keyText.slice(0, 300))}`);
      check(existsSync(join(home.data, 'api-key.bin')), 'the key was not stored');
      await shop.shot(join(out, 'firstrun-5-ready.png'));
      await ready.click();

      await shop.page.waitForSelector('form.commission');
      await sleep(600);
      // With no old work and nothing kept yet, the slip does not offer to use them.
      check(await shop.page.locator('.commission :is(.material-old, .material-own, .kind-star):visible').count() === 0, 'a new shop is offered its old works');
      await shop.page.keyboard.press('Escape');
      check((await runOne(shop, { template: 'page', want: W[lang].page })).ok, 'the first commission did not finish');
      check(await shop.page.locator('.result-card .result-shelf').count() === 1, 'the first result does not mention the works shelf');
      await shop.shot(join(out, 'firstrun-6-first-result.png'));
      await shop.page.keyboard.press('Escape');
      await sleep(1200);
      // From the toolbar: a page is made in the workshop, where the view has followed it, and the shelf is at home (D3).
      await shop.page.locator(`.toolbar button.tool-btn[aria-label="${shop.L.ui.shelf.title}"]`).click();
      await shop.page.waitForSelector('.shelf-card li.work');
      check(await shop.page.locator('.shelf-card li.work').count() === 1, 'the first work is not on the shelf');
    } finally { await shop.close(); }
  },

  /** No key yet: the trial replay plays without spending anything. */
  async trial(lang, out) {
    const home = freshHome({ 'settings.json': onboarded(lang) });
    const shop = await launch({ lang, home, speed: SPEED, key: false });
    try {
      await sleep(1500);
      await shop.shot(join(out, 'no-key.png'));
    } finally { await shop.close(); }
  },
};

const results = [];
for (const lang of LANGS) {
  const out = join(OUT, lang);
  mkdirSync(out, { recursive: true });
  for (const [name, run] of Object.entries(SCENARIOS)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const t0 = Date.now();
    try {
      let timer;
      await Promise.race([run(lang, out), new Promise((_, no) => { timer = setTimeout(() => no(new Error('scenario took over 6 minutes')), 360_000); })]);
      clearTimeout(timer);
      results.push([lang, name, 'PASS', '']);
    } catch (err) {
      results.push([lang, name, 'FAIL', String(err?.message ?? err).slice(0, 2000)]);
    }
    const [, , status, why] = results.at(-1);
    console.log(`${status} ${lang} ${name} (${Math.round((Date.now() - t0) / 1000)}s) ${why}`);
  }
}
const failed = results.filter((r) => r[2] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
