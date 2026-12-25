/** The time where other people are (plan-2.1.md K130): a name and a time zone each, under `desk.zones`. Pure. */
export type Zone = { /** z<time> */ id: string; name: string; zone: string };
export const ZONES_MAX = 8;
export const ZONE_CHARS = 20;
export const zoneOk = (z: unknown): z is string => { if (typeof z !== 'string' || !z || z.length > 60) return false; try { new Intl.DateTimeFormat('en', { timeZone: z }); return true; } catch { return false; } };
/** What Windows and Outlook call the zones people here are likely to meet; any other name is taken as it is (plan-2.1.md K461). */
const BY_WINDOWS: Record<string, string> = {
  'China Standard Time': 'Asia/Shanghai', 'Taipei Standard Time': 'Asia/Taipei', 'Singapore Standard Time': 'Asia/Singapore', 'Tokyo Standard Time': 'Asia/Tokyo', 'Korea Standard Time': 'Asia/Seoul',
  'SE Asia Standard Time': 'Asia/Bangkok', 'India Standard Time': 'Asia/Kolkata', 'Arabian Standard Time': 'Asia/Dubai', 'AUS Eastern Standard Time': 'Australia/Sydney', 'E. Australia Standard Time': 'Australia/Brisbane',
  'Cen. Australia Standard Time': 'Australia/Adelaide', 'AUS Central Standard Time': 'Australia/Darwin', 'W. Australia Standard Time': 'Australia/Perth', 'Tasmania Standard Time': 'Australia/Hobart',
  'New Zealand Standard Time': 'Pacific/Auckland', 'GMT Standard Time': 'Europe/London', 'W. Europe Standard Time': 'Europe/Berlin', 'Romance Standard Time': 'Europe/Paris', 'Central Europe Standard Time': 'Europe/Budapest',
  'Central European Standard Time': 'Europe/Warsaw', 'FLE Standard Time': 'Europe/Helsinki', 'Russian Standard Time': 'Europe/Moscow', 'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago',
  'Mountain Standard Time': 'America/Denver', 'US Mountain Standard Time': 'America/Phoenix', 'Pacific Standard Time': 'America/Los_Angeles', 'Atlantic Standard Time': 'America/Halifax', 'E. South America Standard Time': 'America/Sao_Paulo',
};
export const zoneNamed = (name: string | undefined) => (name ? BY_WINDOWS[name] ?? name : undefined);
export const readZones = (v: unknown): Zone[] => (Array.isArray(v) ? v : []).flatMap((z): Zone[] => {
  const name = typeof z?.name === 'string' ? [...z.name.trim()].slice(0, ZONE_CHARS).join('') : '';
  return name && /^z\d{1,16}$/.test(z.id) && zoneOk(z.zone) ? [{ id: z.id, name, zone: z.zone }] : [];
}).slice(0, ZONES_MAX);

const parts = (zone: string | undefined, now: Date) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value]));
const minutesAt = (zone: string | undefined, now: Date) => { const p = parts(zone, now); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) / 60_000; };
/** The moment a day and a time stand for in a place (plan-2.1.md K137); in the hour the clocks change, close to it. */
export function instantIn(zone: string, day: string, at: string): number {
  const wall = Date.parse(`${day}T${at}:00Z`);
  const off = (t: number) => minutesAt(zone, new Date(t)) * 60_000 - t;
  return wall - off(wall - off(wall));
}
/** The time there, how many days from here (-1, 0 or 1), and how many hours ahead (fewer than none for behind). */
export function timeThere(zone: string, now: Date): { time: string; hour: number; day: number; ahead: number } {
  const p = parts(zone, now);
  const [there, here] = [minutesAt(zone, now), minutesAt(undefined, now)];
  return { time: `${p.hour}:${p.minute}`, hour: +p.hour, day: Math.floor(there / 1440) - Math.floor(here / 1440), ahead: (there - here) / 60 };
}
