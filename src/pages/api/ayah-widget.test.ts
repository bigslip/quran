import type { NextApiRequest, NextApiResponse } from 'next';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import handler from './ayah-widget';

import { WidgetInputError } from '@/components/AyahWidget/getAyahWidgetData';

const mockGetAyahWidgetData = vi.hoisted(() => vi.fn());

vi.mock('@/components/AyahWidget/getAyahWidgetData', async () => {
  const actual = await vi.importActual<typeof import('@/components/AyahWidget/getAyahWidgetData')>(
    '@/components/AyahWidget/getAyahWidgetData',
  );
  return { ...actual, getAyahWidgetData: mockGetAyahWidgetData };
});

type Query = Record<string, string | string[] | undefined>;
type MockRes = NextApiResponse & {
  statusCode: number;
  headers: Record<string, string>;
  jsonData: unknown;
};

const runHandler = async (query: Query, method = 'GET') => {
  const req = { method, query, headers: {} } as unknown as NextApiRequest;
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    headers,
    jsonData: null as unknown,
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
      return this;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(data: unknown) {
      this.jsonData = data;
      return this;
    },
  } as unknown as MockRes;
  await handler(req, res);
  return res;
};

const resetMock = () => {
  mockGetAyahWidgetData.mockReset();
  mockGetAyahWidgetData.mockResolvedValue({ verses: [{ verseKey: '1:1' }] });
};

describe('GET /api/ayah-widget method and chapter/from validation', () => {
  beforeEach(resetMock);

  it('rejects non-GET methods with 405 and Allow: GET', async () => {
    const res = await runHandler({ chapter: '1', from: '1' }, 'POST');
    expect(res.statusCode).toBe(405);
    expect(res.headers.allow).toBe('GET');
    expect(mockGetAyahWidgetData).not.toHaveBeenCalled();
  });

  it('rejects malformed or out-of-range chapter and from params', async () => {
    const badQueries: Query[] = [
      {},
      { chapter: '', from: '1' },
      { chapter: '1', from: '' },
      { chapter: 'abc', from: '1' },
      { chapter: '1.5', from: '1' },
      { chapter: '1e1', from: '1' },
      { chapter: '0', from: '1' },
      { chapter: '115', from: '1' },
      { chapter: '1', from: '-1' },
      { chapter: '1', from: '287' },
      { chapter: ['1', '2'], from: '1' },
    ];
    const results = await Promise.all(badQueries.map((q) => runHandler(q)));
    results.forEach((res) => expect(res.statusCode).toBe(400));
    expect(mockGetAyahWidgetData).not.toHaveBeenCalled();
  });
});

describe('GET /api/ayah-widget to range validation', () => {
  beforeEach(resetMock);

  it('rejects invalid, float, array, out-of-range, and reversed to params', async () => {
    const badTos: Array<string | string[]> = ['abc', '1.5', '0', '-5', '287', '2', ['2', '3']];
    const results = await Promise.all(
      badTos.map((to) => runHandler({ chapter: '2', from: '5', to })),
    );
    results.forEach((res) => expect(res.statusCode).toBe(400));
    expect(mockGetAyahWidgetData).not.toHaveBeenCalled();
  });

  it('passes rangeEnd undefined when to === from and forwards valid to > from', async () => {
    const same = await runHandler({ chapter: '2', from: '5', to: '5' });
    expect(same.statusCode).toBe(200);
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ ayah: '2:5', rangeEnd: undefined }),
    );
    const range = await runHandler({ chapter: '2', from: '5', to: '8' });
    expect(range.statusCode).toBe(200);
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ ayah: '2:5', rangeEnd: 8 }),
    );
  });
});

describe('GET /api/ayah-widget translations parsing', () => {
  beforeEach(resetMock);

  it('defaults omitted or all-invalid translations to [131]', async () => {
    await runHandler({ chapter: '1', from: '1' });
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ translationIds: [131] }),
    );
    await runHandler({ chapter: '1', from: '1', translations: ['0', '-2', 'bad'] });
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ translationIds: [131] }),
    );
  });

  it('filters non-positive/float/NaN values, deduplicates, and caps at 10', async () => {
    await runHandler({
      chapter: '1',
      from: '1',
      translations: '0,-1,1.5,abc,,20,20,131,84,1,2,3,4,5,6,7,8,9,10',
    });
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ translationIds: [20, 131, 84, 1, 2, 3, 4, 5, 6, 7] }),
    );
  });
});

describe('GET /api/ayah-widget theme and error handling', () => {
  beforeEach(resetMock);

  it('normalizes theme and preserves valid dark/sepia themes', async () => {
    await runHandler({ chapter: '1', from: '1', theme: 'dark' });
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ theme: 'dark' }),
    );
    await runHandler({ chapter: '1', from: '1', theme: ['evil'] });
    expect(mockGetAyahWidgetData).toHaveBeenLastCalledWith(
      expect.objectContaining({ theme: 'light' }),
    );
  });

  it('maps WidgetInputError to status and hides unexpected errors as 500', async () => {
    mockGetAyahWidgetData.mockRejectedValueOnce(new WidgetInputError(400, 'Range too large'));
    const inputErr = await runHandler({ chapter: '1', from: '1' });
    expect(inputErr.statusCode).toBe(400);
    expect(inputErr.jsonData).toEqual({ error: 'Range too large' });
    mockGetAyahWidgetData.mockRejectedValueOnce(new Error('secret db credentials'));
    const serverErr = await runHandler({ chapter: '1', from: '1' });
    expect(serverErr.statusCode).toBe(500);
    expect(serverErr.jsonData).toEqual({ error: 'Failed to fetch verse data' });
  });
});
