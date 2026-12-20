import { GetServerSideProps, GetServerSidePropsContext, GetServerSidePropsResult } from 'next';

import { fetcher } from '@/api';
import QueryParam from '@/types/QueryParam';
import { makeLogoutUrl } from '@/utils/auth/apiPaths';
import { SSO_ENABLED } from '@/utils/auth/constants';
import {
  buildNextPlatformUrl,
  buildRedirectBackUrl,
  buildSsoPlatforms,
  getSsoPlatformPath,
} from '@/utils/auth/login';
import { setProxyCookies } from '@/utils/cookies';
import { ROUTES } from '@/utils/navigation';
import {
  getBasePath,
  normalizeQueryParam,
  resolveSafeRedirect,
  safeDecodeURIComponent,
} from '@/utils/url';

/**
 * Triggers logout for all platforms by redirecting to each platform's logout URL.
 * @param {string[]} visitedPlatformIds - Array of platform IDs that have already been visited.
 * @param {GetServerSidePropsContext} context - The context object containing request details.
 * @returns {Promise<GetServerSidePropsResult<any>>} - The result of the server-side props function, including redirection.
 */
const triggerPlatformLogouts = async (
  visitedPlatformIds: string[],
  context: GetServerSidePropsContext,
): Promise<GetServerSidePropsResult<any>> => {
  const ssoPlatforms = getSsoPlatformPath(ROUTES.LOGOUT);
  const nextPlatform = ssoPlatforms.find((platform) => !visitedPlatformIds.includes(platform.id));

  const { [QueryParam.REDIRECT_TO]: redirectTo } = context.query;
  if (nextPlatform) {
    const updatedVisited = [...visitedPlatformIds, nextPlatform.id];
    const redirectBackUrl = buildRedirectBackUrl(
      ROUTES.LOGOUT,
      updatedVisited,
      '', // Empty string for token in logout case
      redirectTo as string,
    );
    const nextPlatformUrl = buildNextPlatformUrl(nextPlatform, redirectBackUrl);

    return {
      props: {},
      redirect: {
        destination: nextPlatformUrl.toString(),
        permanent: false,
      },
    };
  }

  const decodedRedirectTo = safeDecodeURIComponent(normalizeQueryParam(redirectTo));
  const pathname = decodedRedirectTo ? resolveSafeRedirect(decodedRedirectTo) : '/';
  // All platforms are covered, perform logout
  const absolute = new URL(pathname, getBasePath()).toString();
  return performLogout(context, absolute);
};

/**
 * Performs the logout by calling the logout API and clearing cookies.
 * @param {GetServerSidePropsContext} context - The context object containing request details.
 * @param {string} destination - The URL to redirect to after logout.
 * @returns {Promise<GetServerSidePropsResult<any>>} - The result of the server-side props function, including redirection.
 */
const performLogout = async (
  context: GetServerSidePropsContext,
  destination: string,
): Promise<GetServerSidePropsResult<any>> => {
  const { cookie } = context.req.headers;

  const response: Response = await fetcher(
    makeLogoutUrl(),
    {
      method: 'POST',
      headers: {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        'content-type': 'application/json',
        cookie,
      },
      body: null,
    },
    true,
  );

  setProxyCookies(response, context);

  return {
    props: {},
    redirect: {
      destination,
      permanent: false,
    },
  };
};

/**
 * Next.js getServerSideProps for handling logout and SSO redirection.
 * @param {GetServerSidePropsContext} context - The context object containing request details.
 * @returns {Promise<GetServerSidePropsResult<any>>} - The result of the server-side props function, including redirection.
 */
/* eslint-disable react-func/max-lines-per-function */
export const getServerSideProps: GetServerSideProps = async (context) => {
  const {
    [QueryParam.SILENT]: silent,
    [QueryParam.REDIRECTBACK]: redirectBack,
    [QueryParam.VISITEDPLATFORM]: visitedPlatform,
    [QueryParam.REDIRECT_TO]: redirectTo,
  } = context.query;
  const visitedPlatformIds = visitedPlatform
    ? visitedPlatform
        .toString()
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  try {
    if (SSO_ENABLED && silent !== '1') {
      return triggerPlatformLogouts(visitedPlatformIds, context);
    }

    const allowedSsoOrigins = buildSsoPlatforms().map((platform) => new URL(platform.url).origin);
    const decodedRedirectBack = safeDecodeURIComponent(normalizeQueryParam(redirectBack));
    const decodedRedirectTo = safeDecodeURIComponent(normalizeQueryParam(redirectTo));
    let finalPath =
      silent && decodedRedirectBack
        ? resolveSafeRedirect(decodedRedirectBack, allowedSsoOrigins)
        : getBasePath();
    finalPath = decodedRedirectTo ? resolveSafeRedirect(decodedRedirectTo) : finalPath;
    // Call the main logout API
    return performLogout(context, finalPath);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Error during logout:', error);
    return {
      props: {},
      redirect: {
        destination: getBasePath(),
        permanent: false,
      },
    };
  }
};

export default function Logout() {
  // Since logout is handled server-side via getServerSideProps,
  // this component should not render. If it does render, it means
  // there was an error in the server-side redirect.
  return (
    <div>
      <p>Signing you out...</p>
    </div>
  );
}
