export enum CodexTabView {
  Surah = 'surah',
  Juz = 'juz',
  RevelationOrder = 'revelation_order',
}

export enum CodexSortOrder {
  ASC = 'ascending',
  DESC = 'descending',
}

export enum RevelationFilter {
  All = 'all',
  Makki = 'makkah',
  Madani = 'madinah',
}

export enum CodexLayoutMode {
  Ledger = 'ledger',
  Grid = 'grid',
}

export interface JuzJumpTarget {
  juzNumber: number;
  chapterId: number;
}

export const JUZ_JUMP_TARGETS: readonly JuzJumpTarget[] = [
  { juzNumber: 1, chapterId: 1 },
  { juzNumber: 5, chapterId: 4 },
  { juzNumber: 10, chapterId: 8 },
  { juzNumber: 15, chapterId: 17 },
  { juzNumber: 20, chapterId: 27 },
  { juzNumber: 25, chapterId: 41 },
  { juzNumber: 30, chapterId: 78 },
] as const;

export const CODEX_LAYOUT_STORAGE_KEY = 'quran_codex_layout_mode';
