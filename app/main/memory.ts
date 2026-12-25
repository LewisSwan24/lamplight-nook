import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { grownBy, workIcon, type GrowthId, madeOf } from '../shared/growth';
import { type BookId, withLoan, withReturn } from '../shared/books';
import { arrange, arrangedToday, readBouquet } from '../shared/bouquet';
import { placePiece, readOldMap } from '../shared/oldmap';
import { FISH_IDS, readCatches, recordCatch, type FishId } from '../shared/fishing';
import { CONSTELLATION_IDS, readStars, recordStars, type ConstellationId } from '../shared/stars';
import { giftDue, giftFlower, kindsOf, pressable, pressInto, readPressed } from '../shared/pressed';
import type { FlowerId } from '../shared/flowers';
import { readNights, withNight, type ClubAnswer } from '../shared/clubnights';
import { addPhoto, photoFile, readAlbum, type Photo } from '../shared/album';
import { readGuestbook, sign, type GuestbookEntry } from '../shared/guestbook';
import { yearReview, type YearReview } from '../shared/review';
import { readGifts, RECIPIENTS, sendGift, thankGift, type Recipient } from '../shared/gift';
import { BOOK_BUYERS, readBookSales, withBookSale, type BookBuyer } from '../shared/rivervisits';
import { giveCrusts, readCrusts, scatterCrust, type Crusts } from '../shared/ducks';
import { buyAt, readMarket, STALLS, type MarketBuy, type StallId } from '../shared/market';
import { readOrders, withMade, withTaken, type OrderRecord } from '../shared/orders';
import { BOOK_IDS } from '../shared/books';
import { withSale } from '../shared/flowers';
import { HOLIDAYS, holidayOn, type Holiday } from '../shared/holidays';
import { localDay } from '../shared/localday';
import { MAIN_FILES, shopOf } from '../shared/templates';
import type { Shop } from '../shared/dispatch';
import { emptyTown, type Gathered, TOWN_MOVE } from '../shared/town';
import { nextChapter, told } from '../shared/stories';
import { bonds, worksBy } from '../shared/crew';
import { RECALL_WORKS, recallOf } from '../shared/memories';
import { nextStaffChapter, toldStaff, type StaffTeller } from '../shared/staffstories';
import { LAMP_TELLERS, nextBandChapter, nextCinemaChapter, nextFerryChapter, nextLampChapter, nextYearChapter, toldBand, toldCinema, toldFerry, toldLamps, toldYear } from '../shared/mainstory';
import { hearConcert, readConcerts } from '../shared/bandstand';
import { roomGrown, streetGrown } from '../shared/towngrow';
import { forgetAside, putAside } from './aside';
import { addProjects, freeProjectId, projectIdFor, roundAgain, roundInfo } from './projects';
import { afterRound, briefOf, editedBrief } from './project-brief';
import type { CommissionMemo, DataDamage, GuestId, Memory, Project, ProjectBrief, Recall, RoundStat, ShopDays, ShopState } from '../shared/types';
import { PROJECT_CAP_CHOICES } from '../shared/types';

/** How many past commissions' choices go into the notes for Claude: every note is paid for on every commission. */
const RECENT_FOR_NOTES = 20;
const MAX_NOTES = 10;
/** Rounds of changes remembered per commission. */
const MAX_ASKS = 10;
/** Rounds kept per work for the ledger page; older ones drop off. */
const MAX_ROUNDS = 50;

const empty = (): Memory => ({ commissions: [], stuckNotes: [], projects: [] });

/** A commission entry the notebook can use; anything else in the file is left out when it is read. */
export const readable = (c: CommissionMemo | null | undefined): c is CommissionMemo => Boolean(c && typeof c.title === 'string' && c.choices && typeof c.choices === 'object');

/**
 * Adeng's notebook (tech 8): past commissions with the choices the user made, and the places where the
 * work got stuck. Only these summaries are kept, never the conversation. Stored as JSON in the app's
 * data folder. A file that cannot be read is put aside, never written over, and the copy made when the shop last
 * opened takes its place; `damage` says so, for the shop to tell the user.
 */
export class MemoryStore {
  private data: Memory;
  damage: DataDamage['notebook'] = null;

  constructor(private file: string) {
    this.data = this.open();
    // An older version that saved the notebook since the data step lost its projects (road-to-1.2.md B1).
    if (addProjects(this.data).length) this.save();
  }

  private get lastGood() {
    return join(dirname(this.file), 'memory.last-good.json');
  }

  private open(): Memory {
    const there = existsSync(this.file);
    if (!there && !existsSync(this.lastGood)) return empty();
    const good = there ? this.read(this.file) : null;
    if (good) {
      this.copyToLastGood();
      return good;
    }
    if (there) putAside(this.file);
    const copy = existsSync(this.lastGood) ? this.read(this.lastGood) : null;
    this.damage = !copy ? 'lost' : there ? 'restored' : 'missing';
    if (copy) copyFileSync(this.lastGood, this.file);
    return copy ?? empty();
  }

