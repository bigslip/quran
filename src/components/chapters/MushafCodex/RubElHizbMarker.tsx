import React from 'react';

import classNames from 'classnames';

import styles from './RubElHizbMarker.module.scss';

export interface RubElHizbMarkerProps {
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}

const RubElHizbMarker: React.FC<RubElHizbMarkerProps> = ({
  label,
  size = 'md',
  className,
}): JSX.Element => (
  <span className={classNames(styles.marker, styles[size], className)}>
    <svg
      className={styles.star}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="6.5" y="6.5" width="23" height="23" stroke="currentColor" strokeWidth="1" />
      <rect
        x="6.5"
        y="6.5"
        width="23"
        height="23"
        transform="rotate(45 18 18)"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
    <span className={styles.label}>{label}</span>
  </span>
);

export default RubElHizbMarker;
