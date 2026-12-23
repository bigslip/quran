import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import { formatCountdownText, METHOD_TRANSLATION_KEY, PrayerArchData } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

import { CalculationMethodId, ObligatoryPrayerKey } from '@/utils/prayer/types';

export interface PrayerHorizonBarProps {
  locationDisplayName: string;
  resolvedMethod: CalculationMethodId;
  prayers: PrayerArchData[];
  nextPrayerKey: ObligatoryPrayerKey;
  nextPrayerRemainingMs: number;
  isExpanded: boolean;
  panelId: string;
  onOpenLocationModal: () => void;
  onToggleExpanded: () => void;
}

const PrayerHorizonBar: React.FC<PrayerHorizonBarProps> = ({
  locationDisplayName,
  resolvedMethod,
  prayers,
  nextPrayerKey,
  nextPrayerRemainingMs,
  isExpanded,
  panelId,
  onOpenLocationModal,
  onToggleExpanded,
}): JSX.Element => {
  const { t, lang } = useTranslation('home');
  const methodLabel = t(METHOD_TRANSLATION_KEY[resolvedMethod]);
  const countdownText = formatCountdownText(nextPrayerRemainingMs, lang, t);

  return (
    <div className={styles.horizonBar} data-testid="prayer-horizon-bar">
      <button
        type="button"
        className={styles.locationTrigger}
        onClick={onOpenLocationModal}
        title={`${locationDisplayName} · ${methodLabel}`}
        data-testid="prayer-location-trigger"
      >
        <svg
          className={styles.locationPinIcon}
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
        <span className={styles.locationMeta}>
          <span className={styles.locationName} data-testid="prayer-location-name">
            {locationDisplayName}
          </span>
          <span className={styles.locationMethod} data-testid="prayer-method-name">
            {methodLabel}
          </span>
        </span>
        <span className={styles.srOnly}>{t('prayer-change-location')}</span>
      </button>

      <ul
        className={styles.horizonPrayers}
        aria-label={t('prayer-sanctuary-title', null, { default: 'Prayer times' })}
      >
        {prayers.map((prayer) => {
          const isNext = prayer.id === nextPrayerKey;
          const isCurrent = prayer.status === 'current' && !isNext;
          const isPassed = prayer.status === 'passed' && !isNext;
          const label = t(`prayer-${prayer.id}`, null, { default: prayer.defaultName });

          return (
            <li
              key={prayer.id}
              className={classNames(styles.horizonItem, {
                [styles.horizonItemNext]: isNext,
                [styles.horizonItemCurrent]: isCurrent,
                [styles.horizonItemPassed]: isPassed,
              })}
              data-testid="prayer-horizon-item"
              data-prayer-id={prayer.id}
              data-status={prayer.status}
            >
              <span className={styles.horizonName}>{label}</span>
              <span className={styles.horizonTime} data-testid={`prayer-time-${prayer.id}`}>
                {prayer.time}
              </span>
              {isNext && (
                <>
                  <span className={styles.horizonDot} aria-hidden="true">
                    ·
                  </span>
                  <span className={styles.horizonCountdown} data-testid="prayer-countdown-timer">
                    {t('in-time', { time: countdownText })}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className={styles.allTimesTrigger}
        onClick={onToggleExpanded}
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? panelId : undefined}
        data-testid="prayer-all-times-toggle"
      >
        <span>{t('prayer-more-times')}</span>
        <svg
          className={isExpanded ? styles.chevronRotated : styles.chevronIcon}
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
  );
};

export default React.memo(PrayerHorizonBar);
