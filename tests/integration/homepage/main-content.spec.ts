import { test, expect } from '@playwright/test';

import Homepage from '@/tests/POM/home-page';
import { getJuzContainerTestId, getSurahCodexItemTestId, TestId } from '@/tests/test-ids';

let homePage: Homepage;

test.beforeEach(async ({ page, context }) => {
  homePage = new Homepage(page, context);
});

test(
  'Last visited ayah is displayed on the unified hero resume pill and clicking it takes the user to the ayah',
  { tag: ['@slow', '@homepage', '@persistence'] },
  async ({ page, isMobile }) => {
    // Go to ayah 5:10
    await homePage.goTo('/5:10');

    if (isMobile) {
      await page.waitForTimeout(1500);
      await page.mouse.wheel(0, 100);
    }

    await expect
      .poll(async () => {
        const readingTracker = await homePage.getPersistedValue('readingTracker');
        return readingTracker?.lastReadVerse?.verseKey;
      })
      .toBe('5:10');

    // Go to homepage
    await homePage.goTo();

    // Unified resume pill in the hero displays the last visited Surah & Ayah (no duplicate resume card)
    const resumePill = page.getByTestId(TestId.HERO_CONTINUE_READING_BTN);
    await expect(resumePill).toBeVisible();
    await expect(resumePill).toContainText("Al-Ma'idah");
    await expect(resumePill).toContainText('5:10');
    await expect(page.getByTestId(TestId.SANCTUARY_RESUME_ACTION)).toHaveCount(0);

    // Click on the resume pill and verify navigation to Surah 5, Ayah 10
    await Promise.all([
      page.waitForURL(/\/(al-maidah|5)\?startingVerse=10/, { waitUntil: 'networkidle' }),
      resumePill.click(),
    ]);
  },
);

test(
  'Minimalist Mushaf homepage omits retired duplicate sections while keeping the Hero Living Ayah card',
  { tag: ['@homepage', '@smoke'] },
  async ({ page }) => {
    await homePage.goTo();

    await expect(page.getByTestId('living-ayah-card')).toBeVisible();
    await expect(page.getByTestId(TestId.QURAN_IN_A_YEAR_SECTION)).toHaveCount(0);
    await expect(page.getByTestId(TestId.LEARNING_PLANS_SECTION)).toHaveCount(0);
  },
);

test('Curated Reading Guides section renders 5 same-tab links including Ayatul Kursi and Calendar', async ({
  page,
}) => {
  await homePage.goTo();

  const exploreTopicsSection = page.getByTestId(TestId.EXPLORE_TOPICS_CONTAINER);
  await expect(exploreTopicsSection).toBeVisible();

  const items = exploreTopicsSection.getByRole('link');
  await expect(items).toHaveCount(5);

  const linkMetadata = await items.evaluateAll((elements) =>
    elements.map((element) => ({
      href: element.getAttribute('href') || '',
      target: element.getAttribute('target'),
    })),
  );

  expect(linkMetadata.some(({ href }) => href.endsWith('/ayatul-kursi'))).toBe(true);
  expect(linkMetadata.some(({ href }) => href.endsWith('/calendar'))).toBe(true);
  expect(linkMetadata.every(({ target }) => target !== '_blank')).toBe(true);
});

test('Surah is selected by default', { tag: ['@smoke'] }, async ({ page }) => {
  await homePage.goTo();

  const tabContainer = page.getByTestId(TestId.TABS_CONTAINER);
  // Make sure the Surah tab is selected by default
  expect(await tabContainer.getAttribute('data-selectedtab')).toBe('surah');
});

test('All 114 surahs are displayed in the surah list', async ({ page }) => {
  await homePage.goTo();

  const codexSpread = page.getByTestId(TestId.MUSHAF_CODEX_SPREAD);
  await expect(codexSpread).toBeVisible();

  await expect(codexSpread.getByTestId(getSurahCodexItemTestId(1))).toBeVisible();
  await expect(codexSpread.getByTestId(getSurahCodexItemTestId(114))).toBeVisible();
  expect(await codexSpread.locator('[data-testid^="surah-codex-item-"]').count()).toBe(114);
});

