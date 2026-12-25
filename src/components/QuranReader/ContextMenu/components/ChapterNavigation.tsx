import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from '../styles/ContextMenu.module.scss';

import ChevronDownIcon from '@/icons/chevron-down.svg';
import ChevronRightIcon from '@/icons/chevron-right.svg';
import { TestId } from '@/tests/test-ids';
import { toLocalizedNumber } from '@/utils/locale';

interface ChapterNavigationProps {
  chapterName: string;
  isSidebarNavigationVisible: boolean | 'auto';
  onToggleSidebar: (e: React.MouseEvent | React.KeyboardEvent) => void;
  chapterNumber: number;
  hideBreadcrumbRoot?: boolean;
}

/**
 * Illuminated Reader Header breadcrumb for displaying Surah navigation and toggling the chapter sidebar.
 *
 * @param {ChapterNavigationProps} props
 * @returns {JSX.Element}
 */
const ChapterNavigation: React.FC<ChapterNavigationProps> = ({
  chapterName,
  isSidebarNavigationVisible,
  onToggleSidebar,
  chapterNumber,
  hideBreadcrumbRoot = false,
}): JSX.Element => {
  const { t, lang } = useTranslation('common');
  const localizedChapterNumber = toLocalizedNumber(chapterNumber, lang);
  const surahPrefix = t('surah', undefined, { default: 'Surah' });
  const surahsRootLabel = t('surahs', undefined, { default: 'Surahs' });

  return (
    <button
      type="button"
      data-testid={TestId.CHAPTER_NAVIGATION}
      className={classNames(styles.chapterBreadcrumbButton, {
        [styles.disabledOnMobile]: isSidebarNavigationVisible === true,
      })}
      onClick={onToggleSidebar}
      aria-expanded={isSidebarNavigationVisible === true}
      aria-label={`${t('reader.header.open-surah-nav', undefined, {
        default: 'Open Surah navigation',
      })}: ${surahPrefix} ${chapterName} ${localizedChapterNumber}`}
    >
      {!hideBreadcrumbRoot && (
        <span className={styles.breadcrumbRootGroup} aria-hidden="true">
          <span className={styles.breadcrumbRoot}>{surahsRootLabel}</span>
          <span className={styles.breadcrumbSeparator}>
            <ChevronRightIcon />
          </span>
        </span>
      )}
      <span className={styles.chapterTitleGroup}>
        <span className={styles.chapterTitle}>{`${surahPrefix} ${chapterName}`}</span>
        <span className={styles.chapterDot} aria-hidden="true">
          ·
        </span>
        <span className={styles.chapterNumber}>{localizedChapterNumber}</span>
      </span>
      <span
        className={classNames(styles.chevronIconContainer, {
          [styles.rotate180]: isSidebarNavigationVisible === true,
          [styles.rotateAuto]: isSidebarNavigationVisible === 'auto',
        })}
        aria-hidden="true"
      >
        <ChevronDownIcon />
      </span>
    </button>
  );
};

export default ChapterNavigation;
