import { QuickSurahChipItem } from './HeroQuickSurahChip';

import { ResumeReadingTarget } from '@/hooks/useResumeReadingTarget';
import { toLocalizedNumber, toLocalizedVerseKeyAuto } from '@/utils/locale';

export const QUICK_SURAH_CHIPS: readonly QuickSurahChipItem[] = [
  {
    key: 'yaseen',
    href: '/ya-sin',
    glyphCode: '036',
    labelKey: 'hero.quick-surah-yaseen',
    defaultLabel: 'Yaseen',
  },
  {
    key: 'mulk',
    href: '/al-mulk',
    glyphCode: '067',
    labelKey: 'hero.quick-surah-mulk',
    defaultLabel: 'Al-Mulk',
  },
  {
    key: 'kahf',
    href: '/al-kahf',
    glyphCode: '018',
    labelKey: 'hero.quick-surah-kahf',
    defaultLabel: 'Al-Kahf',
  },
];

export const formatResumeLabel = (
  target: ResumeReadingTarget,
  hasMounted: boolean,
  lang: string,
  t: (
    key: string,
    query?: Record<string, string | number> | null,
    options?: { default?: string },
  ) => string,
): string => {
  const defaultSurah = t('hero.default-surah-name', null, { default: 'Al-Fatihah' });
  const surahLabel = target.surahName || defaultSurah;

  if (!hasMounted || !target.isContinueReading) {
    return t(
      'hero.start-reading-pill',
      { surah: defaultSurah },
      { default: `Start Reading · ${defaultSurah}` },
    );
  }

  if (target.pageNumber) {
    const page = toLocalizedNumber(target.pageNumber, lang);
    return t(
      'hero.continue-pill-page',
      { surah: surahLabel, page },
      { default: `Continue · ${surahLabel} · Page ${page}` },
    );
  }

  const ref = target.verseNumber
    ? toLocalizedVerseKeyAuto(`${target.surahNumber}:${target.verseNumber}`, lang)
    : '';
  const formattedTarget = ref ? `${surahLabel} ${ref}` : surahLabel;

  return t(
    'hero.continue-pill',
    { target: formattedTarget },
    { default: `Continue · ${formattedTarget}` },
  );
};
