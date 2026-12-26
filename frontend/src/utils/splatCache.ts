/**
 * 基于浏览器 Cache API + IndexedDB 双级降级的 3D 资产强缓存模块（文档第 5 章）
 * - HTTPS / localhost 环境优先使用 Cache API
 * - 局域网 HTTP 手机真机预览自动降级到 IndexedDB，保证零重复流量下载
 */

const CACHE_NAME = 'cafeatlas-splat-assets-v1';
const IDB_NAME = 'cafeatlas_splat_cache_db';
const IDB_STORE = 'splat_files';

export interface CachedSplatResult {
  buffer: ArrayBuffer;
  fromCache: boolean;
  sizeKb: number;
  elapsedMs: number;
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readFromIdb(key: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openIdb();
    return await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        const result = req.result;
        resolve(result instanceof ArrayBuffer ? result : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeToIdb(key: string, buffer: ArrayBuffer): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(buffer.slice(0), key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // 静默跳过隐私模式或存储配额不足错误
  }
}

async function hashCacheKey(url: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(url);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `splat_${hex}`;
  }
  return `splat_${encodeURIComponent(url)}`;
}

export async function fetchSplatWithCache(
  url: string,
  onProgress?: (percent: number) => void
): Promise<CachedSplatResult> {
  const start = performance.now();
  const key = await hashCacheKey(url);

  // 1. 优先命中 Cache API（安全上下文下零重复 CDN 流量）
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(CACHE_NAME);
      const matched = await cache.match(url);
      if (matched) {
        const buffer = await matched.arrayBuffer();
        onProgress?.(100);
        return {
          buffer,
          fromCache: true,
          sizeKb: Math.round(buffer.byteLength / 1024),
          elapsedMs: Math.round(performance.now() - start),
        };
      }
    } catch {
      // fallback to IndexedDB
    }
  }

  // 2. 尝试命中 IndexedDB 缓存
  const cachedIdb = await readFromIdb(key);
  if (cachedIdb) {
    onProgress?.(100);
    return {
      buffer: cachedIdb,
      fromCache: true,
      sizeKb: Math.round(cachedIdb.byteLength / 1024),
      elapsedMs: Math.round(performance.now() - start),
    };
  }

  // 3. 发起网络流式下载并回报进度
  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) {
    throw new Error(`3D 资产下载失败 (${response.status})`);
  }

  const totalBytes = Number(response.headers.get('content-length') || 0);
  let buffer: ArrayBuffer;

  if (response.body && totalBytes > 0) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        onProgress?.(Math.min(99, Math.round((received / totalBytes) * 100)));
      }
    }

    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
  }

  onProgress?.(100);

  // 4. 回写本地强缓存
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(CACHE_NAME);
      await cache.put(
        url,
        new Response(buffer.slice(0), {
          headers: {
            'Content-Type': 'application/octet-stream',
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        })
      );
    } catch {
      await writeToIdb(key, buffer);
    }
  } else {
    await writeToIdb(key, buffer);
  }

  return {
    buffer,
    fromCache: false,
    sizeKb: Math.round(buffer.byteLength / 1024),
    elapsedMs: Math.round(performance.now() - start),
  };
}

export async function clearSplatCache(): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await window.caches.delete(CACHE_NAME);
    } catch {
      // ignore
    }
  }
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}
