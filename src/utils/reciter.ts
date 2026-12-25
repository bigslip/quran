import Fuse from 'fuse.js';

import SearchQuerySource from '@/types/SearchQuerySource';
import { makeCDNUrl } from '@/utils/cdn';
import { logEmptySearchResults } from '@/utils/eventLogger';
import Reciter from 'types/Reciter';

/**
 * Verified local portrait assets in `public/images/reciters/`.
 * Any reciter ID not in this map falls back to a non-empty `profilePicture`
 * or `null` (monogram) so missing images never emit 404 console errors.
 */
export const RECITER_PORTRAIT_MAP: Record<number, string> = {
  1: '/images/reciters/1.jpg',
  2: '/images/reciters/2.jpeg',
  3: '/images/reciters/3.jpeg',
  4: '/images/reciters/4.jpg',
  5: '/images/reciters/5.jpg',
  6: '/images/reciters/6.jpg',
  7: '/images/reciters/7.jpg',
  9: '/images/reciters/9.jpg',
  10: '/images/reciters/10.jpg',
  12: '/images/reciters/12.jpg',
  161: '/images/reciters/161.jpg',
};

const HONORIFIC_PREFIX_REGEX =
  /^(استاد|الشیخ|الشيخ|القارئ|Sheikh|Shaykh|Qari|Ustad|Ostadh|Dr\.?)\s+/i;
const ARABIC_SCRIPT_REGEX = /[\u0600-\u06FF]/;

/**
 * Fuzzy-filter reciters across name, localized name, language, qirat, and style.
 *
 * @param {Reciter[]} reciters
 * @param {string} searchQuery
 * @param {SearchQuerySource} [source]
 * @returns {Reciter[]}
 */
export const filterReciters = (
  reciters: Reciter[],
  searchQuery: string,
  source: SearchQuerySource = SearchQuerySource.TranslationSettingsDrawer,
): Reciter[] => {
  const trimmedQuery = searchQuery.trim();
  if (!trimmedQuery) {
    return reciters;
  }

  const fuse = new Fuse(reciters, {
    keys: [
      'name',
      'languageName',
      'translatedName.name',
      'translated_name.name',
      'qirat.name',
      'style.name',
      'recitationStyle',
    ],
    threshold: 0.3,
  });

  const filteredReciters = fuse.search(trimmedQuery).map(({ item }) => item);
  if (!filteredReciters.length) {
    logEmptySearchResults({
      query: trimmedQuery,
      source,
    });
  }
  return filteredReciters;
};

/**
 * Resolve a safe portrait URL for a reciter, returning `null` when unavailable
 * so callers can immediately render a monogram without triggering a 404.
 *
 * @param {Reciter | null | undefined} reciter
 * @returns {string | null}
 */
export const getReciterPortraitUrl = (reciter?: Reciter | null): string | null => {
  if (!reciter) {
    return null;
  }

  const mappedLocalPortrait = RECITER_PORTRAIT_MAP[reciter.id];
  if (mappedLocalPortrait) {
    return mappedLocalPortrait;
  }

  const rawProfilePicture = (reciter.profilePicture || reciter.profile_picture || '').trim();
  if (!rawProfilePicture) {
    return null;
  }

  if (
    rawProfilePicture.startsWith('http://') ||
    rawProfilePicture.startsWith('https://') ||
    rawProfilePicture.startsWith('/')
  ) {
    return rawProfilePicture;
  }

  return makeCDNUrl(rawProfilePicture) || null;
};

/**
 * Return the preferred localized display name for a reciter.
 *
 * @param {Reciter | null | undefined} reciter
 * @returns {string}
 */
export const getReciterDisplayName = (reciter?: Reciter | null): string =>
  reciter?.translatedName?.name || reciter?.translated_name?.name || reciter?.name || '';

/**
 * Return the localized recitation style name if present.
 *
 * @param {Reciter | null | undefined} reciter
 * @returns {string}
 */
export const getReciterStyleName = (reciter?: Reciter | null): string =>
  (reciter?.style?.name || reciter?.recitationStyle || reciter?.recitation_style || '').trim();

/**
 * Derive crisp initials for the reciter monogram fallback.
 * Uses a single letter for Arabic/Persian/Urdu scripts so connected characters stay legible,
 * and up to two initials for Latin-script names.
 *
 * @param {string} name
 * @returns {string}
 */
export const getReciterInitials = (name: string): string => {
  const cleaned = name.replace(HONORIFIC_PREFIX_REGEX, '').trim() || name.trim();
  if (!cleaned) {
    return 'Q';
  }

  if (ARABIC_SCRIPT_REGEX.test(cleaned)) {
    return cleaned.charAt(0);
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }

  const firstInitial = words[0].charAt(0);
  const lastInitial = words[words.length - 1].replace(/^[^a-zA-Z0-9]+/, '').charAt(0);
  return `${firstInitial}${lastInitial || ''}`.toUpperCase();
};
