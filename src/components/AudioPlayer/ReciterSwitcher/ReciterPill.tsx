import React, { forwardRef, useContext } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import ReciterAvatar from './ReciterAvatar';
import styles from './ReciterSwitcher.module.scss';

import Spinner, { SpinnerSize } from '@/dls/Spinner/Spinner';
import ChevronDownIcon from '@/icons/chevron-down.svg';
import { DEFAULT_RECITER } from '@/redux/defaultSettings/defaultSettings';
import { getChapterData } from '@/utils/chapter';
import { toLocalizedNumber } from '@/utils/locale';
import { getReciterDisplayName } from '@/utils/reciter';
import DataContext from 'src/contexts/DataContext';
import Reciter from 'types/Reciter';

export interface ReciterPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  activeReciter?: Reciter;
  surah?: number;
  ayahNumber?: number;
  surahVersesCount?: number;
  isOpen?: boolean;
  isLoading?: boolean;
}

const ReciterPill = forwardRef<HTMLButtonElement, ReciterPillProps>(
  (
    {
      activeReciter,
      surah,
      ayahNumber,
      surahVersesCount,
      isOpen = false,
      isLoading = false,
      className,
      ...props
    },
    ref,
  ) => {
    const { t, lang } = useTranslation('common');
    const chaptersData = useContext(DataContext);

    const reciterName = getReciterDisplayName(activeReciter) || DEFAULT_RECITER.name;
    const chapter = surah ? getChapterData(chaptersData, String(surah)) : undefined;
    const surahName = chapter?.transliteratedName || chapter?.nameArabic || '';
    const totalAyahs = chapter?.versesCount ?? surahVersesCount;

    let subtitle = t('audio.player.switch-reciter', undefined, { default: 'Switch Reciter' });
    if (surahName && ayahNumber && totalAyahs) {
      subtitle = t(
        'audio.player.ayah-progress',
        {
          surah: surahName,
          ayah: toLocalizedNumber(ayahNumber, lang),
          total: toLocalizedNumber(totalAyahs, lang),
        },
        { default: '{{surah}} · Ayah {{ayah}} / {{total}}' },
      );
    } else if (surahName) {
      subtitle = surahName;
    }

    const triggerLabel = t('audio.player.switch-reciter', undefined, {
      default: 'Switch Reciter',
    });

    return (
      <button
        ref={ref}
        type="button"
        id="audio-player-reciter-trigger"
        data-testid="audio-reciter-trigger"
        aria-label={`${triggerLabel}: ${reciterName}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={classNames(
          styles.pillTrigger,
          {
            [styles.pillTriggerOpen]: isOpen,
            [styles.pillTriggerLoading]: isLoading,
          },
          className,
        )}
        {...props}
      >
        <ReciterAvatar reciter={activeReciter} fallbackName={reciterName} alt="" />
        <span className={styles.pillMeta}>
          <span className={styles.pillName} dir="auto">
            {reciterName}
          </span>
          <span className={styles.pillSubtitle}>{subtitle}</span>
        </span>
        <span className={styles.pillIndicator} aria-hidden="true">
          {isLoading ? (
            <Spinner size={SpinnerSize.Small} isCentered={false} className={styles.pillSpinner} />
          ) : (
            <ChevronDownIcon
              className={classNames(styles.pillChevron, {
                [styles.pillChevronOpen]: isOpen,
              })}
            />
          )}
        </span>
      </button>
    );
  },
);

ReciterPill.displayName = 'ReciterPill';

export default ReciterPill;
