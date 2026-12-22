import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import { PrayerArchData } from './prayerRibbonHelpers';
import styles from './SpiritualPrayerRibbon.module.scss';

import { ObligatoryPrayerKey } from '@/utils/prayer/types';

interface PrayerMobileNavProps {
  prayers: PrayerArchData[];
  onSelectPrayer: (prayerId: ObligatoryPrayerKey) => void;
}

const PrayerMobileNav: React.FC<PrayerMobileNavProps> = ({ prayers, onSelectPrayer }) => {
  const { t } = useTranslation('home');
  return (
    <div className={styles.mobileNav} role="navigation" aria-label={t('prayer-sanctuary-title')}>
      {prayers.map((prayer) => {
        const label = t(`prayer-${prayer.id}`, { defaultValue: prayer.defaultName });
        return (
          <button
            key={prayer.id}
            type="button"
            className={classNames(styles.mobileJumpPill, {
              [styles.mobileJumpCurrent]: prayer.status === 'current',
              [styles.mobileJumpNext]: prayer.status === 'next',
            })}
            onClick={() => onSelectPrayer(prayer.id)}
            aria-label={t('prayer-jump-to', { prayer: label })}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

export default React.memo(PrayerMobileNav);
