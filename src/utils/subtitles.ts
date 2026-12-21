import { METEOROLOGY_GLOSSARY } from '../data/gisData';
import { AlignmentSource, SubtitleCue, SubtitleWord } from '../types/studio';
import { formatSrtTime, makeId } from './formatters';

/** Cue end belongs to the next interval, not to the expiring caption. */
export function isCueActive(cue: Pick<SubtitleCue, 'startTime' | 'endTime'>, time: number): boolean {
  return time >= cue.startTime && time < cue.endTime;
}

export function buildWordsForCue(
  text: string,
  start: number,
  end: number,
  timingEstimated = true
): SubtitleWord[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const totalChars = Math.max(1, parts.reduce((acc, w) => acc + w.length, 0));
  const dur = Math.max(0, end - start);
  let cursor = start;
  return parts.map((word, idx) => {
    const wDur = (word.length / totalChars) * dur;
    const wStart = cursor;
    const wEnd = idx === parts.length - 1 ? end : cursor + wDur;
    cursor = wEnd;
    return { word, start: wStart, end: wEnd, timingEstimated };
  });
}

function parseTimestamp(str: string): number | null {
  const match = str.trim().match(/^(?:(\d{2,}):)?(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!match) return null;
  const [, hours = '0', minutes, seconds, fraction] = match;
  if (Number(minutes) > 59 || Number(seconds) > 59) return null;
  const totalMs =
    (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000 +
    Number(fraction.padEnd(3, '0'));
  return Number.isSafeInteger(totalMs) ? totalMs / 1000 : null;
}

export function alignmentSourceLabel(source?: AlignmentSource): string {
  switch (source) {
    case 'estimated':
      return 'زمان‌بندی تخمینی (هم‌ترازی هجایی و مکث)';
    case 'manual':
      return 'ویرایش دستی';
    case 'srt':
    default:
      return 'زمان‌بندی فایل SRT/VTT';
  }
}

export function importSrtOrVtt(content: string): SubtitleCue[] {
  const blocks = content
    .replace(/^WEBVTT.*$/im, '')
    .replace(/^\uFEFF/, '')
    .replace(/\r/g, '')
    .trim()
    .split(/\n{2,}/);

  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const startTime = parseTimestamp(rawStart);
    const endTime = parseTimestamp(rawEnd);
    if (startTime === null || endTime === null || endTime <= startTime) continue;
    const text = lines.slice(timeIdx + 1).join('\n');
    cues.push({
      id: makeId('sub'),
      startTime,
      endTime,
      text,
      panelId: null,
      alignmentSource: 'srt',
      timingEstimated: false,
      words: buildWordsForCue(text, startTime, endTime, true),
    });
  }
  return cues;
}

export function exportToSrt(cues: SubtitleCue[]): string {
  return [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTime(cue.startTime, ',')} --> ${formatSrtTime(cue.endTime, ',')}\n${cue.text}\n`
    )
    .join('\n');
}

export function exportToVtt(cues: SubtitleCue[]): string {
  const body = [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map(
      (cue) =>
        `${formatSrtTime(cue.startTime, '.')} --> ${formatSrtTime(cue.endTime, '.')}\n${cue.text}\n`
    )
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function exportToAss(cues: SubtitleCue[]): string {
  const toAssTime = (sec: number) => {
    const safe = Math.max(0, sec);
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const s = Math.floor(safe % 60);
    const cs = Math.floor((safe % 1) * 100);
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };
  const header = `[Script Info]
Title: Ava Studio Persian Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Vazirmatn,54,&H00FFFFFF,&H0038BDF8,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,40,40,140,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines = [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map(
      (cue) =>
        `Dialogue: 0,${toAssTime(cue.startTime)},${toAssTime(cue.endTime)},Default,,0,0,0,,${cue.text.replace(/\n/g, '\\N')}`
    )
    .join('\n');
  return header + lines;
}

export function applyMeteorologyGlossary(text: string): string {
  let out = text;
  for (const [wrong, right] of METEOROLOGY_GLOSSARY) {
    out = out.replaceAll(wrong, right);
  }
  return out;
}

export function rippleShiftSubtitles(
  cues: SubtitleCue[],
  cutStart: number,
  cutDuration: number
): SubtitleCue[] {
  const cutEnd = cutStart + cutDuration;
  return cues
    .map((cue) => {
      if (cue.endTime <= cutStart) return cue;
      if (cue.startTime >= cutEnd) {
        const nextStart = cue.startTime - cutDuration;
        const nextEnd = cue.endTime - cutDuration;
        return {
          ...cue,
          startTime: nextStart,
          endTime: nextEnd,
          words: buildWordsForCue(cue.text, nextStart, nextEnd, true),
        };
      }
      if (cue.startTime >= cutStart && cue.endTime <= cutEnd) return null;
      const nextStart = Math.min(cue.startTime, cutStart);
      const nextEnd = Math.max(nextStart + 0.3, cue.endTime - cutDuration);
      return {
        ...cue,
        startTime: nextStart,
        endTime: nextEnd,
        words: buildWordsForCue(cue.text, nextStart, nextEnd, true),
      };
    })
    .filter((c): c is SubtitleCue => c !== null);
}
