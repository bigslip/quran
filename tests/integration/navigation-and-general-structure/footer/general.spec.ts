import { expect, test } from '@playwright/test';

import Homepage from '@/tests/POM/home-page';

const expectedFooterLinks = [
  { text: 'Sitemap', href: '/sitemap.xml', target: '_blank' },
  { text: 'Privacy', href: '/privacy', target: '_blank' },
  { text: 'Terms and Conditions', href: '/terms-and-conditions', target: '_blank' },
] as const;

let homePage: Homepage;

test.beforeEach(async ({ page, context }) => {
  homePage = new Homepage(page, context);
  await homePage.goTo('/');
});

test('Copyright year is current', { tag: ['@fast', '@footer'] }, async ({ page }) => {
  const footer = page.locator('footer');
  const currentYear = new Date().getFullYear().toString();
  await expect(footer).toContainText(`© ${currentYear} Quran.ir`);
});

test(
  'Only Sitemap, Privacy, and Terms and Conditions links are present in the footer',
  { tag: ['@fast', '@footer'] },
  async ({ page }) => {
    const footer = page.locator('footer');
    const allLinks = footer.locator('a');

    await expect(allLinks).toHaveCount(expectedFooterLinks.length);

    await Promise.all(
      expectedFooterLinks.map(async (expectedLink, index) => {
        const link = allLinks.nth(index);
        await expect(link).toHaveText(expectedLink.text);
        await expect(link).toHaveAttribute('href', expectedLink.href);
        await expect(link).toHaveAttribute('target', expectedLink.target);
      }),
    );
  },
);

test(
  'No app download links are rendered in the footer',
  { tag: ['@fast', '@footer'] },
  async ({ page }) => {
    const footer = page.locator('footer');

    await expect(footer.locator('a[href*="play.google.com"]')).toHaveCount(0);
    await expect(footer.locator('a[href*="apps.apple.com"]')).toHaveCount(0);

    const retiredAppLabels = ['Quran For Android', 'Quran iOS', 'App Store', 'Google Play'];
    await Promise.all(
      retiredAppLabels.map(async (label) => {
        await expect(footer.getByRole('link', { name: new RegExp(label, 'i') })).toHaveCount(0);
        await expect(footer.getByText(new RegExp(label, 'i'))).toHaveCount(0);
      }),
    );
  },
);
