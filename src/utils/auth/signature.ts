/* eslint-disable max-lines */
import CryptoJS from 'crypto-js';
import { NextApiRequest } from 'next';

export const MAX_SIGNATURE_DEPTH = 32;
export const MIN_SIGNATURE_TOKEN_LENGTH = 16;

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const WEAK_SIGNATURE_TOKENS = new Set([
  '1234',
  '123456',
  'password',
  'secret',
  'changeme',
  'test',
  'dev',
  'dev-only-not-secret',
]);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const warnedIssues = new Set<string>();

const emitWarningOnce = (issueKey: string, message: string): void => {
  if (warnedIssues.has(issueKey)) {
    return;
  }
  warnedIssues.add(issueKey);
  // eslint-disable-next-line no-console
  console.warn(`[signature] ${message}`);
};

const canonicalizeObject = (
  record: Record<string, unknown>,
  depth: number,
  seen: WeakSet<object>,
): Record<string, unknown> => {
  const sortedObj: Record<string, unknown> = {};
  Object.keys(record)
    .sort()
    .forEach((key) => {
      if (FORBIDDEN_KEYS.has(key) || record[key] === undefined) {
        return;
      }
      sortedObj[key] = canonicalizeForSignature(record[key], depth + 1, seen);
    });
  return sortedObj;
};

/**
 * Recursively canonicalizes a payload for deterministic HMAC signing.
 *
 * @param {unknown} value - The value to canonicalize.
 * @param {number} [depth] - Current recursion depth.
 * @param {WeakSet<object>} [seen] - Active ancestor objects for cycle detection.
 * @returns {unknown} - The canonicalized value.
 */
export const canonicalizeForSignature = (
  value: unknown,
  depth = 0,
  seen: WeakSet<object> = new WeakSet<object>(),
): unknown => {
  if (depth > MAX_SIGNATURE_DEPTH) {
    throw new Error('Signature payload exceeds maximum recursion depth');
  }
  if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'object') {
    return undefined;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (seen.has(value)) {
    throw new Error('Circular reference detected in signature payload');
  }
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item) => canonicalizeForSignature(item, depth + 1, seen));
    }
    return canonicalizeObject(value as Record<string, unknown>, depth, seen);
  } finally {
    seen.delete(value);
  }
};

const serializeStringBody = (rawBody: string): string => {
  if (!rawBody.trim()) {
    return '';
  }
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (parsed === null) {
      return '';
    }
    if (typeof parsed === 'object') {
      return serializeBodyForSignature(parsed);
    }
    return JSON.stringify(parsed);
  } catch {
    return JSON.stringify(rawBody);
  }
};

/**
 * Serializes a request body into canonical JSON for signature computation.
 *
 * @param {unknown} rawBody - The request body value.
 * @returns {string} - Canonical JSON string, or empty string for empty bodies.
 */
export const serializeBodyForSignature = (rawBody: unknown): string => {
  if (rawBody === undefined || rawBody === null) {
    return '';
  }
  if (typeof rawBody === 'string') {
    return serializeStringBody(rawBody);
  }
  if (typeof rawBody === 'object') {
    if (rawBody instanceof Date) {
      return JSON.stringify(rawBody.toISOString());
    }
    const canonical = canonicalizeForSignature(rawBody);
    if (
      canonical &&
      typeof canonical === 'object' &&
      !Array.isArray(canonical) &&
      Object.keys(canonical).length === 0
    ) {
      return '';
    }
    return JSON.stringify(canonical);
  }
  return JSON.stringify(rawBody);
};

/**
 * Checks whether a signature token is missing or weak.
 *
 * @param {string} [token] - The token string to evaluate.
 * @returns {boolean} - True if missing or weak.
 */
export const isWeakSignatureToken = (token?: string): boolean => {
  if (typeof token !== 'string') {
    return true;
  }
  const trimmed = token.trim();
  return (
    trimmed.length < MIN_SIGNATURE_TOKEN_LENGTH || WEAK_SIGNATURE_TOKENS.has(trimmed.toLowerCase())
  );
};

/**
 * Checks configured signature environment tokens and logs deduplicated warnings.
 *
 * @param {Record<string, string | undefined>} [env] - Environment variable map to inspect.
 * @returns {string[]} - List of detected warning messages.
 */
export const checkSignatureEnvTokens = (
  env: Record<string, string | undefined> = process.env,
): string[] => {
  const warnings: string[] = [];
  (['SIGNATURE_TOKEN', 'PROXY_SIGNATURE_TOKEN'] as const).forEach((name) => {
    const token = env[name];
    if (!token || !token.trim()) {
      const msg = `Missing ${name} environment variable`;
      warnings.push(msg);
      emitWarningOnce(`missing:${name}`, msg);
    } else if (isWeakSignatureToken(token)) {
      const msg = `Weak ${name} environment variable detected (minimum ${MIN_SIGNATURE_TOKEN_LENGTH} characters recommended)`;
      warnings.push(msg);
      emitWarningOnce(`weak:${name}`, msg);
    }
  });
  return warnings;
};

/**
 * Resets deduplicated signature warning state for tests.
 */
export const resetSignatureWarningsForTesting = (): void => {
  warnedIssues.clear();
};

if (typeof window === 'undefined' && process.env.NODE_ENV !== 'test') {
  checkSignatureEnvTokens();
}

/**
 * Generates an HMAC-SHA512 signature for the given request, URL, and token.
 *
 * @param {NextApiRequest} req - The request object containing method and body details.
 * @param {string} url - The URL for which the signature is being generated.
 * @param {string} signatureToken - The token used to sign the request.
 * @param {string} [timestamp] - An optional timestamp to use for the signature.
 * @returns {{ signature: string; timestamp: string }} - The generated Base64 signature and timestamp.
 */
const generateSignature = (
  req: NextApiRequest,
  url: string,
  signatureToken: string,
  timestamp?: string,
): { signature: string; timestamp: string } => {
  if (typeof signatureToken !== 'string' || !signatureToken.trim()) {
    throw new Error('Signature token is required');
  }
  if (isWeakSignatureToken(signatureToken)) {
    emitWarningOnce('runtime:weak-token', 'generateSignature called with a weak signature token');
  }
  const currentTimestamp = timestamp || Date.now().toString();
  const method = (req.method || 'GET').toUpperCase();
  const bodySuffix = METHODS_WITH_BODY.has(method) ? serializeBodyForSignature(req.body) : '';
  const rawString = `${url}.${currentTimestamp}${bodySuffix}`;
  const signature = CryptoJS.HmacSHA512(rawString, signatureToken);
  return { signature: CryptoJS.enc.Base64.stringify(signature), timestamp: currentTimestamp };
};

export default generateSignature;
