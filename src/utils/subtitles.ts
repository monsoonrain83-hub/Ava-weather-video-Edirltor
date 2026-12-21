import { METEOROLOGY_GLOSSARY } from '../data/gisData';
import { SubtitleCue, SubtitleWord } from '../types/studio';
import { formatSrtTime, makeId } from './formatters';

export function buildWordsForCue(text: string, start: number, end: number): SubtitleWord[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const totalChars = Math.max(1, parts.reduce((acc, w) => acc + w.length, 0));
  const dur = Math.max(0.2, end - start);
  let cursor = start;
  return parts.map((word, idx) => {
    const wDur = (word.length / totalChars) * dur;
    const wStart = cursor;
    const wEnd = idx === parts.length - 1 ? end : cursor + wDur;
    cursor = wEnd;
    return { word, start: wStart, end: wEnd };
  });
}

function parseTimestamp(str: string): number {
  const clean = str.trim().replace(',', '.');
  const match = clean.match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/);
  if (!match) return 0;
  const hrs = match[1] ? Number(match[1]) : 0;
  const mins = Number(match[2]);
  const secs = Number(match[3]);
  return hrs * 3600 + mins * 60 + secs;
}

export function importSrtOrVtt(content: string): SubtitleCue[] {
  const blocks = content
    .replace(/^WEBVTT.*$/im, '')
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
    const endTime = Math.max(startTime + 0.3, parseTimestamp(rawEnd));
    const text = lines.slice(timeIdx + 1).join('\n');
    cues.push({
      id: makeId('sub'),
      startTime,
      endTime,
      text,
      panelId: null,
      words: buildWordsForCue(text, startTime, endTime),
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
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec % 1) * 100);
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
    .map((cue) => `Dialogue: 0,${toAssTime(cue.startTime)},${toAssTime(cue.endTime)},Default,,0,0,0,,${cue.text.replace(/\n/g, '\\N')}`)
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

export function rippleShiftSubtitles(cues: SubtitleCue[], cutStart: number, cutDuration: number): SubtitleCue[] {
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
          words: buildWordsForCue(cue.text, nextStart, nextEnd),
        };
      }
      // Partially overlaps deleted region
      if (cue.startTime >= cutStart && cue.endTime <= cutEnd) return null;
      const nextStart = Math.min(cue.startTime, cutStart);
      const nextEnd = Math.max(nextStart + 0.3, cue.endTime - cutDuration);
      return {
        ...cue,
        startTime: nextStart,
        endTime: nextEnd,
        words: buildWordsForCue(cue.text, nextStart, nextEnd),
      };
    })
    .filter((c): c is SubtitleCue => c !== null);
}
