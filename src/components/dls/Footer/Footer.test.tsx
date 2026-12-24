import React from 'react';

import { cleanup, render, screen, within } from '@testing-library/react';
import { useRouter } from 'next/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Footer from './Footer';

import { ROUTES } from '@/utils/navigation';

vi.mock('next/router', () => ({
  useRouter: vi.fn(),
}));

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, ...args: unknown[]) => {
      const options = args[1] as { default?: string } | undefined;
      return options?.default ?? key;
    },
    lang: 'en',
  }),
}));

vi.mock('./FooterThemeSwitcher', () => ({
  default: () => React.createElement('button', { type: 'button' }, 'Theme Auto'),
}));

vi.mock('./FooterLanguageSelector', () => ({
  default: () => React.createElement('button', { type: 'button' }, 'Language English'),
}));

describe('Footer', () => {
  beforeEach(() => {
    vi.mocked(useRouter).mockReturnValue({
      pathname: '/',
      locale: 'en',
    } as ReturnType<typeof useRouter>);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null on login routes', () => {
    // Arrange
    vi.mocked(useRouter).mockReturnValue({
      pathname: '/login',
      locale: 'en',
    } as ReturnType<typeof useRouter>);

    // Act
    const { container } = render(<Footer />);

    // Assert
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
  });

  it('renders the footer on homepage and /apps without the legacy apps disclaimer', () => {
    // Arrange
    vi.mocked(useRouter).mockReturnValue({
      pathname: '/apps',
      locale: 'en',
    } as ReturnType<typeof useRouter>);

    // Act
    render(<Footer />);

    // Assert
    const footer = screen.getByRole('contentinfo');
    expect(footer).toBeTruthy();
    expect(screen.queryByText(/independently owned/i)).toBeNull();
    expect(screen.queryByText(/footer\.apps-disclaimer/i)).toBeNull();
  });

  it('renders exactly 3 legal links opening in a new tab and zero legacy app or nav links', () => {
    // Arrange & Act
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');
    const links = within(footer).getAllByRole('link');

    // Assert
    expect(links).toHaveLength(3);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      ROUTES.SITEMAP,
      ROUTES.PRIVACY,
      ROUTES.TERMS,
    ]);
    expect(links.map((link) => link.textContent)).toEqual([
      'Sitemap',
      'Privacy',
      'Terms and Conditions',
    ]);
    links.forEach((link) => {
      expect(link.getAttribute('target')).toBe('_blank');
    });

    const retiredLabels = [
      /App Store/i,
      /Google Play/i,
      /Quran For Android/i,
      /Quran iOS/i,
      /Navigate/i,
      /Our Projects/i,
      /Popular Links/i,
    ];
    retiredLabels.forEach((pattern) => {
      expect(within(footer).queryByText(pattern)).toBeNull();
    });
  });

  it('renders current copyright year attribution and sanctuary copy', () => {
    // Arrange
    const currentYear = new Date().getFullYear();

    // Act
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');

    // Assert
    expect(footer.textContent).toContain(`© ${currentYear} Quran.ir`);
    expect(screen.getByText('A Quiet Sanctuary for the Holy Quran')).toBeTruthy();
    expect(
      screen.getByText(
        'Read, listen, and reflect upon the timeless guidance of the Quran—crafted with clarity, reverence, and care for every reader.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('All Rights Reserved')).toBeTruthy();
  });

  it('renders the theme-switcher and language-selector control slots', () => {
    // Arrange & Act
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');

    // Assert
    const themeSlot = within(footer).getByTestId('theme-switcher');
    const languageSlot = within(footer).getByTestId('language-selector');
    expect(within(themeSlot).getByRole('button', { name: 'Theme Auto' })).toBeTruthy();
    expect(within(languageSlot).getByRole('button', { name: 'Language English' })).toBeTruthy();
  });

  it('marks decorative SVGs with aria-hidden="true"', () => {
    // Arrange & Act
    render(<Footer />);
    const footer = screen.getByRole('contentinfo');
    const svgs = footer.querySelectorAll('svg');

    // Assert
    expect(svgs.length).toBe(3);
    svgs.forEach((svg) => {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    });
  });
});
