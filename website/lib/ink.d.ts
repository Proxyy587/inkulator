type Point = [number, number];
export interface Board {
  ink: { points: Point[] }[];
  camera: { x: number; y: number; z: number };
  setCamera(camera: { x?: number; y?: number; z?: number }): void;
  load(strokes: { points: Point[] }[]): void;
  write(strokes: Point[][], options?: { speed?: number }): Promise<void>;
  stopWriting(): void;
  clear(): void;
  setColors(colors: Record<string, unknown>): void;
  onChange(f: () => void): () => void;
  destroy(): void;
}
export function createBoard(host: HTMLElement, options?: Record<string, unknown>): Board;
export function createReader(): { classify(strokes: Point[][]): { label: string; confidence: number }[] };
