import ThemeType from '@/redux/types/ThemeType';
import { QuranFont } from '@/types/QuranReader';

export enum TestId {
  MORE_SETTINGS_TAB = 'more',
  TRANSLATION_SETTINGS_TAB = 'translation',
  ARABIC_SETTINGS_TAB = 'arabic',
  AUTH_UPDATE_PROFILE_CHANGE_PASSWORD_SECTION = 'auth-update-profile-change-password-section',
  AUTH_UPDATE_PROFILE_CONFIRM_NEW_PASSWORD_INPUT = 'auth-update-profile-confirm-new-password-input',
  AUTH_UPDATE_PROFILE_CURRENT_PASSWORD_INPUT = 'auth-update-profile-current-password-input',
  AUTH_UPDATE_PROFILE_EDIT_DETAILS_SECTION = 'auth-update-profile-edit-details-section',
  AUTH_UPDATE_PROFILE_EMAIL_NOTIFICATION_SETTINGS_CHECKBOX = 'auth-update-profile-email-notification-settings-checkbox',
  AUTH_UPDATE_PROFILE_EMAIL_NOTIFICATION_SETTINGS_SECTION = 'auth-update-profile-email-notification-settings-section',
  AUTH_UPDATE_PROFILE_NEW_PASSWORD_INPUT = 'auth-update-profile-new-password-input',
  AUTH_UPDATE_PROFILE_PERSONALIZATION_SECTION = 'auth-update-profile-personalization-section',
  AUTH_UPDATE_PROFILE_PROFILE_INPUT = 'auth-update-profile-input',
  AUDIO_CLOSE_PLAYER = 'audio-close-player',
  AUDIO_DOWNLOAD_BUTTON = 'audio-download-button',
  AUDIO_ELAPSED = 'audio-elapsed',
  AUDIO_EXPERIENCE_BUTTON = 'audio-experience-button',
  AUDIO_NEXT_AYAH = 'audio-next-ayah',
  AUDIO_PAUSE_TOGGLE = 'audio-pause-toggle',
  AUDIO_PLAY_TOGGLE = 'audio-play-toggle',
  AUDIO_PLAYER_BODY = 'audio-player-body',
  AUDIO_PREV_AYAH = 'audio-prev-ayah',
  AUDIO_RECITER_TRIGGER = 'audio-reciter-trigger',
  AUDIO_REPEAT_BUTTON = 'audio-repeat-button',
  AUTO_BUTTON = 'auto-button',
  AYAH_SELECTION = 'ayah-selection',
  BANNER = 'banner',
  CHANGE_THEME_BUTTON = 'change-theme',
  BISMILLAH_SECTION = 'bismillah-section',
  BOTTOM_ACTION_TAB_TAFSIR = 'bottom-action-tab-tafsir',
  CHAPTER_AND_JUZ_LIST = 'chapter-and-juz-list',
  CHAPTER_BEGINNING_BUTTON = 'chapter-beginning-button',
  CHAPTER_CARD = 'chapter-card',
  CHAPTER_NAVIGATION = 'chapter-navigation',
  CHAPTER_TITLE = 'chapter-title',
  COMMUNITY_SECTION = 'community-section',
  COUNTER = 'counter',
  COUNTER_VALUE = 'counter-value',
  COURSES_LIST = 'courses-list',
  DARK_BUTTON = 'dark-button',
  DECREMENT_BUTTON = 'decrement-button',
  END_OF_SCROLLING_CONTROLS = 'end-of-scrolling-controls',
  EXPLORE_TOPICS_CONTAINER = 'explore-topics-container',
  FOOTNOTE_CONTENT = 'footnote-content',
  FORM_BUILDER_VALIDATION_ERRORS = 'form-builder-validation-errors',
  HEADER = 'header',
  INCREMENT_BUTTON = 'increment-button',
  JUZ_BUTTON = 'juz-button',
  LANG_SELECTION = 'lang-selection',
  LANGUAGE_CONTAINER = 'language-container',
  LANGUAGE_SELECTOR = 'language-selector',
  LANGUAGE_SELECTOR_BUTTON = 'language-selector-button',
  LEARNING_PLAN_BANNER = 'learning-plan-banner',
  LEARNING_PLAN_ENROLL_BUTTON = 'learning-plan-enroll-button',
  LEARNING_PLAN_LESSON_VIEW = 'learning-plan-lesson-view',
  LEARNING_PLANS_SECTION = 'learning-plans-section',
  LESSON_MARK_COMPLETE_BUTTON = 'lesson-mark-complete-button',
  LIGHT_BUTTON = 'light-button',
  LINES = 'lines',
  LISTEN_BUTTON = 'listen-button',
  ROOT_DIALOG = 'root-dialog',
  LOGOUT_BUTTON = 'profile-menu-item-logout',
  MODAL_CONTENT = 'modal-content',
  MORE_RESULTS = 'more-results',
  MY_QURAN_RECENT_CONTENT_ITEM = 'my-quran-recent-content-item',
  MY_QURAN_RECENT_CONTENT_EMPTY_STATE = 'my-quran-recent-content-empty-state',
  MY_QURAN_RECENT_CONTENT_VERSE_METADATA = 'my-quran-recent-content-verse-metadata',
  NAVBAR = 'navbar',
  NAVIGATE_QURAN_BUTTON = 'navigate-quran-button',
  NAVIGATION_DRAWER = 'navigation-drawer',
  NAVIGATION_DRAWER_CLOSE_BUTTON = 'drawer-close-button',
  NAVIGATION_DRAWER_BODY = 'navigation-drawer-body',
  NAVIGATION_LINKS_OUR_PROJECTS = 'navigation-links-our-projects',
  NEXT_PAGE_BUTTON = 'next-page-button',
  NEXT_SURAH_BUTTON = 'next-surah-button',
  OPEN_NAVIGATION_DRAWER = 'open-navigation-drawer',
  OPEN_SEARCH_DRAWER = 'open-search-drawer',
  PAGE_BUTTON = 'page-button',
  PAGE_INFO = 'page-info',
  PAGE_NAVIGATION_BUTTONS = 'page-navigation-buttons',
  PASSWORD_VALIDATION = 'password-validation',
  PAUSE_BUTTON = 'pause-button',
  PLAYBACK_RATE_MENU = 'playback-rate-menu',
  POPULAR_BUTTON = 'popular-button',
  POPULAR_SEARCH_SECTION = 'popular-search-section',
  PREVIOUS_SURAH_BUTTON = 'previous-surah-button',
  PROFILE_AVATAR_BUTTON = 'profile-avatar-button',
  PROGRESS_BAR = 'progress-bar',
  QUICK_LINKS = 'quick-links',
  QURAN_IN_A_YEAR_SECTION = 'quran-in-a-year-section',
  QURAN_READER_CHAPTER_EVENT = 'quran-reader-chapter-event',
  RAMADAN_CHALLENGE_GUEST_USER_BUTTON = 'ramadan-challenge-guest-user-button',
  RAMADAN_CHALLENGE_GUEST_USER_BUTTON_SPINNER = 'ramadan-challenge-guest-user-button-spinner',
  RAMADAN_CHALLENGE_ENROLL_BUTTON = 'ramadan-challenge-enroll-button',
  RAMADAN_CHALLENGE_ENROLL_BUTTON_SPINNER = 'ramadan-challenge-enroll-button-spinner',
  RAMADAN_CHALLENGE_ENROLL_BUTTON_NOTIFICATION = 'ramadan-challenge-enroll-button-notification',
  RAMADAN_CHALLENGE_ENROLL_BUTTON_NOTIFICATION_SPINNER = 'ramadan-challenge-enroll-button-notification-spinner',
  READING_BUTTON = 'reading-button',
  READING_TAB = 'reading-tab',
  REPEAT_AUDIO_MODAL = 'repeat-audio-modal',
  SEARCH_DRAWER_CONTAINER = 'search-drawer-container',
  SEARCH_DRAWER_HEADER = 'search-drawer-header',
  SEARCH_RESULTS = 'search-results',
  SETTINGS_BUTTON = 'settings-button',
  SETTINGS_DRAWER = 'settings-drawer',
  SETTINGS_DRAWER_BODY = 'settings-drawer-body',
  SEPIA_BUTTON = 'sepia-button',
  SIDEBAR_NAVIGATION = 'sidebar-navigation',
  SIGNUP_BUTTON = 'signup-button',
  SURAH_INFO_BUTTON = 'surah-info-button',
  SURAH_NAME = 'surah-name',
  SURAH_NUMBER_OF_AYAHS = 'surah-number-of-ayahs',
  SURAH_REVELATION_PLACE = 'surah-revelation-place',
  SYLLABUS_BUTTON = 'syllabus-button',
  TABS_CONTAINER = 'tabs-container',
  TAJWEED_BUTTON = 'tajweed-button',
  TEXT_INDOPAK_BUTTON = 'text_indopak-button',
  TEXT_UTHMANI_BUTTON = 'text_uthmani-button',
  THEME_SWITCHER = 'theme-switcher',
  TRANSLATION_BUTTON = 'translation-button',
  TRANSLATION_SELECT = 'translation-select',
  TRANSLATION_TAB = 'translation-tab',
  TRANSLATION_CARD = 'translation-card',
  VERIFICATION_CODE = 'verification-code',
  VERSE_BUTTON = 'verse-button',
  VERSE_LIST = 'verse-list',
  WBW_TRANSLATION = 'wbw-translation',
  WBW_TRANSLITERATION = 'wbw-transliteration',
  WORD_BY_WORD = 'wbw-language-select',

