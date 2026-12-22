import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import styles from './SpiritualPrayerRibbon.module.scss';

import { PrayerMilestoneStatus } from '@/utils/prayer/types';

interface PrayerArchMedallionProps {
  time: string;
  status: PrayerMilestoneStatus;
}

const PrayerArchMedallion: React.FC<PrayerArchMedallionProps> = ({ time, status }) => {
  const { t } = useTranslation('home');
  return (
    <div className={styles.medallionWrapper}>
      <div className={styles.goldMedallion}>
        <svg
          className={styles.medallionSparkle}
          viewBox="0 0 16 16"
          width="12"
          height="12"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 1l1.8 5.2L15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8L8 1Z" />
        </svg>
        <span className={styles.medallionTime}>{time}</span>
      </div>
      {status === 'next' && (
        <span className={styles.nextPillBadge} data-testid="next-prayer-badge">
          <svg
            className={styles.nextPillIcon}
            viewBox="0 0 16 16"
            width="10"
            height="10"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8 1l1.8 5.2L15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8L8 1Z" />
          </svg>
          <span>{t('next-prayer-prefix', { defaultValue: 'Next' })}</span>
        </span>
      )}
      {status === 'current' && (
        <span className={styles.currentPillBadge} data-testid="current-prayer-badge">
          {t('prayer-status-now', { defaultValue: 'Now' })}
        </span>
      )}
    </div>
  );
};

export default React.memo(PrayerArchMedallion);