  /** Only a spare: a full disk or a locked file must not stop the shop opening, or spoil the copy already there. */
  private copyToLastGood() {
    const tmp = `${this.lastGood}.tmp`;
    try {
      copyFileSync(this.file, tmp);
      renameSync(tmp, this.lastGood);
    } catch {
      // Left behind if it cannot go either; the next opening writes over it.
      try { rmSync(tmp, { force: true }); } catch { /* held by something else */ }
    }
  }

  get(): Memory {
    return structuredClone(this.data);
  }

  /**
   * Write down a finished (or failed) commission and what got stuck along the way. Returns its entry. It starts a project
   * of its own, or joins `memo.project`; `usd` is what this round cost.
   */
  remember({ usd, ...memo }: Omit<CommissionMemo, 'id' | 'date'> & { usd?: number }, stuck: string[], now = new Date()): CommissionMemo {
    const date = localDay(now);
    // Ids are c<time>; two entries in the same millisecond still get different ones.
    let t = now.getTime();
    while (this.data.commissions.some((c) => c.id === `c${t}`)) t++;
    // Carrying on after a stop is still the same commission: what stopped is replaced, not listed twice, and what was
    // answered before the stop still counts.
    const stopped = (c: CommissionMemo) => memo.folder && c.folder === memo.folder && c.result === 'failed';
    const before = this.data.commissions.find(stopped);
    const rounds = [...(before?.rounds ?? []), ...(memo.rounds ?? [])].slice(-MAX_ROUNDS);
    const entry: CommissionMemo = { ...memo, choices: { ...before?.choices, ...memo.choices }, id: `c${t}`, date, ...(rounds.length ? { rounds } : {}) };
    this.data.commissions = this.data.commissions.filter((c) => !stopped(c));
    this.data.commissions.push(entry);
    const round = { commission: entry.id, date, ...roundInfo(memo.rounds?.at(-1), usd, memo.summary) };
    if (before) {
      // Still the round it stopped in, of the same project.
      const p = this.project(before.project!);
      p.commissions = p.commissions.map((id) => (id === before.id ? entry.id : id));
      for (const r of p.rounds) if (r.commission === before.id) r.commission = entry.id;
      const at = p.rounds.map((r) => r.commission).lastIndexOf(entry.id);
      p.rounds[at] = roundAgain(p.rounds[at], round);
      entry.project = p.id;
      this.rounded(p, memo.choices, memo.summary);
    } else if (memo.project) {
      const p = this.project(memo.project);
      p.commissions.push(entry.id);
      p.rounds.push({ n: p.rounds.length + 1, ...round });
      this.rounded(p, memo.choices, memo.summary);
    } else {
      const taken = new Set([...this.data.projects.map((p) => p.id), ...this.data.commissions.flatMap((c) => (c.project ? [c.project] : []))]);
      entry.project = freeProjectId(projectIdFor(entry.id), taken);
      this.data.projects.push({
        id: entry.project, title: entry.title, folder: entry.folder, ...(entry.form?.inPlace ? { lent: true } : {}), created: date,
        commissions: [entry.id], rounds: [{ n: 1, ...round }],
      });
    }
    // The talk with Adeng the slip came out of goes on the project, once.
    const talk = memo.form?.consult;
    const joined = this.project(entry.project!);
    if (talk && !joined.consults?.includes(talk)) joined.consults = [...(joined.consults ?? []), talk];
    this.note(memo.title, stuck, date);
    this.save();
    return structuredClone(entry);
  }

  private project(id: string): Project {
    return this.data.projects.find((p) => p.id === id)!;
  }

  /**
   * A round of a project ended. A brief the user changed or forgot is the notebook's to keep up from now on: what was
   * answered joins it and the summary says where the round left off. Until then the brief is read from the notebook.
   */
  private rounded(p: Project, choices: Record<string, string>, summary: string | undefined) {
    if (p.brief) p.brief = afterRound(p.brief, choices, summary);
  }

  /** What the staff remember about a project (B3); undefined for a project there isn't. */
  projectBrief(id: string): ProjectBrief | undefined {
    const p = this.data.projects.find((x) => x.id === id);
    return p && structuredClone(briefOf(p, this.data.commissions));
  }

  /** The user changed what the staff remember: kept as they wrote it, made to fit. False for a project there isn't, or not a brief. */
  editBrief(id: string, edit: unknown, now = new Date()): boolean {
    const p = this.data.projects.find((x) => x.id === id);
    const brief = p && editedBrief(edit, localDay(now));
    if (!p || !brief) return false;
    p.brief = { ...brief, ...(p.brief?.forgotAt ? { forgotAt: p.brief.forgotAt } : {}) };
    this.save();
    return true;
  }

  /**
   * "Forget this project": an empty brief, the changes asked for so far left out of the next prompts, and no session of
   * its commissions picked up again, since the staff's session remembers all of it too.
   */
  forgetProject(id: string, now = new Date()): boolean {
    const p = this.data.projects.find((x) => x.id === id);
    if (!p) return false;
    p.brief = { purpose: '', prefs: [], edited: localDay(now), forgotAt: p.rounds.length };
    for (const c of this.data.commissions) if (p.commissions.includes(c.id)) delete c.sessionId;
    this.save();
    return true;
  }

