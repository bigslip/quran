import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import TazhibCartoucheWing from './TazhibCartoucheWing';
import styles from './TazhibSurahCartouche.module.scss';

import { formatSurahGlyphCode } from '@/components/chapters/MushafCodex/SurahCalligraphy';
import ShamsaRosette from '@/components/HomePage/IlluminatedBackdrop/ShamsaRosette';
import Language from '@/types/Language';
import { formatChapterJuzLabel } from '@/utils/juz';
import { toLocalizedNumber } from '@/utils/locale';
import Chapter from 'types/Chapter';

const SURAH_GLYPH_PREFIX = 'surah';

export interface TazhibSurahCartoucheProps {
  chapterId: string;
  chapterData?: Chapter;
}

/**
 * Illuminated Tazhib Surah Cartouche Banner matching Concept A.
 * Renders symmetric emerald-and-gold arabesque cartouche wings flanking a central
 * manuscript plaque with Arabic calligraphy, localized Surah title, and revelation/ayah/Juz metadata,
 * backed by a subtle 12-point Shamsa rosette watermark.
 *
 * @param {TazhibSurahCartoucheProps} props
 * @returns {JSX.Element}
 */
const TazhibSurahCartouche: React.FC<TazhibSurahCartoucheProps> = ({
  chapterId,
  chapterData,
}): JSX.Element => {
  const { t: tCommon, lang } = useTranslation('common');
  const isArabic = lang === Language.AR;

  const transliteratedName = chapterData?.transliteratedName || '';
  const translatedName = chapterData?.translatedName || '';
  const localizedChapterNumber = toLocalizedNumber(Number(chapterId), lang);
  const localizedVersesCount =
    typeof chapterData?.versesCount === 'number'
      ? toLocalizedNumber(chapterData.versesCount, lang)
      : null;

  const isMakkah = chapterData?.revelationPlace === 'makkah';
  const revelationLabel = chapterData?.revelationPlace
    ? tCommon(isMakkah ? 'meccan' : 'medinan', undefined, {
        default: isMakkah ? 'Meccan' : 'Medinan',
      })
    : null;

  const juzLabel = formatChapterJuzLabel(chapterId, lang);

  // Avoid repeating the Arabic Surah name when lang === Language.AR or translatedName duplicates transliteratedName.
  const hasDistinctTranslatedName =
    !isArabic &&
    Boolean(translatedName) &&
    translatedName.trim().toLowerCase() !== transliteratedName.trim().toLowerCase();

  const surahPrefix = tCommon('surah', undefined, { default: 'Surah' });
  const ayahsLabel = tCommon('ayahs', undefined, { default: 'Ayahs' });
  const juzPrefix = tCommon('juz', undefined, { default: 'Juz' });
  const glyphCode = formatSurahGlyphCode(chapterId);

  const metadataItems: string[] = [];
  if (revelationLabel) {
    metadataItems.push(revelationLabel);
  }
  if (localizedVersesCount) {
    metadataItems.push(`${localizedVersesCount} ${ayahsLabel}`);
  }
  if (juzLabel) {
    metadataItems.push(`${juzPrefix} ${juzLabel}`);
  }

  return (
    <div className={styles.cartoucheWrapper} data-testid="tazhib-surah-cartouche">
      <ShamsaRosette className={styles.shamsaWatermark} />

      <div className={styles.cartoucheFrame}>
        <TazhibCartoucheWing className={styles.wingStart} />

        <div className={styles.plaque}>
          <span className={styles.plaqueInnerRule} aria-hidden="true" />

          {/* Calligraphic Arabic Surah emblem (purely visual so screen readers read h1 once) */}
          <div
            className={styles.calligraphyRow}
            dir="rtl"
            lang="ar"
            translate="no"
            aria-hidden="true"
          >
            <span className={styles.calligraphyPrefix}>{SURAH_GLYPH_PREFIX}</span>
            <span className={styles.calligraphyGlyph}>{glyphCode}</span>
          </div>

          <div className={styles.titleRow} data-testid="chapter-title">
            <h1 className={styles.surahTitle}>{`${surahPrefix} ${transliteratedName}`}</h1>
            {hasDistinctTranslatedName && (
              <>
                <span className={styles.titleDot} aria-hidden="true">
                  ·
                </span>
                <h2 className={styles.translatedName}>{translatedName}</h2>
              </>
            )}
            {isArabic && (
              <>
                <span className={styles.titleDot} aria-hidden="true">
                  ·
                </span>
                <span className={styles.surahNumberBadge}>{localizedChapterNumber}</span>
              </>
            )}
          </div>

          {metadataItems.length > 0 && (
            <p className={styles.metadataRow} data-testid="chapter-metadata">
              {metadataItems.map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 && (
                    <span className={styles.metadataDot} aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </p>
          )}
        </div>

        <TazhibCartoucheWing className={styles.wingEnd} />
      </div>
    </div>
  );
};

export default React.memo(TazhibSurahCartouche);
