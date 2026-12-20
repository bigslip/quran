/* eslint-disable react-func/max-lines-per-function */
import { describe, expect, it } from 'vitest';

import {
  getLanguageFlag,
  getLanguageNativeName,
  getLanguageHeaderTitle,
  getTranslationNativeName,
  getTranslationSecondaryName,
} from './translationInfo';

import AvailableTranslation from 'types/AvailableTranslation';

describe('translationInfo', () => {
  describe('getLanguageFlag', () => {
    it('returns correct country flags for major languages', () => {
      expect(getLanguageFlag('persian')).toBe('🇮🇷');
      expect(getLanguageFlag('farsi')).toBe('🇮🇷');
      expect(getLanguageFlag('arabic')).toBe('🇸🇦');
      expect(getLanguageFlag('english')).toBe('🇬🇧');
      expect(getLanguageFlag('turkish')).toBe('🇹🇷');
      expect(getLanguageFlag('urdu')).toBe('🇵🇰');
      expect(getLanguageFlag('russian')).toBe('🇷🇺');
      expect(getLanguageFlag('french')).toBe('🇫🇷');
      expect(getLanguageFlag('german')).toBe('🇩🇪');
      expect(getLanguageFlag('bengali')).toBe('🇧🇩');
      expect(getLanguageFlag('indonesian')).toBe('🇮🇩');
    });

    it('returns globe fallback for unknown language', () => {
      expect(getLanguageFlag('unknown_lang')).toBe('🌐');
      expect(getLanguageFlag('')).toBe('🌐');
    });
  });

  describe('getLanguageNativeName', () => {
    it('returns native endonyms', () => {
      expect(getLanguageNativeName('persian')).toBe('فارسی');
      expect(getLanguageNativeName('arabic')).toBe('العربية');
      expect(getLanguageNativeName('russian')).toBe('Русский');
      expect(getLanguageNativeName('turkish')).toBe('Türkçe');
      expect(getLanguageNativeName('urdu')).toBe('اردو');
    });
  });

  describe('getLanguageHeaderTitle', () => {
    it('formats group titles with flag and native name', () => {
      expect(getLanguageHeaderTitle('persian')).toBe('🇮🇷 Persian (فارسی)');
      expect(getLanguageHeaderTitle('arabic')).toBe('🇸🇦 Arabic (العربية)');
      expect(getLanguageHeaderTitle('english')).toBe('🇬🇧 English');
      expect(getLanguageHeaderTitle('turkish')).toBe('🇹🇷 Turkish (Türkçe)');
    });
  });

  describe('getTranslationNativeName', () => {
    it('returns native translator name for Persian', () => {
      const makarem: AvailableTranslation = {
        id: 841,
        name: 'Naser Makarem Shirazi',
        languageName: 'persian',
      };
      expect(getTranslationNativeName(makarem)).toBe('ناصر مکارم شیرازی');

      const ansarian: AvailableTranslation = {
        id: 842,
        name: 'Hussain Ansarian',
        languageName: 'persian',
      };
      expect(getTranslationNativeName(ansarian)).toBe('حسین انصاریان');

      const fooladvand: AvailableTranslation = {
        id: 843,
        name: 'Mohammad Mahdi Fooladvand',
        languageName: 'persian',
      };
      expect(getTranslationNativeName(fooladvand)).toBe('محمدمهدی فولادوند');

      const ghomshei: AvailableTranslation = {
        id: 844,
        name: 'Mahdi Elahi Ghomshei',
        languageName: 'persian',
      };
      expect(getTranslationNativeName(ghomshei)).toBe('مهدی الهی قمشه‌ای');

      const taji: AvailableTranslation = {
        id: 29,
        name: 'Hussein Taji Kal Dari',
        languageName: 'persian',
      };
      expect(getTranslationNativeName(taji)).toBe('حسین تاجی کله‌داری');
    });

    it('returns native translator name for English Shia translation', () => {
      const translation: AvailableTranslation = {
        id: 860,
        name: "Ali Quli Qara'i",
        languageName: 'english',
      };
      expect(getTranslationNativeName(translation)).toBe("Ali Quli Qara'i");
    });

    it('returns native translator name for Urdu Shia translation', () => {
      const translation: AvailableTranslation = {
        id: 862,
        name: 'Allamah Syed Zeeshan Haider Jawadi',
        languageName: 'urdu',
      };
      expect(getTranslationNativeName(translation)).toBe('علامہ سید ذیشان حیدر جوادی');
    });

    it('returns fallback for unmapped ID', () => {
      const translation: AvailableTranslation = {
        id: 9999,
        name: 'Custom Translation',
        languageName: 'english',
      };
      expect(getTranslationNativeName(translation)).toBe('Custom Translation');
    });
  });

  describe('getTranslationSecondaryName', () => {
    it('returns secondary name when English differs from native', () => {
      const translation: AvailableTranslation = {
        id: 29,
        name: 'Hussein Taji Kal Dari',
        languageName: 'persian',
      };
      expect(getTranslationSecondaryName(translation)).toBe('Hussein Taji Kal Dari');
    });
  });
});
