import DEFAULT_SETTINGS, { DefaultSettings } from '../defaultSettings';

import Language from '@/types/Language';
import { QuranFont } from '@/types/QuranReader';

const DEFAULT_TRANSLATION = 862; // Allamah Syed Zeeshan Haider Jawadi
const DEFAULT_TAFSIR = 'fa-tafsir-nemouneh'; // Tafsir Nemuneh

export default {
  ...DEFAULT_SETTINGS,
  quranReaderStyles: {
    ...DEFAULT_SETTINGS.quranReaderStyles,
    quranFont: QuranFont.IndoPak,
  },
  readingPreferences: {
    ...DEFAULT_SETTINGS.readingPreferences,
    selectedWordByWordLocale: 'ur',
    selectedReflectionLanguages: [Language.UR],
    selectedLessonLanguages: [Language.UR],
  },
  translations: { ...DEFAULT_SETTINGS.translations, selectedTranslations: [DEFAULT_TRANSLATION] },
  tafsirs: { ...DEFAULT_SETTINGS.tafsirs, selectedTafsirs: [DEFAULT_TAFSIR] },
} as DefaultSettings;
