import type { Act, Back, Player, Shot } from '../../shared/films';

/** The size a film is drawn at, before it is made larger. */
export const FILM = { w: 192, h: 108 } as const;
const INK = { k: '#2b221a', m: '#7a6648', l: '#d9c8a2', w: '#f6edd6' } as const;
/** Two looks each where something moves of itself; every mark is two across. */
const LOOKS: Record<Player, readonly string[][]> = {
  man: [['.kkk.', '.kwk.', '..k..', '.kkk.', 'kkkkk', '.kkk.', '.k.k.', 'k...k'], ['.kkk.', '.kwk.', '..k..', '.kkk.', '.kkk.', '.kkk.', '..k..', '..kk.']],
  girl: [['kkk.', 'kwk.', 'mmm.', 'mmmm', 'k.k.'], ['kkk.', 'kwk.', 'mmm.', 'mmm.', '.kk.']],
  cat: [['k.....k.k', 'k.....kkk', '.kkkkkkwk', '.kkkkkkk.', '.k.k.k.k.'], ['.k....k.k', '.k....kkk', '.kkkkkkwk', '.kkkkkkk.', '..kk..kk.']],
  bird: [['k.....k', '.kk.kk.', '...k...'], ['.......', '..kkk..', 'kk...kk']],
  boat: [['....kkk........', '....kwk....k...', '....kkk...k....', '...kkkkkkk.....', '...kkkk.k......', 'k..kkkkk......k', 'kkkkkkkkkkkkkkk', '.kmmmmmmmmmmmk.', '..kkkkkkkkkkk..'], ['....kkk........', '....kwk........', '....kkk........', '...kkkkkkkkkk..', '...kkkk........', 'k..kkkk.......k', 'kkkkkkkkkkkkkkk', '.kmmmmmmmmmmmk.', '..kkkkkkkkkkk..']],
  train: [['..................................kk....', '.kkkkkkkkkkkk..kkkkkkkkkkkk..kkkk.kk.k..', '.kwwkwwkwwkkk..kwwkwwkwwkkk..kwwkkkkkkk.', '.kwwkwwkwwkkk..kwwkwwkwwkkk..kwwkkkkkkkw', '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', '..kk......kk....kk......kk....kk.kk.kk..']],
  umbrella: [['...k...', '..kkk..', '.kkkkk.', 'kkkkkkk', '...m...', '...m...', '...m...']],
  kite: [['..k..', '.kwk.', 'kwkwk', '.kwk.', '..k..', '..m..', '.m...', '..m..'], ['..k..', '.kwk.', 'kwkwk', '.kwk.', '..k..', '.m...', '..m..', '...m.']],
  loaf: [['.mmmm.', 'mkmkmm', 'mmmmmm']],
  snowman: [['.kkkk.', '..ww..', '.wkkw.', '..ww..', '.wwww.', 'wwkwww', 'wwkwww', '.wwww.']],
  moon: [['.www.', 'wwwww', 'wwwww', 'wwwww', '.www.']],
  bucket: [['kkkkkkkkk', 'kmmmmmmmk', '.kkkkkkk.', '.kkkkkkk.', '..kkkkk..']],
};
const STILL_MS = 260;

export function paintPlayer(g: CanvasRenderingContext2D, who: Player, x: number, y: number, now: number, moving: boolean, turned = false) {
  const looks = LOOKS[who];
  const rows = looks[moving ? Math.floor(now / STILL_MS) % looks.length : 0];
  const w = rows[0].length;
  const left = Math.round(x) - w;
  const top = Math.round(y) - rows.length * 2;
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return;
    g.fillStyle = INK[c as keyof typeof INK];
    g.fillRect(left + (turned ? w - 1 - i : i) * 2, top + j * 2, 2, 2);
  }));
}

