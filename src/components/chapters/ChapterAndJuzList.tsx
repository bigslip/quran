import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import dynamic from 'next/dynamic';
import Trans from 'next-translate/Trans';
import useTranslation from 'next-translate/useTranslation';

import styles from './ChapterAndJuzList.module.scss';
import ChapterAndJuzListSkeleton from './ChapterAndJuzListSkeleton';
import * as Codex from './MushafCodex';
import CodexEmptyState from './MushafCodex/CodexEmptyState';

import { TestId } from '@/tests/test-ids';
import { logButtonClick, logValueChange } from '@/utils/eventLogger';
import Chapter from 'types/Chapter';

export { RevelationFilter } from './MushafCodex';

const { CodexLayoutMode, CodexSortOrder, CodexTabView, RevelationFilter } = Codex;
const TANZIL_URL = 'https://tanzil.net/docs/revelation_order';
// eslint-disable-next-line jsx-a11y/control-has-associated-label, jsx-a11y/anchor-has-content
const TANZIL_LINK = <a href={TANZIL_URL} target="_blank" rel="noreferrer" />;
const renderSkeleton = (): JSX.Element => <ChapterAndJuzListSkeleton />;
const JuzView = dynamic(() => import('./JuzView'), { ssr: false, loading: renderSkeleton });
const MobilePopover = dynamic(() => import('@/dls/Popover/HoverablePopover'), { ssr: false });
const RevelationOrderView = dynamic(() => import('./RevelationOrderView'), {
  ssr: false,
  loading: renderSkeleton,
});
const MOST_VISITED = Object.fromEntries(
  [1, 2, 3, 4, 18, 32, 36, 55, 56, 67].map((id) => [id, true]),
);

const ChapterAndJuzList: React.FC<{ chapters: Chapter[] }> = ({ chapters }): JSX.Element => {
  const { t, lang } = useTranslation();
  const [view, setView] = useState(CodexTabView.Surah);
  const [sortOrder, setSortOrder] = useState(CodexSortOrder.ASC);
  const [searchQuery, setSearchQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState(RevelationFilter.All);
  const [layoutMode, setLayoutMode] = useState(CodexLayoutMode.Ledger);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const m = window.localStorage.getItem(Codex.CODEX_LAYOUT_STORAGE_KEY);
      if (m === CodexLayoutMode.Grid || m === CodexLayoutMode.Ledger) setLayoutMode(m);
    } catch {
      // Ignore storage read errors in restricted environments.
    }
  }, []);

  const counts = useMemo(() => Codex.countByRevelationPlace(chapters), [chapters]);
  const searchable = useMemo(() => Codex.buildSearchableChapters(chapters), [chapters]);
  const filtered = useMemo(
    () =>
      Codex.filterAndSortChapters(searchable, { searchQuery, revelationFilter, sortOrder, lang }),
    [searchable, searchQuery, revelationFilter, sortOrder, lang],
  );

  const onViewChange = useCallback((nextView: Codex.CodexTabView) => {
    logButtonClick(`homepage_${nextView}_tab`);
    setView(nextView);
  }, []);
  const onSortToggle = useCallback(() => {
    setSortOrder((prev) => {
      const next = prev === CodexSortOrder.DESC ? CodexSortOrder.ASC : CodexSortOrder.DESC;
      logValueChange(`homepage_${view}_sorting`, prev, next);
      return next;
    });
  }, [view]);
  const onRevelationFilterChange = useCallback((nextFilter: Codex.RevelationFilter) => {
    logButtonClick(`homepage_surah_filter_${nextFilter}`);
    setRevelationFilter(nextFilter);
  }, []);
  const onLayoutModeChange = useCallback((nextMode: Codex.CodexLayoutMode) => {
    setLayoutMode((prev) => {
      if (prev !== nextMode) logValueChange('homepage_codex_layout', prev, nextMode);
      return nextMode;
    });
    try {
      window.localStorage.setItem(Codex.CODEX_LAYOUT_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage write errors in restricted environments.
    }
  }, []);
  const onClearSearch = useCallback(() => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);
  const handleResetFilters = useCallback(() => {
    setRevelationFilter(RevelationFilter.All);
    onClearSearch();
  }, [onClearSearch]);

  const isDesc = sortOrder === CodexSortOrder.DESC;
  const isSurah = view === CodexTabView.Surah;
  const isRev = view === CodexTabView.RevelationOrder;
  const showJuzJump =
    isSurah && !isDesc && revelationFilter === RevelationFilter.All && !searchQuery.trim();
  const isEmpty = (isSurah || isRev) && filtered.length === 0;
  const pbuh = t('common:pbuh', null, { default: 'Peace be upon him' });

  return (
    <div className={styles.codexSection} data-testid={TestId.CHAPTER_AND_JUZ_LIST}>
      <Codex.MushafIndexToolbar
        view={view}
        onViewChange={onViewChange}
        sortOrder={sortOrder}
        onSortToggle={onSortToggle}
        layoutMode={layoutMode}
        onLayoutModeChange={onLayoutModeChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={onClearSearch}
        searchInputRef={searchInputRef}
        revelationFilter={revelationFilter}
        onRevelationFilterChange={onRevelationFilterChange}
        {...counts}
      />
      {isRev && (
        <div className={styles.revelationOrderDisclaimer}>
          <Trans
            i18nKey="home:revelation-order-disclaimer"
            components={{
              link: TANZIL_LINK,
              // @ts-expect-error -- next-translate Trans injects children at runtime
              hover: <MobilePopover isContainerSpan content={pbuh} />,
            }}
          />
        </div>
      )}
      {isSurah && !isEmpty && (
        <Codex.MushafCodexSpread
          chapters={filtered}
          layoutMode={layoutMode}
          showJuzJump={showJuzJump}
          mostVisitedChapters={MOST_VISITED}
        />
      )}
      {view === CodexTabView.Juz && (
        <div className={styles.juzLayout}>
          <JuzView isDescending={isDesc} />
        </div>
      )}
      {isRev && !isEmpty && (
        <RevelationOrderView isDescending={isDesc} chapters={filtered} layoutMode={layoutMode} />
      )}
      {isEmpty && <CodexEmptyState onReset={handleResetFilters} />}
    </div>
  );
};

export default React.memo(ChapterAndJuzList);
