import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { NetworkInterfaceInfo } from 'node:os';
import nacl from 'tweetnacl';
import { intoPlace } from './into-place';
import { FROM_AFAR, type TemplateId } from '../shared/templates';
import type { DecisionRequest, LanRole, LanSees, ShareFormat } from '../shared/types';
import type { FamilyPills, PillTap } from '../shared/familypills';
import type { Pickups } from '../shared/pickups';
import { farView, type FarEvent, type FarView } from '../shared/farview';
import { lanPage } from './lan-page';
import type { Part } from '../shared/gauges';
import { urgent, type Help } from '../shared/urgent';

/**
 * The shop on the home network (docs/plan-1.5.md E1). Off until the user switches it on; then a small HTTP server on each
 * of this computer's home-network addresses, for devices paired with a QR code. Each device has its own 32-byte key, which
 * only travels in the QR code's #fragment; every message either way is sealed with it (tweetnacl secretbox), because a
 * browser gives no crypto.subtle to a page on http://192.168.x.x. A message carries a counter that only goes up, so none
 * can be played again. The Host header must be one of our own addresses, so no other web page can reach in through the
 * browser. Five wrong pairing tries close pairing for a minute. A QR code pairs once, within ten minutes, and the device
 * gets a fresh key of its own as it pairs (E7).
 */

/** What the shop tells paired devices: a slice of each event the window gets, never paths or the raw stream. */
export type LanEvent = FarEvent & { agent: string };
/**
 * What a paired device may do (E5): watch only, answer requests too, or hand in commissions as well. The server holds a
 * device to it; the page only follows. A device paired before roles came is one that answers, as every one was then.
 */
export const LAN_ROLES: readonly LanRole[] = ['watch', 'approve', 'commission'];
/** What a person may spend in a calendar month, in US dollars (0: no cap of their own). */
export const PERSON_CAP_CHOICES = [0, 1, 2, 5, 10] as const;
export const LAN_SEES: readonly LanSees[] = ['none', 'own', 'all'];
export type LanNote = { id: string; text: string; due?: string; at?: string };
/** What is on today, and the habits of the day (plan-2.1.md K335). */
export type LanToday = { /** Today's medicines of the one whose phone it is (D39). */ pills: FamilyPills | null; /** Who comes for what (D37). */ pickups: Pickups; /** What is written for the day's meals (K429). */ meals: string[]; plan: { n: number; at: string; to: string; text: string; done: boolean }[]; habits: { id: string; name: string; done: boolean }[]; /** What is to be bought (K364). */ buy: { id: string; text: string; done: boolean }[]; /** The rest of the day's sheet (plan-2.1.md K402): what the day holds, chores, water and numbers. */ dated: string[]; chores: { id: string; name: string; done: boolean }[]; water: { n: number; goal: number } | null; gauges: { id: string; part?: Part; name: string; unit: string; two: boolean; v?: number; w?: number }[]; /** Homework and the school bag, by the day (D33). */ school: { title: string; list: { id: string; name: string; done: boolean }[] }[] };
export const NO_DAY: LanToday = { meals: [], plan: [], habits: [], buy: [], dated: [], chores: [], water: null, gauges: [], school: [], pickups: [], pills: null };
export type LanTick = PillTap | { /** Handed over (D37). */ pickup: string } | { habit: string; done: boolean } | { plan: number; done: boolean } | { buy: string; done: boolean } | { chore: string; done: boolean } | { school: string; done: boolean } | { glasses: number } | { gauge: string; /** Morning or evening (D44); without it, a page left open since before, and the clock says. */ part?: Part; v: number; w?: number };
export type LanDevice = { /** Whether it may see and tick the notes on the board (plan-2.1.md K312). */ notes?: boolean; /** The numbers of the day with them, blood pressure among them: off until asked for. */ numbers?: boolean; /** The homework and the school bag, with the children's names: never without being asked for by itself (D35). */ school?: boolean; /** Who comes for what they ordered, and what they owe: by itself as well (D37). */ bookings?: boolean; /** Whose medicines it may see and tick off: a name, '' for the owner's own, absent for nobody's (D39). */ pills?: string; /** For the family: large, and nothing of the work in the shop. */ home?: boolean; /** Whether the works it may look at may also be kept on it, as files: by itself as well (D43). */ take?: boolean; id: string; name: string; added: string; paired: boolean; lastSeen?: string; role: LanRole; sees: LanSees; capUsd: number };
/** A commission under way, as a device that may answer for it sees it. */
export type LanRun = { run: string; title: string };
/** A finished work as a device sees it in the list. */
export type LanWork = { id: string; title: string; date: string };
type Kept = LanDevice & { key: string; counter: number };
/** A commission handed in from a browser: what is wanted and which kind of work (only one a page can hand in). */
export type FarForm = { want: string; template: TemplateId; photos: Buffer[] };
/** How a commission from afar was taken: queued, or why not (the form, or a cap that stops it starting). */
export type FarTaken = { ok: true } | { ok: false; why: 'form' | 'cap' | 'busy' };
/** The most a want may say from a page, as on the desk's own slip. */
const WANT_MAX = 2000;
/** And a word to the staff, as at the desk's meeting. */
const WORD_MAX = 500;
/** A request waiting for an answer, as the phone sees it (E4): never `detail`, which holds the whole command and its paths. */
export type LanAsk = { id: string; kind: DecisionRequest['kind']; agent: string; title: string; reason?: string; options: { id: string; label: string }[] };

