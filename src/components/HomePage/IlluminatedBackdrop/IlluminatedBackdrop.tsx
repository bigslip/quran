import React from 'react';

import classNames from 'classnames';

import styles from './IlluminatedBackdrop.module.scss';
import ShamsaRosette from './ShamsaRosette';

export interface IlluminatedBackdropProps {
  children?: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

const IlluminatedBackdrop: React.FC<IlluminatedBackdropProps> = React.memo(
  ({ children, className, contentClassName }): JSX.Element => {
    return (
      <div className={classNames(styles.backdropContainer, className)}>
        <div className={styles.atmosphericLayer} aria-hidden="true">
          <div className={styles.topRadialWash} />
          <div className={styles.shamsaFrame}>
            <ShamsaRosette className={styles.shamsaRosette} />
          </div>
        </div>
        <div className={classNames(styles.contentContainer, contentClassName)}>{children}</div>
      </div>
    );
  },
);

IlluminatedBackdrop.displayName = 'IlluminatedBackdrop';

export default IlluminatedBackdrop;
