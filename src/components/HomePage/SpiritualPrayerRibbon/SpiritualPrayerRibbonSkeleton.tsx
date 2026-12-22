import React from 'react';

import classNames from 'classnames';

import styles from './SpiritualPrayerRibbon.module.scss';

import Skeleton from '@/dls/Skeleton/Skeleton';

const SKELETON_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const SpiritualPrayerRibbonSkeleton: React.FC = () => (
  <section className={styles.ribbonContainer} aria-busy="true" data-testid="prayer-ribbon-skeleton">
    <div className={classNames(styles.headerPlaque, styles.skeletonHeader)}>
      <div className={styles.dateBlock}>
        <Skeleton isRounded className={styles.skeletonCircle} />
        <div className={styles.dateDetails}>
          <Skeleton isRounded className={styles.skeletonDateLine} />
          <Skeleton isRounded className={styles.skeletonSubLine} />
        </div>
      </div>
      <div className={styles.centerBlock}>
        <Skeleton isRounded className={styles.skeletonTitleLine} />
        <Skeleton isRounded className={styles.skeletonLocationPill} />
      </div>
      <Skeleton isRounded className={styles.skeletonCountdownPill} />
    </div>
    <div className={styles.secondaryStrip}>
      <Skeleton isRounded className={styles.skeletonStripPill} />
    </div>
    <div className={styles.archGrid}>
      {SKELETON_KEYS.map((key, index) => (
        <div
          key={key}
          className={classNames(styles.archCardWrapper, styles.skeletonArchCard, {
            [styles.staggered]: index % 2 === 1,
          })}
        >
          <Skeleton isRounded className={styles.skeletonArchBody} />
        </div>
      ))}
    </div>
  </section>
);

export default React.memo(SpiritualPrayerRibbonSkeleton);
