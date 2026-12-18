import { valid, wire } from './engine.js';

export const STORAGE_KEY = 'sozSirasi5';
const LEGACY_KEYS = ['sozSirasi4', 'sozSirasi31', 'sozSirasi3'];

export function createFreshState() {
  return {
    level: 0,
    time: 0,
    h: [],
    prior: [],
    share: false,
    bench: [],
    d: null,
    p: null
  };
}

export function loadState() {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY) ||
      LEGACY_KEYS.map(k => localStorage.getItem(k)).find(Boolean);
    if (!rawStr) return createFreshState();
    const parsed = JSON.parse(rawStr);
    if (valid(parsed)) return parsed;
  } catch {
    // Fall back to fresh state if storage is unavailable or corrupted
  }
  return createFreshState();
}

export function saveState(stateObj) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj));
    return true;
  } catch {
    return false;
  }
}

export function downloadJson(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function classifyBackup(parsed) {
  if (valid(parsed)) return { type: 'v5', data: parsed };
  if (
    parsed &&
    Array.isArray(parsed.h) &&
    parsed.h.length &&
    parsed.h.every(r => r && Number.isInteger(r.l) && wire(r.m) && typeof r.date === 'string')
  ) {
    return { type: 'v2', data: parsed.h };
  }
  throw new Error('Geçersiz yedek dosyası.');
}
