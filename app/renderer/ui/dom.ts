/**
 * A click's work that comes to an error: what the click switched off is switched on again, or the card could only be closed.
 * The error goes on to where it is said (main.ts).
 */
export function comesBack(press: (e: Event) => unknown): (e: Event) => unknown {
  return function (this: unknown, e: Event) {
    const card = (e.currentTarget as HTMLElement | null)?.closest('.card, form');
    const on = Array.from(card?.querySelectorAll<HTMLButtonElement>('button, input, select, textarea') ?? []).filter((b) => !b.disabled);
    const done = press.call(this, e);
    return done instanceof Promise ? done.catch((err: unknown) => { for (const b of on) b.disabled = false; throw err; }) : done;
  };
}

/** Tiny DOM helper: el('div.card', { onclick }, child, 'text'). */
export function el<K extends keyof HTMLElementTagNameMap>(
  spec: `${K}${string}`,
  props: Partial<Record<string, unknown>> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag as K);
  if (classes.length) node.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), (k === 'onclick' ? comesBack(v as (e: Event) => unknown) : v) as EventListener);
    else if (v !== undefined && v !== false) node.setAttribute(k, String(v));
  }
  for (const c of children) if (c) node.append(c);
  return node;
}

export const layer = () => document.getElementById('ui')!;
