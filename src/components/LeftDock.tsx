import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  FolderOpen,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Map as MapIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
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
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { formatBytes } from '../utils/formatters';

export type LeftTab = 'media' | 'layouts' | 'gis' | 'templates' | 'ai';

interface LeftDockProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  activeTab: LeftTab;
  onChangeTab: (tab: LeftTab) => void;
  onSelectPanel: (id: string) => void;
  onAddPanel: () => void;
  onDuplicatePanel: (id: string) => void;
  onDeletePanel: (id: string) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>) => void;
  onApplyLayoutPreset: (preset: LayoutPresetKey, createScene?: boolean) => void;
  onToggleGisLayer: (id: string, patch: Partial<GisLayerConfig>) => void;
  onImportFiles: (files: FileList) => void;
  onAssignAssetToPanel: (asset: MediaAsset) => void;
  onApplyTemplate: (tpl: BulletinTemplate) => void;
  onApplyAiAction: (action: AIActionPayload) => void;
  onApplyAllAiActions: (actions: AIActionPayload[]) => void;
  onSelectMapKey: (mapKey: MapAssetKey) => void;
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

const QUICK_AI_PROMPTS = [
  'روی استان فارس و استهبان زوم کن',
  'دو مدل ECMWF و GFS را کنار هم بگذار و همگام کن',
  'مرز استان فارس را تدریجی رسم کن و هشدار نارنجی را نشان بده',
  'موسیقی را هنگام گویندگی کم کن',
  'چیدمان را به ۴ پنل تغییر بده',
];