  /**
   * Another round of changes to a commission already in the notebook: it moves to the top as the latest
   * work, keeps its first choices unless answered again, and remembers what was asked. Its project gets one more round on
   * the timeline; `usd` is what the round cost. Null if it is gone.
   */
  revise(id: string, ask: string, update: Pick<CommissionMemo, 'result' | 'choices'> & Partial<Pick<CommissionMemo, 'costUsd' | 'sessionId' | 'summary' | 'main' | 'touched'>> & { round?: RoundStat; usd?: number }, stuck: string[], now = new Date(), fresh = false): CommissionMemo | null {
    const at = this.data.commissions.findIndex((c) => c.id === id);
    if (at < 0) return null;
    const date = localDay(now);
    const [old] = this.data.commissions.splice(at, 1);
    const entry: CommissionMemo = {
      ...old,
      date,
      // A round that did not finish leaves the earlier work in place: it still counts as done.
      result: old.result === 'done' ? 'done' : update.result,
      choices: { ...old.choices, ...update.choices },
      costUsd: update.costUsd ?? old.costUsd,
      sessionId: update.sessionId ?? old.sessionId,
      summary: update.summary ?? old.summary,
      main: update.main ?? old.main,
      // Trying the same round again (after a network failure, say) is still one round; a scheduled one (`fresh`) never is.
      asks: (!fresh && old.asks?.at(-1)?.ask === ask ? old.asks : [...(old.asks ?? []), { ask, date }]).slice(-MAX_ASKS),
    };
    if (update.round) entry.rounds = [...(old.rounds ?? []), update.round].slice(-MAX_ROUNDS);
    // Every round's files belong to the work, whatever the folder still says about the earlier ones.
    if (update.touched) entry.touched = [...new Set([...(old.touched ?? []), ...update.touched])].sort();
    this.data.commissions.push(entry);
    const p = this.project(entry.project!);
    const round = { commission: id, date, ask, ...roundInfo(update.round, update.usd, update.summary) };
    const last = p.rounds.at(-1);
    // Trying the same round again, as with the asks above.
    if (!fresh && last?.commission === id && last.ask === ask) p.rounds[p.rounds.length - 1] = roundAgain(last, round);
    else p.rounds.push({ n: p.rounds.length + 1, ...round });
    this.rounded(p, update.choices, update.summary);
    this.note(entry.title, stuck, date);
    this.save();
    return structuredClone(entry);
  }

  /**
   * A new commission finished together: the shop counts it, and gathers whatever that count brings
   * (shared/growth.ts). Returns what is new in the home shop, usually nothing.
   * Since 1.4 the town grows too (road-to-1.4.md D5): a shop along the street counts its own work as well, and the day
   * each street piece and each piece in that shop came is written down. Pieces already due before this one, as in a
   * shop from before 1.4, are written down on this day too. A shop whose upgrade has not gone through has no town yet.
   */
  finished(now = new Date(), at: Shop = 'home'): GrowthId[] {
    const shop = this.shop();
    shop.done++;
    const date = localDay(now);
    const have = new Set(shop.grown.map((g) => g.id));
    const works = this.data.commissions.filter((c) => c.result === 'done').map((c) => ({ icon: workIcon(c.form) }));
    const fresh = grownBy(shop.done, madeOf(works)).filter((id) => !have.has(id));
    shop.grown.push(...fresh.map((id) => ({ id, date })));
    const town = shop.town;
    if (town) {
      const gather = (list: Gathered[], ids: string[]) => list.push(...ids.filter((id) => !list.some((g) => g.id === id)).map((id) => ({ id, date })));
      gather(town.street, streetGrown(shop.done));
      if (at !== 'home') {
        const own = (town.shops[at] ??= { done: 0, grown: [] });
        own.done++;
        gather(own.grown, roomGrown(at, own.done, madeOf(works)));
      }
    }
    this.data.shop = shop;
    this.save();
    return fresh;
  }

  /** A neighbour has come to the shop: only the first time is written down. */
  markMet(id: GuestId, now = new Date()) {
    const shop = this.shop();
    if (shop.met?.some((m) => m.id === id)) return;
    shop.met = [...(shop.met ?? []), { id, date: localDay(now) }];
    this.data.shop = shop;
    this.save();
  }

  /** A one-off story has been told. */
  markTold(id: string) {
    const shop = this.shop();
    if (shop.told.includes(id)) return;
    shop.told.push(id);
    this.data.shop = shop;
    this.save();
  }

