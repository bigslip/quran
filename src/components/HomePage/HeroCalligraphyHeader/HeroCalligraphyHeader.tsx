import React, { useMemo } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import AlQuranCalligraphy from './AlQuranCalligraphy';
import styles from './HeroCalligraphyHeader.module.scss';
import OrnamentalDivider from './OrnamentalDivider';

import { useSharedPrayerTimes } from '@/contexts/PrayerTimesContext';
import useHasMounted from '@/hooks/useHasMounted';
import MoonOutlineIcon from '@/icons/moon-outline.svg';
import { getTimeOfDayPeriod, isFriday } from '@/utils/spiritualTime';

export interface HeroCalligraphyHeaderProps {
  className?: string;
}

const resolveGreetingKey = (hasMounted: boolean): string => {
  if (!hasMounted) {
    return 'greeting';
  }
  if (isFriday()) {
    return 'greeting-friday';
  }
  const period = getTimeOfDayPeriod();
  switch (period) {
    case 'morning':
      return 'greeting-morning';
    case 'afternoon':
      return 'greeting-afternoon';
    case 'evening':
      return 'greeting-evening';
    case 'night':
    default:
      return 'greeting-night';
  }
};

const HeroCalligraphyHeader: React.FC<HeroCalligraphyHeaderProps> = React.memo(
  ({ className }): JSX.Element => {
    const { t } = useTranslation('home');
    const hasMounted = useHasMounted();
    const { isReady, hijriDate, locationDisplayName } = useSharedPrayerTimes();

    const greetingKey = useMemo(() => resolveGreetingKey(hasMounted), [hasMounted]);
    const showHijriDate = isReady && Boolean(hijriDate);
    const showLocation = isReady && Boolean(locationDisplayName);

    return (
      <header
        className={classNames(styles.header, className)}
        data-testid="hero-calligraphy-header"
      >
        <p
          className={styles.greetingLine}
          data-testid="hero-greeting-line"
          suppressHydrationWarning
        >
          <span className={styles.crescentIcon} aria-hidden="true">
            <MoonOutlineIcon />
          </span>
          <span className={styles.greetingText} suppressHydrationWarning>
            {t(greetingKey)}
          </span>
          {showHijriDate && (
            <>
              <span className={styles.dotSeparator} aria-hidden="true" />
              <span className={styles.metaText} data-testid="hero-hijri-date">
                {hijriDate}
              </span>
            </>
          )}
          {showLocation && (
            <>
              <span className={styles.dotSeparator} aria-hidden="true" />
              <span className={styles.metaText} data-testid="hero-location-name">
                {locationDisplayName}
              </span>
            </>
          )}
        </p>

        <h1 className={styles.srOnly}>
          {t('hero.al-quran-al-karim', null, { default: 'The Noble Quran' })}
        </h1>

        <div className={styles.calligraphyContainer}>
          <AlQuranCalligraphy className={styles.calligraphySvg} />
        </div>

        <OrnamentalDivider className={styles.divider} />
      </header>
    );
  },
);

HeroCalligraphyHeader.displayName = 'HeroCalligraphyHeader';

export default HeroCalligraphyHeader;
