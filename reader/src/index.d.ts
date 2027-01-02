export type Point = [number, number] | [number, number, ...number[]] | { x: number; y: number };
export type Stroke = Point[] | { id?: string | number; points: Point[] };
export interface Guess { label: string; confidence: number }
export interface ReadSymbol extends Guess {
  alternatives: Guess[];
  /** Same shape on paper, different meaning, e.g. "0" and "o". */
  lookalikes: string[];
  box: { x: number; y: number; w: number; h: number };
  /** Positions of its strokes in the list you passed in. */
  strokes: number[];
  /** Your stroke ids, or positions if you gave none. */
  ids: (string | number)[];
}
export type Samples = Record<string, [number, number][][][]>;
export interface Reader {
  labels: string[];
  classify(strokes: Stroke[]): Guess[];
  /** Single symbols, without looking at the whole line. */
  read(strokes: Stroke[]): ReadSymbol[];
  /** Reads whole maths and settles doubtful symbols by what makes sense together. Best for most uses. */
  understand(strokes: Stroke[], options?: { /** What a person said some ink is: stroke ids joined by commas, in order, to a label. These are never read differently. */ pins?: Map<string, string> }): { symbols: ReadSymbol[]; lines: Line[]; tilt: number; cost: number; strokes: Point[][]; level(p: Point): Point; back(p: Point): Point };
  // Writing at an angle is turned level before it is read. `tilt` is that angle in degrees, boxes and `strokes` are level, and back() gives the place on the page.
  teach(label: string, strokes: Stroke[]): void;
  forget(label?: string): void;
  exportSamples(): Samples;
  importSamples(samples: Samples): Reader;
}
export function createReader(options?: { model?: unknown; samples?: Samples; minDot?: number }): Reader;
export function fromExcalidraw(elements: readonly any[]): { id: string; points: [number, number][] }[];
export const LOOKALIKES: Record<string, string[]>;

export type Tree =
  | { type: 'row'; items: Tree[] } | { type: 'number'; value: string } | { type: 'symbol'; label: string; unclosed?: boolean } | { type: 'function'; name: string }
  | { type: 'frac'; top: Tree; bottom: Tree } | { type: 'root'; index: Tree | null; inside: Tree }
  | { type: 'big'; name: 'lim' | '∫' | '∑' | '∏'; below: Tree | null; above: Tree | null } | { type: 'prime'; base: Tree; count: number }
  | { type: 'matrix'; open: '[' | '(' | '|'; close: ']' | ')' | '|'; rows: Tree[][] }
  | { type: 'group'; open: string; close: string; inside: Tree } | { type: 'power'; base: Tree; sup: Tree | null; sub: Tree | null };
export interface Line { tree: Tree; latex: string; text: string; box: { x: number; y: number; w: number; h: number } }
/** One entry per written line, top to bottom. */
export function arrange(symbols: ReadSymbol[]): Line[];
export function toLatex(tree: Tree): string;
export function toText(tree: Tree): string;
/** With the symbols that were read, every symbol in the result carries data-i, its place in that list. */
export function toMathML(tree: Tree, symbols?: ReadSymbol[]): string;
/** What each symbol turned out to be once the maths was understood, e.g. a leaning x that looked like "+". */
export function finalLabels(tree: Tree): { ids: (string | number)[]; label: string }[];

export interface Answer {
  tree: Tree; latex: string; text: string; mathml: string;
  /** Rounded decimal, given only when the exact answer is not a whole number. */
  approx?: string;
  /** True when no exact answer was found and this one is rounded. */
  about?: boolean;
}
export interface Solved {
  kind: 'value' | 'solutions' | 'range' | 'check' | 'always' | 'none' | 'function' | 'unsolved';
  answers: Answer[];
  /** Plain words for the reader, e.g. why there is no answer. */
  note?: string;
  /** For kind 'check', such as 8 / 2 = 4: is it right? */
  right?: boolean;
}
/** One entry per line, null when a line asks nothing. Lines can use what the lines above say, like a = 3 or f(x) = x². */
export function solve(lines: Line[], options?: { degrees?: boolean }): (Solved | null)[];

export type Ink = [number, number][][];
export interface Written { strokes: Ink; box: { x: number; y: number; w: number; h: number } }
export interface Writer {
  /** Remembers how this person writes, from the symbols understand() was sure about. Returns how many were new. */
  learn(symbols: ReadSymbol[], strokes: Stroke[]): number;
  /** Pen strokes for any tree. x is the left edge, y the writing line, size the height of a digit. Null if a symbol has no known shape. */
  draw(tree: Tree, options?: { x?: number; y?: number; size?: number; seed?: number; /** 0 writes evenly (default), 1 as loosely as people do. */ loose?: number; /** Draw all symbols, or these, with clean starter shapes. */ plain?: true | Set<string> | null }): Ink | null;
  /** Writes answers beside or below their lines. One entry per line, null when there is no answer or no room. */
  answers(page: { symbols: ReadSymbol[]; lines: Line[] }, solved: (Solved | null)[], board?: { width?: number; height?: number; left?: number; view?: { x: number; y: number; w: number; h: number }; avoid?: { x: number; y: number; w: number; h: number }[] }): (Written | null)[];
  readonly known: string[];
  exportSamples(): Samples;
  importSamples(samples: Samples): Writer;
  forget(): void;
}
export function createWriter(options?: { samples?: Samples; /** How clearly strokes show a symbol, 0 to 1, or null if unknown. Unclear samples are not used. */ judge?: ((label: string, strokes: [number, number][][]) => number | null) | null }): Writer;

/** One graphable line. Treat it as a sealed parcel from curves() to sketch(). */
export interface Shape { v?: string; wave?: boolean; side?: '<' | '>' | '≤' | '≥' | null; loose?: boolean; f?: unknown; F?: unknown }
export interface View { x0: number; x1: number; y0: number; y1: number }
export interface KeyPoint { x: number; y: number; px: number; py: number; kind: 'crossing' | 'highest' | 'lowest' | 'meeting'; of: number[] }
export interface Sketch {
  view: View;
  box: { x: number; y: number; w: number; h: number };
  axes: Ink; grid: Ink;
  /** strokes is null without a writer: then draw text yourself. */
  ticks: { text: string; x: number; y: number; side: 'left' | 'below'; strokes: Ink | null }[];
  curves: ({ line: number; strokes: Ink; dashed: boolean; shade: Ink } | null)[];
  points: KeyPoint[];
}
/** What each line looks like as a curve, or null when it is not a graph. */
export function curves(lines: Line[], options?: { degrees?: boolean }): (Shape | null)[];
/** Pen strokes for a whole graph. Pass view to zoom or move; leave it out for the best one. */
export function sketch(shapes: (Shape | null)[], options?: { x?: number; y?: number; w?: number; h?: number; view?: View; degrees?: boolean; writer?: Writer; size?: number }): Sketch;
export function bestView(shapes: (Shape | null)[], options?: { aspect?: number; degrees?: boolean }): View;
/** The key points in plain words. */
export function describe(shapes: (Shape | null)[], points: KeyPoint[]): { lines: (string | null)[]; meeting: string | null };
/** An empty place on the board, or null when it is full. */
export function findRoom(taken: { x: number; y: number; w: number; h: number }[], options: { width: number; height: number; w?: number; h?: number; near?: { x: number; y: number } }): { x: number; y: number; w: number; h: number } | null;
