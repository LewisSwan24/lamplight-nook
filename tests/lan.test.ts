import { request, type IncomingHttpHeaders } from 'node:http';
import { connect } from 'node:net';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import nacl from 'tweetnacl';
import { afterEach, describe, expect, it } from 'vitest';
import { DecisionBroker } from '../app/main/decision-broker';
import { lanPage } from '../app/main/lan-page';
import { homeAddresses, LanServer, NO_DAY, toLanAsk } from '../app/main/lan';
import type { DecisionRequest } from '../app/shared/types';

// The connection on the home network (docs/plan-1.5.md E1): off until switched on, only on home-network addresses,
// only paired devices, every message sealed with the device's own key.

const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, 'base64'));
const servers: LanServer[] = [];
afterEach(async () => { for (const s of servers.splice(0)) await s.stop(); });

let clock = 1_000_000;
function make() {
  const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200 });
  servers.push(s);
  return s;
}

/** A raw request, so the Host header can be anything. */
function send(port: number, path: string, body?: unknown, host = `127.0.0.1:${port}`): Promise<{ status: number; text: string; headers: IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port, path, method: data ? 'POST' : 'GET', headers: { Host: host, 'Content-Type': 'application/json' } }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, text, headers: res.headers }));
    });
    req.on('error', reject);
    req.end(data);
  });
}

/** What a phone sends: the device's id and a sealed message. */
function sealed(id: string, key: Uint8Array, message: unknown) {
  const n = nacl.randomBytes(nacl.secretbox.nonceLength);
  return { id, n: b64(n), b: b64(nacl.secretbox(new TextEncoder().encode(JSON.stringify(message)), n, key)) };
}
const open = (key: Uint8Array, text: string) => {
  const { n, b } = JSON.parse(text);
  return JSON.parse(new TextDecoder().decode(nacl.secretbox.open(unb64(b), unb64(n), key)!));
};
/** Pair as the page does (E7): prove the QR code's key once, then keep the fresh key the shop hands back. */
async function pairUp(s: LanServer, port: number, name = 'phone') {
  const { id, key } = s.pair(name);
  const got = await send(port, '/pair', sealed(id, unb64(key), { c: 1 }));
  return { id, k: unb64(open(unb64(key), got.text).key) };
}

describe('which addresses count as the home network', () => {
  it('keeps the private IPv4 ranges and nothing else', () => {
    const v4 = (address: string, internal = false) => ({ address, family: 'IPv4', internal, netmask: '', mac: '', cidr: null });
    const nets = {
      lo: [v4('127.0.0.1', true)],
      wifi: [v4('192.168.1.20'), { ...v4('fe80::1'), family: 'IPv6' }],
      vpn: [v4('10.8.0.2'), v4('172.16.4.1'), v4('172.31.255.1'), v4('172.32.0.1')],
      wan: [v4('8.8.4.4'), v4('169.254.10.10')],
    };
    expect(homeAddresses(nets as never)).toEqual(['192.168.1.20', '10.8.0.2', '172.16.4.1', '172.31.255.1']);
  });
});

