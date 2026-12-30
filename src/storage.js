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

// Fetches a file without letting the browser put a copy in its disk cache.
export async function download(url, onProgress, bytes) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const parts = [];
  let received = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.length;
    onProgress?.(Math.min(1, received / (bytes ?? received)));
  }
  const whole = new Uint8Array(received);
  let at = 0;
  for (const part of parts) { whole.set(part, at); at += part.length; }
  return whole;
}
