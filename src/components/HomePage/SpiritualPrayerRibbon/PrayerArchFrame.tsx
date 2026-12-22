import React from 'react';

import styles from './SpiritualPrayerRibbon.module.scss';

const TOP_FILL_PATH =
  'M 10 92 L 10 90 C 10 75, 20 70, 30 70 C 20 60, 20 45, 35 40 C 35 25, 55 15, 75 18 C 85 8, 95 2, 100 2 C 105 2, 115 8, 125 18 C 145 15, 165 25, 165 40 C 180 45, 180 60, 170 70 C 180 70, 190 75, 190 90 L 190 92 Z';

const TOP_STROKE_PATH =
  'M 10 92 L 10 90 C 10 75, 20 70, 30 70 C 20 60, 20 45, 35 40 C 35 25, 55 15, 75 18 C 85 8, 95 2, 100 2 C 105 2, 115 8, 125 18 C 145 15, 165 25, 165 40 C 180 45, 180 60, 170 70 C 180 70, 190 75, 190 90 L 190 92';

const BOTTOM_FILL_PATH =
  'M 10 0 L 10 2 C 10 17, 20 22, 30 22 C 20 32, 20 47, 35 52 C 35 67, 55 77, 75 74 C 85 84, 95 90, 100 90 C 105 90, 115 84, 125 74 C 145 77, 165 67, 165 52 C 180 47, 180 32, 170 22 C 180 22, 190 17, 190 2 L 190 0 Z';

const BOTTOM_STROKE_PATH =
  'M 10 0 L 10 2 C 10 17, 20 22, 30 22 C 20 32, 20 47, 35 52 C 35 67, 55 77, 75 74 C 85 84, 95 90, 100 90 C 105 90, 115 84, 125 74 C 145 77, 165 67, 165 52 C 180 47, 180 32, 170 22 C 180 22, 190 17, 190 2 L 190 0';

const PrayerArchFrame: React.FC = () => (
  <div className={styles.archFrame} aria-hidden="true">
    <svg
      className={styles.archCapSvg}
      viewBox="0 0 200 92"
      preserveAspectRatio="xMidYMin meet"
      fill="none"
    >
      <path d={TOP_FILL_PATH} className={styles.archFill} />
      <path d={TOP_STROKE_PATH} className={styles.archStroke} vectorEffect="non-scaling-stroke" />
    </svg>
    <div className={styles.archMiddleBody} />
    <svg
      className={styles.archCapSvg}
      viewBox="0 0 200 92"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
    >
      <path d={BOTTOM_FILL_PATH} className={styles.archFill} />
      <path
        d={BOTTOM_STROKE_PATH}
        className={styles.archStroke}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  </div>
);

export default React.memo(PrayerArchFrame);