describe('the address in the QR code', () => {
  it('prefers a Wi-Fi address over a virtual adapter', async () => {
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1', '127.0.0.2'] });
    servers.push(s);
    await s.start(0);
    // Loopback stands in for both here; the ranking is by prefix.
    expect(s.pair('phone').url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/#d=/);
  });
});

describe('the server', () => {
  it('does not listen until it is started, and stops listening when stopped', async () => {
    const s = make();
    expect(s.listening).toBe(false);
    const port = await s.start(0);
    expect(s.listening).toBe(true);
    expect(s.listeningOn()).toEqual([`127.0.0.1:${port}`]);
    await s.stop();
    expect(s.listening).toBe(false);
    await expect(send(port, '/')).rejects.toThrow();
  });

  it('serves the page only under its own address, never under another host name', async () => {
    const s = make();
    const port = await s.start(0);
    expect((await send(port, '/')).status).toBe(200);
    expect((await send(port, '/', undefined, `evil.example:${port}`)).status).toBe(403);
    expect((await send(port, '/', undefined, `127.0.0.1:${port + 1}`)).status).toBe(403);
  });

  it('pairs a new device that proves it has the key from the QR code', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, key, url } = s.pair('phone');
    expect(url).toContain(`#d=${id}&k=`);
    expect(s.devices()).toMatchObject([{ id, name: 'phone', paired: false }]);
    const ok = await send(port, '/pair', sealed(id, unb64(key), { c: 1 }));
    expect(ok.status).toBe(200);
    expect(s.devices()).toMatchObject([{ id, paired: true }]);
  });

  it('takes a pairing code once: the shop hands back a fresh key, and the code opens nothing after', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, key } = s.pair('phone');
    const code = unb64(key);
    const fresh = unb64(open(code, (await send(port, '/pair', sealed(id, code, { c: 1 }))).text).key);
    expect(fresh).toHaveLength(32);
    expect(b64(fresh)).not.toBe(key);
    // Someone who photographed the QR code, or copied the address: neither pairing again nor polling gets them in.
    expect((await send(port, '/pair', sealed(id, code, { c: 50 }))).status).toBe(403);
    expect((await send(port, '/poll', sealed(id, code, { c: 51, after: 0 }))).status).toBe(403);
    expect((await send(port, '/poll', sealed(id, fresh, { c: 52, after: 0 }))).status).toBe(200);
    // Nor does the paired device pair a second time.
    expect((await send(port, '/pair', sealed(id, fresh, { c: 53 }))).status).toBe(403);
    expect(readFileSync(s.file, 'utf8')).not.toContain(key);
  });

  it('lets a code nobody scanned go stale after ten minutes', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, key } = s.pair('phone');
    clock += 10 * 60_000 + 1;
    expect((await send(port, '/pair', sealed(id, unb64(key), { c: 1 }))).status).toBe(403);
  });

  it('serves the page so that no other page can frame it or send what it holds anywhere else', async () => {
    const s = make();
    const port = await s.start(0);
    const { headers } = await send(port, '/');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy']).toContain("connect-src 'self'");
    expect(headers['content-security-policy']).toContain("default-src 'none'");
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
  });

  it('cuts off a request that never finishes arriving', async () => {
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], slowMs: 300 });
    servers.push(s);
    const port = await s.start(0);
    const took = await new Promise<number>((resolve) => {
      const t0 = Date.now();
      const sock = connect(port, '127.0.0.1', () => sock.write(`POST /poll HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{"id":`));
      sock.on('error', () => {});
      sock.on('close', () => resolve(Date.now() - t0));
      sock.resume();
    });
    expect(took).toBeLessThan(2500);
  });

  it('refuses a request too large to be a message, and goes on answering', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, k } = await pairUp(s, port);
    const big = await send(port, '/poll', { id, n: 'x', b: 'y'.repeat(40_000) }).catch(() => ({ status: 0 }));
    expect([0, 403]).toContain(big.status);
    expect((await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).status).toBe(200);
  });

  it('refuses an unknown device, a wrong key and a message it has seen before', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, k } = await pairUp(s, port);
    expect((await send(port, '/poll', sealed('nobody', k, { c: 2, after: 0 }))).status).toBe(403);
    expect((await send(port, '/poll', sealed(id, nacl.randomBytes(32), { c: 2, after: 0 }))).status).toBe(403);
    expect((await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).status).toBe(200);
    expect((await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).status).toBe(403);
  });

  it('hands a paired device what goes on in the shop, sealed with its key', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, k } = await pairUp(s, port);
    s.push({ t: 5, kind: 'tool_start', tool: 'Read', agent: 'adeng', plain: 'Reading brief.md', run: 'r1', title: 'A card' });
    const got = await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }));
    const said = open(k, got.text);
    expect(said.view).toEqual({ now: [], done: [], log: [{ run: 'r1', title: 'A card', t: 5, lines: [{ word: 'make', n: 1, t: 5, since: 5, more: ['Reading brief.md'] }] }] });
    expect(said.next).toBe(1);
    // Nothing new: the poll waits, then says the same again.
    expect(open(k, (await send(port, '/poll', sealed(id, k, { c: 3, after: 1 }))).text)).toMatchObject({ next: 1, view: said.view });
    // One that only watches is not told what it is for, nor what is in it.
    s.setRole(id, 'watch');
    expect((await send(port, '/poll', sealed(id, k, { c: 4, after: 0 }))).status).toBe(200);
    expect(JSON.stringify(open(k, (await send(port, '/poll', sealed(id, k, { c: 5, after: 0 }))).text))).not.toMatch(/A card|brief/);
  });

  it('stops taking pairing tries for a minute after five wrong ones', async () => {
    const s = make();
    const port = await s.start(0);
    const { id, key } = s.pair('phone');
    for (let i = 0; i < 5; i++) expect((await send(port, '/pair', sealed(id, nacl.randomBytes(32), { c: 1 }))).status).toBe(403);
    expect((await send(port, '/pair', sealed(id, unb64(key), { c: 1 }))).status).toBe(429);
    clock += 61_000;
    expect((await send(port, '/pair', sealed(id, unb64(key), { c: 1 }))).status).toBe(200);
  });

  it('shuts a removed device out at once, and remembers the devices across a restart', async () => {
    const s = make();
    const port = await s.start(0);
    const phone = await pairUp(s, port);
    const tablet = s.pair('tablet');
    s.remove(phone.id);
    expect((await send(port, '/poll', sealed(phone.id, phone.k, { c: 2, after: 0 }))).status).toBe(403);
    const again = new LanServer({ file: s.file, addresses: () => ['127.0.0.1'] });
    expect(again.devices().map((d) => d.id)).toEqual([tablet.id]);
    expect(JSON.stringify(again.devices())).not.toContain(tablet.key);
  });
});

