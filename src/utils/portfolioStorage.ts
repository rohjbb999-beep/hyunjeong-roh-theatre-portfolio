import { PortfolioData } from '../types/portfolio';
import { optimizeDataUrlIfLargeImage } from './imageOptimize';
import { portfolioBase } from './portfolioRoutes';

const DB_NAME = 'hyunjeong_roh_portfolio_db';
const DB_VERSION = 1;
const STORE_NAME = 'portfolio';
const RECORD_KEY = 'main';
export const LEGACY_LOCAL_STORAGE_KEY = 'hyunjeong_roh_portfolio_v4';

function openPortfolioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadSavedPortfolio(): Promise<Partial<PortfolioData> | null> {
  try {
    const db = await openPortfolioDb();
    const record = await new Promise<Partial<PortfolioData> | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result as Partial<PortfolioData> | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record) return record;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const legacy = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (legacy) {
      return JSON.parse(legacy) as Partial<PortfolioData>;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function loadPublishedSnapshot(): Promise<Partial<PortfolioData> | null> {
  try {
    const snapshotUrl = new URL('portfolio-snapshot.json', portfolioBase);
    snapshotUrl.searchParams.set('t', Date.now().toString());
    const res = await fetch(snapshotUrl, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const json = JSON.parse(await res.text(), (_key, value) =>
      typeof value === 'string' && value.startsWith('./portfolio-assets/')
        ? new URL(value, portfolioBase).href
        : value
    ) as Partial<PortfolioData>;
    if (!json || typeof json !== 'object' || !Array.isArray(json.works)) return null;
    return json;
  } catch {
    return null;
  }
}

const uploadedAssetCache = new Map<string, string>();
let syncQueue: Promise<unknown> = Promise.resolve();

export async function checkServerAssetsMissing(urls: string[]): Promise<string[]> {
  const unique = Array.from(new Set(urls.filter((u) => u && u.startsWith('/portfolio-assets/'))));
  if (unique.length === 0) return [];
  try {
    const res = await fetch('/api/check-assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: unique })
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { ok?: boolean; missing?: string[] };
    return Array.isArray(json.missing) ? json.missing : [];
  } catch {
    return [];
  }
}

export function collectAllPortfolioAssetUrls(data: Partial<PortfolioData> | null): string[] {
  if (!data) return [];
  const urls: string[] = [];
  if (typeof data.portraitUrl === 'string') urls.push(data.portraitUrl);
  if (typeof data.resumePdfUrl === 'string') urls.push(data.resumePdfUrl);
  if (Array.isArray(data.slideshowImages)) {
    for (const s of data.slideshowImages) {
      if (typeof s === 'string') urls.push(s);
    }
  }
  if (Array.isArray(data.works)) {
    for (const w of data.works) {
      if (typeof w.imageUrl === 'string') urls.push(w.imageUrl);
      if (Array.isArray(w.galleryImages)) {
        for (const g of w.galleryImages) {
          if (typeof g === 'string') urls.push(g);
        }
      }
      if (Array.isArray(w.attachments)) {
        for (const att of w.attachments) {
          if (typeof att.url === 'string') urls.push(att.url);
        }
      }
    }
  }
  return Array.from(new Set(urls.filter((u) => u.startsWith('/portfolio-assets/'))));
}

async function uploadDataUrlAsset(value: string | undefined, hint: string): Promise<string | undefined> {
  if (!value || !value.startsWith('data:')) return value;
  const cached = uploadedAssetCache.get(value);
  if (cached) return cached;

  const preparedValue = await optimizeDataUrlIfLargeImage(value);
  const match = preparedValue.match(/^data:([^;]+);base64,/i);
  const mime = match ? match[1] : 'application/octet-stream';
  const blobRes = await fetch(preparedValue);
  const blob = await blobRes.blob();

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const uploadRes = await fetch(`/api/upload-asset?hint=${encodeURIComponent(hint)}`, {
        method: 'POST',
        headers: { 'Content-Type': mime },
        body: blob
      });
      if (!uploadRes.ok) {
        lastError = new Error(`Asset upload failed (${uploadRes.status})`);
        continue;
      }
      const result = (await uploadRes.json()) as { ok?: boolean; url?: string };
      if (!result.ok || !result.url) {
        lastError = new Error('Asset upload returned invalid response');
        continue;
      }
      uploadedAssetCache.set(value, result.url);
      return result.url;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Asset upload failed');
    }
  }
  throw lastError || new Error('Asset upload failed');
}

async function runBatch<T>(tasks: (() => Promise<T>)[], concurrency = 2): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let cursor = 0;
  async function worker() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      results[idx] = await tasks[idx]();
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export interface SyncSnapshotResult {
  ok: boolean;
  snapshotVersion?: number;
  failedAssets?: string[];
  missingAssets?: string[];
}

async function performSyncPortfolioSnapshotToServer(
  data: PortfolioData
): Promise<SyncSnapshotResult> {
  try {
    // Invalidate any cached URLs that no longer exist on the server disk
    if (uploadedAssetCache.size > 0) {
      const missingCached = await checkServerAssetsMissing(Array.from(uploadedAssetCache.values()));
      if (missingCached.length > 0) {
        const missingSet = new Set(missingCached);
        for (const [k, v] of uploadedAssetCache.entries()) {
          if (missingSet.has(v)) uploadedAssetCache.delete(k);
        }
      }
    }

    const failedAssets: string[] = [];
    const uploadTasks: (() => Promise<void>)[] = [];

    let portraitUrl = data.portraitUrl;
    uploadTasks.push(async () => {
      try {
        portraitUrl = (await uploadDataUrlAsset(data.portraitUrl, 'portrait')) || '';
      } catch {
        failedAssets.push('Bio Portrait');
      }
    });

    let resumePdfUrl = data.resumePdfUrl;
    uploadTasks.push(async () => {
      try {
        resumePdfUrl = await uploadDataUrlAsset(data.resumePdfUrl, data.resumePdfName || 'resume');
      } catch {
        failedAssets.push(data.resumePdfName || 'Resume PDF');
      }
    });

    const slideshowImages: string[] = [...data.slideshowImages];
    data.slideshowImages.forEach((slideSrc, i) => {
      uploadTasks.push(async () => {
        try {
          const nextUrl = await uploadDataUrlAsset(slideSrc, `slide-${i + 1}`);
          slideshowImages[i] = nextUrl || '';
        } catch {
          failedAssets.push(`Slide ${i + 1}`);
        }
      });
    });

    const works = data.works.map((work) => ({
      ...work,
      galleryImages: [...(work.galleryImages || [])],
      attachments: (work.attachments || []).map((att) => ({ ...att }))
    }));

    works.forEach((work, wIdx) => {
      const titleHint = work.title?.trim() || `work-${wIdx + 1}`;
      uploadTasks.push(async () => {
        try {
          work.imageUrl = await uploadDataUrlAsset(work.imageUrl, `${titleHint}-cover`);
        } catch {
          failedAssets.push(`${titleHint} cover`);
        }
      });

      work.galleryImages.forEach((imgSrc, gIdx) => {
        uploadTasks.push(async () => {
          try {
            const uploaded = await uploadDataUrlAsset(imgSrc, `${titleHint}-photo-${gIdx + 1}`);
            if (uploaded) work.galleryImages[gIdx] = uploaded;
          } catch {
            failedAssets.push(`${titleHint} photo ${gIdx + 1}`);
          }
        });
      });

      work.attachments.forEach((att, aIdx) => {
        uploadTasks.push(async () => {
          try {
            const attUrl =
              (await uploadDataUrlAsset(att.url, att.name || `${titleHint}-doc-${aIdx + 1}`)) ||
              att.url;
            work.attachments[aIdx] = { ...att, url: attUrl };
          } catch {
            failedAssets.push(att.name || `${titleHint} doc ${aIdx + 1}`);
          }
        });
      });
    });

    await runBatch(uploadTasks, 2);

    const lightweightPayload: PortfolioData = {
      ...data,
      portraitUrl: portraitUrl?.startsWith('data:') ? '' : portraitUrl || '',
      resumePdfUrl: resumePdfUrl?.startsWith('data:') ? undefined : resumePdfUrl,
      slideshowImages: slideshowImages.filter((s) => Boolean(s && s.trim() && !s.startsWith('data:'))),
      works: works.map((w) => ({
        ...w,
        imageUrl: w.imageUrl?.startsWith('data:') ? undefined : w.imageUrl,
        galleryImages: (w.galleryImages || []).filter((g) => !g.startsWith('data:')),
        attachments: (w.attachments || []).filter((a) => !a.url.startsWith('data:'))
      }))
    };

    const res = await fetch('/api/publish-snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lightweightPayload)
    });
    if (!res.ok) return { ok: false, failedAssets };
    const publishJson = (await res.json()) as { ok: boolean; snapshotVersion?: number };

    const missingAssets = await checkServerAssetsMissing(
      collectAllPortfolioAssetUrls(lightweightPayload)
    );
    return {
      ...publishJson,
      failedAssets,
      missingAssets
    };
  } catch {
    return { ok: false };
  }
}

export function syncPortfolioSnapshotToServer(data: PortfolioData): Promise<SyncSnapshotResult> {
  const next = syncQueue.then(
    () => performSyncPortfolioSnapshotToServer(data),
    () => performSyncPortfolioSnapshotToServer(data)
  );
  syncQueue = next;
  return next;
}

export async function savePortfolioToStorage(data: PortfolioData): Promise<void> {
  try {
    const db = await openPortfolioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, RECORD_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LEGACY_LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }
}

export async function clearSavedPortfolio(): Promise<void> {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openPortfolioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(RECORD_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
