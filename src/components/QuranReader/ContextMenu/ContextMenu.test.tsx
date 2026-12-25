/* eslint-disable max-lines */
import React from 'react';

import { TooltipProvider } from '@radix-ui/react-tooltip';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ContextMenu from './index';

import ThemeType from '@/redux/types/ThemeType';
import { TestId } from '@/tests/test-ids';
import { Mushaf, ReadingPreference } from '@/types/QuranReader';

const mockHandleSidebarToggle = vi.fn();
const mockSwitchReadingPreference = vi.fn();
const mockDispatch = vi.fn();
const mockOnSettingsChange = vi.fn();

let mockLang = 'en';
let mockIsMobile = false;

interface MockContextMenuHookState {
  isSidebarNavigationVisible: boolean | 'auto';
  showNavbar: boolean;
  showReadingPreferenceSwitcher: boolean;
  isSideBarVisible: boolean;
  isExpanded: boolean;
  mushaf: Mushaf;
  verseKey: string | null;
  isTranslationMode: boolean;
  chapterData: { transliteratedName: string; versesCount: number } | null;
  juzNumber: string | null;
  localizedHizb: string;
  localizedPageNumber: string;
  pageNumber: number;
  progress: number;
  t: (key: string) => string;
  handleSidebarToggle: typeof mockHandleSidebarToggle;
}

let mockContextState: MockContextMenuHookState;

const mockReduxState = {
  quranReaderStyles: {
    quranTextFontScale: 3,
    translationFontScale: 3,
    showTajweedRules: false,
  },
  readingPreferences: {
    readingPreference: ReadingPreference.Translation,
    lastUsedReadingMode: ReadingPreference.Reading,
  },
  translations: {
    selectedTranslations: [20],
  },
  theme: {
    type: ThemeType.Light,
  },
};

vi.mock('next/router', () => ({
  useRouter: () => ({
    locale: mockLang,
    pathname: '/[chapterId]',
    asPath: '/67',
    query: {},
  }),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    lang: mockLang,
    t: (key: string, query?: unknown, options?: { default?: string }) =>
      query !== undefined ? options?.default ?? key : options?.default ?? key,
  }),
}));

vi.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: typeof mockReduxState) => unknown) => selector(mockReduxState),
  shallowEqual: () => false,
}));

vi.mock('./hooks/useContextMenuState', () => ({
  default: () => mockContextState,
}));

vi.mock('@/hooks/useIsMobile', () => ({
  default: () => mockIsMobile,
}));

vi.mock('@/hooks/useReadingPreferenceSwitcher', () => ({
  SwitcherContext: { ContextMenu: 'context_menu', MobileTabs: 'mobile_tabs' },
  default: () => ({
    readingPreference: mockReduxState.readingPreferences.readingPreference,
    switchReadingPreference: mockSwitchReadingPreference,
    isLoading: false,
  }),
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: () => ({
    actions: { onSettingsChange: mockOnSettingsChange },
    isLoading: false,
  }),
}));

vi.mock('swr/immutable', () => ({
  default: () => ({
    data: {
      translations: [
        {
          id: 20,
          name: 'Saheeh International',
          languageName: 'english',
          translatedName: { name: 'Sahih International', languageName: 'english' },
        },
      ],
    },
    error: undefined,
    isValidating: false,
  }),
}));

vi.mock('./components/PageBookmarkAction', () => ({
  default: () => <button type="button" data-testid="page-bookmark-mock" aria-label="bookmark" />,
}));

vi.mock('../PinnedVersesBar', () => ({
  default: () => <div data-testid="pinned-verses-bar-mock" />,
}));

vi.mock('../TajweedBar/TajweedBar', () => ({
  default: () => <div data-testid="tajweed-bar-mock" />,
}));

vi.mock('@/utils/eventLogger', () => ({
  logEvent: vi.fn(),
  logValueChange: vi.fn(),
}));

vi.mock('@/icons/chevron-down.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/chevron-right.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/settings.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/sun-outline.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/moon-outline.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/sunset.svg', () => ({ default: () => <span /> }));
vi.mock('@/icons/auto.svg', () => ({ default: () => <span /> }));
vi.mock('@/public/icons/verse-by-verse.svg', () => ({ default: () => <span /> }));
vi.mock('@/public/icons/reading-mode.svg', () => ({ default: () => <span /> }));
vi.mock('@/public/icons/reading.svg', () => ({ default: () => <span /> }));
vi.mock('@/public/icons/translation-mode.svg', () => ({ default: () => <span /> }));

const renderContextMenu = () =>
  render(
    <TooltipProvider>
      <ContextMenu />
    </TooltipProvider>,
  );

