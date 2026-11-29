export const REPLAY = 'canvas:replay';

export type FrameMessage = {
  readonly canvasFrame?: string;
  readonly height?: number;
  readonly canvasWheel?: {
    readonly dx: number;
    readonly dy: number;
    readonly zooming: boolean;
    readonly x: number;
    readonly y: number;
  };
};

export const isFrameMessage = (value: unknown): value is FrameMessage =>
  typeof value === 'object' && value !== null;
