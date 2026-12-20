/* eslint-disable max-lines, react-func/max-lines-per-function */
import { EventEmitter } from 'events';
import fs from 'fs';
import { PassThrough } from 'stream';

import type { NextApiRequest, NextApiResponse } from 'next';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import handler from './[...path]';

import { _resetStateForTesting, initializeLocalDataEngine } from '@/utils/localDataEngine';

type MockRes = NextApiResponse &
  EventEmitter & {
    statusCode: number;
    headers: Record<string, string | number>;
    jsonData: any;
    ended: boolean;
    destroyed: boolean;
    headersSent: boolean;
  };

function createMockReqRes(query: Record<string, any> = {}, method = 'GET', url = '') {
  const req = { method, query, url, headers: {} } as unknown as NextApiRequest;
  const headers: Record<string, string | number> = {};
  const res = Object.assign(new EventEmitter(), {
    statusCode: 200,
    headers,
    jsonData: null as any,
    ended: false,
    destroyed: false,
    headersSent: false,
    writable: true,
    status(c: number) {
      this.statusCode = c;
      return this;
    },
    setHeader(k: string, v: string | number) {
      headers[k.toLowerCase()] = v;
      return this;
    },
    removeHeader(k: string) {
      delete headers[k.toLowerCase()];
    },
    json(d: any) {
      this.jsonData = d;
      this.headersSent = true;
      return this;
    },
    write: () => true,
    end() {
      this.ended = true;
      return this;
    },
    destroy() {
      this.destroyed = true;
      return this;
    },
  }) as unknown as MockRes;
  return { req, res };
}

const callProxy = async (query: Record<string, any>, method = 'GET', url = '') => {
  const pair = createMockReqRes(query, method, url);
  await handler(pair.req, pair.res);
  return pair.res;
};

