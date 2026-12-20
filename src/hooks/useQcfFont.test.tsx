import React from 'react';

import { cleanup, render, waitFor } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useQcfFont from './useQcfFont';
import useThemeDetector from './useThemeDetector';

import { addLoadedFontFace } from '@/redux/slices/QuranReader/font-faces';
import ThemeType from '@/redux/types/ThemeType';
import { QuranFont } from '@/types/QuranReader';
import * as deviceDetector from '@/utils/device-detector';
import Verse from 'types/Verse';

vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

vi.mock('./useThemeDetector', () => ({
  default: vi.fn(),
}));

vi.mock('@/utils/device-detector', () => ({
  isFirefox: vi.fn(),
}));

const Probe = ({ font, verses }: { font: QuranFont; verses: Verse[] }) => {
  useQcfFont(font, verses);
  return null;
};

describe('useQcfFont', () => {
  const dispatchMock = vi.fn();
  const createdFontFaces: Array<{ family: string; source: string }> = [];
  const originalFontFace = globalThis.FontFace;
  const originalDocumentFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

  beforeEach(() => {
    dispatchMock.mockReset();
    createdFontFaces.length = 0;

    vi.mocked(useDispatch).mockReturnValue(dispatchMock);
    vi.mocked(useSelector).mockReturnValue([]);
    vi.mocked(deviceDetector.isFirefox).mockReturnValue(true);
    vi.mocked(useThemeDetector).mockReturnValue({
      isDarkTheme: false,
      settingsTheme: { type: ThemeType.Auto },
      themeVariant: ThemeType.Light,
    });

    class MockFontFace {
      family: string;

      source: string;

      display = 'auto';

      constructor(family: string, source: string) {
        this.family = family;
        this.source = source;
        createdFontFaces.push({ family, source });
      }

      load = vi.fn().mockResolvedValue(this);
    }

    globalThis.FontFace = MockFontFace as unknown as typeof FontFace;
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { add: vi.fn() },
    });
  });

  afterEach(() => {
    cleanup();
    globalThis.FontFace = originalFontFace;
    if (originalDocumentFonts) {
      Object.defineProperty(document, 'fonts', originalDocumentFonts);
    } else {
      delete (document as unknown as { fonts?: unknown }).fonts;
    }
    vi.restoreAllMocks();
  });

  it('reloads Firefox TajweedV4 dark font when themeVariant transitions from light to dark', async () => {
    const verses = [{ pageNumber: 12 }] as Verse[];

    const { rerender } = render(<Probe font={QuranFont.TajweedV4} verses={verses} />);

    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(addLoadedFontFace('p12-v4'));
    });
    expect(createdFontFaces).toHaveLength(1);
    expect(createdFontFaces[0].source).toContain('/fonts/quran/hafs/v4/colrv1/');

    vi.mocked(useThemeDetector).mockReturnValue({
      isDarkTheme: true,
      settingsTheme: { type: ThemeType.Auto },
      themeVariant: ThemeType.Dark,
    });

    rerender(<Probe font={QuranFont.TajweedV4} verses={verses} />);

    await waitFor(() => {
      expect(createdFontFaces).toHaveLength(2);
    });
    expect(createdFontFaces[1].family).toBe('p12-v4');
    expect(createdFontFaces[1].source).toContain('/fonts/quran/hafs/v4/ot-svg/dark/');
  });

  it('re-syncs Redux without re-downloading when loadedFonts is reset for an already-loaded source', async () => {
    const verses = [{ pageNumber: 13 }] as Verse[];

    const { rerender } = render(<Probe font={QuranFont.MadaniV1} verses={verses} />);

    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(addLoadedFontFace('p13-v1'));
    });
    expect(createdFontFaces).toHaveLength(1);

    // Simulate populated Redux state followed by resetLoadedFontFaces()
    vi.mocked(useSelector).mockReturnValue(['p13-v1']);
    rerender(<Probe font={QuranFont.MadaniV1} verses={verses} />);
    dispatchMock.mockClear();

    vi.mocked(useSelector).mockReturnValue([]);
    rerender(<Probe font={QuranFont.MadaniV1} verses={verses} />);

    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(addLoadedFontFace('p13-v1'));
    });
    expect(createdFontFaces).toHaveLength(1);
  });
});
