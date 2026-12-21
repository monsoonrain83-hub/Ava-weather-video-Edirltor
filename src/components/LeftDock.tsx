import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  FileAudio,
  FileImage,
  FileVideo,
  FolderOpen,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Map as MapIcon,
  Mic,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
  Upload,
} from 'lucide-react';
import { BULLETIN_TEMPLATES, BulletinTemplate } from '../data/defaultProject';
import { FARS_CITIES } from '../data/gisData';
import {
  AIActionPayload,
  AIResponsePayload,
  GisLayerConfig,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  MapAssetKey,
  MediaAsset,
  SkillEventKind,
  SkillTimelineEvent,
  StudioProject,
  SubtitleCue,
  ViewportPanel,
} from '../types/studio';
import { analyzeAudioSilences } from '../utils/audioEngine';
import { formatBytes, formatShortTime, makeId } from '../utils/formatters';
import { LOCAL_QUICK_COMMANDS, localEditCommands } from '../utils/localEditCommands';
import {
  SKILL_REF_FARS_PIXELS_1652,
  alignLinesToSilencesEstimated,
  buildSkillScenarioUpdate,
  extractLinesFromSrtText,
  titleContainsDigits,
} from '../utils/weatherSkill';

export type LeftDockTab = 'media' | 'layouts' | 'gis' | 'templates' | 'ai';

interface LeftDockProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  activeTab: LeftDockTab;
  recording: boolean;
  onChangeTab: (tab: LeftDockTab) => void;
  onSelectPanel: (id: string) => void;
  onAddPanel: () => void;
  onDuplicatePanel: (id: string) => void;
  onDeletePanel: (id: string) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>, record?: boolean) => void;
  onApplyLayoutPreset: (preset: LayoutPresetKey, createScene?: boolean, length?: number, transition?: number) => void;
  onToggleLinkedPanels: (enabled: boolean) => void;
  onToggleGisLayer: (id: string, patch: Partial<GisLayerConfig>) => void;
  onImportGeoJson: (raw: string) => void;
  onImportFiles: (files: FileList) => void;
  onRelinkAsset: (assetId: string, file: File) => void;
  onAssignAssetToPanel: (asset: MediaAsset) => void;
  onAddTimedMedia: (asset: MediaAsset) => void;
  onAddVideoSound: (asset: MediaAsset) => void;
  onAddTextClip: (text?: string) => void;
  onSetVerifiedMap: () => void;
  onApplyTemplate: (tpl: BulletinTemplate) => void;
  onApplySkillScenario: (patch: Partial<StudioProject>) => void;
  onAddSkillEvent: (ev: SkillTimelineEvent) => void;
  onRemoveSkillEvent: (id: string) => void;
  onReplaceSubtitles: (cues: SubtitleCue[]) => void;
  onApplyAiAction: (action: AIActionPayload) => void;
  onApplyAllAiActions: (actions: AIActionPayload[]) => void;
  onSelectMapKey: (mapKey: MapAssetKey) => void;
  onOpenWeatherMotion: () => void;
  onStartVoiceover: () => void;
  onStopVoiceover: () => void;
}

const LAYOUT_PRESETS: Array<{ key: LayoutPresetKey; label: string; cols: number }> = [
  { key: 'single', label: '۱ پنل تمام‌صفحه', cols: 1 },
  { key: 'split_h', label: '۲ پنل افقی', cols: 2 },
  { key: 'split_v', label: '۲ پنل عمودی', cols: 2 },
  { key: 'triple', label: '۳ پنل ترکیبی', cols: 3 },
  { key: 'quad', label: '۴ پنل شبکه‌ای', cols: 4 },
  { key: 'pip', label: 'تصویر در تصویر (PiP)', cols: 2 },
  { key: 'asymmetric', label: 'نامتقارن GIS', cols: 3 },
  { key: 'five_grid', label: '۵ پنل تخصصی', cols: 5 },
];

const SKILL_EVENT_KINDS: Array<{ value: SkillEventKind; label: string }> = [
  { value: 'city', label: 'نشانگر شهر' },
  { value: 'badge', label: 'نشان متنی بالا' },
  { value: 'closed_cell', label: 'حلقه سلول بسته' },
  { value: 'arrow', label: 'فلش حرکت سامانه' },
  { value: 'gust', label: 'جلوه وزش باد' },
  { value: 'frost', label: 'جلوه یخبندان' },
];