  // Study Mode SSR Test IDs
  STUDY_MODE_MODAL = 'study-mode-modal',
  STUDY_MODE_HEADER = 'study-mode-header',
  STUDY_MODE_CLOSE_BUTTON = 'study-mode-close-button',
  STUDY_MODE_PREV_VERSE_BUTTON = 'study-mode-prev-verse-button',
  STUDY_MODE_NEXT_VERSE_BUTTON = 'study-mode-next-verse-button',
  STUDY_MODE_CHAPTER_SELECTOR = 'study-mode-chapter-selector',
  STUDY_MODE_VERSE_SELECTOR = 'study-mode-verse-selector',
  STUDY_MODE_TAB_TAFSIR = 'study-mode-tab-tafsir',
  STUDY_MODE_TAB_REFLECTIONS = 'study-mode-tab-reflections',
  STUDY_MODE_TAB_LESSONS = 'study-mode-tab-lessons',
  STUDY_MODE_TAB_ANSWERS = 'study-mode-tab-answers',
  STUDY_MODE_CONTENT = 'study-mode-content',
  STUDY_MODE_SKELETON = 'study-mode-skeleton',
  STUDY_MODE_ERROR = 'study-mode-error',
  STUDY_MODE_RETRY_BUTTON = 'study-mode-retry-button',
  STUDY_MODE_VERSE_TEXT = 'study-mode-verse-text',

