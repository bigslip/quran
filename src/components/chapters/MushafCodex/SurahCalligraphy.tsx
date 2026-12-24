import React from 'react';

import classNames from 'classnames';

import styles from './SurahCalligraphy.module.scss';

export interface SurahCalligraphyProps {
  chapterId: string | number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Format a chapter ID into the 3-digit zero-padded glyph code expected by the `surahnames` font.
 *
 * @param {string | number} chapterId - Surah identifier (1-114).
 * @returns {string} Zero-padded 3-character glyph code (e.g. '001', '018', '114').
 */
export const formatSurahGlyphCode = (chapterId: string | number): string =>
  String(chapterId).trim().padStart(3, '0');

const SurahCalligraphy: React.FC<SurahCalligraphyProps> = ({
  chapterId,
  size = 'md',
  className,
}): JSX.Element => {
  const glyphCode = formatSurahGlyphCode(chapterId);

  return (
    <span
      className={classNames(styles.calligraphy, styles[size], className)}
      translate="no"
      aria-hidden="true"
    >
      {glyphCode}
    </span>
  );
};

export default SurahCalligraphy;
