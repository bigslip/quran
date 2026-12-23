import React, { useCallback, useMemo } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch } from 'react-redux';

import styles from './HeroQuickRail.module.scss';
import HeroQuickSurahChip from './HeroQuickSurahChip';
import { formatResumeLabel, QUICK_SURAH_CHIPS } from './quickRailHelpers';

import Link from '@/dls/Link/Link';
import useHasMounted from '@/hooks/useHasMounted';
import useResumeReadingTarget from '@/hooks/useResumeReadingTarget';
import IconBookOpen from '@/icons/book-open.svg';
import { setIsSidebarNavigationVisible } from '@/redux/slices/QuranReader/sidebarNavigation';
import { logButtonClick } from '@/utils/eventLogger';
import { isFriday, isNightTime } from '@/utils/spiritualTime';

export interface HeroQuickRailProps {
  className?: string;
}

const HeroQuickRail: React.FC<HeroQuickRailProps> = React.memo(({ className }): JSX.Element => {
  const { t, lang } = useTranslation('home');
  const dispatch = useDispatch();
  const hasMounted = useHasMounted();
  const resumeTarget = useResumeReadingTarget();

  const isFridayToday = hasMounted && isFriday();
  const isNightNow = hasMounted && isNightTime();

  const continueHref = hasMounted ? resumeTarget.href : '/al-fatihah?startingVerse=1';
  const continueLabel = useMemo(
    () => formatResumeLabel(resumeTarget, hasMounted, lang, t),
    [resumeTarget, hasMounted, lang, t],
  );

  const handleContinueClick = useCallback((): void => {
    logButtonClick('homepage_hero_continue_reading');
  }, []);

  const handleQuickJumpClick = useCallback((surahKey: string): void => {
    logButtonClick('homepage_hero_quick_jump', { surah: surahKey });
  }, []);

  const handleExploreClick = useCallback((): void => {
    logButtonClick('homepage_hero_explore_surahs');
    dispatch(setIsSidebarNavigationVisible(true));
  }, [dispatch]);

  return (
    <nav
      className={classNames(styles.rail, className)}
      aria-label={t('hero.quick-rail-aria', null, { default: 'Quick Quran navigation' })}
      data-testid="hero-quick-rail"
    >
      <Link
        href={continueHref}
        className={styles.continuePill}
        onClick={handleContinueClick}
        data-testid="hero-continue-reading-btn"
      >
        <span className={styles.continueIcon} aria-hidden="true">
          <IconBookOpen />
        </span>
        <span className={styles.pillLabel} suppressHydrationWarning>
          {continueLabel}
        </span>
      </Link>

      {QUICK_SURAH_CHIPS.map((chip) => (
        <HeroQuickSurahChip
          key={chip.key}
          chip={chip}
          showFridayMarker={chip.key === 'kahf' && isFridayToday}
          showNightMarker={chip.key === 'mulk' && isNightNow}
          onSelect={handleQuickJumpClick}
        />
      ))}

      <button
        type="button"
        className={styles.exploreButton}
        onClick={handleExploreClick}
        aria-label={t('hero.explore-114-surahs-aria', null, { default: 'Browse all 114 Surahs' })}
        data-testid="hero-explore-surahs-btn"
      >
        <span>{t('hero.explore-114-surahs', null, { default: '114 Surahs' })}</span>
      </button>
    </nav>
  );
});

HeroQuickRail.displayName = 'HeroQuickRail';

export default HeroQuickRail;
