import React from 'react';

import { ObligatoryPrayerKey } from '@/utils/prayer/types';

interface PrayerEmblemIconProps {
  prayerId: ObligatoryPrayerKey;
  className?: string;
}

const PRAYER_ICON_PATHS: Record<ObligatoryPrayerKey, string[]> = {
  fajr: ['M3 18h18', 'M5 14a7 7 0 0 1 14 0', 'M12 3v3', 'M5.6 7.6l2.1 2.1', 'M18.4 7.6l-2.1 2.1'],
  dhuhr: [
    'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z',
    'M12 2v3',
    'M12 19v3',
    'M2 12h3',
    'M19 12h3',
    'M4.9 4.9l2.1 2.1',
    'M17 17l2.1 2.1',
    'M19.1 4.9L17 7',
    'M7 17l-2.1 2.1',
  ],
  asr: ['M4 19h16', 'M7 15a5 5 0 0 1 10 0', 'M12 5v2.5', 'M17.5 8.5l-1.8 1.8', 'M6.5 8.5l1.8 1.8'],
  maghrib: ['M3 18h18', 'M6 15a6 6 0 0 1 12 0', 'M12 4v5', 'M9.5 6.5L12 9l2.5-2.5'],
  isha: [
    'M18.5 14.5A7 7 0 0 1 9.5 5.5a7 7 0 1 0 9 9Z',
    'M17 5l.5 1.5L19 7l-1.5.5L17 9l-.5-1.5L15 7l1.5-.5L17 5Z',
  ],
};

const PrayerEmblemIcon: React.FC<PrayerEmblemIconProps> = ({ prayerId, className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {PRAYER_ICON_PATHS[prayerId].map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);

export default React.memo(PrayerEmblemIcon);
