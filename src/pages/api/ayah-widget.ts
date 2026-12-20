import type { NextApiRequest, NextApiResponse } from 'next';

import {
  getAyahWidgetData,
  WidgetInputError,
  AyahWidgetData,
} from '@/components/AyahWidget/getAyahWidgetData';
import ThemeType from '@/redux/types/ThemeType';
import type ThemeTypeVariant from '@/redux/types/ThemeTypeVariant';

type ApiResponse = AyahWidgetData | { error: string };

const MAX_CHAPTER = 114;
const MAX_VERSE = 286;
const MAX_TRANSLATIONS = 10;
const DEFAULT_TRANSLATION_ID = 131;
const MAX_TRANSLATIONS_PARAM_LENGTH = 1024;

const parseStrictPositiveInt = (
  value: string | string[] | undefined,
  min: number,
  max: number,
): number | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return null;
  return parsed;
};

const parseTranslationIds = (translations: string | string[] | undefined): number[] => {
  if (!translations) return [DEFAULT_TRANSLATION_ID];
  const tokens = Array.isArray(translations)
    ? translations
        .slice(0, MAX_TRANSLATIONS * 2)
        .flatMap((item) => String(item).slice(0, MAX_TRANSLATIONS_PARAM_LENGTH).split(','))
    : String(translations).slice(0, MAX_TRANSLATIONS_PARAM_LENGTH).split(',');

  const validIds = new Set<number>();
  tokens.forEach((rawToken) => {
    if (validIds.size >= MAX_TRANSLATIONS) return;
    const id = parseStrictPositiveInt(rawToken, 1, Number.MAX_SAFE_INTEGER);
    if (id !== null) {
      validIds.add(id);
    }
  });

  if (validIds.size === 0) return [DEFAULT_TRANSLATION_ID];
  return Array.from(validIds);
};

const parseTheme = (theme: string | string[] | undefined): ThemeTypeVariant => {
  if (theme === ThemeType.Dark || theme === ThemeType.Sepia) return theme as ThemeTypeVariant;
  return ThemeType.Light;
};

const parseRangeEnd = (
  to: string | string[] | undefined,
  fromNum: number,
): { rangeEnd: number | undefined; isValid: boolean } => {
  if (to === undefined || to === '') return { rangeEnd: undefined, isValid: true };
  const toNum = parseStrictPositiveInt(to, 1, MAX_VERSE);
  if (toNum === null || toNum < fromNum) return { rangeEnd: undefined, isValid: false };
  return { rangeEnd: toNum > fromNum ? toNum : undefined, isValid: true };
};

const handleWidgetError = (res: NextApiResponse<ApiResponse>, error: unknown): void => {
  if (error instanceof WidgetInputError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  res.status(500).json({ error: 'Failed to fetch verse data' });
};

const buildWidgetOptions = (
  query: NextApiRequest['query'],
): Parameters<typeof getAyahWidgetData>[0] | { error: string } => {
  const { chapter, from, to, translations, theme } = query;
  const chapterNum = parseStrictPositiveInt(chapter, 1, MAX_CHAPTER);
  const fromNum = parseStrictPositiveInt(from, 1, MAX_VERSE);
  if (chapterNum === null || fromNum === null) {
    return { error: 'Invalid chapter or from params' };
  }
  const { rangeEnd, isValid } = parseRangeEnd(to, fromNum);
  if (!isValid) {
    return { error: 'Invalid to param' };
  }
  return {
    ayah: `${chapterNum}:${fromNum}`,
    rangeEnd,
    translationIds: parseTranslationIds(translations),
    theme: parseTheme(theme),
    locale: 'en',
    lp: true,
    mergeVerses: true,
    showTafsirs: false,
    showReflections: false,
    showLessons: false,
    showAnswers: false,
  };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>,
): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const options = buildWidgetOptions(req.query);
  if ('error' in options) {
    res.status(400).json(options);
    return;
  }
  try {
    const data = await getAyahWidgetData(options);
    res.status(200).json(data);
  } catch (error) {
    handleWidgetError(res, error);
  }
}
