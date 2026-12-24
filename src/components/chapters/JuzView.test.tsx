/* eslint-disable i18next/no-literal-string */
import React from 'react';

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import JuzView from './JuzView';

import DataContext from '@/contexts/DataContext';
import { getAllJuzMappings } from '@/utils/chapter';
import Chapter from 'types/Chapter';
import ChaptersData from 'types/ChaptersData';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({
    t: (key: string, query?: Record<string, unknown> | null, options?: { default?: string }) =>
      options?.default ?? (query ? `${key}:${JSON.stringify(query)}` : key),
    lang: 'en',
  }),
}));

vi.mock('@/utils/chapter', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utils/chapter')>();
  return { ...actual, getAllJuzMappings: vi.fn() };
});

const makeChapter = (
  id: number,
  name: string,
  translatedName: string,
  revelationPlace: 'makkah' | 'madinah',
  versesCount: number,
  slug?: string,
): Chapter => ({
  id,
  revelationOrder: id,
  revelationPlace,
  nameComplex: name,
  nameSimple: name,
  transliteratedName: name,
  nameArabic: name,
  versesCount,
  translatedName,
  pages: [1, 1],
  bismillahPre: id !== 1,
  defaultSlug: slug ?? String(id),
  ...(slug ? { slug } : {}),
});

const JUZ30_IDS = Array.from({ length: 37 }, (unused, idx) => 78 + idx);
const JUZ30_ENTRIES = JUZ30_IDS.map((id) => [
  String(id),
  makeChapter(id, `Surah ${id}`, `Meaning ${id}`, 'makkah', 10),
]);
const MOCK_CHAPTERS_DATA: ChaptersData = {
  '1': makeChapter(1, 'Al-Fatihah', 'The Opener', 'makkah', 7, 'al-fatihah'),
  '2': makeChapter(2, 'Al-Baqarah', 'The Cow', 'madinah', 286, 'al-baqarah'),
  ...Object.fromEntries(JUZ30_ENTRIES),
};
const MOCK_JUZ_MAPPINGS: Record<string, Record<string, string>> = {
  '1': { '1': '1-7', '2': '1-141' },
  '30': Object.fromEntries(JUZ30_IDS.map((id) => [String(id), '1-10'])),
};

const renderJuzView = (isDescending = false) =>
  render(
    <DataContext.Provider value={MOCK_CHAPTERS_DATA}>
      <JuzView isDescending={isDescending} />
    </DataContext.Provider>,
  );

describe('JuzView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('renders ascending and descending Juz order with exact link counts', async () => {
    vi.mocked(getAllJuzMappings).mockResolvedValue(MOCK_JUZ_MAPPINGS);

    const { container, rerender } = renderJuzView(false);
    expect(screen.getByTestId('juz-view-loading')).toBeDefined();

    const juz1 = await screen.findByTestId('juz-1-container');
    const juz30 = screen.getByTestId('juz-30-container');
    const getOrder = () =>
      Array.from(container.querySelectorAll('[data-testid$="-container"]')).map((el) =>
        el.getAttribute('data-testid'),
      );

    expect(getOrder()).toEqual(['juz-1-container', 'juz-30-container']);
    const juz1Links = within(juz1).getAllByRole('link');
    expect(juz1Links).toHaveLength(3);
    expect(juz1Links.map((link) => link.getAttribute('href'))).toEqual([
      '/juz/1',
      '/al-fatihah/1-7',
      '/al-baqarah/1-141',
    ]);
    expect(within(juz30).getAllByRole('link')).toHaveLength(38);
    expect(juz1.textContent).toContain('Juz 1');
    expect(juz1.textContent).toContain('Read Juz');
    expect(juz1.textContent).toContain('Makki · 7 Ayahs');
    expect(juz1.textContent).toContain('Madani · 286 Ayahs');
    expect(juz1.querySelector('[translate="no"][aria-hidden="true"]')?.textContent).toBe('001');

    rerender(
      <DataContext.Provider value={MOCK_CHAPTERS_DATA}>
        <JuzView isDescending />
      </DataContext.Provider>,
    );
    expect(getOrder()).toEqual(['juz-30-container', 'juz-1-container']);
  });

  it('shows retryable error fallback when getAllJuzMappings rejects and recovers on retry', async () => {
    vi.mocked(getAllJuzMappings)
      .mockRejectedValueOnce(new Error('Network failure'))
      .mockResolvedValueOnce(MOCK_JUZ_MAPPINGS);

    renderJuzView(false);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Something went wrong. Please try again.');
    const retryButton = screen.getByRole('button', { name: 'Retry' });
    expect(retryButton.getAttribute('type')).toBe('button');

    fireEvent.click(retryButton);
    await waitFor(() => expect(screen.getByTestId('juz-1-container')).toBeDefined());
    expect(getAllJuzMappings).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('safely handles unmount before getAllJuzMappings resolves or rejects', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let resolvePending: (value: Record<string, Record<string, string>>) => void = () => {};
    let rejectPending: (reason?: unknown) => void = () => {};

    const createDeferred = (isReject: boolean) =>
      new Promise<Record<string, Record<string, string>>>((resolve, reject) => {
        if (isReject) rejectPending = reject;
        else resolvePending = resolve;
      });

    vi.mocked(getAllJuzMappings)
      .mockImplementationOnce(() => createDeferred(false))
      .mockImplementationOnce(() => createDeferred(true));

    renderJuzView(false).unmount();
    resolvePending(MOCK_JUZ_MAPPINGS);
    renderJuzView(false).unmount();
    rejectPending(new Error('Aborted after unmount'));

    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