export const LeftDock: React.FC<LeftDockProps> = ({
  project,
  currentTime,
  selectedPanelId,
  activeTab,
  recording,
  onChangeTab,
  onSelectPanel,
  onAddPanel,
  onDuplicatePanel,
  onDeletePanel,
  onUpdatePanel,
  onApplyLayoutPreset,
  onToggleLinkedPanels,
  onToggleGisLayer,
  onImportGeoJson,
  onImportFiles,
  onRelinkAsset,
  onAssignAssetToPanel,
  onAddTimedMedia,
  onAddVideoSound,
  onAddTextClip,
  onSetVerifiedMap,
  onApplyTemplate,
  onApplySkillScenario,
  onAddSkillEvent,
  onRemoveSkillEvent,
  onReplaceSubtitles,
  onApplyAiAction,
  onApplyAllAiActions,
  onSelectMapKey,
  onOpenWeatherMotion,
  onStartVoiceover,
  onStopVoiceover,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const relinkInputRef = useRef<HTMLInputElement>(null);
  const geoInputRef = useRef<HTMLInputElement>(null);
  const srtAlignInputRef = useRef<HTMLInputElement>(null);

  const [relinkTargetId, setRelinkTargetId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('همه');
  const [scenePreset, setScenePreset] = useState<LayoutPresetKey>('quad');
  const [sceneLength, setSceneLength] = useState(8);
  const [sceneTransition, setSceneTransition] = useState(0.75);
  const [templateSubTab, setTemplateSubTab] = useState<'presets' | 'skill'>('presets');

  // Local AI command state
  const [aiInput, setAiInput] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<AIResponsePayload | null>(null);

  // Weather Skill scenario builder state
  const [skillTitle, setSkillTitle] = useState(project.skillFrame?.headerTitle || 'پایش سامانه بارشی فارس');
  const [skillChip, setSkillChip] = useState(project.skillFrame?.headerChip || 'نقشه قابل ویرایش · عمودی');
  const [skillFooter, setSkillFooter] = useState(project.skillFrame?.footerBrand || 'آوا استودیو');
  const [skillDuration, setSkillDuration] = useState<number>(Math.max(20, Math.round(project.duration)));
  const [skillUseCalibrated, setSkillUseCalibrated] = useState(true);
  const [silenceThresholdDb, setSilenceThresholdDb] = useState(-34);
  const [silenceMinSec, setSilenceMinSec] = useState(0.2);
  const [silenceSummary, setSilenceSummary] = useState('');
  const [detectedSilences, setDetectedSilences] = useState<Array<{ start: number; end: number }>>([]);
  const [detectedAudioDur, setDetectedAudioDur] = useState<number>(0);
  const [analyzingSilence, setAnalyzingSilence] = useState(false);

  const [newEvKind, setNewEvKind] = useState<SkillEventKind>('city');
  const [newEvCity, setNewEvCity] = useState('شیراز');
  const [newEvLabel, setNewEvLabel] = useState('نکته کلیدی');

  const activePanel = project.panels.find((p) => p.id === selectedPanelId) || project.panels[0];
  const isLinked = project.panels.filter((p) => !!p.linkedGroupId).length >= 2;

  const folders = useMemo(() => {
    const s = new Set<string>(['همه']);
    project.mediaAssets.forEach((a) => s.add(a.folder));
    return Array.from(s);
  }, [project.mediaAssets]);

  const filteredAssets = useMemo(() => {
    return project.mediaAssets.filter((a) => {
      if (folderFilter !== 'همه' && a.folder !== folderFilter) return false;
      if (search.trim() && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [project.mediaAssets, folderFilter, search]);

  const audioAssets = useMemo(
    () => project.mediaAssets.filter((a) => a.kind === 'audio' && !!a.url),
    [project.mediaAssets]
  );

  const titleHasDigit = titleContainsDigits(skillTitle);

  const sendAiCommand = (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text) return;
    const response = localEditCommands(text, currentTime);
    setAiResponse(response);
    setAiError(response ? null : 'این دستور در حالت محلی پشتیبانی نمی‌شود. از یکی از نمونه‌ها شروع کن.');
  };

  const handleDetectSilences = async (asset: MediaAsset) => {
    setAnalyzingSilence(true);
    setSilenceSummary('در حال تحلیل محلی انرژی صوت (RMS)…');
    try {
      const res = await analyzeAudioSilences(asset.url, silenceThresholdDb, silenceMinSec);
      if (!res) {
        setSilenceSummary('خواندن فایل صوتی ممکن نشد. فایل را دوباره متصل کنید.');
        return;
      }
      setDetectedSilences(res.silences);
      setDetectedAudioDur(res.duration);
      setSkillDuration(Math.max(12, Math.ceil(res.duration + 1.5)));
      setSilenceSummary(
        `تشخیص انجام شد: ${res.silences.length} مکث در ${formatShortTime(res.duration)} (آستانه ${silenceThresholdDb}dB، حداقل ${silenceMinSec}s).`
      );
    } finally {
      setAnalyzingSilence(false);
    }
  };

  const handleAlignSrtFile = async (file: File) => {
    const raw = await file.text();
    const lines = extractLinesFromSrtText(raw);
    if (!lines.length) {
      setSilenceSummary('خط معتبری در فایل SRT پیدا نشد.');
      return;
    }
    const targetDur = detectedAudioDur > 0 ? detectedAudioDur : project.duration;
    const cues = alignLinesToSilencesEstimated(lines, targetDur, detectedSilences);
    onReplaceSubtitles(cues);
    setSilenceSummary(
      `${cues.length} خط زیرنویس با هم‌ترازی هجایی و مکث اضافه شد (برچسب‌خورده به‌عنوان «تخمینی»).`
    );
  };

  const tabs: Array<{ id: LeftDockTab; label: string; icon: React.ReactNode }> = [
    { id: 'media', label: 'رسانه', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'layouts', label: 'پنل‌ها', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'gis', label: 'GIS', icon: <MapIcon className="w-3.5 h-3.5" /> },
    { id: 'templates', label: 'قالب', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'ai', label: 'هوشمند', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="flex flex-col h-full bg-white text-[#183b53] min-w-0 select-none border-l border-[#c2dfed]" dir="rtl">
      {/* Compact Icon+Text Tab Strip */}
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

      {/* Hidden Shared File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*,.srt,.vtt,.ass,.geojson,.json,.kml,.gpx"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onImportFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />
      <input
        ref={relinkInputRef}
        type="file"
        accept="video/*,audio/*,image/*,.gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && relinkTargetId) onRelinkAsset(relinkTargetId, f);
          setRelinkTargetId(null);
          e.target.value = '';
        }}
      />
      <input
        ref={geoInputRef}
        type="file"
        accept=".geojson,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) onImportGeoJson(await f.text());
          e.target.value = '';
        }}
      />
      <input
        ref={srtAlignInputRef}
        type="file"
        accept=".srt,.vtt,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAlignSrtFile(f);
          e.target.value = '';
        }}
      />

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {activeTab === 'media' && (
          <>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>ورود فایل (ویدئو، صوت، GIF، GeoJSON، SRT)</span>
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={recording ? onStopVoiceover : onStartVoiceover}
                className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition ${
                  recording
                    ? 'bg-[#fbe9ec] border-[#a42d42] text-[#a42d42]'
                    : 'bg-[#f8f9fd] border-[#c2dfed] text-[#183b53] hover:bg-[#eaf3f9]'
                }`}
              >
                {recording ? <Square className="w-3 h-3" /> : <Mic className="w-3 h-3 text-[#a42d42]" />}
                <span>{recording ? 'توقف' : 'ضبط صدا'}</span>
              </button>
              <button
                onClick={() => onAddTextClip('تیتر جدید بولتن هواشناسی')}
                className="py-1.5 px-1.5 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] hover:bg-[#eaf3f9] text-[#183b53] text-[11px] font-medium flex items-center justify-center gap-1"
              >
                <Type className="w-3 h-3 text-[#875000]" />
                <span>تیتر</span>
              </button>
              <button
                onClick={onOpenWeatherMotion}
                className="py-1.5 px-1.5 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] hover:bg-[#eaf3f9] text-[#183b53] text-[11px] font-medium flex items-center justify-center gap-1"
              >
                <PlayCircle className="w-3 h-3 text-[#0e697b]" />
                <span>موشن</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#647b8f] absolute right-2.5 top-2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جست‌وجو در کتابخانه رسانه..."
                className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg pr-8 pl-2 py-1.5 text-xs outline-none focus:border-[#12618e]"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {folders.map((f) => (
                <button
                  key={f}
                  onClick={() => setFolderFilter(f)}
                  className={`px-2 py-1 rounded text-[11px] whitespace-nowrap shrink-0 transition-colors border ${
                    folderFilter === f
                      ? 'bg-[#e3f1f9] border-[#78b3d6] text-[#12618e] font-semibold'
                      : 'bg-[#f8f9fd] border-transparent text-[#50677b] hover:bg-[#eaf3f9]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[#50677b] flex items-center justify-between">
                <span className="font-semibold text-[#183b53]">نقشه‌ها و رسانه‌ها ({filteredAssets.length})</span>
                <span>کلیک = اعمال روی پنل</span>
              </div>
              {filteredAssets.length === 0 && (
                <div className="text-[11px] text-[#50677b] bg-[#f8f9fd] border border-[#d9ebf4] rounded-lg p-2.5 leading-relaxed">
                  هنوز فایلی اضافه نشده است. پس از تازه‌سازی صفحه، فقط تنظیمات باقی می‌ماند و فایل‌های محلی با دکمه «اتصال مجدد» بازیابی می‌شوند.
                </div>
              )}
              {filteredAssets.map((asset) => {
                const missing = !asset.url;
                return (
                  <div
                    key={asset.id}
                    onClick={() => {
                      if (!missing) onAssignAssetToPanel(asset);
                    }}
                    className={`p-2 rounded-lg border flex items-start gap-2.5 transition-colors ${
                      missing
                        ? 'bg-[#fffaf0] border-[#e6c486]'
                        : 'bg-[#f8f9fd] hover:bg-white border-[#c2dfed] cursor-pointer'
                    }`}
                  >
                    {!missing && (asset.kind === 'image' || asset.kind === 'gif' || asset.kind === 'map') ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-9 rounded object-cover border border-[#c2dfed] shrink-0 bg-[#0f172a]"
                      />
                    ) : (
                      <div className="w-12 h-9 rounded bg-[#eaf3f9] border border-[#c2dfed] flex items-center justify-center text-[#12618e] shrink-0">
                        {asset.kind === 'audio' ? (
                          <FileAudio className="w-4 h-4" />
                        ) : asset.kind === 'video' ? (
                          <FileVideo className="w-4 h-4" />
                        ) : (
                          <FileImage className="w-4 h-4" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-semibold truncate text-[#183b53]">{asset.name}</div>
                      <div className="text-[10px] text-[#50677b] truncate font-mono-num">
                        {formatBytes(asset.sizeBytes)}
                        {asset.validTime ? ` · ${asset.validTime}` : ''}
                        {asset.duration ? ` · ${formatShortTime(asset.duration)}` : ''}
                      </div>

                      {missing ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRelinkTargetId(asset.id);
                            relinkInputRef.current?.click();
                          }}
                          className="w-full flex items-center justify-center gap-1 py-1 rounded border border-[#d9a043] bg-white hover:bg-[#fff3d6] text-[#875000] font-semibold text-[10px]"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>اتصال مجدد فایل محلی</span>
                        </button>
                      ) : (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5">
                          {['map', 'image', 'gif', 'video'].includes(asset.kind) && (
                            <button
                              type="button"
                              className="text-[10px] text-[#12618e] hover:underline font-medium"
                              onClick={(event) => {
                                event.stopPropagation();
                                onAddTimedMedia(asset);
                              }}
                            >
                              گذاشتن روی تایم‌لاین پنل
                            </button>
                          )}
                          {asset.kind === 'audio' && (
                            <button
                              type="button"
                              className="text-[10px] text-[#08764e] hover:underline font-medium"
                              onClick={(event) => {
                                event.stopPropagation();
                                onAddTimedMedia(asset);
                              }}
                            >
                              افزودن به تایم‌لاین صوت
                            </button>
                          )}
                          {asset.kind === 'video' && (
                            <button
                              type="button"
                              className="text-[10px] text-[#0e697b] hover:underline font-medium"
                              onClick={(event) => {
                                event.stopPropagation();
                                onAddVideoSound(asset);
                              }}
                            >
                              افزودن صدای ویدئو به تایم‌لاین
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#d9ebf4] space-y-1.5">
              <div className="text-[11px] font-semibold text-[#50677b]">تغییر سریع نقشه پنل فعال</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => onSelectMapKey(key)}
                    className="px-2 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] text-[#183b53] text-right truncate transition-colors"
                  >
                    {MAP_ASSET_PATHS[key].label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'layouts' && (
          <>
            <div className="space-y-2">
              <button
                onClick={() => onToggleLinkedPanels(!isLinked)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-[11px] font-semibold transition ${
                  isLinked
                    ? 'border-[#12618e] bg-[#e3f1f9] text-[#12618e]'
                    : 'border-[#c2dfed] bg-[#f8f9fd] text-[#183b53] hover:bg-[#eaf3f9]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  همگام‌سازی دوربین دو پنل (Linked View)
                </span>
                <span className="text-[10px]">{isLinked ? 'فعال' : 'خاموش'}</span>
              </button>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#183b53]">چیدمان کادرهای مستقل</span>
                <span className="text-[10px] text-[#50677b]">انیمیشنی</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_PRESETS.map((lp) => (
                  <button
                    key={lp.key}
                    onClick={() => onApplyLayoutPreset(lp.key, false)}
                    className="px-2 py-2 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] text-[#183b53] text-right flex items-center justify-between gap-1 transition-colors"
                  >
                    <span className="truncate">{lp.label}</span>
                    <span className="font-mono-num text-[10px] text-[#12618e] font-bold shrink-0">{lp.cols}</span>
                  </button>
                ))}
              </div>

              <details className="p-2.5 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] text-xs space-y-2">
                <summary className="cursor-pointer font-semibold text-[#12618e]">چیدمان زمان‌دار در محل نشانگر</summary>
                <select
                  aria-label="چیدمان صحنه"
                  value={scenePreset}
                  onChange={(e) => setScenePreset(e.target.value as LayoutPresetKey)}
                  className="w-full mt-2 rounded p-1.5 bg-white border border-[#c2dfed] text-[#183b53] text-[11px]"
                >
                  {LAYOUT_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-1.5 mt-1.5 text-[11px]">
                  <label className="space-y-0.5 text-[#50677b]">
                    <span>مدت (ثانیه)</span>
                    <input
                      aria-label="مدت صحنه"
                      className="w-full rounded p-1 bg-white border border-[#c2dfed] text-[#183b53] font-mono-num"
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={sceneLength}
                      onChange={(e) => setSceneLength(Number(e.target.value))}
                    />
                  </label>
                  <label className="space-y-0.5 text-[#50677b]">
                    <span>گذار (ثانیه)</span>
                    <input
                      aria-label="مدت گذار صحنه"
                      className="w-full rounded p-1 bg-white border border-[#c2dfed] text-[#183b53] font-mono-num"
                      type="number"
                      min="0"
                      step="0.05"
                      value={sceneTransition}
                      onChange={(e) => setSceneTransition(Math.max(0, Number(e.target.value)))}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={sceneLength <= 0 || currentTime >= project.duration}
                  onClick={() => onApplyLayoutPreset(scenePreset, true, sceneLength, sceneTransition)}
                  className="w-full mt-1.5 py-1.5 rounded bg-[#12618e] hover:bg-[#0e4e73] text-white font-semibold disabled:opacity-45"
                >
                  درج چیدمان در تایم‌لاین
                </button>
              </details>
            </div>

            <div className="pt-2 border-t border-[#d9ebf4] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#183b53]">
                  پنل‌های پروژه ({project.panels.length})
                </span>
                <button
                  onClick={onAddPanel}
                  className="px-2 py-1 rounded bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-[#12618e] text-[11px] font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>افزودن پنل</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {project.panels.map((p) => {
                  const selected = p.id === selectedPanelId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectPanel(p.id)}
                      className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#e3f1f9] border-[#12618e]'
                          : 'bg-[#f8f9fd] border-[#c2dfed] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold truncate text-[#183b53]">{p.name}</span>
                        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                linkedGroupId: p.linkedGroupId ? null : 'group-A',
                              })
                            }
                            title={p.linkedGroupId ? 'لغو همگام‌سازی دوربین' : 'همگام‌سازی دوربین (Linked View)'}
                            className={`p-1 rounded ${
                              p.linkedGroupId ? 'text-[#12618e] bg-white border border-[#78b3d6]' : 'text-[#50677b] hover:text-[#183b53]'
                            }`}
                          >
                            <Link2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onUpdatePanel(p.id, { visible: !p.visible })}
                            title="نمایش / پنهان"
                            className="p-1 rounded text-[#50677b] hover:text-[#183b53]"
                          >
                            {p.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-[#a42d42]" />}
                          </button>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                lockedPosition: !p.lockedPosition,
                                lockedSize: !p.lockedSize,
                              })
                            }
                            title="قفل موقعیت و ابعاد"
                            className="p-1 rounded text-[#50677b] hover:text-[#183b53]"
                          >
                            {p.lockedPosition ? <Lock className="w-3 h-3 text-[#875000]" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            onClick={() => onDuplicatePanel(p.id)}
                            title="تکثیر پنل"
                            className="p-1 rounded text-[#50677b] hover:text-[#183b53]"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {project.panels.length > 1 && (
                            <button
                              onClick={() => onDeletePanel(p.id)}
                              title="حذف پنل"
                              className="p-1 rounded text-[#50677b] hover:text-[#a42d42]"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-[#50677b] font-mono-num">
                        <span>Z:{p.zoom.toFixed(2)}×</span>
                        <span>·</span>
                        <span>{p.linkedGroupId ? `Linked ${p.linkedGroupId.replace('group-', '')}` : 'Independent'}</span>
                        <span>·</span>
                        <span className="truncate">{p.modelName || p.contentType}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'gis' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onSetVerifiedMap}
              className="w-full rounded-lg border border-[#12618e] bg-[#e3f1f9] hover:bg-[#d2e8f5] p-2 text-xs font-semibold text-[#12618e]"
            >
              نقشهٔ آرشیوی کالیبرهٔ فارس
            </button>
            <p className="text-[11px] text-[#50677b]">
              نمونهٔ آرشیوی پیش‌بینی ECMWF؛ نه وضعیت فعلی.
            </p>

            <button
              type="button"
              onClick={() => geoInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] hover:bg-[#eaf3f9] text-[#183b53] font-medium"
            >
              <Upload className="w-3.5 h-3.5 text-[#12618e]" />
              <span>وارد کردن GeoJSON دلخواه</span>
            </button>

            <div className="text-[11px] text-[#50677b] leading-relaxed bg-[#f8f9fd] border border-[#d9ebf4] rounded-lg p-2">
              مرزهای پیش‌فرض نمونه‌اند و همراه دوربین پنل حرکت می‌کنند. روی نقشهٔ تازه، تطابق مرزها را پیش از انتشار بررسی کنید.
            </div>

            <div className="space-y-1.5">
              {project.gisLayers.map((layer) => (
                <div
                  key={layer.id}
                  className="p-2 rounded-lg bg-[#f8f9fd] border border-[#c2dfed] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={layer.enabled}
                        onChange={(e) => onToggleGisLayer(layer.id, { enabled: e.target.checked })}
                        className="accent-[#12618e]"
                      />
                      <span className="truncate font-medium text-[#183b53]">{layer.label}</span>
                    </label>
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => onToggleGisLayer(layer.id, { color: e.target.value })}
                      className="w-6 h-5 rounded border border-[#c2dfed] bg-white cursor-pointer shrink-0"
                    />
                  </div>
                  {layer.enabled && layer.animated && (
                    <div className="flex items-center justify-between gap-1 text-[10px] pt-0.5 text-[#50677b]">
                      <button
                        type="button"
                        onClick={() => onToggleGisLayer(layer.id, { startTime: currentTime })}
                        className="underline text-[#12618e] font-medium"
                      >
                        شروع ترسیم از نشانگر
                      </button>
                      <div className="flex items-center gap-1">
                        <span dir="ltr" className="font-mono-num">{formatShortTime(layer.startTime)}</span>
                        <input
                          aria-label={`مدت ترسیم ${layer.label}`}
                          className="w-12 rounded px-1 py-0.5 bg-white border border-[#c2dfed] font-mono-num text-[#183b53]"
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={layer.duration}
                          onChange={(e) => {
                            const duration = Number(e.target.value);
                            if (duration > 0) onToggleGisLayer(layer.id, { duration });
                          }}
                        />
                      </div>
                    </div>
                  )}
                  {layer.enabled && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#50677b] pr-5">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.animated}
                          onChange={(e) => onToggleGisLayer(layer.id, { animated: e.target.checked })}
                          className="accent-[#875000]"
                        />
                        <span>ترسیم انیمیشنی</span>
                      </label>
                      {layer.key === 'cities_fars' && (
                        <select
                          value={layer.highlightCity || ''}
                          onChange={(e) => onToggleGisLayer(layer.id, { highlightCity: e.target.value })}
                          className="bg-white border border-[#c2dfed] rounded px-1.5 py-0.5 text-[10px] text-[#183b53] outline-none"
                        >
                          <option value="">بدون برجسته‌سازی</option>
                          {FARS_CITIES.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {project.customGeoJson.length > 0 && (
              <div className="pt-2 border-t border-[#d9ebf4] text-[11px] text-[#08764e] font-semibold">
                {project.customGeoJson.length} عارضه GeoJSON سفارشی بارگذاری شده است.
              </div>
            )}
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 rounded-lg border border-[#c2dfed] bg-[#f8f9fd] p-0.5">
              <button
                onClick={() => setTemplateSubTab('presets')}
                className={`py-1.5 rounded-md text-[11px] font-semibold transition ${
                  templateSubTab === 'presets' ? 'bg-[#12618e] text-white' : 'text-[#50677b] hover:text-[#183b53]'
                }`}
              >
                قالب‌ها
              </button>
              <button
                onClick={() => setTemplateSubTab('skill')}
                className={`py-1.5 rounded-md text-[11px] font-semibold transition ${
                  templateSubTab === 'skill' ? 'bg-[#12618e] text-white' : 'text-[#50677b] hover:text-[#183b53]'
                }`}
              >
                اسکیل هواشناسی
              </button>
            </div>

            {templateSubTab === 'presets' ? (
              <div className="space-y-2">
                <div className="text-xs text-[#50677b]">
                  قالب‌های آماده و قابل ویرایش بولتن هواشناسی و شبکه‌های اجتماعی:
                </div>
                <div className="p-2.5 rounded-lg border border-[#78b3d6] bg-[#e3f1f9] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#12618e]">آرشیو کالیبره‌شده فارس</span>
                    <span className="text-[10px] font-mono-num text-[#08764e] font-bold">WGS84</span>
                  </div>
                  <p className="text-[11px] text-[#183b53] leading-relaxed">
                    نقشهٔ آرشیوی ۱۴۰۴/۰۹/۱۴ با مرز دقیق استان و شهرهای کالیبره‌شده و قفل کامل پالت علمی. پیش‌بینی جاری نیست.
                  </p>
                  <button
                    onClick={onSetVerifiedMap}
                    className="w-full py-1.5 rounded bg-[#12618e] hover:bg-[#0e4e73] text-white font-semibold"
                  >
                    بارگذاری روی پنل انتخاب‌شده
                  </button>
                </div>

                {BULLETIN_TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.id}
                    onClick={() => onApplyTemplate(tpl)}
                    className="p-2.5 rounded-lg bg-[#f8f9fd] hover:bg-white border border-[#c2dfed] hover:border-[#12618e] cursor-pointer transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#183b53]">{tpl.title}</span>
                      <span className="font-mono-num text-[10px] text-[#12618e] font-semibold">{tpl.aspect}</span>
                    </div>
                    <div className="text-[11px] text-[#50677b] leading-snug">{tpl.description}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-xl border border-[#c2dfed] bg-[#f8f9fd] space-y-2.5">
                  <div className="font-bold text-[#183b53]">سناریوی عمودی ۱۰۸۰×۱۹۲۰ (اسکیل هواشناسی)</div>
                  <p className="text-[10px] text-[#50677b] leading-relaxed">
                    ساختار ناحیه‌های هدر، کادر نقشه مربع (۱۰۰۰×۱۰۰۰)، نوار راهنما، زیرنویس و فوتر قابل ویرایش — تماماً داخل مرورگر.
                  </p>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#50677b]">تیتر اصلی هدر (بدون عدد برای سازگاری فونت تیتر)</span>
                    <input
                      value={skillTitle}
                      onChange={(e) => setSkillTitle(e.target.value)}
                      className="w-full px-2 py-1.5 rounded border border-[#c2dfed] bg-white text-[#183b53]"
                    />
                    {titleHasDigit && (
                      <div className="flex items-center gap-1 text-[10px] text-[#875000] font-medium">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        تیتر دارای عدد است؛ در فونت تیتر سرباز رقم فارسی پشتیبانی نمی‌شود. عدد را به چیپ منتقل کنید.
                      </div>
                    )}
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#50677b]">چیپ توضیحی (مجاز برای اعداد و تاریخ)</span>
                    <input
                      value={skillChip}
                      onChange={(e) => setSkillChip(e.target.value)}
                      className="w-full px-2 py-1.5 rounded border border-[#c2dfed] bg-white text-[#183b53]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#50677b]">فوتر / برند</span>
                      <input
                        value={skillFooter}
                        onChange={(e) => setSkillFooter(e.target.value)}
                        className="w-full px-2 py-1.5 rounded border border-[#c2dfed] bg-white text-[#183b53]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#50677b]">مدت (ثانیه)</span>
                      <input
                        type="number"
                        min={12}
                        max={900}
                        value={skillDuration}
                        onChange={(e) => setSkillDuration(Math.max(12, Math.min(900, Number(e.target.value) || 60)))}
                        className="w-full px-2 py-1.5 rounded border border-[#c2dfed] bg-white text-[#183b53] font-mono-num"
                      />
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-[#183b53] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skillUseCalibrated}
                      onChange={(e) => setSkillUseCalibrated(e.target.checked)}
                    />
                    استفاده از آرشیو کالیبره‌شده فارس (پالت قفل‌شده)
                  </label>

                  <button
                    onClick={() =>
                      onApplySkillScenario(
                        buildSkillScenarioUpdate(project, {
                          headerTitle: skillTitle,
                          headerChip: skillChip,
                          footerBrand: skillFooter,
                          totalDurationSec: skillDuration,
                          useCalibratedFars: skillUseCalibrated,
                        })
                      )
                    }
                    className="w-full py-2 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] text-white font-semibold"
                  >
                    ساخت سناریوی عمودی روی تایم‌لاین
                  </button>
                </div>

                {/* Browser-side Silence Detection + Estimated SRT DP Alignment */}
                <div className="p-3 rounded-xl border border-[#c2dfed] bg-white space-y-2">
                  <div className="font-bold text-[#183b53]">تشخیص مکث صدا و هم‌ترازی تخمینی SRT</div>
                  <p className="text-[10px] text-[#50677b] leading-relaxed">
                    جایگزین مرورگری تحلیل سکوت. خروجی هم‌ترازی هجایی/مکث با برچسب <strong>«تخمینی»</strong> ذخیره می‌شود.
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#50677b]">آستانه مکث (dB)</span>
                      <input
                        type="number"
                        min={-60}
                        max={-10}
                        value={silenceThresholdDb}
                        onChange={(e) => setSilenceThresholdDb(Number(e.target.value) || -34)}
                        className="w-full px-2 py-1 rounded border border-[#c2dfed] font-mono-num"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-[#50677b]">حداقل مکث (ثانیه)</span>
                      <input
                        type="number"
                        min={0.05}
                        max={2}
                        step={0.05}
                        value={silenceMinSec}
                        onChange={(e) => setSilenceMinSec(Number(e.target.value) || 0.2)}
                        className="w-full px-2 py-1 rounded border border-[#c2dfed] font-mono-num"
                      />
                    </label>
                  </div>

                  {audioAssets.length === 0 ? (
                    <div className="text-[10px] text-[#875000] bg-[#fff7e6] border border-[#e6c486] rounded p-2">
                      ابتدا یک فایل صوتی (MP3/WAV) از تب «رسانه» وارد کنید تا مکث‌های واقعی آن تحلیل شود.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {audioAssets.map((a) => (
                        <button
                          key={a.id}
                          disabled={analyzingSilence}
                          onClick={() => void handleDetectSilences(a)}
                          className="w-full py-1.5 px-2 rounded border border-[#c2dfed] bg-[#f8f9fd] hover:bg-[#eaf3f9] text-[#183b53] font-medium text-[11px] truncate"
                        >
                          تحلیل مکث: {a.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => srtAlignInputRef.current?.click()}
                    className="w-full py-1.5 rounded border border-[#0e697b] bg-[#e9f5f8] hover:bg-[#d8edf3] text-[#0e697b] font-semibold text-[11px]"
                  >
                    هم‌ترازی تخمینی متن SRT با مکث‌ها
                  </button>

                  {silenceSummary && (
                    <div className="text-[10px] text-[#183b53] bg-[#eaf3f9] border border-[#c2dfed] rounded p-2 leading-relaxed">
                      {silenceSummary}
                    </div>
                  )}
                </div>

                {/* Editable Weather Overlay Events */}
                <div className="p-3 rounded-xl border border-[#c2dfed] bg-white space-y-2">
                  <div className="font-bold text-[#183b53]">روکش‌های غیرمخرب اسکیل ({project.skillEvents?.length || 0})</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={newEvKind}
                      onChange={(e) => setNewEvKind(e.target.value as SkillEventKind)}
                      className="px-2 py-1 rounded border border-[#c2dfed] bg-[#f8f9fd] text-[11px]"
                    >
                      {SKILL_EVENT_KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                    {newEvKind === 'city' ? (
                      <select
                        value={newEvCity}
                        onChange={(e) => setNewEvCity(e.target.value)}
                        className="px-2 py-1 rounded border border-[#c2dfed] bg-[#f8f9fd] text-[11px]"
                      >
                        {FARS_CITIES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={newEvLabel}
                        onChange={(e) => setNewEvLabel(e.target.value)}
                        placeholder="برچسب..."
                        className="px-2 py-1 rounded border border-[#c2dfed] bg-[#f8f9fd] text-[11px]"
                      />
                    )}
                  </div>
                  <button
                    onClick={() =>
                      onAddSkillEvent({
                        id: makeId('ev'),
                        kind: newEvKind,
                        startTime: Number(currentTime.toFixed(2)),
                        endTime: Number(Math.min(project.duration, currentTime + 4).toFixed(2)),
                        label: newEvKind === 'city' ? newEvCity : newEvLabel || newEvKind,
                        cityName: newEvKind === 'city' ? newEvCity : undefined,
                        panelId: activePanel?.id ?? null,
                        x: 0.5,
                        y: 0.5,
                        color: newEvKind === 'arrow' ? '#78e1ff' : newEvKind === 'frost' ? '#aae1ff' : '#ffb020',
                      })
                    }
                    className="w-full flex items-center justify-center gap-1 py-1.5 rounded bg-[#653bab] text-white font-semibold text-[11px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    افزودن در {formatShortTime(currentTime)}
                  </button>

                  {(project.skillEvents || []).length > 0 && (
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {(project.skillEvents || []).map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between gap-1 px-2 py-1 rounded border border-[#d9ebf4] bg-[#f8f9fd] text-[10px]"
                        >
                          <div className="truncate">
                            <span className="font-semibold text-[#653bab]">{ev.kind}</span>
                            <span className="mx-1 text-[#50677b]">·</span>
                            <span className="text-[#183b53]">{ev.label}</span>
                            <span className="mr-1 font-mono-num text-[#647b8f]">
                              {formatShortTime(ev.startTime)}–{formatShortTime(ev.endTime)}
                            </span>
                          </div>
                          <button
                            onClick={() => onRemoveSkillEvent(ev.id)}
                            className="p-0.5 text-[#a42d42] hover:bg-[#fbe9ec] rounded"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[10px] text-[#50677b] bg-[#f8f9fd] border border-[#d9ebf4] rounded p-2 leading-relaxed">
                    مرجع مختصات پیکسلی ۱۶۵۲px اسکیل ({Object.keys(SKILL_REF_FARS_PIXELS_1652).length} شهر) صرفاً برای نقشه مرجع اصلی است. برای آرشیو فارس از مختصات واقعی WGS84 استفاده می‌شود.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-2.5">
            <div className="p-2.5 rounded-lg border border-[#c2dfed] bg-[#e3f1f9] text-[11px] text-[#183b53] leading-relaxed">
              حالت محلی: دستورهای زیر را به تغییرات قابل ویرایش تبدیل می‌کند. هیچ متنی یا فایلی ارسال نمی‌شود.
            </div>
            <textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              rows={3}
              placeholder="مثال: چیدمان را به ۴ پنل تغییر بده"
              className="w-full bg-[#f8f9fd] border border-[#c2dfed] rounded-lg p-2 text-xs text-[#183b53] outline-none focus:border-[#12618e] resize-none"
            />
            <button
              onClick={() => sendAiCommand()}
              disabled={!aiInput.trim()}
              className="w-full py-2 rounded-lg bg-[#12618e] hover:bg-[#0e4e73] disabled:bg-[#dcebf5] disabled:text-[#647b8f] text-white text-xs font-semibold transition-colors"
            >
              تولید دستور تدوین
            </button>

            <div className="space-y-1">
              <div className="text-[10px] font-semibold text-[#50677b]">دستورهای سریع:</div>
              {LOCAL_QUICK_COMMANDS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => {
                    setAiInput(qp);
                    sendAiCommand(qp);
                  }}
                  className="w-full text-right px-2.5 py-1.5 rounded-lg bg-[#f8f9fd] hover:bg-[#eaf3f9] border border-[#c2dfed] text-[11px] text-[#183b53] transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="p-2.5 rounded-lg bg-[#fbe9ec] border border-[#e3b0b8] text-[11px] text-[#a42d42] leading-relaxed">
                {aiError}
              </div>
            )}

            {aiResponse && (
              <div className="p-2.5 rounded-lg bg-[#eaf8f1] border border-[#b4ddcb] space-y-2">
                <div className="text-xs text-[#08764e] font-medium leading-relaxed">{aiResponse.summary}</div>
                {aiResponse.warnings && aiResponse.warnings.length > 0 && (
                  <div className="text-[10px] text-[#875000] bg-[#fff7e6] border border-[#e6c486] p-1.5 rounded">
                    {aiResponse.warnings.join(' · ')}
                  </div>
                )}
                <div className="space-y-1">
                  {aiResponse.actions.map((act, idx) => (
                    <div
                      key={`${act.type}-${idx}`}
                      className="flex items-center justify-between gap-2 p-1.5 rounded bg-white border border-[#c2dfed]"
                    >
                      <span className="text-[11px] text-[#183b53] truncate">{act.label}</span>
                      <button
                        onClick={() => onApplyAiAction(act)}
                        className="px-2 py-0.5 rounded bg-[#e3f1f9] hover:bg-[#d2e8f5] border border-[#78b3d6] text-[#12618e] text-[10px] font-semibold shrink-0"
                      >
                        اعمال
                      </button>
                    </div>
                  ))}
                </div>
                {aiResponse.actions.length > 1 && (
                  <button
                    onClick={() => onApplyAllAiActions(aiResponse.actions)}
                    className="w-full py-1.5 rounded bg-[#08764e] hover:bg-[#065c3d] text-white text-[11px] font-semibold"
                  >
                    اعمال همه اکشن‌ها ({aiResponse.actions.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
