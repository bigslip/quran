/* eslint-disable max-lines, react-func/max-lines-per-function */
import CryptoJS from 'crypto-js';
import type { NextApiRequest } from 'next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import generateSignature, {
  MAX_SIGNATURE_DEPTH,
  canonicalizeForSignature,
  checkSignatureEnvTokens,
  isWeakSignatureToken,
  resetSignatureWarningsForTesting,
  serializeBodyForSignature,
} from './signature';

const STRONG_TOKEN = 'a-strong-random-signature-token-32-chars';
const TIMESTAMP = '1700000000000';

const makeReq = (method: string, body?: unknown): NextApiRequest =>
  ({ method, body, headers: {}, query: {} } as unknown as NextApiRequest);

const expectedHmac = (raw: string, token = STRONG_TOKEN): string =>
  CryptoJS.enc.Base64.stringify(CryptoJS.HmacSHA512(raw, token));

describe('auth signature hardening (F3.2)', () => {
  beforeEach(() => {
    resetSignatureWarningsForTesting();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('signs GET requests as url.timestamp and ignores GET bodies', () => {
    const req = makeReq('get', { ignored: true });
    const result = generateSignature(req, '/api/chapters', STRONG_TOKEN, TIMESTAMP);

    expect(result.timestamp).toBe(TIMESTAMP);
    expect(result.signature).toBe(expectedHmac(`/api/chapters.${TIMESTAMP}`));
  });

  it('signs POST/PUT/PATCH/DELETE (case-insensitive) identically for object and JSON-stringified bodies', () => {
    const payload = { z: 2, a: { d: 4, c: 3 } };
    const canonicalBody = '{"a":{"c":3,"d":4},"z":2}';
    const expected = expectedHmac(`/api/bookmarks.${TIMESTAMP}${canonicalBody}`);

    ['POST', 'post', 'PUT', 'PATCH', 'DELETE'].forEach((method) => {
      const objSig = generateSignature(
        makeReq(method, payload),
        '/api/bookmarks',
        STRONG_TOKEN,
        TIMESTAMP,
      );
      const strSig = generateSignature(
        makeReq(method, JSON.stringify(payload)),
        '/api/bookmarks',
        STRONG_TOKEN,
        TIMESTAMP,
      );
      expect(objSig.signature).toBe(expected);
      expect(strSig.signature).toBe(expected);
    });
  });

  it('produces identical signatures regardless of nested object key insertion order', () => {
    const bodyA = { b: 1, a: { d: 2, c: 3 } };
    const bodyB = { a: { c: 3, d: 2 }, b: 1 };

    const sigA = generateSignature(makeReq('POST', bodyA), '/api/notes', STRONG_TOKEN, TIMESTAMP);
    const sigB = generateSignature(makeReq('POST', bodyB), '/api/notes', STRONG_TOKEN, TIMESTAMP);

    expect(sigA.signature).toBe(sigB.signature);
  });

  it('preserves array element order even with 12+ elements', () => {
    const items = Array.from({ length: 12 }, (unused, i) => ({ idx: i }));
    const serialized = serializeBodyForSignature({ items });
    expect(serialized).toBe(`{"items":[${items.map((x) => `{"idx":${x.idx}}`).join(',')}]}`);

    const reversed = [...items].reverse();
    const sig1 = generateSignature(
      makeReq('POST', { items }),
      '/api/sync',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    const sig2 = generateSignature(
      makeReq('POST', { items: reversed }),
      '/api/sync',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    expect(sig1.signature).not.toBe(sig2.signature);
  });

  it('prevents concatenation collisions between distinct key/value pairs', () => {
    const sig1 = generateSignature(
      makeReq('POST', { a: '1', b: '2c3' }),
      '/api/test',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    const sig2 = generateSignature(
      makeReq('POST', { a: '1b2', c: '3' }),
      '/api/test',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    expect(sig1.signature).not.toBe(sig2.signature);
  });

  it('strips __proto__, constructor, and prototype keys from objects and parsed JSON strings', () => {
    const objWithProto = JSON.parse(
      '{"safe":1,"__proto__":{"admin":true},"constructor":{"bad":1},"prototype":{"evil":1}}',
    );
    expect(canonicalizeForSignature(objWithProto)).toEqual({ safe: 1 });

    const sigFromClean = generateSignature(
      makeReq('POST', { safe: 1 }),
      '/api/test',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    const sigFromDirty = generateSignature(
      makeReq('POST', '{"safe":1,"__proto__":{"admin":true},"constructor":"x","prototype":"y"}'),
      '/api/test',
      STRONG_TOKEN,
      TIMESTAMP,
    );
    expect(sigFromDirty.signature).toBe(sigFromClean.signature);
  });

  it('throws on recursion depth exceeding MAX_SIGNATURE_DEPTH and on circular references', () => {
    let deep: Record<string, unknown> = { leaf: 1 };
    for (let i = 0; i <= MAX_SIGNATURE_DEPTH + 1; i += 1) {
      deep = { nested: deep };
    }
    expect(() =>
      generateSignature(makeReq('POST', deep), '/api/deep', STRONG_TOKEN, TIMESTAMP),
    ).toThrow('Signature payload exceeds maximum recursion depth');

    const circular: Record<string, unknown> = { ok: true };
    circular.self = circular;
    expect(() =>
      generateSignature(makeReq('POST', circular), '/api/cycle', STRONG_TOKEN, TIMESTAMP),
    ).toThrow('Circular reference detected in signature payload');
  });

  it('requires non-empty signatureToken and warns once per weak/missing token issue', () => {
    expect(() => generateSignature(makeReq('GET'), '/api/test', '', TIMESTAMP)).toThrow(
      'Signature token is required',
    );
    expect(() => generateSignature(makeReq('GET'), '/api/test', '   ', TIMESTAMP)).toThrow(
      'Signature token is required',
    );

    expect(isWeakSignatureToken('1234')).toBe(true);
    expect(isWeakSignatureToken('123456')).toBe(true);
    expect(isWeakSignatureToken('short-token')).toBe(true);
    expect(isWeakSignatureToken(STRONG_TOKEN)).toBe(false);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const warnings = checkSignatureEnvTokens({
      SIGNATURE_TOKEN: '',
      PROXY_SIGNATURE_TOKEN: '123456',
    });
    expect(warnings).toHaveLength(2);
    expect(warnSpy).toHaveBeenCalledTimes(2);

    // Deduplicated across repeated checks
    checkSignatureEnvTokens({ SIGNATURE_TOKEN: '', PROXY_SIGNATURE_TOKEN: '123456' });
    expect(warnSpy).toHaveBeenCalledTimes(2);

    // Runtime weak token warning
    generateSignature(makeReq('GET'), '/api/test', '1234', TIMESTAMP);
    expect(warnSpy).toHaveBeenCalledTimes(3);
  });
});
