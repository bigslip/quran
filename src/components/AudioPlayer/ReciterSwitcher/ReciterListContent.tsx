import React, { useMemo } from 'react';

import useTranslation from 'next-translate/useTranslation';

import ReciterListItems from './ReciterListItems';
import ReciterSearchControls, { ALL_STYLES_FILTER } from './ReciterSearchControls';
import styles from './ReciterSwitcher.module.scss';

import CloseIcon from '@/icons/close.svg';
import { toLocalizedNumber } from '@/utils/locale';
import { filterReciters, getReciterStyleName } from '@/utils/reciter';
import Reciter from 'types/Reciter';

export { ALL_STYLES_FILTER };

export interface ReciterListContentProps {
  reciters: Reciter[];
  selectedReciterId: number;
  stylesList: string[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  selectedStyle: string;
  onSelectedStyleChange: (style: string) => void;
  onSelectReciter: (reciter: Reciter) => void;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  surah?: number;
  ayahNumber?: number;
  searchInputRef?: React.RefObject<HTMLInputElement>;
  onClose?: () => void;
}

const ReciterListContent: React.FC<ReciterListContentProps> = ({
  reciters,
  selectedReciterId,
  stylesList,
  searchQuery,
  onSearchQueryChange,
  selectedStyle,
  onSelectedStyleChange,
  onSelectReciter,
  isLoading,
  error,
  onRetry,
  surah,
  ayahNumber,
  searchInputRef,
  onClose,
}) => {
  const { t, lang } = useTranslation('common');

  const filteredReciters = useMemo(() => {
    let result = reciters;
    if (selectedStyle !== ALL_STYLES_FILTER) {
      result = result.filter((reciter) => getReciterStyleName(reciter) === selectedStyle);
    }
    return searchQuery.trim() ? filterReciters(result, searchQuery) : result;
  }, [reciters, selectedStyle, searchQuery]);

  const handleResetFilters = (): void => {
    onSearchQueryChange('');
    onSelectedStyleChange(ALL_STYLES_FILTER);
    searchInputRef?.current?.focus();
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>
          {t('audio.player.switch-reciter', undefined, { default: 'Switch Reciter' })}
        </h2>
        <div className={styles.panelHeaderEnd}>
          {Boolean(surah && ayahNumber) && (
            <span className={styles.syncBadge}>
              {t(
                'audio.player.syncs-to-ayah',
                { ayah: toLocalizedNumber(ayahNumber as number, lang) },
                { default: 'Syncs to Ayah {{ayah}}' },
              )}
            </span>
          )}
          {onClose && (
            <button
              type="button"
              className={styles.sheetCloseButton}
              onClick={onClose}
              aria-label={t('close', undefined, { default: 'Close' })}
            >
              <CloseIcon />
            </button>
          )}
        </div>
      </div>

      <ReciterSearchControls
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        stylesList={stylesList}
        selectedStyle={selectedStyle}
        onSelectedStyleChange={onSelectedStyleChange}
        searchInputRef={searchInputRef}
      />

      <div className={styles.panelDivider} aria-hidden="true" />

      <ReciterListItems
        reciters={filteredReciters}
        selectedReciterId={selectedReciterId}
        isLoading={isLoading}
        error={error}
        hasActiveFilters={Boolean(searchQuery || selectedStyle !== ALL_STYLES_FILTER)}
        onSelectReciter={onSelectReciter}
        onRetry={onRetry}
        onResetFilters={handleResetFilters}
      />
    </div>
  );
};

export default ReciterListContent;
