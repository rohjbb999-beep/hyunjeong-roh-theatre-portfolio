import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import express from 'express';

const execFileAsync = promisify(execFile);

const PORT = 3000;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'portfolio-assets');
const HASH_INDEX_FILE = path.join(ASSETS_DIR, '.hash-index.json');
const LIVE_SNAPSHOT_FILE = path.join(ASSETS_DIR, '.live-snapshot.json');
const SNAPSHOT_FILE = path.join(PUBLIC_DIR, 'portfolio-snapshot.json');

function readSnapshotVersion(filePath: string): { raw: string; version: number } | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as { snapshotVersion?: unknown } | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const version = typeof parsed.snapshotVersion === 'number' ? parsed.snapshotVersion : 0;
    return { raw, version };
  } catch {
    return null;
  }
}

function getLatestSnapshotRaw(): string | null {
  const pub = readSnapshotVersion(SNAPSHOT_FILE);
  const live = readSnapshotVersion(LIVE_SNAPSHOT_FILE);
  if (pub && live) {
    return live.version > pub.version ? live.raw : pub.raw;
  }
  return (live || pub)?.raw ?? null;
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx'
};

const rawHashToAssetUrl = new Map<string, string>();
try {
  if (fs.existsSync(HASH_INDEX_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(HASH_INDEX_FILE, 'utf8')) as Record<string, string>;
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') rawHashToAssetUrl.set(k, v);
    }
  }
} catch {
  // ignore corrupted index
}

