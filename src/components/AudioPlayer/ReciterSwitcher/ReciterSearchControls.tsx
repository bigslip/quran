import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from './ReciterSwitcher.module.scss';

import CloseIcon from '@/icons/close.svg';
import SearchIcon from '@/icons/search.svg';

export const ALL_STYLES_FILTER = '__all__';

export interface ReciterSearchControlsProps {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  stylesList: string[];
  selectedStyle: string;
  onSelectedStyleChange: (style: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
}

const ReciterSearchControls: React.FC<ReciterSearchControlsProps> = ({
  searchQuery,
  onSearchQueryChange,
  stylesList,
  selectedStyle,
  onSelectedStyleChange,
  searchInputRef,
}) => {
  const { t } = useTranslation('common');
  const searchPlaceholder = t('audio.player.search-reciter', undefined, {
    default: 'Search reciter or style...',
  });

  return (
    <>
      <div className={styles.searchField}>
        <span className={styles.searchIcon} aria-hidden="true">
          <SearchIcon />
        </span>
        <input
          ref={searchInputRef}
          type="search"
          className={styles.searchInput}
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        {searchQuery && (
          <button
            type="button"
            className={styles.clearButton}
            onClick={() => {
              onSearchQueryChange('');
              searchInputRef?.current?.focus();
            }}
            aria-label={t('clear', undefined, { default: 'Clear' })}
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {stylesList.length > 0 && (
        <div
          className={styles.styleChips}
          role="group"
          aria-label={t('audio.select-reciter', undefined, { default: 'Select Reciter' })}
        >
          {[ALL_STYLES_FILTER, ...stylesList].map((styleOption) => {
            const isActive = selectedStyle === styleOption;
            const label =
              styleOption === ALL_STYLES_FILTER
                ? t('audio.player.all-styles', undefined, { default: 'All' })
                : styleOption;
            return (
              <button
                key={styleOption}
                type="button"
                className={classNames(styles.styleChip, {
                  [styles.styleChipActive]: isActive,
                })}
                aria-pressed={isActive}
                onClick={() => onSelectedStyleChange(styleOption)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
};

export default ReciterSearchControls;
