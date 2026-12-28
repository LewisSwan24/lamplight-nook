import { fill, strings } from '../../shared/i18n';

/** Why nothing came out of a file that was picked for its table. */
export const noTableIn = (r: { name: string; old?: true }): string => (r.old ? fill(strings.ui.materials.old, { name: r.name }) : fill(strings.ui.twoTables.noTable, { name: r.name }));
