import { useEffect } from 'react';

import { useRouter } from 'next/router';

import useAuthData from './useAuthData';

import QueryParam from '@/types/QueryParam';
import { SSO_ENABLED } from '@/utils/auth/constants';
import { getLoginNavigationUrl, ROUTES } from '@/utils/navigation';
import { normalizeQueryParam, resolveSafeRedirect } from '@/utils/url';

interface UseAuthRedirectReturn {
  redirectWithToken: (redirect: string, token: string) => void;
}

const useAuthRedirect = (): UseAuthRedirectReturn => {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthData();

  useEffect(() => {
    if (isLoading) return;

    const isProfilePage = router.pathname === '/profile' || router.pathname.startsWith('/profile/');
    const isLoginPage = router.pathname === ROUTES.LOGIN;

    if (!isAuthenticated && isProfilePage) {
      router.replace(getLoginNavigationUrl(router.asPath));
    } else if (isAuthenticated && isLoginPage) {
      const redirect = normalizeQueryParam(router.query[QueryParam.REDIRECT_TO]);
      const destination = resolveSafeRedirect(redirect);
      router.replace(destination);
    }
  }, [isAuthenticated, isLoading, router]);

  const redirectWithToken = (redirect: string, token: string) => {
    const safeRedirect = resolveSafeRedirect(redirect);
    if (token && SSO_ENABLED) {
      router.replace(
        `${ROUTES.AUTH}?${QueryParam.TOKEN}=${encodeURIComponent(token)}&${
          QueryParam.REDIRECT_TO
        }=${encodeURIComponent(safeRedirect)}`,
      );
    } else {
      router.push(safeRedirect);
    }
  };

  return { redirectWithToken };
};

export default useAuthRedirect;
