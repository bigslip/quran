import React from 'react';

export interface TazhibCartoucheWingProps {
  className?: string;
}

/**
 * Authored inline SVG Tazhib arabesque cartouche wing colored exclusively through
 * semantic `--reader-cartouche-*` CSS custom properties.
 * Drawn with finial pointing left (`x=2`) and plaque junction at right (`x=112`);
 * mirrored via CSS transforms for inline-end and RTL symmetry.
 *
 * @param {TazhibCartoucheWingProps} props
 * @returns {JSX.Element}
 */
const TazhibCartoucheWing: React.FC<TazhibCartoucheWingProps> = React.memo(
  ({ className }): JSX.Element => (
    <svg
      className={className}
      viewBox="0 0 112 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {/* Outer pointed ogee finial & scalloped gold outline */}
      <path
        d="M 112 6 C 95 6 86 13 78 21 C 69 30 62 31 50 38 C 39 44 33 54 21 61 C 14 64 7 65.5 3 66 C 7 66.5 14 68 21 71 C 33 78 39 88 50 94 C 62 101 69 102 78 111 C 86 119 95 126 112 126"
        fill="var(--reader-cartouche-bg)"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="1.35"
      />

      {/* Emerald / Firoozeh illuminated lobed body */}
      <path
        d="M 112 11 C 97 11 89 17 81 25 C 72 34 65 36 53 42 C 42 48 36 57 25 63 C 20 65.3 15 66 12 66 C 15 66 20 66.7 25 69 C 36 75 42 84 53 90 C 65 96 72 98 81 107 C 89 115 97 121 112 121 L 112 103 C 99 100 89 87 89 66 C 89 45 99 32 112 29 Z"
        fill="var(--reader-cartouche-fill)"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="1.2"
      />

      {/* Secondary inner contour line */}
      <path
        d="M 109 16 C 96 17 88 23 80 31 C 71 40 64 41 53 47 C 44 52 38 59 29 66 C 38 73 44 80 53 85 C 64 91 71 92 80 101 C 88 109 96 115 109 116"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="0.7"
        strokeOpacity="0.65"
      />

      {/* Finial lotus diamond tip */}
      <path
        d="M 19 66 L 27 60.5 L 34 66 L 27 71.5 Z"
        fill="var(--reader-cartouche-gold)"
        fillOpacity="0.92"
      />
      <circle cx="9.5" cy="66" r="2.2" fill="var(--reader-cartouche-gold)" />

      {/* Central 8-petal Shamsa rosette ornament inside the wing */}
      <g transform="translate(61 66)">
        <circle
          cx="0"
          cy="0"
          r="18"
          stroke="var(--reader-cartouche-gold)"
          strokeWidth="0.85"
          strokeOpacity="0.72"
        />
        <circle
          cx="0"
          cy="0"
          r="12"
          fill="var(--reader-cartouche-stroke)"
          stroke="var(--reader-cartouche-gold)"
          strokeWidth="0.8"
          strokeOpacity="0.85"
        />
        <path
          d="M 0 -15 L 3.8 -5.5 L 13 -10.5 L 6.5 -2.2 L 15 0 L 6.5 2.2 L 13 10.5 L 3.8 5.5 L 0 15 L -3.8 5.5 L -13 10.5 L -6.5 2.2 L -15 0 L -6.5 -2.2 L -13 -10.5 L -3.8 -5.5 Z"
          fill="var(--reader-cartouche-gold)"
          fillOpacity="0.9"
        />
        <circle cx="0" cy="0" r="4.2" fill="var(--reader-cartouche-fill)" />
        <circle cx="0" cy="0" r="2" fill="var(--reader-cartouche-gold)" />
      </g>

      {/* Delicate arabesque scroll vines top & bottom */}
      <path
        d="M 96 24 C 86 27 81 36 74 44 C 70 48 63 49 58 46"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M 96 108 C 86 105 81 96 74 88 C 70 84 63 83 58 86"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <circle cx="88" cy="34" r="2" fill="var(--reader-cartouche-gold)" fillOpacity="0.85" />
      <circle cx="88" cy="98" r="2" fill="var(--reader-cartouche-gold)" fillOpacity="0.85" />
      <circle cx="43" cy="55" r="1.6" fill="var(--reader-cartouche-gold)" fillOpacity="0.78" />
      <circle cx="43" cy="77" r="1.6" fill="var(--reader-cartouche-gold)" fillOpacity="0.78" />

      {/* Connecting curved plaque inner arch highlight */}
      <path
        d="M 112 24 C 95 27 84 42 84 66 C 84 90 95 105 112 108"
        stroke="var(--reader-cartouche-gold)"
        strokeWidth="1.15"
      />
    </svg>
  ),
);

TazhibCartoucheWing.displayName = 'TazhibCartoucheWing';

export default TazhibCartoucheWing;
