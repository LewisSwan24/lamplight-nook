import { cleanMusts } from './musts';
import { TEMPLATES, type TemplateId } from './templates';

/** What every work of one kind must have in it (plan-2.1.md K384), under `desk.kindRules`: put on the slip as soon as that kind is chosen. Pure. */
export type KindRules = Partial<Record<TemplateId, string[]>>;
export const isKind = (id: unknown): id is TemplateId => TEMPLATES.some((t) => t.id === id);
export const readKindRules = (v: unknown): KindRules => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).flatMap(([id, list]) => { const rules = cleanMusts(list); return isKind(id) && rules.length ? [[id, rules]] : []; }));
