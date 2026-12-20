/* eslint-disable max-lines */
import React, { useMemo } from 'react';

import createDOMPurify, { Config as PurifyConfig, DOMPurify as DOMPurifyType } from 'dompurify';

export type SanitizeProfile =
  | 'strictInline'
  | 'richText'
  | 'lessonRichText'
  | 'reflection'
  | 'searchHighlight';

export interface SafeHtmlProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'dangerouslySetInnerHTML' | 'children'> {
  html: string;
  profile?: SanitizeProfile;
  as?: keyof JSX.IntrinsicElements;
  [dataAttr: `data-${string}`]: string | undefined;
}

const SAFE_URI_REGEX = /^(?:https?:\/\/|\/(?!\/|\\)|#)/i;
const FOOTNOTE_ATTR_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;
const ALLOWED_IFRAME_HOSTS = new Set([
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]);
const SAFE_IFRAME_DIMENSION_REGEX = /^\d{1,4}(?:px|%)?$/;

const SHARED_CONFIG: PurifyConfig = {
  FORBID_TAGS:
    'script style iframe object embed form input textarea select button svg math link meta base template'.split(
      ' ',
    ),
  FORBID_ATTR: 'style id name srcdoc formaction xlink:href xmlns'.split(' '),
  ADD_URI_SAFE_ATTR: [
    'foot_note',
    'target',
    'rel',
    'dir',
    'lang',
    'align',
    'colspan',
    'rowspan',
    'width',
    'height',
  ],
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
  SANITIZE_NAMED_PROPS: true,
  ALLOWED_URI_REGEXP: SAFE_URI_REGEX,
};

const PROFILE_CONFIGS: Record<SanitizeProfile, PurifyConfig> = {
  searchHighlight: {
    ALLOWED_TAGS: ['mark', 'em', 'strong', 'b'],
    ALLOWED_ATTR: [],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    KEEP_CONTENT: true,
  },
  strictInline: {
    ALLOWED_TAGS: 'a b strong i em u s sub sup span br mark'.split(' '),
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'foot_note', 'dir', 'lang'],
  },
  reflection: {
    ALLOWED_TAGS: 'a b strong i em u s br p span ul ol li blockquote'.split(' '),
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'dir', 'lang'],
  },
  richText: {
    ALLOWED_TAGS: [
      ...'h1 h2 h3 h4 h5 h6 p br hr blockquote ul ol li strong em b i u s del code pre'.split(' '),
      ...'a img span div sub sup mark small table thead tbody tfoot tr th td'.split(' '),
    ],
    ALLOWED_ATTR: [
      ...'href target rel class dir lang align src alt width height'.split(' '),
      'colspan',
      'rowspan',
      'foot_note',
    ],
  },
  lessonRichText: {
    FORBID_TAGS:
      'script style object embed form input textarea select button svg math link meta base template'.split(
        ' ',
      ),
    ALLOWED_TAGS: [
      ...'h1 h2 h3 h4 h5 h6 p br hr blockquote ul ol li strong em b i u s del code pre'.split(' '),
      ...'a img iframe span div sub sup mark small table thead tbody tfoot tr th td'.split(' '),
    ],
    ALLOWED_ATTR: [
      ...'href target rel class dir lang align src alt width height'.split(' '),
      ...'colspan rowspan foot_note sandbox referrerpolicy title allowfullscreen'.split(' '),
    ],
  },
};

let cachedDomPurify: DOMPurifyType | null = null;
let isHooksRegistered = false;

const getDomPurify = (): DOMPurifyType => {
  if (cachedDomPurify) {
    return cachedDomPurify;
  }
  const factory =
    typeof createDOMPurify === 'function'
      ? (createDOMPurify as unknown as (win: unknown) => DOMPurifyType)
      : (createDOMPurify as unknown as { default: (win: unknown) => DOMPurifyType }).default;
  if (typeof window !== 'undefined') {
    cachedDomPurify = typeof factory === 'function' ? factory(window) : createDOMPurify;
    return cachedDomPurify;
  }
  // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
  const { JSDOM } = require('jsdom');
  const { window: serverWindow } = new JSDOM('<!DOCTYPE html>');
  cachedDomPurify = factory(serverWindow);
  return cachedDomPurify;
};

