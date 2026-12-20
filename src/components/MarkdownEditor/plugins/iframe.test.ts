/* eslint-disable react-func/max-lines-per-function */
import { describe, expect, it } from 'vitest';

import { iframeSchemaSpec, validateIframeDimension, validateIframeSrc } from './iframe';

describe('Milkdown iframe plugin security', () => {
  describe('validateIframeSrc', () => {
    it('allows HTTPS youtube-nocookie.com and player.vimeo.com URLs', () => {
      expect(validateIframeSrc('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE')).toBe(
        'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
      );
      expect(validateIframeSrc('https://youtube-nocookie.com/embed/abc')).toBe(
        'https://youtube-nocookie.com/embed/abc',
      );
      expect(validateIframeSrc('https://player.vimeo.com/video/123456')).toBe(
        'https://player.vimeo.com/video/123456',
      );
    });

    it('rejects http, javascript, data, youtube.com, and evil subdomains', () => {
      expect(validateIframeSrc('http://www.youtube-nocookie.com/embed/abc')).toBeNull();
      expect(validateIframeSrc('https://www.youtube.com/embed/abc')).toBeNull();
      expect(validateIframeSrc('https://youtube-nocookie.com.evil.com/embed/abc')).toBeNull();
      expect(validateIframeSrc('https://evil.com/embed')).toBeNull();
      expect(validateIframeSrc('https://user:pass@www.youtube-nocookie.com/embed/abc')).toBeNull();
      expect(validateIframeSrc(['javascript', 'alert(1)'].join(':'))).toBeNull();
      expect(validateIframeSrc('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(validateIframeSrc('')).toBeNull();
      expect(validateIframeSrc(null)).toBeNull();
    });
  });

  describe('validateIframeDimension', () => {
    it('allows simple numeric, px, and % dimensions and rejects injection', () => {
      expect(validateIframeDimension('560')).toBe('560');
      expect(validateIframeDimension('100%')).toBe('100%');
      expect(validateIframeDimension('315px')).toBe('315px');
      expect(validateIframeDimension('100" onload="alert(1)')).toBeNull();
      expect(validateIframeDimension('calc(100%)')).toBeNull();
    });
  });

  describe('iframeSchemaSpec', () => {
    it('rejects disallowed iframe DOM elements in parseDOM', () => {
      const badEl = document.createElement('iframe');
      badEl.setAttribute('src', 'https://evil.com/phish');
      expect(iframeSchemaSpec.parseDOM[0].getAttrs(badEl)).toBe(false);

      const goodEl = document.createElement('iframe');
      goodEl.setAttribute('src', 'https://player.vimeo.com/video/99');
      goodEl.setAttribute('width', '560');
      goodEl.setAttribute('height', '315');
      expect(iframeSchemaSpec.parseDOM[0].getAttrs(goodEl)).toEqual({
        src: 'https://player.vimeo.com/video/99',
        width: '560',
        height: '315',
      });
    });

    it('emits sandbox and referrerpolicy="no-referrer" in toDOM for valid src and blocks invalid', () => {
      const validSpec = iframeSchemaSpec.toDOM({
        attrs: {
          src: 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
          width: '560',
          height: '315',
        },
      } as any);
      expect(validSpec[0]).toBe('iframe');
      expect(validSpec[1]).toMatchObject({
        src: 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE',
        width: '560',
        height: '315',
        sandbox: 'allow-scripts allow-same-origin allow-presentation',
        referrerpolicy: 'no-referrer',
      });

      const invalidSpec = iframeSchemaSpec.toDOM({
        attrs: { src: ['javascript', 'alert(1)'].join(':'), width: '560', height: '315' },
      } as any);
      expect(invalidSpec[0]).toBe('span');
    });
  });
});
