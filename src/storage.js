// Nothing is written to the device unless the reader turns on "Keep my library
// on this device". Until then books, places, settings and the voice are only
// held in memory, so they are gone the moment the page closes, even in a crash.

const KEY = 'book-reader:keep';
const DATABASE = 'book-reader';
const DOWNLOADS = 'book-reader-voice';

let keeping = false;
try {
  keeping = localStorage.getItem(KEY) === 'yes';
} catch { /* storage is turned off, so nothing can be kept */ }

export const isKeeping = () => keeping;

// The installed app deletes the whole browser profile when it closes, unless it
// is told here that something in it should stay.
async function tellInstalledApp(method) {
  if (!new URLSearchParams(location.search).has('installed')) return;
  const answer = await fetch('keep', { method });
  if (!answer.ok) throw new Error('The installed app did not answer');
}

export async function startKeeping() {
  await tellInstalledApp('PUT');
  localStorage.setItem(KEY, 'yes');
  keeping = true;
  navigator.storage?.persist?.();
}

// Removes everything the app has ever saved here.
export async function stopKeeping() {
  keeping = false;
  for (const key of Object.keys(localStorage)) if (key.startsWith('book-reader')) localStorage.removeItem(key);
  await globalThis.caches?.delete(DOWNLOADS);
  if (opening) (await opening.catch(() => null))?.close();
  opening = null;
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE);
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
  });
  await tellInstalledApp('DELETE');
}

export const downloads = async () => (keeping ? globalThis.caches?.open(DOWNLOADS).catch(() => null) : null);

let opening = null;
export function database() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('books', { keyPath: 'id' });
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => {
      // Lets another open tab clear everything.
      request.result.onversionchange = () => { request.result.close(); opening = null; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  opening.catch(() => { opening = null; });
  return opening;
}

// Fetches a large file, checks it, and keeps it only if the reader keeps their
// library on this device.
export async function fetchOnce(url, { onProgress, bytes, sha256 } = {}) {
  const store = await downloads();
  const saved = await store?.match(url);
  if (saved) return new Uint8Array(await saved.arrayBuffer());
  const file = await download(url, onProgress, bytes);
  if (sha256 && (await hash(file)) !== sha256) throw new Error('The download was damaged');
  await store?.put(url, new Response(file)).catch(() => {});
  return file;
}

export const isSaved = async (url) => Boolean(await (await downloads())?.match(url));

async function hash(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// "no-store" stops the browser putting a copy in its disk cache. Knowing the
// size beforehand means a large file is only held once.
export async function download(url, onProgress, bytes) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  let file = new Uint8Array(bytes ?? 1 << 20);
  let received = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (received + value.length > file.length) {
      const larger = new Uint8Array(Math.max(file.length * 2, received + value.length));
      larger.set(file.subarray(0, received));
      file = larger;
    }
    file.set(value, received);
    received += value.length;
    onProgress?.(Math.min(1, received / (bytes ?? received)));
  }
  return received === file.length ? file : file.slice(0, received);
}
