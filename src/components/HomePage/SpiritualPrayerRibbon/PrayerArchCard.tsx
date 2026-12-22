import React, { useCallback, useState } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import PrayerArchFooter from './PrayerArchFooter';
import PrayerArchFrame from './PrayerArchFrame';
import PrayerArchMedallion from './PrayerArchMedallion';
import PrayerEmblemIcon from './PrayerEmblemIcon';
import { PrayerArchData } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

export type { PrayerArchData };

interface PrayerArchCardProps {
  prayer: PrayerArchData;
  isStaggered?: boolean;
  cardRef?: (element: HTMLDivElement | null) => void;
}

const PrayerArchCard: React.FC<PrayerArchCardProps> = ({ prayer, isStaggered, cardRef }) => {
  const { t, lang } = useTranslation('home');
  const [isShowingVirtue, setIsShowingVirtue] = useState(false);
  const isArabic = lang === 'ar';
  const handleToggleVirtue = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setIsShowingVirtue((prev) => !prev);
  }, []);
  const wrapperClass = classNames(styles.archCardWrapper, {
    [styles.staggered]: isStaggered,
    [styles.isPassedPrayer]: prayer.status === 'passed',
    [styles.isCurrentPrayer]: prayer.status === 'current',
    [styles.isNextPrayer]: prayer.status === 'next',
    [styles.showingVirtue]: isShowingVirtue,
  });
  return (
    <div
      ref={cardRef}
      className={wrapperClass}
      role="listitem"
      data-testid="prayer-arch-card"
      data-prayer-id={prayer.id}
      data-status={prayer.status}
    >
      <PrayerArchFrame />
      <div className={styles.archContent}>
        <div className={styles.topEmblem} aria-hidden="true">
          <PrayerEmblemIcon prayerId={prayer.id} />
        </div>
        <div className={styles.archHeader}>
          <h3 className={styles.archTitle}>
            {t(`prayer-${prayer.id}`, { defaultValue: prayer.defaultName })}
          </h3>
          {!isArabic && (
            <span className={styles.archSub}>
              {t(`prayer-${prayer.id}-sub`, { defaultValue: prayer.defaultSub })}
            </span>
          )}
          {!isArabic && <span className={styles.archArabic}>{prayer.arabicName}</span>}
        </div>
        <PrayerArchMedallion time={prayer.time} status={prayer.status} />
        <PrayerArchFooter
          prayer={prayer}
          isShowingVirtue={isShowingVirtue}
          onToggleVirtue={handleToggleVirtue}
        />
      </div>
    </div>
  );
};

export default React.memo(PrayerArchCard);
