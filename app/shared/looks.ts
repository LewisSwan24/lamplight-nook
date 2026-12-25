/**
 * How a work should look (plan-2.1.md K235), picked on the slip: a few looks of the shop's own, each a set of colours and what the
 * staff are told of it. Only fonts that every computer has, as a work never fetches one. Pure.
 */
export const LOOKS = {
  clean: { paper: '#ffffff', ink: '#22262b', accent: '#2f6f8f', soft: '#e6eef2', say: 'clean and quiet: white, plenty of empty space, thin rules in place of boxes, one accent colour, a plain sans serif' },
  press: { paper: '#f4efe3', ink: '#231f1a', accent: '#8c2f25', soft: '#ded5c0', say: 'an old newspaper: warm off-white, a serif for headings and text, narrow columns, hairline rules, a large headline, a deep red used sparingly' },
  notes: { paper: '#fff8d6', ink: '#3a332a', accent: '#d9772b', soft: '#f6e39a', say: 'notes pinned on a wall: pale yellow slips with a slight tilt, rounded informal lettering from system fonts, orange marker underlines; keep long text straight and easy to read' },
  night: { paper: '#1c2130', ink: '#e9e4d6', accent: '#f0b45b', soft: '#2f3850', say: 'a lamp at night: a deep blue-grey ground, cream text of strong contrast, amber for what matters, no pure black or pure white' },
  loud: { paper: '#fdf3e7', ink: '#1d1a17', accent: '#e4502e', soft: '#ffd166', say: 'large and loud: very big bold sans serif headings, flat blocks of orange-red and yellow, short lines, one idea to a block' },
  soft: { paper: '#fbf4f6', ink: '#4a3d46', accent: '#b9708f', soft: '#e3dcf0', say: 'soft: pastel pink and lilac, generously rounded corners, roomy spacing, text dark enough to read with ease' },
  plan: { paper: '#eef3f8', ink: '#1f3550', accent: '#1f6fb2', soft: '#c9d9e8', say: 'an engineer\'s drawing: a faint grid on pale blue, dark blue lines one or two pixels wide, small labels, a monospaced face for numbers' },
  garden: { paper: '#f6f5ea', ink: '#33402f', accent: '#5f7f3a', soft: '#d9e2bf', say: 'a garden notebook: cream paper, moss and leaf greens with a touch of clay, a serif for headings, simple leaf shapes drawn in SVG as dividers' },
} as const;
export type LookId = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];
export const cleanLook = (v: unknown): LookId | undefined => LOOK_IDS.find((l) => l === v);
/** What the staff are told; nothing when none was picked. */
export function lookStep(v: unknown): string[] {
  const id = cleanLook(v);
  if (!id) return [];
  const { paper, ink, accent, soft, say } = LOOKS[id];
  return [`The user picked a look for it: ${say}. Colours: background ${paper}, text ${ink}, accent ${accent}, second tone ${soft}. Use it wherever the work has a look of its own (pages, slides, documents, pictures); a plain text or a table of data needs none. If the request itself names colours or a style, that comes first.`];
}
