import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './LivingAyahCard.module.scss';
import LivingAyahListenButton from './LivingAyahListenButton';
import LivingAyahSkeleton from './LivingAyahSkeleton';
import useLivingAyah from './useLivingAyah';

import Link from '@/dls/Link/Link';
import ManuscriptCorners from '@/dls/ManuscriptCorners';
import { logButtonClick } from '@/utils/eventLogger';
import { toLocalizedVerseKeyAuto } from '@/utils/locale';
import ChaptersData from 'types/ChaptersData';

export interface LivingAyahCardProps {
  chaptersData?: ChaptersData;
  className?: string;
}

const LivingAyahCard: React.FC<LivingAyahCardProps> = React.memo(
  ({ chaptersData, className }): JSX.Element => {
    const { t, lang } = useTranslation('home');
    const ayah = useLivingAyah(chaptersData);

    const handleReadInSurahClick = useCallback(() => {
      logButtonClick('homepage_hero_read_in_surah', { verseKey: ayah.verseKey });
    }, [ayah.verseKey]);

    if (ayah.isLoading) {
      return <LivingAyahSkeleton className={className} />;
    }

    const localizedReference = toLocalizedVerseKeyAuto(ayah.verseKey, lang);
    const referenceLabel = ayah.surahName
      ? t(
          'hero.surah-reference',
          { surah: ayah.surahName, reference: localizedReference },
          { default: `Surah ${ayah.surahName} · ${localizedReference}` },
        )
      : localizedReference;

    return (
      <section
        className={classNames(styles.card, className)}
        aria-label={t('hero.ayah-to-contemplate', null, { default: 'Ayah to Contemplate' })}
        data-testid="living-ayah-card"
        data-fallback={ayah.isFallback ? 'true' : 'false'}
      >
        <span className={styles.innerFrame} aria-hidden="true" />
        <ManuscriptCorners className={styles.cornerLayer} />
        <div className={styles.content}>
          <p className={styles.eyebrow}>
            {t('hero.ayah-to-contemplate', null, { default: 'Ayah to Contemplate' })}
          </p>
          <p
            className={styles.arabicVerse}
            dir="rtl"
            lang="ar"
            translate="no"
            data-testid="living-ayah-arabic"
          >
            {ayah.arabicText}
          </p>
          {ayah.translationText && (
            <p
              className={styles.translation}
              dir={ayah.translationDirection}
              title={ayah.translationText}
              data-testid="living-ayah-translation"
            >
              {ayah.translationText}
            </p>
          )}
          <p className={styles.reference} data-testid="living-ayah-reference">
            {referenceLabel}
          </p>
          <div className={styles.actions}>
            <LivingAyahListenButton
              chapter={ayah.chapter}
              verse={ayah.verse}
              verseKey={ayah.verseKey}
              surahName={ayah.surahName}
            />
            <Link
              href={ayah.href}
              className={styles.readLink}
              onClick={handleReadInSurahClick}
              data-testid="living-ayah-read-link"
            >
              <span>{t('hero.read-in-surah', null, { default: 'Read in Surah' })}</span>
              <svg
                className={styles.readArrow}
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    );
  },
);

LivingAyahCard.displayName = 'LivingAyahCard';

export default LivingAyahCard;
