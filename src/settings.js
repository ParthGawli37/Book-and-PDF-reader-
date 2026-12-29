// Voice, speed and text size. Remembered between visits only if the reader
// keeps their library on the device.

import { isKeeping } from './storage.js';

const KEY = 'book-reader:settings';
const DEFAULTS = { voice: '', rate: 1, zoom: 1, offered: false };

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...(isKeeping() ? JSON.parse(localStorage.getItem(KEY)) : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings) {
  if (!isKeeping()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch { /* storage is full or turned off */ }
}
