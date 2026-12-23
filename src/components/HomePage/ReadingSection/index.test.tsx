/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ReadingSection from './index';

import useGetStreakWithMetadata from '@/hooks/auth/useGetStreakWithMetadata';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, query?: Record<string, unknown> | null, options?: { default?: string }) =>
      options?.default || (query ? key : key),
  }),
}));

vi.mock('@/components/HomePage/ReadingSection/SpiritualHabitWidget', () => ({
  default: ({ streak, goal }: { streak?: number; goal?: unknown }) => (
    <div
      data-testid="spiritual-habit-widget"
      data-streak={streak ?? ''}
      data-goal={goal ? 'active' : ''}
    />
  ),
}));

vi.mock('@/components/HomePage/ReadingSection/AnnouncementPill', () => ({
  default: () => <div data-testid="announcement-pill" />,
}));

vi.mock('@/hooks/auth/useGetStreakWithMetadata', () => ({
  default: vi.fn(),
}));

describe('ReadingSection (Deduplicated Companion Strip)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useGetStreakWithMetadata).mockReturnValue({
      goal: undefined,
      streak: 0,
      currentActivityDay: undefined,
      isLoading: false,
      error: undefined,
      activityDays: [],
      weekData: { days: [], readingDaysMap: {} },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when user has neither an active streak nor a reading goal', () => {
    const { container } = render(<ReadingSection />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId('reading-ribbon-section')).toBeNull();
    expect(screen.queryByTestId('sanctuary-resume-action')).toBeNull();
  });

  it('renders slim habit strip without duplicate resume card when user has an active streak', () => {
    vi.mocked(useGetStreakWithMetadata).mockReturnValue({
      goal: undefined,
      streak: 5,
      currentActivityDay: undefined,
      isLoading: false,
      error: undefined,
      activityDays: [],
      weekData: { days: [], readingDaysMap: {} },
    });

    render(<ReadingSection />);

    expect(screen.getByTestId('reading-ribbon-section')).toBeTruthy();
    expect(screen.getByTestId('spiritual-habit-widget').getAttribute('data-streak')).toBe('5');
    expect(screen.getByTestId('announcement-pill')).toBeTruthy();
    expect(screen.queryByTestId('sanctuary-resume-action')).toBeNull();
  });

  it('renders slim habit strip when user has an active reading goal', () => {
    vi.mocked(useGetStreakWithMetadata).mockReturnValue({
      goal: { isCompleted: false, percentComplete: 40 } as never,
      streak: 0,
      currentActivityDay: undefined,
      isLoading: false,
      error: undefined,
      activityDays: [],
      weekData: { days: [], readingDaysMap: {} },
    });

    render(<ReadingSection />);

    expect(screen.getByTestId('reading-ribbon-section')).toBeTruthy();
    expect(screen.getByTestId('spiritual-habit-widget').getAttribute('data-goal')).toBe('active');
    expect(screen.getByTestId('announcement-pill')).toBeTruthy();
  });
});
