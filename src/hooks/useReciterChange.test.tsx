/* eslint-disable max-lines */
/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { act, renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import useReciterChange from './useReciterChange';

import usePersistPreferenceGroup from '@/hooks/auth/usePersistPreferenceGroup';
import { AudioPlayerMachineContext } from 'src/xstate/AudioPlayerMachineContext';
import PreferenceGroup from 'types/auth/PreferenceGroup';
import QueryParam from 'types/QueryParam';

vi.mock('next/router', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@xstate/react', () => ({
  useSelector: (
    service: { getSnapshot: () => { context: { reciterId: number } } },
    selector: (state: { context: { reciterId: number } }) => unknown,
  ) => selector(service.getSnapshot()),
}));

vi.mock('@/hooks/auth/usePersistPreferenceGroup', () => ({
  default: vi.fn(),
}));

const createMockService = (initialReciterId: number, loadedReciterId?: number) => {
  const context = {
    reciterId: initialReciterId,
    audioData: loadedReciterId !== undefined ? { reciterId: loadedReciterId } : undefined,
  };
  const send = vi.fn((event: { type: string; reciterId?: number }) => {
    if (event.type === 'CHANGE_RECITER' && typeof event.reciterId === 'number') {
      context.reciterId = event.reciterId;
    }
  });
  return { context, send, getSnapshot: () => ({ context }) };
};

const renderUseReciterChange = (service: ReturnType<typeof createMockService>) =>
  renderHook(() => useReciterChange(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <AudioPlayerMachineContext.Provider
        value={service as unknown as React.ContextType<typeof AudioPlayerMachineContext>}
      >
        {children}
      </AudioPlayerMachineContext.Provider>
    ),
  });

describe('useReciterChange', () => {
  const mockReplace = vi.fn();
  const mockPush = vi.fn();
  const mockOnXstateSettingsChange = vi.fn();

  const mockRouterQuery = (query: Record<string, string>) => {
    vi.mocked(useRouter).mockReturnValue({
      pathname: '/[chapterId]',
      query,
      replace: mockReplace,
      push: mockPush,
    } as unknown as ReturnType<typeof useRouter>);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePersistPreferenceGroup).mockReturnValue({
      isLoading: false,
      actions: {
        onXstateSettingsChange: mockOnXstateSettingsChange,
        onSettingsChange: vi.fn(),
        onSettingsChangeWithoutDispatch: vi.fn(),
      },
    });
  });

  it('dispatches CHANGE_RECITER without touching URL when ?reciter= is absent', () => {
    mockRouterQuery({ chapterId: '67' });
    mockOnXstateSettingsChange.mockImplementation((key, value, action) => {
      action();
    });

    const service = createMockService(7, 7);
    const onSuccess = vi.fn();
    const { result } = renderUseReciterChange(service);

    act(() => {
      result.current.changeReciter(2, onSuccess);
    });

    expect(mockOnXstateSettingsChange).toHaveBeenCalledWith(
      'reciter',
      2,
      expect.any(Function),
      expect.any(Function),
      PreferenceGroup.AUDIO,
      onSuccess,
    );
    expect(service.send).toHaveBeenCalledWith({ type: 'CHANGE_RECITER', reciterId: 2 });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('updates XState first and shallow-replaces ?reciter= only when ?reciter= is already present', () => {
    const callOrder: string[] = [];
    mockReplace.mockImplementation(() => callOrder.push('router.replace'));
    mockRouterQuery({ chapterId: '67', [QueryParam.RECITER]: '7' });
    mockOnXstateSettingsChange.mockImplementation((key, value, action) => action());

    const service = createMockService(7, 7);
    service.send.mockImplementation((event: { type: string; reciterId?: number }) => {
      callOrder.push(`xstate:${event.type}`);
      if (event.type === 'CHANGE_RECITER' && typeof event.reciterId === 'number') {
        service.context.reciterId = event.reciterId;
      }
    });

    const { result } = renderUseReciterChange(service);
    act(() => result.current.changeReciter(3));

    expect(callOrder).toEqual(['xstate:CHANGE_RECITER', 'router.replace']);
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith(
      { pathname: '/[chapterId]', query: { chapterId: '67', [QueryParam.RECITER]: '3' } },
      undefined,
      { shallow: true },
    );
  });

  it('skips duplicate CHANGE_RECITER in undoAction when fetch error already rolled back reciterId', () => {
    mockRouterQuery({ chapterId: '67', [QueryParam.RECITER]: '7' });
    let capturedUndo: (() => void) | undefined;
    mockOnXstateSettingsChange.mockImplementation((key, value, action, undoAction) => {
      action();
      capturedUndo = undoAction;
    });

    const service = createMockService(7, 7);
    const { result } = renderUseReciterChange(service);
    act(() => result.current.changeReciter(2));

    service.context.reciterId = 7;
    service.send.mockClear();
    act(() => capturedUndo?.());

    expect(service.send).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenLastCalledWith(
      { pathname: '/[chapterId]', query: { chapterId: '67', [QueryParam.RECITER]: '7' } },
      undefined,
      { shallow: true },
    );
  });

  it('dispatches CHANGE_RECITER back to previous reciter in undoAction when not already rolled back', () => {
    mockRouterQuery({ chapterId: '67' });
    let capturedUndo: (() => void) | undefined;
    mockOnXstateSettingsChange.mockImplementation((key, value, action, undoAction) => {
      action();
      capturedUndo = undoAction;
    });

    const service = createMockService(7, 7);
    const { result } = renderUseReciterChange(service);
    act(() => result.current.changeReciter(2));

    service.send.mockClear();
    act(() => capturedUndo?.());

    expect(service.send).toHaveBeenCalledWith({ type: 'CHANGE_RECITER', reciterId: 7 });
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
