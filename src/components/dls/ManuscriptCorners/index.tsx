import React from 'react';

import classNames from 'classnames';

import styles from './ManuscriptCorners.module.scss';

export interface ManuscriptCornersProps {
  className?: string;
}

const CORNER_POSITIONS = [
  { id: 'top-start', className: styles.cornerTopStart },
  { id: 'top-end', className: styles.cornerTopEnd },
  { id: 'bottom-start', className: styles.cornerBottomStart },
  { id: 'bottom-end', className: styles.cornerBottomEnd },
];

/**
 * Illuminated manuscript corner filigree ornaments with explicit LTR and RTL mirroring.
 * Mounts purely decorative (`aria-hidden="true"`) inline SVGs colored via `currentColor`.
 *
 * @param {ManuscriptCornersProps} props
 * @returns {JSX.Element}
 */
const ManuscriptCorners: React.FC<ManuscriptCornersProps> = React.memo(
  ({ className }): JSX.Element => (
    <div
      className={classNames(styles.cornerLayer, className)}
      aria-hidden="true"
      data-testid="manuscript-corners"
    >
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
  ),
);

ManuscriptCorners.displayName = 'ManuscriptCorners';

export default ManuscriptCorners;
