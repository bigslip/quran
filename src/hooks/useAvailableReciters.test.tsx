/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { renderHook } from '@testing-library/react';
import useSWRImmutable from 'swr/immutable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useAvailableReciters, { RECITER_PORTRAIT_MAP } from './useAvailableReciters';

import { DEFAULT_RECITER } from '@/redux/defaultSettings/defaultSettings';
import { makeAvailableRecitersUrl } from '@/utils/apiPaths';
import { fetcher } from 'src/api';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import Reciter from 'types/Reciter';

vi.mock('next-translate/useTranslation', () => ({
  default: () => ({ lang: 'en', t: (key: string) => key }),
}));

vi.mock('swr/immutable', () => ({
  default: vi.fn(),
}));

vi.mock('@xstate/react', () => ({
  useSelector: (
    service: { getSnapshot: () => { context: { reciterId: number } } },
    selector: (state: { context: { reciterId: number } }) => unknown,
  ) => selector(service.getSnapshot()),
}));

const MOCK_RECITERS: Reciter[] = [
  { id: 7, name: 'Mishari', style: { name: 'Murattal' } },
  { id: 9, name: 'Minshawi', style: { name: 'Mujawwad' } },
  { id: 12, name: 'Husary', style: { name: 'Murattal' } },
];

const renderUseAvailableReciters = (reciterId: number) => {
  const mockService = { getSnapshot: () => ({ context: { reciterId } }) };
  return renderHook(() => useAvailableReciters(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <AudioPlayerMachineContext.Provider
        value={mockService as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        {children}
      </AudioPlayerMachineContext.Provider>
    ),
  });
};

describe('useAvailableReciters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses the shared available-reciters SWR key and derives activeReciter & deduplicated stylesList', () => {
    vi.mocked(useSWRImmutable).mockReturnValue({
      data: { reciters: MOCK_RECITERS },
      error: undefined,
      isValidating: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useSWRImmutable>);

    const { result } = renderUseAvailableReciters(9);

    expect(useSWRImmutable).toHaveBeenCalledWith(
      makeAvailableRecitersUrl('en'),
      fetcher,
      expect.any(Object),
    );
    expect(result.current.reciters).toEqual(MOCK_RECITERS);
    expect(result.current.activeReciter?.id).toBe(9);
    expect(result.current.stylesList).toEqual(['Murattal', 'Mujawwad']);
    expect(result.current.isLoading).toBe(false);
    expect(RECITER_PORTRAIT_MAP[7]).toBe('/images/reciters/7.jpg');
  });

  it('falls back to DEFAULT_RECITER while loading and reports loading state', () => {
    vi.mocked(useSWRImmutable).mockReturnValue({
      data: undefined,
      error: undefined,
      isValidating: true,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useSWRImmutable>);

    const { result } = renderUseAvailableReciters(DEFAULT_RECITER.id);

    expect(result.current.isLoading).toBe(true);
    expect(result.current.activeReciter).toEqual(DEFAULT_RECITER);
    expect(result.current.stylesList).toEqual([]);
  });
});