// E4: what waits for an answer goes to the phone too, and whichever side answers first settles it.
const permission: Omit<DecisionRequest, 'id'> = {
  kind: 'permission', agent: 'main', tool: 'Bash', title: 'Run the check', reason: 'It runs a program',
  detail: 'node C:/Users/someone/secret/check.js', options: [{ id: 'allow', label: 'Allow' }, { id: 'deny', label: 'Deny' }], defaultId: 'allow',
};

/** A server and a broker wired the way the app wires them. */
async function wired() {
  const settled: { id: string; choice: string; by: string }[] = [];
  let s!: LanServer;
  const broker = new DecisionBroker(() => s.asksChanged(), (req, choice, by) => settled.push({ id: req.id, choice, by }));
  s = new LanServer({
    file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 5000,
    asks: () => broker.open().map(toLanAsk),
    answer: (id, choice) => broker.answer({ id, choice }, 'phone'),
  });
  servers.push(s);
  const port = await s.start(0);
  const { id, k } = await pairUp(s, port);
  return { s, broker, settled, port, id, k };
}

describe('the page on the phone', () => {
  it('is a script that runs: a line break written in it stays inside its quotes', () => {
    const scripts = [...lanPage().matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(scripts).toHaveLength(2);
    expect(() => new Function(scripts[1])).not.toThrow();
    // Asked about before the code, which works once, is used up (D48).
    expect(scripts[1]).toContain('/MicroMessenger|\\bQQ\\//i');
    expect(scripts[1].indexOf('W.inChat;')).toBeLessThan(scripts[1].indexOf("localStorage.setItem('nook'"));
  });
});

describe('requests on the phone', () => {
  it('hands a paired device what waits for an answer, without the command or its paths', async () => {
    const { broker, port, id, k } = await wired();
    void broker.ask(permission);
    const said = open(k, (await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).text);
    expect(said.asks).toEqual([{ id: 'd1', kind: 'permission', agent: 'main', title: 'Run the check', reason: 'It runs a program', options: [{ id: 'allow', label: 'Allow' }, { id: 'deny', label: 'Deny' }] }]);
    expect(JSON.stringify(said)).not.toContain('secret');
  });

  it('wakes a waiting poll as soon as a request comes or goes', async () => {
    const { broker, port, id, k } = await wired();
    const first = open(k, (await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).text);
    const started = Date.now();
    setTimeout(() => void broker.ask(permission), 100);
    const next = open(k, (await send(port, '/poll', sealed(id, k, { c: 3, after: first.next, asks: first.version }))).text);
    expect(Date.now() - started).toBeLessThan(2000);
    expect(next.asks.map((a: { id: string }) => a.id)).toEqual(['d1']);
  });

  it('takes an answer from the phone, and the desk hears it was answered there', async () => {
    const { broker, settled, port, id, k } = await wired();
    const asked = broker.ask(permission);
    const got = await send(port, '/answer', sealed(id, k, { c: 2, id: 'd1', choice: 'deny' }));
    expect(got.status).toBe(200);
    expect(open(k, got.text)).toEqual({ ok: true });
    expect(await asked).toBe('deny');
    expect(settled).toEqual([{ id: 'd1', choice: 'deny', by: 'phone' }]);
    // The desk was second: too late.
    expect(broker.answer({ id: 'd1', choice: 'allow' })).toBe(false);
  });

  it('the desk answering first takes the request off the phone', async () => {
    const { broker, settled, port, id, k } = await wired();
    void broker.ask(permission);
    broker.answer({ id: 'd1', choice: 'allow' });
    expect(settled).toEqual([{ id: 'd1', choice: 'allow', by: 'desk' }]);
    expect(open(k, (await send(port, '/answer', sealed(id, k, { c: 2, id: 'd1', choice: 'deny' }))).text)).toEqual({ ok: false });
    expect(open(k, (await send(port, '/poll', sealed(id, k, { c: 3, after: 0 }))).text).asks).toEqual([]);
  });

  it('never takes a serious step from the phone', async () => {
    const { broker, port, id, k } = await wired();
    void broker.ask({ ...permission, kind: 'serious', defaultId: 'deny' });
    expect(open(k, (await send(port, '/poll', sealed(id, k, { c: 2, after: 0 }))).text).asks[0].kind).toBe('serious');
    expect(open(k, (await send(port, '/answer', sealed(id, k, { c: 3, id: 'd1', choice: 'allow' }))).text)).toEqual({ ok: false });
    expect(broker.waiting).toBe(1);
  });

  it('takes no answer from a device it does not know, or one played again', async () => {
    const { broker, port, id, k } = await wired();
    void broker.ask(permission);
    expect((await send(port, '/answer', sealed('nobody', k, { c: 2, id: 'd1', choice: 'allow' }))).status).toBe(403);
    const once = sealed(id, k, { c: 2, id: 'd1', choice: 'deny' });
    void broker.ask(permission);
    expect((await send(port, '/answer', once)).status).toBe(200);
    expect((await send(port, '/answer', { ...once })).status).toBe(403);
    expect(broker.waiting).toBe(1);
  });
});

describe('homework has a switch of its own', () => {
  const day = { ...NO_DAY, buy: [{ id: 'b1', text: '牛奶', done: false }], school: [{ title: '明天要交的', list: [{ id: 'h1', name: '小明 语文', done: false }] }] };
  const shop = async (stored?: object[]) => {
    const file = join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json');
    if (stored) writeFileSync(file, JSON.stringify(stored));
    const asked: unknown[] = [];
    const s = new LanServer({ file, addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200,
      notes: (change, school) => { asked.push(['notes', change, school]); return [{ id: 'n1', text: '交房租' }]; }, belongs: (line, school) => { asked.push(['belongs', line, school]); return null; }, question: (line, school) => { asked.push(['question', line, school]); return null; }, today: (tick) => { asked.push(['tick', tick]); return day; } });
    servers.push(s);
    return { s, port: await s.start(0), asked };
  };
  const ask = async (port: number, d: { id: string; k: Uint8Array }, c: number, msg: object) => { const r = await send(port, '/notes', sealed(d.id, d.k, { c, ...msg })); return r.status === 200 ? open(d.k, r.text) : r.status; };
  it('is off for a new phone, and for one that was let see the notes before there was a switch', async () => {
    const k = nacl.randomBytes(32);
    const { s, port, asked } = await shop([{ id: 'old', name: 'phone', added: '2026-12-01', paired: true, role: 'approve', sees: 'none', capUsd: 0, notes: true, key: b64(k), counter: 0 }]);
    expect(s.devices()[0]).toMatchObject({ notes: true, school: false });
    const got = await ask(port, { id: 'old', k }, 1, {});
    expect(got.notes).toHaveLength(1);
    expect(got.today.buy).toHaveLength(1);
    expect(JSON.stringify(got)).not.toMatch(/小明|明天要交的/);
    // Neither a tick nor a line gets round it.
    await ask(port, { id: 'old', k }, 2, { school: 'h1', done: true });
    expect(asked).not.toContainEqual(['tick', { school: 'h1', done: true }]);
    await ask(port, { id: 'old', k }, 3, { text: '数学作业做完了' });
    expect(asked).toContainEqual(['belongs', '数学作业做完了', false]);
    expect(asked).toContainEqual(['question', '数学作业做完了', false]);
  });
  it('on, the phone has it and may tick; with the notes off it has nothing else', async () => {
    const { s, port, asked } = await shop();
    const d = await pairUp(s, port);
    expect(await ask(port, d, 2, {})).toBe(403);
    s.setSchool(d.id, true);
    expect(open(d.k, (await send(port, '/poll', sealed(d.id, d.k, { c: 3, after: 0 }))).text)).toMatchObject({ notes: false, school: true });
    const got = await ask(port, d, 4, { school: 'h1', done: true });
    expect(asked).toContainEqual(['tick', { school: 'h1', done: true }]);
    expect(got).toEqual({ notes: null, today: { ...NO_DAY, school: day.school } });
    await ask(port, d, 5, { text: '买牛奶' });
    await ask(port, d, 6, { buy: 'b1', done: true });
    await ask(port, d, 7, { id: 'n1' });
    expect(asked.filter((x) => (x as unknown[])[0] !== 'tick' || JSON.stringify(x).includes('b1'))).toEqual([]);
    s.setNotes(d.id, true);
    expect((await ask(port, d, 8, {})).today).toEqual(day);
    s.setSchool(d.id, false);
    expect((await ask(port, d, 9, {})).today.school).toEqual([]);
  });
});

describe('who comes for what has a switch of its own', () => {
  const rows = [{ title: '今天', list: [{ id: 'b1', name: '15:00 王姐 蛋糕', small: '还差 188', take: '收了 188，取走了' }] }];
  it('off until it is asked for, whatever else the phone may see; on, it is seen and ticked off, and nothing else', async () => {
    const ticks: unknown[] = [];
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200,
      notes: () => [], today: (tick) => { ticks.push(tick); return { ...NO_DAY, buy: [{ id: 'x', text: '牛奶', done: false }], school: [{ title: '作业', list: [] }], pickups: rows }; } });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    const ask = async (c: number, msg: object) => { const r = await send(port, '/notes', sealed(d.id, d.k, { c, ...msg })); return r.status === 200 ? open(d.k, r.text) : r.status; };
    expect(s.devices()[0].bookings).toBe(false);
    s.setNotes(d.id, true); s.setSchool(d.id, true);
    expect(JSON.stringify(await ask(2, { pickup: 'b1' }))).not.toMatch(/王姐|188/);
    expect(ticks).toEqual([null]);
    s.setNotes(d.id, false); s.setSchool(d.id, false);
    expect(await ask(3, {})).toBe(403);
    s.setBookings(d.id, true);
    expect(await ask(4, { pickup: 'b1' })).toEqual({ notes: null, today: { ...NO_DAY, pickups: rows } });
    expect(ticks.at(-1)).toEqual({ pickup: 'b1' });
    await ask(5, { buy: 'x', done: true });
    expect(ticks.at(-1)).toBeNull();
  });
});

