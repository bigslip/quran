/* eslint-disable react-func/max-lines-per-function */
import React from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SafeHtml, sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml', () => {
  afterEach(cleanup);

  describe('dangerously dangerous tags & attributes stripping', () => {
    it('strips scripts, styles, iframes, svgs, math, objects, embeds, forms, and event handlers', () => {
      const payload = [
        '<script>alert(1)</script>',
        '<style>body{display:none}</style>',
        '<iframe src="https://evil.com"></iframe>',
        '<svg onload="alert(1)"><circle /></svg>',
        '<math><mi>x</mi></math>',
        '<object data="x"></object>',
        '<embed src="x">',
        '<form action="/x"><input value="1"><button>go</button></form>',
        '<img src="https://cdn.quran.ir/ok.png" onerror=alert(1) style="color:red" id="x" name="y">',
        '<p data-test="1" aria-label="a" onclick="alert(1)">hello</p>',
      ].join('');

      const clean = sanitizeHtml(payload, 'richText');
      expect(clean).not.toMatch(
        /<script|<style|<iframe|<svg|<math|<object|<embed|<form|<input|<button/i,
      );
      expect(clean).not.toMatch(/onerror|onload|onclick|style=|id=|name=|data-test=|aria-label=/i);
      expect(clean).toContain('<img src="https://cdn.quran.ir/ok.png">');
      expect(clean).toContain('<p>hello</p>');
    });

    it('rejects unsafe URI schemes, control chars, protocol-relative, and backslash URLs', () => {
      const badLinks = [
        '<a href="javascript:alert(1)">js</a>',
        '<a href="java\tscript:alert(1)">jstab</a>',
        '<a href="vbscript:msgbox(1)">vbs</a>',
        '<a href="data:text/html,<script>alert(1)</script>">data</a>',
        '<a href="file:///etc/passwd">file</a>',
        '<a href="ftp://example.com/file">ftp</a>',
        '<a href="//evil.com/phish">proto</a>',
        '<a href="/\\evil.com">backslash</a>',
        '<a href="\x00https://quran.ir">null</a>',
        '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
      ].join('');

      const clean = sanitizeHtml(badLinks, 'richText');
      expect(clean).not.toContain('href=');
      expect(clean).not.toContain('src=');
    });
  });

  describe('strictInline and richText safe attribute preservation', () => {
    it('preserves sup[foot_note] when valid and strips invalid or non-sup foot_note', () => {
      const html =
        'Text <sup foot_note="12345">1</sup> <sup foot_note="bad!payload">2</sup> <span foot_note="999">x</span>';
      const clean = sanitizeHtml(html, 'strictInline');
      expect(clean).toContain('<sup foot_note="12345">1</sup>');
      expect(clean).toContain('<sup>2</sup>');
      expect(clean).toContain('<span>x</span>');
    });

    it('enforces rel="noopener noreferrer" on target="_blank" and strips other targets', () => {
      const html =
        '<a href="/1:1" target="_blank">open</a> <a href="https://quran.ir" target="_top">top</a>';
      const clean = sanitizeHtml(html, 'strictInline');
      expect(clean).toContain('<a href="/1:1" target="_blank" rel="noopener noreferrer">open</a>');
      expect(clean).toContain('<a href="https://quran.ir">top</a>');
      expect(clean).not.toContain('_top');
    });

    it('preserves dir, lang, and class attributes', () => {
      const html = '<span class="arabic" dir="rtl" lang="ar">بسم الله</span>';
      const clean = sanitizeHtml(html, 'strictInline');
      expect(clean).toBe('<span class="arabic" dir="rtl" lang="ar">بسم الله</span>');
    });

    it('preserves richText semantic structure and table attributes', () => {
      const html =
        '<h2>Title</h2><table><thead><tr><th colspan="2" align="center">H</th></tr></thead><tbody><tr><td rowspan="1">D</td></tr></tbody></table>';
      const clean = sanitizeHtml(html, 'richText');
      expect(clean).toContain('<h2>Title</h2>');
      expect(clean).toContain('<th colspan="2" align="center">H</th>');
      expect(clean).toContain('<td rowspan="1">D</td>');
    });
  });

  describe('reflection profile', () => {
    it('permits safe reflection markup and strips forbidden tags', () => {
      const html =
        '<p>Reflect <a href="https://quran.ir" target="_blank">link</a></p><ul><li>item</li></ul><img src="https://evil.com/x.png">';
      const clean = sanitizeHtml(html, 'reflection');
      expect(clean).toContain(
        '<a href="https://quran.ir" target="_blank" rel="noopener noreferrer">link</a>',
      );
      expect(clean).toContain('<ul><li>item</li></ul>');
      expect(clean).not.toContain('<img');
    });
  });

  describe('searchHighlight profile', () => {
    it('keeps only mark, em, strong, b with zero attributes', () => {
      const html =
        '<mark class="x" onclick="alert(1)" dir="rtl" foot_note="1">q</mark> <em>u</em> <strong>r</strong> <b>a</b> <a href="/1">n</a> <script>alert(1)</script>';
      const clean = sanitizeHtml(html, 'searchHighlight');
      expect(clean).toBe('<mark>q</mark> <em>u</em> <strong>r</strong> <b>a</b> n ');
    });
  });

  describe('SafeHtml component', () => {
    it('renders sanitized DOM with custom element tag and data-* attributes', () => {
      const dataProps = Object.fromEntries([
        ['data-testid', 'safe-html'],
        ['data-lang', 'ar'],
      ]) as Record<string, string>;
      render(
        React.createElement(SafeHtml, {
          as: 'span',
          ...dataProps,
          lang: 'ar',
          dir: 'rtl',
          profile: 'strictInline',
          html: '<b>ok</b><script>alert(1)</script><sup foot_note="42">1</sup>',
        }),
      );

      const el = screen.getByTestId('safe-html');
      expect(el.tagName).toBe('SPAN');
      expect(el.getAttribute('data-lang')).toBe('ar');
      expect(el.querySelector('script')).toBeNull();
      expect(el.querySelector('sup')?.getAttribute('foot_note')).toBe('42');
      expect(el.querySelector('b')?.textContent).toBe('ok');
    });
  });
});
