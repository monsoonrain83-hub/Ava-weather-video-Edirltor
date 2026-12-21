import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Magnet,
  Plus,
  Scissors,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClipItem, StudioProject, TrackType } from '../types/studio';
import { generateWaveformBars } from '../utils/audioEngine';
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
  onTrimClip: (clipId: string, newStart: number, newDuration: number) => void;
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
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const dragRef = useRef<{
    mode: 'move' | 'trim-left' | 'trim-right' | 'scrub';
    clipId?: string;
    startX: number;
    origStart: number;
    origDur: number;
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
    // Timeline body uses dir="ltr" so left=0 always corresponds to 0s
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

  const handlePointerUp = () => {
    dragRef.current = null;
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
      onTrimClip(d.clipId, nextStart, nextDur);
    } else if (d.mode === 'trim-right') {
      const nextDur = clamp(d.origDur + deltaSec, 0.5, project.duration - d.origStart);
      onTrimClip(d.clipId, d.origStart, nextDur);
    }
  };

  const orderedTracks = [...project.tracks].sort((a, b) => a.order - b.order);

  return (
    <section className="flex flex-col h-full bg-[#0C0F16] border-t border-[#1E2432] select-none min-w-0">
      {/* Timeline Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#1E2432] bg-[#0F131C]">
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={onSplitAtPlayhead}
            title="برش در موقعیت فعلی (Split - B)"
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5 text-sky-400" />
            <span>برش</span>
          </button>
          <button
            onClick={onDuplicateSelectedClip}
            disabled={!selectedClipId}
            title="تکثیر کلیپ"
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] disabled:opacity-40 text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>تکثیر</span>
          </button>
          <button
            onClick={onDeleteSelectedClip}
            disabled={!selectedClipId}
            title={rippleMode ? 'حذف ریپل (جمع‌کردن فضای خالی و همگام‌سازی زیرنویس)' : 'حذف کلیپ (Delete)'}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-40 text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
          <span className="h-4 w-px bg-[#252D3F] mx-0.5" />
          <button
            onClick={onToggleRipple}
            title="حالت Ripple Edit: هنگام حذف یک کلیپ، کلیپ‌ها و زیرنویس‌های بعدی به جلو می‌آیند"
            className={`px-2 py-1 rounded text-[11px] whitespace-nowrap transition-colors ${
              rippleMode ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-[#94A3B8] hover:bg-[#161C29]'
            }`}
          >
            Ripple Edit
          </button>
          <button
            onClick={onToggleSnap}
            title="جذب خودکار به نشانگر و Playhead (Snap)"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors ${
              snapEnabled ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#161C29]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>
          <span className="h-4 w-px bg-[#252D3F] mx-0.5" />
          <button
            onClick={onAddTextClip}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] whitespace-nowrap"
          >
            + تیتر
          </button>
          <button
            onClick={onAddMarker}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Flag className="w-3 h-3 text-amber-400" />
            <span>نشانگر</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ترک جدید</span>
            </button>
            {addMenuOpen && (
              <div className="absolute bottom-8 right-0 z-50 w-52 max-h-60 overflow-y-auto bg-[#131824] border border-[#2A3348] rounded shadow-xl p-1">
                {TRACK_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.type}
                    onClick={() => {
                      onAddTrack(opt.type);
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-right px-2.5 py-1.5 rounded hover:bg-[#1E273A] text-[11px] flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: opt.color }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0" dir="ltr">
          <button
            onClick={() => onChangeZoom(clamp(zoomPxPerSec - 4, 4, 60))}
            className="p-1 text-[#94A3B8] hover:text-white"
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
            className="p-1 text-[#94A3B8] hover:text-white"
            title="بزرگ‌نمایی تایم‌لاین"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-num text-[10px] text-[#64748B] w-12 text-right">
            {zoomPxPerSec}px/s
          </span>
        </div>
      </div>

      {/* Main Split: Fixed Track Headers (Right in RTL) + Scrollable LTR Timeline Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Track Header Column */}
        <div className="w-[196px] shrink-0 border-l border-[#1E2432] bg-[#0E1118] overflow-y-auto">
          <div className="h-7 border-b border-[#1E2432] px-2 flex items-center text-[10px] text-[#64748B]">
            ترک‌ها ({orderedTracks.length})
          </div>
          {orderedTracks.map((track) => (
            <div
              key={track.id}
              style={{ height: track.height }}
              className="px-2 border-b border-[#1A202D] flex items-center justify-between gap-1 hover:bg-[#131823]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-1.5 h-5 rounded-sm shrink-0" style={{ backgroundColor: track.color }} />
                <span className="text-[11px] truncate text-[#E2E8F0]">{track.name}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {(track.type === 'audio' || track.type === 'voiceover' || track.type === 'music') ? (
                  <>
                    <button
                      onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                      title="Mute"
                      className={`p-1 rounded ${track.muted ? 'text-rose-400 bg-rose-500/15' : 'text-[#64748B] hover:text-white'}`}
                    >
                      {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                      title="Solo"
                      className={`px-1 rounded text-[9px] font-bold ${track.solo ? 'text-amber-300 bg-amber-500/20' : 'text-[#64748B] hover:text-white'}`}
                    >
                      S
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onUpdateTrack(track.id, { hidden: !track.hidden })}
                    title="پنهان / نمایش"
                    className={`p-1 rounded ${track.hidden ? 'text-rose-400' : 'text-[#64748B] hover:text-white'}`}
                  >
                    {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                )}
                <button
                  onClick={() => onUpdateTrack(track.id, { locked: !track.locked })}
                  title="قفل ترک"
                  className={`p-1 rounded ${track.locked ? 'text-amber-400' : 'text-[#64748B] hover:text-white'}`}
                >
                  {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                </button>
                {orderedTracks.length > 1 && (
                  <button
                    onClick={() => onDeleteTrack(track.id)}
                    title="حذف ترک"
                    className="p-1 rounded text-[#475569] hover:text-rose-400"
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
          className="flex-1 overflow-auto relative bg-[#0A0D13]"
          onClick={() => onSelectClip(null)}
        >
          <div style={{ width: totalWidth }} className="relative min-h-full">
            {/* Time Ruler */}
            <div
              onPointerDown={handleRulerDown}
              onPointerMove={handleRulerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-7 border-b border-[#1E2432] bg-[#0D1119] sticky top-0 z-20 cursor-ew-resize"
            >
              {ticks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: sec * zoomPxPerSec }}
                  className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                >
                  <span className="font-mono-num text-[9px] text-[#64748B] pl-1 pt-0.5 whitespace-nowrap">
                    {formatShortTime(sec)}
                  </span>
                  <div className="w-px h-2 bg-[#252D3F]" />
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
                  className="absolute top-0 bottom-0 w-2 -ml-1 cursor-pointer group z-30"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-b-sm"
                    style={{ backgroundColor: mk.color }}
                  />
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
                  className={`relative border-b border-[#161B26] ${track.muted || track.hidden ? 'opacity-45' : ''}`}
                >
                  {/* Subtitle cues rendered natively on subtitle track */}
                  {track.type === 'subtitle' &&
                    project.subtitles.map((cue) => (
                      <div
                        key={cue.id}
                        style={{
                          left: cue.startTime * zoomPxPerSec,
                          width: Math.max(16, (cue.endTime - cue.startTime) * zoomPxPerSec),
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(cue.startTime);
                        }}
                        title={cue.text}
                        className="absolute top-1.5 bottom-1.5 rounded bg-sky-500/20 border border-sky-400/50 px-1.5 flex items-center overflow-hidden cursor-pointer hover:bg-sky-500/30"
                      >
                        <span className="text-[10px] text-sky-100 truncate" dir="rtl">
                          {cue.text}
                        </span>
                      </div>
                    ))}

                  {trackClips.map((clip) => {
                    const isSelected = clip.id === selectedClipId;
                    const widthPx = Math.max(18, clip.duration * zoomPxPerSec);
                    const bars = isAudio ? generateWaveformBars(clip.waveformSeed || 21, Math.min(120, Math.max(12, Math.floor(widthPx / 5)))) : [];

                    return (
                      <div
                        key={clip.id}
                        style={{
                          left: clip.startTime * zoomPxPerSec,
                          width: widthPx,
                          backgroundColor: `${clip.color}38`,
                          borderColor: isSelected ? '#f8fafc' : clip.color,
                        }}
                        onPointerDown={(e) => handleClipDown(e, clip, 'move')}
                        onPointerMove={handleClipMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        className={`absolute top-1 bottom-1 rounded border overflow-hidden cursor-grab active:cursor-grabbing flex items-center ${
                          isSelected ? 'ring-1 ring-sky-400 z-10' : ''
                        }`}
                      >
                        {/* Left trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-left')}
                          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-white/60 z-20"
                        />

                        {/* Audio waveform bars */}
                        {isAudio && (
                          <div className="absolute inset-0 flex items-center justify-between px-1 gap-px opacity-55 pointer-events-none">
                            {bars.map((amp, i) => (
                              <div
                                key={i}
                                style={{ height: `${Math.round(amp * 78)}%`, backgroundColor: clip.color }}
                                className="flex-1 rounded-[1px]"
                              />
                            ))}
                          </div>
                        )}

                        <span className="relative z-10 px-2 text-[10px] font-medium text-white truncate drop-shadow" dir="rtl">
                          {clip.name}
                        </span>

                        {/* Right trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-right')}
                          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-white/60 z-20"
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
              className="absolute top-0 bottom-0 w-[1.5px] bg-sky-400 z-40 pointer-events-none shadow-[0_0_8px_rgba(56,189,248,0.85)]"
            >
              <div className="w-2.5 h-2.5 -ml-[4px] bg-sky-400 rounded-b-sm" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