describe('a page for the family', () => {
  const start = async () => {
    const asked: unknown[][] = [];
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200, asks: () => [{ id: 'd1', kind: 'question', agent: 'main', title: 'Which colour?', options: [] }],
      underWay: () => [{ run: 'r1', title: 'A card' }], notes: () => [], today: (tick, whose) => { asked.push([tick, whose]); return { ...NO_DAY, buy: [{ id: 'x', text: '牛奶', done: false }], pills: { day: '2026-12-30', list: [{ id: 'q1', at: '08:00', name: '降压药' }] } }; } });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    let c = 1;
    const ask = async (path: string, msg: object) => { const r = await send(port, path, sealed(d.id, d.k, { c: ++c, ...msg })); return r.status === 200 ? open(d.k, r.text) : r.status; };
    return { s, d, ask, asked };
  };
  it('medicines only once somebody is picked, and then of that one', async () => {
    const { s, d, ask, asked } = await start();
    expect(s.devices()[0].pills).toBeUndefined();
    s.setNotes(d.id, true);
    expect(JSON.stringify(await ask('/notes', { pill: 'q1', at: '08:00', day: '2026-12-30', done: true }))).not.toContain('降压药');
    expect(asked).toEqual([[null, undefined]]);
    s.setNotes(d.id, false);
    s.setPills(d.id, '奶奶');
    expect((await ask('/notes', { pill: 'q1', at: '08:00', day: '2026-12-30', done: true })).today).toEqual({ ...NO_DAY, pills: { day: '2026-12-30', list: [{ id: 'q1', at: '08:00', name: '降压药' }] } });
    expect(asked.at(-1)).toEqual([{ pill: 'q1', at: '08:00', day: '2026-12-30', done: true }, '奶奶']);
    // The owner's own are '', which is somebody too.
    s.setPills(d.id, '');
    expect((await ask('/poll', { after: 0 })).pills).toBe(true);
    s.setPills(d.id, null);
    expect(await ask('/notes', {})).toBe(403);
  });
  it('goes by the name the owner gives it', async () => {
    const { s, d } = await start();
    s.setName(d.id, '  奶奶的 手机 ');
    expect(s.devices()[0].name).toBe('奶奶的 手机');
    s.setName(d.id, '  ');
    expect(s.devices()[0].name).toBe('奶奶的 手机');
  });
  it('has nothing of the work in the shop; what it may answer it is still asked', async () => {
    const { s, d, ask } = await start();
    s.setHome(d.id, true);
    expect(await ask('/poll', { after: 0 })).toMatchObject({ home: true, view: null, running: [], asks: [{ id: 'd1' }] });
    s.setRole(d.id, 'watch');
    expect(await ask('/poll', { after: 0 })).toMatchObject({ home: true, view: null, asks: [] });
    s.setHome(d.id, false);
    expect((await ask('/poll', { after: 0 })).view.now).toHaveLength(1);
  });
});

