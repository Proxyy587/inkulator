import type { Maths, MathsOptions } from 'math-ink-board';
export type { Maths, MathsLine, MathsOptions, MathsState } from 'math-ink-board';
export { mountPanel } from 'math-ink-board';
export { blocks } from 'math-ink-board';
/** Pass the object Excalidraw gives to its excalidrawAPI prop. color defaults to '#1971c2'. */
export function attachMaths(excalidrawAPI: any, options?: MathsOptions & { color?: string }): Maths;
/** Was this element made by the plug-in? */
export function isOurs(element: any): boolean;
export function isInk(element: any): boolean;