const hasControlChars = (value: string): boolean => {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
};

const isSafeUri = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || hasControlChars(trimmed)) return false;
  return SAFE_URI_REGEX.test(trimmed);
};

const isSafeIframeSrc = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || hasControlChars(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    return ALLOWED_IFRAME_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
};

const sanitizeIframeElement = (node: Element): void => {
  const src = node.getAttribute('src') || '';
  if (!isSafeIframeSrc(src)) {
    node.remove();
    return;
  }
  node.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  node.setAttribute('referrerpolicy', 'no-referrer');
  ['width', 'height'].forEach((attr) => {
    const val = node.getAttribute(attr);
    if (val !== null && !SAFE_IFRAME_DIMENSION_REGEX.test(val.trim())) {
      node.removeAttribute(attr);
    }
  });
};

const handleAfterSanitizeAttributes = (node: Element): void => {
  const tagName = node.tagName?.toUpperCase();
  if (node.hasAttribute('foot_note')) {
    const footNote = node.getAttribute('foot_note') || '';
    if (tagName !== 'SUP' || !FOOTNOTE_ATTR_REGEX.test(footNote)) {
      node.removeAttribute('foot_note');
    }
  }
  if (tagName === 'IFRAME') {
    sanitizeIframeElement(node);
    return;
  }
  if (tagName === 'A') {
    const target = node.getAttribute('target');
    if (target && target.toLowerCase() === '_blank') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    } else if (target !== null) {
      node.removeAttribute('target');
    }
    if (node.hasAttribute('href') && !isSafeUri(node.getAttribute('href') || '')) {
      node.removeAttribute('href');
    }
  } else if (tagName === 'IMG' && node.hasAttribute('src')) {
    if (!isSafeUri(node.getAttribute('src') || '')) {
      node.removeAttribute('src');
    }
  }
};

const ensureHooksRegistered = (purify: DOMPurifyType): void => {
  if (isHooksRegistered || typeof purify?.addHook !== 'function') return;
  isHooksRegistered = true;
  purify.addHook('afterSanitizeAttributes', handleAfterSanitizeAttributes);
};

/**
 * Sanitize untrusted HTML using DOMPurify (browser or JSDOM in SSR) and a strict allowlist profile.
 *
 * @param {string} html - Raw HTML string to sanitize.
 * @param {SanitizeProfile} profile - Sanitization profile to apply.
 * @returns {string} Sanitized HTML string safe for rendering.
 */
export function sanitizeHtml(html: string, profile: SanitizeProfile = 'strictInline'): string {
  if (!html || typeof html !== 'string') return '';
  const purify = getDomPurify();
  ensureHooksRegistered(purify);
  return String(
    purify.sanitize(html, {
      ...SHARED_CONFIG,
      ...PROFILE_CONFIGS[profile],
    }),
  );
}

/**
 * Render sanitized HTML using React.createElement with centralized DOMPurify enforcement.
 *
 * @param {SafeHtmlProps} props - Component props including HTML string and profile.
 * @returns {JSX.Element} Sanitized DOM element.
 */
export const SafeHtml: React.FC<SafeHtmlProps> = ({
  html,
  profile = 'strictInline',
  as: Tag = 'div',
  className,
  ...rest
}) => {
  const cleanHtml = useMemo(() => sanitizeHtml(html ?? '', profile), [html, profile]);

  return React.createElement(Tag, {
    ...rest,
    ...(className !== undefined && { className }),
    // eslint-disable-next-line react/no-danger -- HTML is sanitized via sanitizeHtml (isomorphic-dompurify)
    dangerouslySetInnerHTML: { __html: cleanHtml },
  });
};