function persistHashIndex(): void {
  try {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    const obj: Record<string, string> = {};
    for (const [k, v] of rawHashToAssetUrl.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(HASH_INDEX_FILE, JSON.stringify(obj), 'utf8');
  } catch {
    // ignore
  }
}

function sanitizeBaseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function optimizeBufferIfLarge(
  buffer: Buffer,
  ext: string
): Promise<{ buffer: Buffer; ext: string }> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-opt-'));
  const inFile = path.join(tmpDir, `input.${ext}`);
  try {
    fs.writeFileSync(inFile, buffer);

    if (ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
      const outFile = path.join(tmpDir, 'output.jpg');
      await execFileAsync(
        'convert',
        [
          inFile,
          '-auto-orient',
          '-strip',
          '-resize',
          '1600x1600>',
          '-interlace',
          'Plane',
          '-sampling-factor',
          '4:2:0',
          '-quality',
          '80',
          outFile
        ],
        { timeout: 15000 }
      );
      if (fs.existsSync(outFile)) {
        const optBuf = fs.readFileSync(outFile);
        if (optBuf.length > 0 && optBuf.length < buffer.length) {
          return { buffer: optBuf, ext: 'jpg' };
        }
      }
    } else if (ext === 'png' && buffer.length > 250_000) {
      let isOpaque = false;
      try {
        const { stdout } = await execFileAsync('identify', ['-format', '%[opaque]', inFile], {
          timeout: 8000
        });
        isOpaque = stdout.trim().toLowerCase() === 'true';
      } catch {
        isOpaque = false;
      }

      if (isOpaque) {
        const outJpg = path.join(tmpDir, 'output.jpg');
        await execFileAsync(
          'convert',
          [
            inFile,
            '-auto-orient',
            '-strip',
            '-resize',
            '1600x1600>',
            '-interlace',
            'Plane',
            '-sampling-factor',
            '4:2:0',
            '-quality',
            '82',
            outJpg
          ],
          { timeout: 15000 }
        );
        if (fs.existsSync(outJpg)) {
          const optBuf = fs.readFileSync(outJpg);
          if (optBuf.length > 0 && optBuf.length < buffer.length) {
            return { buffer: optBuf, ext: 'jpg' };
          }
        }
      } else {
        const outPng = path.join(tmpDir, 'output.png');
        await execFileAsync('convert', [inFile, '-strip', '-resize', '1600x1600>', outPng], {
          timeout: 15000
        });
        if (fs.existsSync(outPng)) {
          const optBuf = fs.readFileSync(outPng);
          if (optBuf.length > 0 && optBuf.length < buffer.length) {
            return { buffer: optBuf, ext: 'png' };
          }
        }
      }
    } else if (ext === 'pdf' && buffer.length > 1_200_000) {
      const outPdf = path.join(tmpDir, 'output.pdf');
      await execFileAsync(
        'gs',
        [
          '-sDEVICE=pdfwrite',
          '-dCompatibilityLevel=1.4',
          '-dPDFSETTINGS=/ebook',
          '-dNOPAUSE',
          '-dQUIET',
          '-dBATCH',
          `-sOutputFile=${outPdf}`,
          inFile
        ],
        { timeout: 18000 }
      );
      if (fs.existsSync(outPdf)) {
        const optBuf = fs.readFileSync(outPdf);
        if (optBuf.length > 0 && optBuf.length < buffer.length) {
          return { buffer: optBuf, ext: 'pdf' };
        }
      }
    }
  } catch {
    // Fallback to raw buffer if optimization tools are unavailable or time out
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  return { buffer, ext };
}

async function saveAssetBuffer(buffer: Buffer, mime: string, hint?: string): Promise<string> {
  const rawHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const cachedUrl = rawHashToAssetUrl.get(rawHash);
  if (cachedUrl && fs.existsSync(path.join(PUBLIC_DIR, cachedUrl))) {
    return cachedUrl;
  }

  let ext = MIME_EXT[mime.toLowerCase()];
  if (!ext && hint) {
    const extMatch = hint.toLowerCase().match(/\.([a-z0-9]+)$/);
    if (extMatch) ext = extMatch[1];
  }
  if (!ext) ext = 'bin';

  const shouldOptimize =
    (['jpg', 'jpeg', 'png', 'webp'].includes(ext) && buffer.length > 220_000) ||
    (ext === 'pdf' && buffer.length > 1_200_000);

  const finalAsset = shouldOptimize
    ? await optimizeBufferIfLarge(buffer, ext)
    : { buffer, ext };

  const hash = crypto
    .createHash('sha256')
    .update(finalAsset.buffer)
    .digest('hex')
    .slice(0, 16);

  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const prefix = hint ? `${sanitizeBaseName(hint)}-` : '';
  const fileName = `${prefix}${hash}.${finalAsset.ext}`;
  const targetPath = path.join(ASSETS_DIR, fileName);

  if (!fs.existsSync(targetPath)) {
    fs.writeFileSync(targetPath, finalAsset.buffer);
  }

  const assetUrl = `/portfolio-assets/${fileName}`;
  rawHashToAssetUrl.set(rawHash, assetUrl);
  persistHashIndex();
  return assetUrl;
}

async function externalizeDataUrl(value: unknown, hint?: string): Promise<unknown> {
  if (typeof value !== 'string') return value;
  const match = value.match(/^data:([^;]+);base64,(.+)$/s);
  if (!match) return value;

  const mime = match[1].toLowerCase();
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  return saveAssetBuffer(buffer, mime, hint);
}

async function externalizePortfolioAssets(
  raw: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const clone: Record<string, unknown> = { ...raw };

  if (typeof clone.portraitUrl === 'string') {
    clone.portraitUrl = await externalizeDataUrl(clone.portraitUrl, 'portrait');
  }
  if (typeof clone.resumePdfUrl === 'string') {
    clone.resumePdfUrl = await externalizeDataUrl(
      clone.resumePdfUrl,
      typeof clone.resumePdfName === 'string' ? clone.resumePdfName : 'resume'
    );
  }
  if (Array.isArray(clone.slideshowImages)) {
    const nextSlides: unknown[] = [];
    for (let i = 0; i < clone.slideshowImages.length; i += 1) {
      nextSlides.push(await externalizeDataUrl(clone.slideshowImages[i], `slide-${i + 1}`));
    }
    clone.slideshowImages = nextSlides;
  }
  if (Array.isArray(clone.works)) {
    const nextWorks: unknown[] = [];
    for (let wIdx = 0; wIdx < clone.works.length; wIdx += 1) {
      const workItem = clone.works[wIdx];
      if (!workItem || typeof workItem !== 'object') {
        nextWorks.push(workItem);
        continue;
      }
      const w = { ...(workItem as Record<string, unknown>) };
      const titleHint =
        typeof w.title === 'string' && w.title.trim() ? w.title : `work-${wIdx + 1}`;
      if (typeof w.imageUrl === 'string') {
        w.imageUrl = await externalizeDataUrl(w.imageUrl, `${titleHint}-cover`);
      }
      if (Array.isArray(w.galleryImages)) {
        const nextGallery: unknown[] = [];
        for (let gIdx = 0; gIdx < w.galleryImages.length; gIdx += 1) {
          nextGallery.push(
            await externalizeDataUrl(w.galleryImages[gIdx], `${titleHint}-photo-${gIdx + 1}`)
          );
        }
        w.galleryImages = nextGallery;
      }
      if (Array.isArray(w.attachments)) {
        const nextAttachments: unknown[] = [];
        for (const attItem of w.attachments) {
          if (!attItem || typeof attItem !== 'object') {
            nextAttachments.push(attItem);
            continue;
          }
          const att = { ...(attItem as Record<string, unknown>) };
          if (typeof att.url === 'string') {
            att.url = await externalizeDataUrl(
              att.url,
              typeof att.name === 'string' ? att.name : `${titleHint}-doc`
            );
          }
          nextAttachments.push(att);
        }
        w.attachments = nextAttachments;
      }
      nextWorks.push(w);
    }
    clone.works = nextWorks;
  }

  return clone;
}

function resolveAssetFileOnDisk(requestedFileName: string): string | null {
  const safeName = path.basename(requestedFileName);
  const exactPath = path.join(ASSETS_DIR, safeName);
  if (fs.existsSync(exactPath)) return safeName;

  const hashMatch = safeName.match(/-([a-f0-9]{16})\.([a-z0-9]+)$/i);
  if (hashMatch && fs.existsSync(ASSETS_DIR)) {
    const suffix = `-${hashMatch[1].toLowerCase()}.${hashMatch[2].toLowerCase()}`;
    const candidate = fs
      .readdirSync(ASSETS_DIR)
      .find((entry) => entry.toLowerCase().endsWith(suffix));
    if (candidate) return candidate;
  }
  return null;
}

async function startServer() {
  const app = express();

  // Serve synced snapshot & assets from public/ directly in dev, with hash fallback and clean 404
  app.use('/portfolio-assets', express.static(ASSETS_DIR));
  app.use('/portfolio-assets', (req, res) => {
    const requestedName = path.basename(req.path || '');
    const matched = requestedName ? resolveAssetFileOnDisk(requestedName) : null;
    if (matched) {
      res.sendFile(path.join(ASSETS_DIR, matched));
      return;
    }
    res.status(404).type('text/plain').send('Portfolio asset not found');
  });

  app.get('/portfolio-snapshot.json', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const latestRaw = getLatestSnapshotRaw();
    if (latestRaw) {
      res.type('application/json').send(latestRaw);
      return;
    }
    res.json(null);
  });

  app.get('/api/storage-stats', (_req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ ok: false });
      return;
    }
    let assetsBytes = 0;
    let assetCount = 0;
    if (fs.existsSync(ASSETS_DIR)) {
      for (const name of fs.readdirSync(ASSETS_DIR)) {
        if (name.startsWith('.')) continue;
        try {
          assetsBytes += fs.statSync(path.join(ASSETS_DIR, name)).size;
          assetCount += 1;
        } catch {
          // ignore
        }
      }
    }
    const latestRaw = getLatestSnapshotRaw();
    const snapshotBytes = latestRaw ? Buffer.byteLength(latestRaw, 'utf8') : 0;
    const baseBundleEstimate = 4 * 1024 * 1024;
    const estimatedBuildBytes = assetsBytes + snapshotBytes + baseBundleEstimate;
    res.json({
      ok: true,
      assetCount,
      assetsBytes,
      snapshotBytes,
      estimatedBuildBytes,
      limitBytes: 250 * 1024 * 1024
    });
  });

  app.post('/api/check-assets', express.json({ limit: '2mb' }), (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ ok: false });
      return;
    }
    const urls = Array.isArray(req.body?.urls) ? (req.body.urls as unknown[]) : [];
    const existing: string[] = [];
    const missing: string[] = [];
    for (const u of urls) {
      if (typeof u !== 'string' || !u.startsWith('/portfolio-assets/')) continue;
      const safeName = path.basename(u);
      const matched = resolveAssetFileOnDisk(safeName);
      if (matched) existing.push(u);
      else missing.push(u);
    }
    res.json({ ok: true, existing, missing });
  });

  // Upload a single raw binary asset (photo or document) to avoid large JSON payload limits
  app.post(
    '/api/upload-asset',
    express.raw({ type: '*/*', limit: '45mb' }),
    async (req, res) => {
      if (process.env.NODE_ENV === 'production') {
        res.status(403).json({ ok: false, error: 'Asset upload is only enabled in development' });
        return;
      }
      try {
        const body = req.body;
        if (!Buffer.isBuffer(body) || body.length === 0) {
          res.status(400).json({ ok: false, error: 'Empty asset payload' });
          return;
        }
        const mimeHeader = String(req.headers['content-type'] || 'application/octet-stream')
          .split(';')[0]
          .trim();
        const hint = typeof req.query.hint === 'string' ? req.query.hint : undefined;
        const url = await saveAssetBuffer(body, mimeHeader, hint);
        res.json({ ok: true, url });
      } catch (err) {
        console.error('Failed to upload portfolio asset:', err);
        res.status(500).json({ ok: false, error: 'Failed to save portfolio asset' });
      }
    }
  );

  app.post('/api/publish-snapshot', express.json({ limit: '30mb' }), async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ ok: false, error: 'Snapshot sync is only enabled in development' });
      return;
    }
    try {
      const payload = req.body as Record<string, unknown>;
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.works)) {
        res.status(400).json({ ok: false, error: 'Invalid portfolio payload' });
        return;
      }

      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
      fs.mkdirSync(ASSETS_DIR, { recursive: true });
      const externalized = await externalizePortfolioAssets(payload);
      const snapshotVersion = Date.now();
      delete externalized._hasUserEdits;
      externalized.snapshotVersion = snapshotVersion;

      const serialized = JSON.stringify(externalized, null, 2);
      fs.writeFileSync(SNAPSHOT_FILE, serialized, 'utf8');
      fs.writeFileSync(LIVE_SNAPSHOT_FILE, serialized, 'utf8');
      res.json({ ok: true, snapshotVersion });
    } catch (err) {
      console.error('Failed to save portfolio snapshot:', err);
      res.status(500).json({ ok: false, error: 'Failed to save portfolio snapshot' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.use((_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://127.0.0.1:${PORT}`);
  });
}

void startServer();
