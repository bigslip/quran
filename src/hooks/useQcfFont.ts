import { useCallback, useEffect, useRef } from 'react';

import { useDispatch, useSelector } from 'react-redux';

import useThemeDetector from './useThemeDetector';

import { selectLoadedFontFaces, addLoadedFontFace } from '@/redux/slices/QuranReader/font-faces';
import { QuranFont } from '@/types/QuranReader';
import {
  getFontFaceNameForPage,
  getPagesByVerses,
  getQCFFontFaceSource,
  isQCFFont,
} from '@/utils/fontFaceHelper';
import Verse from 'types/Verse';

const globalFetchingFonts = new Set<string>();
const globalLoadedFonts = new Set<string>();

/**
 * This hook manually request the browser to download the font for each page
 * of QCF's V1 and V2 Mushafs. After each resource has been downloaded, we
 * store it in redux so that VerseText can use it to determine whether the fallback
 * text and font should be font or not.
 *
 * Notes, loaded font is reset every time the user switch the font
 * see src/components/Navbar/SettingsDrawer/QuranFontSection.tsx
 *
 * @param {QuranFont} quranFont
 * @param {Verse[]} verses
 */
const useQcfFont = (quranFont: QuranFont, verses: Verse[]) => {
  const dispatch = useDispatch();
  const isFontQCF = isQCFFont(quranFont);
  const loadedFonts = useSelector(selectLoadedFontFaces);
  const loadedFontsRef = useRef(loadedFonts);
  loadedFontsRef.current = loadedFonts;
  const isLoadedFontsEmpty = loadedFonts.length === 0;
  const { themeVariant } = useThemeDetector();

  const onFontLoaded = useCallback(
    (fontFaceSource: string, fontFaceName: string) => {
      globalLoadedFonts.add(fontFaceSource);
      dispatch(addLoadedFontFace(fontFaceName));
    },
    [dispatch],
  );

  const loadPageFont = useCallback(
    (pageNumber: number) => {
      const fontFaceName = getFontFaceNameForPage(quranFont, pageNumber);
      const fontFaceSource = getQCFFontFaceSource(quranFont, pageNumber, themeVariant);

      if (globalLoadedFonts.has(fontFaceSource)) {
        if (!loadedFontsRef.current.includes(fontFaceName)) {
          dispatch(addLoadedFontFace(fontFaceName));
        }
        return;
      }

      if (globalFetchingFonts.has(fontFaceSource)) {
        return;
      }

      globalFetchingFonts.add(fontFaceSource);
      const fontFace = new FontFace(fontFaceName, fontFaceSource);
      fontFace.display = 'block';
      document.fonts.add(fontFace);

      fontFace
        .load()
        .then(() => onFontLoaded(fontFaceSource, fontFaceName))
        .catch(() => undefined)
        .finally(() => {
          globalFetchingFonts.delete(fontFaceSource);
        });
    },
    [dispatch, onFontLoaded, quranFont, themeVariant],
  );

  // listen to changes in verses (this is due to infinite scrolling fetching more verses).
  useEffect(() => {
    if (
      !isFontQCF ||
      verses.length === 0 ||
      typeof document === 'undefined' ||
      !('fonts' in document) ||
      typeof FontFace === 'undefined'
    ) {
      return;
    }

    getPagesByVerses(verses).forEach(loadPageFont);
  }, [verses, isFontQCF, loadPageFont, isLoadedFontsEmpty]);
};

export default useQcfFont;
