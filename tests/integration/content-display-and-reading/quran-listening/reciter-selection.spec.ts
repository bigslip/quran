import { test, expect } from '@playwright/test';

import Homepage from '@/tests/POM/home-page';
import { TestId } from '@/tests/test-ids';

let homePage: Homepage;

test.beforeEach(async ({ page, context }) => {
  homePage = new Homepage(page, context);

  await homePage.goTo('/1');
});

test(
  'The reciter list should be scrollable on small heights device',
  { tag: ['@reciter', '@reading', '@audio'] },
  async ({ page, isMobile }) => {
    // If it's desktop, set the viewport height to a small value to force scrolling
    if (!isMobile) {
      await page.setViewportSize({ width: 1280, height: 400 });
    }

    // Start playback so the audio player dock mounts
    const playVerseButton = page.locator('#play-verse-button').first();
    await playVerseButton.waitFor({ state: 'visible' });
    await playVerseButton.scrollIntoViewIfNeeded();
    await playVerseButton.click();

    // Wait for the audio player to be visible before interacting with its controls
    await expect(page.getByTestId(TestId.AUDIO_PLAYER_BODY)).toBeVisible();

    const reciterTrigger = page.locator('#audio-player-reciter-trigger');
    await expect(reciterTrigger).toBeVisible();
    await reciterTrigger.click();

    const reciterList = page.locator('#audio-player-reciter-list');
    await expect(reciterList).toBeVisible();

    const reciterItems = reciterList.locator('button');
    await expect(reciterItems.first()).toBeVisible({ timeout: 10000 });

    // Ensure the reciter list is scrollable
    const scrollMetrics = await reciterList.evaluate((element) => ({
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      overflowY: window.getComputedStyle(element).overflowY,
    }));

    // The scrollHeight should be greater than clientHeight for scrolling to be possible
    expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);
    expect(['auto', 'scroll']).toContain(scrollMetrics.overflowY);

    const recitersCount = await reciterItems.count();
    expect(recitersCount).toBeGreaterThan(0);

    // Ensure first reciter is clickable and persists selection
    const firstReciter = reciterItems.first();
    await firstReciter.click();
    await expect(reciterList).not.toBeVisible();

    // Reopen to verify selected check mark on the chosen reciter
    await reciterTrigger.click();
    await expect(reciterList).toBeVisible();
    const reopenedFirstReciter = reciterList.locator('button').first();
    await expect(reopenedFirstReciter).toHaveAttribute('data-selected', 'true');
    await expect(reopenedFirstReciter.locator('svg')).toBeVisible();
  },
);
