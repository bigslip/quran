import { afterEach, describe, expect, it, vi } from 'vitest';

import { BoundedLruMap } from './boundedLruMap';

describe('BoundedLruMap constructor validation', () => {
  it('rejects non-positive, non-integer, or non-finite maxSize', () => {
    expect(() => new BoundedLruMap(0)).toThrow(RangeError);
    expect(() => new BoundedLruMap(-2)).toThrow(RangeError);
    expect(() => new BoundedLruMap(1.5)).toThrow(RangeError);
    expect(() => new BoundedLruMap(Number.NaN)).toThrow(RangeError);
    expect(() => new BoundedLruMap(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => new BoundedLruMap(null as unknown as number)).toThrow(RangeError);
    expect(() => new BoundedLruMap(undefined as unknown as number)).toThrow(RangeError);
  });

  it('rejects invalid ttlMs values and supports options object', () => {
    expect(() => new BoundedLruMap({ maxSize: 2, ttlMs: 0 })).toThrow(RangeError);
    expect(() => new BoundedLruMap({ maxSize: 2, ttlMs: -5 })).toThrow(RangeError);
    expect(() => new BoundedLruMap({ maxSize: 2, ttlMs: Number.NaN })).toThrow(RangeError);
    expect(() => new BoundedLruMap(2, Number.NEGATIVE_INFINITY)).toThrow(RangeError);
    expect(() => new BoundedLruMap(2, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    const cache = new BoundedLruMap<string, number>({ maxSize: 2, ttlMs: 100 });
    expect(cache.set('a', 1).get('a')).toBe(1);
  });
});

describe('BoundedLruMap basic operations and falsy values', () => {
  it('stores and retrieves falsy and nullish values accurately', () => {
    const cache = new BoundedLruMap<string, unknown>(5);
    cache.set('zero', 0).set('false', false).set('empty', '').set('nil', null).set('u', undefined);
    expect(cache.size).toBe(5);
    expect(cache.get('zero')).toBe(0);
    expect(cache.get('false')).toBe(false);
    expect(cache.get('empty')).toBe('');
    expect(cache.get('nil')).toBeNull();
    expect(cache.has('u')).toBe(true);
    expect(cache.get('u')).toBeUndefined();
  });

  it('supports delete and clear', () => {
    const cache = new BoundedLruMap<string, number>(3);
    cache.set('a', 1).set('b', 2);
    expect(cache.delete('a')).toBe(true);
    expect(cache.delete('a')).toBe(false);
    expect(cache.size).toBe(1);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.has('b')).toBe(false);
  });
});

describe('BoundedLruMap LRU eviction and promotion', () => {
  it('evicts least recently used entry when exceeding maxSize', () => {
    const cache = new BoundedLruMap<string, number>(2);
    cache.set('a', 1).set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.has('b')).toBe(false);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
  });

  it('updates existing key without spurious eviction and keeps has() non-promoting', () => {
    const cache = new BoundedLruMap<string, number>(2);
    cache.set('a', 1).set('b', 2).set('a', 10);
    expect(cache.size).toBe(2);
    expect(cache.has('b')).toBe(true);
    cache.set('c', 3);
    expect(cache.has('b')).toBe(false);
    expect(cache.get('a')).toBe(10);
  });

  it('handles maxSize of 1', () => {
    const cache = new BoundedLruMap<string, string>(1);
    cache.set('first', 'v1').set('second', 'v2');
    expect(cache.size).toBe(1);
    expect(cache.has('first')).toBe(false);
    expect(cache.get('second')).toBe('v2');
  });
});

describe('BoundedLruMap TTL expiration', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('expires entries at ttlMs boundary and refreshes TTL on set', () => {
    vi.useFakeTimers();
    const cache = new BoundedLruMap<string, number>(3, 1000);
    cache.set('a', 1);
    vi.advanceTimersByTime(600);
    expect(cache.get('a')).toBe(1);
    cache.set('a', 2);
    vi.advanceTimersByTime(600);
    expect(cache.has('a')).toBe(true);
    vi.advanceTimersByTime(400);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.has('a')).toBe(false);
    expect(cache.size).toBe(0);
  });

  it('purges expired entries at capacity before evicting live entries', () => {
    vi.useFakeTimers();
    const cache = new BoundedLruMap<string, number>({ maxSize: 2, ttlMs: 1000 });
    cache.set('old', 1);
    vi.advanceTimersByTime(600);
    cache.set('fresh', 2);
    vi.advanceTimersByTime(500);
    cache.set('newest', 3);
    expect(cache.has('old')).toBe(false);
    expect(cache.get('fresh')).toBe(2);
    expect(cache.get('newest')).toBe(3);
  });
});

describe('BoundedLruMap TTL promotion and size pruning', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('promotes on get without extending expiresAt', () => {
    vi.useFakeTimers();
    const cache = new BoundedLruMap<string, number>(2, 1000);
    cache.set('a', 1);
    vi.advanceTimersByTime(400);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.has('b')).toBe(false);
    expect(cache.get('a')).toBe(1);
    vi.advanceTimersByTime(600);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('c')).toBe(3);
  });

  it('prunes expired entries when reading size while keeping live entries', () => {
    vi.useFakeTimers();
    const cache = new BoundedLruMap<string, number>(4, 1000);
    cache.set('old1', 1).set('old2', 2);
    vi.advanceTimersByTime(600);
    cache.set('fresh', 3);
    vi.advanceTimersByTime(500);
    expect(cache.size).toBe(1);
    expect(cache.has('old1')).toBe(false);
    expect(cache.get('fresh')).toBe(3);
  });
});
