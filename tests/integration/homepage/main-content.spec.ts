import { test, expect } from '@playwright/test';

import ayahOfTheDayData from '@/data/ayah_of_the_day.json';
import Homepage from '@/tests/POM/home-page';
import { getJuzContainerTestId, getSurahPetalCardTestId, TestId } from '@/tests/test-ids';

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
  'Quran in a Year section appears and has a Quranic verse',
  { tag: ['@slow', '@homepage', '@quran-in-a-year', '@smoke'] },
  async ({ page }) => {
    // Check if today's date has an entry in the ayah_of_the_day.json file
    const now = new Date();
    const day = String(now.getUTCDate()).padStart(2, '0');
    const month = String(now.getUTCMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = now.getUTCFullYear();
    const todayString = `${day}/${month}/${year}`;

    const ayahEntry = ayahOfTheDayData.find((entry) => entry.date === todayString);
    if (!ayahEntry) {
      test.skip(true, `No Ayah of the Day entry for today's date: ${todayString}`);
      return;
    }

    await homePage.goTo();
    await page.evaluate(() => localStorage.clear());
    await homePage.reload();

    const quranInAYearSection = page.getByTestId(TestId.QURAN_IN_A_YEAR_SECTION);
    await expect(quranInAYearSection).toBeVisible();
    await expect
      .poll(async () => (await quranInAYearSection.textContent()) || '')
      .toContain('Week’s Reading'); // Translator name indicates verse + translation rendered
  },
);

test(
  'Learning Plans section appears with at least 3 items',
  { tag: ['@homepage', '@learning-plans', '@smoke'] },
  async ({ page }) => {
    await page.route('**/courses*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              id: 'course-1',
              title: 'The Rescuer: Powerful Lessons in Surah Al-Mulk',
              slug: 'the-rescuer-powerful-lessons-in-surah-al-mulk',
              thumbnail: '/images/homepage.png',
              image: '/images/homepage.png',
              authors: [{ name: 'Quran.ir' }],
              lessons: [],
            },
            {
              id: 'course-2',
              title: 'Four Pillars of Surah Al-Kahf',
              slug: 'four-pillars-of-surah-al-kahf',
              thumbnail: '/images/homepage.png',
              image: '/images/homepage.png',
              authors: [{ name: 'Quran.ir' }],
              lessons: [],
            },
            {
              id: 'course-3',
              title: 'Reflections on Surah Yaseen',
              slug: 'reflections-on-surah-yaseen',
              thumbnail: '/images/homepage.png',
              image: '/images/homepage.png',
              authors: [{ name: 'Quran.ir' }],
              lessons: [],
            },
          ],
          pagination: { hasNextPage: false, hasPreviousPage: false },
        }),
      });
    });

    await homePage.goTo();

    const learningPlansSection = page.getByTestId(TestId.COURSES_LIST);
    await expect(learningPlansSection).toBeVisible();

    const items = learningPlansSection.getByRole('link');
    expect(await items.count()).toBeGreaterThanOrEqual(3);
  },
);

test('Explore Topics section appears with at least 1 item', async ({ page }) => {
  await homePage.goTo();

  const exploreTopicsSection = page.getByTestId(TestId.EXPLORE_TOPICS_CONTAINER);
  await expect(exploreTopicsSection).toBeVisible();

  const items = exploreTopicsSection.getByRole('link');
  expect(await items.count()).toBeGreaterThanOrEqual(1);
});

test('Surah is selected by default', { tag: ['@smoke'] }, async ({ page }) => {
  await homePage.goTo();

  const tabContainer = page.getByTestId(TestId.TABS_CONTAINER);
  // Make sure the Surah tab is selected by default
  expect(await tabContainer.getAttribute('data-selectedtab')).toBe('surah');
});

test('All 114 surahs are displayed in the surah list', async ({ page }) => {
  await homePage.goTo();

  const surahBoard = page.getByTestId(TestId.ISLAMIC_SANCTUARY_BOARD);
  await expect(surahBoard).toBeVisible();

  await expect(surahBoard.getByTestId(getSurahPetalCardTestId(1))).toBeVisible();
  await expect(surahBoard.getByTestId(getSurahPetalCardTestId(114))).toBeVisible();
  expect(await surahBoard.locator('[data-testid^="surah-petal-card-"]').count()).toBe(114);
});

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
