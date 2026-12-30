import type { Maths, MathsOptions } from 'math-ink-board';
export type { Maths, MathsLine, MathsOptions, MathsState } from 'math-ink-board';
export { mountPanel } from 'math-ink-board';
/** Pass the editor from tldraw's onMount. color is one of tldraw's colour names and defaults to 'blue'. */
export function attachMaths(editor: any, options?: MathsOptions & { color?: string }): Maths;
/** Was this shape made by the plug-in? */
export function isOurs(shape: any): boolean;
export function isInk(shape: any): boolean;