  // Homepage Hero Quick Rail & Sanctuary Board Test IDs
  HOMEPAGE_HERO = 'homepage-hero',
  HERO_QUICK_RAIL = 'hero-quick-rail',
  HERO_CONTINUE_READING_BTN = 'hero-continue-reading-btn',
  HERO_EXPLORE_SURAHS_BTN = 'hero-explore-surahs-btn',
  SANCTUARY_RESUME_ACTION = 'sanctuary-resume-action',
  ISLAMIC_SANCTUARY_BOARD = 'islamic-sanctuary-board',
  MUSHAF_CODEX_SPREAD = 'mushaf-codex-spread',
  CODEX_VIEW_LEDGER = 'codex-view-ledger',
  CODEX_VIEW_GRID = 'codex-view-grid',

  // Prayer Times Ribbon & Location Modal Test IDs
  SPIRITUAL_PRAYER_RIBBON = 'spiritual-prayer-ribbon',
  PRAYER_HORIZON_BAR = 'prayer-horizon-bar',
  PRAYER_HORIZON_ITEM = 'prayer-horizon-item',
  PRAYER_HIJRI_DATE = 'prayer-hijri-date',
  PRAYER_SECONDARY_DATE = 'prayer-secondary-date',
  PRAYER_LOCATION_TRIGGER = 'prayer-location-trigger',
  PRAYER_LOCATION_NAME = 'prayer-location-name',
  PRAYER_METHOD_NAME = 'prayer-method-name',
  PRAYER_COUNTDOWN_TIMER = 'prayer-countdown-timer',
  PRAYER_SUNRISE_PILL = 'prayer-sunrise-pill',
  PRAYER_ALL_TIMES_TOGGLE = 'prayer-all-times-toggle',
  PRAYER_ALL_TIMES_PANEL = 'prayer-all-times-panel',
  PRAYER_ARCH_CARD = 'prayer-arch-card',
  FAJR_SUNRISE_META = 'fajr-sunrise-meta',
  PRAYER_LOCATION_MODAL = 'prayer-location-modal',
  PRAYER_CITY_SEARCH = 'prayer-city-search',
  PRAYER_DETECT_LOCATION_BTN = 'prayer-detect-location-btn',
  PRAYER_RESET_AUTO_BTN = 'prayer-reset-auto-btn',
  PRAYER_METHOD_OPTION_AUTO = 'prayer-method-option-AUTO',
}

