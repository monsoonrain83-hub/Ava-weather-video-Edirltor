import React, { useMemo, useRef, useState } from 'react';
import {
  Captions,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Magnet,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClipItem, StudioProject, TrackType } from '../types/studio';
import { generateWaveformBars, getCachedWaveformBars } from '../utils/audioEngine';
import { clamp, formatShortTime } from '../utils/formatters';

interface TimelineProps {
  project: StudioProject;
  currentTime: number;
  selectedClipId: string | null;
  rippleMode: boolean;
  snapEnabled: boolean;
  zoomPxPerSec: number;
  onSeek: (time: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onToggleRipple: () => void;
  onToggleSnap: () => void;
  onChangeZoom: (px: number) => void;
  onSplitAtPlayhead: () => void;
  onDeleteSelectedClip: () => void;
  onDuplicateSelectedClip: () => void;
  onAddTrack: (type: TrackType) => void;
  onDeleteTrack: (trackId: string) => void;
  onUpdateTrack: (trackId: string, patch: Partial<StudioProject['tracks'][number]>) => void;
  onAddTextClip: () => void;
  onAddMarker: () => void;
  onMoveClip: (clipId: string, newStart: number) => void;
  onTrimClip: (
    clipId: string,
    newStart: number,
    newDuration: number,
    origin?: { clip: ClipItem; cues: StudioProject['subtitles'] }
  ) => void;
  onSelectSubtitleCue?: (id: string) => void;
}

const TRACK_TYPE_OPTIONS: Array<{ type: TrackType; label: string; color: string }> = [
  { type: 'panel', label: 'ترک پنل (Panel)', color: '#0ea5e9' },
  { type: 'map', label: 'ترک نقشه (Map)', color: '#0284c7' },
  { type: 'video', label: 'ترک ویدئو (Video)', color: '#2563eb' },
  { type: 'image', label: 'ترک تصویر (Image)', color: '#4f46e5' },
  { type: 'gif', label: 'ترک GIF متحرک', color: '#0891b2' },
  { type: 'motion', label: 'ترک موشن‌گرافیک', color: '#10b981' },
  { type: 'overlay', label: 'ترک اورلی (Overlay)', color: '#14b8a6' },
  { type: 'text', label: 'ترک متن (Text)', color: '#f59e0b' },
  { type: 'subtitle', label: 'ترک زیرنویس', color: '#38bdf8' },
  { type: 'shape', label: 'ترک شکل (Shape)', color: '#eab308' },
  { type: 'effects', label: 'ترک افکت (Effects)', color: '#ec4899' },
  { type: 'adjustment', label: 'لایه تنظیم (Adjustment)', color: '#8b5cf6' },
  { type: 'audio', label: 'ترک صوت (Audio)', color: '#22c55e' },
  { type: 'voiceover', label: 'ترک گویندگی (Voiceover)', color: '#16a34a' },
  { type: 'music', label: 'ترک موسیقی (Music)', color: '#64748b' },
];

export const Timeline: React.FC<TimelineProps> = ({
  project,
  currentTime,
  selectedClipId,
  rippleMode,
  snapEnabled,
  zoomPxPerSec,
  onSeek,
  onSelectClip,
  onToggleRipple,
  onToggleSnap,
  onChangeZoom,
  onSplitAtPlayhead,
  onDeleteSelectedClip,
  onDuplicateSelectedClip,
  onAddTrack,
  onDeleteTrack,
  onUpdateTrack,
  onAddTextClip,
  onAddMarker,
  onMoveClip,
  onTrimClip,
  onSelectSubtitleCue,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const dragRef = useRef<{
    mode: 'move' | 'trim-left' | 'trim-right' | 'scrub';
    clipId?: string;
    startX: number;
    origStart: number;
    origDur: number;
    trimOrigin?: { clip: ClipItem; cues: StudioProject['subtitles'] };
  } | null>(null);

  const totalWidth = Math.max(960, Math.ceil(project.duration * zoomPxPerSec) + 120);

  const tickStepSec = useMemo(() => {
    if (zoomPxPerSec >= 35) return 2;
    if (zoomPxPerSec >= 18) return 5;
    if (zoomPxPerSec >= 9) return 10;
    return 15;
  }, [zoomPxPerSec]);

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let s = 0; s <= project.duration; s += tickStepSec) arr.push(s);
    return arr;
  }, [project.duration, tickStepSec]);

  const timeFromClientX = (clientX: number): number => {
    const el = scrollRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    return clamp(x / zoomPxPerSec, 0, project.duration);
  };

  const snapTime = (t: number): number => {
    if (!snapEnabled) return t;
    const threshold = 8 / zoomPxPerSec;
    if (Math.abs(t - currentTime) < threshold) return currentTime;
    for (const m of project.markers) {
      if (Math.abs(t - m.time) < threshold) return m.time;
    }
    return t;
  };

  const releaseCaptureSafe = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore safely
    }
  };

  const handleRulerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onSeek(timeFromClientX(e.clientX));
    dragRef.current = { mode: 'scrub', startX: e.clientX, origStart: 0, origDur: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleRulerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.mode === 'scrub') {
      onSeek(timeFromClientX(e.clientX));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    releaseCaptureSafe(e);
  };

  const handleClipDown = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: ClipItem,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (clip.locked) return;
    dragRef.current = {
      mode,
      clipId: clip.id,
      startX: e.clientX,
      origStart: clip.startTime,
      origDur: clip.duration,
      trimOrigin: mode.startsWith('trim')
        ? { clip, cues: project.subtitles.filter((c) => c.sourceClipId === clip.id) }
        : undefined,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleClipMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !d.clipId || d.mode === 'scrub') return;
    const deltaSec = (e.clientX - d.startX) / zoomPxPerSec;
    if (d.mode === 'move') {
      const next = snapTime(clamp(d.origStart + deltaSec, 0, Math.max(0, project.duration - d.origDur)));
      onMoveClip(d.clipId, next);
    } else if (d.mode === 'trim-left') {
      const nextStart = clamp(d.origStart + deltaSec, 0, d.origStart + d.origDur - 0.5);
      const nextDur = d.origDur - (nextStart - d.origStart);
      onTrimClip(d.clipId, nextStart, nextDur, d.trimOrigin);
    } else if (d.mode === 'trim-right') {
      const nextDur = clamp(d.origDur + deltaSec, 0.5, project.duration - d.origStart);
      onTrimClip(d.clipId, d.origStart, nextDur, d.trimOrigin);
    }
  };

  const orderedTracks = [...project.tracks].sort((a, b) => a.order - b.order);

  return (
    <section className="flex flex-col h-full bg-white border-t border-[#c2dfed] select-none min-w-0" dir="rtl">
      {/* Timeline Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#c2dfed] bg-[#f8f9fd]">
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={onSplitAtPlayhead}
            title="برش در موقعیت فعلی (Split - B/S)"
            className="px-2 py-1 rounded border border-[#c2dfed] bg-white hover:bg-[#eaf3f9] text-[#183b53] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5 text-[#12618e]" />
            <span>برش</span>
          </button>
          <button
            onClick={onDuplicateSelectedClip}
            disabled={!selectedClipId}
            title="تکثیر کلیپ"
            className="px-2 py-1 rounded border border-[#c2dfed] bg-white hover:bg-[#eaf3f9] text-[#183b53] disabled:opacity-40 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>تکثیر</span>
          </button>
          <button
            onClick={onDeleteSelectedClip}
            disabled={!selectedClipId}
            title={rippleMode ? 'حذف ریپل (جمع‌کردن فضای خالی و همگام‌سازی زیرنویس)' : 'حذف کلیپ (Delete)'}
            className="px-2 py-1 rounded border border-[#c2dfed] bg-white hover:bg-[#fbe9ec] hover:text-[#a42d42] disabled:opacity-40 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
          <span className="h-4 w-px bg-[#c2dfed] mx-0.5" />
          <button
            onClick={onToggleRipple}
            title="حالت Ripple Edit: هنگام حذف یک کلیپ، کلیپ‌ها و زیرنویس‌های بعدی به جلو می‌آیند"
            className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap transition-colors ${
              rippleMode
                ? 'bg-[#fff7e6] text-[#875000] border-[#d9a043]'
                : 'bg-white text-[#50677b] border-[#c2dfed] hover:bg-[#eaf3f9]'
            }`}
          >
            Ripple Edit
          </button>
          <button
            onClick={onToggleSnap}
            title="جذب خودکار به نشانگر و Playhead (Snap)"
            className={`px-2 py-1 rounded border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-colors ${
              snapEnabled
                ? 'bg-[#e3f1f9] text-[#12618e] border-[#78b3d6]'
                : 'bg-white text-[#50677b] border-[#c2dfed] hover:bg-[#eaf3f9]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>
          <span className="h-4 w-px bg-[#c2dfed] mx-0.5" />
          <button
            onClick={onAddTextClip}
            className="px-2 py-1 rounded border border-[#c2dfed] bg-white hover:bg-[#eaf3f9] text-[#183b53] text-[11px] font-medium whitespace-nowrap"
          >
            + تیتر
          </button>
          <button
            onClick={onAddMarker}
            className="px-2 py-1 rounded border border-[#c2dfed] bg-white hover:bg-[#eaf3f9] text-[#183b53] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Flag className="w-3 h-3 text-[#875000]" />
            <span>نشانگر</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              className="px-2 py-1 rounded border border-[#78b3d6] bg-[#e3f1f9] hover:bg-[#d2e8f5] text-[#12618e] text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ترک جدید</span>
            </button>
            {addMenuOpen && (
              <div className="absolute bottom-8 right-0 z-50 w-56 max-h-64 overflow-y-auto bg-white border border-[#c2dfed] rounded-lg shadow-xl p-1">
                {TRACK_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.type}
                    onClick={() => {
                      onAddTrack(opt.type);
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-right px-2.5 py-1.5 rounded hover:bg-[#eaf3f9] text-[#183b53] text-[11px] flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: opt.color }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(project.skillEvents?.length || 0) > 0 && (
            <span className="flex items-center gap-1 text-[#653bab] text-[11px] font-semibold whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              {project.skillEvents!.length} رویداد اسکیل
            </span>
          )}
          <div className="flex items-center gap-1.5" dir="ltr">
            <button
              onClick={() => onChangeZoom(clamp(zoomPxPerSec - 4, 4, 60))}
              className="p-1 text-[#50677b] hover:text-[#183b53]"
              title="کوچک‌نمایی تایم‌لاین"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={4}
              max={60}
              value={zoomPxPerSec}
              onChange={(e) => onChangeZoom(Number(e.target.value))}
              className="w-24 studio-slider"
            />
            <button
              onClick={() => onChangeZoom(clamp(zoomPxPerSec + 4, 4, 60))}
              className="p-1 text-[#50677b] hover:text-[#183b53]"
              title="بزرگ‌نمایی تایم‌لاین"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-num text-[10px] text-[#50677b] w-12 text-right">
              {zoomPxPerSec}px/s
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Fixed Track Headers (Right in RTL) + Scrollable LTR Timeline Grid */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Track Header Column */}
        <div className="w-[204px] shrink-0 border-l border-[#c2dfed] bg-[#f8f9fd] overflow-y-auto">
          <div className="h-7 border-b border-[#c2dfed] px-2 flex items-center text-[10px] font-semibold text-[#50677b]">
            ترک‌ها ({orderedTracks.length})
          </div>
          {orderedTracks.map((track) => (
            <div
              key={track.id}
              style={{ height: track.height }}
              className="px-2 border-b border-[#d9ebf4] flex items-center justify-between gap-1 bg-white hover:bg-[#f8f9fd]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-1.5 h-5 rounded-sm shrink-0" style={{ backgroundColor: track.color }} />
                <span className="text-[11px] font-medium truncate text-[#183b53]">{track.name}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {track.type === 'audio' || track.type === 'voiceover' || track.type === 'music' ? (
                  <>
                    <button
                      onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                      title="Mute"
                      className={`p-1 rounded ${track.muted ? 'text-[#a42d42] bg-[#fbe9ec]' : 'text-[#50677b] hover:text-[#183b53]'}`}
                    >
                      {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                      title="Solo"
                      className={`px-1 rounded text-[9px] font-bold ${track.solo ? 'text-[#875000] bg-[#fff7e6] border border-[#d9a043]' : 'text-[#50677b] hover:text-[#183b53]'}`}
                    >
                      S
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onUpdateTrack(track.id, { hidden: !track.hidden })}
                    title="پنهان / نمایش"
                    className={`p-1 rounded ${track.hidden ? 'text-[#a42d42] bg-[#fbe9ec]' : 'text-[#50677b] hover:text-[#183b53]'}`}
                  >
                    {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                )}
                <button
                  onClick={() => onUpdateTrack(track.id, { locked: !track.locked })}
                  title="قفل ترک"
                  className={`p-1 rounded ${track.locked ? 'text-[#875000] bg-[#fff7e6]' : 'text-[#50677b] hover:text-[#183b53]'}`}
                >
                  {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                </button>
                {orderedTracks.length > 1 && (
                  <button
                    onClick={() => onDeleteTrack(track.id)}
                    title="حذف ترک"
                    className="p-1 rounded text-[#647b8f] hover:text-[#a42d42]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Scrollable LTR Timeline Grid */}
        <div
          ref={scrollRef}
          dir="ltr"
          className="flex-1 overflow-auto relative bg-[#eef5fa]"
          onClick={() => onSelectClip(null)}
        >
          <div style={{ width: totalWidth }} className="relative min-h-full">
            {/* Time Ruler (draggable scrubbing) */}
            <div
              onPointerDown={handleRulerDown}
              onPointerMove={handleRulerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-7 border-b border-[#c2dfed] bg-white sticky top-0 z-20 cursor-ew-resize"
            >
              {ticks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: sec * zoomPxPerSec }}
                  className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                >
                  <span className="font-mono-num text-[9px] text-[#50677b] pl-1 pt-0.5 whitespace-nowrap">
                    {formatShortTime(sec)}
                  </span>
                  <div className="w-px h-2 bg-[#c2dfed]" />
                </div>
              ))}

              {/* Chapter Markers */}
              {project.markers.map((mk) => (
                <div
                  key={mk.id}
                  style={{ left: mk.time * zoomPxPerSec }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(mk.time);
                  }}
                  title={mk.label}
                  className="absolute top-0 bottom-0 w-2 -ml-1 cursor-pointer z-30"
                >
                  <div className="w-2.5 h-2.5 rounded-b-sm" style={{ backgroundColor: mk.color }} />
                </div>
              ))}
            </div>

            {/* Tracks & Clips */}
            {orderedTracks.map((track) => {
              const trackClips = project.clips.filter((c) => c.trackId === track.id);
              const isAudio = track.type === 'audio' || track.type === 'voiceover' || track.type === 'music';
              return (
                <div
                  key={track.id}
                  style={{ height: track.height }}
                  className={`relative border-b border-[#d9ebf4] bg-white/80 ${track.muted || track.hidden ? 'opacity-45' : ''}`}
                >
                  {/* Subtitle cues rendered natively on subtitle track */}
                  {track.type === 'subtitle' &&
                    project.subtitles.map((cue) => (
                      <div
                        key={cue.id}
                        style={{
                          left: cue.startTime * zoomPxPerSec,
                          width: Math.max(18, (cue.endTime - cue.startTime) * zoomPxPerSec),
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(cue.startTime);
                          onSelectSubtitleCue?.(cue.id);
                        }}
                        title={`${cue.text} (${cue.alignmentSource === 'estimated' ? 'تخمینی' : cue.alignmentSource === 'manual' ? 'دستی' : 'SRT'})`}
                        className={`absolute top-1.5 bottom-1.5 rounded border px-1.5 flex items-center gap-1 overflow-hidden cursor-pointer ${
                          cue.alignmentSource === 'estimated'
                            ? 'bg-[#fff7e6] border-[#d9a043] text-[#875000]'
                            : 'bg-[#e3f1f9] border-[#78b3d6] text-[#12618e]'
                        }`}
                      >
                        <Captions className="w-2.5 h-2.5 shrink-0" />
                        <span className="text-[10px] truncate" dir="rtl">
                          {cue.text}
                        </span>
                      </div>
                    ))}

                  {/* Skill overlay events rendered natively on motion track */}
                  {track.type === 'motion' &&
                    (project.skillEvents || []).map((ev) => (
                      <button
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(ev.startTime);
                        }}
                        title={`رویداد اسکیل: ${ev.kind} — ${ev.label}`}
                        className="absolute bottom-1 h-4 rounded-sm border border-[#b99ae8] bg-[#f2ebfc] text-[#653bab] text-[9px] font-semibold px-1 flex items-center overflow-hidden whitespace-nowrap z-10"
                        style={{
                          left: ev.startTime * zoomPxPerSec,
                          width: Math.max(24, (ev.endTime - ev.startTime) * zoomPxPerSec),
                        }}
                      >
                        <span className="truncate" dir="rtl">
                          {ev.label}
                        </span>
                      </button>
                    ))}

                  {trackClips.map((clip) => {
                    const isSelected = clip.id === selectedClipId;
                    const widthPx = Math.max(18, clip.duration * zoomPxPerSec);
                    const barCount = Math.min(120, Math.max(12, Math.floor(widthPx / 5)));
                    const realBars = isAudio ? getCachedWaveformBars(clip.srcUrl, barCount) : null;
                    const bars = isAudio ? realBars || generateWaveformBars(clip.waveformSeed || 21, barCount) : [];

                    return (
                      <div
                        key={clip.id}
                        style={{
                          left: clip.startTime * zoomPxPerSec,
                          width: widthPx,
                          backgroundColor: `${clip.color}cc`,
                          borderColor: isSelected ? '#183b53' : clip.color,
                        }}
                        onPointerDown={(e) => handleClipDown(e, clip, 'move')}
                        onPointerMove={handleClipMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        className={`absolute top-1 bottom-1 rounded border overflow-hidden cursor-grab active:cursor-grabbing flex items-center ${
                          isSelected ? 'ring-2 ring-[#12618e] z-10' : ''
                        }`}
                      >
                        {/* Left trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-left')}
                          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize bg-black/20 hover:bg-white/60 z-20"
                        />

                        {/* Audio waveform bars (real PCM with fallback seed) */}
                        {isAudio && (
                          <div className="absolute inset-0 flex items-center justify-between px-1.5 gap-px opacity-50 pointer-events-none">
                            {bars.map((amp, i) => (
                              <div
                                key={i}
                                style={{ height: `${Math.max(10, Math.round(amp * 78))}%` }}
                                className="flex-1 rounded-[1px] bg-white"
                              />
                            ))}
                          </div>
                        )}

                        <span className="relative z-10 px-2 text-[10px] font-semibold text-white truncate drop-shadow-sm" dir="rtl">
                          {clip.name}
                        </span>

                        {/* Right trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-right')}
                          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize bg-black/20 hover:bg-white/60 z-20"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead Needle */}
            <div
              style={{ left: currentTime * zoomPxPerSec }}
              className="absolute top-0 bottom-0 w-[1.5px] bg-[#a42d42] z-40 pointer-events-none"
            >
              <div className="w-2.5 h-2.5 -ml-[4.2px] bg-[#a42d42] rounded-b-sm" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
