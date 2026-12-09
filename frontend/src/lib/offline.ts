/**
 * "Prepare this computer for offline": download Python, the C/C++ compiler and every app
 * file into the browser's cache now, so the lab can run programs later without internet.
 * Uses the same caches as the service worker (public/sw.js).
 */
const BASE = import.meta.env.BASE_URL;
const RUNTIME_CACHE = "kalam-runtime-v1";
const APP_CACHE = `kalam-app-${__BUILD_ID__}`;

interface FileInfo {
  url: string;
  bytes: number;
  cache: string;
}

export function offlineSupported(): boolean {
  return typeof caches !== "undefined" && "serviceWorker" in navigator;
}

async function fileList(): Promise<FileInfo[]> {
  const runtime: { path: string; bytes: number }[] = await fetch(`${BASE}runtime-files.json`, { cache: "no-store" }).then((r) => r.json());
  let app: string[] = [];
  try {
    app = await fetch(`${BASE}precache-manifest.json`, { cache: "no-store" }).then((r) => r.json());
  } catch {
    /* dev server: no manifest */
  }
  return [
    ...runtime.map((f) => ({ url: new URL(BASE + f.path, location.origin).href, bytes: f.bytes, cache: RUNTIME_CACHE })),
    ...app.map((f) => ({ url: new URL(f, new URL(BASE, location.origin)).href, bytes: 50_000, cache: APP_CACHE })),
  ];
}

/** True when every runtime file is already saved on this device. */
export async function isReadyOffline(): Promise<boolean> {
  if (!offlineSupported()) return false;
  try {
    const files = (await fileList()).filter((f) => f.cache === RUNTIME_CACHE);
    const cache = await caches.open(RUNTIME_CACHE);
    for (const f of files) if (!(await cache.match(f.url, { ignoreSearch: true }))) return false;
    return files.length > 0;
  } catch {
    return false;
  }
}

/** Download everything that's missing. onProgress gets bytes done / total. */
export async function prepareOffline(onProgress: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  const files = await fileList();
  const total = files.reduce((n, f) => n + f.bytes, 0);
  let done = 0;
  onProgress(0, total);
  for (const f of files) {
    const cache = await caches.open(f.cache);
    if (await cache.match(f.url, { ignoreSearch: true })) {
      done += f.bytes;
      onProgress(done, total);
      continue;
    }
    const res = await fetch(f.url, { signal });
    if (!res.ok || !res.body) throw new Error(`${f.url}: ${res.status}`);
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done: end, value } = await reader.read();
      if (end) break;
      chunks.push(value);
      got += value.length;
      onProgress(done + Math.min(got, f.bytes), total);
    }
    await cache.put(f.url, new Response(new Blob(chunks as BlobPart[]), { status: 200, headers: res.headers }));
    done += f.bytes;
    onProgress(done, total);
  }
}