describe('a finished work kept on the phone has a switch of its own', () => {
  const start = async () => {
    const made: string[] = [];
    let during = () => {};
    const file = join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json');
    const s = new LanServer({ file, addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200, look: async () => 'data:image/png;base64,AA==',
      works: (_d, sees) => (sees === 'all' ? [{ id: 'c1', title: '报告', date: '2026-12-30' }, { id: 'big', title: '相册', date: '2026-12-30' }] : []), forms: () => ['pdf', 'long'],
      take: async (id, as) => { made.push(`${id} ${as}`); during(); return id === 'big' ? { name: '相册.pdf', data: Buffer.alloc(25 * 1024 * 1024) } : { name: '报告.pdf', data: Buffer.from('%PDF') }; } });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    let c = 1;
    const ask = async (path: string, msg: object) => { const r = await send(port, path, sealed(d.id, d.k, { c: ++c, ...msg })); return r.status === 200 ? open(d.k, r.text) : r.status; };
    return { s, d, ask, made, onMake: (f: () => void) => { during = f; } };
  };
  it('off until it is asked for, even for a device that sees every work', async () => {
    const { s, d, ask, made } = await start();
    s.setSees(d.id, 'all');
    expect(s.devices()[0].take).toBe(false);
    expect(await ask('/take', { id: 'c1', as: 'pdf' })).toBe(403);
    expect(await ask('/look', { id: 'c1' })).toMatchObject({ forms: null });
    s.setTake(d.id, true);
    expect(await ask('/look', { id: 'c1' })).toMatchObject({ forms: ['pdf', 'long'] });
    expect(await ask('/take', { id: 'c1', as: 'pdf' })).toEqual({ ok: true, name: '报告.pdf', data: Buffer.from('%PDF').toString('base64') });
    s.setSees(d.id, 'none');
    expect(await ask('/take', { id: 'c1', as: 'pdf' })).toBe(403);
    expect(made).toEqual(['c1 pdf']);
  });
  it('only a work on its list, only as it is offered, and not too large to hold', async () => {
    const { s, d, ask, made } = await start();
    s.setSees(d.id, 'all'); s.setTake(d.id, true);
    expect(await ask('/take', { id: 'other', as: 'pdf' })).toEqual({ ok: false, why: 'gone' });
    expect(await ask('/take', { id: 'c1', as: 'zip' })).toEqual({ ok: false, why: 'gone' });
    expect(made).toEqual([]);
    expect(await ask('/take', { id: 'big', as: 'pdf' })).toEqual({ ok: false, why: 'size' });
  });
  it('nothing leaves once it was taken back, even while it is being made', async () => {
    const { s, d, ask, onMake } = await start();
    s.setSees(d.id, 'all'); s.setTake(d.id, true);
    onMake(() => s.setTake(d.id, false));
    expect(await ask('/take', { id: 'c1', as: 'pdf' })).toBe(403);
  });
});

