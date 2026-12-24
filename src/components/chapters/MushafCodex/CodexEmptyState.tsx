import React from 'react';

import useTranslation from 'next-translate/useTranslation';

import styles from '../ChapterAndJuzList.module.scss';

import SearchIcon from '@/icons/search.svg';

export interface CodexEmptyStateProps {
  onReset: () => void;
}

const CodexEmptyState: React.FC<CodexEmptyStateProps> = React.memo(({ onReset }): JSX.Element => {
  const { t } = useTranslation();
  return (
    <div className={styles.emptyContainer} data-testid="no-surahs-found">
      <div className={styles.emptyIcon} aria-hidden="true">
        <SearchIcon />
      </div>
      <p className={styles.emptyTitle}>
        {t('home:no-surahs-found', null, { default: 'No Surahs found matching your search' })}
      </p>
      <button
        type="button"
        className={styles.resetButton}
        onClick={onReset}
        data-testid="reset-surah-filters"
      >
        {t('home:clear-filters', null, { default: 'Clear filters' })}
      </button>
    </div>
  );
});

CodexEmptyState.displayName = 'CodexEmptyState';

export default CodexEmptyState;
