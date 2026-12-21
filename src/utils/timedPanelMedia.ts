import { ClipItem, MediaAsset, StudioProject } from '../types/studio';

export function timedSource(project: StudioProject, clip: ClipItem) {
  const asset = clip.targetPanelId && project.mediaAssets.find((a) => a.id === clip.mediaAssetId);
  if (!asset || !asset.url || !['video', 'image', 'gif', 'map'].includes(asset.kind)) return null;
  return { clip, asset, key: asset.kind === 'video' ? `timeline-video:${clip.id}` : asset.url };
}

export function panelShot(project: StudioProject, panelId: string, time: number) {
  const visual = new Map(
    project.tracks
      .filter((t) => !t.hidden && ['video', 'motion', 'image', 'gif', 'map'].includes(t.type))
      .map((t) => [t.id, t.order])
  );
  const candidates = project.clips.filter(
    (c) =>
      c.targetPanelId === panelId &&
      visual.has(c.trackId) &&
      time >= c.startTime &&
      time < c.startTime + c.duration
  );
  candidates.sort((a, b) => visual.get(b.trackId)! - visual.get(a.trackId)! || b.startTime - a.startTime);
  for (const clip of candidates) {
    const source = timedSource(project, clip);
    if (source) return source;
  }
  return null;
}

export function sourceTime(clip: ClipItem, time: number) {
  return Math.max(0, (clip.trimStart || 0) + (time - clip.startTime) * Math.max(0.01, clip.speed || 1));
}

export function visualTrackType(asset: MediaAsset) {
  return asset.kind === 'video' && /^ava_weather_/.test(asset.name)
    ? 'motion'
    : asset.kind === 'video' || asset.kind === 'gif' || asset.kind === 'map'
      ? asset.kind
      : 'image';
}
