import type { RoomId } from '../../shared/scenes';
import type { Spot } from './layout';
import { objectBoxes } from './objects';

/**
 * Where someone stands by a thing against the back wall: next to it, looking at it, where they hide the least of it and
 * of what stands or hangs around it. Null for a thing elsewhere in the room: it has a place of its own (layout.ts ANCHORS).
 */
const FEET = 60;
/** What of a person is seen from the front, from the feet up. */
const BODY = { half: 6, tall: 28 };
/** Things whose foot is below this stand out in the room. */
const WALL = 62;
/** From the plant to the door, and how far from the thing's side: near enough to reach it. */
const [LEFT, RIGHT] = [22, 288];
const REACH = 10;
/** Two at one thing stand at least this far apart. */
const APART = 14;

type Box = { x: number; y: number; w: number; h: number };
const share = (x: number, b: Box) => {
  const w = Math.min(x + BODY.half, b.x + b.w) - Math.max(x - BODY.half, b.x);
  const h = Math.min(FEET, b.y + b.h) - Math.max(FEET - BODY.tall, b.y);
  return w > 0 && h > 0 ? (w * h) / (b.w * b.h) : 0;
};
/** `clear`: where someone stands there already. */
export function beside(room: RoomId, thing: string, clear?: number): Spot | null {
  const boxes = objectBoxes(room).filter((b) => b.y < WALL && b.y + b.h <= WALL);
  const it = boxes.find((b) => b.id === thing);
  if (!it) return null;
  let best: { x: number; hides: number; far: number } | null = null;
  for (let far = 0; far <= REACH; far++) {
    for (const x of [it.x + it.w + far, it.x - far]) {
      if (x < LEFT || x > RIGHT || (clear !== undefined && Math.abs(x - clear) < APART)) continue;
      const hides = Math.max(...boxes.map((b) => share(x, b)));
      if (!best || hides < best.hides - 0.01) best = { x, hides, far };
    }
  }
  return best && { x: best.x, y: FEET, facing: best.x > it.x + it.w / 2 ? 'left' : 'right' };
}
