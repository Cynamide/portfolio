// Light or dark. index.html sets the first value before the page paints; a visitor's own choice is remembered.
const KEY = 'theme';
const root = document.documentElement;
const listeners = new Set();
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export const getTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

const apply = theme => {
  if (theme === getTheme()) return;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0821' : '#26165c');
  listeners.forEach(listener => listener(theme));
};

export const toggleTheme = () => {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY, next); } catch { /* private browsing: the choice lasts for this visit */ }
  apply(next);
};

export const onThemeChange = listener => { listeners.add(listener); return () => listeners.delete(listener); };

// Follow the device until the visitor chooses for themselves.
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', event => { if (!saved()) apply(event.matches ? 'dark' : 'light'); });
