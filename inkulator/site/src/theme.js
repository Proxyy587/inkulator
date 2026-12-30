// Light or dark: follows the device until the visitor chooses. The boards sit in frames and hear about changes through storage.
const KEY = 'inkulator-theme', device = matchMedia('(prefers-color-scheme: dark)'), chosen = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, subs = new Set();
export const dark = () => (chosen() ?? (device.matches ? 'dark' : 'light')) === 'dark';
const apply = () => { document.documentElement.dataset.theme = dark() ? 'dark' : 'light'; for (const f of subs) f(dark()); };
export const onTheme = f => { subs.add(f); f(dark()); };
export const flip = () => { try { localStorage.setItem(KEY, dark() ? 'light' : 'dark'); } catch {} apply(); };
export const colors = d => d ? { ink: '#ededed', answer: '#7aa7ff', graphColors: { '#fff': '#111111', '#ffffff': '#111111', '#ced4da': '#3a3a3a', '#e9ecef': '#242424', '#495057': '#b5b5b5', '#1971c2': '#7aa7ff', '#1f2a44': '#ededed', '#2f9e44': '#69db7c', '#9c36b5': '#da8ff0', '#c2255c': '#faa2c1', '#e8590c': '#ffa94d' } } : { ink: '#1e1e1e', answer: '#2f5fe0', graphColors: {} };
device.addEventListener('change', apply); addEventListener('storage', e => { if (e.key === KEY) apply(); }); apply();
