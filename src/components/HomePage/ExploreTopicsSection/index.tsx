import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import styles from './ExploreTopicsSection.module.scss';

import Link from '@/dls/Link/Link';
import { logButtonClick } from '@/utils/eventLogger';

interface CuratedGuide {
  href: string;
  logKey: string;
  translationKey: string;
  defaultLabel: string;
}

const CURATED_GUIDES: CuratedGuide[] = [
  {
    href: '/what-is-ramadan',
    logKey: 'what-is-ramadan',
    translationKey: 'quick-links:what-is-ramadan',
    defaultLabel: 'What is Ramadan?',
  },
  {
    href: '/about-the-quran',
    logKey: 'about-quran',
    translationKey: 'quick-links:about-quran',
    defaultLabel: 'About The Quran',
  },
  {
    href: '/collections/the-authority-and-importance-of-the-sunnah-clem7p7lf15921610rsdk4xzulfj',
    logKey: 'sunnah_collection',
    translationKey: 'quick-links:sunnah',
    defaultLabel: 'Verses about the Sunnah',
  },
  {
    href: '/calendar',
    logKey: 'quranic_calendar',
    translationKey: 'home:guides.quranic-calendar',
    defaultLabel: 'Quranic Calendar',
  },
  {
    href: '/ayatul-kursi',
    logKey: 'ayat_ul_kursi',
    translationKey: 'quick-links:ayat-ul-kursi',
    defaultLabel: 'Ayatul Kursi',
  },
];

const EIGHT_POINT_STAR_ICON = (
  <svg
    className={styles.starIcon}
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="3.5" y="3.5" width="9" height="9" stroke="currentColor" strokeWidth="1" />
    <rect
      x="3.5"
      y="3.5"
      width="9"
      height="9"
      transform="rotate(45 8 8)"
      stroke="currentColor"
      strokeWidth="1"
    />
    <circle cx="8" cy="8" r="1" fill="currentColor" />
  </svg>
);

const ARROW_ICON = (
  <svg
    className={styles.arrowIcon}
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M3 7H11M11 7L7.5 3.5M11 7L7.5 10.5"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ExploreTopicsSection: React.FC = () => {
  const { t } = useTranslation('home');
  const heading = t('home:guides.title', null, { default: 'Curated Reading Guides' });

  const handleGuideClick = React.useCallback((logKey: string) => {
    logButtonClick(`explore_topics_${logKey}`);
  }, []);

  return (
    <section className={styles.section} aria-label={heading}>
      <h2 className={styles.title}>{heading}</h2>
      <div className={styles.container} data-testid="explore-topics-container">
        {CURATED_GUIDES.map((guide) => (
          <Link
            key={guide.href}
            href={guide.href}
            onClick={() => handleGuideClick(guide.logKey)}
            className={styles.tile}
          >
            {EIGHT_POINT_STAR_ICON}
            <span className={styles.tileLabel}>
              {t(guide.translationKey, null, { default: guide.defaultLabel })}
            </span>
            {ARROW_ICON}
          </Link>
        ))}
      </div>
    </section>
  );
};

export default React.memo(ExploreTopicsSection);
