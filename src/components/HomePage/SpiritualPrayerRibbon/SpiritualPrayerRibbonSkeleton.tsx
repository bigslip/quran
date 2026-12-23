import React from 'react';

import classNames from 'classnames';

import styles from './SpiritualPrayerRibbon.module.scss';

import Skeleton from '@/dls/Skeleton/Skeleton';

const SKELETON_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const SpiritualPrayerRibbonSkeleton: React.FC = (): JSX.Element => (
  <section className={styles.ribbonContainer} aria-busy="true" data-testid="prayer-ribbon-skeleton">
    <div className={classNames(styles.horizonBar, styles.skeletonHorizonBar)}>
      <Skeleton isRounded className={styles.skeletonLocationChip} />
      <div className={styles.skeletonPrayersRow}>
        {SKELETON_KEYS.map((key, index) => (
          <Skeleton
            key={key}
            isRounded
            className={index === 3 ? styles.skeletonNextPill : styles.skeletonPrayerSlot}
          />
        ))}
      </div>
      <Skeleton isRounded className={styles.skeletonToggleChip} />
    </div>
  </section>
);

export default React.memo(SpiritualPrayerRibbonSkeleton);
