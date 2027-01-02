// Small helpers for building the plug-in's own buttons and boxes.
/** A light spring: quick to start, a hair past the end, then still. */
const CURVE = 'linear(0,.061,.197,.36,.52,.661,.775,.863,.926,.969,.996,1.011,1.018,1.02,1.019,1.016,1.013,1.01,1.007,1.005,1.003,1.002,1.001,1,1)';
export const SPRING = globalThis.CSS?.supports?.('transition-timing-function', CURVE) ? CURVE : 'cubic-bezier(.3,1.2,.5,1)';      // older browsers do not know linear()
/** Adds rules to the page (or shadow root) once. Works on sites that forbid <style> tags. */
const sheets = new Map();
export function addStyle(node, css) {
  const root = node.getRootNode(); if (!sheets.has(css)) { const s = new CSSStyleSheet(); s.replaceSync(css); sheets.set(css, s); }
  const s = sheets.get(css); if (root.adoptedStyleSheets && !root.adoptedStyleSheets.includes(s)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, s];
}
/** Some sites forbid innerHTML. Then the plain words are shown instead. */
export function setHTML(node, html, plain = '') { try { node.innerHTML = html; } catch { node.textContent = plain; } }
export const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/** An SVG made of simple tags, built without innerHTML. */
export function drawing(svg) {
  const NS = 'http://www.w3.org/2000/svg', all = [...svg.matchAll(/<(svg|rect|circle|polyline|path)\b([^>]*?)\/?>/g)].map(([, tag, rest]) => { const e = document.createElementNS(NS, tag); for (const [, k, v] of rest.matchAll(/([\w-]+)="([^"]*)"/g)) if (k !== 'xmlns') e.setAttribute(k, v); return e; });
  all[0].append(...all.slice(1)); return all[0];
}
export function button(label, icon, act) { const b = make('button'); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); if (icon) b.append(drawing(`<svg viewBox="0 0 24 24" aria-hidden="true">${icon}`)); b.onclick = act; return b; }
/** The board must not react to clicks and typing in the plug-in's own boxes. */
export const keepIn = node => { for (const t of ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'wheel', 'keydown', 'keyup', 'paste', 'copy', 'dblclick', 'contextmenu']) node.addEventListener(t, e => e.stopPropagation(), { passive: t === 'touchstart' || t === 'wheel' }); };

/** Gives ink that floats over the board the board's own colours. Older Excalidraw turns its canvas dark with a filter; newer ones paint it dark, so the ink needs that filter itself. */
export function dress(node, canvas) { const f = canvas ? getComputedStyle(canvas).filter : 'none', own = !f || f === 'none'; node.style.filter = own ? '' : f; node.classList.toggle('own', own); }
