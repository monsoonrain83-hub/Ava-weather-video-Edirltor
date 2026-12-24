import type { ClipItem, MediaAsset, StudioProject } from '../types/studio';

export type LocalMediaKind = 'image' | 'gif' | 'audio' | 'video';
export type LocalMediaInfo = { duration?: number; width?: number; height?: number };

export function classifyLocalMedia(file: Pick<File, 'name' | 'type' | 'size'>): LocalMediaKind | null {
  if (!Number.isFinite(file.size) || file.size <= 0) return null;
  const mime = file.type.toLowerCase().split(';')[0].trim();
  const name = file.name.toLowerCase();
  if (mime === 'image/gif' || (mime.startsWith('image/') && name.endsWith('.gif'))) return 'gif';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime && mime !== 'application/octet-stream') return null;
  if (/\.gif$/.test(name)) return 'gif';
  if (/\.(png|jpe?g|webp|bmp|avif|svg)$/.test(name)) return 'image';
  if (/\.(wav|mp3|m4a|aac|ogg|opus|flac)$/.test(name)) return 'audio';
  if (/\.(mp4|mov|webm|mkv|avi|m4v)$/.test(name)) return 'video';
  return null;
}

type ProbeFactory = (kind: LocalMediaKind) => HTMLImageElement | HTMLMediaElement;

const browserProbe: ProbeFactory = (kind) =>
  document.createElement(kind === 'image' || kind === 'gif' ? 'img' : kind);

export function probeLocalMedia(
  url: string,
  kind: LocalMediaKind,
  timeoutMs = 12000,
  create: ProbeFactory = browserProbe,
): Promise<LocalMediaInfo> {
  const image = kind === 'image' || kind === 'gif';
  const el = create(kind);
  return new Promise((resolve, reject) => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (info: LocalMediaInfo | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.onerror = null;
      if (image) {
        (el as HTMLImageElement).onload = null;
        el.removeAttribute('src');
      } else {
        const m = el as HTMLMediaElement;
        m.onloadedmetadata = null;
        m.removeAttribute('src');
        // Release the decoder. The source object URL remains owned by the caller.
        try { m.load(); } catch { /* detached/unsupported browser */ }
      }
      if (info === null) reject(new Error('unreadable or timed-out local media'));
      else resolve(info);
    };
    el.onerror = () => finish(null);
    if (image) {
      const img = el as HTMLImageElement;
      img.onload = () => finish(img.naturalWidth > 0 && img.naturalHeight > 0
        ? { width: img.naturalWidth, height: img.naturalHeight } : null);
    } else {
      const m = el as HTMLMediaElement;
      m.preload = 'metadata';
      m.onloadedmetadata = () => {
        // Live/MediaRecorder WebM metadata sometimes reports Infinity. Keep it
        // as unknown; never invent an audio duration or create a dummy clip.
        const duration = Number.isFinite(m.duration) && m.duration > 0 ? m.duration : undefined;
        if (kind === 'video') {
          const v = m as HTMLVideoElement;
          finish(v.videoWidth > 0 && v.videoHeight > 0
            ? { duration, width: v.videoWidth, height: v.videoHeight } : null);
        } else finish({ duration });
      };
    }
    timer = setTimeout(() => finish(null), timeoutMs);
    // Handlers and timeout must exist before assigning a rapidly available blob.
    try { el.src = url; } catch { finish(null); }
  });
}

/**
 * Apply library insertion/relink and optional audio timeline insertion in ONE
 * functional state transaction. Never mutate refs, create IDs, notify or
 * revoke a URL here: React can evaluate this updater more than once.
 */
export function applyImportedMedia(
  previous: StudioProject,
  asset: MediaAsset,
  audioClip?: ClipItem,
): StudioProject {
  const existing = previous.mediaAssets.find(a => a.kind === asset.kind && a.hashKey === asset.hashKey);
  if (existing) {
    if (existing.url) return previous;
    return {
      ...previous,
      mediaAssets: previous.mediaAssets.map(a => a.id === existing.id
        ? { ...a, url: asset.url, mimeType: asset.mimeType,
          duration: asset.duration ?? a.duration, width: asset.width ?? a.width, height: asset.height ?? a.height }
        : a),
      clips: previous.clips.map(c => c.mediaAssetId === existing.id ? { ...c, srcUrl: asset.url } : c),
      panels: previous.panels.map(p => p.mediaAssetId === existing.id ? { ...p, srcUrl: asset.url } : p),
    };
  }
  const inserted = { ...previous, mediaAssets: [asset, ...previous.mediaAssets] };
  if (asset.kind !== 'audio' || !audioClip || !Number.isFinite(asset.duration) || (asset.duration ?? 0) <= 0) return inserted;
  const track = previous.tracks.find(t => !t.locked && (t.type === 'voiceover' || t.type === 'audio'));
  if (!track) return inserted;
  const clip = { ...audioClip, trackId: track.id, mediaAssetId: asset.id, srcUrl: asset.url, duration: asset.duration! };
  return {
    ...inserted,
    duration: Math.max(previous.duration, clip.startTime + clip.duration),
    clips: [...previous.clips, clip],
  };
}

/** Match by actual blob URL, not just a filename; history protects undo/redo. */
export function findReferencedImport(url: string, projects: readonly StudioProject[]): MediaAsset | undefined {
  for (const project of projects) {
    const asset = project.mediaAssets.find(a => a.url === url);
    if (asset) return asset;
  }
  return undefined;
}
