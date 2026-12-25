import React from 'react';

import classNames from 'classnames';
import { useSelector } from 'react-redux';

import PinnedVersesBar from '../PinnedVersesBar';
import ReadingModeToggle from '../ReadingPreferenceSwitcher/ReadingModeToggle';
import TajweedColors from '../TajweedBar/TajweedBar';

import ChapterNavigation from './components/ChapterNavigation';
import MobileReadingTabs from './components/MobileReadingTabs';
import PageInfo from './components/PageInfo';
import ProgressBar from './components/ProgressBar';
import QuickFontSizeControl from './components/QuickFontSizeControl';
import QuickThemeToggle from './components/QuickThemeToggle';
import QuickTranslationPill from './components/QuickTranslationPill';
import SettingsButton from './components/SettingsButton';
import useContextMenuState from './hooks/useContextMenuState';
import styles from './styles/ContextMenu.module.scss';

import useIsMobile from '@/hooks/useIsMobile';
import { SwitcherContext } from '@/hooks/useReadingPreferenceSwitcher';
import { selectShowTajweedRules } from '@/redux/slices/QuranReader/styles';
import { TestId } from '@/tests/test-ids';
import { Mushaf } from '@/types/QuranReader';
import { getChapterNumberFromKey } from '@/utils/verse';

/**
 * Illuminated Reader Header (ContextMenu) for the Quran reader.
 * Displays Surah breadcrumb, Juz/Hizb/Page metadata pill, centered Reading/Translation toggle,
 * quick font-size stepper, translation pill, theme quick-cycle, settings trigger, and progress bar.
 *
 * @returns {JSX.Element | null}
 */
const ContextMenu: React.FC = (): JSX.Element | null => {
  const {
    isSidebarNavigationVisible,
    showNavbar,
    isSideBarVisible,
    mushaf,
    verseKey,
    isTranslationMode,
    chapterData,
    juzNumber,
    localizedHizb,
    pageNumber,
    progress,
    t,
    handleSidebarToggle,
  } = useContextMenuState();

  const isMobileView = useIsMobile();
  const showTajweedRules = useSelector(selectShowTajweedRules);

  if (!verseKey || !chapterData) {
    return null;
  }

  const isMobileScrolledView = !showNavbar && isMobileView;
  const isNotMobileOrScrolledView = !showNavbar || !isMobileView;
  const isNavSidebarOpen =
    isSidebarNavigationVisible === true || (isSidebarNavigationVisible === 'auto' && !isMobileView);
  const isAnySidebarOpen = isSideBarVisible || isNavSidebarOpen;

  return (
    <div
      data-testid={TestId.HEADER}
      data-isvisible={!isMobileScrolledView}
      className={classNames(styles.container, {
        [styles.visibleContainer]: showNavbar,
        [styles.withVisibleBanner]: showNavbar,
        [styles.withVisibleSideBar]: isSideBarVisible,
      })}
    >
      {/* Mobile scrolled PageInfo row */}
      {isMobileScrolledView && (
        <div className={styles.mobileScrolledPageInfoBar}>
          <PageInfo
            juzNumber={juzNumber}
            hizbNumber={localizedHizb}
            pageNumber={pageNumber}
            containerClassName={styles.pageInfoCustomContainerMobileScrolled}
            t={t}
          />
        </div>
      )}

      <div
        className={classNames(styles.sectionsContainer, {
          [styles.sectionsContainerMobileExpanded]: isMobileScrolledView,
        })}
      >
        {/* Start Zone: Surah Breadcrumb + Desktop PageInfo Metadata Pill */}
        <div className={styles.startZone}>
          <ChapterNavigation
            chapterName={chapterData.transliteratedName}
            isSidebarNavigationVisible={isSidebarNavigationVisible}
            onToggleSidebar={handleSidebarToggle}
            chapterNumber={getChapterNumberFromKey(verseKey)}
            hideBreadcrumbRoot={isAnySidebarOpen}
          />
          {!isMobileScrolledView && (
            <PageInfo
              juzNumber={juzNumber}
              hizbNumber={localizedHizb}
              pageNumber={pageNumber}
              containerClassName={styles.pageInfoDesktopPill}
              t={t}
            />
          )}
        </div>

        {/* Center Zone: Reading / Translation Segmented Pill */}
        <div
          className={classNames(styles.centerZone, {
            [styles.hideReadingPreferenceSectionOnMobile]: showNavbar,
          })}
        >
          <ReadingModeToggle
            isIconsOnly={isMobileScrolledView}
            context={SwitcherContext.ContextMenu}
          />
        </div>

        {/* End Zone: Quick Font Stepper, Translation Pill, Theme Toggle, Settings */}
        <div className={styles.endZone}>
          {!isAnySidebarOpen && !isMobileView && (
            <>
              <QuickFontSizeControl />
              <QuickTranslationPill />
            </>
          )}
          {!isMobileView && <QuickThemeToggle className={styles.desktopThemeToggle} />}
          <SettingsButton className={styles.settingsTrigger} />
        </div>
      </div>

      {/* Mobile Reading Mode Tabs (visible on mobile when Navbar is visible) */}
      {showNavbar && <MobileReadingTabs t={t} />}

      {isNotMobileOrScrolledView && <ProgressBar progress={progress} />}
      <PinnedVersesBar />
      {mushaf === Mushaf.QCFTajweedV4 && !isTranslationMode && showTajweedRules && (
        <TajweedColors />
      )}
    </div>
  );
};

export default ContextMenu;