export function toLanAsk(req: DecisionRequest): LanAsk {
  return { id: req.id, kind: req.kind, agent: req.agent, title: req.title, ...(req.reason ? { reason: req.reason } : {}), options: req.options.map(({ id, label }) => ({ id, label })) };
}

/** 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16: the home network. Never loopback, link-local or public addresses. */
export function homeAddresses(nets: NodeJS.Dict<NetworkInterfaceInfo[]>): string[] {
  const home = (a: string) => {
    const [x, y] = a.split('.').map(Number);
    return x === 10 || (x === 172 && y >= 16 && y <= 31) || (x === 192 && y === 168);
  };
  return Object.values(nets).flatMap((list) => (list ?? []).filter((n) => n.family === 'IPv4' && !n.internal && home(n.address)).map((n) => n.address));
}

export type { LanRole, LanSees };

const PAIR_TRIES = 5;
const PAIR_PAUSE_MS = 60_000;
/** A QR code nobody scanned stops pairing after this long (E7); pairing again on the computer makes a new one. */
const PAIR_FRESH_MS = 10 * 60_000;
const WAIT_MS = 25_000;
const KEEP_EVENTS = 600;
const MAX_BODY = 16_384;
/** A slip with photos (plan-2.1.md K244): the page makes them smaller first, and sends no more than this many. */
const MAX_PHOTO_BODY = 12 * 1024 * 1024;
export const FAR_PHOTOS = 4;
/** A file sent over from a phone (plan-2.1.md K313): up to 20 MB, which the two layers around it make nearly twice as much. */
const MAX_FILE = 20 * 1024 * 1024;
const MAX_FILE_BODY = 37 * 1024 * 1024;
const FILE_SLOW_MS = 180_000;
/** Things to look at, listen to or read; nothing that could run (plan-2.1.md K490). */
const FILE_KINDS = /\.(jpe?g|png|webp|gif|hei[cf]|pdf|docx?|xlsx?|pptx?|txt|md|csv|srt|epub|ics|vcf|mp3|m4a|wav|aac|amr|ogg|mp4|mov)$/i;
const MAX_PHOTO = 3 * 1024 * 1024;
/** What a phone sent as a photo, if it is a JPEG and not too large. */
function photoOf(v: unknown): Buffer[] {
  if (typeof v !== 'string') return [];
  const data = Buffer.from(v, 'base64');
  return data.length > 3 && data.length <= MAX_PHOTO && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff ? [data] : [];
}
/** A request still arriving after this long is cut off (E7). The long poll waits on our side, after it has arrived. */
const SLOW_MS = 30_000;
/**
 * What the page may do (E7): its own inline script and style, talk only to the shop that served it, never be framed by
 * another page (which could press its buttons), and send no address along when it is left.
 */
