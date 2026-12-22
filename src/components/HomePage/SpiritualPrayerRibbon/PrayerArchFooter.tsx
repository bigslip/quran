import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import { PrayerArchData } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

interface PrayerArchFooterProps {
  prayer: PrayerArchData;
  isShowingVirtue: boolean;
  onToggleVirtue: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const PrayerArchFooter: React.FC<PrayerArchFooterProps> = ({
  prayer,
  isShowingVirtue,
  onToggleVirtue,
}) => {
  const { t } = useTranslation('home');
  const label = isShowingVirtue
    ? t('common:close', { defaultValue: 'Close' })
    : t('virtue-pill', { defaultValue: 'Virtue' });

  return (
    <div className={styles.archFooter}>
      {isShowingVirtue ? (
        <div className={styles.virtueBox}>
          <p className={styles.virtueText}>&ldquo;{t(`prayer-virtue-${prayer.id}`)}&rdquo;</p>
          <span className={styles.virtueSource}>{t(`prayer-virtue-source-${prayer.id}`)}</span>
        </div>
      ) : (
        <p className={styles.archDesc}>
          {t(`prayer-${prayer.id}-desc`, { defaultValue: prayer.defaultDesc })}
        </p>
      )}
      {prayer.sunriseTime && (
        <span className={styles.sunriseMeta} data-testid="fajr-sunrise-meta">
          {t('prayer-sunrise-at', { time: prayer.sunriseTime })}
        </span>
      )}
      <button
        type="button"
        className={styles.virtueTrigger}
        onClick={onToggleVirtue}
        aria-expanded={isShowingVirtue}
      >
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
          <path d="M8 1l1.8 5.2L15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8L8 1Z" />
        </svg>
        <span>{label}</span>
      </button>
    </div>
  );
};

export default React.memo(PrayerArchFooter);
