import React from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SWRConfig, useSWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DataFetcher from './index';

import { BaseResponse } from 'types/ApiResponses';

interface TestResponse extends BaseResponse {
  val?: string | number | boolean;
}

const swrConfig = { provider: () => new Map(), dedupingInterval: 0 };

vi.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ t: (key: string) => key, lang: 'en' }),
}));
vi.mock('@/icons/retry.svg', () => ({ default: () => <span data-testid="retry-icon" /> }));
vi.mock('src/api', () => ({ OFFLINE_ERROR: 'OFFLINE', fetcher: vi.fn() }));

const withSWR = (ui: JSX.Element): JSX.Element =>
  React.createElement(SWRConfig, { value: swrConfig }, ui);

const renderWithSWR = (ui: JSX.Element): ReturnType<typeof render> => render(withSWR(ui));

const RevalidateBtn = ({ queryKey }: { queryKey: string }): JSX.Element => {
  const { mutate } = useSWRConfig();
  return (
    <button
      type="button"
      aria-label="revalidate"
      data-testid="revalidate"
      onClick={() => mutate(queryKey)}
    />
  );
};

describe('DataFetcher', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('does not fetch or spin when queryKey is null or empty string', () => {
    const mockFetcher = vi.fn();
    const renderProp = vi.fn((d: TestResponse | null) => (
      <div data-testid="out">{d === null ? 'empty' : 'data'}</div>
    ));
    const { rerender } = renderWithSWR(
      <DataFetcher queryKey={null} fetcher={mockFetcher} render={renderProp} />,
    );
    expect(mockFetcher).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('out').textContent).toBe('empty');
    rerender(withSWR(<DataFetcher queryKey="" fetcher={mockFetcher} render={renderProp} />));
    expect(mockFetcher).not.toHaveBeenCalled();
    expect(screen.getByTestId('out').textContent).toBe('empty');
  });

  it('passes initialData to render when queryKey is null without fetching', () => {
    const mockFetcher = vi.fn();
    renderWithSWR(
      <DataFetcher
        queryKey={null}
        initialData={{ status: 200, val: 'initial' } as TestResponse}
        fetcher={mockFetcher}
        render={(d: TestResponse | null) => <div data-testid="out">{String(d?.val)}</div>}
      />,
    );
    expect(mockFetcher).not.toHaveBeenCalled();
    expect(screen.getByTestId('out').textContent).toBe('initial');
  });

  it('handles transitions between null and valid queryKey', async () => {
    const mockFetcher = vi.fn().mockResolvedValue({ status: 200, val: 'loaded' });
    const wrap = (key: string | null): JSX.Element =>
      withSWR(
        <DataFetcher
          queryKey={key}
          fetcher={mockFetcher}
          loading={() => <div data-testid="loading" />}
          render={(d: TestResponse | null) => <div data-testid="out">{d ? d.val : 'none'}</div>}
        />,
      );
    const { rerender } = render(wrap(null));
    expect(screen.getByTestId('out').textContent).toBe('none');
    rerender(wrap('/api/items?q=1'));
    expect(await screen.findByText('loaded')).toBeTruthy();
    rerender(wrap(null));
    expect(screen.getByTestId('out').textContent).toBe('none');
  });

  it('shows loading, calls onFetchSuccess, and keeps stale data on revalidate', async () => {
    let resolveNext: (val: TestResponse) => void = () => {};
    const pending = new Promise<TestResponse>((r) => {
      resolveNext = r;
    });
    const mockFetcher = vi
      .fn()
      .mockResolvedValueOnce({ status: 200, val: 1 })
      .mockReturnValueOnce(pending);
    const onFetchSuccess = vi.fn();
    renderWithSWR(
      <>
        <DataFetcher
          queryKey="/api/k1"
          fetcher={mockFetcher}
          onFetchSuccess={onFetchSuccess}
          showSpinnerOnRevalidate={false}
          loading={() => <div data-testid="loader" />}
          render={(d: TestResponse | null) => <div data-testid="count">{String(d?.val)}</div>}
        />
        <RevalidateBtn queryKey="/api/k1" />
      </>,
    );
    expect(screen.getByTestId('loader')).toBeTruthy();
    expect(await screen.findByText('1')).toBeTruthy();
    expect(onFetchSuccess).toHaveBeenCalledWith({ status: 200, val: 1 });
    fireEvent.click(screen.getByTestId('revalidate'));
    expect(screen.queryByTestId('loader')).toBeNull();
    expect(screen.getByText('1')).toBeTruthy();
    resolveNext({ status: 200, val: 2 });
    expect(await screen.findByText('2')).toBeTruthy();
  });

  it('renders Error on failure, retries on click, and supports custom renderError', async () => {
    const mockFetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('net'))
      .mockResolvedValueOnce({ status: 200, val: true });
    const renderVal = (d: TestResponse | null): JSX.Element => (
      <div data-testid="ok">{String(d?.val)}</div>
    );
    renderWithSWR(<DataFetcher queryKey="/api/fail" fetcher={mockFetcher} render={renderVal} />);
    expect(await screen.findByText('error.general')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'retry' }));
    expect(await screen.findByText('true')).toBeTruthy();

    const errFetcher = vi.fn().mockRejectedValue(new Error('custom'));
    const { rerender } = renderWithSWR(
      <DataFetcher
        queryKey="/api/err1"
        fetcher={errFetcher}
        renderError={(e: Error) => <div data-testid="custom-err">{e.message}</div>}
        render={() => <div />}
      />,
    );
    expect(await screen.findByTestId('custom-err')).toBeTruthy();
    rerender(
      withSWR(
        <DataFetcher
          queryKey="/api/err2"
          fetcher={errFetcher}
          renderError={() => undefined}
          render={() => <div />}
        />,
      ),
    );
    expect(await screen.findByText('error.general')).toBeTruthy();
  });
});
