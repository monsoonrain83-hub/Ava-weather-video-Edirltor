import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  Captions,
  Download,
  Lock,
  Mic,
  Plus,
  RotateCcw,
  ShieldCheck,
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
import { alignmentSourceLabel, applyMeteorologyGlossary, buildWordsForCue, isCueActive } from '../utils/subtitles';

export type RightInspectorTab = 'panel' | 'color' | 'audio' | 'keyframes' | 'subtitles';

interface RightInspectorProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  selectedClipId: string | null;
  activeTab: RightInspectorTab;
  audioMeters: AudioMeterReadings;
  onChangeTab: (tab: RightInspectorTab) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>, record?: boolean) => void;
  onAddPanelKeyframe: (panelId: string, prop: AnimatableProp, value: number, easing?: EasingType) => void;
  onDeletePanelKeyframe: (panelId: string, prop: AnimatableProp, kfId: string) => void;
  onUpdateClipAudio: (clipId: string, patch: Partial<NonNullable<StudioProject['clips'][number]['audio']>>) => void;
  onUpdateMasterDb: (db: number) => void;
  onExportWav: () => void;
  onExportFramePng: () => void;
  onVoiceoverRecorded: (blob: Blob, duration: number) => void;
  onUpdateSubtitles: (cues: SubtitleCue[]) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStyle>) => void;
  onLinkSubtitleText: (clipId: string, text: string) => void;
  onImportSubtitleFile: (file: File) => void;
  onExportSubtitle: (fmt: 'srt' | 'vtt' | 'ass') => void;
  onUpdateSkillFrame: (patch: Partial<NonNullable<StudioProject['skillFrame']>>) => void;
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
  onLinkSubtitleText,
  onImportSubtitleFile,
  onExportSubtitle,
  onUpdateSkillFrame,
  onSeek,
}) => {
  const [kfProp, setKfProp] = useState<AnimatableProp>('zoom');
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');
  const [subSearch, setSubSearch] = useState('');
  const [subReplace, setSubReplace] = useState('');
  const [linkText, setLinkText] = useState('');
  const [linkClipId, setLinkClipId] = useState('');
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStartRef = useRef<number>(0);
  const subFileRef = useRef<HTMLInputElement>(null);

  const audibleClips = project.clips.filter((c) => !!c.audio);
  const linkedTarget = audibleClips.find((c) => c.id === (linkClipId || selectedClipId));

  const selectedPanel =
    project.panels.find((p) => p.id === selectedPanelId) || project.panels[0];

  const activeAudioClip =
    project.clips.find((c) => c.id === selectedClipId && c.audio) ||
    project.clips.find((c) => c.audio);

  const isCalibrated = !!selectedPanel?.calibratedMap;
  const paletteLocked = isCalibrated || !!selectedPanel?.scientificGuard;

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
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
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

  const tabs: Array<{ id: RightInspectorTab; label: string; icon: React.ReactNode }> = [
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

  const meterPct = (db: number) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  return (
    <aside className="flex flex-col h-full bg-white text-[#183b53] min-w-0 select-none border-r border-[#c2dfed]" dir="rtl">
      <div className="grid grid-cols-5 border-b border-[#c2dfed] bg-[#f8f9fd] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onChangeTab(t.id)}
            className={`py-2 px-1 flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-[#12618e] text-[#12618e] bg-white font-bold'
                : 'border-transparent text-[#50677b] hover:text-[#183b53] hover:bg-[#eaf3f9]/60'
            }`}
          >
            {t.icon}
            <span className="whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {activeTab === 'panel' && selectedPanel && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#50677b]">نام و عنوان داخل پنل</label>
              <input
                value={selectedPanel.labelTitle}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { labelTitle: e.target.value }, false)}
                className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-2 py-1.5 text-xs text-[#183b53] outline-none focus:border-[#12618e]"
              />
            </div>

            {isCalibrated && (
              <div className="flex items-center gap-1.5 text-[10px] text-[#08764e] bg-[#eaf8f1] border border-[#b4ddcb] rounded-lg p-2 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                آرشیو کالیبره‌شده فارس — مختصات WGS84 و رنگ قفل‌شده
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-[#50677b]">نقشه هواشناسی</label>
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
                      calibratedMap: undefined,
                    });
                  }}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-1 text-[11px] text-[#183b53] outline-none"
                >
                  {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((mk) => (
                    <option key={mk} value={mk}>
                      {MAP_ASSET_PATHS[mk].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#50677b]">گروه همگام (Linked)</label>
                <select
                  value={selectedPanel.linkedGroupId || ''}
                  onChange={(e) =>
                    onUpdatePanel(selectedPanel.id, { linkedGroupId: e.target.value || null })
                  }
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-1 text-[11px] text-[#183b53] outline-none"
                >
                  <option value="">مستقل</option>
                  <option value="group-A">گروه A (همگام)</option>
                  <option value="group-B">گروه B (همگام)</option>
                </select>
              </div>
            </div>

            {/* Independent Camera */}
            <div className="pt-2 border-t border-[#d9ebf4] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#12618e]">دوربین مستقل داخل پنل</span>
                <button
                  onClick={() => onAddPanelKeyframe(selectedPanel.id, 'zoom', selectedPanel.zoom, kfEasing)}
                  className="text-[10px] text-[#875000] font-semibold hover:underline"
                >
                  + کی‌فریم در {formatShortTime(currentTime)}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#50677b]">زوم محتوا</span>
                  <span className="font-mono-num font-semibold">{selectedPanel.zoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.05}
                  value={selectedPanel.zoom}
                  onChange={(e) => onUpdatePanel(selectedPanel.id, { zoom: Number(e.target.value) }, false)}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">Pan X</span>
                    <span className="font-mono-num">{selectedPanel.panX.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panX}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panX: Number(e.target.value) }, false)}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">Pan Y</span>
                    <span className="font-mono-num">{selectedPanel.panY.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panY}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panY: Number(e.target.value) }, false)}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#50677b]">چرخش (Rotation)</span>
                  <span className="font-mono-num">{selectedPanel.rotation}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedPanel.rotation}
                  onChange={(e) => onUpdatePanel(selectedPanel.id, { rotation: Number(e.target.value) }, false)}
                  className="w-full studio-slider"
                />
              </div>

              <button
                onClick={() => onUpdatePanel(selectedPanel.id, { zoom: 1, panX: 0, panY: 0, rotation: 0 })}
                className="w-full py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] text-[#183b53] font-medium flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>بازنشانی دوربین پنل</span>
              </button>
            </div>

            {/* Frame styling */}
            <div className="pt-2 border-t border-[#d9ebf4] space-y-2">
              <div className="text-xs font-bold text-[#183b53]">ظاهر کادر و ماسک</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">شفافیت</span>
                    <span className="font-mono-num">{Math.round(selectedPanel.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selectedPanel.opacity}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { opacity: Number(e.target.value) }, false)}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">گوشه گرد</span>
                    <span className="font-mono-num">{selectedPanel.borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    step={1}
                    value={selectedPanel.borderRadius}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderRadius: Number(e.target.value) }, false)}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#50677b]">رنگ و ضخامت حاشیه</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedPanel.borderWidth}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderWidth: Number(e.target.value) }, false)}
                    className="w-12 bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-0.5 font-mono-num text-[11px] text-[#183b53]"
                  />
                  <input
                    type="color"
                    value={selectedPanel.borderColor}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderColor: e.target.value }, false)}
                    className="w-6 h-6 rounded border border-[#c2dfed] bg-white cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showColorbar}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showColorbar: e.target.checked })}
                    className="accent-[#12618e]"
                  />
                  <span>نمایش کالربار علمی</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showGisOverlay}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showGisOverlay: e.target.checked })}
                    className="accent-[#08764e]"
                  />
                  <span>لایه GIS</span>
                </label>
              </div>
              <input
                value={selectedPanel.panelText || ''}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { panelText: e.target.value }, false)}
                placeholder="زیرنویس یا برچسب مستقل داخل پنل..."
                className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-2 py-1.5 text-xs text-[#183b53] outline-none focus:border-[#12618e]"
              />
            </div>

            {project.skillFrame?.enabled && (
              <div className="p-2.5 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] space-y-2">
                <div className="font-bold text-[#183b53]">قاب عمودی اسکیل</div>
                <input
                  value={project.skillFrame.headerTitle}
                  onChange={(e) => onUpdateSkillFrame({ headerTitle: e.target.value })}
                  placeholder="تیتر هدر"
                  className="w-full px-2 py-1 rounded border border-[#c2dfed] bg-white text-[11px]"
                />
                <input
                  value={project.skillFrame.headerChip}
                  onChange={(e) => onUpdateSkillFrame({ headerChip: e.target.value })}
                  placeholder="چیپ توضیحی"
                  className="w-full px-2 py-1 rounded border border-[#c2dfed] bg-white text-[11px]"
                />
                <input
                  value={project.skillFrame.footerBrand}
                  onChange={(e) => onUpdateSkillFrame({ footerBrand: e.target.value })}
                  placeholder="نام فوتر / برند"
                  className="w-full px-2 py-1 rounded border border-[#c2dfed] bg-white text-[11px]"
                />
                <button
                  onClick={() => onUpdateSkillFrame({ enabled: false })}
                  className="w-full py-1 rounded border border-[#c2dfed] bg-white text-[#a42d42] text-[10px] font-medium"
                >
                  غیرفعال کردن قاب عمودی
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'color' && selectedPanel && (
          <div className="space-y-3">
            <div
              className={`p-2.5 rounded-lg border space-y-1 ${
                paletteLocked
                  ? 'border-[#b4ddcb] bg-[#eaf8f1] text-[#08764e]'
                  : 'border-[#e6c486] bg-[#fff7e6] text-[#875000]'
              }`}
            >
              <div className="flex items-center justify-between font-bold text-[11px]">
                <span className="flex items-center gap-1.5">
                  {isCalibrated ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  حفاظت علمی کالربار
                </span>
                {!isCalibrated && (
                  <input
                    type="checkbox"
                    checked={selectedPanel.scientificGuard}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { scientificGuard: e.target.checked })}
                    className="accent-[#08764e]"
                  />
                )}
              </div>
              <p className="text-[10px] leading-relaxed">
                {isCalibrated
                  ? 'رنگ و افکت برای نقشهٔ کالیبره‌شده فارس به‌صورت دائمی قفل است تا دادهٔ علمی تغییر نکند.'
                  : paletteLocked
                    ? 'جلوگیری از تغییر ناخواسته مقادیر نقشه. برای ویرایش تیک را بردارید.'
                    : 'هشدار: تغییر رنگ ممکن است خوانش علمی نقشه را نادرست کند.'}
              </p>
            </div>

            <div className={`space-y-1 ${paletteLocked ? 'opacity-50 pointer-events-none' : ''}`}>
              <label className="text-[11px] font-medium text-[#50677b]">افکت بصری پنل</label>
              <select
                disabled={paletteLocked}
                value={selectedPanel.effect}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { effect: e.target.value as EffectType })}
                className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-2 py-1.5 text-xs text-[#183b53] outline-none"
              >
                <option value="none">بدون افکت</option>
                <option value="gaussian-blur">تاری گاوسی</option>
                <option value="vignette">وینیت سینمایی</option>
                <option value="sharpen">وضوح‌افزایی</option>
                <option value="glow">درخشش نرم</option>
              </select>
            </div>

            <div className={`space-y-2.5 ${paletteLocked ? 'opacity-50 pointer-events-none' : ''}`}>
              {SLIDER_FIELDS.map((field) => (
                <div key={field.key}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#50677b]">{field.label}</span>
                    <span className="font-mono-num text-[#183b53] font-medium">{selectedPanel.adjustments[field.key]}</span>
                  </div>
                  <input
                    type="range"
                    disabled={paletteLocked}
                    min={field.min}
                    max={field.max}
                    value={selectedPanel.adjustments[field.key]}
                    onChange={(e) =>
                      onUpdatePanel(
                        selectedPanel.id,
                        {
                          adjustments: {
                            ...selectedPanel.adjustments,
                            [field.key]: Number(e.target.value),
                          },
                        },
                        false
                      )
                    }
                    className="w-full studio-slider"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#d9ebf4]">
              <button
                onClick={() =>
                  onUpdatePanel(selectedPanel.id, {
                    adjustments: { ...DEFAULT_ADJUSTMENTS },
                    effect: 'none',
                    scientificGuard: true,
                  })
                }
                className="py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-xs text-[#183b53] font-medium"
              >
                بازگشت به اصل
              </button>
              <button
                onClick={onExportFramePng}
                className="py-1.5 rounded-lg bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-xs text-[#12618e] font-semibold"
              >
                خروجی فریم PNG
              </button>
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="space-y-3">
            {/* Measured PCM peak and RMS */}
            <div className="p-2.5 rounded-lg bg-[#f8f9fd] border border-[#c2dfed] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#183b53]">سطح واقعی صدا (PCM)</span>
                <span className={`font-mono-num font-semibold ${audioMeters.clipping ? 'text-[#a42d42]' : 'text-[#08764e]'}`}>
                  Peak {audioMeters.peakDb.toFixed(1)} · RMS {audioMeters.rmsDb.toFixed(1)} dB
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 bg-[#dcebf5] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      audioMeters.clipping ? 'bg-[#a42d42]' : audioMeters.peakDb > -8 ? 'bg-[#875000]' : 'bg-[#08764e]'
                    }`}
                    style={{ width: `${meterPct(audioMeters.peakDb)}%` }}
                  />
                </div>
                <div className="h-1.5 bg-[#dcebf5] rounded-full overflow-hidden">
                  <div className="h-full bg-[#12618e] transition-all duration-75" style={{ width: `${meterPct(audioMeters.rmsDb)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#50677b]">ولوم مستر (Master)</span>
                  <span className="font-mono-num font-semibold">{project.audioMasterDb.toFixed(1)} dB</span>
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

            {activeAudioClip && activeAudioClip.audio ? (
              <div className="space-y-2.5 pt-1 border-t border-[#d9ebf4]">
                <div className="text-[11px] font-bold text-[#12618e] truncate">
                  {activeAudioClip.name}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">حجم صوت (dB)</span>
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
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#50677b]">پنینگ (L/R)</span>
                    <span className="font-mono-num">{activeAudioClip.audio.pan.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={activeAudioClip.audio.pan}
                    onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { pan: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#50677b]">Fade In</span>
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
                      <span className="text-[#50677b]">Fade Out</span>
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
                  <label className="text-[10px] text-[#50677b]">فیلتر رنگ صدا</label>
                  <select
                    value={activeAudioClip.audio.voiceFilter}
                    onChange={(e) =>
                      onUpdateClipAudio(activeAudioClip.id, {
                        voiceFilter: e.target.value as NonNullable<StudioProject['clips'][number]['audio']>['voiceFilter'],
                      })
                    }
                    className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-2 py-1 text-xs text-[#183b53] outline-none"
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
                      <div className="text-[10px] text-[#50677b]">{['بم', 'میانی', 'زیر'][i]}</div>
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
                      className="accent-[#12618e]"
                    />
                    <span>کمپرسور</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeAudioClip.audio.duckingEnabled}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { duckingEnabled: e.target.checked })}
                      className="accent-[#875000]"
                    />
                    <span>Auto-Ducking</span>
                  </label>
                </div>
                {activeAudioClip.audio.duckingEnabled && (
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#50677b]">کاهش هنگام گفتار</span>
                      <span className="font-mono-num">{activeAudioClip.audio.duckingAmountDb} dB</span>
                    </div>
                    <input
                      type="range"
                      min={-24}
                      max={-2}
                      step={1}
                      value={activeAudioClip.audio.duckingAmountDb}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { duckingAmountDb: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                )}
                <button
                  onClick={() => void previewAudioEffectChain(activeAudioClip.audio || DEFAULT_AUDIO_EFFECTS)}
                  className="w-full py-1.5 rounded-lg bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-xs text-[#12618e] font-semibold"
                >
                  پیش‌نمایش زنجیره افکت صوتی
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-[#d9ebf4] bg-[#f8f9fd] text-[11px] text-[#50677b] text-center">
                یک کلیپ صوتی یا ویدئویی روی تایم‌لاین اضافه یا انتخاب کنید تا کنترل‌های اکولایزر و Auto-Ducking باز شود.
              </div>
            )}

            <div className="pt-2 border-t border-[#d9ebf4] grid grid-cols-2 gap-2">
              <button
                onClick={() => void toggleMicRecord()}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border ${
                  recording
                    ? 'bg-[#fbe9ec] text-[#a42d42] border-[#a42d42]'
                    : 'bg-[#f8f9fd] hover:bg-[#eaf3f9] text-[#183b53] border-[#c2dfed]'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#a42d42]" />}
                <span>{recording ? 'توقف ضبط' : 'ضبط گویندگی'}</span>
              </button>
              <button
                onClick={onExportWav}
                className="py-2 rounded-lg bg-[#eaf8f1] hover:bg-[#d7f0e3] border border-[#b4ddcb] text-[#08764e] text-xs font-semibold flex items-center justify-center gap-1.5"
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
                <label className="text-[10px] text-[#50677b]">پارامتر انیمیشن</label>
                <select
                  value={kfProp}
                  onChange={(e) => setKfProp(e.target.value as AnimatableProp)}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-1.5 py-1 text-xs text-[#183b53] outline-none"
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
                <label className="text-[10px] text-[#50677b]">منحنی حرکت (Easing)</label>
                <select
                  value={kfEasing}
                  onChange={(e) => setKfEasing(e.target.value as EasingType)}
                  className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg px-1.5 py-1 text-xs text-[#183b53] outline-none"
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
            <div className="p-2.5 rounded-lg bg-[#f8f9fd] border border-[#c2dfed]">
              <div className="text-[10px] font-semibold text-[#50677b] mb-1">نمودار شتاب (Graph Editor)</div>
              <svg viewBox="0 0 180 100" className="w-full h-24">
                <line x1="10" y1="90" x2="170" y2="90" stroke="#c2dfed" strokeWidth="1" />
                <line x1="10" y1="10" x2="10" y2="90" stroke="#c2dfed" strokeWidth="1" />
                <line x1="10" y1="50" x2="170" y2="50" stroke="#c2dfed" strokeWidth="0.6" strokeDasharray="3 3" />
                <path d={bezierPath} fill="none" stroke="#12618e" strokeWidth="2.5" />
                <circle cx="10" cy="90" r="4" fill="#875000" />
                <circle cx="170" cy="10" r="4" fill="#875000" />
              </svg>
            </div>

            <button
              onClick={() => onAddPanelKeyframe(selectedPanel.id, kfProp, getPanelPropVal(selectedPanel, kfProp), kfEasing)}
              className="w-full py-1.5 rounded-lg bg-[#fff7e6] hover:bg-[#feeccd] border border-[#d9a043] text-[#875000] text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت کی‌فریم در {formatShortTime(currentTime)}</span>
            </button>

            <div className="space-y-1.5">
              {activeKfs.length === 0 ? (
                <div className="text-[11px] text-[#647b8f] text-center py-4">
                  کی‌فریمی برای این پارامتر ثبت نشده است.
                </div>
              ) : (
                [...activeKfs]
                  .sort((a, b) => a.time - b.time)
                  .map((kf) => (
                    <div
                      key={kf.id}
                      onClick={() => onSeek(kf.time)}
                      className="p-2 rounded-lg bg-[#f8f9fd] border border-[#c2dfed] hover:border-[#875000] flex items-center justify-between gap-2 cursor-pointer text-[11px]"
                    >
                      <span className="font-mono-num text-[#875000] font-semibold">{formatShortTime(kf.time)}</span>
                      <span className="font-mono-num text-[#183b53]">{kf.value.toFixed(2)}</span>
                      <span className="text-[#50677b]">{kf.easing}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePanelKeyframe(selectedPanel.id, kfProp, kf.id);
                        }}
                        className="text-[#50677b] hover:text-[#a42d42]"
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
            <div className="grid grid-cols-4 gap-1">
              <button
                onClick={() => subFileRef.current?.click()}
                className="py-1.5 rounded bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-[#12618e] text-[10px] font-semibold flex items-center justify-center gap-0.5"
              >
                <Upload className="w-3 h-3" />
                <span>ورود</span>
              </button>
              <button
                onClick={() => onExportSubtitle('srt')}
                className="py-1.5 rounded bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[10px] font-mono-num font-semibold"
              >
                SRT
              </button>
              <button
                onClick={() => onExportSubtitle('vtt')}
                className="py-1.5 rounded bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[10px] font-mono-num font-semibold"
              >
                VTT
              </button>
              <button
                onClick={() => onExportSubtitle('ass')}
                className="py-1.5 rounded bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[10px] font-mono-num font-semibold"
              >
                ASS
              </button>
            </div>

            <details className="p-2 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] text-xs space-y-2">
              <summary className="cursor-pointer font-semibold text-[#12618e]">اتصال زیرنویس به گویندگی یا ویدئو</summary>
              <select
                aria-label="کلیپ مقصد زیرنویس"
                value={linkedTarget?.id || ''}
                className="w-full mt-1.5 bg-white border border-[#c2dfed] rounded p-1 text-[11px]"
                onChange={(e) => setLinkClipId(e.target.value)}
              >
                <option value="">کلیپ صدادار را انتخاب کنید</option>
                {audibleClips.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {formatShortTime(c.startTime)}
                  </option>
                ))}
              </select>
              <textarea
                aria-label="متن SRT یا VTT زمان‌بندی‌شده"
                rows={3}
                dir="auto"
                value={linkText}
                maxLength={1_000_000}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="متن SRT یا VTT زمان‌بندی‌شده را اینجا بچسبانید..."
                className="w-full bg-white border border-[#c2dfed] rounded p-1.5 text-[11px]"
              />
              <button
                type="button"
                disabled={!linkedTarget || !linkText.trim()}
                className="w-full rounded bg-[#12618e] hover:bg-[#0e4e73] text-white font-semibold px-2 py-1.5 text-[11px] disabled:opacity-45"
                onClick={() => {
                  if (linkedTarget) onLinkSubtitleText(linkedTarget.id, linkText);
                }}
              >
                اتصال زمان‌های زیرنویس به کلیپ
              </button>
            </details>

            <div className="p-2 rounded-lg bg-[#f8f9fd] border border-[#c2dfed] space-y-1.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#50677b]">اندازه فونت</span>
                    <span className="font-mono-num">{project.subtitleStyle.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={22}
                    max={72}
                    value={project.subtitleStyle.fontSize}
                    onChange={(e) => onUpdateSubtitleStyle({ fontSize: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#50677b]">موقعیت عمودی</span>
                    <span className="font-mono-num">{project.subtitleStyle.positionY.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={0.94}
                    step={0.01}
                    value={project.subtitleStyle.positionY}
                    onChange={(e) => onUpdateSubtitleStyle({ positionY: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 text-[10px]">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.subtitleStyle.karaokeMode}
                    onChange={(e) => onUpdateSubtitleStyle({ karaokeMode: e.target.checked })}
                    className="accent-[#12618e]"
                  />
                  <span>Karaoke</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.subtitleStyle.showBilingual}
                    onChange={(e) => onUpdateSubtitleStyle({ showBilingual: e.target.checked })}
                    className="accent-[#12618e]"
                  />
                  <span>دوزبانه</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.subtitleStyle.persianDigits}
                    onChange={(e) => onUpdateSubtitleStyle({ persianDigits: e.target.checked })}
                    className="accent-[#12618e]"
                  />
                  <span>اعداد فارسی</span>
                </label>
              </div>
            </div>

            <div className="flex gap-1">
              <button
                onClick={() =>
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const text = applyMeteorologyGlossary(c.text);
                      return {
                        ...c,
                        text,
                        words: buildWordsForCue(text, c.startTime, c.endTime, c.timingEstimated ?? true),
                      };
                    })
                  )
                }
                className="flex-1 py-1.5 rounded bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-[#12618e] font-semibold text-[10px]"
              >
                اصلاح لغات هواشناسی
              </button>
              <button
                onClick={() => {
                  const start = currentTime;
                  const end = Math.min(project.duration, currentTime + 4);
                  const cue: SubtitleCue = {
                    id: makeId('sub'),
                    startTime: start,
                    endTime: end,
                    text: 'متن زیرنویس جدید فارسی',
                    panelId: null,
                    alignmentSource: 'manual',
                    timingEstimated: true,
                    words: buildWordsForCue('متن زیرنویس جدید فارسی', start, end, true),
                  };
                  onUpdateSubtitles([...project.subtitles, cue].sort((a, b) => a.startTime - b.startTime));
                }}
                className="px-2.5 py-1.5 rounded bg-[#eaf8f1] hover:bg-[#d7f0e3] border border-[#b4ddcb] text-[#08764e] font-semibold text-[10px]"
              >
                + افزودن
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="جست‌وجو..."
                className="bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <input
                value={subReplace}
                onChange={(e) => setSubReplace(e.target.value)}
                placeholder="جایگزینی..."
                className="bg-[#f8f9fd] border border-[#c2dfed] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <button
                onClick={() => {
                  if (!subSearch) return;
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const next = c.text.replaceAll(subSearch, subReplace);
                      return {
                        ...c,
                        text: next,
                        words: buildWordsForCue(next, c.startTime, c.endTime, c.timingEstimated ?? true),
                      };
                    })
                  );
                }}
                className="bg-[#eaf3f9] hover:bg-[#dcebf5] border border-[#c2dfed] rounded text-[10px] font-semibold text-[#183b53]"
              >
                اعمال
              </button>
            </div>

            <div className="space-y-1.5">
              {project.subtitles.map((cue) => {
                const isActive = isCueActive(cue, currentTime);
                const estimated = cue.alignmentSource === 'estimated';
                return (
                  <div
                    key={cue.id}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isActive
                        ? 'bg-[#e3f1f9] border-[#12618e]'
                        : estimated
                          ? 'bg-[#fffaf0] border-[#e6c486]'
                          : 'bg-[#f8f9fd] border-[#c2dfed]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <button
                        onClick={() => onSeek(cue.startTime)}
                        className="text-[#12618e] hover:underline font-semibold"
                      >
                        {formatShortTime(cue.startTime)} → {formatShortTime(cue.endTime)}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-sans font-semibold ${estimated ? 'text-[#875000]' : 'text-[#0e697b]'}`}
                          title={alignmentSourceLabel(cue.alignmentSource)}
                        >
                          {estimated ? (
                            <span className="inline-flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              تخمینی
                            </span>
                          ) : cue.alignmentSource === 'manual' ? (
                            'دستی'
                          ) : (
                            'SRT'
                          )}
                        </span>
                        <button
                          onClick={() => onUpdateSubtitles(project.subtitles.filter((s) => s.id !== cue.id))}
                          className="text-[#50677b] hover:text-[#a42d42]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={cue.text}
                      rows={2}
                      onChange={(e) => {
                        const text = e.target.value;
                        onUpdateSubtitles(
                          project.subtitles.map((s) =>
                            s.id === cue.id
                              ? {
                                  ...s,
                                  text,
                                  alignmentSource: 'manual',
                                  timingEstimated: true,
                                  words: buildWordsForCue(text, s.startTime, s.endTime, true),
                                }
                              : s
                          )
                        );
                      }}
                      className="w-full bg-white border border-[#d9ebf4] rounded p-1.5 text-[11px] text-[#183b53] leading-snug outline-none resize-none focus:border-[#12618e]"
                    />
                    <button
                      onClick={() =>
                        onUpdateSubtitles(
                          project.subtitles.map((s) =>
                            s.id === cue.id
                              ? {
                                  ...s,
                                  text: applyMeteorologyGlossary(s.text),
                                  words: buildWordsForCue(
                                    applyMeteorologyGlossary(s.text),
                                    s.startTime,
                                    s.endTime,
                                    s.timingEstimated ?? true
                                  ),
                                }
                              : s
                          )
                        )
                      }
                      className="text-[10px] text-[#12618e] hover:underline"
                    >
                      اصلاح اصطلاحات هواشناسی
                    </button>
                  </div>
                );
              })}
              {project.subtitles.length === 0 && (
                <div className="text-center text-[11px] text-[#647b8f] py-4">
                  هنوز خط زیرنویسی اضافه نشده است.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
