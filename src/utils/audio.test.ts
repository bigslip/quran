/* eslint-disable react-func/max-lines-per-function */
import { afterEach, describe, expect, it } from 'vitest';

import {
  getChapterAudioUrl,
  getWordByWordAudioUrl,
  getWordByWordCdnAudioUrl,
  LOCAL_WBW_AUDIO_BASE_URL,
  QURANCDN_AUDIO_BASE_URL,
} from './audio';

describe('Word-by-word Audio Utils', () => {
  const originalCdnFallback = process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK;

  afterEach(() => {
    if (originalCdnFallback === undefined) {
      delete process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK;
    } else {
      process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK = originalCdnFallback;
    }
  });

  it('generates local project audio URLs by default', () => {
    delete process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK;
    const url = getWordByWordAudioUrl(1, 1, 1);
    expect(url).toBe(`${LOCAL_WBW_AUDIO_BASE_URL}001_001_001.mp3`);
  });

  it('generates padded local audio URLs for multidigit chapters, verses, and words', () => {
    const url = getWordByWordAudioUrl(2, 255, 12);
    expect(url).toBe(`${LOCAL_WBW_AUDIO_BASE_URL}002_255_012.mp3`);
  });

  it('generates remote CDN audio URLs when preferLocal is false', () => {
    const url = getWordByWordAudioUrl(1, 1, 1, false);
    expect(url).toBe(`${QURANCDN_AUDIO_BASE_URL}wbw/001_001_001.mp3`);
  });

  it('generates CDN URLs via getWordByWordCdnAudioUrl helper', () => {
    const url = getWordByWordCdnAudioUrl(36, 1, 1);
    expect(url).toBe(`${QURANCDN_AUDIO_BASE_URL}wbw/036_001_001.mp3`);
  });

  it('uses public CDN only when NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK is explicitly true', () => {
    process.env.NEXT_PUBLIC_USE_CDN_AUDIO_FALLBACK = 'true';
    expect(getWordByWordAudioUrl(1, 1, 1)).toBe('https://audio.qurancdn.com/wbw/001_001_001.mp3');
  });

  it('generates chapter audio URLs for default and custom reciter', () => {
    expect(getChapterAudioUrl(2)).toBe('https://quran.ir/audio/reciters/7/002.mp3');
    expect(getChapterAudioUrl(114, 2)).toBe('https://quran.ir/audio/reciters/2/114.mp3');
  });
});
