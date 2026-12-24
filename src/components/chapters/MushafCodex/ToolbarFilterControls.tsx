import React, { useCallback } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './MushafIndexToolbar.module.scss';
import { RevelationFilter } from './types';

import ClearIcon from '@/icons/close.svg';
import SearchIcon from '@/icons/search.svg';
import { toLocalizedNumber } from '@/utils/locale';

export interface ToolbarFilterControlsProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  revelationFilter: RevelationFilter;
  onRevelationFilterChange: (filter: RevelationFilter) => void;
  allCount: number;
  makkiCount: number;
  madaniCount: number;
}

const ToolbarFilterControls: React.FC<ToolbarFilterControlsProps> = ({
  searchQuery,
  onSearchChange,
  onClearSearch,
  searchInputRef,
  revelationFilter,
  onRevelationFilterChange,
  allCount,
  makkiCount,
  madaniCount,
}): JSX.Element => {
  const { t, lang } = useTranslation();

  const handleSearchInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onSearchChange(event.target.value),
    [onSearchChange],
  );

  const filterPlaceholder = t('home:codex.filter-placeholder', null, {
    default: 'Filter surah or number...',
  });
  const localizedAll = toLocalizedNumber(allCount, lang);
  const localizedMakki = toLocalizedNumber(makkiCount, lang);
  const localizedMadani = toLocalizedNumber(madaniCount, lang);

  const revelationPills = [
    {
      value: RevelationFilter.All,
      testId: 'filter-pill-all',
      label: t('home:all-surahs', { count: localizedAll }, { default: `All (${localizedAll})` }),
    },
    {
      value: RevelationFilter.Makki,
      testId: 'filter-pill-makki',
      label: t('home:makki', { count: localizedMakki }, { default: `Makki (${localizedMakki})` }),
    },
    {
      value: RevelationFilter.Madani,
      testId: 'filter-pill-madani',
      label: t(
        'home:madani',
        { count: localizedMadani },
        { default: `Madani (${localizedMadani})` },
      ),
    },
  ];

  return (
    <>
      <div className={styles.searchWrapper}>
        <span className={styles.searchIcon} aria-hidden="true">
          <SearchIcon />
        </span>
        <input
          ref={searchInputRef}
          type="search"
          className={styles.searchInput}
          value={searchQuery}
          onChange={handleSearchInputChange}
          placeholder={filterPlaceholder}
          aria-label={filterPlaceholder}
          data-testid="surah-search-input"
        />
        {searchQuery ? (
          <button
            type="button"
            className={styles.clearButton}
            onClick={onClearSearch}
            aria-label={t('common:input.clear', null, { default: 'Clear' })}
            data-testid="clear-surah-search"
          >
            <span className={styles.iconWrap} aria-hidden="true">
              <ClearIcon />
            </span>
          </button>
        ) : null}
      </div>

      <div
        className={styles.pillsGroup}
        role="group"
        aria-label={t('common:aria.surah-filter', null, { default: 'Surah filter' })}
      >
        {revelationPills.map((pill) => (
          <button
            key={pill.value}
            type="button"
            className={classNames(styles.filterPill, {
              [styles.activePill]: revelationFilter === pill.value,
            })}
            onClick={() => onRevelationFilterChange(pill.value)}
            aria-pressed={revelationFilter === pill.value}
            data-testid={pill.testId}
          >
            {pill.label}
          </button>
        ))}
      </div>
    </>
  );
};

export default React.memo(ToolbarFilterControls);
