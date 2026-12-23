import React from 'react';

export interface OrnamentalDividerProps {
  className?: string;
}

const OrnamentalDivider: React.FC<OrnamentalDividerProps> = React.memo(
  ({ className }): JSX.Element => (
    <svg
      className={className}
      viewBox="0 0 240 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M 8 8 Q 56 7.4 102 8" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <path d="M 138 8 Q 184 7.4 232 8" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <circle cx="107" cy="8" r="1.4" fill="currentColor" opacity="0.7" />
      <circle cx="133" cy="8" r="1.4" fill="currentColor" opacity="0.7" />
      <path d="M 120 2.5 L 126.5 8 L 120 13.5 L 113.5 8 Z" fill="currentColor" />
    </svg>
  ),
);

OrnamentalDivider.displayName = 'OrnamentalDivider';

export default OrnamentalDivider;
