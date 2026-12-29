// The books on the shelf and the place reached in each. They are held in
// memory, and also saved on the device if the reader has asked for that.

import { INCLUDED } from './included-books.js';
import { database, isKeeping } from './storage.js';

const shelf = new Map(); // id → book
const files = new Map(); // id → { name, data }, for books opened in this visit

const done = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function change(work) {
  if (!isKeeping()) return;
  const action = (await database()).transaction(['books', 'files'], 'readwrite');
  const finished = new Promise((resolve, reject) => {
    action.oncomplete = resolve;
    action.onabort = action.onerror = () => reject(action.error);
  });
  work(action.objectStore('books'), action.objectStore('files'));
  await finished;
}

// The same file is the same book, whatever it is called.
async function idFor(data) {
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest).slice(0, 16)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Brings back what was kept from earlier visits.
export async function loadShelf() {
  if (!isKeeping()) return;
  const saved = await done((await database()).transaction('books').objectStore('books').getAll());
  for (const book of saved) if (!shelf.has(book.id)) shelf.set(book.id, book);
}

export const listBooks = () => [...shelf.values()].sort((a, b) => b.openedAt - a.openedAt);

export async function getFile(id) {
  const file = files.get(id)
    ?? (isKeeping() ? await done((await database()).transaction('files').objectStore('files').get(id)) : null);
  return file && new File([file.data], file.name);
}

// Puts a book on the shelf, or brings one already there to the front.
export async function addBook(file, { title, pageCount, included }) {
  const data = await file.arrayBuffer();
  const id = await idFor(data);
  const known = shelf.get(id);
  const book = { page: 1, index: 0, ...known, id, title, pageCount, openedAt: Date.now() };
  book.included = included ?? INCLUDED.find((entry) => entry.bookId === id)?.id;
  shelf.set(id, book);
  files.set(id, { name: file.name, data });
  await change((books, saved) => {
    books.put(book);
    if (!known) saved.put(files.get(id), id);
  }).catch((error) => console.warn('This book could not be saved on the device.', error));
  return book;
}

export async function savePlace(id, page, index) {
  const book = shelf.get(id);
  if (!book) return;
  Object.assign(book, { page, index });
  await change((books) => books.put(book));
}

export async function removeBook(id) {
  shelf.delete(id);
  files.delete(id);
  await change((books, saved) => {
    books.delete(id);
    saved.delete(id);
  });
}

// Called when the reader asks for the library to be kept.
export async function saveEverything() {
  await change((books, saved) => {
    for (const book of shelf.values()) books.put(book);
    for (const [id, file] of files) saved.put(file, id);
  });
}

// Called before saved books are cleared, so this visit can carry on.
export async function bringIntoMemory() {
  for (const id of shelf.keys()) {
    if (files.has(id)) continue;
    const file = await done((await database()).transaction('files').objectStore('files').get(id));
    if (file) files.set(id, file);
    else shelf.delete(id);
  }
}
