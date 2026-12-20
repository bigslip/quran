import React from 'react';

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getNewSearchResults } from '@/api';
import SearchPage from '@/pages/search';
import SearchResponse from '@/types/Search/SearchResponse';
import ChaptersData from 'types/ChaptersData';

const mockRouter = {
  query: {} as Record<string, string>,
  isReady: true,
  push: vi.fn(),
  replace: vi.fn(),
};
const swrConfig = { provider: () => new Map(), dedupingInterval: 0 };
const mockChaptersData: ChaptersData = {};
const mockSearchResponse: SearchResponse = {
  pagination: { totalRecords: 1, perPage: 10, currentPage: 1, nextPage: null, totalPages: 1 },
  result: { navigation: [], verses: [] },
};

vi.mock('next/router', () => ({ useRouter: () => mockRouter }));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));
vi.mock('react-redux', () => ({
  useSelector: vi.fn(() => []),
  useDispatch: vi.fn(() => vi.fn()),
}));
vi.mock('@/icons/retry.svg', () => ({ default: () => <span data-testid="retry-icon" /> }));
vi.mock('@/icons/trend-up.svg', () => ({ default: () => <span data-testid="trend-icon" /> }));
vi.mock('@/icons/close.svg', () => ({ default: () => <span data-testid="close-icon" /> }));
vi.mock('@/components/NextSeoWrapper', () => ({ default: () => null }));
vi.mock('@/components/Search/SearchInput', () => ({
  default: () => <div data-testid="search-input" />,
}));
vi.mock('@/components/Search/SearchResults', () => ({
  default: ({ searchQuery, currentPage }: { searchQuery: string; currentPage?: number }) => (
    <div data-testid="search-results-view">{`${searchQuery}:${String(currentPage)}`}</div>
  ),
}));
vi.mock('@/components/Search/SearchResults/SearchResultItemIcon', () => ({
  default: () => <span data-testid="result-icon" />,
}));
vi.mock('@/api', () => ({
  OFFLINE_ERROR: 'OFFLINE',
  fetcher: vi.fn(),
  getNewSearchResults: vi.fn(),
  getAvailableLanguages: vi.fn().mockResolvedValue({ languages: [] }),
}));
vi.mock('@/utils/chapter', () => ({
  getAllChaptersData: vi.fn().mockResolvedValue({
    18: { id: 18, transliteratedName: 'Al-Kahf', slug: 'al-kahf' },
    36: { id: 36, transliteratedName: 'Ya-Sin', slug: 'ya-sin' },
    67: { id: 67, transliteratedName: 'Al-Mulk', slug: 'al-mulk' },
    71: { id: 71, transliteratedName: 'Nuh', slug: 'nuh' },
  }),
  getChapterData: vi.fn((chapters, id) => chapters[String(id)]),
}));

const withSWR = (ui: JSX.Element): JSX.Element =>
  React.createElement(SWRConfig, { value: swrConfig }, ui);

const renderWithSWR = (ui: JSX.Element): ReturnType<typeof render> => render(withSWR(ui));

describe('SearchPage DataFetcher integration flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRouter.query = {};
  });
  afterEach(cleanup);

  it('renders PreInput for empty and whitespace queries without fetching', async () => {
    const { rerender } = renderWithSWR(
      <SearchPage chaptersData={mockChaptersData} languages={[]} />,
    );
    expect(getNewSearchResults).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(await screen.findByTestId('popular-search-section')).toBeTruthy();

    mockRouter.query = { query: '   ' };
    rerender(withSWR(<SearchPage chaptersData={mockChaptersData} languages={[]} />));
    expect(getNewSearchResults).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(await screen.findByTestId('popular-search-section')).toBeTruthy();
  });

  it('resets page to 1 when clicking 2:255 suggestion from ?page=2', async () => {
    mockRouter.query = { query: '   ', page: '2' };
    vi.mocked(getNewSearchResults).mockResolvedValue(mockSearchResponse);
    renderWithSWR(<SearchPage chaptersData={mockChaptersData} languages={[]} />);

    fireEvent.click(await screen.findByRole('button', { name: '2:255' }));
    await waitFor(() =>
      expect(getNewSearchResults).toHaveBeenCalledWith(
        expect.objectContaining({ query: '2:255', page: 1 }),
      ),
    );
    expect(await screen.findByTestId('search-results-view')).toBeTruthy();
    expect(screen.getByTestId('search-results-view').textContent).toBe('2:255:1');
  });

  it('transitions mercy -> empty -> light without infinite spinner', async () => {
    mockRouter.query = { query: 'mercy' };
    vi.mocked(getNewSearchResults).mockResolvedValue(mockSearchResponse);
    const { rerender } = renderWithSWR(
      <SearchPage chaptersData={mockChaptersData} languages={[]} />,
    );
    expect((await screen.findByTestId('search-results-view')).textContent).toBe('mercy:1');

    mockRouter.query = { query: '' };
    rerender(withSWR(<SearchPage chaptersData={mockChaptersData} languages={[]} />));
    expect(screen.queryByRole('status')).toBeNull();
    expect(await screen.findByTestId('popular-search-section')).toBeTruthy();

    mockRouter.query = { query: 'light' };
    rerender(withSWR(<SearchPage chaptersData={mockChaptersData} languages={[]} />));
    await waitFor(() =>
      expect(screen.getByTestId('search-results-view').textContent).toBe('light:1'),
    );
  });

  it('renders error.general on search failure and recovers on retry click', async () => {
    mockRouter.query = { query: 'mercy' };
    vi.mocked(getNewSearchResults)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(mockSearchResponse);

    renderWithSWR(<SearchPage chaptersData={mockChaptersData} languages={[]} />);
    expect(await screen.findByText('error.general')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(await screen.findByTestId('search-results-view')).toBeTruthy();
  });
});
