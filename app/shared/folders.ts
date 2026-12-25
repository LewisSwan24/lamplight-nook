/** Files a folder has more than once (plan-2.1.md K341), and a folder sorted into smaller ones (K342). Pure. */
export type SameFile = { path: string; name: string; /** The folder inside the one looked through; empty for its own. */ where: string; day: string };
export type SameGroup = { size: number; files: SameFile[] };
export type SameFound = { root: string; looked: number; /** Stopped at the most it looks at. */ cut: boolean; /** Those kept in the cloud only, which were not looked at. */ cloud: number; groups: SameGroup[] };

/** Which of each lot to let go: all but the one that was there first, and of two as old, the one with the shorter name. */
export const extras = (g: SameGroup): SameFile[] => [...g.files].sort((a, b) => a.day.localeCompare(b.day) || a.name.length - b.name.length || a.path.localeCompare(b.path)).slice(1);
/** Whether every lot keeps at least one. */
export const keepsOne = (groups: readonly SameGroup[], gone: ReadonlySet<string>): boolean => groups.every((g) => g.files.some((f) => !gone.has(f.path)));
export const sizeWords = (bytes: number): string => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : bytes < 1_000_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${(bytes / 1_000_000_000).toFixed(1)} GB`);

/** What sort of file it is, by the end of its name (plan-2.1.md K342). */
export const FILE_SORTS = ['pictures', 'papers', 'tables', 'slides', 'sound', 'video', 'packed', 'programs', 'others'] as const;
export type FileSort = (typeof FILE_SORTS)[number];
const ENDS: Record<Exclude<FileSort, 'others'>, string> = {
  pictures: 'jpg jpeg png gif webp bmp heic tif tiff svg psd ico raw cr2 nef', papers: 'pdf doc docx txt md rtf odt epub mobi wps pages html htm', tables: 'xls xlsx xlsm csv tsv ods et numbers',
  slides: 'ppt pptx odp key dps', sound: 'mp3 wav m4a flac ogg aac wma amr', video: 'mp4 mov avi mkv wmv webm flv m4v 3gp', packed: 'zip rar 7z tar gz iso', programs: 'exe msi apk bat dmg',
};
export const sortOf = (name: string): FileSort => {
  const end = /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? '';
  return (Object.keys(ENDS) as (keyof typeof ENDS)[]).find((k) => ENDS[k].split(' ').includes(end)) ?? 'others';
};
export type SortBy = 'sort' | 'month' | 'year';
export type LooseFile = { name: string; day: string };
export type LooseFolder = { name: string; files: LooseFile[] };
/** The smaller folders and what goes in each, the fullest first. */
export function sorted(files: readonly LooseFile[], by: SortBy, names: Record<FileSort, string>): { folder: string; files: string[] }[] {
  const out = new Map<string, string[]>();
  for (const f of files) { const to = by === 'sort' ? names[sortOf(f.name)] : f.day.slice(0, by === 'month' ? 7 : 4); out.set(to, [...(out.get(to) ?? []), f.name]); }
  return [...out].map(([folder, list]) => ({ folder, files: list })).sort((a, b) => (by === 'sort' ? b.files.length - a.files.length : a.folder.localeCompare(b.folder)));
}
