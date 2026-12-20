export interface BoundedLruMapOptions {
  maxSize: number;
  ttlMs?: number;
}

interface CacheEntry<V> {
  value: V;
  expiresAt?: number;
}

function isEntryExpired<V>(entry: CacheEntry<V>, now: number): boolean {
  return entry.expiresAt !== undefined && now >= entry.expiresAt;
}

/**
 * Bounded LRU cache backed by Map insertion order with optional TTL expiration.
 */
export class BoundedLruMap<K, V> {
  private readonly maxSize: number;

  private readonly ttlMs?: number;

  private readonly cache: Map<K, CacheEntry<V>> = new Map<K, CacheEntry<V>>();

  /**
   * Create a bounded LRU map.
   *
   * @param {BoundedLruMapOptions | number} optionsOrMaxSize - Options object or max capacity.
   * @param {number | undefined} ttlMs - Optional entry TTL in milliseconds.
   */
  constructor(optionsOrMaxSize: BoundedLruMapOptions | number, ttlMs?: number) {
    const isNum = typeof optionsOrMaxSize === 'number';
    const maxSize = isNum ? optionsOrMaxSize : optionsOrMaxSize?.maxSize;
    const resolvedTtl = isNum ? ttlMs : optionsOrMaxSize?.ttlMs;

    if (typeof maxSize !== 'number' || !Number.isInteger(maxSize) || maxSize < 1) {
      throw new RangeError('BoundedLruMap maxSize must be an integer >= 1');
    }
    if (
      resolvedTtl !== undefined &&
      (typeof resolvedTtl !== 'number' || !Number.isFinite(resolvedTtl) || resolvedTtl <= 0)
    ) {
      throw new RangeError('BoundedLruMap ttlMs must be a finite number > 0');
    }

    this.maxSize = maxSize;
    this.ttlMs = resolvedTtl;
  }

  private pruneExpired(now: number): void {
    if (this.ttlMs === undefined) {
      return;
    }
    this.cache.forEach((entry: CacheEntry<V>, key: K) => {
      if (isEntryExpired(entry, now)) {
        this.cache.delete(key);
      }
    });
  }

  /**
   * Number of live (non-expired) entries in the cache.
   *
   * @returns {number} Live entry count.
   */
  public get size(): number {
    this.pruneExpired(Date.now());
    return this.cache.size;
  }

  /**
   * Retrieve a cached value and promote it to most-recently-used.
   *
   * @param {K} key - Cache key.
   * @returns {V | undefined} Cached value or undefined if missing or expired.
   */
  public get(key: K): V | undefined {
    const entry = this.cache.get(key);
    if (entry === undefined) {
      return undefined;
    }
    if (isEntryExpired(entry, Date.now())) {
      this.cache.delete(key);
      return undefined;
    }
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.value;
  }

  /**
   * Insert or update an entry, refreshing TTL and promoting to most-recently-used.
   *
   * @param {K} key - Cache key.
   * @param {V} value - Value to store.
   * @returns {BoundedLruMap<K, V>} This cache instance for chaining.
   */
  public set(key: K, value: V): this {
    const now = Date.now();
    const expiresAt = this.ttlMs !== undefined ? now + this.ttlMs : undefined;

    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      this.pruneExpired(now);
      if (this.cache.size >= this.maxSize) {
        const oldest = this.cache.keys().next();
        if (!oldest.done) {
          this.cache.delete(oldest.value);
        }
      }
    }

    this.cache.set(key, { value, expiresAt });
    return this;
  }

  /**
   * Check whether a live entry exists without altering LRU order.
   *
   * @param {K} key - Cache key.
   * @returns {boolean} True if key exists and is not expired.
   */
  public has(key: K): boolean {
    const entry = this.cache.get(key);
    if (entry === undefined) {
      return false;
    }
    if (isEntryExpired(entry, Date.now())) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Remove a specific entry by key.
   *
   * @param {K} key - Cache key.
   * @returns {boolean} True if the entry existed and was removed.
   */
  public delete(key: K): boolean {
    return this.cache.delete(key);
  }

  /**
   * Remove all entries from the cache.
   */
  public clear(): void {
    this.cache.clear();
  }
}
