// Wakes up the parts of a page that react to clicks.
import { createElement } from 'react'; import { hydrateRoot } from 'react-dom/client'; import * as islands from '../ui/islands.tsx'; import { flip } from './theme.js';
window.flipTheme = flip;
for (const el of document.querySelectorAll('[data-live]')) hydrateRoot(el, createElement(islands[el.dataset.live], JSON.parse(el.dataset.props)), { identifierPrefix: el.dataset.id });