function paintBack(g: CanvasRenderingContext2D, back: Back, night: boolean, now: number, hand: number) {
  const box = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const [sky, far, near, ground] = night ? ['#6b5a42', '#54462f', '#443827', '#3a3022'] : ['#e6d7b4', '#cdb88f', '#b39c72', '#a08a62'];
  box(sky, 0, 0, FILM.w, FILM.h);
  if (night) for (let i = 0; i < 18; i++) box('#d9c8a2', (i * 53) % FILM.w, (i * 17) % 44, 1, 1);
  const house = (x: number, w: number, h: number, y: number) => { box(near, x, y - h, w, h); box(ground, x - 2, y - h - 4, w + 4, 5); for (let i = 5; i + 5 < w; i += 11) box(night && (i + x) % 3 === 0 ? '#f6edd6' : ground, x + i, y - h + 6, 5, 6); };
  if (back === 'river') {
    for (let x = 0; x < FILM.w; x += 24) box(far, x, 44 - ((x * 7) % 11), 26, 24);
    box(ground, 132, 62, 60, 8); box(ground, 140, 68, 52, 6);
    box(near, 0, 66, 134, 42); box(near, 132, 74, 60, 34);
    for (let i = 0; i < 20; i++) box(far, Math.round((i * 31 + now / 90) % FILM.w), 72 + ((i * 7) % 34), 8, 1);
  } else if (back === 'street') {
    [[4, 40, 46], [50, 34, 38], [90, 44, 52], [140, 46, 42]].forEach(([x, w, h]) => house(x, w, h, 84));
    box(ground, 0, 84, FILM.w, 24); box(near, 0, 94, FILM.w, 1);
    box('#2b221a', 98, 66, 14, 18); box(near, 100, 68, 10, 16);
  } else if (back === 'hill') {
    for (let x = 0; x < FILM.w; x += 2) { const y = 66 - Math.round(12 * Math.sin((x / FILM.w) * Math.PI)); box(far, x, y - 8, 2, 60); box(near, x, 78 - Math.round(3 * Math.sin(x / 40)), 2, 40); }
    box(ground, 150, 44, 4, 26); box(ground, 140, 34, 24, 14); box(ground, 144, 30, 16, 6);
  } else if (back === 'roof') {
    [[0, 60], [44, 50], [100, 58], [150, 46]].forEach(([x, h]) => box(far, x, 108 - h, 40, h));
    box(ground, 0, 72, 178, 6); for (let x = 0; x < 178; x += 8) box(near, x, 78, 7, 30); box(ground, 24, 56, 12, 18); box(near, 22, 54, 16, 3);
  } else if (back === 'rail') {
    for (let x = 0; x < FILM.w; x += 30) box(far, x, 50 - ((x * 3) % 13), 32, 32);
    box(near, 0, 80, FILM.w, 28); box('#2b221a', 0, 80, FILM.w, 1); for (let x = 3; x < FILM.w; x += 10) box(ground, x, 81, 5, 2);
    box(ground, 0, 94, FILM.w, 14); box('#2b221a', 20, 56, 2, 38); box(night ? '#f6edd6' : near, 17, 52, 8, 5);
  } else {
    box(far, 0, 74, FILM.w, 34); box(near, 72, 8, 60, 92); box(ground, 68, 4, 68, 6); box(ground, 0, 100, FILM.w, 8);
    g.fillStyle = '#f6edd6'; g.beginPath(); g.arc(102, 46, 23, 0, 7); g.fill();
    g.strokeStyle = '#2b221a'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box('#2b221a', Math.round(102 + Math.cos(a) * 19) - 1, Math.round(46 + Math.sin(a) * 19) - 1, 2, 2); }
    const line = (a: number, l: number) => { g.beginPath(); g.moveTo(102, 46); g.lineTo(102 + Math.sin(a) * l, 46 - Math.cos(a) * l); g.stroke(); };
    line(hand * Math.PI / 2, 17); line(2.2 + (hand * Math.PI) / 24, 10);
  }
}

const placeOf = (a: Act, k: number): [number, number] => { const to = a.to ?? a.from; return [a.from[0] + (to[0] - a.from[0]) * k, a.from[1] + (to[1] - a.from[1]) * k]; };

/** One moment of a film; the words of a card are laid over it by whoever shows it. Without `moving` nothing flickers and nothing walks of itself. */
export function paintShot(g: CanvasRenderingContext2D, shot: Shot, k: number, now: number, moving = true) {
  g.imageSmoothingEnabled = false;
  if ('card' in shot) {
    g.fillStyle = '#1c1611'; g.fillRect(0, 0, FILM.w, FILM.h);
    g.strokeStyle = '#7a6648'; g.lineWidth = 1; g.strokeRect(8.5, 8.5, FILM.w - 17, FILM.h - 17);
  } else {
    paintBack(g, shot.back, !!shot.night, moving ? now : 0, shot.hand ? shot.hand[0] + (shot.hand[1] - shot.hand[0]) * k : 0);
    for (const a of shot.acts) { const [x, y] = placeOf(a, k); paintPlayer(g, a.who, x, y, now, moving && (!!a.to || a.who === 'bird'), a.turned); }
    if (shot.falls) for (let i = 0; i < 46; i++) { const rain = shot.falls === 'rain'; g.fillStyle = rain ? '#8a7550' : '#f6edd6'; g.fillRect((i * 41 + (rain || !moving ? 0 : Math.round(Math.sin(now / 700 + i) * 4))) % FILM.w, ((i * 29) + (moving ? now / (rain ? 4 : 28) : 0)) % FILM.h, rain ? 1 : 2, rain ? 6 : 2); }
  }
  if (!moving) return;
  // An old film: the light is never quite even, with a scratch and a speck now and then.
  const beat = Math.floor(now / 90);
  g.fillStyle = `rgba(20, 14, 8, ${0.02 + ((beat * 37) % 7) / 110})`; g.fillRect(0, 0, FILM.w, FILM.h);
  if (beat % 23 < 3) { g.fillStyle = 'rgba(246, 237, 214, 0.35)'; g.fillRect((beat * 61) % FILM.w, 0, 1, FILM.h); }
  if (beat % 11 === 0) { g.fillStyle = 'rgba(28, 22, 17, 0.7)'; g.fillRect((beat * 97) % FILM.w, (beat * 31) % FILM.h, 2, 2); }
}
