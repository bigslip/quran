// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml (Node SSR)', () => {
  it('sanitizes XSS payloads and preserves foot_note, target, rel, dir, lang in SSR', () => {
    const html =
      '<span class="t" dir="rtl" lang="ar">نص</span><sup foot_note="123">1</sup><a href="/1:1" target="_blank">v</a><script>alert(1)</script><img src=x onerror=alert(1)>';

    const clean = sanitizeHtml(html, 'strictInline');
    expect(clean).toContain('<span class="t" dir="rtl" lang="ar">نص</span>');
    expect(clean).toContain('<sup foot_note="123">1</sup>');
    expect(clean).toContain('<a href="/1:1" target="_blank" rel="noopener noreferrer">v</a>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('<img');
  });

  it('enforces searchHighlight restrictions in SSR', () => {
    const clean = sanitizeHtml(
      '<mark onclick="alert(1)">match</mark><svg onload=alert(1)>',
      'searchHighlight',
    );
    expect(clean).toBe('<mark>match</mark>');
  });
});