describe('ContextMenu (Illuminated Reader Header)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLang = 'en';
    mockIsMobile = false;
    mockReduxState.readingPreferences.readingPreference = ReadingPreference.Translation;
    mockContextState = {
      isSidebarNavigationVisible: false,
      showNavbar: true,
      showReadingPreferenceSwitcher: true,
      isSideBarVisible: false,
      isExpanded: false,
      mushaf: Mushaf.QCFV1,
      verseKey: '67:2',
      isTranslationMode: false,
      chapterData: { transliteratedName: 'Al-Mulk', versesCount: 30 },
      juzNumber: '29',
      localizedHizb: '57',
      localizedPageNumber: '562',
      pageNumber: 562,
      progress: 25,
      t: (key: string) => ({ page: 'Page', juz: 'Juz', hizb: 'Hizb' }[key] ?? key),
      handleSidebarToggle: mockHandleSidebarToggle,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when verseKey or chapterData is unavailable', () => {
    mockContextState.verseKey = null;
    const { container } = renderContextMenu();
    expect(container.firstChild).toBeNull();
  });

  it('renders all 3 desktop zones, preserved test IDs, onboarding target, and quick controls in LTR', () => {
    renderContextMenu();

    const header = screen.getByTestId(TestId.HEADER);
    expect(header.getAttribute('data-isvisible')).toBe('true');

    // Start zone: breadcrumb & PageInfo pill
    const chapterNav = screen.getByTestId(TestId.CHAPTER_NAVIGATION);
    expect(chapterNav.tagName).toBe('BUTTON');
    expect(chapterNav.textContent).toContain('Surahs');
    expect(chapterNav.textContent).toContain('Surah Al-Mulk');
    expect(chapterNav.textContent).toContain('67');

    const pageInfo = screen.getByTestId(TestId.PAGE_INFO);
    expect(pageInfo.textContent).toContain('Page 562');
    expect(pageInfo.textContent).toContain('Juz 29');
    expect(pageInfo.textContent).toContain('Hizb 57');

    // Center zone: ReadingModeToggle + onboarding id
    expect(document.getElementById('reading-preference-switcher')).not.toBeNull();
    expect(screen.getByTestId(TestId.TRANSLATION_BUTTON)).toBeDefined();
    expect(screen.getByTestId(TestId.READING_BUTTON)).toBeDefined();

    // End zone: quick controls + settings
    expect(screen.getByTestId('quick-font-size-control')).toBeDefined();
    expect(screen.getByTestId('quick-translation-pill')).toBeDefined();
    expect(screen.getByTestId('quick-theme-toggle')).toBeDefined();
    expect(screen.getByTestId('settings-button')).toBeDefined();

    // Hairline progress bar
    const progressBar = screen.getByTestId(TestId.PROGRESS_BAR);
    expect(progressBar.getAttribute('data-progress')).toBe('25');

    // Breadcrumb toggles sidebar navigation
    fireEvent.click(chapterNav);
    expect(mockHandleSidebarToggle).toHaveBeenCalledTimes(1);
  });

  it('renders localized digits and Surah name cleanly in RTL Persian locale', () => {
    mockLang = 'fa';
    mockContextState.chapterData = { transliteratedName: 'الملك', versesCount: 30 };
    mockContextState.juzNumber = '۲۹';
    mockContextState.localizedHizb = '۵۷';

    renderContextMenu();

    const chapterNav = screen.getByTestId(TestId.CHAPTER_NAVIGATION);
    expect(chapterNav.textContent).toContain('الملك');
    expect(chapterNav.textContent).toContain('۶۷');

    const pageInfo = screen.getByTestId(TestId.PAGE_INFO);
    expect(pageInfo.textContent).toContain('۵۶۲');
    expect(pageInfo.textContent).toContain('۲۹');
  });

  it('hides quick font-size stepper and translation pill when Notes or Navigation sidebar is open', () => {
    mockContextState.isSideBarVisible = true;
    const { rerender } = renderContextMenu();

    expect(screen.queryByTestId('quick-font-size-control')).toBeNull();
    expect(screen.queryByTestId('quick-translation-pill')).toBeNull();
    expect(screen.getByTestId('quick-theme-toggle')).toBeDefined();
    expect(screen.getByTestId('settings-button')).toBeDefined();

    mockContextState.isSideBarVisible = false;
    mockContextState.isSidebarNavigationVisible = true;
    rerender(
      <TooltipProvider>
        <ContextMenu />
      </TooltipProvider>,
    );

    expect(screen.queryByTestId('quick-font-size-control')).toBeNull();
    expect(screen.queryByTestId('quick-translation-pill')).toBeNull();
  });

  it('renders semantic mobile tabs when navbar is visible and scrolled PageInfo row when collapsed on mobile', () => {
    mockIsMobile = true;
    mockContextState.showNavbar = true;
    const { rerender } = renderContextMenu();

    expect(screen.getByTestId(TestId.HEADER).getAttribute('data-isvisible')).toBe('true');
    const translationTab = screen.getByTestId(TestId.TRANSLATION_TAB);
    const readingTab = screen.getByTestId(TestId.READING_TAB);
    expect(translationTab.tagName).toBe('BUTTON');
    expect(readingTab.tagName).toBe('BUTTON');

    fireEvent.click(readingTab);
    expect(mockSwitchReadingPreference).toHaveBeenCalledWith(ReadingPreference.Reading);

    // Collapsed scrolled state on mobile
    mockContextState.showNavbar = false;
    rerender(
      <TooltipProvider>
        <ContextMenu />
      </TooltipProvider>,
    );

    expect(screen.getByTestId(TestId.HEADER).getAttribute('data-isvisible')).toBe('false');
    expect(screen.getByTestId(TestId.PAGE_INFO)).toBeDefined();
    expect(screen.queryByTestId(TestId.TRANSLATION_TAB)).toBeNull();
  });
});
