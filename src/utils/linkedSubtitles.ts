import { ClipItem, SubtitleCue } from '../types/studio';
import { buildWordsForCue, isCueActive } from './subtitles';

type Timing = Pick<ClipItem, 'id' | 'startTime' | 'duration' | 'trimStart' | 'speed'>;

function withTiming(cue: SubtitleCue, sourceClipId: string, startTime: number, endTime: number, suffix = '') {
  return {
    ...cue,
    id: cue.id + suffix,
    sourceClipId,
    startTime,
    endTime,
    words: buildWordsForCue(cue.text, startTime, endTime, cue.timingEstimated ?? true),
  };
}

export function bindSubtitleCues(cues: SubtitleCue[], clip: Timing) {
  const rate = Math.max(0.01, clip.speed || 1);
  const min = clip.trimStart || 0;
  const max = min + clip.duration * rate;
  return cues.flatMap((cue) => {
    const from = Math.max(min, cue.startTime);
    const to = Math.min(max, cue.endTime);
    if (to - from < 0.000001) return [];
    return [withTiming(cue, clip.id, clip.startTime + (from - min) / rate, clip.startTime + (to - min) / rate)];
  });
}

export function remapLinkedCues(cues: SubtitleCue[], from: Timing, replacements: Timing[]) {
  const rate = Math.max(0.01, from.speed || 1);
  const trim = from.trimStart || 0;
  return cues.flatMap((cue) => {
    if (cue.sourceClipId !== from.id) return [cue];
    const source = {
      ...cue,
      startTime: trim + (cue.startTime - from.startTime) * rate,
      endTime: trim + (cue.endTime - from.startTime) * rate,
    };
    return replacements.flatMap((clip, i) =>
      bindSubtitleCues([{ ...source, id: i ? `${source.id}-${clip.id}` : source.id }], clip)
    );
  });
}

export function activeGlobalSubtitle(cues: SubtitleCue[], time: number) {
  const active = cues.filter((c) => !c.panelId && isCueActive(c, time));
  return active.find((c) => !!c.sourceClipId) || active[0];
}
