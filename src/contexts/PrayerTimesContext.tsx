import React, { createContext, useContext } from 'react';

import usePrayerTimes, { UsePrayerTimesResult } from '@/hooks/usePrayerTimes';

const PrayerTimesContext = createContext<UsePrayerTimesResult | null>(null);

export interface PrayerTimesProviderProps {
  children: React.ReactNode;
}

export const PrayerTimesProvider: React.FC<PrayerTimesProviderProps> = ({
  children,
}): JSX.Element => {
  const prayerTimes = usePrayerTimes(true);

  return <PrayerTimesContext.Provider value={prayerTimes}>{children}</PrayerTimesContext.Provider>;
};

/**
 * Consumes shared prayer times from the nearest PrayerTimesProvider, falling back
 * to a local usePrayerTimes() instance when rendered standalone (e.g. in tests).
 *
 * @returns {UsePrayerTimesResult} Shared or standalone prayer schedule state and controls.
 */
export const useSharedPrayerTimes = (): UsePrayerTimesResult => {
  const shared = useContext(PrayerTimesContext);
  const local = usePrayerTimes(!shared);

  return shared ?? local;
};