export const LeftDock: React.FC<LeftDockProps> = ({
  project,
  currentTime,
  selectedPanelId,
  activeTab,
  onChangeTab,
  onSelectPanel,
  onAddPanel,
  onDuplicatePanel,
  onDeletePanel,
  onUpdatePanel,
  onApplyLayoutPreset,
  onToggleGisLayer,
  onImportFiles,
  onAssignAssetToPanel,
  onApplyTemplate,
  onApplyAiAction,
  onApplyAllAiActions,
  onSelectMapKey,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('همه');

  // AI Assistant state
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<AIResponsePayload | null>(null);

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

  const sendAiCommand = async (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text) return;
    setAiLoading(true);
    setAiError(null);
    setAiResponse(null);
    try {
      const resp = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          projectSummary: {
            duration: project.duration,
            currentTime: Number(currentTime.toFixed(1)),
            aspectRatio: project.canvas.aspectRatio,
            panelCount: project.panels.length,
            selectedPanelId,
            activeGisLayers: project.gisLayers.filter((l) => l.enabled).map((l) => l.key),
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data?.error || 'خطا در دریافت پاسخ از سرویس هوشمند.');
      } else {
        setAiResponse(data as AIResponsePayload);
      }
    } catch {
      setAiError('عدم دسترسی به سرور دستیار هوشمند.');
    } finally {
      setAiLoading(false);
    }
  };

  const tabs: Array<{ id: LeftTab; label: string; icon: React.ReactNode }> = [
    { id: 'media', label: 'رسانه', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'layouts', label: 'پنل‌ها', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'gis', label: 'GIS', icon: <MapIcon className="w-3.5 h-3.5" /> },
    { id: 'templates', label: 'قالب', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'ai', label: 'هوشمند', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="flex flex-col h-full bg-[#0E1118] text-[#E6E9EF] min-w-0 select-none">
      {/* Compact Icon+Text Tab Strip */}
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

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'media' && (
          <>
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
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>ورود فایل (ویدئو، صوت، GIF، GeoJSON، SRT)</span>
            </button>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute right-2.5 top-2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جست‌وجو در کتابخانه رسانه..."
                className="w-full bg-[#151A24] border border-[#252D3F] rounded pr-8 pl-2 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {folders.map((f) => (
                <button
                  key={f}
                  onClick={() => setFolderFilter(f)}
                  className={`px-2 py-1 rounded text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                    folderFilter === f ? 'bg-[#1F2737] text-sky-300' : 'text-[#94A3B8] hover:bg-[#151A24]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[#64748B] flex items-center justify-between">
                <span>نقشه‌ها و رسانه‌ها ({filteredAssets.length})</span>
                <span>کلیک = اعمال روی پنل</span>
              </div>
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => onAssignAssetToPanel(asset)}
                  className="p-1.5 rounded bg-[#131722] hover:bg-[#19202F] border border-[#1E2432] cursor-pointer flex items-center gap-2.5 transition-colors"
                >
                  {asset.url && (asset.kind === 'image' || asset.kind === 'gif' || asset.kind === 'map') ? (
                    <img
                      src={asset.url}
                      alt={asset.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-9 rounded object-cover border border-[#252D3F] shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-9 rounded bg-[#1E2432] flex items-center justify-center text-[10px] font-mono-num text-sky-400 shrink-0 uppercase">
                      {asset.kind}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate text-[#E6E9EF]">{asset.name}</div>
                    <div className="text-[10px] text-[#64748B] truncate font-mono-num">
                      {formatBytes(asset.sizeBytes)}
                      {asset.validTime ? ` · ${asset.validTime}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#1E2432] space-y-1.5">
              <div className="text-[11px] font-medium text-[#94A3B8]">تغییر سریع نقشه پنل فعال</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => onSelectMapKey(key)}
                    className="px-2 py-1.5 rounded bg-[#151A24] hover:bg-[#1D2535] border border-[#232B3D] text-[11px] text-right truncate transition-colors"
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
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">چیدمان کادرهای مستقل</span>
                <span className="text-[10px] text-[#64748B]">انیمیشنی</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_PRESETS.map((lp) => (
                  <button
                    key={lp.key}
                    onClick={() => onApplyLayoutPreset(lp.key, false)}
                    className="px-2 py-2 rounded bg-[#141925] hover:bg-[#1D2638] border border-[#222A3B] text-[11px] text-right flex items-center justify-between gap-1 transition-colors"
                  >
                    <span className="truncate">{lp.label}</span>
                    <span className="font-mono-num text-[10px] text-sky-400 shrink-0">{lp.cols}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => onApplyLayoutPreset('quad', true)}
                className="w-full py-1.5 rounded bg-[#161C29] hover:bg-[#1E273A] border border-[#253048] text-[11px] text-amber-300 transition-colors"
              >
                + افزودن صحنه انیمیشنی جدید در زمان فعلی
              </button>
            </div>

            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">
                  پنل‌های پروژه ({project.panels.length})
                </span>
                <button
                  onClick={onAddPanel}
                  className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] flex items-center gap-1"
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
                      className={`p-2 rounded border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-sky-500/10 border-sky-500/60'
                          : 'bg-[#131722] border-[#1E2432] hover:bg-[#181E2B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium truncate">{p.name}</span>
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                linkedGroupId: p.linkedGroupId ? null : 'group-A',
                              })
                            }
                            title={p.linkedGroupId ? 'لغو همگام‌سازی دوربین' : 'همگام‌سازی دوربین (Linked View)'}
                            className={`p-1 rounded ${
                              p.linkedGroupId ? 'text-sky-400 bg-sky-500/15' : 'text-[#64748B] hover:text-white'
                            }`}
                          >
                            <Link2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onUpdatePanel(p.id, { visible: !p.visible })}
                            title="نمایش / پنهان"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            {p.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-rose-400" />}
                          </button>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                lockedPosition: !p.lockedPosition,
                                lockedSize: !p.lockedSize,
                              })
                            }
                            title="قفل موقعیت و ابعاد"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            {p.lockedPosition ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            onClick={() => onDuplicatePanel(p.id)}
                            title="تکثیر پنل"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {project.panels.length > 1 && (
                            <button
                              onClick={() => onDeletePanel(p.id)}
                              title="حذف پنل"
                              className="p-1 rounded text-[#94A3B8] hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-[#64748B] font-mono-num">
                        <span>Z:{p.zoom.toFixed(2)}×</span>
                        <span>·</span>
                        <span>{p.linkedGroupId ? 'Linked A' : 'Independent'}</span>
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
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              لایه های GIS به مختصات واقعی نقشه متصل‌اند و هنگام زوم مستقل یا حرکت دوربین جابه‌جا نمی‌شوند.
            </div>
            <div className="space-y-1.5">
              {project.gisLayers.map((layer) => (
                <div
                  key={layer.id}
                  className="p-2 rounded bg-[#131722] border border-[#1E2432] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={layer.enabled}
                        onChange={(e) => onToggleGisLayer(layer.id, { enabled: e.target.checked })}
                        className="accent-sky-500 rounded"
                      />
                      <span className="truncate">{layer.label}</span>
                    </label>
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => onToggleGisLayer(layer.id, { color: e.target.value })}
                      className="w-5 h-5 rounded border border-[#252D3F] bg-transparent cursor-pointer shrink-0"
                    />
                  </div>
                  {layer.enabled && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#94A3B8] pr-5">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.animated}
                          onChange={(e) => onToggleGisLayer(layer.id, { animated: e.target.checked })}
                          className="accent-amber-500"
                        />
                        <span>ترسیم انیمیشنی</span>
                      </label>
                      {layer.key === 'cities_fars' && (
                        <select
                          value={layer.highlightCity || ''}
                          onChange={(e) => onToggleGisLayer(layer.id, { highlightCity: e.target.value })}
                          className="bg-[#1A202D] border border-[#293246] rounded px-1 py-0.5 text-[10px] outline-none"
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
              <div className="pt-2 border-t border-[#1E2432] text-[11px] text-emerald-400">
                {project.customGeoJson.length} عارضه GeoJSON سفارشی بارگذاری شده است.
              </div>
            )}
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-2">
            <div className="text-xs text-[#94A3B8]">
              قالب‌های آماده و قابل ویرایش بولتن هواشناسی و شبکه‌های اجتماعی:
            </div>
            {BULLETIN_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => onApplyTemplate(tpl)}
                className="p-2.5 rounded bg-[#131722] hover:bg-[#1A2130] border border-[#1E2432] hover:border-sky-500/40 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E6E9EF]">{tpl.title}</span>
                  <span className="font-mono-num text-[10px] text-sky-400">{tpl.aspect}</span>
                </div>
                <div className="text-[11px] text-[#94A3B8] leading-snug">{tpl.description}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-2.5">
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              دستور تدوین را به فارسی بنویسید؛ پیشنهادها به‌صورت اکشن‌های قابل ویرایش روی تایم‌لاین و پنل‌ها اعمال می‌شوند.
            </div>
            <textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              rows={3}
              placeholder="مثال: روی استان فارس و استهبان زوم کن و مرز را تدریجی رسم کن..."
              className="w-full bg-[#141925] border border-[#252D3F] rounded p-2 text-xs outline-none focus:border-sky-500 resize-none"
            />
            <button
              onClick={() => void sendAiCommand()}
              disabled={aiLoading || !aiInput.trim()}
              className="w-full py-2 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-[#252D3F] disabled:text-[#64748B] text-[#070A10] text-xs font-semibold transition-colors"
            >
              {aiLoading ? 'در حال تحلیل دستور...' : 'تولید دستور تدوین'}
            </button>

            <div className="space-y-1">
              <div className="text-[10px] text-[#64748B]">دستورهای سریع:</div>
              {QUICK_AI_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => {
                    setAiInput(qp);
                    void sendAiCommand(qp);
                  }}
                  className="w-full text-right px-2 py-1.5 rounded bg-[#141925] hover:bg-[#1C2434] border border-[#1E2432] text-[11px] text-[#CBD5E1] transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 leading-relaxed">
                {aiError}
              </div>
            )}

            {aiResponse && (
              <div className="p-2.5 rounded bg-[#131826] border border-sky-500/35 space-y-2">
                <div className="text-xs text-[#E6E9EF] leading-relaxed">{aiResponse.summary}</div>
                {aiResponse.warnings && aiResponse.warnings.length > 0 && (
                  <div className="text-[10px] text-amber-300 bg-amber-500/10 p-1.5 rounded">
                    {aiResponse.warnings.join(' · ')}
                  </div>
                )}
                <div className="space-y-1">
                  {aiResponse.actions.map((act, idx) => (
                    <div
                      key={`${act.type}-${idx}`}
                      className="flex items-center justify-between gap-2 p-1.5 rounded bg-[#0D1018] border border-[#1E2432]"
                    >
                      <span className="text-[11px] text-[#CBD5E1] truncate">{act.label}</span>
                      <button
                        onClick={() => onApplyAiAction(act)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[10px] shrink-0"
                      >
                        اعمال
                      </button>
                    </div>
                  ))}
                </div>
                {aiResponse.actions.length > 1 && (
                  <button
                    onClick={() => onApplyAllAiActions(aiResponse.actions)}
                    className="w-full py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-medium"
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
