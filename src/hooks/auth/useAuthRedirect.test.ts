/* eslint-disable react-func/max-lines-per-function */
import { renderHook } from '@testing-library/react';
import { useRouter } from 'next/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import useAuthData from './useAuthData';
import useAuthRedirect from './useAuthRedirect';

import QueryParam from '@/types/QueryParam';
import { ROUTES } from '@/utils/navigation';

vi.mock('next/router', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/utils/auth/constants', () => ({
  SSO_ENABLED: true,
}));

vi.mock('./useAuthData', () => ({
  default: vi.fn(),
}));

describe('useAuthRedirect', () => {
  const replaceMock = vi.fn();
  const pushMock = vi.fn();

  beforeEach(() => {
    vi.mocked(useRouter).mockReturnValue({
      replace: replaceMock,
      push: pushMock,
      pathname: '/',
      asPath: '/',
      query: {},
    } as any);

    vi.mocked(useAuthData).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      profileLoaded: false,
      error: null,
    } as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('redirects via push when no token is provided', () => {
    const { result } = renderHook(() => useAuthRedirect());
    result.current.redirectWithToken('/profile', '');

    expect(pushMock).toHaveBeenCalledWith('/profile');
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it('redirects via replace to ROUTES.AUTH with encoded params when token is provided and SSO_ENABLED is true', () => {
    const { result } = renderHook(() => useAuthRedirect());
    result.current.redirectWithToken('/profile', 'fake-token');

    expect(replaceMock).toHaveBeenCalledWith(
      `${ROUTES.AUTH}?${QueryParam.TOKEN}=fake-token&${QueryParam.REDIRECT_TO}=${encodeURIComponent(
        '/profile',
      )}`,
    );
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('sanitizes malicious redirect and encodes token against query injection', () => {
    const { result } = renderHook(() => useAuthRedirect());
    result.current.redirectWithToken('https://evil.com/phish', 'tok&r=https://evil.com');

    expect(replaceMock).toHaveBeenCalledWith(
      `${ROUTES.AUTH}?${QueryParam.TOKEN}=${encodeURIComponent('tok&r=https://evil.com')}&${
        QueryParam.REDIRECT_TO
      }=${encodeURIComponent('/')}`,
    );
  });

  it('sanitizes malicious redirect when no token is provided', () => {
    const { result } = renderHook(() => useAuthRedirect());
    result.current.redirectWithToken('//evil.com', '');

    expect(pushMock).toHaveBeenCalledWith('/');
  });

  it('redirects unauthenticated users from /profile to /login?r=%2Fprofile', () => {
    vi.mocked(useRouter).mockReturnValue({
      replace: replaceMock,
      push: pushMock,
      pathname: '/profile',
      asPath: '/profile',
      query: {},
    } as any);

    renderHook(() => useAuthRedirect());
    expect(replaceMock).toHaveBeenCalledWith('/login?r=%2Fprofile');
  });

  it('redirects authenticated users from /login to / and blocks open redirects in query', () => {
    vi.mocked(useRouter).mockReturnValue({
      replace: replaceMock,
      push: pushMock,
      pathname: ROUTES.LOGIN,
      asPath: ROUTES.LOGIN,
      query: { [QueryParam.REDIRECT_TO]: '/\\evil.com' },
    } as any);

    vi.mocked(useAuthData).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      profileLoaded: true,
      error: null,
    } as any);

    renderHook(() => useAuthRedirect());
    expect(replaceMock).toHaveBeenCalledWith('/');
  });
});
