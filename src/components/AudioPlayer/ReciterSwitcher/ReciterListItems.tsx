import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import ReciterAvatar from './ReciterAvatar';
import styles from './ReciterSwitcher.module.scss';

import CheckIcon from '@/icons/check.svg';
import { getReciterDisplayName, getReciterStyleName } from '@/utils/reciter';
import Reciter from 'types/Reciter';

const SKELETON_ROWS = ['skeleton-1', 'skeleton-2', 'skeleton-3', 'skeleton-4'];

export interface ReciterListItemsProps {
  reciters: Reciter[];
  selectedReciterId: number;
  isLoading: boolean;
  error: unknown;
  hasActiveFilters: boolean;
  onSelectReciter: (reciter: Reciter) => void;
  onRetry: () => void;
  onResetFilters: () => void;
}

const ReciterListItems: React.FC<ReciterListItemsProps> = ({
  reciters,
  selectedReciterId,
  isLoading,
  error,
  hasActiveFilters,
  onSelectReciter,
  onRetry,
  onResetFilters,
}) => {
  const { t } = useTranslation('common');

  if (isLoading) {
    return (
      <div id="audio-player-reciter-list" className={styles.reciterList} role="list">
        <div className={styles.skeletonList} role="status" aria-busy="true">
          {SKELETON_ROWS.map((rowKey) => (
            <div key={rowKey} className={styles.skeletonRow} aria-hidden="true">
              <span className={styles.skeletonAvatar} />
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonTag} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div id="audio-player-reciter-list" className={styles.reciterList}>
        <div className={styles.feedbackState} role="alert">
          <p className={styles.feedbackText}>
            {t('audio.player.reciters-error', undefined, {
              default: 'Unable to load reciters right now',
            })}
          </p>
          <button type="button" className={styles.feedbackButton} onClick={onRetry}>
            {t('retry', undefined, { default: 'Retry' })}
          </button>
        </div>
      </div>
    );
  }

  if (reciters.length === 0) {
    return (
      <div id="audio-player-reciter-list" className={styles.reciterList}>
        <div className={styles.feedbackState}>
          <p className={styles.feedbackText}>
            {t('audio.player.no-reciters-found', undefined, {
              default: 'No reciters match your search',
            })}
          </p>
          {hasActiveFilters && (
            <button type="button" className={styles.feedbackButton} onClick={onResetFilters}>
              {t('audio.player.reset-filters', undefined, { default: 'Reset filters' })}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <ul id="audio-player-reciter-list" className={styles.reciterList}>
      {reciters.map((reciter) => {
        const isSelected = reciter.id === selectedReciterId;
        const displayName = getReciterDisplayName(reciter);
        const styleName = getReciterStyleName(reciter);

        return (
          <li key={reciter.id} className={styles.reciterListItem}>
            <button
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              data-selected={isSelected ? 'true' : 'false'}
              className={classNames(styles.reciterRow, {
                [styles.reciterRowSelected]: isSelected,
              })}
              onClick={() => onSelectReciter(reciter)}
            >
              <ReciterAvatar reciter={reciter} fallbackName={displayName} size="sm" alt="" />
              <span className={styles.reciterRowName} dir="auto">
                {displayName}
              </span>
              {styleName && <span className={styles.reciterStylePill}>{styleName}</span>}
              <span className={styles.reciterCheckSlot} aria-hidden="true">
                {isSelected && <CheckIcon className={styles.reciterCheckIcon} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default ReciterListItems;
