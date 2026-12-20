import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import THEME_BOOTSTRAP_SCRIPT from './themeBootstrapScript';

import SliceName from '@/redux/types/SliceName';
import ThemeType from '@/redux/types/ThemeType';

const PERSIST_KEY = 'persist:root';

const runBootstrapScript = () => {
  // eslint-disable-next-line no-new-func
  new Function(THEME_BOOTSTRAP_SCRIPT)();
};

const resetAttributes = () => {
  document.documentElement.removeAttribute('data-theme');
  document.body.removeAttribute('data-theme');
};

describe('THEME_BOOTSTRAP_SCRIPT', () => {
  let getItemMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetAttributes();
    getItemMock = vi.fn().mockReturnValue(null);
    Object.defineProperty(window, 'localStorage', {
      value: { getItem: getItemMock },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    resetAttributes();
    vi.restoreAllMocks();
  });

  it.each(Object.values(ThemeType))(
    'applies persisted %s theme to html and body before hydration',
    (themeType) => {
      getItemMock.mockReturnValue(
        JSON.stringify({
          [SliceName.THEME]: JSON.stringify({ type: themeType }),
        }),
      );

      runBootstrapScript();

      expect(getItemMock).toHaveBeenCalledWith(PERSIST_KEY);
      expect(document.documentElement.getAttribute('data-theme')).toBe(themeType);
      expect(document.body.getAttribute('data-theme')).toBe(themeType);
    },
  );

  it('does not set data-theme when localStorage is empty', () => {
    runBootstrapScript();

    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(document.body.hasAttribute('data-theme')).toBe(false);
  });

  it('ignores unknown or malicious theme values', () => {
    getItemMock.mockReturnValue(
      JSON.stringify({
        [SliceName.THEME]: JSON.stringify({ type: '"><script>alert(1)</script>' }),
      }),
    );

    runBootstrapScript();

    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(document.body.hasAttribute('data-theme')).toBe(false);
  });

  it('silently ignores malformed JSON and storage access errors', () => {
    getItemMock.mockReturnValue('{not-json');
    expect(() => runBootstrapScript()).not.toThrow();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);

    getItemMock.mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => runBootstrapScript()).not.toThrow();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
