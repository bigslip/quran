/* eslint-disable react-func/max-lines-per-function */
import { describe, expect, it, vi } from 'vitest';

import {
  filterReciters,
  getReciterDisplayName,
  getReciterInitials,
  getReciterPortraitUrl,
  getReciterStyleName,
  RECITER_PORTRAIT_MAP,
} from './reciter';

import { logEmptySearchResults } from '@/utils/eventLogger';
import Reciter from 'types/Reciter';

vi.mock('@/utils/eventLogger', () => ({
  logEmptySearchResults: vi.fn(),
}));

const SAMPLE_RECITERS: Reciter[] = [
  {
    id: 7,
    name: 'Mishari Rashid al-`Afasy',
    translatedName: { name: 'Mishari Rashid al-Afasy', languageName: 'english' },
    style: { name: 'Murattal', languageName: 'english' },
    qirat: { name: 'Hafs', languageName: 'english' },
  },
  {
    id: 9,
    name: 'Mohamed Siddiq al-Minshawi',
    translatedName: { name: 'Mohamed Siddiq al-Minshawi', languageName: 'english' },
    style: { name: 'Mujawwad', languageName: 'english' },
    qirat: { name: 'Hafs', languageName: 'english' },
  },
  {
    id: 201,
    name: 'Shahriar Parhizgar',
    translatedName: { name: 'استاد شهریار پرهیزگار', languageName: 'persian' },
    style: { name: 'ترتیل', languageName: 'persian' },
  },
];

describe('reciter utils', () => {
  describe('filterReciters', () => {
    it('returns original list when query is empty or whitespace', () => {
      expect(filterReciters(SAMPLE_RECITERS, '')).toEqual(SAMPLE_RECITERS);
      expect(filterReciters(SAMPLE_RECITERS, '   ')).toEqual(SAMPLE_RECITERS);
    });

    it('filters reciters by name and style with Fuse.js', () => {
      const byName = filterReciters(SAMPLE_RECITERS, 'Afasy');
      expect(byName.map((r) => r.id)).toEqual([7]);

      const byStyle = filterReciters(SAMPLE_RECITERS, 'Mujawwad');
      expect(byStyle.map((r) => r.id)).toEqual([9]);
    });

    it('logs empty search results when no reciter matches', () => {
      const result = filterReciters(SAMPLE_RECITERS, 'nonexistent-xyz');
      expect(result).toEqual([]);
      expect(logEmptySearchResults).toHaveBeenCalledWith(
        expect.objectContaining({ query: 'nonexistent-xyz' }),
      );
    });
  });

  describe('getReciterPortraitUrl', () => {
    it('returns static local portrait for all 11 mapped reciter IDs', () => {
      expect(Object.keys(RECITER_PORTRAIT_MAP)).toHaveLength(11);
      expect(getReciterPortraitUrl(SAMPLE_RECITERS[0])).toBe('/images/reciters/7.jpg');
      expect(getReciterPortraitUrl(SAMPLE_RECITERS[1])).toBe('/images/reciters/9.jpg');
    });

    it('falls back to non-empty profilePicture and returns null when missing', () => {
      expect(
        getReciterPortraitUrl({
          id: 999,
          name: 'Custom Reciter',
          profilePicture: 'https://cdn.example.com/reciter.jpg',
        }),
      ).toBe('https://cdn.example.com/reciter.jpg');

      expect(
        getReciterPortraitUrl({
          id: 999,
          name: 'Relative Reciter',
          profilePicture: 'images/reciters/custom.jpg',
        }),
      ).toBe('/images/reciters/custom.jpg?v=1');

      expect(getReciterPortraitUrl(SAMPLE_RECITERS[2])).toBeNull();
      expect(getReciterPortraitUrl(null)).toBeNull();
    });
  });

  describe('display helpers', () => {
    it('returns preferred display name and style', () => {
      expect(getReciterDisplayName(SAMPLE_RECITERS[2])).toBe('استاد شهریار پرهیزگار');
      expect(getReciterStyleName(SAMPLE_RECITERS[1])).toBe('Mujawwad');
    });

    it('builds crisp monogram initials for Latin and Arabic/Persian names', () => {
      expect(getReciterInitials('Mishari Rashid al-Afasy')).toBe('MA');
      expect(getReciterInitials('Sheikh Mahmoud Al-Husary')).toBe('MA');
      expect(getReciterInitials('استاد شهریار پرهیزگار')).toBe('ش');
      expect(getReciterInitials('')).toBe('Q');
    });
  });
});
