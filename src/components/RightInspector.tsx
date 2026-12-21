import React, { useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Captions,
  Download,
  Mic,
  Plus,
  RotateCcw,
  Sliders,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  AnimatableProp,
  ColorAdjustments,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_AUDIO_EFFECTS,
  EasingType,
  EffectType,
  MAP_ASSET_PATHS,
  MapAssetKey,
  StudioProject,
  SubtitleCue,
  SubtitleStyle,
  ViewportPanel,
} from '../types/studio';
import { AudioMeterReadings, previewAudioEffectChain } from '../utils/audioEngine';
import { formatShortTime, makeId } from '../utils/formatters';
import { applyMeteorologyGlossary, buildWordsForCue } from '../utils/subtitles';

export type RightTab = 'panel' | 'color' | 'audio' | 'keyframes' | 'subtitles';

interface RightInspectorProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  selectedClipId: string | null;
  activeTab: RightTab;
  audioMeters: AudioMeterReadings;
  onChangeTab: (tab: RightTab) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>) => void;
  onAddPanelKeyframe: (panelId: string, prop: AnimatableProp, value: number, easing?: EasingType) => void;
  onDeletePanelKeyframe: (panelId: string, prop: AnimatableProp, kfId: string) => void;
  onUpdateClipAudio: (clipId: string, patch: Partial<NonNullable<StudioProject['clips'][number]['audio']>>) => void;
  onUpdateMasterDb: (db: number) => void;
  onExportWav: () => void;
  onExportFramePng: () => void;
  onVoiceoverRecorded: (blob: Blob, duration: number) => void;
  onUpdateSubtitles: (cues: SubtitleCue[]) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStyle>) => void;
  onImportSubtitleFile: (file: File) => void;
  onExportSubtitle: (fmt: 'srt' | 'vtt' | 'ass') => void;
  onSeek: (time: number) => void;
}

