/* eslint-disable max-lines */
import { isStaticBuild } from '@/utils/build';

const getLocalePostfix = (locale: string) => (locale !== 'en' ? `/${locale}` : '');

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export enum QuranFoundationService {
  SEARCH = 'search',
  AUTH = 'auth',
  CONTENT = 'content',
  QURAN_REFLECT = 'quran-reflect',
}

export const getCurrentPath = () => {
  if (typeof window !== 'undefined') {
    return window.location.href;
  }
  return '';
};

export const getWindowOrigin = (locale: string) => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${getLocalePostfix(locale)}`;
  }
  return '';
};

export type QueryParamValue = string | string[] | undefined;

/**
 * Normalize a query parameter to a single string value.
 *
 * @param {QueryParamValue} param - Raw query parameter value.
 * @returns {string | undefined} Normalized string value.
 */
export const normalizeQueryParam = (param: QueryParamValue): string | undefined =>
  Array.isArray(param) ? param[0] : param;

/**
 * Safely decode a URI component without throwing on malformed sequences.
 *
 * @param {string | null} value - Encoded URI component.
 * @returns {string} Decoded string or empty string if invalid.
 */
export const safeDecodeURIComponent = (value?: string | null): string => {
  if (typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return '';
  }
};

const hasUnsafeControlOrSlash = (value: string): boolean =>
  CONTROL_CHAR_REGEX.test(value) || value.includes('\\') || value.startsWith('//');

const validateRelativePath = (trimmed: string): string | null => {
  try {
    const parsed = new URL(trimmed, 'https://placeholder.local');
    if (
      parsed.origin !== 'https://placeholder.local' ||
      parsed.username ||
      parsed.password ||
      !parsed.pathname.startsWith('/') ||
      parsed.pathname.startsWith('//')
    ) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
};

const resolveSafeNavigationTarget = (rawUrl?: string | null): string | null => {
  if (typeof rawUrl !== 'string' || /^\s/.test(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const decoded = safeDecodeURIComponent(trimmed);
  if (hasUnsafeControlOrSlash(trimmed) || (decoded && hasUnsafeControlOrSlash(decoded))) {
    return null;
  }
  if (trimmed.startsWith('/')) {
    return validateRelativePath(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
};

/**
 * Navigate programmatically to an external or internal URL in a new tab with noopener,noreferrer.
 *
 * @param {string} url - Target URL to open.
 */
export const navigateToExternalUrl = (url: string): void => {
  if (typeof window === 'undefined') return;
  const safeUrl = resolveSafeNavigationTarget(url);
  if (!safeUrl) return;
  window.open(safeUrl, '_blank', 'noopener,noreferrer');
};

/**
 * Get the base path of the current deployment on Vercel/local machine.
 *
 * @returns {string} Base origin URL.
 */
export const getBasePath = (): string => {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  if (process.env.NEXT_PUBLIC_VERCEL_URL) {
    return `${
      process.env.NEXT_PUBLIC_VERCEL_ENV === 'development' ? 'http' : 'https'
    }://${process.env.NEXT_PUBLIC_VERCEL_URL.replace(/^https?:\/\//, '')}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  const port = process.env.PORT || 4000;
  return `http://localhost:${port}`;
};

export const getProxiedServiceUrl = (service: QuranFoundationService, path: string): string => {
  const PROXY_PATH = `/api/proxy/${service}`;
  if (typeof window !== 'undefined') {
    return `${PROXY_PATH}${path}`;
  }
  const BASE_PATH =
    isStaticBuild && process.env.API_GATEWAY_URL
      ? `${process.env.API_GATEWAY_URL}/${service}`
      : `${getBasePath()}${PROXY_PATH}`;
  return `${BASE_PATH}${path}`;
};

/**
 * Sanitizes a redirect URL to prevent open redirect vulnerabilities.
 *
 * @param {string | null} rawUrl - The raw URL string to sanitize.
 * @param {string[]} allowedExternalOrigins - Optional allowlisted external origins.
 * @returns {string} A safe redirect URL or '/' if the input is unsafe.
 */
export const resolveSafeRedirect = (
  rawUrl?: string | null,
  allowedExternalOrigins?: string[],
): string => {
  if (typeof rawUrl !== 'string' || /^\s/.test(rawUrl)) return '/';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '/';
  const decoded = safeDecodeURIComponent(trimmed);
  if (hasUnsafeControlOrSlash(trimmed) || (decoded && hasUnsafeControlOrSlash(decoded))) {
    return '/';
  }
  if (trimmed.startsWith('/')) {
    return validateRelativePath(trimmed) || '/';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return resolveExternalOrSameOriginUrl(trimmed, allowedExternalOrigins);
  }
  return '/';
};

const resolveExternalOrSameOriginUrl = (
  trimmed: string,
  allowedExternalOrigins?: string[],
): string => {
  try {
    const url = new URL(trimmed);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username || url.password) {
      return '/';
    }
    const baseOrigin = new URL(getBasePath()).origin;
    if (url.origin === baseOrigin) {
      if (!url.pathname.startsWith('/') || url.pathname.startsWith('//')) return '/';
      return `${url.pathname}${url.search}${url.hash}`;
    }
    if (Array.isArray(allowedExternalOrigins) && allowedExternalOrigins.includes(url.origin)) {
      return url.toString();
    }
    return '/';
  } catch {
    return '/';
  }
};
