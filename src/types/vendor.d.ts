declare module '../vendor/frame-export.mjs' {
  export interface FrameExportOptions {
    canvas: HTMLCanvasElement;
    pcm: AudioBuffer | null;
    duration: number;
    fps: number;
    format: 'mp4' | 'webm';
    bitrate: number;
    signal: AbortSignal;
    draw: (pts: number) => Promise<void> | void;
    onFrame: (done: number, total: number) => void;
  }
  export function encodeTimelineFrames(options: FrameExportOptions): Promise<Blob>;
}

declare module '../vendor/mix-container.mjs' {
  export function bindVideoAudio(
    visual: Blob,
    pcm: AudioBuffer,
    signal?: AbortSignal,
    mp4?: boolean
  ): Promise<Blob>;
}

declare module '../utils/settingsOnly.mjs' {
  export function settingsOnly<T>(project: T): T;
}