test(
  'Mushaf Codex switches between Ledger and Grid layouts and toggles Juz Jump during search',
  { tag: ['@homepage'] },
  async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop Ledger/Grid layout toggle and Juz Jump check');

    await page.setViewportSize({ width: 1440, height: 900 });
    await homePage.goTo();

    const codexSpread = page.getByTestId(TestId.MUSHAF_CODEX_SPREAD);
    await expect(codexSpread).toBeVisible();
    await expect(codexSpread).toHaveAttribute('data-layout', 'ledger');

    const juzJump30 = page.getByTestId('juz-jump-30');
    await expect(juzJump30).toBeVisible();

    await page.getByTestId(TestId.CODEX_VIEW_GRID).click();
    await expect(codexSpread).toHaveAttribute('data-layout', 'grid');

    await page.getByTestId(TestId.CODEX_VIEW_LEDGER).click();
    await expect(codexSpread).toHaveAttribute('data-layout', 'ledger');

    const searchInput = page.getByTestId('surah-search-input');
    await searchInput.fill('Yasin');
    await expect(juzJump30).toHaveCount(0);
  },
);

test('All 30 juz are displayed when switching to the juz tab', async ({ page }) => {
  await homePage.goTo();

  const tabContainer = page.getByTestId(TestId.TABS_CONTAINER);
  const juzTab = tabContainer.getByText('Juz');
  await juzTab.click();

  await expect(tabContainer).toHaveAttribute('data-selectedtab', 'juz');

  await expect(page.getByTestId(getJuzContainerTestId(1))).toBeVisible();
  await expect(page.getByTestId(getJuzContainerTestId(30))).toBeVisible();

  // Juz 1 container should have 3 links: juz link + surahs 1 and 2
  const juz1Container = page.getByTestId(getJuzContainerTestId(1));
  const links = juz1Container.getByRole('link');
  expect(await links.count()).toBe(3);

  // Juz 30 container should have 38 links (surahs from 78 to 114 + juz link)
  const juz30Container = page.getByTestId(getJuzContainerTestId(30));
  const links30 = juz30Container.getByRole('link');
  expect(await links30.count()).toBe(38);
});

test('All 114 surahs are displayed according to the revelation order when switching to the revelation tab', async ({
  page,
}) => {
  await homePage.goTo();

  const tabContainer = page.getByTestId(TestId.TABS_CONTAINER);
  const revelationTab = tabContainer.getByText('Revelation Order');
  await revelationTab.click();

  await expect(tabContainer).toHaveAttribute('data-selectedtab', 'revelation_order');

  await expect(page.getByText("Al-'Alaq")).toBeVisible(); // Al-Alaq, first revealed surah
  await expect(page.getByText('An-Nasr')).toBeVisible(); // An-Nasr, last revealed surah

  const firstChapter = page.getByText("Al-'Alaq");
  const lastChapter = page.getByText('An-Nasr');

  // Ensure the first revealed chapter appears before the last revealed chapter
  const firstChapterBoundingBox = await firstChapter.boundingBox();
  const lastChapterBoundingBox = await lastChapter.boundingBox();
  expect(firstChapterBoundingBox!.y).toBeLessThan(lastChapterBoundingBox!.y);
});

test(
  'Hero Quick Rail displays quick-jump surah chips and opens 114 Surahs navigation',
  { tag: ['@homepage'] },
  async ({ page }) => {
    await homePage.goTo();

    const quickRail = page.getByTestId(TestId.HERO_QUICK_RAIL);
    await expect(quickRail).toBeVisible();

    const links = quickRail.getByRole('link');
    expect(await links.count()).toBeGreaterThanOrEqual(4);

    const exploreSurahsBtn = page.getByTestId(TestId.HERO_EXPLORE_SURAHS_BTN);
    await expect(exploreSurahsBtn).toBeVisible();
    await exploreSurahsBtn.click();

    await expect(page.getByTestId(TestId.SIDEBAR_NAVIGATION)).toBeVisible();
  },
);

test(
  'Hero stage, Prayer Horizon Strip, and Surah tabs fit cleanly above the fold on 1440x900 desktop',
  { tag: ['@homepage'] },
  async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop 1440x900 above-the-fold layout check');

    await page.setViewportSize({ width: 1440, height: 900 });
    await homePage.goTo();

    const hero = page.getByTestId(TestId.HOMEPAGE_HERO);
    const prayerBar = page.getByTestId(TestId.PRAYER_HORIZON_BAR);
    const tabsContainer = page.getByTestId(TestId.TABS_CONTAINER);

    await expect(hero).toBeVisible();
    await expect(prayerBar).toBeVisible();
    await expect(tabsContainer).toBeVisible();

    const prayerBox = await prayerBar.boundingBox();
    const tabsBox = await tabsContainer.boundingBox();

    expect(prayerBox).not.toBeNull();
    expect(tabsBox).not.toBeNull();
    // Prayer Horizon Strip completes cleanly above the 900px fold
    expect(prayerBox!.y + prayerBox!.height).toBeLessThan(860);
    // Surah / Juz / Revelation Order tabs peek cleanly above the bottom edge of 1440x900
    expect(tabsBox!.y).toBeLessThan(900);
  },
);