describe('API Proxy Handler core JSON routes', () => {
  beforeEach(() => initializeLocalDataEngine());

  it('serves chapters and pages lookup with immutable caching headers', async () => {
    const ch = await callProxy({ path: ['content', 'api', 'qdc', 'chapters'], language: 'en' });
    expect(ch.statusCode).toBe(200);
    expect(ch.headers['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(ch.jsonData.chapters).toHaveLength(114);

    const lookup = await callProxy({ path: ['content', 'api', 'qdc', 'pages', 'lookup'] });
    expect(lookup.statusCode).toBe(200);
    expect(lookup.jsonData.total_page || lookup.jsonData.totalPage).toBe(604);
  });

  it('serves verses by page, audio files, and translations list', async () => {
    const page = await callProxy({
      path: ['content', 'api', 'qdc', 'verses', 'by_page', '1'],
      words: 'true',
      translations: '20',
    });
    expect(page.jsonData.verses).toHaveLength(7);
    expect(page.jsonData.verses[0].translations[0].resource_id).toBe(20);

    const audio = await callProxy({
      path: ['content', 'api', 'qdc', 'audio', 'reciters', '7', 'audio_files'],
      chapter: '1',
    });
    expect(audio.jsonData.audio_files[0].chapter_id).toBe(1);

    const trans = await callProxy({ path: ['content', 'api', 'qdc', 'resources', 'translations'] });
    expect(trans.jsonData.translations.length).toBeGreaterThan(0);
  });
});

describe('API Proxy Handler cold-start concurrency', () => {
  it('safely handles concurrent cold-start initialization requests (mutex)', async () => {
    _resetStateForTesting();
    const responses = await Promise.all(
      Array.from({ length: 10 }, (unused, i) =>
        callProxy({
          path: ['content', 'api', 'qdc', 'verses', 'by_page', String((i % 5) + 1)],
          words: 'true',
        }),
      ),
    );
    responses.forEach((res) => {
      expect(res.statusCode).toBe(200);
      expect(res.jsonData.verses).toBeDefined();
    });
  });
});

describe('API Proxy Handler methods and error hygiene', () => {
  it('enforces GET/HEAD methods and supports HEAD without body', async () => {
    const post = await callProxy({ path: ['content', 'api', 'qdc', 'chapters'] }, 'POST');
    expect(post.statusCode).toBe(405);
    expect(post.headers.allow).toBe('GET, HEAD');

    const head = await callProxy({ path: ['content', 'api', 'qdc', 'chapters'] }, 'HEAD');
    expect(head.statusCode).toBe(200);
    expect(head.ended).toBe(true);
    expect(head.jsonData).toBeNull();
  });

  it('returns 404 without raw error.message on unsupported and traversal paths', async () => {
    const badPaths = [
      ['content', 'api', 'qdc', 'unknown_invalid_endpoint'],
      ['..', '..', 'package.json'],
      ['%2e%2e', 'package.json'],
      ['content', 'api', 'qdc', 'audio', 'reciters', '..', '..', 'package.json', 'info'],
    ];
    const results = await Promise.all(badPaths.map((p) => callProxy({ path: p })));
    results.forEach((res) => {
      expect(res.statusCode).toBe(404);
      expect(res.jsonData).toEqual({ error: 'Resource not found' });
    });
  });
});

describe('API Proxy Handler .db download hardening', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects invalid .db filenames without Content-Disposition and returns 404 for missing', async () => {
    const injected = await callProxy({ path: ['download', 'tafsirs', 'evil"\r\nX-Injected:1.db'] });
    expect(injected.statusCode).toBe(400);
    expect(injected.headers['content-disposition']).toBeUndefined();

    const missing = await callProxy({ path: ['download', 'tafsirs', 'nonexistent-tafsir.db'] });
    expect(missing.statusCode).toBe(404);
    expect(missing.jsonData).toEqual({ error: 'Database not found' });
  });

  it('serves symlinked .db for HEAD/GET, destroys stream on close, and handles stream errors', async () => {
    const headDb = await callProxy({ path: ['download', 'tafsirs', 'fa-tafsir-noor.db'] }, 'HEAD');
    expect(headDb.statusCode).toBe(200);
    expect(headDb.headers['content-disposition']).toBe('attachment; filename="fa-tafsir-noor.db"');
    expect(Number(headDb.headers['content-length'])).toBeGreaterThan(0);

    const mockStream = new PassThrough();
    const destroySpy = vi.spyOn(mockStream, 'destroy');
    vi.spyOn(fs, 'createReadStream').mockReturnValue(mockStream as unknown as fs.ReadStream);
    const getPair = createMockReqRes({ path: ['download', 'tafsirs', 'fa-tafsir-noor.db'] });
    const getPromise = handler(getPair.req, getPair.res);
    await new Promise((r) => {
      setTimeout(r, 15);
    });
    getPair.res.emit('close');
    await getPromise;
    expect(destroySpy).toHaveBeenCalled();

    const errStream = new PassThrough();
    vi.spyOn(fs, 'createReadStream').mockReturnValue(errStream as unknown as fs.ReadStream);
    const errPair = createMockReqRes({ path: ['download', 'tafsirs', 'fa-tafsir-noor.db'] });
    const errPromise = handler(errPair.req, errPair.res);
    await new Promise((r) => {
      setTimeout(r, 15);
    });
    errStream.emit('error', new Error('disk fail'));
    await errPromise;
    expect(errPair.res.statusCode).toBe(500);
    expect(errPair.res.jsonData).toEqual({ error: 'Failed to stream database' });
    expect(errPair.res.headers['content-length']).toBeUndefined();
    expect(errPair.res.headers['content-disposition']).toBeUndefined();
    expect(errPair.res.headers['cache-control']).toBe('no-store');

    const lateErrStream = new PassThrough();
    vi.spyOn(fs, 'createReadStream').mockReturnValue(lateErrStream as unknown as fs.ReadStream);
    const lateErrPair = createMockReqRes({ path: ['download', 'tafsirs', 'fa-tafsir-noor.db'] });
    const lateErrPromise = handler(lateErrPair.req, lateErrPair.res);
    await new Promise((r) => {
      setTimeout(r, 15);
    });
    lateErrPair.res.headersSent = true;
    lateErrStream.emit('error', new Error('mid-stream fail'));
    await lateErrPromise;
    expect(lateErrPair.res.destroyed).toBe(true);
  });

  it('strips query string when req.url fallback is used', async () => {
    const dbRes = await callProxy({}, 'HEAD', '/api/proxy/download/tafsirs/fa-tafsir-noor.db?v=1');
    expect(dbRes.statusCode).toBe(200);
    expect(dbRes.headers['content-disposition']).toBe('attachment; filename="fa-tafsir-noor.db"');

    const jsonRes = await callProxy(
      { language: 'en' },
      'GET',
      '/api/proxy/content/api/qdc/chapters?language=en',
    );
    expect(jsonRes.statusCode).toBe(200);
    expect(jsonRes.jsonData.chapters).toHaveLength(114);
  });
});
