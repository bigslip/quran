/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ExploreTopicsSection from './index';

import { logButtonClick } from '@/utils/eventLogger';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (
      key: string,
      query?: Record<string, string | number> | null,
      options?: { default?: string },
    ) => options?.default || (query ? key : key),
    lang: 'en',
  }),
}));

vi.mock('@/utils/eventLogger', () => ({
  logButtonClick: vi.fn(),
}));

const EXPECTED_GUIDES = [
  {
    label: 'What is Ramadan?',
    href: '/what-is-ramadan',
    logEvent: 'explore_topics_what-is-ramadan',
  },
  {
    label: 'About The Quran',
    href: '/about-the-quran',
    logEvent: 'explore_topics_about-quran',
  },
  {
    label: 'Verses about the Sunnah',
    href: '/collections/the-authority-and-importance-of-the-sunnah-clem7p7lf15921610rsdk4xzulfj',
    logEvent: 'explore_topics_sunnah_collection',
  },
  {
    label: 'Quranic Calendar',
    href: '/calendar',
    logEvent: 'explore_topics_quranic_calendar',
  },
  {
    label: 'Ayatul Kursi',
    href: '/ayatul-kursi',
    logEvent: 'explore_topics_ayat_ul_kursi',
  },
];

describe('ExploreTopicsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders a single Curated Reading Guides heading and landmark region', () => {
    render(<ExploreTopicsSection />);

    const region = screen.getByRole('region', { name: 'Curated Reading Guides' });
    const headings = within(region).getAllByRole('heading');

    expect(headings).toHaveLength(1);
    expect(headings[0].tagName).toBe('H2');
    expect(headings[0].textContent).toBe('Curated Reading Guides');
  });

  it('renders all 5 curated internal guide links inside explore-topics-container without target="_blank"', () => {
    render(<ExploreTopicsSection />);

    const container = screen.getByTestId('explore-topics-container');
    const links = within(container).getAllByRole('link');

    expect(links).toHaveLength(EXPECTED_GUIDES.length);

    EXPECTED_GUIDES.forEach((guide, index) => {
      const link = links[index];
      expect(link.textContent).toBe(guide.label);
      expect(link.getAttribute('href')).toBe(guide.href);
      expect(link.getAttribute('target')).toBeNull();
    });
  });

  it('hides decorative geometric star and arrow SVGs from assistive technologies', () => {
    render(<ExploreTopicsSection />);

    const container = screen.getByTestId('explore-topics-container');
    const svgs = container.querySelectorAll('svg');

    expect(svgs).toHaveLength(EXPECTED_GUIDES.length * 2);
    svgs.forEach((svg) => {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
    });
  });

  it('logs analytics click events with logButtonClick for each curated guide', () => {
    render(<ExploreTopicsSection />);

    const container = screen.getByTestId('explore-topics-container');
    container.addEventListener('click', (event) => event.preventDefault());

    EXPECTED_GUIDES.forEach((guide) => {
      fireEvent.click(screen.getByRole('link', { name: guide.label }));
      expect(logButtonClick).toHaveBeenCalledWith(guide.logEvent);
    });

    expect(logButtonClick).toHaveBeenCalledTimes(EXPECTED_GUIDES.length);
  });
});