  /**
   * A neighbour has told the chapter they had waiting (road-to-1.4.md D4): the day is written down. Returns the chapter,
   * or null when they had none today, so a chapter is never told twice and none is skipped.
   */
  tellStory(who: GuestId, now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const chapter = nextChapter(who, shop.town.stories, shop.done, today);
    if (chapter === null) return null;
    shop.town.stories = told(shop.town.stories, who, shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /**
   * A member of staff has told the chapter of their own story they had waiting (plan-1.9.md I1): the day is written
   * down. Returns the chapter, or null when they had none today.
   */
  tellStaffStory(who: StaffTeller, now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const by = worksBy(this.data.commissions);
    const chapter = nextStaffChapter(who, shop.town.staff ?? {}, by, today);
    if (chapter === null) return null;
    shop.town.staff = toldStaff(shop.town.staff ?? {}, who, by, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /**
   * The year's story moved on a chapter (plan-2.0.md J7): the day and the works done are written down. Returns the
   * chapter, or null when none was waiting today.
   */
  tellYear(now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const chapter = nextYearChapter(shop.town.year ?? [], shop.done, today);
    if (chapter === null) return null;
    shop.town.year = toldYear(shop.town.year ?? [], shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /** You lit the twelve lamps this evening (plan-2.1.md K250): how many evenings now, or null when they were lit already or are not all up. */
  litLamps(now = new Date()): number | null {
    const shop = this.shop();
    const day = localDay(now);
    if ((shop.town?.path?.length ?? 0) < LAMP_TELLERS.length || shop.town!.lit?.day === day) return null;
    const n = (shop.town!.lit?.n ?? 0) + 1;
    shop.town!.lit = { n, day };
    this.data.shop = shop;
    this.save();
    return n;
  }

  /** The third year's story moved on a chapter (plan-2.1.md K243), written down the same way. */
  tellLamps(now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const [band, path] = [shop.town.band ?? [], shop.town.path ?? []];
    const chapter = nextLampChapter(band, path, shop.done, today);
    if (chapter === null) return null;
    shop.town.path = toldLamps(band, path, shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /** The fourth year's story moved on a chapter (plan-2.1.md K284), written down the same way. */
  tellFerry(now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const [path, ferry] = [shop.town.path ?? [], shop.town.ferry ?? []];
    const chapter = nextFerryChapter(path, ferry, shop.done, today);
    if (chapter === null) return null;
    shop.town.ferry = toldFerry(path, ferry, shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /** The fifth year's story moved on a chapter (plan-2.1.md K376), written down the same way. */
  tellCinema(now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const [ferry, cinema] = [shop.town.ferry ?? [], shop.town.cinema ?? []];
    const chapter = nextCinemaChapter(ferry, cinema, shop.done, today);
    if (chapter === null) return null;
    shop.town.cinema = toldCinema(ferry, cinema, shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /** The second year's story moved on a chapter (plan-2.1.md K6), written down the same way. */
  tellBand(now = new Date()): number | null {
    const shop = this.shop();
    if (!shop.town) return null;
    const today = localDay(now);
    const [year, band] = [shop.town.year ?? [], shop.town.band ?? []];
    const chapter = nextBandChapter(year, band, shop.done, today);
    if (chapter === null) return null;
    shop.town.band = toldBand(year, band, shop.done, today);
    this.data.shop = shop;
    this.save();
    return chapter;
  }

  /** A concert by the river sat through (plan-2.1.md K6), once a day. False, and nothing written, when it is there already. */
  hearConcert(tune: string, now = new Date()): boolean {
    const shop = this.shop();
    const list = shop.town ? hearConcert(readConcerts(shop.town.concerts), tune, localDay(now)) : null;
    if (!list || !shop.town) return false;
    shop.town.concerts = list;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** A neighbour bought the flowers in vase `slot` of the flower shop's stand (plan-2.0.md J12). */
  sellFlower(slot: number, who: GuestId, now = new Date()): void {
    const shop = this.shop();
    if (!shop.town) return;
    shop.town.flowers = withSale(shop.town.flowers ?? [], { day: localDay(now), slot, who });
    this.data.shop = shop;
    this.save();
  }

  /** A book from the bookshop taken home (plan-2.0.md J13); none while another is still out. */
  borrowBook(book: BookId, now = new Date()): void {
    const shop = this.shop();
    if (!shop.town) return;
    shop.town.loans = [...withLoan(shop.town.loans ?? [], book, localDay(now))];
    this.data.shop = shop;
    this.save();
  }

  /**
   * A bouquet made up at the flower shop and taken home (plan-2.0.md J28): from what is on the stand today, one a day.
   * False, and nothing written, when it cannot be made or today's is already made.
   */
  arrangeBouquet(flowers: readonly string[], vase: string, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town) return false;
    const day = localDay(now);
    if (arrangedToday(readBouquet(shop.town.bouquet), day)) return false;
    const made = arrange(day, shop.town.flowers ?? [], flowers, vase);
    if (!made) return false;
    shop.town.bouquet = made;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** A bouquet made up at the flower shop and sent to a neighbour (plan-2.0.md J32). False, and nothing written, if it cannot go. */
  sendBouquet(flowers: readonly string[], vase: string, to: string, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town) return false;
    const gifts = sendGift(readGifts(shop.town.gifts), { day: localDay(now), sales: shop.town.flowers ?? [], flowers, vase, to, sent: now.getTime() });
    if (!gifts) return false;
    shop.town.gifts = gifts;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** A neighbour came into the bookshop and bought `book`, or only looked (null) (plan-2.0.md J33). False if unknown. */
  sellBook(who: string, book: string | null, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town || !BOOK_BUYERS.includes(who as BookBuyer) || (book !== null && !BOOK_IDS.includes(book))) return false;
    shop.town.bookSales = withBookSale(readBookSales(shop.town.bookSales), { day: localDay(now), who: who as BookBuyer, book });
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** A neighbour has said thank you for the bouquet on their counter (J32). False if there is none from you. */
  thankGift(to: string): boolean {
    const shop = this.shop();
    const gifts = readGifts(shop.town?.gifts);
    if (!shop.town || !RECIPIENTS.includes(to as Recipient) || !gifts.some((g) => g.to === to)) return false;
    shop.town.gifts = thankGift(gifts, to as Recipient);
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** A festival order made up at the flower shop (plan-2.0.md J38). False if there is none of theirs today or it is made. */
  makeOrder(who: string, now = new Date()): boolean {
    return this.changeOrders((recs, day) => withMade(recs, day, who as GuestId), now);
  }

  /** A neighbour has collected their festival order (J38). False if nothing of theirs is due today. */
  takeOrder(who: string, now = new Date()): boolean {
    return this.changeOrders((recs, day) => withTaken(recs, day, who as GuestId), now);
  }

  private changeOrders(change: (recs: OrderRecord[], day: string) => OrderRecord[] | null, now: Date): boolean {
    const shop = this.shop();
    const next = shop.town ? change(readOrders(shop.town.orders), localDay(now)) : null;
    if (!next || !shop.town) return false;
    shop.town.orders = next;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** Auntie Olive's bag of crusts for the ducks (plan-2.0.md J35): today's, full; null if given today already. */
  takeCrusts(now = new Date()): Crusts | null {
    const shop = this.shop();
    const bag = shop.town ? giveCrusts(readCrusts(shop.town.crusts), localDay(now)) : null;
    if (!bag || !shop.town) return null;
    shop.town.crusts = bag;
    this.data.shop = shop;
    this.save();
    return bag;
  }

  /**
   * One thing taken home from the night market (plan-2.0.md J19) on `day` by the shop's clock, which the tower keeps:
   * the list, or null if one was taken this festival.
   */
  buyAtMarket(stall: string, holiday: string, day: string): MarketBuy[] | null {
    const shop = this.shop();
    if (!shop.town || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !(STALLS as readonly string[]).includes(stall) || !(HOLIDAYS as readonly string[]).includes(holiday)) return null;
    const list = buyAt(readMarket(shop.town.market), stall as StallId, holiday as Holiday, day);
    if (!list) return null;
    shop.town.market = list;
    this.data.shop = shop;
    this.save();
    return list;
  }

  /**
   * A picture of the street for the town's record (plan-2.0.md J23), as base64 PNG: written into the album folder beside
   * the save, and listed. Null if it is not sound or that thing has one already.
   */
  savePhoto(photo: Photo, png: string): Photo[] | null {
    const shop = this.shop();
    const album = shop.town ? addPhoto(readAlbum(shop.town.album), photo) : null;
    if (!album || !shop.town || !/^[A-Za-z0-9+/=]+$/.test(png)) return null;
    const dir = join(dirname(this.file), 'album');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, photoFile(album.at(-1)!)), Buffer.from(png, 'base64'));
    shop.town.album = album;
    this.data.shop = shop;
    this.save();
    return album;
  }

  /**
   * A neighbour writes their line in the guestbook on the counter (plan-2.0.md J47): in a festival's days its line
   * first. The line written, or null, and nothing written, if they have written today or are not a neighbour.
   */
  signGuestbook(who: string, now = new Date()): GuestbookEntry | null {
    const shop = this.shop();
    const book = shop.town ? sign(readGuestbook(shop.town.guestbook), who as GuestId, localDay(now), holidayOn(now)) : null;
    if (!book || !shop.town) return null;
    shop.town.guestbook = book;
    this.data.shop = shop;
    this.save();
    return book.at(-1)!;
  }

  /** The year's review (plan-2.0.md J24): null until the year's story is told. */
  yearReview(): YearReview | null {
    const town = this.shop().town;
    return town?.year ? yearReview(this.data.commissions, town.year, readAlbum(town.album)) : null;
  }

  /** A picture from the album folder as a data URL to show, or null if there is no such picture. */
  readPhoto(file: string): string | null {
    if (!/^[A-Za-z0-9_-]+\.png$/.test(file)) return null;
    const path = join(dirname(this.file), 'album', file);
    return existsSync(path) ? `data:image/png;base64,${readFileSync(path).toString('base64')}` : null;
  }

  /** A handful of crusts scattered on the river (J35): how many are left, or null if there were none today. */
  scatterCrust(now = new Date()): number | null {
    const shop = this.shop();
    const bag = shop.town ? scatterCrust(readCrusts(shop.town.crusts), localDay(now)) : null;
    if (!bag || !shop.town) return null;
    shop.town.crusts = bag;
    this.data.shop = shop;
    this.save();
    return bag.left;
  }

  /**
   * The bunch at home pressed (plan-2.0.md J40): once every stem has wilted, one of each kind goes into the record and the
   * bunch leaves the table. The kinds pressed, or null, and nothing written, when there is no wilted bunch to press.
   */
  pressBouquet(now = new Date()): FlowerId[] | null {
    const shop = this.shop();
    const day = localDay(now);
    const b = readBouquet(shop.town?.bouquet);
    if (!shop.town || !pressable(b, day)) return null;
    const kinds = kindsOf(b);
    shop.town.pressed = pressInto(readPressed(shop.town.pressed), kinds, day);
    delete shop.town.bouquet;
    this.data.shop = shop;
    this.save();
    return kinds;
  }

  /** An evening at the book club, sat on its empty stool (plan-2.0.md J42). False, and nothing written, if not today. */
  sitClub(answer: string, book: string | null, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town) return false;
    const log = withNight(readNights(shop.town.clubNights), { day: localDay(now), book: typeof book === 'string' ? book.slice(0, 200) : null, answer: answer as ClubAnswer });
    if (!log) return false;
    shop.town.clubNights = log;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** Fern presses a wilting stem from her stand for you (J40), once a week at most: its kind, or null if not today. */
  fernPress(now = new Date()): FlowerId | null {
    const shop = this.shop();
    const day = localDay(now);
    if (!shop.town || !giftDue(shop.town.pressedGift, day)) return null;
    const flower = giftFlower(day, shop.town.flowers ?? []);
    if (!flower) return null;
    shop.town.pressed = pressInto(readPressed(shop.town.pressed), [flower], day);
    shop.town.pressedGift = day;
    this.data.shop = shop;
    this.save();
    return flower;
  }

  /** A fish caught off the dock (plan-2.0.md J31): written down, and whether it was the first of its kind. */
  /** A constellation found through the belfry's telescope (plan-2.0.md J46): true if it is the first time, and written. */
  spotStars(id: string, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town || !CONSTELLATION_IDS.includes(id as ConstellationId)) return false;
    const { log, first } = recordStars(readStars(shop.town.stars), id as ConstellationId, localDay(now));
    if (!first) return false;
    shop.town.stars = log;
    this.data.shop = shop;
    this.save();
    return true;
  }

  catchFish(fish: string, now = new Date()): 'first' | 'more' | null {
    const shop = this.shop();
    if (!shop.town || !FISH_IDS.includes(fish as FishId)) return null;
    const { log, first } = recordCatch(readCatches(shop.town.fish), fish as FishId, localDay(now));
    shop.town.fish = log;
    this.data.shop = shop;
    this.save();
    return first ? 'first' : 'more';
  }

  /** A piece of Uncle Page's old map put in its place (plan-2.0.md J29). False, and nothing written, if it is in already. */
  placeMapPiece(piece: number, now = new Date()): boolean {
    const shop = this.shop();
    if (!shop.town) return false;
    const map = placePiece(readOldMap(shop.town.oldmap), piece, localDay(now));
    if (!map) return false;
    shop.town.oldmap = map;
    this.data.shop = shop;
    this.save();
    return true;
  }

  /** Uncle Page has taken the borrowed book back (plan-2.0.md J13). */
  returnBook(now = new Date()): void {
    const shop = this.shop();
    if (!shop.town) return;
    shop.town.loans = withReturn(shop.town.loans ?? [], localDay(now));
    this.data.shop = shop;
    this.save();
  }

  /** The shop is open on a festival (plan-2.0.md J8): the first day of each is kept for the town's record. */
  noteHoliday(now = new Date()): void {
    const shop = this.shop();
    const id = holidayOn(now);
    if (!id || !shop.town || shop.town.holidays?.some((h) => h.id === id)) return;
    shop.town.holidays = [...(shop.town.holidays ?? []), { id, date: localDay(now) }];
    this.data.shop = shop;
    this.save();
  }

  /** The latest finished works, by title and day only, for Adeng to know when talking an order over (plan-1.9.md I5). */
  recentWorks(n = RECALL_WORKS): { title: string; date: string }[] {
    return this.data.commissions.filter((c) => c.result === 'done').slice(-n).reverse().map((c) => ({ title: c.title, date: c.date }));
  }

  /** The shop's days and the works shelf: finished commissions, latest first. `today` by the shop's clock, for the stories. */
  shopState(now = new Date()): ShopState {
    const works = [...this.data.commissions].reverse().filter((c) => c.result === 'done').map((c) => ({
      id: c.id, title: c.title, date: c.date, icon: workIcon(c.form), rounds: c.asks?.length ?? 0, hasMain: Boolean(c.main),
      page: Boolean(c.main && MAIN_FILES.page(c.main)), want: c.form?.want, project: c.project!,
      shop: shopOf(c.form?.demo ? undefined : c.form?.template), template: c.form?.demo ? undefined : c.form?.template,
    }));
    return { ...structuredClone(this.shop()), works, today: localDay(now), crew: worksBy(this.data.commissions), bonds: bonds(this.data.commissions), recall: recallOf(this.data.commissions) };
  }

  /** A shop opened since 1.4 starts in the town, with no move to show (road-to-1.4.md D7). */
  private shop(): ShopDays {
    return this.data.shop ?? { done: 0, grown: [], told: [TOWN_MOVE], town: emptyTown() };
  }

  /**
   * A work's folder was moved, and the user pointed to where it is now. It may have landed among other things, and only
   * its main file was checked, so all that is there now counts as the user's: nothing later clears it away. The staff's
   * session stays behind, because it belongs to the old folder; they pick up from the summary instead.
   */
  relink(id: string, folder: string) {
    const memo = this.data.commissions.find((c) => c.id === id)!;
    memo.folder = folder;
    this.project(memo.project!).folder = folder;
    // The work itself is the shop's to change; the rest of what is there may be the user's.
    memo.preexisting = readdirSync(folder).filter((name) => name !== memo.main).map((name) => join(folder, name));
    delete memo.sessionId;
    this.save();
  }

  /**
   * A work in a lent folder was undone: the user's files are theirs again and what it made is gone. Only what could not
   * be put back (`left`) is still the work's, to take away.
   */
  undone(id: string, left: string[]) {
    this.data.commissions.find((c) => c.id === id)!.touched = left;
    this.save();
  }

  /** The user kept or dropped a repair's branch (plan-1.8.md H9). */
  repairDecided(id: string, state: 'kept' | 'dropped') {
    this.data.commissions.find((c) => c.id === id)!.repair!.state = state;
    this.save();
  }

  find(id: string): CommissionMemo | undefined {
    const c = this.data.commissions.find((m) => m.id === id);
    return c && structuredClone(c);
  }

  /** The most recent commission, for "change it a bit" on the card that just came back. */
  latest(): CommissionMemo | undefined {
    const c = this.data.commissions.at(-1);
    return c && structuredClone(c);
  }

  private note(title: string, stuck: string[], date: string) {
    for (const note of new Set(stuck)) {
      // The same pit again on the same commission: keep one note, dated the latest time.
      this.data.stuckNotes = this.data.stuckNotes.filter((n) => !(n.commission === title && n.note === note));
      this.data.stuckNotes.push({ commission: title, note, date });
    }
    this.data.stuckNotes = this.data.stuckNotes.slice(-MAX_NOTES);
  }

  /**
   * Forget everything (the notebook's "clear" button), including the copies kept aside when the data
   * folder was upgraded (backup/<date>-v<n>/memory.json, see migrate.ts).
   */
  /** Months and projects whose cap Adeng has now said is nearly reached (B8). */
  budgetSaid(keys: string[]) {
    const said = this.data.budgetSaid ?? [];
    this.data.budgetSaid = [...said, ...keys.filter((k) => !said.includes(k))];
    this.save();
  }

  /** The most a project may cost in all: one of the choices, 0 for no cap. False for a project or amount there isn't. */
  setProjectCap(id: string, usd: number): boolean {
    const p = this.data.projects.find((x) => x.id === id);
    if (!p || !(PROJECT_CAP_CHOICES as readonly number[]).includes(usd)) return false;
    if (usd) p.capUsd = usd;
    else delete p.capUsd;
    this.save();
    return true;
  }

  /** These rounds of a project have a version kept now (B2). */
  versionKept(id: string, rounds: number[]) {
    for (const r of this.project(id).rounds) if (rounds.includes(r.n)) r.version = String(r.n);
    this.save();
  }

  /**
   * The project went back to the version of round `from`: one more round on its timeline, under its latest commission.
   * Returns the new round's number.
   */
  reverted(id: string, from: number, now = new Date()): number {
    const p = this.project(id);
    const n = p.rounds.length + 1;
    p.rounds.push({ n, commission: p.commissions.at(-1)!, date: localDay(now), restoredFrom: from });
    this.save();
    return n;
  }

  /**
   * A new project branched off round `round` of another (B2), in its own folder: one commission, done, as the round left
   * the work, which goes on from there with nothing of the old one's session, rounds or spending. Returns the commission.
   */
  forked(source: CommissionMemo, from: { project: string; round: number }, title: string, folder: string, preexisting: string[], summary: string | undefined, now = new Date()): CommissionMemo {
    const date = localDay(now);
    let t = now.getTime();
    while (this.data.commissions.some((c) => c.id === `c${t}`)) t++;
    const taken = new Set([...this.data.projects.map((p) => p.id), ...this.data.commissions.flatMap((c) => (c.project ? [c.project] : []))]);
    const project = freeProjectId(projectIdFor(`c${t}`), taken);
    const { consult: _, ...form } = source.form ?? { want: source.title };
    const entry: CommissionMemo = {
      id: `c${t}`, title, date, result: 'done', choices: { ...source.choices }, folder, form, preexisting, project,
      ...(summary ? { summary } : {}), ...(source.main ? { main: source.main } : {}),
    };
    this.data.commissions.push(entry);
    this.data.projects.push({ id: project, title, folder, created: date, commissions: [entry.id], rounds: [{ n: 1, commission: entry.id, date, ...(summary ? { summary } : {}) }], from });
    this.save();
    return structuredClone(entry);
  }

  /** Put a project away on the board, or take it out again. */
  archive(id: string, on: boolean): boolean {
    const p = this.data.projects.find((x) => x.id === id);
    if (!p) return false;
    if (on) p.archived = true;
    else delete p.archived;
    this.save();
    return true;
  }

  /** Forget how the rounds went (the ledger page), keeping every work. */
  clearStats() {
    for (const c of this.data.commissions) delete c.rounds;
    this.save();
  }

  clear() {
    this.data = empty();
    rmSync(this.file, { force: true });
    rmSync(`${this.file}.tmp`, { force: true });
    rmSync(this.lastGood, { force: true });
    forgetAside(this.file);
    const backups = join(dirname(this.file), 'backup');
    if (!existsSync(backups)) return;
    // A copy of an unfinished commission says what it was about as well.
    for (const dir of readdirSync(backups)) for (const name of [basename(this.file), 'pending.json', 'pending']) rmSync(join(backups, dir, name), { recursive: true, force: true });
  }

  /**
   * What Adeng may bring up when a commission starts: the last choice the user made, and a place
   * that got stuck before on a commission with the same title.
   */
  recallForCommission(title: string): Recall {
    const flags: string[] = [];
    const vars: Record<string, string> = {};
    const lastChoice = [...this.data.commissions].reverse().map((c) => Object.values(c.choices).at(-1)).find(Boolean);
    if (lastChoice) {
      flags.push('has_memory');
      vars.lastChoice = lastChoice;
    }
    const note = [...this.data.stuckNotes].reverse().find((n) => n.commission === title);
    if (note) {
      flags.push('has_stuck_note');
      vars.stuckNote = note.note;
    }
    return { flags, vars };
  }

  /**
   * What Adeng may say as a round of changes starts: which work it is, and what was asked last time
   * (shortened to fit a bubble).
   */
  recallForRevision(id: string, shorten: (s: string) => string = (x) => x): Recall {
    const c = this.data.commissions.find((m) => m.id === id);
    if (!c) return { flags: [], vars: {} };
    const last = c.asks?.at(-1)?.ask;
    return last ? { flags: ['revise', 'revise_again'], vars: { lastAsk: shorten(last) } } : { flags: ['revise'], vars: {} };
  }

  /**
   * What Adeng may bring up when the app opens: the last commission, once. Asking marks it as
   * mentioned, so reopening the app doesn't bring the same one up again.
   */
  recallOnOpen(): Recall {
    const last = this.data.commissions.at(-1);
    if (!last || last.result !== 'done' || this.data.greeted === last.id) return { flags: [], vars: {} };
    this.data.greeted = last.id;
    this.save();
    return { flags: ['has_memory'], vars: { lastCommission: last.title } };
  }

  /**
   * Notes for the agent's prompt (English, like the rest of the prompt; user text quoted as is). A round inside a project
   * has the project's own preferences in its background (B3), so the questions answered on other work stay out.
   */
  promptNotes(title: string, inProject = false): string {
    const lines: string[] = [];
    const choices = new Map<string, string>();
    for (const c of inProject ? [] : this.data.commissions.slice(-RECENT_FOR_NOTES)) for (const [q, a] of Object.entries(c.choices)) choices.set(q, a);
    for (const [q, a] of choices) lines.push(`- Asked "${q}" before, the user chose "${a}".`);
    for (const n of this.data.stuckNotes.filter((s) => s.commission === title)) lines.push(`- On this commission before, "${n.note}" failed at first.`);
    return lines.length ? `Notes from earlier commissions with this user (summaries only):\n${lines.join('\n')}` : '';
  }

  private read(file: string): Memory | null {
    try {
      const m = JSON.parse(readFileSync(file, 'utf8')) as Partial<Memory>;
      if (!Array.isArray(m.commissions)) return null;
      return {
        commissions: m.commissions.filter(readable),
        // Kept whole, so what a later version wrote in them survives this one saving the notebook.
        projects: Array.isArray(m.projects) ? m.projects.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.commissions) && Array.isArray(p.rounds)) : [],
        stuckNotes: Array.isArray(m.stuckNotes) ? m.stuckNotes.filter((n) => n && typeof n.note === 'string' && typeof n.commission === 'string') : [],
        greeted: typeof m.greeted === 'string' ? m.greeted : undefined,
        budgetSaid: Array.isArray(m.budgetSaid) ? m.budgetSaid.filter((k) => typeof k === 'string') : undefined,
        shop: m.shop && typeof m.shop.done === 'number'
          ? { done: m.shop.done, grown: Array.isArray(m.shop.grown) ? m.shop.grown : [], told: Array.isArray(m.shop.told) ? m.shop.told : [], met: Array.isArray(m.shop.met) ? m.shop.met : undefined, town: m.shop.town }
          : undefined,
      };
    } catch {
      return null;
    }
  }

  private save() {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.data, null, 2));
    renameSync(`${this.file}.tmp`, this.file);
  }
}

/**
 * Collects what to remember while a commission runs: a step that failed and then went through later
 * is a place where the work got stuck. Fed the normalized events of one run.
 */
export class StuckTracker {
  private failed = new Set<string>();
  private notes: string[] = [];

  see(e: { kind: string; tool?: string; target?: string }) {
    if (!e.tool || !e.target) return;
    const key = `${e.tool}|${e.target}`;
    if (e.kind === 'tool_fail') this.failed.add(key);
    else if (e.kind === 'tool_ok' && this.failed.delete(key)) this.notes.push(e.target);
  }

  /** Steps that failed and then worked. */
  get stuck(): string[] {
    return [...this.notes];
  }

  /** Steps that failed and never worked (where a failed commission got stuck). */
  get unresolved(): string[] {
    return [...this.failed].map((k) => k.slice(k.indexOf('|') + 1));
  }
}
