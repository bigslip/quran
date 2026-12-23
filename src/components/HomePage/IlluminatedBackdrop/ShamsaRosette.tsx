import React from 'react';

interface ShamsaRosetteProps {
  className?: string;
}

interface RingSpec {
  r: number;
  strokeWidth: number;
  opacity?: number;
}

const SHAMSA_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

const CONCENTRIC_RINGS: RingSpec[] = [
  { r: 218, strokeWidth: 1 },
  { r: 210, strokeWidth: 0.75, opacity: 0.75 },
  { r: 128, strokeWidth: 1 },
  { r: 120, strokeWidth: 0.75, opacity: 0.75 },
  { r: 68, strokeWidth: 0.85, opacity: 0.8 },
  { r: 34, strokeWidth: 0.75, opacity: 0.7 },
];

const PETAL_PATHS = [
  { d: 'M 243.6 89.4 C 258 58 282 32 300 14 C 318 32 342 58 356.4 89.4', strokeWidth: 1.15 },
  {
    d: 'M 251.5 96.5 C 264 68 284 44 300 28 C 316 44 336 68 348.5 96.5',
    strokeWidth: 0.75,
    opacity: 0.75,
  },
  { d: 'M 300 82 L 342.7 140.6 L 300 172 L 257.3 140.6 Z', strokeWidth: 0.95 },
  { d: 'M 300 94 L 333 140 L 300 164 L 267 140 Z', strokeWidth: 0.65, opacity: 0.7 },
  { d: 'M 300 180 L 316 232 L 300 266 L 284 232 Z', strokeWidth: 0.8, opacity: 0.8 },
];

const ShamsaRosette: React.FC<ShamsaRosetteProps> = React.memo(
  ({ className }): JSX.Element => (
    <svg
      className={className}
      viewBox="0 0 600 600"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {CONCENTRIC_RINGS.map(({ r, strokeWidth, opacity }) => (
        <circle
          key={r}
          cx="300"
          cy="300"
          r={r}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          opacity={opacity}
        />
      ))}
      {SHAMSA_ANGLES.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 300 300)`}>
          {PETAL_PATHS.map(({ d, strokeWidth, opacity }) => (
            <path key={d} d={d} stroke="currentColor" strokeWidth={strokeWidth} opacity={opacity} />
          ))}
          <line
            x1="300"
            y1="82"
            x2="518"
            y2="300"
            stroke="currentColor"
            strokeWidth="0.6"
            opacity="0.45"
          />
        </g>
      ))}
    </svg>
  ),
);

ShamsaRosette.displayName = 'ShamsaRosette';

export default ShamsaRosette;