const SLIDER_FIELDS: Array<{ key: keyof ColorAdjustments; label: string; min: number; max: number }> = [
  { key: 'brightness', label: 'روشنایی', min: -100, max: 100 },
  { key: 'contrast', label: 'کنتراست', min: -100, max: 100 },
  { key: 'exposure', label: 'نوردهی', min: -100, max: 100 },
  { key: 'saturation', label: 'اشباع رنگ', min: -100, max: 100 },
  { key: 'vibrance', label: 'شادابی رنگ', min: -100, max: 100 },
  { key: 'temperature', label: 'دمای رنگ', min: -100, max: 100 },
  { key: 'tint', label: 'ته‌رنگ (Tint)', min: -100, max: 100 },
  { key: 'dehaze', label: 'شفافیت (Dehaze)', min: -100, max: 100 },
  { key: 'blur', label: 'تاری گاوسی', min: 0, max: 20 },
  { key: 'vignette', label: 'وینیت', min: 0, max: 100 },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  project,
  currentTime,
  selectedPanelId,
  selectedClipId,
  activeTab,
  audioMeters,
  onChangeTab,
  onUpdatePanel,
  onAddPanelKeyframe,
  onDeletePanelKeyframe,
  onUpdateClipAudio,
  onUpdateMasterDb,
  onExportWav,
  onExportFramePng,
  onVoiceoverRecorded,
  onUpdateSubtitles,
  onUpdateSubtitleStyle,
  onImportSubtitleFile,
  onExportSubtitle,
  onSeek,
}) => {
  const [kfProp, setKfProp] = useState<AnimatableProp>('zoom');
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');
  const [subSearch, setSubSearch] = useState('');
  const [subReplace, setSubReplace] = useState('');
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStartRef = useRef<number>(0);
  const subFileRef = useRef<HTMLInputElement>(null);

  const selectedPanel =
    project.panels.find((p) => p.id === selectedPanelId) || project.panels[0];

  const activeAudioClip =
    project.clips.find((c) => c.id === selectedClipId && c.audio) ||
    project.clips.find((c) => c.audio);

  const toggleMicRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const dur = Math.max(1, (Date.now() - recordStartRef.current) / 1000);
        onVoiceoverRecorded(blob, dur);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recordStartRef.current = Date.now();
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const tabs: Array<{ id: RightTab; label: string; icon: React.ReactNode }> = [
    { id: 'panel', label: 'پنل', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'color', label: 'تصویر', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'audio', label: 'صوت', icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'keyframes', label: 'کی‌فریم', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'subtitles', label: 'زیرنویس', icon: <Captions className="w-3.5 h-3.5" /> },
  ];

  const getPanelPropVal = (p: ViewportPanel, prop: AnimatableProp): number => {
    switch (prop) {
      case 'zoom':
        return p.zoom;
      case 'panX':
        return p.panX;
      case 'panY':
        return p.panY;
      case 'rotation':
        return p.rotation;
      case 'opacity':
        return p.opacity;
      case 'borderRadius':
        return p.borderRadius;
      case 'x':
        return p.rect.x;
      case 'y':
        return p.rect.y;
      case 'width':
        return p.rect.width;
      case 'height':
        return p.rect.height;
      default:
        return 0;
    }
  };

  const activeKfs = selectedPanel?.keyframes[kfProp] || [];

  // Bezier preview points for SVG graph editor
  const bezierPath =
    kfEasing === 'linear'
      ? 'M 10 90 L 170 10'
      : kfEasing === 'ease-in'
        ? 'M 10 90 C 95 90, 130 90, 170 10'
        : kfEasing === 'ease-out'
          ? 'M 10 90 C 45 10, 80 10, 170 10'
          : kfEasing === 'hold'
            ? 'M 10 90 L 170 90 L 170 10'
            : 'M 10 90 C 75 90, 105 10, 170 10';

  return (
    <aside className="flex flex-col h-full bg-[#0E1118] text-[#E6E9EF] min-w-0 select-none">
      <div className="grid grid-cols-5 border-b border-[#1E2432] bg-[#0B0D12] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onChangeTab(t.id)}
            className={`py-2 px-1 flex flex-col items-center gap-1 text-[10px] font-medium transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-sky-500 text-sky-400 bg-[#111520]'
                : 'border-transparent text-[#94A3B8] hover:text-[#E6E9EF] hover:bg-[#10131C]'
            }`}
          >
            {t.icon}
            <span className="whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'panel' && selectedPanel && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#94A3B8]">نام و عنوان داخل پنل</label>
              <input
                value={selectedPanel.labelTitle}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { labelTitle: e.target.value })}
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">نقشه هواشناسی</label>
                <select
                  value={selectedPanel.mapKey || 'synoptic_500'}
                  onChange={(e) => {
                    const mk = e.target.value as MapAssetKey;
                    const meta = MAP_ASSET_PATHS[mk];
                    onUpdatePanel(selectedPanel.id, {
                      contentType: 'map',
                      mapKey: mk,
                      srcUrl: meta.url,
                      labelTitle: meta.label,
                      modelName: meta.model,
                      runTime: meta.runTime,
                      validTime: meta.validTime,
                      colorbarPreset: meta.colorbar,
                      colorbarUnit: meta.unit,
                    });
                  }}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[11px] outline-none"
                >
                  {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((mk) => (
                    <option key={mk} value={mk}>
                      {MAP_ASSET_PATHS[mk].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">گروه همگام (Linked)</label>
                <select
                  value={selectedPanel.linkedGroupId || ''}
                  onChange={(e) =>
                    onUpdatePanel(selectedPanel.id, { linkedGroupId: e.target.value || null })
                  }
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[11px] outline-none"
                >
                  <option value="">مستقل</option>
                  <option value="group-A">گروه A (همگام)</option>
                  <option value="group-B">گروه B (همگام)</option>
                </select>
              </div>
            </div>

            {/* Independent Camera */}
            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sky-400">دوربین مستقل داخل پنل</span>
                <button
                  onClick={() => onAddPanelKeyframe(selectedPanel.id, 'zoom', selectedPanel.zoom, kfEasing)}
                  className="text-[10px] text-amber-300 hover:underline"
                >
                  + کی‌فریم در {formatShortTime(currentTime)}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#94A3B8]">زوم محتوا</span>
                  <span className="font-mono-num">{selectedPanel.zoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.05}
                  value={selectedPanel.zoom}
                  onChange={(e) => onUpdatePanel(selectedPanel.id, { zoom: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">Pan X</span>
                    <span className="font-mono-num">{selectedPanel.panX.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panX}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panX: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">Pan Y</span>
                    <span className="font-mono-num">{selectedPanel.panY.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panY}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panY: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <button
                onClick={() => onUpdatePanel(selectedPanel.id, { zoom: 1, panX: 0, panY: 0, rotation: 0 })}
                className="w-full py-1 rounded bg-[#161C29] hover:bg-[#1E2638] text-[11px] text-[#94A3B8] flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>بازنشانی دوربین پنل</span>
              </button>
            </div>

            {/* Frame styling */}
            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="text-xs font-medium text-[#CBD5E1]">ظاهر کادر و ماسک</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">شفافیت</span>
                    <span className="font-mono-num">{Math.round(selectedPanel.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selectedPanel.opacity}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { opacity: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">گوشه گرد</span>
                    <span className="font-mono-num">{selectedPanel.borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    step={1}
                    value={selectedPanel.borderRadius}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderRadius: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">رنگ و ضخامت حاشیه</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedPanel.borderWidth}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderWidth: Number(e.target.value) })}
                    className="w-12 bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-0.5 font-mono-num text-[11px]"
                  />
                  <input
                    type="color"
                    value={selectedPanel.borderColor}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderColor: e.target.value })}
                    className="w-6 h-6 rounded border border-[#252D3F] bg-transparent cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showColorbar}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showColorbar: e.target.checked })}
                    className="accent-sky-500"
                  />
                  <span>نمایش کالربار علمی</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showGisOverlay}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showGisOverlay: e.target.checked })}
                    className="accent-emerald-500"
                  />
                  <span>لایه GIS</span>
                </label>
              </div>
              <input
                value={selectedPanel.panelText || ''}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { panelText: e.target.value })}
                placeholder="زیرنویس یا برچسب مستقل داخل پنل..."
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1 text-xs outline-none focus:border-sky-500"
              />
            </div>
          </div>
        )}

        {activeTab === 'color' && selectedPanel && (
          <div className="space-y-3">
            <label className="flex items-center justify-between p-2 rounded bg-[#131722] border border-[#1E2432] cursor-pointer">
              <div className="text-[11px]">
                <div className="font-medium text-emerald-400">حفاظت علمی کالربار</div>
                <div className="text-[10px] text-[#64748B]">جلوگیری از تغییر ناخواسته مقادیر نقشه</div>
              </div>
              <input
                type="checkbox"
                checked={selectedPanel.scientificGuard}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { scientificGuard: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>

            <div className="space-y-1">
              <label className="text-[11px] text-[#94A3B8]">افکت بصری پنل</label>
              <select
                value={selectedPanel.effect}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { effect: e.target.value as EffectType })}
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1.5 text-xs outline-none"
              >
                <option value="none">بدون افکت</option>
                <option value="gaussian-blur">تاری گاوسی</option>
                <option value="vignette">وینیت سینمایی</option>
                <option value="sharpen">وضوح‌افزایی</option>
                <option value="glow">درخشش نرم</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {SLIDER_FIELDS.map((field) => (
                <div key={field.key}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#94A3B8]">{field.label}</span>
                    <span className="font-mono-num text-[#CBD5E1]">{selectedPanel.adjustments[field.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    value={selectedPanel.adjustments[field.key]}
                    onChange={(e) =>
                      onUpdatePanel(selectedPanel.id, {
                        scientificGuard: false,
                        adjustments: {
                          ...selectedPanel.adjustments,
                          [field.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1E2432]">
              <button
                onClick={() => onUpdatePanel(selectedPanel.id, { adjustments: { ...DEFAULT_ADJUSTMENTS }, effect: 'none', scientificGuard: true })}
                className="py-1.5 rounded bg-[#161C29] hover:bg-[#1E273A] text-xs text-[#CBD5E1]"
              >
                بازگشت به اصل
              </button>
              <button
                onClick={onExportFramePng}
                className="py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-xs text-sky-300"
              >
                خروجی فریم PNG
              </button>
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="space-y-3">
            {/* Live Peak / LUFS meters */}
            <div className="p-2.5 rounded bg-[#0B0D12] border border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Peak / LUFS متر</span>
                <span className={`font-mono-num ${audioMeters.clipping ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {audioMeters.peakDb.toFixed(1)} dB · {audioMeters.lufsApprox.toFixed(1)} LUFS
                </span>
              </div>
              <div className="h-2.5 bg-[#161B26] rounded overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    audioMeters.clipping
                      ? 'bg-rose-500'
                      : audioMeters.peakDb > -8
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, ((audioMeters.peakDb + 48) / 51) * 100))}%` }}
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#94A3B8]">ولوم مستر (Master)</span>
                  <span className="font-mono-num">{project.audioMasterDb.toFixed(1)} dB</span>
                </div>
                <input
                  type="range"
                  min={-24}
                  max={6}
                  step={0.5}
                  value={project.audioMasterDb}
                  onChange={(e) => onUpdateMasterDb(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            {activeAudioClip && activeAudioClip.audio && (
              <div className="space-y-2.5 pt-1 border-t border-[#1E2432]">
                <div className="text-[11px] font-medium text-sky-400 truncate">
                  {activeAudioClip.name}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">حجم صوت (dB)</span>
                    <span className="font-mono-num">{activeAudioClip.audio.volumeDb.toFixed(1)} dB</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={12}
                    step={0.5}
                    value={activeAudioClip.audio.volumeDb}
                    onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { volumeDb: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#94A3B8]">Fade In</span>
                      <span className="font-mono-num">{activeAudioClip.audio.fadeIn.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={activeAudioClip.audio.fadeIn}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { fadeIn: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#94A3B8]">Fade Out</span>
                      <span className="font-mono-num">{activeAudioClip.audio.fadeOut.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={activeAudioClip.audio.fadeOut}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { fadeOut: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#94A3B8]">فیلتر رنگ صدا</label>
                  <select
                    value={activeAudioClip.audio.voiceFilter}
                    onChange={(e) =>
                      onUpdateClipAudio(activeAudioClip.id, {
                        voiceFilter: e.target.value as NonNullable<StudioProject['clips'][number]['audio']>['voiceFilter'],
                      })
                    }
                    className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1 text-xs outline-none"
                  >
                    <option value="none">طبیعی</option>
                    <option value="warm">گرم (گویندگی استودیویی)</option>
                    <option value="radio">افکت رادیویی</option>
                    <option value="telephone">افکت تلفنی</option>
                    <option value="deep">بم (Deep Voice)</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['eqLowDb', 'eqMidDb', 'eqHighDb'] as const).map((eqk, i) => (
                    <div key={eqk} className="text-center">
                      <div className="text-[10px] text-[#94A3B8]">{['بم', 'میانی', 'زیر'][i]}</div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        value={activeAudioClip.audio![eqk]}
                        onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { [eqk]: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeAudioClip.audio.compressorEnabled}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { compressorEnabled: e.target.checked })}
                      className="accent-sky-500"
                    />
                    <span>کمپرسور</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeAudioClip.audio.duckingEnabled}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { duckingEnabled: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Auto-Ducking</span>
                  </label>
                </div>
                <button
                  onClick={() => void previewAudioEffectChain(activeAudioClip.audio || DEFAULT_AUDIO_EFFECTS)}
                  className="w-full py-1.5 rounded bg-[#182030] hover:bg-[#212C42] border border-[#29354E] text-xs text-sky-300"
                >
                  پیش‌نمایش زنجیره افکت صوتی
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-[#1E2432] grid grid-cols-2 gap-2">
              <button
                onClick={() => void toggleMicRecord()}
                className={`py-2 rounded text-xs font-medium flex items-center justify-center gap-1.5 ${
                  recording
                    ? 'bg-rose-500/25 text-rose-300 border border-rose-500/50'
                    : 'bg-[#161C29] hover:bg-[#1E2638] text-[#E6E9EF] border border-[#252D3F]'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{recording ? 'توقف ضبط' : 'ضبط گویندگی'}</span>
              </button>
              <button
                onClick={onExportWav}
                className="py-2 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>خروجی WAV</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'keyframes' && selectedPanel && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">پارامتر انیمیشن</label>
                <select
                  value={kfProp}
                  onChange={(e) => setKfProp(e.target.value as AnimatableProp)}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-xs outline-none"
                >
                  <option value="zoom">Zoom</option>
                  <option value="panX">Pan X</option>
                  <option value="panY">Pan Y</option>
                  <option value="opacity">Opacity</option>
                  <option value="rotation">Rotation</option>
                  <option value="borderRadius">Border Radius</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">منحنی حرکت (Easing)</label>
                <select
                  value={kfEasing}
                  onChange={(e) => setKfEasing(e.target.value as EasingType)}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-xs outline-none"
                >
                  <option value="linear">Linear</option>
                  <option value="ease-in">Ease In</option>
                  <option value="ease-out">Ease Out</option>
                  <option value="ease-in-out">Ease In-Out</option>
                  <option value="hold">Hold</option>
                  <option value="bezier">Bezier</option>
                </select>
              </div>
            </div>

            {/* Graph Editor SVG Preview */}
            <div className="p-2 rounded bg-[#0B0D12] border border-[#1E2432]">
              <div className="text-[10px] text-[#64748B] mb-1">نمودار شتاب (Graph Editor)</div>
              <svg viewBox="0 0 180 100" className="w-full h-24">
                <line x1="10" y1="90" x2="170" y2="90" stroke="#1E2432" strokeWidth="1" />
                <line x1="10" y1="10" x2="10" y2="90" stroke="#1E2432" strokeWidth="1" />
                <line x1="10" y1="50" x2="170" y2="50" stroke="#1E2432" strokeWidth="0.6" strokeDasharray="3 3" />
                <path d={bezierPath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="10" cy="90" r="4" fill="#f59e0b" />
                <circle cx="170" cy="10" r="4" fill="#f59e0b" />
              </svg>
            </div>

            <button
              onClick={() => onAddPanelKeyframe(selectedPanel.id, kfProp, getPanelPropVal(selectedPanel, kfProp), kfEasing)}
              className="w-full py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت کی‌فریم در {formatShortTime(currentTime)}</span>
            </button>

            <div className="space-y-1.5">
              {activeKfs.length === 0 ? (
                <div className="text-[11px] text-[#64748B] text-center py-4">
                  کی‌فریمی برای این پارامتر ثبت نشده است.
                </div>
              ) : (
                [...activeKfs]
                  .sort((a, b) => a.time - b.time)
                  .map((kf) => (
                    <div
                      key={kf.id}
                      onClick={() => onSeek(kf.time)}
                      className="p-2 rounded bg-[#131722] border border-[#1E2432] hover:border-amber-500/40 flex items-center justify-between gap-2 cursor-pointer text-[11px]"
                    >
                      <span className="font-mono-num text-amber-300">{formatShortTime(kf.time)}</span>
                      <span className="font-mono-num text-[#E6E9EF]">{kf.value.toFixed(2)}</span>
                      <span className="text-[#64748B]">{kf.easing}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePanelKeyframe(selectedPanel.id, kfProp, kf.id);
                        }}
                        className="text-[#64748B] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'subtitles' && (
          <div className="space-y-2.5">
            <input
              ref={subFileRef}
              type="file"
              accept=".srt,.vtt,.txt"
              onChange={(e) => {
                if (e.target.files?.[0]) onImportSubtitleFile(e.target.files[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="grid grid-cols-3 gap-1">
              <button
                onClick={() => subFileRef.current?.click()}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px] flex items-center justify-center gap-1"
              >
                <Upload className="w-3 h-3" />
                <span>ورود</span>
              </button>
              <button
                onClick={() => onExportSubtitle('srt')}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px]"
              >
                SRT
              </button>
              <button
                onClick={() => onExportSubtitle('ass')}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px]"
              >
                ASS / VTT
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-[10px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.karaokeMode}
                  onChange={(e) => onUpdateSubtitleStyle({ karaokeMode: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>Karaoke</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.showBilingual}
                  onChange={(e) => onUpdateSubtitleStyle({ showBilingual: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>دوزبانه</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.persianDigits}
                  onChange={(e) => onUpdateSubtitleStyle({ persianDigits: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>اعداد فارسی</span>
              </label>
            </div>

            <div className="flex gap-1">
              <button
                onClick={() =>
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const text = applyMeteorologyGlossary(c.text);
                      return { ...c, text, words: buildWordsForCue(text, c.startTime, c.endTime) };
                    })
                  )
                }
                className="flex-1 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[10px]"
              >
                اصلاح لغات هواشناسی
              </button>
              <button
                onClick={() => {
                  const cue: SubtitleCue = {
                    id: makeId('sub'),
                    startTime: currentTime,
                    endTime: Math.min(project.duration, currentTime + 4),
                    text: 'متن زیرنویس جدید فارسی',
                    panelId: null,
                    words: buildWordsForCue('متن زیرنویس جدید فارسی', currentTime, currentTime + 4),
                  };
                  onUpdateSubtitles([...project.subtitles, cue].sort((a, b) => a.startTime - b.startTime));
                }}
                className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[10px]"
              >
                + افزودن
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="جست‌وجو..."
                className="bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <input
                value={subReplace}
                onChange={(e) => setSubReplace(e.target.value)}
                placeholder="جایگزینی..."
                className="bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <button
                onClick={() => {
                  if (!subSearch) return;
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const next = c.text.replaceAll(subSearch, subReplace);
                      return { ...c, text: next, words: buildWordsForCue(next, c.startTime, c.endTime) };
                    })
                  );
                }}
                className="bg-[#1D2535] hover:bg-[#263046] rounded text-[10px]"
              >
                اعمال
              </button>
            </div>

            <div className="space-y-1.5">
              {project.subtitles.map((cue) => {
                const isActive = currentTime >= cue.startTime && currentTime <= cue.endTime;
                return (
                  <div
                    key={cue.id}
                    className={`p-2 rounded border space-y-1 ${
                      isActive ? 'bg-sky-500/10 border-sky-500/50' : 'bg-[#131722] border-[#1E2432]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <button
                        onClick={() => onSeek(cue.startTime)}
                        className="text-sky-400 hover:underline"
                      >
                        {formatShortTime(cue.startTime)} → {formatShortTime(cue.endTime)}
                      </button>
                      <button
                        onClick={() => onUpdateSubtitles(project.subtitles.filter((s) => s.id !== cue.id))}
                        className="text-[#64748B] hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <textarea
                      value={cue.text}
                      rows={2}
                      onChange={(e) => {
                        const text = e.target.value;
                        onUpdateSubtitles(
                          project.subtitles.map((s) =>
                            s.id === cue.id
                              ? { ...s, text, words: buildWordsForCue(text, s.startTime, s.endTime) }
                              : s
                          )
                        );
                      }}
                      className="w-full bg-[#0C0F16] border border-[#222938] rounded p-1.5 text-[11px] leading-snug outline-none resize-none focus:border-sky-500"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