describe('words from a phone that cannot wait', () => {
  it('get the numbers back and go nowhere, until it is said that nobody is in danger', async () => {
    const got: string[] = [];
    const help = { region: 'CN', place: '中国', call: '120', talk: '12356' };
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200, help: () => help,
      works: () => [{ id: 'c1', title: '报告', date: '2026-12-30' }], commission: async (_w, f) => { got.push(f.want); return { ok: true }; }, change: (_w, _id, ask) => { got.push(ask); return { ok: true }; }, word: (_r, text) => { got.push(text); return true; } });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    s.setRole(d.id, 'commission'); s.setSees(d.id, 'all');
    let c = 1;
    const ask = async (path: string, msg: object) => open(d.k, (await send(port, path, sealed(d.id, d.k, { c: ++c, ...msg }))).text);
    const stopped = { ok: false, why: 'urgent', kind: 'body', help };
    expect(await ask('/commission', { want: '爸爸胸口痛怎么办', template: 'page' })).toEqual(stopped);
    expect(await ask('/change', { id: 'c1', text: '他喘不上气了' })).toEqual(stopped);
    expect(await ask('/word', { run: 'r1', text: '我不想活了' })).toEqual({ ...stopped, kind: 'self' });
    // Not looked at from a device that may not send it, nor when it is longer than a slip may be.
    expect(await ask('/commission', { want: `${'长'.repeat(200_000)}胸口痛`, template: 'page' })).toEqual({ ok: false, why: 'form' });
    s.setRole(d.id, 'watch');
    expect((await send(port, '/word', sealed(d.id, d.k, { c: ++c, run: 'r1', text: '胸口痛' }))).status).toBe(403);
    s.setRole(d.id, 'commission');
    expect(got).toEqual([]);
    expect(await ask('/commission', { want: '爸爸胸口痛怎么办', template: 'page', nobody: true })).toEqual({ ok: true });
    expect(await ask('/commission', { want: '膝盖疼，问医生什么好', template: 'page' })).toEqual({ ok: true });
    expect(got).toHaveLength(2);
  });
});

