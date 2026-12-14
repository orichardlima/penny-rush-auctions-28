// Preferências visuais opcionais, desligadas por padrão e salvas só no aparelho.
export type A11yPrefKey = 'largeText' | 'highContrast' | 'reduceMotion' | 'summaryShortcut';
export type A11yPrefs = Record<A11yPrefKey, boolean>;

const STORAGE_KEY = 'a11y-preferences';
export const defaultPrefs: A11yPrefs = { largeText: false, highContrast: false, reduceMotion: false, summaryShortcut: false };

const classes: Partial<Record<A11yPrefKey, string>> = {
  largeText: 'a11y-large-text',
  highContrast: 'a11y-high-contrast',
  reduceMotion: 'a11y-reduce-motion',
};

export function loadPrefs(): A11yPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : { ...defaultPrefs };
  } catch { return { ...defaultPrefs }; }
}

export function savePrefs(prefs: A11yPrefs) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  applyPrefs(prefs);
  window.dispatchEvent(new CustomEvent('a11y-prefs-change', { detail: prefs }));
}

export function applyPrefs(prefs: A11yPrefs) {
  const root = document.documentElement;
  (Object.keys(classes) as A11yPrefKey[]).forEach((k) => root.classList.toggle(classes[k]!, !!prefs[k]));
}
