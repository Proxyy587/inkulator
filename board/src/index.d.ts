export interface MathsLine {
  text: string; latex: string; mathml: string;
  /** The same maths where every symbol carries data-i, its place in symbols. For letting people fix one. */
  marked: string;
  /** False when a symbol was hard to read. */
  sure: boolean;
  kind: string | null;
  answers: { text: string; mathml: string; approx?: string }[];
  note?: string; right?: boolean; graph: boolean; shown: boolean;
  /** Ids of the strokes that make up this line. */
  ids: (string | number)[];
  symbols: { label: string; confidence: number; ids: (string | number)[] }[];
}
export interface MathsState {
  on: boolean; degrees: boolean; ask: boolean; pace: Pace;
  /** Answers and graphs that are ready and wait for a yes. Empty unless something shows them, as mountPanel does. */
  offers: Offer[];
  /** Short replies beside lines that have no answer to write, such as a check or a line that can’t be solved. */
  notes: { key: string; tone: 'yes' | 'no' | 'info'; text: string; words: string; of: string[]; near: { x: number; y: number }; box: Box }[];
  lines: MathsLine[];
  /** The line being written, when it could not be read well enough to solve. */
  unclear: MathsLine | null;
  /** Set while the person has ink selected. guesses is empty when it is too much for one symbol. */
  selection: { key: string; box: Box; guesses: string[] } | null;
  /** Which line has the newest ink, or -1. */
  latest: number;
  taught: string[]; hand: string[];
}
export type Pace = 'short' | 'normal' | 'long';
export interface Offer { key: string; kind: 'answer' | 'graph'; box: Box; /** Ids of the ink it belongs to. */ of: (string | number)[]; /** Where its line ends. */ near: { x: number; y: number }; strokes?: Point[][]; svg?: string }
export interface MathsOptions {
  /** With mountPanel: true (default) shows the answer faintly, false shows a Solve or Graph button. Nothing is written without a yes. The person's own choice in the menu wins. */
  ask?: boolean;
  /** How long to pause before an answer comes. It also follows the person's writing rhythm. Default 'normal'. */
  pace?: Pace;
  degrees?: boolean; on?: boolean; graphs?: boolean;
  /** Milliseconds to wait after the pen stops. Default 350. */
  delay?: number;
  /** Write answers stroke by stroke. Default: yes, unless the person prefers reduced motion. */
  animate?: boolean;
  /** Where learned handwriting is kept. Default localStorage; null keeps nothing. */
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** A panel floating over the board (inside a holder inside the board's element). Answers and graphs keep clear of it. */
  cover?: Element | null | (() => Element | null | undefined);
  onUpdate?: (state: MathsState) => void;
}
export interface Maths {
  readonly state: MathsState;
  setOn(on: boolean): void;
  setDegrees(degrees: boolean): void; setAsk(ask: boolean): void; setPace(pace: Pace): void;
  /** For showing suggestions yourself. mountPanel already does. Call show() once; without it answers are written straight away. */
  readonly offers: { show(): void; accept(key: string): boolean; dismiss(key: string): boolean; /** Takes a note away until the line changes. */ hush(key: string): boolean };
  /** Says what the selected ink is. False when nothing is selected. */
  teach(label: string): boolean;
  /** What else this ink could be, best first. ids are a symbol's ids. */
  guesses(ids: (string | number)[]): string[];
  /** Says what this ink is. It stays read that way, and the shape is remembered. */
  correct(ids: (string | number)[], label: string): boolean;
  forget(): void; refresh(): void; stop(): void;
  /** For building your own graph controls. mountPanel already has a full set. */
  readonly graphs: Graphs;
}
export interface GraphLook { view?: { x0: number; x1: number; y0: number; y1: number }; /** Values of letters like a and b in y = ax² + b. */ set?: Record<string, number> }
export interface Graphs {
  list(): ({ id: string; key: string; box: Box; free: string[] } & GraphLook)[];
  /** What the graph would look like. `along` gives y at x for each curve that is y = f(x). */
  draw(key: string, box: Box, look: GraphLook): { svg: string; wide: number; high: number; pic: any; along: (((x: number) => number) | null)[] } | null;
  /** Puts the changed graph on the board. */
  set(key: string, change: GraphLook & { box?: Box }): void;
  hide(id: string, on: boolean): void; view(): Box & { zoom: number }; busy(): boolean;
}
export interface Box { x: number; y: number; w: number; h: number }
export type Point = [number, number];
/** What gets written on the board. Keep `data` with the shape and give it back from ours(). */
export type Addition =
  | { kind: 'answer'; points: Point[]; group: string; last: boolean; like: (string | number)[]; home?: string; data: Record<string, any> }
  | { kind: 'graph'; box: Box; svg: string; width: number; height: number; home?: string; data: Record<string, any> };
/** Everything a whiteboard has to tell. Write one of these to support a new board. */
export interface Board {
  /** The person's own pen strokes, in board units, without anything the plug-in wrote. */
  ink(): { id: string; version: string | number; points: Point[] }[];
  /** Any text that changes when the ink or other shapes change, but not when the plug-in writes. */
  version(): string;
  ours(): { id: string; box: Box; data: Record<string, any>; /** True if it has been rotated: then it gets no graph controls. */ turned?: boolean }[];
  /** Boxes of everything else, so answers don't cover it. */
  others(): Box[];
  /** Ids of the selected ink. */
  selected(): string[];
  /** True while the pen is down or something is being dragged. */
  busy(): boolean;
  view(): Box & { zoom: number };
  /** The current page, if the board has pages. Comes back as `home`. */
  page?(): string;
  /** How graphs should look right now. `colors` swaps the default colours; `card: false` leaves out the box behind the graph. Include the name in version() so a change is noticed. */
  skin?(): { name: string; card?: boolean; colors?: Record<string, string> };
  /** Hide a graph while the person is changing it, or show it again. */
  hide?(id: string, on: boolean): void;
  /** The board's own menus, so graphs are not placed under them. */
  menus?(): { root?: Element | null; list?: Iterable<Element> };
  /** Is the pen chosen? Then a tap on a graph shows its buttons instead of leaving a dot. */
  drawing?(): boolean;
  watch(changed: () => void): () => void;
  /** The pen a suggestion for these strokes should be drawn with, in board units. */
  pen?(like: (string | number)[]): { color: string; width: number };
  /** Add and remove without touching the person's undo history, unless `undo` is true: the person just accepted this. */
  change(add: (Addition & { /** Already shown stroke by stroke. */ drawn?: boolean })[], gone: Set<string>, how?: { undo?: boolean }): void;
}
export function attach(board: Board, options?: MathsOptions): Maths;
/** One button beside the board's own buttons, the graph controls, and the choices for a wrongly read symbol. Put `host` directly inside the board's element; the button finds its own place. */
export function mountPanel(host: HTMLElement, controls: () => Maths): { update(state: MathsState): void; remove(): void };
export function blocks<T extends { points: Point[] }>(strokes: T[]): T[][];
export function boxOf(points: Point[]): Box;
export function hash(text: string): string;
export function name(): string;
/** Adds CSS rules to the page or shadow root the node is in, once. */
export function addStyle(node: Node, css: string): void;
export function setHTML(node: Element, html: string, plain?: string): void;
