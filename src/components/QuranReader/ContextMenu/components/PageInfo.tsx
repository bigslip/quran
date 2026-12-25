import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';

import styles from '../styles/ContextMenu.module.scss';

import PageBookmarkAction from './PageBookmarkAction';

import { toLocalizedNumber } from '@/utils/locale';

interface PageInfoProps {
  juzNumber: string | null;
  hizbNumber: string;
  pageNumber: string | number;
  t: (key: string) => string;
  containerClassName?: string;
}

/**
 * Component for displaying Quran page metadata (Juz, Hizb, Page numbers) and page bookmark action.
 *
 * @param {PageInfoProps} props
 * @returns {JSX.Element}
 */
const PageInfo: React.FC<PageInfoProps> = ({
  juzNumber,
  hizbNumber,
  pageNumber,
  t,
  containerClassName,
}): JSX.Element => {
  const { lang } = useTranslation();

  const localizedPageNumber = toLocalizedNumber(Number(pageNumber), lang);

  return (
    <div
      className={classNames(styles.pageInfoContainer, containerClassName)}
      data-testid="page-info"
    >
      <div className={styles.primaryInfo}>
        <PageBookmarkAction pageNumber={Number(pageNumber || 1)} />
        <span className={styles.pageInfoPrimaryLabel}>
          {t('page')} {localizedPageNumber}
        </span>
      </div>

      <span className={styles.pageInfoDivider} aria-hidden="true">
        ·
      </span>

      <p className={styles.secondaryInfo}>
        <span>
          {t('juz')} {juzNumber}
        </span>
        <span className={styles.pageInfoDot} aria-hidden="true">
          ·
        </span>
        <span>
          {t('hizb')} {hizbNumber}
        </span>
      </p>
    </div>
  );
};

export default React.memo(PageInfo);
