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
  ? { ink: '#eef1fb', answer: '#86aaff', graphColors: { '#fff': '#151a2a', '#ffffff': '#151a2a', '#ced4da': '#39425e', '#e9ecef': '#242b41', '#495057': '#a3acc8', '#1971c2': '#86aaff', '#1f2a44': '#ededed', '#2f9e44': '#69db7c', '#9c36b5': '#da8ff0', '#c2255c': '#faa2c1', '#e8590c': '#ffa94d' } }
  : { ink: '#10142a', answer: '#2f5fe0', graphColors: { '#fff': '#eff2f9', '#ffffff': '#eff2f9', '#1971c2': '#2f5fe0', '#e9ecef': '#dde3f0' } };
