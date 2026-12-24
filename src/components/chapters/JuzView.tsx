import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import useTranslation from 'next-translate/useTranslation';

import Link from '../dls/Link/Link';

import styles from './JuzView.module.scss';
import MushafJuzSurahRow from './MushafCodex/MushafJuzSurahRow';

import DataContext from '@/contexts/DataContext';
import { getAllJuzMappings, getChapterData } from '@/utils/chapter';
import { shouldUseMinimalLayout, toLocalizedNumber } from '@/utils/locale';
import { getVerseNavigationUrl } from '@/utils/navigation';

interface JuzViewProps {
  isDescending: boolean;
}
type JuzEntry = [string, Record<string, string>];
const SKELETON_KEYS = ['s1', 's2', 's3', 's4', 's5', 's6'];
const READ_JUZ_ARROW = (
  <svg className={styles.readJuzArrow} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const JuzView: React.FC<JuzViewProps> = ({ isDescending }): JSX.Element => {
  const { t, lang } = useTranslation();
  const [juzMappings, setJuzMappings] = useState<JuzEntry[]>([]);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const chaptersData = useContext(DataContext);

  useEffect(() => {
    let isMounted = true;
    getAllJuzMappings()
      .then((data) => isMounted && setJuzMappings(Object.entries(data)))
      .catch(() => isMounted && setHasError(true));
    return () => {
      isMounted = false;
    };
  }, [retryCount]);
  const handleRetry = useCallback(() => {
    setHasError(false);
    setRetryCount((count) => count + 1);
  }, []);
  const sortedJuzIds = useMemo(
    () => (isDescending ? [...juzMappings].sort(([a], [b]) => Number(b) - Number(a)) : juzMappings),
    [isDescending, juzMappings],
  );
  if (hasError) {
    return (
      <div className={styles.errorContainer} role="alert" data-testid="juz-view-error">
        <p className={styles.errorMessage}>
          {t('common:error.general', null, { default: 'Something went wrong. Please try again.' })}
        </p>
        <button type="button" className={styles.retryButton} onClick={handleRetry}>
          {t('common:retry', null, { default: 'Retry' })}
        </button>
      </div>
    );
  }
  if (juzMappings.length === 0) {
    return (
      <div
        className={styles.loadingGrid}
        role="status"
        aria-busy="true"
        aria-label={t('common:sidebar.loading-juz', null, { default: 'Loading Juz...' })}
        data-testid="juz-view-loading"
      >
        {SKELETON_KEYS.map((k) => (
          <div key={k} className={styles.skeletonFolio} aria-hidden="true" />
        ))}
      </div>
    );
  }

  const isMinimalLayout = shouldUseMinimalLayout(lang);
  return (
    <>
      {sortedJuzIds.map(([juzId, mappings]) => {
        const localizedJuz = toLocalizedNumber(Number(juzId), lang);
        return (
          <section
            key={juzId}
            className={styles.juzContainer}
            data-testid={`juz-${juzId}-container`}
          >
            <Link href={`/juz/${juzId}`} className={styles.juzHeader} shouldPrefetch={false}>
              <span className={styles.juzTitle}>
                {t(
                  'home:codex.juz-label',
                  { number: localizedJuz },
                  { default: `Juz ${localizedJuz}` },
                )}
              </span>
              <span className={styles.readJuz}>
                {t('home:read-juz', null, { default: 'Read Juz' })}
                {READ_JUZ_ARROW}
              </span>
            </Link>
            {Object.keys(mappings).map((id) => {
              const ch = getChapterData(chaptersData, id);
              if (!ch) return null;
              return (
                <Link
                  key={id}
                  href={getVerseNavigationUrl(ch.slug || id, mappings[id])}
                  className={styles.chapterLink}
                  shouldPrefetch={false}
                >
                  <MushafJuzSurahRow
                    chapterId={Number(id)}
                    surahName={ch.transliteratedName}
                    translatedSurahName={ch.translatedName}
                    versesCount={ch.versesCount}
                    revelationPlace={ch.revelationPlace}
                    isMinimalLayout={isMinimalLayout}
                  />
                </Link>
              );
            })}
          </section>
        );
      })}
    </>
  );
};

export default React.memo(JuzView);
