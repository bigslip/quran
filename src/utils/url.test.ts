/* eslint-disable react-func/max-lines-per-function */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import {
  navigateToExternalUrl,
  normalizeQueryParam,
  resolveSafeRedirect,
  safeDecodeURIComponent,
} from './url';

describe('url security utilities', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
  });

  describe('safeDecodeURIComponent', () => {
    it('decodes valid URI strings and returns empty string on malformed or non-string input', () => {
      expect(safeDecodeURIComponent('%2Fprofile%3Fa%3D1')).toBe('/profile?a=1');
      expect(safeDecodeURIComponent('%E0%A4%A')).toBe('');
      expect(safeDecodeURIComponent(null)).toBe('');
      expect(safeDecodeURIComponent(undefined)).toBe('');
    });
  });

  describe('normalizeQueryParam', () => {
    it('extracts first element from array or returns string', () => {
      expect(normalizeQueryParam(['first', 'second'])).toBe('first');
      expect(normalizeQueryParam('single')).toBe('single');
      expect(normalizeQueryParam(undefined)).toBeUndefined();
    });
  });

  describe('resolveSafeRedirect', () => {
    it('allows single-leading-slash relative paths with queries and hashes', () => {
      expect(resolveSafeRedirect('/profile')).toBe('/profile');
      expect(resolveSafeRedirect('/1/2?translations=131#ayah')).toBe('/1/2?translations=131#ayah');
      expect(resolveSafeRedirect('/')).toBe('/');
    });

    it('rejects protocol-relative, backslash, whitespace, control chars, and unsafe schemes', () => {
      const payloads = [
        '',
        '   ',
        null,
        undefined,
        '//evil.com',
        '///evil.com',
        '/%2fevil.com',
        '/\\evil.com',
        '/%5cevil.com',
        '\\evil.com',
        ' /profile',
        '\t/profile',
        '/profile\r\nSet-Cookie:a=b',
        '/profile%0d%0aSet-Cookie:a=b',
        '/profile\u0000',
        ['javascript', 'alert(1)'].join(':'),
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        'https://user:pass@quran.ir/profile',
        'https://evil.com/phish',
        'evil.com',
      ];
      payloads.forEach((payload) => {
        expect(resolveSafeRedirect(payload)).toBe('/');
      });
    });

    it('converts same-origin absolute URLs to relative paths and blocks same-origin double-slash paths', () => {
      const { origin } = window.location;
      expect(resolveSafeRedirect(`${origin}/my-quran?tab=bookmarks#top`)).toBe(
        '/my-quran?tab=bookmarks#top',
      );
      expect(resolveSafeRedirect(`${origin}//evil.com`)).toBe('/');
    });

    it('allows only explicitly allowlisted external origins without credentials', () => {
      const allowed = ['https://quranreflect.com'];
      expect(resolveSafeRedirect('https://quranreflect.com/posts/1', allowed)).toBe(
        'https://quranreflect.com/posts/1',
      );
      expect(resolveSafeRedirect('https://user@quranreflect.com/posts/1', allowed)).toBe('/');
      expect(resolveSafeRedirect('https://evil.com/posts/1', allowed)).toBe('/');
      expect(resolveSafeRedirect('http://quranreflect.com/posts/1', allowed)).toBe('/');
    });
  });

  describe('navigateToExternalUrl', () => {
    it('opens valid https/relative URLs with noopener,noreferrer and never calls location.replace', () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
      const replaceSpy = vi.fn();
      Object.defineProperty(window, 'location', {
        value: { ...window.location, replace: replaceSpy },
        configurable: true,
      });

      navigateToExternalUrl('https://quran.foundation/donate');
      expect(openSpy).toHaveBeenCalledWith(
        'https://quran.foundation/donate',
        '_blank',
        'noopener,noreferrer',
      );
      expect(replaceSpy).not.toHaveBeenCalled();

      navigateToExternalUrl('/embed?verses=1:1');
      expect(openSpy).toHaveBeenCalledWith('/embed?verses=1:1', '_blank', 'noopener,noreferrer');
    });

    it('blocks unsafe schemes, credentials, and protocol-relative URLs', () => {
      const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
      [
        ['javascript', 'alert(1)'].join(':'),
        'data:text/html,x',
        '//evil.com',
        '/\\evil.com',
        '',
      ].forEach((u) => {
        navigateToExternalUrl(u);
      });
      expect(openSpy).not.toHaveBeenCalled();
    });
  });
});
