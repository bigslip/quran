/* eslint-disable @typescript-eslint/naming-convention */
/* eslint-disable import/prefer-default-export */
import { getQuranReflectTagUrl } from './navigation';

import { sanitizeHtml } from '@/utils/sanitizeHtml';

// Matches any letter/number from any language (equivalent to [\p{L}\p{N}_-] without ES6 unicode flag)
const HASHTAG_REGEX = /#([^\s!@#$%^&*()=+[\]{};:'",.<>?/\\|`~]+)/g;
const HTTP_URL_REGEX = /\bhttps?:\/\/[-A-Z0-9+&@#/%?=~_|!:,.;#]*[-A-Z0-9+&@#/%=~_]/gi;

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '"': '&quot;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;',
};

const escapeHtml = (value: string): string =>
  value.replace(/[&"'<>]/g, (char) => HTML_ESCAPE_MAP[char]);

/**
 * Wraps hashtags in links: It finds all hashtags starting with # followed
 * by one or more word characters (\w+). The captured hashtag is then
 * used to create a link.
 *
 * @param {string} tag
 * @param {string} hashtagStyle
 * @returns {string}
 */
const tagToLink = (tag: string, hashtagStyle: string): string => {
  const tagWithHashTag = `#${tag}`;
  const safeHref = escapeHtml(getQuranReflectTagUrl(tagWithHashTag));
  const safeClass = escapeHtml(hashtagStyle || '');
  const safeText = escapeHtml(tagWithHashTag);
  return `<a target="_blank" rel="noopener noreferrer" href="${safeHref}" class="${safeClass}">${safeText}</a>`;
};

/**
 * Sanitizes reflection HTML using DOMPurify reflection profile.
 *
 * @param {string} html - The input HTML string.
 * @returns {string} Sanitized string.
 */
export const sanitizeReflectionHtml = (html: string): string => {
  if (!html) return '';
  return sanitizeHtml(html, 'reflection');
};

const HTML_TAG_SPLIT_REGEX = /(<\/?[^>]+>)/g;
const ANCHOR_OPEN_REGEX = /^<a(?:\s|>|\/|$)/i;
const ANCHOR_CLOSE_REGEX = /^<\/a\s*>/i;

const updateAnchorDepth = (tag: string, depth: number): number => {
  if (ANCHOR_CLOSE_REGEX.test(tag)) {
    return Math.max(0, depth - 1);
  }
  if (ANCHOR_OPEN_REGEX.test(tag) && !tag.endsWith('/>')) {
    return depth + 1;
  }
  return depth;
};

/**
 * Replaces HTTP(S) URLs in a plain-text segment with safe anchor tags.
 *
 * @param {string} text - Plain-text segment (may contain HTML entities like `&amp;`).
 * @returns {string} Segment with URLs wrapped in anchor tags.
 */
const replaceUrlsInTextSegment = (text: string): string =>
  text.replace(HTTP_URL_REGEX, (rawUrl) => {
    const decodedUrl = rawUrl.replace(/&amp;/g, '&');
    const escapedUrl = escapeHtml(decodedUrl);
    return `<a href="${escapedUrl}" target="_blank" rel="noopener noreferrer">${escapedUrl}</a>`;
  });

/**
 * Replaces hashtags in a plain-text segment with links while skipping numeric HTML entities.
 *
 * @param {string} text - Plain-text segment outside anchor tags.
 * @param {string} hashtagStyle - CSS class for hashtag links.
 * @returns {string} Segment with hashtags wrapped in anchor tags.
 */
const replaceHashtagsInTextSegment = (text: string, hashtagStyle: string): string =>
  text.replace(HASHTAG_REGEX, (match, tag, offset, fullSegment) => {
    if (offset > 0 && fullSegment[offset - 1] === '&') {
      return match;
    }
    return tagToLink(tag, hashtagStyle);
  });

const transformOutsideTagsAndAnchors = (
  html: string,
  transformText: (text: string, insideAnchor: boolean) => string,
): string => {
  let anchorDepth = 0;
  return html
    .split(HTML_TAG_SPLIT_REGEX)
    .map((segment) => {
      if (!segment) return '';
      if (segment.startsWith('<')) {
        anchorDepth = updateAnchorDepth(segment, anchorDepth);
        return segment;
      }
      return transformText(segment, anchorDepth > 0);
    })
    .join('');
};

export const parseReflectionBody = (reflectionBody: string, hashtagStyle: string): string => {
  const sanitized = sanitizeReflectionHtml(reflectionBody || '');
  const withUrlsAndBreaks = transformOutsideTagsAndAnchors(sanitized, (text, insideAnchor) => {
    const withUrls = insideAnchor ? text : replaceUrlsInTextSegment(text);
    return withUrls.replace(/\r?\n/g, '<br>');
  });
  const parsed = transformOutsideTagsAndAnchors(withUrlsAndBreaks, (text, insideAnchor) =>
    insideAnchor ? text : replaceHashtagsInTextSegment(text, hashtagStyle),
  );

  return sanitizeHtml(parsed, 'reflection');
};
