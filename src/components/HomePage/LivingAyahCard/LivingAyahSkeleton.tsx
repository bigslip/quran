import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './LivingAyahCard.module.scss';

import ManuscriptCorners from '@/dls/ManuscriptCorners';

export interface LivingAyahSkeletonProps {
  className?: string;
}

const LivingAyahSkeleton: React.FC<LivingAyahSkeletonProps> = React.memo(
  ({ className }): JSX.Element => {
    const { t } = useTranslation('home');

    return (
      <section
        className={classNames(styles.card, styles.skeletonCard, className)}
        role="status"
        aria-live="polite"
        data-testid="living-ayah-skeleton"
      >
        <span className={styles.innerFrame} aria-hidden="true" />
        <ManuscriptCorners className={styles.cornerLayer} />
        <span className={styles.srOnly}>
          {t('hero.ayah-loading', null, { default: 'Loading daily ayah' })}
        </span>
        <div className={styles.content} aria-hidden="true">
          <span className={classNames(styles.skeletonBar, styles.skeletonEyebrow)} />
          <span className={classNames(styles.skeletonBar, styles.skeletonArabic)} />
          <span className={classNames(styles.skeletonBar, styles.skeletonTranslation)} />
          <span className={classNames(styles.skeletonBar, styles.skeletonReference)} />
          <div className={styles.skeletonActions}>
            <span className={classNames(styles.skeletonBar, styles.skeletonPill)} />
            <span className={classNames(styles.skeletonBar, styles.skeletonLink)} />
          </div>
        </div>
      </section>
    );
  },
);

LivingAyahSkeleton.displayName = 'LivingAyahSkeleton';

export default LivingAyahSkeleton;
