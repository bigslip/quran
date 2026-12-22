import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import { formatCountdownText, METHOD_TRANSLATION_KEY } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

import { GradualSpacing } from '@/components/ui/gradual-spacing';
import { CalculationMethodId, ObligatoryPrayerKey } from '@/utils/prayer/types';

interface PrayerHeaderPlaqueProps {
  hijriDate: string;
  secondaryDate: string;
  locationDisplayName: string;
  resolvedMethod: CalculationMethodId;
  nextPrayerKey: ObligatoryPrayerKey;
  nextPrayerRemainingMs: number;
  onOpenLocationModal: () => void;
}

const PrayerHeaderPlaque: React.FC<PrayerHeaderPlaqueProps> = ({
  hijriDate,
  secondaryDate,
  locationDisplayName,
  resolvedMethod,
  nextPrayerKey,
  nextPrayerRemainingMs,
  onOpenLocationModal,
}) => {
  const { t, lang } = useTranslation('home');
  const methodLabel = t(METHOD_TRANSLATION_KEY[resolvedMethod]);
  const countdownText = formatCountdownText(nextPrayerRemainingMs, lang, t);

  return (
    <div className={styles.headerPlaque}>
      <div className={styles.dateBlock}>
        <span className={styles.crescentIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />
          </svg>
        </span>
        <div className={styles.dateDetails}>
          <span className={styles.hijriDate} data-testid="prayer-hijri-date">
            {hijriDate}
          </span>
          <span className={styles.gregorianDate} data-testid="prayer-secondary-date">
            {secondaryDate}
          </span>
        </div>
      </div>

      <div className={styles.centerBlock}>
        <div className={styles.titleBlock}>
          <GradualSpacing
            text={t('prayer-sanctuary-title', { defaultValue: 'DAILY PRAYER SANCTUARY' })}
            as="h2"
            containerClassName={styles.sanctuaryHeading}
            duration={0.4}
            delayMultiple={0.02}
          />
        </div>
        <button
          type="button"
          className={styles.locationTrigger}
          onClick={onOpenLocationModal}
          aria-label={t('prayer-change-location')}
          data-testid="prayer-location-trigger"
        >
          <svg
            className={styles.locationPinIcon}
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
            <circle cx="12" cy="11" r="2.2" />
          </svg>
          <span className={styles.locationName} data-testid="prayer-location-name">
            {locationDisplayName}
          </span>
          <span className={styles.locationSeparator} aria-hidden="true">
            ·
          </span>
          <span className={styles.locationMethod} data-testid="prayer-method-name">
            {methodLabel}
          </span>
          <svg
            className={styles.chevronIcon}
            viewBox="0 0 20 20"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className={styles.countdownBadge}>
        <span className={styles.countdownLabel}>
          {t('next-prayer-prefix', { defaultValue: 'Next' })}
          {': '}
          <strong>{t(`prayer-${nextPrayerKey}`)}</strong>
        </span>
        <span className={styles.countdownTimer} data-testid="prayer-countdown-timer">
          {t('in-time', { time: countdownText })}
        </span>
      </div>
    </div>
  );
};

export default React.memo(PrayerHeaderPlaque);
