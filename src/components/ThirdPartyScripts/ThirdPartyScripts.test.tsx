/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/script', () => ({
  default: ({ id, src, children }: { id?: string; src?: string; children?: React.ReactNode }) => (
    <script data-testid={id} data-src={src}>
      {children}
    </script>
  ),
}));

describe('ThirdPartyScripts ID validation', () => {
  afterEach(() => {
    cleanup();
    vi.resetModules();
    delete process.env.NEXT_PUBLIC_VERCEL_ENV;
    delete process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID;
    delete process.env.NEXT_PUBLIC_ENABLE_MICROSOFT_CLARITY;
    delete process.env.NEXT_PUBLIC_CLARITY_TRACKING_CODE;
  });

  it('renders GoogleAnalyticsScript only for valid GA measurement IDs in production', async () => {
    process.env.NEXT_PUBLIC_VERCEL_ENV = 'production';
    process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID = 'G-ABCD1234EF';

    const { default: GoogleAnalyticsScript } = await import('./GoogleAnalyticsScript');
    const { getByTestId } = render(<GoogleAnalyticsScript />);

    expect(getByTestId('google-analytics-script-url').getAttribute('data-src')).toBe(
      'https://www.googletagmanager.com/gtag/js?id=G-ABCD1234EF',
    );
    expect(getByTestId('google-analytics-script-code').textContent).toContain('"G-ABCD1234EF"');
  });

  it('rejects malicious GoogleAnalyticsScript ID payloads', async () => {
    process.env.NEXT_PUBLIC_VERCEL_ENV = 'production';
    process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID = "G-1234');alert(1);//";

    const { default: GoogleAnalyticsScript } = await import('./GoogleAnalyticsScript');
    const { container } = render(<GoogleAnalyticsScript />);
    expect(container.querySelector('script')).toBeNull();
  });

  it('renders MicrosoftClarityScript only for valid alphanumeric tracking codes', async () => {
    process.env.NEXT_PUBLIC_ENABLE_MICROSOFT_CLARITY = 'true';
    process.env.NEXT_PUBLIC_CLARITY_TRACKING_CODE = 'abc123XYZ9';

    const { default: MicrosoftClarityScript } = await import('./MicrosoftClarityScript');
    const { getByTestId } = render(<MicrosoftClarityScript />);
    expect(getByTestId('microsoft-clarity-script-code').textContent).toContain('"abc123XYZ9"');
  });

  it('rejects malicious MicrosoftClarityScript tracking code payloads', async () => {
    process.env.NEXT_PUBLIC_ENABLE_MICROSOFT_CLARITY = 'true';
    process.env.NEXT_PUBLIC_CLARITY_TRACKING_CODE = 'abc");alert(1);//';

    const { default: MicrosoftClarityScript } = await import('./MicrosoftClarityScript');
    const { container } = render(<MicrosoftClarityScript />);
    expect(container.querySelector('script')).toBeNull();
  });
});
