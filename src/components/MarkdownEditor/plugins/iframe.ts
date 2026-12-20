import { InputRule } from '@milkdown/kit/prose/inputrules';
import { DOMOutputSpec, Node } from '@milkdown/kit/prose/model';
import { $remark, $inputRule, $node } from '@milkdown/kit/utils';
import directive from 'remark-directive';

const ALLOWED_IFRAME_HOSTS = new Set([
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]);

const SAFE_DIMENSION_REGEX = /^\d{1,4}(?:px|%)?$/;

/**
 * Validate iframe src against strict HTTPS and allowlisted embed hosts.
 *
 * @param {unknown} rawSrc - Untrusted iframe src value.
 * @returns {string | null} Normalized safe URL or null if disallowed.
 */
export const validateIframeSrc = (rawSrc: unknown): string | null => {
  if (typeof rawSrc !== 'string') return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (!ALLOWED_IFRAME_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
};

/**
 * Validate iframe width/height attributes to simple numeric/px/% dimensions.
 *
 * @param {unknown} rawDimension - Untrusted dimension value.
 * @returns {string | null} Validated dimension string or null.
 */
export const validateIframeDimension = (rawDimension: unknown): string | null => {
  if (typeof rawDimension !== 'string') return null;
  const trimmed = rawDimension.trim();
  return SAFE_DIMENSION_REGEX.test(trimmed) ? trimmed : null;
};

const parseMarkdownRunner = (state, node, type) => {
  const attrs = node.attributes as { src?: unknown; width?: unknown; height?: unknown } | undefined;
  const safeSrc = validateIframeSrc(attrs?.src);
  if (!safeSrc) return;

  state.addNode(type, {
    src: safeSrc,
    width: validateIframeDimension(attrs?.width),
    height: validateIframeDimension(attrs?.height),
  });
};

const toMarkdownRunner = (state, node) => {
  const safeSrc = validateIframeSrc(node.attrs.src);
  if (!safeSrc) return;

  const safeWidth = validateIframeDimension(node.attrs.width);
  const safeHeight = validateIframeDimension(node.attrs.height);

  state.addNode('leafDirective', undefined, undefined, {
    name: 'iframe',
    attributes: {
      src: safeSrc,
      ...(safeWidth && { width: safeWidth }),
      ...(safeHeight && { height: safeHeight }),
    },
  });
};

export const iframeSchemaSpec = {
  group: 'block',
  atom: true,
  isolating: true,
  marks: '',
  attrs: {
    src: { default: null },
    width: { default: null },
    height: { default: null },
  },
  parseDOM: [
    {
      tag: 'iframe',
      getAttrs: (dom: HTMLElement) => {
        const safeSrc = validateIframeSrc(dom.getAttribute('src'));
        if (!safeSrc) return false;
        return {
          src: safeSrc,
          width: validateIframeDimension(dom.getAttribute('width')),
          height: validateIframeDimension(dom.getAttribute('height')),
        };
      },
    },
  ],
  toDOM: (node: Node): DOMOutputSpec => {
    const safeSrc = validateIframeSrc(node.attrs.src);
    if (!safeSrc) {
      return ['span', Object.fromEntries([['data-invalid-iframe', 'true']])];
    }
    const safeWidth = validateIframeDimension(node.attrs.width);
    const safeHeight = validateIframeDimension(node.attrs.height);
    return [
      'iframe',
      {
        src: safeSrc,
        ...(safeWidth && { width: safeWidth }),
        ...(safeHeight && { height: safeHeight }),
        sandbox: 'allow-scripts allow-same-origin allow-presentation',
        referrerpolicy: 'no-referrer',
        contenteditable: false,
      },
    ];
  },
  parseMarkdown: {
    match: (node) => node.type === 'leafDirective' && node.name === 'iframe',
    runner: parseMarkdownRunner,
  },
  toMarkdown: {
    match: (node) => node.type.name === 'iframe',
    runner: toMarkdownRunner,
  },
};

/**
 * Define the iframe node for the Milkdown editor.
 * Restricted to allowlisted HTTPS embed origins with sandbox & no-referrer.
 */
const iframeNode = $node('iframe', () => iframeSchemaSpec);

/**
 * Define an input rule for creating iframe nodes from Markdown syntax.
 */
const iframeInputRule = $inputRule(
  (ctx) =>
    new InputRule(
      // @ts-ignore
      /::iframe\{src="(?<src>[^"]+)"(?:\s+width="(?<width>[^"]+)")?\s*(?:height="(?<height>[^"]+)")?\}/,
      (state, match, start, end) => {
        const [okay, src = '', width = null, height = null] = match;
        const safeSrc = validateIframeSrc(src);
        if (!okay || !safeSrc) {
          return null;
        }
        const { tr } = state;
        tr.replaceWith(
          Math.max(0, start - 1),
          end,
          iframeNode.type(ctx).create({
            src: safeSrc,
            width: validateIframeDimension(width),
            height: validateIframeDimension(height),
          }),
        );

        return tr;
      },
    ),
);

const remarkDirective = $remark('remarkDirective', () => directive);

const plugins = [...remarkDirective, iframeNode, iframeInputRule];

export default plugins;
