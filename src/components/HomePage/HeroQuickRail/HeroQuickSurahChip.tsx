import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './HeroQuickRail.module.scss';

import Link from '@/dls/Link/Link';
import MoonOutlineIcon from '@/icons/moon-outline.svg';

export interface QuickSurahChipItem {
  key: 'yaseen' | 'mulk' | 'kahf';
  href: string;
  glyphCode: string;
  labelKey: string;
  defaultLabel: string;
}

export interface HeroQuickSurahChipProps {
  chip: QuickSurahChipItem;
  showFridayMarker: boolean;
  showNightMarker: boolean;
  onSelect: (surahKey: string) => void;
}

const HeroQuickSurahChip: React.FC<HeroQuickSurahChipProps> = React.memo(
  ({ chip, showFridayMarker, showNightMarker, onSelect }): JSX.Element => {
    const { t } = useTranslation('home');

    return (
      <Link
        href={chip.href}
        className={classNames(styles.surahChip, {
          [styles.surahChipHighlighted]: showFridayMarker || showNightMarker,
        })}
        onClick={() => onSelect(chip.key)}
        data-testid={`hero-quick-chip-${chip.key}`}
      >
        <span className={styles.calligraphyGlyph} translate="no" aria-hidden="true">
          {chip.glyphCode}
        </span>
        <span className={styles.chipLabel}>
          {t(chip.labelKey, null, { default: chip.defaultLabel })}
        </span>
        {showFridayMarker && (
          <>
            <span className={styles.markerDot} aria-hidden="true" />
            <span className={styles.contextMarker} data-testid="quick-rail-friday-marker">
              {t('hero.friday-marker', null, { default: 'Friday' })}
            </span>
            <svg
              className={styles.fridayStarDot}
              viewBox="0 0 12 12"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M6 0.75L7.48 4.16L11.2 4.52L8.38 6.96L9.22 10.6L6 8.68L2.78 10.6L3.62 6.96L0.8 4.52L4.52 4.16L6 0.75Z" />
            </svg>
          </>
        )}
        {showNightMarker && (
          <>
            <span className={styles.markerDot} aria-hidden="true" />
            <span className={styles.contextMarker} data-testid="quick-rail-night-marker">
              <span className={styles.nightCrescent} aria-hidden="true">
                <MoonOutlineIcon />
              </span>
              {t('hero.night-marker', null, { default: 'Night' })}
            </span>
          </>
        )}
      </Link>
    );
  },
);

HeroQuickSurahChip.displayName = 'HeroQuickSurahChip';

export default HeroQuickSurahChip;
