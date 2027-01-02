'use client';
const KEY = 'inkulator-theme';
export const isDark = () => document.documentElement.dataset.theme === 'dark';
export function flip() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch {}
}
/** Calls back now and whenever the page goes light or dark. */
export function onTheme(f: (dark: boolean) => void) {
  const eye = new MutationObserver(() => f(isDark()));
  eye.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  f(isDark());
  return () => eye.disconnect();
}
export const colors = (dark: boolean) => dark
  ? { ink: '#ededee', answer: '#7aa7ff', graphColors: { '#fff': '#161618', '#ffffff': '#161618', '#ced4da': '#3a3a3a', '#e9ecef': '#242427', '#495057': '#b5b5b5', '#1971c2': '#7aa7ff', '#1f2a44': '#ededed', '#2f9e44': '#69db7c', '#9c36b5': '#da8ff0', '#c2255c': '#faa2c1', '#e8590c': '#ffa94d' } }
  : { ink: '#1a1a1c', answer: '#2f5fe0', graphColors: {} };
