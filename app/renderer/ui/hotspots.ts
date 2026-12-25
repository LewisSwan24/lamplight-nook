import { fill, strings, wordsIn } from '../../shared/i18n';
import type { ActorId } from '../../shared/types';
import type { CafeScene, Target } from '../game/CafeScene';
import { SHOP_PET } from '../game/shoppets';
import { el, layer } from './dom';
import { flowerCardIndex, orderSlipIndex } from '../game/FlowerStand';
import { readerOf } from '../game/ClubTable';
import { recipientIn } from '../../shared/gift';

const A = strings.ui.access;
const buttons = new Map<Target, HTMLButtonElement>();
let box: HTMLElement | null = null;
/** The room the buttons were made for: going into another one makes them again, with its names (D2). */
let shown: CafeScene | null = null;

const PLACES: Partial<Record<Target, string>> = {
  counter: A.hotspotCounter, bell: A.hotspotBell, backdoor: A.hotspotGarden, shopdoor: A.hotspotShop,
  dog: fill(A.hotspotCat, { name: strings.animals.dog }), hens: A.hotspotHens, beds: A.hotspotBeds, works: A.hotspotWorks, board: A.hotspotBoard,
};
const O = strings.ui.objects;
/** A thing's name as its room calls it: the river shops name their own (plan-2.0.md J26). */
const objectName = (id: string, scene: CafeScene): string | undefined =>
  id.startsWith('grow-') ? O.grown[id.slice(5) as keyof typeof O.grown] : (wordsIn(scene.room).ui.objects.names as Record<string, string>)[id];
const wall = (id: Target, scene: CafeScene) => (id === 'cork' ? strings.ui.visit.wallEmpty : /^wall-\d$/.test(id) ? scene.wallLabel(Number(id.slice(5))) : undefined);
/** The flower shop's counter card and the flower cards on its wall (plan-2.0.md J12). */
const flowers = (id: Target, scene: CafeScene): string | undefined => {
  if (id === 'flowers') return strings.ui.flowers.label;
  // The book borrowed from the bookshop, on the shelf at home (plan-2.0.md J13).
  if (id === 'lentbook') return scene.lentBook?.title ? fill(strings.ui.books.home, { title: scene.lentBook.title }) : undefined;
  // The bouquet from the flower shop, on the big table at home (plan-2.0.md J28).
  // At home it is the bunch on the table; in a neighbour's shop, the one you sent them (plan-2.0.md J32).
  if (id === 'bouquet') return scene.bouquet?.shown ? (recipientIn(scene.room) ? strings.ui.gift.label : strings.ui.bouquet.label) : undefined;
  if (id === 'oldmap') return scene.oldMap?.shown ? strings.ui.oldmap.wall : undefined;
  // The guestbook on the home shop's counter (plan-2.0.md J47).
  if (id === 'guestbook') return strings.ui.guestbook.label;
  if (id === 'wallpicture') return strings.ui.framed.label;
  // A book club reader at the reading table, by name (plan-2.0.md J39).
  const reader = readerOf(id);
  if (reader) return strings.guests[reader];
  if (id === 'clubstool') return strings.ui.club.stool;
  // A festival order slip collected and pinned on the wall (plan-2.0.md J38).
  const slip = orderSlipIndex(id);
  if (slip !== null) return scene.flowers?.slips[slip];
  const i = flowerCardIndex(id);
  return i !== null && scene.flowers?.titles[i] ? fill(strings.ui.flowers.wall, { title: scene.flowers.titles[i] }) : undefined;
};
/** The street shop's animal (plan-1.9.md I3), by its name. */
const pet = (scene: CafeScene) => fill(A.hotspotPet, { name: strings.animals[SHOP_PET[scene.room]!] });
const label = (id: Target, scene: CafeScene) => (id === 'counter' ? wordsIn(scene.room).ui.access.hotspotCounter : id === 'pet' ? pet(scene) : PLACES[id] ?? wall(id, scene) ?? flowers(id, scene)) ?? objectName(id, scene) ?? fill(id === 'cat' ? A.hotspotCat : A.hotspotActor, { name: strings.actors[id as ActorId] });

/**
 * Invisible buttons over the counter, the doors and each character, so the shop works from the keyboard:
 * Tab moves between them (showing the name and glow), Enter does what a click does.
 * Call every frame with the canvas's place on screen and its scale.
 */
export function updateHotspots(scene: CafeScene, rect: DOMRect, scale: number) {
  if (!box) {
    box = el('div.hotspots');
    layer().append(box);
  }
  if (scene !== shown) {
    shown = scene;
    buttons.clear();
    box.replaceChildren();
  }
  const seen = new Set<Target>();
  for (const h of scene.hotspots()) {
    seen.add(h.id);
    let b = buttons.get(h.id);
    if (!b) {
      b = el('button.hotspot', { 'aria-label': label(h.id, scene), onclick: () => scene.activate(h.id) }) as HTMLButtonElement;
      b.addEventListener('focus', () => scene.highlight(h.id));
      b.addEventListener('blur', () => scene.highlight(null));
      buttons.set(h.id, b);
      box.append(b);
    }
    // A pinned postcard's place can come to hold another friend's card.
    if (h.id.startsWith('wall-') || h.id.startsWith('flowercard-') || h.id === 'lentbook') b.setAttribute('aria-label', label(h.id, scene));
    Object.assign(b.style, { left: `${rect.left + h.x * scale}px`, top: `${rect.top + h.y * scale}px`, width: `${h.w * scale}px`, height: `${h.h * scale}px` });
  }
  for (const [id, b] of buttons) b.hidden = !seen.has(id);
}
