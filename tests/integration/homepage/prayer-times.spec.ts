import { expect, Page, test } from '@playwright/test';

import Homepage from '@/tests/POM/home-page';
import {
  getPrayerCityOptionTestId,
  getPrayerMethodOptionTestId,
  getPrayerMilestoneTestId,
  TestId,
} from '@/tests/test-ids';

const OBLIGATORY_PRAYER_IDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const SECONDARY_MILESTONE_KEYS = ['imsak', 'sunrise', 'sunset', 'midnight'] as const;
const PERSIAN_DIGITS_REGEX = /[\u06F0-\u06F9]/;
const ARABIC_DIGITS_REGEX = /[\u0660-\u0669]/;
const HYDRATION_WARNING_REGEX =
  /hydration|did not match|text content does not match|there was an error while hydrating/i;

interface ErrorCollector {
  pageErrors: string[];
  hydrationErrors: string[];
  consoleErrors: string[];
  assertClean: () => void;
  dispose: () => void;
}

const attachRuntimeErrorCollector = (page: Page): ErrorCollector => {
  const pageErrors: string[] = [];
  const hydrationErrors: string[] = [];
  const consoleErrors: string[] = [];

  const onPageError = (error: Error): void => {
    pageErrors.push(error.message);
  };
  const onConsole = (message: { type: () => string; text: () => string }): void => {
    const text = message.text();
    if (HYDRATION_WARNING_REGEX.test(text)) {
      hydrationErrors.push(text);
    }
    if (message.type() === 'error') {
      // Ignore expected network noise from external origins and Next.js Link legacyBehavior notice
      if (
        !/Failed to load resource|ERR_NAME_NOT_RESOLVED|net::ERR_|legacyBehavior.*deprecated/i.test(
          text,
        )
      ) {
        consoleErrors.push(text);
      }
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  return {
    pageErrors,
    hydrationErrors,
    consoleErrors,
    assertClean: () => {
      expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([]);
      expect(hydrationErrors, `React hydration warnings: ${hydrationErrors.join('\n')}`).toEqual(
        [],
      );
      expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([]);
    },
    dispose: () => {
      page.off('pageerror', onPageError);
      page.off('console', onConsole);
    },
  };
};

const getCardTimesMap = async (page: Page): Promise<Record<string, string>> => {
  const result: Record<string, string> = {};
  await Promise.all(
    OBLIGATORY_PRAYER_IDS.map(async (id) => {
      const card = page.locator(
        `[data-testid="${TestId.PRAYER_ARCH_CARD}"][data-prayer-id="${id}"]`,
      );
      const text = (await card.innerText()).trim();
      result[id] = text;
    }),
  );
  return result;
};

const selectCityInModal = async (page: Page, query: string, cityId: string): Promise<void> => {
  await page.getByTestId(TestId.PRAYER_LOCATION_TRIGGER).click();
  const modal = page.getByTestId(TestId.PRAYER_LOCATION_MODAL);
  await expect(modal).toBeVisible();

  const searchInput = modal.getByTestId(TestId.PRAYER_CITY_SEARCH);
  await expect(searchInput).toBeVisible();
  await searchInput.fill(query);

  const cityOption = modal.getByTestId(getPrayerCityOptionTestId(cityId));
  await expect(cityOption).toBeVisible();
  await cityOption.click();
  await expect(modal).toBeHidden();
};

test.describe('Homepage Prayer Times Sanctuary', { tag: ['@homepage', '@prayer-times'] }, () => {
  let homePage: Homepage;

  test.beforeEach(async ({ page, context }) => {
    homePage = new Homepage(page, context);
  });

  test('renders non-empty city, calculation method, 5 prayer arches, and sunrise without errors', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/');

      const ribbon = page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON);
      await expect(ribbon).toBeVisible();

      const locationName = page.getByTestId(TestId.PRAYER_LOCATION_NAME);
      const methodName = page.getByTestId(TestId.PRAYER_METHOD_NAME);
      await expect(locationName).toBeVisible();
      await expect(methodName).toBeVisible();

      expect((await locationName.innerText()).trim().length).toBeGreaterThan(0);
      expect((await methodName.innerText()).trim().length).toBeGreaterThan(0);

      const cards = ribbon.getByTestId(TestId.PRAYER_ARCH_CARD);
      await expect(cards).toHaveCount(5);

      await Promise.all(
        OBLIGATORY_PRAYER_IDS.map((prayerId) =>
          expect(
            ribbon.locator(
              `[data-testid="${TestId.PRAYER_ARCH_CARD}"][data-prayer-id="${prayerId}"]`,
            ),
          ).toHaveCount(1),
        ),
      );

      const sunrisePill = page.getByTestId(TestId.PRAYER_SUNRISE_PILL);
      await expect(sunrisePill).toBeVisible();
      await expect(sunrisePill).toContainText(/\d{1,2}:\d{2}/);

      await expect(page.getByTestId(TestId.FAJR_SUNRISE_META)).toContainText(/\d{1,2}:\d{2}/);

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });

  test('switches cities, recalculates times, updates method, and persists across reload', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/');
      await expect(page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON)).toBeVisible();

      // First select London so we have a deterministic baseline regardless of host timezone
      await selectCityInModal(page, 'London', 'london');
      await expect(page.getByTestId(TestId.PRAYER_LOCATION_NAME)).toHaveText('London');
      const londonTimes = await getCardTimesMap(page);

      // Now search and select Mashhad (Iran)
      await selectCityInModal(page, 'Mashhad', 'mashhad');
      await expect(page.getByTestId(TestId.PRAYER_LOCATION_NAME)).toHaveText('Mashhad');
      await expect(page.getByTestId(TestId.PRAYER_METHOD_NAME)).toContainText(
        'University of Tehran',
      );
      const mashhadTimes = await getCardTimesMap(page);

      // Astronomical prayer times for Mashhad and London must differ
      const changedCount = OBLIGATORY_PRAYER_IDS.filter(
        (id) => mashhadTimes[id] !== londonTimes[id],
      ).length;
      expect(changedCount).toBeGreaterThan(0);

      // Change calculation method via the Calculation tab
      await page.getByTestId(TestId.PRAYER_LOCATION_TRIGGER).click();
      const modal = page.getByTestId(TestId.PRAYER_LOCATION_MODAL);
      await expect(modal).toBeVisible();
      await modal.getByRole('tab', { name: 'Calculation' }).click();
      await modal.getByTestId(getPrayerMethodOptionTestId('JAFARI')).click();
      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();

      await expect(page.getByTestId(TestId.PRAYER_METHOD_NAME)).toContainText('Qom');

      // Wait for Redux persist to flush to localStorage, then reload
      await expect
        .poll(async () => {
          const persisted = await homePage.getPersistedValue('prayerTimes');
          return {
            selectedCityId: persisted?.selectedCityId,
            calculationMethod: persisted?.calculationMethod,
          };
        })
        .toEqual({
          selectedCityId: 'mashhad',
          calculationMethod: 'JAFARI',
        });

      await homePage.reload();

      await expect(page.getByTestId(TestId.PRAYER_LOCATION_NAME)).toHaveText('Mashhad');
      await expect(page.getByTestId(TestId.PRAYER_METHOD_NAME)).toContainText('Qom');

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });

  test('toggles All times panel and Asr virtue quote with Quran 2:238 citation and aria-expanded', async ({
    page,
    isMobile,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/');
      await expect(page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON)).toBeVisible();

      // Toggle "All times"
      const allTimesToggle = page.getByTestId(TestId.PRAYER_ALL_TIMES_TOGGLE);
      await expect(allTimesToggle).toHaveAttribute('aria-expanded', 'false');
      await allTimesToggle.click();
      await expect(allTimesToggle).toHaveAttribute('aria-expanded', 'true');

      const allTimesPanel = page.getByTestId(TestId.PRAYER_ALL_TIMES_PANEL);
      await expect(allTimesPanel).toBeVisible();

      await Promise.all(
        SECONDARY_MILESTONE_KEYS.map(async (key) => {
          const chip = allTimesPanel.getByTestId(getPrayerMilestoneTestId(key));
          await expect(chip).toBeVisible();
          await expect(chip).toContainText(/\d{1,2}:\d{2}/);
        }),
      );

      // Toggle Virtue quote on Asr card and verify Quran 2:238 citation
      const asrCard = page.locator(
        `[data-testid="${TestId.PRAYER_ARCH_CARD}"][data-prayer-id="asr"]`,
      );
      await asrCard.scrollIntoViewIfNeeded();

      const virtueButton = asrCard.getByRole('button', { name: 'Virtue' });
      await expect(virtueButton).toHaveAttribute('aria-expanded', 'false');
      if (isMobile) {
        await virtueButton.focus();
        await page.keyboard.press('Enter');
      } else {
        await virtueButton.click();
      }

      const closeVirtueButton = asrCard.getByRole('button', { name: 'Close' });
      await expect(closeVirtueButton).toHaveAttribute('aria-expanded', 'true');
      await expect(asrCard).toContainText('Quran 2:238');

      if (isMobile) {
        await closeVirtueButton.focus();
        await page.keyboard.press('Enter');
      } else {
        await closeVirtueButton.click();
      }
      await expect(asrCard.getByRole('button', { name: 'Virtue' })).toHaveAttribute(
        'aria-expanded',
        'false',
      );

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });

  test('renders Persian RTL locale with Persian digits, Solar Hijri date, localized countdown, and no horizontal overflow', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/fa');

      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
      await expect(page.locator('html')).toHaveAttribute('lang', 'fa');

      const ribbon = page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON);
      await expect(ribbon).toBeVisible();

      // Solar Hijri secondary date uses Persian digits and does not contain ASCII digits
      const secondaryDateText = (
        await page.getByTestId(TestId.PRAYER_SECONDARY_DATE).innerText()
      ).trim();
      expect(secondaryDateText).toMatch(PERSIAN_DIGITS_REGEX);
      expect(secondaryDateText).not.toMatch(
        /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/i,
      );

      // Sunrise time uses Persian digits
      const sunriseText = (await page.getByTestId(TestId.PRAYER_SUNRISE_PILL).innerText()).trim();
      expect(sunriseText).toMatch(PERSIAN_DIGITS_REGEX);

      // Localized countdown uses Persian digits/units and no English 'h'/'m' abbreviations
      const countdownText = (
        await page.getByTestId(TestId.PRAYER_COUNTDOWN_TIMER).innerText()
      ).trim();
      expect(countdownText).toMatch(PERSIAN_DIGITS_REGEX);
      expect(countdownText).not.toMatch(/\b\d+\s*[hm]\b/i);
      expect(countdownText).toMatch(/ساعت|دقیقه/);

      // No horizontal page overflow in RTL layout
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasOverflow).toBe(false);

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });

  test('renders Arabic RTL locale with Arabic numerals, localized countdown, Quran 2:238 citation, and no horizontal overflow', async ({
    page,
    isMobile,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/ar');

      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
      await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

      const ribbon = page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON);
      await expect(ribbon).toBeVisible();

      const sunriseText = (await page.getByTestId(TestId.PRAYER_SUNRISE_PILL).innerText()).trim();
      expect(sunriseText).toMatch(ARABIC_DIGITS_REGEX);

      const countdownText = (
        await page.getByTestId(TestId.PRAYER_COUNTDOWN_TIMER).innerText()
      ).trim();
      expect(countdownText).toMatch(ARABIC_DIGITS_REGEX);
      expect(countdownText).not.toMatch(/\b\d+\s*[hm]\b/i);
      expect(countdownText).toMatch(/س|د|دقيقة/);

      const asrCard = page.locator(
        `[data-testid="${TestId.PRAYER_ARCH_CARD}"][data-prayer-id="asr"]`,
      );
      const asrVirtueButton = asrCard.getByRole('button');
      if (isMobile) {
        await asrVirtueButton.focus();
        await page.keyboard.press('Enter');
      } else {
        await asrCard.scrollIntoViewIfNeeded();
        await asrVirtueButton.click();
      }
      await expect(asrCard).toContainText('القرآن الكريم، البقرة: ٢٣٨');

      const hasRibbonOverflow = await ribbon.evaluate(
        (el) =>
          el.getBoundingClientRect().width >
          (window.visualViewport?.width ?? window.innerWidth) + 1,
      );
      expect(hasRibbonOverflow).toBe(false);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasOverflow).toBe(false);

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });

  test('renders cleanly across Light, Dark, and Sepia themes without runtime errors', async ({
    page,
  }) => {
    const errors = attachRuntimeErrorCollector(page);
    try {
      await homePage.goTo('/');
      const ribbon = page.getByTestId(TestId.SPIRITUAL_PRAYER_RIBBON);
      await expect(ribbon).toBeVisible();

      // Switch through Light, Dark, and Sepia themes via the homepage navigation drawer
      // eslint-disable-next-line no-restricted-syntax
      for (const theme of ['light', 'dark', 'sepia'] as const) {
        // eslint-disable-next-line no-await-in-loop
        await page.getByTestId(TestId.OPEN_NAVIGATION_DRAWER).click();
        // eslint-disable-next-line no-await-in-loop
        await page.getByTestId(TestId.CHANGE_THEME_BUTTON).click();
        // eslint-disable-next-line no-await-in-loop
        await page.getByTestId(`theme-option-${theme}`).click();
        // eslint-disable-next-line no-await-in-loop
        await page.keyboard.press('Escape');

        // eslint-disable-next-line no-await-in-loop
        await expect
          .poll(() =>
            page.evaluate(
              () =>
                document.documentElement.getAttribute('data-theme') ||
                document.body.getAttribute('data-theme'),
            ),
          )
          .toBe(theme);
        // eslint-disable-next-line no-await-in-loop
        await expect(ribbon).toBeVisible();
        // eslint-disable-next-line no-await-in-loop
        await expect(page.getByTestId(TestId.PRAYER_LOCATION_TRIGGER)).toBeVisible();
      }

      errors.assertClean();
    } finally {
      errors.dispose();
    }
  });
});
