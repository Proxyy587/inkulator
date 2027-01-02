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
  ? { ink: '#ededed', answer: '#6f9dff', graphColors: { '#fff': '#161616', '#ffffff': '#161616', '#ced4da': '#444444', '#e9ecef': '#262626', '#495057': '#a0a0a0', '#1971c2': '#6f9dff', '#1f2a44': '#ededed', '#2f9e44': '#69db7c', '#9c36b5': '#da8ff0', '#c2255c': '#faa2c1', '#e8590c': '#ffa94d' } }
  : { ink: '#1c1c1c', answer: '#2763ec', graphColors: { '#fff': '#fafafa', '#ffffff': '#fafafa', '#1971c2': '#2763ec', '#e9ecef': '#ebebeb' } };