const PAGE_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};
/** A phone holds the whole of it at once, sealed; more than this goes another way. */
const MOST_TAKEN = 24 * 1024 * 1024;
const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, 'base64'));

export class LanServer {
  readonly file: string;
  private servers: Server[] = [];
  private hosts = new Set<string>();
  private port = 0;
  private kept: Kept[];
  private events: (LanEvent & { seq: number })[] = [];
  private seq = 0;
  /** Rounds finished since the shop opened, and the work each of them is. */
  private onShelf = new Map<string, string>();
  private waiting = new Set<() => void>();
  private wrongTries = 0;
  private pausedUntil = 0;
  private now: () => number;
  private waitMs: number;
  private slowMs: number;
  /** Goes up whenever a request comes or goes, so a phone knows whether its list is current. */
  private version = 0;

  constructor(private opts: {
    file: string; addresses: () => string[]; now?: () => number; waitMs?: number; slowMs?: number; page?: () => string; asks?: () => LanAsk[]; answer?: (id: string, choice: string) => boolean;
    /** Whom to call where the computer is, for words that cannot wait (shared/urgent.ts). */
    help?: () => Help | null;
    /** A commission handed in from a device allowed to (E5). */
    commission?: (who: { id: string; name: string }, form: FarForm) => Promise<FarTaken>;
    /** A file from a phone that may hand work in, put where the owner finds it (plan-2.1.md K313). */
    takeFile?: (who: { id: string; name: string }, name: string, data: Buffer) => boolean;
    /** The notes still open, after one was ticked or added from a phone that may (plan-2.1.md K312). */
    notes?: (change: { tick: string } | { add: string; there?: boolean } | null, school: boolean) => LanNote[];
    /** Where a line would rather go than on the board (plan-2.1.md K413), in words; null for an ordinary note. */
    belongs?: (line: string, school: boolean) => string | null;
    /** What a question comes to (K498); it is then not written down. */
    question?: (line: string, school: boolean, numbers: boolean) => string | null;
    /** What to tell about the line that was just put where it belongs (K433). */
    told?: () => string | null;
    /** Today as the board has it, after one of its lines was ticked, or a tick taken back (K335). */
    today?: (tick: LanTick | null, pillsOf?: string) => LanToday;
    /** The finished works a device may look at, and a picture of one of them (plan-2.1.md K229). */
    works?: (device: string, sees: LanSees) => LanWork[];
    look?: (work: string) => Promise<string | null>;
    /** What one of them can be kept as on a device that may, and that file (D43); null when it is gone. */
    forms?: (work: string) => ShareFormat[];
    take?: (work: string, as: ShareFormat) => Promise<{ name: string; data: Buffer } | null>;
    /** Every commission under way, whether or not a word can be put in (D36). */
    underWay?: () => LanRun[];
    /** The commissions under way, and a word to the staff at work on one of them (plan-2.1.md K234); false when it has wrapped up. */
    running?: () => LanRun[];
    word?: (run: string, text: string) => boolean;
    /** Something to change in a finished work (plan-2.1.md K277), from a device that may both see it and hand work in. */
    change?: (who: { id: string; name: string }, work: string, ask: string) => { ok: true; /** The staff are at it: this one comes after (D48). */ next?: boolean } | { ok: false; why: 'cap' | 'gone' };
  }) {
    this.file = opts.file;
    this.now = opts.now ?? Date.now;
    this.waitMs = opts.waitMs ?? WAIT_MS;
    this.slowMs = opts.slowMs ?? SLOW_MS;
    const read = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Partial<Kept>[]) : [];
    this.kept = read.map((d) => ({ ...d, role: LAN_ROLES.includes(d.role!) ? d.role! : 'approve', sees: LAN_SEES.includes(d.sees!) ? d.sees! : 'none', capUsd: typeof d.capUsd === 'number' ? d.capUsd : 0 }) as Kept);
  }

  get listening() {
    return this.servers.length > 0;
  }

  /** host:port of each address listened on. */
  listeningOn(): string[] {
    return [...this.hosts];
  }

  /** Listen on every home-network address at this port (0: any free one, the same for all). Returns the port. */
  async start(port: number): Promise<number> {
    await this.stop();
    this.port = port;
    for (const address of this.opts.addresses()) {
      // A request that dribbles in (a slow sender holding connections open) is cut off once it has taken too long.
      const slow = { requestTimeout: Math.max(this.slowMs, this.opts.takeFile ? FILE_SLOW_MS : 0), headersTimeout: this.slowMs, connectionsCheckingInterval: Math.min(1000, this.slowMs / 3) };
      const server = createServer(slow, (req, res) => void this.handle(req, res));
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(this.port, address, () => resolve());
      });
      this.port = (server.address() as { port: number }).port;
      this.servers.push(server);
      this.hosts.add(`${address}:${this.port}`);
    }
    return this.port;
  }

  async stop() {
    for (const wake of this.waiting) wake();
    const closing = this.servers.map((s) => new Promise<void>((resolve) => { s.closeAllConnections(); s.close(() => resolve()); }));
    this.servers = [];
    this.hosts.clear();
    await Promise.all(closing);
  }

  /** A new device to pair: its key and the address the QR code carries, the key after the # so it never reaches us. */
  pair(name: string): { id: string; key: string; url: string } {
    const id = randomBytes(8).toString('hex');
    const key = b64(nacl.randomBytes(nacl.secretbox.keyLength));
    this.kept.push({ id, name, key, added: new Date(this.now()).toISOString(), paired: false, counter: 0, role: 'approve', sees: 'none', capUsd: 0 });
    this.save();
    // A Wi-Fi router hands out 192.168.x.x; 172.x is often a virtual adapter (WSL, Hyper-V) that no phone can reach.
    const rank = (h: string) => (h.startsWith('192.168.') ? 0 : h.startsWith('10.') ? 1 : 2);
    const host = [...this.listeningOn()].sort((a, b) => rank(a) - rank(b))[0] ?? `0.0.0.0:${this.port}`;
    return { id, key, url: `http://${host}/#d=${id}&k=${encodeURIComponent(key)}` };
  }

  devices(): LanDevice[] {
    return this.kept.map(({ id, name, added, paired, lastSeen, role, sees, capUsd, notes, school, bookings, numbers, pills, home, take }) => ({ take: Boolean(take), id, name, added, paired, ...(lastSeen ? { lastSeen } : {}), role, sees, capUsd, notes: Boolean(notes), school: Boolean(school), bookings: Boolean(bookings), numbers: Boolean(numbers), home: Boolean(home), ...(typeof pills === 'string' ? { pills } : {}) }));
  }

  /** The owner changed what a device may do; a poll it has waiting hears at once. */
  setRole(id: string, role: LanRole) {
    const d = this.kept.find((x) => x.id === id);
    if (!d || !LAN_ROLES.includes(role)) return;
    d.role = role;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner let a device see the notes, or no longer (plan-2.1.md K312). */
  setNotes(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.notes = on;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner let a device see the homework, or no longer (D35). */
  setSchool(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.school = on;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner let a device see and write the numbers of the day, or no longer: with its notes on (docs/clinic.md). */
  setNumbers(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.numbers = on;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner let a device see who comes for what, or no longer (D37). */
  setBookings(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.bookings = on;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner let a device keep the works it sees as files of its own, or no longer (D43). */
  setTake(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.take = on;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner's own name for it: "Grandma's phone" is found again among several (D39). */
  setName(id: string, name: string) {
    const d = this.kept.find((x) => x.id === id);
    const said = [...name.replace(/\s+/g, ' ').trim()].slice(0, 30).join('');
    if (!d || !said) return;
    d.name = said;
    this.save();
  }

  /** Whose medicines a device may see and tick off; null for nobody's (D39). */
  setPills(id: string, who: string | null) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    if (who === null) delete d.pills; else d.pills = who;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** A page for the family: large, and without the work in the shop (D39). */
  setHome(id: string, on: boolean) {
    const d = this.kept.find((x) => x.id === id);
    if (!d) return;
    d.home = on;
    this.save();
    this.asksChanged();
  }

  /** The owner changed which works a device may look at (plan-2.1.md K229). */
  setSees(id: string, sees: LanSees) {
    const d = this.kept.find((x) => x.id === id);
    if (!d || !LAN_SEES.includes(sees)) return;
    d.sees = sees;
    this.save();
    for (const wake of this.waiting) wake();
  }

  /** The owner set what a device's person may spend in a month (0: no cap of their own). */
  setCap(id: string, usd: number) {
    const d = this.kept.find((x) => x.id === id);
    if (!d || !(PERSON_CAP_CHOICES as readonly number[]).includes(usd)) return;
    d.capUsd = usd;
    this.save();
  }

  /** Forget a device: its next message is refused. */
  remove(id: string) {
    this.kept = this.kept.filter((d) => d.id !== id);
    this.save();
    // A poll it has waiting ends now, refused.
    for (const wake of this.waiting) wake();
  }

  /** Something happened in the shop: paired devices get it on their next poll. */
  push(e: LanEvent) {
    this.events.push({ ...e, seq: ++this.seq });
    if (this.events.length > KEEP_EVENTS) this.events.shift();
    for (const wake of this.waiting) wake();
  }

  /** The round is on the shelf now, as this work (D48): a phone that may see the shelf can go there from where it says that it is finished. */
  shelved(run: string, work: string) {
    this.onShelf.set(run, work);
    this.asksChanged();
  }

  /** What is finished, each with its work where this device may look at that. */
  private seenBy(device: Kept): FarView {
    const view = farView(this.events, this.opts.underWay?.() ?? [], device.role === 'watch');
    if (device.sees === 'none' || !view.done.some((d) => this.onShelf.has(d.run))) return view;
    const works = this.opts.works?.(device.id, device.sees) ?? [];
    return { ...view, done: view.done.map((d) => { const work = works.find((w) => w.id === this.onShelf.get(d.run)); return work ? { ...d, work } : d; }) };
  }

  /** A request came or went: waiting phones get the new list now. */
  asksChanged() {
    this.version++;
    for (const wake of this.waiting) wake();
  }

  private save() {
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.kept, null, 1));
    intoPlace(`${this.file}.tmp`, this.file);
  }

  private async handle(req: IncomingMessage, res: ServerResponse) {
    const end = (status: number, body = '', type = 'text/plain', more = {}) => {
      // Cut off while it arrived (too large, too slow): there is nobody left to answer.
      if (res.socket?.destroyed) return;
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...more });
      res.end(body);
    };
    if (!this.hosts.has(req.headers.host ?? '')) return end(403);
    if (req.method === 'GET' && req.url === '/') return end(200, (this.opts.page ?? lanPage)(), 'text/html; charset=utf-8', PAGE_HEADERS);
    if (req.method !== 'POST' || !['/pair', '/poll', '/answer', '/commission', '/file', '/notes', '/works', '/look', '/word', '/change', '/take'].includes(req.url ?? '')) return end(404);
    const pairing = req.url === '/pair';
    if (pairing && this.now() < this.pausedUntil) return end(429);
    const said = await this.read(req, req.url === '/file' ? MAX_FILE_BODY : req.url === '/commission' ? MAX_PHOTO_BODY : MAX_BODY);
    const device = said && this.kept.find((d) => d.id === said.id);
    const message = device && said ? this.unseal(device, said) : null;
    // A QR code pairs once, and only while it is fresh (E7): a photo of it, or the address copied, is no use later.
    const spent = pairing && device && (device.paired || this.now() - Date.parse(device.added) > PAIR_FRESH_MS);
    if (!device || !message || typeof message.c !== 'number' || message.c <= device.counter || (!pairing && !device.paired) || spent) {
      if (pairing && ++this.wrongTries >= PAIR_TRIES) {
        this.wrongTries = 0;
        this.pausedUntil = this.now() + PAIR_PAUSE_MS;
      }
      return end(403);
    }
    device.counter = message.c;
    device.lastSeen = new Date(this.now()).toISOString();
    if (pairing) {
      // The device's own key from now on, sent sealed with the code's; the key in the QR code opens nothing after this.
      const key = b64(nacl.randomBytes(nacl.secretbox.keyLength));
      const sealed = this.seal(device, { ok: true, key });
      device.key = key;
      device.paired = true;
      this.wrongTries = 0;
      this.save();
      return end(200, JSON.stringify(sealed), 'application/json');
    }
    this.save();
    const reply = (message: unknown) => end(200, JSON.stringify(this.seal(device, message)), 'application/json');
    // Nothing is handed on that cannot wait: the page names help first, and asks whether anybody is in danger now.
    // Asked of a device that may send them, of words already cut to length.
    const cannotWait = (words: string) => { const kind = message.nobody === true ? null : urgent(words); return kind && { ok: false, why: 'urgent', kind, help: this.opts.help?.() ?? null }; };
    if (req.url === '/answer') {
      // Watching only: the request stays for someone who may answer it (E5).
      if (device.role === 'watch') return end(403);
      const ok = typeof message.id === 'string' && typeof message.choice === 'string' && (this.opts.answer?.(message.id, message.choice) ?? false);
      return reply({ ok });
    }
    if (req.url === '/commission') {
      if (device.role !== 'commission' || !this.opts.commission) return end(403);
      const want = typeof message.want === 'string' ? message.want.trim() : '';
      const kind = message.template;
      if (!want || want.length > WANT_MAX || typeof kind !== 'string' || !(FROM_AFAR as readonly string[]).includes(kind)) return reply({ ok: false, why: 'form' });
      const stop = cannotWait(want);
      if (stop) return reply(stop);
      return reply(await this.opts.commission({ id: device.id, name: device.name }, { want, template: kind as TemplateId, photos: (Array.isArray(message.photos) ? message.photos : []).slice(0, FAR_PHOTOS).flatMap(photoOf) }));
    }
    if (req.url === '/word') {
      // Whoever may answer the staff may tell them something too; one that only watches may do neither.
      if (device.role === 'watch') return end(403);
      const text = typeof message.text === 'string' ? message.text.trim().slice(0, WORD_MAX) : '';
      const stop = cannotWait(text);
      if (stop) return reply(stop);
      return reply({ ok: Boolean(text) && typeof message.run === 'string' && (this.opts.word?.(message.run, text) ?? false) });
    }
    if (req.url === '/change') {
      if (device.role !== 'commission' || device.sees === 'none' || !this.opts.works || !this.opts.change) return end(403);
      const ask = typeof message.text === 'string' ? message.text.trim().slice(0, WANT_MAX) : '';
      // Only a work on the list it was given.
      if (!ask || !this.opts.works(device.id, device.sees).some((w) => w.id === message.id)) return reply({ ok: false, why: 'form' });
      const stop = cannotWait(ask);
      if (stop) return reply(stop);
      return reply(this.opts.change({ id: device.id, name: device.name }, String(message.id), ask));
    }
    if (req.url === '/file') {
      if (device.role !== 'commission' || !this.opts.takeFile) return end(403);
      const name = typeof message.name === 'string' ? message.name.slice(-120) : '';
      const data = typeof message.data === 'string' ? Buffer.from(message.data, 'base64') : Buffer.alloc(0);
      if (!FILE_KINDS.test(name)) return reply({ ok: false, why: 'kind' });
      if (!data.length || data.length > MAX_FILE) return reply({ ok: false, why: 'size' });
      return reply({ ok: this.opts.takeFile({ id: device.id, name: device.name }, name, data) });
    }
    if (req.url === '/notes') {
      const [school, bookings] = [Boolean(device.school), Boolean(device.bookings)];
      const pills = device.pills !== undefined;
      if (!(device.notes || school || bookings || pills) || !this.opts.notes) return end(403);
      const schoolTick: LanTick | null = school && typeof message.school === 'string' ? { school: message.school, done: message.done === true } : null;
      const own: LanTick | null = bookings && typeof message.pickup === 'string' ? { pickup: message.pickup }
        : pills && typeof message.pill === 'string' && typeof message.at === 'string' && typeof message.day === 'string' ? { pill: message.pill, at: message.at, day: message.day, done: message.done === true } : schoolTick;
      const seen = (t: LanToday) => ({ school: school ? t.school : [], pickups: bookings ? t.pickups : [], pills: pills ? t.pills : null, gauges: device.notes && device.numbers ? t.gauges : [] });
      // Let see the homework, the bookings or somebody's medicines only: nothing else of the board is read, answered or changed.
      if (!device.notes) return reply({ notes: null, today: { ...NO_DAY, ...seen(this.opts.today?.(own, device.pills) ?? NO_DAY) } });
      const add = typeof message.text === 'string' ? message.text.trim().slice(0, WORD_MAX) : '';
      // It has a place of its own: which of the two is asked first.
      const belongs = add && message.where === undefined ? this.opts.belongs?.(add, school) : null;
      const answer = add && message.where === undefined && !belongs ? this.opts.question?.(add, school, Boolean(device.numbers)) : null;
      const done = message.done === true;
      const tick: LanTick | null = typeof message.habit === 'string' ? { habit: message.habit, done } : typeof message.plan === 'number' ? { plan: message.plan, done } : typeof message.buy === 'string' ? { buy: message.buy, done }
        : typeof message.chore === 'string' ? { chore: message.chore, done } : typeof message.school === 'string' ? schoolTick : Number.isInteger(message.glasses) ? { glasses: message.glasses as number }
        : device.numbers && typeof message.gauge === 'string' && typeof message.v === 'number' ? { gauge: message.gauge, v: message.v, ...(typeof message.w === 'number' ? { w: message.w } : {}), ...(message.part === 'am' || message.part === 'pm' ? { part: message.part } : {}) } : own;
      const notes = this.opts.notes(typeof message.id === 'string' ? { tick: message.id } : add && !belongs && !answer ? { add, there: message.where === 'there' } : null, school);
      const today = this.opts.today?.(tick, device.pills) ?? NO_DAY;
      const told = message.where === 'there' ? this.opts.told?.() : null;
      return reply({ ...(belongs ? { belongs } : {}), ...(answer ? { answer } : {}), ...(told ? { told } : {}), notes, today: { ...today, ...seen(today) } });
    }
    if (req.url === '/take') {
      if (!device.take || device.sees === 'none' || !this.opts.works || !this.opts.take) return end(403);
      const [id, as] = [String(message.id), message.as as ShareFormat];
      if (!this.opts.works(device.id, device.sees).some((w) => w.id === id) || !this.opts.forms?.(id).includes(as)) return reply({ ok: false, why: 'gone' });
      const out = await this.opts.take(id, as);
      // Taken back while it was being made.
      if (!this.kept.includes(device) || !device.take || (device.sees as LanSees) === 'none') return end(403);
      if (!out?.data.length) return reply({ ok: false, why: 'gone' });
      return reply(out.data.length > MOST_TAKEN ? { ok: false, why: 'size' } : { ok: true, name: out.name, data: out.data.toString('base64') });
    }
    if (req.url === '/works' || req.url === '/look') {
      if (device.sees === 'none' || !this.opts.works) return end(403);
      const works = this.opts.works(device.id, device.sees);
      if (req.url === '/works') return reply({ works });
      // Only one on the list it was given, whatever it asks for.
      const picture = works.some((w) => w.id === message.id) ? await this.opts.look?.(String(message.id)) : null;
      // Taken back while it was being drawn.
      if (!this.kept.includes(device) || (device.sees as LanSees) === 'none') return end(403);
      return reply({ picture: picture ?? null, forms: !device.take ? null : works.some((w) => w.id === message.id) ? this.opts.forms?.(String(message.id)) ?? [] : [] });
    }
    const after = typeof message.after === 'number' ? message.after : 0;
    // A phone that already has the current list of requests waits for something new; one that has not, gets it now.
    if (!this.events.some((e) => e.seq > after) && message.asks === this.version) await this.waitForNews();
    // Removed while it waited: nothing more for it.
    if (!this.kept.includes(device)) return end(403);
    // `events` is for a page left open since before D36, which still walks through them.
    return reply({ events: [], home: Boolean(device.home), view: device.home ? null : this.seenBy(device), next: this.seq, asks: device.home && device.role === 'watch' ? [] : this.opts.asks?.() ?? [], version: this.version, role: device.role, sees: device.sees, notes: Boolean(device.notes), school: Boolean(device.school), bookings: Boolean(device.bookings), pills: device.pills !== undefined, changes: device.role === 'commission' && Boolean(this.opts.change), running: device.role === 'watch' || device.home ? [] : this.opts.running?.() ?? [] });
  }

  private waitForNews() {
    return new Promise<void>((resolve) => {
      const wake = () => { clearTimeout(timer); this.waiting.delete(wake); resolve(); };
      const timer = setTimeout(wake, this.waitMs);
      this.waiting.add(wake);
    });
  }

  private read(req: IncomingMessage, most: number): Promise<{ id: string; n: string; b: string } | null> {
    return new Promise((resolve) => {
      let body = '';
      req.on('data', (c: Buffer) => {
        body += c;
        if (body.length > most) { resolve(null); req.destroy(); }
      });
      req.on('end', () => {
        try {
          const v = JSON.parse(body);
          resolve(typeof v?.id === 'string' && typeof v.n === 'string' && typeof v.b === 'string' ? v : null);
        } catch {
          resolve(null);
        }
      });
      // Cut off before it all came (too slow): nothing to read, and nothing left waiting on it.
      req.on('close', () => resolve(null));
    });
  }

  private unseal(device: Kept, said: { n: string; b: string }): { c?: unknown; after?: unknown; asks?: unknown; id?: unknown; choice?: unknown; as?: unknown; run?: unknown; text?: unknown; photos?: unknown; want?: unknown; nobody?: unknown; template?: unknown; name?: unknown; data?: unknown; habit?: unknown; chore?: unknown; school?: unknown; pickup?: unknown; pill?: unknown; at?: unknown; day?: unknown; glasses?: unknown; part?: unknown; gauge?: unknown; v?: unknown; w?: unknown; where?: unknown; plan?: unknown; buy?: unknown; done?: unknown } | null {
    const nonce = unb64(said.n);
    if (nonce.length !== nacl.secretbox.nonceLength) return null;
    const opened = nacl.secretbox.open(unb64(said.b), nonce, unb64(device.key));
    if (!opened) return null;
    try {
      return JSON.parse(new TextDecoder().decode(opened));
    } catch {
      return null;
    }
  }

  private seal(device: Kept, message: unknown) {
    const n = nacl.randomBytes(nacl.secretbox.nonceLength);
    return { n: b64(n), b: b64(nacl.secretbox(new TextEncoder().encode(JSON.stringify(message)), n, unb64(device.key))) };
  }
}
