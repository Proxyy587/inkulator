import type { Maths, MathsOptions, Point } from './board.js';
export type { Maths, MathsLine, MathsOptions, MathsState } from './board.js';
export type Tool = 'pen' | 'eraser' | 'select' | 'hand';
export interface InkStroke { id: string; points: (Point | [number, number, number])[]; color: string | null; width: number }
export interface CanvasOptions extends MathsOptions {
  /** Colours. ink '#1e1e1e', answer '#2f5fe0' (six-digit hex), paper 'transparent', grid '#dce5f5'. */
  ink?: string; answer?: string; paper?: string; grid?: string;
  /** Swaps colours inside graphs, for example { '#ffffff': '#1a1a1a' }. */
  graphColors?: Record<string, string>;
  /** Draw answers stroke by stroke. On by default; always off for people who ask for less motion. */
  animate?: boolean;
  /** 'none' unless you choose otherwise. */
  background?: 'squares' | 'dots' | 'none';
  /** Pen thickness and the size of a grid square, in board units. */
  width?: number; square?: number;
  tool?: Tool; toolbar?: boolean;
  /** The small box that shows what was read. */
  panel?: boolean;
  /** Scroll to move the board, and keyboard shortcuts. Both on by default. */
  wheel?: boolean; keys?: boolean;
  /** The most it may zoom in when it brings everything into sight. Starts as 1. */
  fit?: number;
  /** Always centre a loaded drawing, even when it is already in sight. */
  center?: boolean;
  /** Keep the drawing in localStorage under this name. */
  saveKey?: string | null;
  onStart?: () => void;
  onTool?: (tool: Tool) => void;
  /** Other names for the toolbar buttons. */
  labels?: Partial<Record<Tool, string>>;
  /** Adds a close button to the toolbar. */
  onClose?: () => void;
}
export interface InkBoard {
  host: HTMLElement; canvas: HTMLCanvasElement; maths: Maths;
  readonly ink: InkStroke[]; readonly tool: Tool; readonly camera: { x: number; y: number; z: number };
  setTool(tool: Tool): void; /** Moves and zooms so that all writing, answers and graphs can be seen. */ fit(most?: number): void; setCamera(camera: { x?: number; y?: number; z?: number }): void;
  setColors(colors: Pick<CanvasOptions, 'ink' | 'answer' | 'paper' | 'grid' | 'graphColors'>): void;
  undo(): void; redo(): void; clear(): void;
  onChange(changed: () => void): () => void;
  /** Writes strokes as if by hand. Resolves to false if it was interrupted. */
  write(strokes: Point[][], options?: { speed?: number; pause?: number }): Promise<boolean>;
  stopWriting(): void;
  answers(): { x: number; y: number; w: number; h: number; kind: 'answer' | 'graph' }[];
  toJSON(): Omit<InkStroke, 'id'>[]; load(strokes: { points: Point[]; color?: string | null; width?: number }[]): void;
  /** A picture of everything on the board, or null when it is empty. */
  toPNG(scale?: number): Promise<Blob | null>;
  destroy(): void;
}
/** A ready-made whiteboard inside an element that has a size. */
export function createBoard(host: HTMLElement, options?: CanvasOptions): InkBoard;