describe('blood pressure from a phone', () => {
  it('goes on with the row it was typed in, and an old page left open sends none', async () => {
    const ticks: unknown[] = [];
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200, notes: () => [], today: (tick) => { ticks.push(tick); return NO_DAY; } });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    s.setNotes(d.id, true);
    // The numbers of the day are a switch of their own, off until asked for (docs/clinic.md).
    await send(port, '/notes', sealed(d.id, d.k, { c: 2, gauge: 'g1', v: 128, w: 82 }));
    expect(ticks.splice(0)).toEqual([null]);
    s.setNumbers(d.id, true);
    for (const [i, part] of ['pm', undefined, 'noon'].entries()) await send(port, '/notes', sealed(d.id, d.k, { c: i + 3, gauge: 'g1', part, v: 128, w: 82 }));
    expect(ticks).toEqual([{ gauge: 'g1', v: 128, w: 82, part: 'pm' }, { gauge: 'g1', v: 128, w: 82 }, { gauge: 'g1', v: 128, w: 82 }]);
  });
});

describe('a finished work is one tap from where the phone says that it is finished', () => {
  const start = async () => {
    const s = new LanServer({ file: join(mkdtempSync(join(tmpdir(), 'lamplight-lan-')), 'devices.json'), addresses: () => ['127.0.0.1'], now: () => clock, waitMs: 200,
      works: (_d, sees) => (sees === 'all' ? [{ id: 'c1', title: '报名页', date: '2026-12-31' }] : []) });
    servers.push(s);
    const port = await s.start(0);
    const d = await pairUp(s, port);
    let c = 1;
    const done = async () => open(d.k, (await send(port, '/poll', sealed(d.id, d.k, { c: ++c, after: 0 }))).text).view.done;
    for (const run of ['r1', 'r2']) s.push({ t: 1, kind: 'done', agent: 'main', plain: '', run, title: run === 'r1' ? '报名页' : '别人的信' });
    return { s, d, done };
  };
  it('names the work for a device that may see it, and for no other', async () => {
    const { s, d, done } = await start();
    s.shelved('r1', 'c1'); s.shelved('r2', 'c2');
    expect(JSON.stringify(await done())).not.toMatch(/"work"/);
    s.setSees(d.id, 'all');
    const seen = Object.fromEntries((await done()).map((x: { run: string; work?: object }) => [x.run, x.work]));
    expect(seen).toEqual({ r1: { id: 'c1', title: '报名页', date: '2026-12-31' }, r2: undefined });
  });
  it('a phone that waits hears of it as soon as the work is on the shelf', async () => {
    const { s, d, done } = await start();
    s.setSees(d.id, 'all');
    expect((await done()).some((x: { work?: object }) => x.work)).toBe(false);
    s.shelved('r1', 'c1');
    expect((await done()).some((x: { work?: object }) => x.work)).toBe(true);
  });
});