export type SettingsQuranFont = QuranFont.IndoPak | QuranFont.Uthmani | QuranFont.Tajweed;

const THEME_BUTTON_TEST_IDS: Record<ThemeType, TestId> = {
  [ThemeType.Auto]: TestId.AUTO_BUTTON,
  [ThemeType.Light]: TestId.LIGHT_BUTTON,
  [ThemeType.Dark]: TestId.DARK_BUTTON,
  [ThemeType.Sepia]: TestId.SEPIA_BUTTON,
};

const QURAN_FONT_BUTTON_TEST_IDS: Record<SettingsQuranFont, TestId> = {
  [QuranFont.IndoPak]: TestId.TEXT_INDOPAK_BUTTON,
  [QuranFont.Uthmani]: TestId.TEXT_UTHMANI_BUTTON,
  [QuranFont.Tajweed]: TestId.TAJWEED_BUTTON,
};

export const getChapterContainerTestId = (chapterId: number): string =>
  `chapter-${chapterId}-container`;

export const getJuzContainerTestId = (juzNumber: number): string => `juz-${juzNumber}-container`;

export const getLanguageItemTestId = (locale: string): string => `language-item-${locale}`;

export const getSyllabusLessonTestId = (lessonNumber: number): string =>
  `syllabus-lesson-${lessonNumber}`;

export const getTafsirSelectionTestId = (tafsirId: string): string =>
  `tafsir-selection-${tafsirId}`;

export const getVerseArabicTestId = (verseKey: string): string => `verse-arabic-${verseKey}`;

export const getVerseTestId = (verseKey: string): string => `verse-${verseKey}`;

export const getThemeButtonTestId = (theme: ThemeType): TestId => THEME_BUTTON_TEST_IDS[theme];

export const getQuranFontButtonTestId = (font: SettingsQuranFont): TestId =>
  QURAN_FONT_BUTTON_TEST_IDS[font];

export const getPrayerCityOptionTestId = (cityId: string): string => `prayer-city-option-${cityId}`;

export const getPrayerMethodOptionTestId = (methodId: string): string =>
  `prayer-method-option-${methodId}`;

export const getPrayerMilestoneTestId = (milestoneKey: string): string =>
  `milestone-${milestoneKey}`;

export const getPrayerTimeTestId = (prayerId: string): string => `prayer-time-${prayerId}`;

export const getSurahPetalCardTestId = (chapterId: number): string =>
  `surah-petal-card-${chapterId}`;

export const getSurahCodexItemTestId = (chapterId: number | string): string =>
  `surah-codex-item-${chapterId}`;

export const getThemeOptionTestId = (theme: string): string => `theme-option-${theme}`;
