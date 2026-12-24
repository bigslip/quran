import React from 'react';

import classNames from 'classnames';
import useTranslation from 'next-translate/useTranslation';
import { useDispatch, useSelector } from 'react-redux';

import styles from './HomepageFundraisingBanner.module.scss';

import CloseIcon from '@/icons/close.svg';
import {
  selectIsHomepageBannerVisible,
  selectIsQuranReaderBannerVisible,
  selectIsQuranReaderFloatingBannerVisible,
  setIsHomepageBannerVisible,
  setIsQuranReaderBannerVisible,
  setIsQuranReaderFloatingBannerVisible,
} from '@/redux/slices/fundraisingBanner';
import { logButtonClick } from '@/utils/eventLogger';

export enum FundraisingBannerContext {
  Homepage = 'homepage',
  QuranReader = 'quranReader',
}

export enum FundraisingBannerLayout {
  Inline = 'inline',
  Floating = 'floating',
}

interface HomepageFundraisingBannerProps {
  /**
   * Whether the banner can be dismissed by the user.
   * @default true
   */
  isDismissible?: boolean;
  /** Which Redux state to use for visibility/dismiss. Defaults to Homepage. */
  context?: FundraisingBannerContext;
  /** Prefix used for analytics event names. Defaults to context-based value. */
  analyticsSource?: string;
  /** Extra params attached to every analytics event fired by this banner. */
  analyticsParams?: Record<string, any>;
  /** Render mode for homepage in-flow card vs reader floating card. */
  layout?: FundraisingBannerLayout;
}

const HomepageFundraisingBanner = ({
  isDismissible = true,
  context = FundraisingBannerContext.Homepage,
  analyticsSource,
  analyticsParams,
  layout = FundraisingBannerLayout.Inline,
}: HomepageFundraisingBannerProps) => {
  const { t } = useTranslation('common');
  const dispatch = useDispatch();
  const isHomepageVisible = useSelector(selectIsHomepageBannerVisible);
  const isQuranReaderVisible = useSelector(selectIsQuranReaderBannerVisible);
  const isQuranReaderFloatingVisible = useSelector(selectIsQuranReaderFloatingBannerVisible);
  const isFloatingReaderBanner =
    context === FundraisingBannerContext.QuranReader && layout === FundraisingBannerLayout.Floating;
  const isHomepageManuscript =
    context === FundraisingBannerContext.Homepage && layout === FundraisingBannerLayout.Inline;

  const isVisible = (() => {
    if (context !== FundraisingBannerContext.QuranReader) return isHomepageVisible;
    return isFloatingReaderBanner ? isQuranReaderFloatingVisible : isQuranReaderVisible;
  })();

  if (isDismissible && !isVisible) {
    return null;
  }

  const resolvedAnalyticsSource =
    analyticsSource ??
    (context === FundraisingBannerContext.QuranReader
      ? 'quran_reader_floating_banner'
      : 'homepage_demo_banner');

  const onCloseClicked = () => {
    logButtonClick(`${resolvedAnalyticsSource}_dismissed`, {
      layout,
      ...analyticsParams,
    });
    if (isFloatingReaderBanner) {
      dispatch(setIsQuranReaderFloatingBannerVisible(false));
    } else if (context === FundraisingBannerContext.QuranReader) {
      dispatch(setIsQuranReaderBannerVisible(false));
    } else {
      dispatch(setIsHomepageBannerVisible(false));
    }
  };

  const title = t('demo-banner.title', null, { default: 'Demo Version' });
  const description = t('demo-banner.description', null, {
    default:
      'This is a demo version of Quran.ir for preview purposes. Some features are still in progress.',
  });

  return (
    <div
      className={classNames(styles.container, {
        [styles.inline]: layout === FundraisingBannerLayout.Inline,
        [styles.floating]: layout === FundraisingBannerLayout.Floating,
        [styles.homepageManuscript]: isHomepageManuscript,
      })}
      role="region"
      aria-label={title}
      data-testid="demo-version-banner"
    >
      <div className={classNames(styles.content, { [styles.dismissibleContent]: isDismissible })}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
      </div>

      {isDismissible && (
        <button
          onClick={onCloseClicked}
          aria-label={t('close', null, { default: 'Close' })}
          className={styles.closeButton}
          type="button"
        >
          <CloseIcon aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default HomepageFundraisingBanner;
