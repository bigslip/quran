import React from 'react';

import classNames from 'classnames';

import styles from './ManuscriptFrame.module.scss';

export interface ManuscriptFrameProps extends Pick<React.AriaAttributes, 'aria-label'> {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  as?: 'div' | 'section';
  // eslint-disable-next-line @typescript-eslint/naming-convention
  'data-testid'?: string;
}

const CORNER_POSITIONS = [
  { id: 'top-start', className: styles.cornerTopStart },
  { id: 'top-end', className: styles.cornerTopEnd },
  { id: 'bottom-start', className: styles.cornerBottomStart },
  { id: 'bottom-end', className: styles.cornerBottomEnd },
] as const;

const ManuscriptFrame: React.FC<ManuscriptFrameProps> = ({
  children,
  className,
  innerClassName,
  as: Component = 'div',
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}): JSX.Element => (
  <Component
    className={classNames(styles.frame, className)}
    aria-label={ariaLabel}
    data-testid={dataTestId}
  >
    <div className={styles.innerFrame} aria-hidden="true" />
    <div className={styles.cornerLayer} aria-hidden="true">
      {CORNER_POSITIONS.map((corner) => (
        <svg
          key={corner.id}
          className={corner.className}
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M 1 17 L 1 9 C 5.5 9 9 5.5 9 1 L 17 1" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="4.5" cy="4.5" r="1.1" fill="currentColor" opacity="0.65" />
        </svg>
      ))}
    </div>
    <div className={classNames(styles.content, innerClassName)}>{children}</div>
  </Component>
);

export default ManuscriptFrame;
