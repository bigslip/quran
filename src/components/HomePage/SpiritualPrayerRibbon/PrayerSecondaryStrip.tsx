import React, { useCallback, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import { SecondaryMilestoneItem } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

interface PrayerSecondaryStripProps {
  milestones: SecondaryMilestoneItem[];
}

const PrayerSecondaryStrip: React.FC<PrayerSecondaryStripProps> = ({ milestones }) => {
  const { t } = useTranslation('home');
  const [isExpanded, setIsExpanded] = useState(false);
  const sunriseItem = milestones.find((item) => item.key === 'sunrise');
  const handleToggle = useCallback(() => setIsExpanded((prev) => !prev), []);

  return (
    <div className={styles.secondaryStrip}>
      <div className={styles.secondaryStripRow}>
        {sunriseItem && (
          <div className={styles.sunriseSummary} data-testid="prayer-sunrise-pill">
            <span className={styles.sunriseSummaryLabel}>{t('prayer-sunrise')}</span>
            <span className={styles.sunriseSummaryTime}>{sunriseItem.time}</span>
          </div>
        )}
        <button
          type="button"
          className={styles.allTimesTrigger}
          onClick={handleToggle}
          aria-expanded={isExpanded}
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
      {isExpanded && (
        <div
          className={styles.allTimesPanel}
          role="region"
          aria-label={t('prayer-more-times')}
          data-testid="prayer-all-times-panel"
        >
          {milestones.map((item) => (
            <div
              key={item.key}
              className={styles.secondaryTimeChip}
              data-testid={`milestone-${item.key}`}
            >
              <span className={styles.secondaryTimeLabel}>{t(item.translationKey)}</span>
              <span className={styles.secondaryTimeValue}>{item.time}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default React.memo(PrayerSecondaryStrip);
