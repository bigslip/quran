import React, { useCallback, useEffect, useState } from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch } from 'react-redux';

import styles from './SanctuaryCommandBar.module.scss';

import SearchIcon from '@/icons/search.svg';
import { setIsSearchDrawerOpen } from '@/redux/slices/navbar';
import { logButtonClick } from '@/utils/eventLogger';

export interface SanctuaryCommandBarProps {
  className?: string;
}

interface NavigatorWithUserAgentData extends Navigator {
  userAgentData?: {
    platform?: string;
  };
}

const detectMacPlatform = (): boolean => {
  if (typeof navigator === 'undefined') {
    return true;
  }
  const nav = navigator as NavigatorWithUserAgentData;
  return (
    nav.userAgentData?.platform === 'macOS' ||
    /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent || navigator.platform)
  );
};

const SanctuaryCommandBar: React.FC<SanctuaryCommandBarProps> = React.memo(
  ({ className }): JSX.Element => {
    const { t } = useTranslation('common');
    const dispatch = useDispatch();
    const [isMac, setIsMac] = useState<boolean>(true);

    useEffect(() => {
      setIsMac(detectMacPlatform());
    }, []);

    const handleClick = useCallback((): void => {
      dispatch(setIsSearchDrawerOpen(true));
      logButtonClick('homepage_hero_command_bar');
    }, [dispatch]);

    return (
      <button
        type="button"
        className={classNames(styles.commandBar, className)}
        onClick={handleClick}
        aria-label={t('search.title', null, { default: 'Search Quran' })}
        data-testid="sanctuary-command-bar"
      >
        <span className={styles.startGroup}>
          <span className={styles.searchIcon} aria-hidden="true">
            <SearchIcon />
          </span>
          <span className={styles.placeholderText}>
            {t('search.placeholder', null, {
              default: 'Search verses, surahs, topics, or jump to ayah...',
            })}
          </span>
        </span>
        <kbd className={styles.shortcutBadge} aria-hidden="true" data-testid="command-bar-shortcut">
          {isMac ? '⌘K' : 'Ctrl+K'}
        </kbd>
      </button>
    );
  },
);

SanctuaryCommandBar.displayName = 'SanctuaryCommandBar';

export default SanctuaryCommandBar;
