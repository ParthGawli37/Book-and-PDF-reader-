// Small choices that should survive a reload. Reading still works if the
// browser does not allow storage.

const KEY = 'book-reader:settings';
const DEFAULTS = { voice: '', rate: 1, zoom: 1 };

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch { /* private window or storage turned off */ }
}
