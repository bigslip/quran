/* eslint-disable max-lines */
import fs from 'fs';
import pathModule from 'path';

import type { NextApiRequest, NextApiResponse } from 'next';

import { getLocalApiResponse } from '@/utils/localDataEngine';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
    responseLimit: false,
  },
};

const TAFSIR_DIR = pathModule.resolve(process.cwd(), 'data/qdc/download/tafsirs');
const PUBLIC_TAFSIR_DIR = pathModule.resolve(process.cwd(), 'public/data/qdc/download/tafsirs');
const VALID_DB_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.db$/;

async function resolveTafsirDbInDir(
  dir: string,
  fileName: string,
  allowedRealDirs: string[],
): Promise<{ filePath: string; size: number } | null> {
  const candidatePath = pathModule.resolve(dir, fileName);
  if (!candidatePath.startsWith(`${dir}${pathModule.sep}`)) return null;
  try {
    const [stat, realFilePath] = await Promise.all([
      fs.promises.stat(candidatePath),
      fs.promises.realpath(candidatePath),
    ]);
    const isAllowed = allowedRealDirs.some((base) =>
      realFilePath.startsWith(`${base}${pathModule.sep}`),
    );
    return stat.isFile() && isAllowed ? { filePath: realFilePath, size: stat.size } : null;
  } catch {
    return null;
  }
}

async function resolveTafsirDbFile(
  fileName: string,
): Promise<{ filePath: string; size: number } | null> {
  const realDirs = (
    await Promise.all([
      fs.promises.realpath(TAFSIR_DIR).catch(() => null),
      fs.promises.realpath(PUBLIC_TAFSIR_DIR).catch(() => null),
    ])
  ).filter((d): d is string => d !== null);

  const primary = await resolveTafsirDbInDir(TAFSIR_DIR, fileName, realDirs);
  return primary || resolveTafsirDbInDir(PUBLIC_TAFSIR_DIR, fileName, realDirs);
}

function handleTafsirStreamError(res: NextApiResponse): void {
  if (!res.headersSent) {
    res.removeHeader?.('Content-Length');
    res.removeHeader?.('Content-Disposition');
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ error: 'Failed to stream database' });
  } else if (typeof res.destroy === 'function') {
    res.destroy();
  } else {
    res.end();
  }
}

function streamTafsirDbFile(res: NextApiResponse, filePath: string): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    const fileStream = fs.createReadStream(filePath);
    res.on?.('close', () => {
      fileStream.destroy();
      done();
    });
    res.on?.('finish', done);
    fileStream.on('end', done);
    fileStream.on('error', () => {
      fileStream.destroy();
      handleTafsirStreamError(res);
      done();
    });
    fileStream.pipe(res);
  });
}

async function handleTafsirDbDownload(
  req: NextApiRequest,
  res: NextApiResponse,
  rawFileName: string,
): Promise<void> {
  if (!VALID_DB_FILENAME_REGEX.test(rawFileName)) {
    res.status(400).json({ error: 'Invalid database file' });
    return;
  }
  const dbFile = await resolveTafsirDbFile(rawFileName);
  if (!dbFile) {
    res.status(404).json({ error: 'Database not found' });
    return;
  }

  res.setHeader('Content-Type', 'application/x-sqlite3');
  res.setHeader('Content-Length', dbFile.size);
  res.setHeader('Content-Disposition', `attachment; filename="${rawFileName}"`);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

  if (req.method === 'HEAD') {
    res.status(200).end();
    return;
  }
  await streamTafsirDbFile(res, dbFile.filePath);
}

function hasUnsafePathTokens(pathString: string): boolean {
  return (
    !pathString ||
    pathString.includes('\0') ||
    pathString.includes('\\') ||
    /(?:^|\/)\.\.(?:\/|$)/.test(pathString) ||
    /%(?:00|2e|2f|5c)/i.test(pathString)
  );
}

async function serveJsonProxy(
  req: NextApiRequest,
  res: NextApiResponse,
  rawPath: string,
): Promise<void> {
  try {
    const data = await getLocalApiResponse(rawPath, req.query);
    const isStaticQdcContent =
      rawPath.includes('content/api/qdc/') &&
      !rawPath.includes('/search') &&
      !rawPath.includes('/navigate');
    res.setHeader(
      'Cache-Control',
      isStaticQdcContent ? 'public, max-age=31536000, immutable' : 'no-store',
    );
    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }
    res.status(200).json(data);
  } catch {
    res.status(404).json({ error: 'Resource not found' });
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { path: queryPath } = req.query;
  const rawPath = Array.isArray(queryPath)
    ? queryPath.join('/')
    : queryPath || (req.url || '').split('?')[0];

  if (hasUnsafePathTokens(rawPath)) {
    res.status(404).json({ error: 'Resource not found' });
    return;
  }

  const downloadMatch = /(?:^|\/)download\/tafsirs\/([\s\S]+)$/.exec(rawPath);
  if (downloadMatch) {
    await handleTafsirDbDownload(req, res, downloadMatch[1]);
    return;
  }
  await serveJsonProxy(req, res, rawPath);
}
