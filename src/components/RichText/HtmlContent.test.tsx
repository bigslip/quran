import React from 'react';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import HtmlContent from './HtmlContent';

describe('HtmlContent', () => {
  afterEach(cleanup);

  it('renders richText HTML safely, preserves allowlisted sandboxed iframes, and strips scripts/evil iframes', () => {
    const { container } = render(
      <HtmlContent
        html={
          '<p>Safe <strong>text</strong></p><script>alert(1)</script><img src="x" onerror="alert(1)"><iframe src="https://www.youtube-nocookie.com/embed/abc" width="560" height="315"></iframe><iframe src="https://evil.com/phish"></iframe>'
        }
      />,
    );

    expect(container.querySelector('p')).not.toBeNull();
    expect(container.querySelector('strong')?.textContent).toBe('text');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')?.getAttribute('onerror')).toBeNull();
    const iframes = container.querySelectorAll('iframe');
    expect(iframes).toHaveLength(1);
    expect(iframes[0].getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/abc');
    expect(iframes[0].getAttribute('sandbox')).toBe(
      'allow-scripts allow-same-origin allow-presentation',
    );
    expect(iframes[0].getAttribute('referrerpolicy')).toBe('no-referrer');
  });
});
