import React, { useState } from 'react';
import {
  RotateCcw,
  Maximize2,
  Layers,
  Palette,
  Sparkles,
  Undo2,
  Redo2,
  Bookmark,
  Trash2,
  Plus,
  Check,
  BookmarkCheck,
  X,
  AlignCenter,
  Wand2,
} from 'lucide-react';
import {
  MockupProduct,
  PlacementConfig,
  BlendMode,
  ProductFinish,
  SavedPlacementPreset,
  LayerFilter,
} from '../types/mockup';
import { PresetThumbnail } from './PresetThumbnail';
import { loadImage } from '../utils/canvasRenderer';

interface ControlsPanelProps {
  currentMockup: MockupProduct;
  currentLogo: string | null;
  config: PlacementConfig;
  onChangeConfig: (newConfig: PlacementConfig) => void;
  onCommitConfig?: (newConfig: PlacementConfig) => void;
  onBeginInteraction?: () => void;
  onEndInteraction?: (finalConfig?: PlacementConfig) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  showGuides: boolean;
  onToggleGuides: (show: boolean) => void;
  onResetPlacement: () => void;
}

const DEFAULT_PRESETS: SavedPlacementPreset[] = [
  {
    id: 'preset-center',
    name: 'Center Badge',
    xOffset: 0,
    yOffset: 0,
    scale: 75,
    rotation: 0,
    isBuiltIn: true,
    createdAt: 0,
  },
  {
    id: 'preset-chest',
    name: 'Left Chest',
    xOffset: -30,
    yOffset: -18,
    scale: 45,
    rotation: 0,
    isBuiltIn: true,
    createdAt: 0,
  },
  {
    id: 'preset-oversized',
    name: 'Oversized Print',
    xOffset: 0,
    yOffset: 5,
    scale: 130,
    rotation: 0,
    isBuiltIn: true,
    createdAt: 0,
  },
  {
    id: 'preset-angled',
    name: '15° Angled Mark',
    xOffset: 0,
    yOffset: 0,
    scale: 70,
    rotation: -15,
    isBuiltIn: true,
    createdAt: 0,
  },
];

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  currentMockup,
  currentLogo,
  config,
  onChangeConfig,
  onCommitConfig,
  onBeginInteraction,
  onEndInteraction,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  showGuides,
  onToggleGuides,
  onResetPlacement,
}) => {
  const [customPresets, setCustomPresets] = useState<SavedPlacementPreset[]>(() => {
    try {
      const stored = localStorage.getItem('studiomark_saved_presets');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to parse saved presets from localStorage', e);
    }
    return [];
  });

  const [isCreatingPreset, setIsCreatingPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [justSavedId, setJustSavedId] = useState<string | null>(null);
  const [justAligned, setJustAligned] = useState(false);

  /**
   * Smart Align: Uses geometric logic to center the logo relative
   * to the product's printArea dimensions, with optical aspect ratio fitting.
   */
  const handleSmartAlign = async () => {
    const { printArea } = currentMockup;
    const printAspect = printArea.width / (printArea.height || 1);

    let optimalScale = 75;

    if (currentLogo) {
      try {
        const img = await loadImage(currentLogo);
        const imgW = img.naturalWidth || img.width || 0;
        const imgH = img.naturalHeight || img.height || 0;
        if (imgW > 0 && imgH > 0) {
          const logoAspect = imgW / imgH;
          if (logoAspect > printAspect) {
            optimalScale = 80;
          } else {
            const ratio = logoAspect / printAspect;
            optimalScale = Math.round(Math.max(45, Math.min(80, 80 * ratio)));
          }
        }
      } catch {
        optimalScale = 75;
      }
    }

    const alignedConfig: PlacementConfig = {
      ...config,
      xOffset: 0,
      yOffset: 0,
      scale: optimalScale,
      rotation: 0,
    };

    if (onCommitConfig) {
      onCommitConfig(alignedConfig);
    } else {
      onChangeConfig(alignedConfig);
    }

    setJustAligned(true);
    setTimeout(() => setJustAligned(false), 1600);
  };

  const saveCustomPresets = (presets: SavedPlacementPreset[]) => {
    setCustomPresets(presets);
    try {
      localStorage.setItem('studiomark_saved_presets', JSON.stringify(presets));
    } catch (e) {
      console.warn('Failed to save presets to localStorage', e);
    }
  };

  const handleSaveCurrentPreset = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const name = newPresetName.trim() || `Preset ${customPresets.length + 1}`;
    const newPreset: SavedPlacementPreset = {
      id: `custom-${Date.now()}`,
      name,
      xOffset: config.xOffset,
      yOffset: config.yOffset,
      scale: config.scale,
      rotation: config.rotation,
      layerFilter: config.layerFilter || 'none',
      filterIntensity: config.filterIntensity !== undefined ? config.filterIntensity : 100,
      isBuiltIn: false,
      createdAt: Date.now(),
    };

    const updated = [newPreset, ...customPresets];
    saveCustomPresets(updated);
    setNewPresetName('');
    setIsCreatingPreset(false);
    setJustSavedId(newPreset.id);
    setTimeout(() => setJustSavedId(null), 2000);
  };

  const handleDeletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customPresets.filter((p) => p.id !== id);
    saveCustomPresets(updated);
  };

  const handleLoadPreset = (preset: SavedPlacementPreset) => {
    const updated: PlacementConfig = {
      ...config,
      xOffset: preset.xOffset,
      yOffset: preset.yOffset,
      scale: preset.scale,
      rotation: preset.rotation,
      layerFilter: preset.layerFilter || 'none',
      filterIntensity: preset.filterIntensity !== undefined ? preset.filterIntensity : 100,
    };
    if (onCommitConfig) {
      onCommitConfig(updated);
    } else {
      onChangeConfig(updated);
    }
  };

  const isPresetActive = (preset: SavedPlacementPreset) => {
    return (
      config.xOffset === preset.xOffset &&
      config.yOffset === preset.yOffset &&
      config.scale === preset.scale &&
      config.rotation === preset.rotation
    );
  };

  const update = (partial: Partial<PlacementConfig>, shouldCommit: boolean = false) => {
    const updated = { ...config, ...partial };
    if (shouldCommit && onCommitConfig) {
      onCommitConfig(updated);
    } else {
      onChangeConfig(updated);
    }
  };

  const handlePointerDown = () => {
    if (onBeginInteraction) {
      onBeginInteraction();
    }
  };

  const handlePointerUp = () => {
    if (onEndInteraction) {
      onEndInteraction();
    }
  };

  const blendModes: { id: BlendMode; label: string }[] = [
    { id: 'multiply', label: 'Multiply (Natural Ink)' },
    { id: 'normal', label: 'Normal (Opaque)' },
    { id: 'overlay', label: 'Overlay (Textured)' },
    { id: 'screen', label: 'Screen (Light Ink)' },
  ];

  const finishes: { id: ProductFinish; label: string }[] = [
    { id: 'screenprint', label: 'Screenprint' },
    { id: 'matte', label: 'Flat Matte' },
    { id: 'gloss', label: 'Specular Gloss' },
    { id: 'embroidery', label: 'Embroidery' },
  ];

  const layerFilters: { id: LayerFilter; label: string; desc: string }[] = [
    { id: 'none', label: 'Original', desc: 'No filter' },
    { id: 'sepia', label: 'Sepia', desc: 'Warm vintage' },
    { id: 'grayscale', label: 'Grayscale', desc: 'Monochrome' },
    { id: 'invert', label: 'Invert', desc: 'Negative ink' },
    { id: 'vintage', label: 'Vintage', desc: 'Aged paper' },
    { id: 'high-contrast', label: 'High Contrast', desc: 'Vivid punch' },
  ];

  const allPresets = [...customPresets, ...DEFAULT_PRESETS];

  return (
    <div className="space-y-6">
      {/* Product Color Palette */}
      <div className="pt-4 border-t border-white/[0.08]">
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-blue-400" />
            Product Tone
          </label>
          <span className="text-xs text-slate-400">
            {currentMockup.availableColors.find((c) => c.hex === (config.selectedColor || 'transparent'))?.name || 'Default'}
          </span>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {currentMockup.availableColors.map((color) => {
            const isSelected = (config.selectedColor || 'transparent') === color.hex;
            return (
              <button
                key={color.name}
                onClick={() => update({ selectedColor: color.hex }, true)}
                title={color.name}
                className={`w-8 h-8 rounded-full transition-all relative ${
                  isSelected
                    ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-[#0a0e18] scale-110 shadow-[0_4px_14px_rgba(59,130,246,0.5)]'
                    : 'border border-white/25 hover:border-white/50 hover:scale-105 shadow-sm'
                }`}
                style={{
                  backgroundColor: color.hex === 'transparent' ? '#f8fafc' : color.hex,
                }}
              >
                {color.hex === 'transparent' && (
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-800">
                    Orig
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Placement Presets Section */}
      <div className="space-y-3 pt-4 border-t border-white/[0.08]">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5 text-blue-400" />
            Saved Presets
          </label>
          <button
            onClick={() => {
              setIsCreatingPreset(!isCreatingPreset);
              setNewPresetName('');
            }}
            className="text-xs text-blue-300 hover:text-blue-200 flex items-center gap-1 transition-colors font-medium px-2 py-1 rounded-lg hover:bg-white/[0.06]"
          >
            {isCreatingPreset ? (
              <>
                <X className="w-3 h-3" />
                Cancel
              </>
            ) : (
              <>
                <Plus className="w-3 h-3" />
                Save Current
              </>
            )}
          </button>
        </div>

        {/* Inline Save Preset Form */}
        {isCreatingPreset && (
          <form
            onSubmit={handleSaveCurrentPreset}
            className="p-3 glass-active rounded-2xl space-y-2.5 animate-glass-modal"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/[0.12] bg-[#080b12] shrink-0">
                <PresetThumbnail
                  mockup={currentMockup}
                  logoSrc={currentLogo}
                  preset={config}
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 min-w-0 text-xs">
                <p className="font-semibold text-white truncate">Save Current Placement</p>
                <p className="text-[11px] font-mono text-blue-300 tabular-nums mt-0.5">
                  {config.scale}% size · X:{config.xOffset}% · Y:{config.yOffset}%{config.rotation !== 0 ? ` · ${config.rotation}°` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsCreatingPreset(false);
                }}
                placeholder="Preset name (e.g. Front Pocket)..."
                className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="glass-btn-primary px-3.5 py-1.5 text-white rounded-xl text-xs font-semibold shrink-0"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Preset Cards Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {allPresets.map((preset) => {
            const active = isPresetActive(preset);
            const isJustSaved = justSavedId === preset.id;
            return (
              <div
                key={preset.id}
                onClick={() => handleLoadPreset(preset)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleLoadPreset(preset);
                  }
                }}
                className={`p-2 rounded-2xl text-left transition-all cursor-pointer relative group flex flex-col justify-between overflow-hidden ${
                  active
                    ? 'glass-active text-white'
                    : isJustSaved
                    ? 'bg-emerald-500/15 border border-emerald-400/50 text-emerald-200'
                    : 'glass-card glass-card-hover text-slate-200'
                }`}
              >
                {/* Low-Resolution Thumbnail Preview */}
                <div className="relative w-full h-20 rounded-xl overflow-hidden border border-white/[0.08] bg-[#070a11] mb-2">
                  <PresetThumbnail
                    mockup={currentMockup}
                    logoSrc={currentLogo}
                    preset={preset}
                    className="w-full h-full"
                  />

                  {active && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-blue-500/90 backdrop-blur-md text-white text-[10px] font-semibold flex items-center gap-1 shadow-sm border border-white/20">
                      <BookmarkCheck className="w-3 h-3" />
                      Active
                    </span>
                  )}

                  {!preset.isBuiltIn && (
                    <button
                      onClick={(e) => handleDeletePreset(preset.id, e)}
                      title="Delete preset"
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/70 hover:bg-rose-950/90 text-slate-300 hover:text-rose-300 border border-white/10 opacity-0 group-hover:opacity-100 transition-all backdrop-blur-md"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Preset Metadata & Coordinates */}
                <div className="space-y-0.5 min-w-0 px-0.5">
                  <span className="text-xs font-semibold text-slate-100 truncate block leading-tight">
                    {preset.name}
                  </span>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                    <span>{preset.scale}%</span>
                    <span>{preset.xOffset},{preset.yOffset}{preset.rotation !== 0 ? ` · ${preset.rotation}°` : ''}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transform Coordinates with Undo / Redo Stack */}
      <div className="space-y-4 pt-4 border-t border-white/[0.08]">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
            Size &amp; Position
          </label>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSmartAlign}
              title="Geometric auto-center logo relative to print area"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all active:scale-95 ${
                justAligned
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'glass-btn-secondary text-blue-300 hover:text-white'
              }`}
            >
              {justAligned ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Aligned</span>
                </>
              ) : (
                <>
                  <AlignCenter className="w-3 h-3 text-blue-400" />
                  <span>Smart Align</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-0.5 glass-segmented rounded-xl p-0.5">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                title="Undo (Ctrl+Z / ⌘Z)"
                aria-label="Undo placement change"
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  canUndo
                    ? 'text-slate-200 hover:text-white hover:bg-white/[0.1] active:scale-95'
                    : 'text-slate-600 cursor-not-allowed opacity-50'
                }`}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onRedo}
                disabled={!canRedo}
                title="Redo (Ctrl+Y / ⌘Shift+Z)"
                aria-label="Redo placement change"
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  canRedo
                    ? 'text-slate-200 hover:text-white hover:bg-white/[0.1] active:scale-95'
                    : 'text-slate-600 cursor-not-allowed opacity-50'
                }`}
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <div className="w-[1px] h-3.5 bg-white/[0.1] mx-0.5" />
              <button
                onClick={onResetPlacement}
                title="Reset Placement to Center"
                className="px-2 py-1 text-[11px] text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Scale Slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Scale</span>
            <span className="tabular-nums font-mono text-slate-300">{config.scale}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={180}
            value={config.scale}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onChange={(e) => update({ scale: Number(e.target.value) })}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Horizontal Position */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Horizontal Offset (X)</span>
            <span className="tabular-nums font-mono text-slate-300">{config.xOffset}%</span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={-50}
              max={50}
              value={config.xOffset}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onChange={(e) => update({ xOffset: Number(e.target.value) })}
              className="flex-1 cursor-pointer"
            />
            <button
              onClick={() => update({ xOffset: 0 }, true)}
              className="glass-btn-secondary text-[11px] px-2.5 py-1 rounded-lg text-slate-300 hover:text-white"
            >
              Center
            </button>
          </div>
        </div>

        {/* Vertical Position */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Vertical Offset (Y)</span>
            <span className="tabular-nums font-mono text-slate-300">{config.yOffset}%</span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={-50}
              max={50}
              value={config.yOffset}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onChange={(e) => update({ yOffset: Number(e.target.value) })}
              className="flex-1 cursor-pointer"
            />
            <button
              onClick={() => update({ yOffset: 0 }, true)}
              className="glass-btn-secondary text-[11px] px-2.5 py-1 rounded-lg text-slate-300 hover:text-white"
            >
              Center
            </button>
          </div>
        </div>

        {/* Rotation */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Rotation</span>
            <span className="tabular-nums font-mono text-slate-300">{config.rotation}°</span>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={-180}
              max={180}
              value={config.rotation}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onChange={(e) => update({ rotation: Number(e.target.value) })}
              className="flex-1 cursor-pointer"
            />
            <button
              onClick={() => update({ rotation: 0 }, true)}
              className="glass-btn-secondary text-[11px] px-2.5 py-1 rounded-lg text-slate-300 hover:text-white"
            >
              0°
            </button>
          </div>
        </div>
      </div>

      {/* Layer Effects */}
      <div className="space-y-4 pt-4 border-t border-white/[0.08]">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-blue-400" />
            Layer Effects
          </label>
          {config.layerFilter && config.layerFilter !== 'none' && (
            <button
              onClick={() => update({ layerFilter: 'none', filterIntensity: 100 }, true)}
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1 transition-colors px-2 py-0.5 rounded-lg hover:bg-white/[0.08]"
              title="Reset effect to Original"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {layerFilters.map((f) => {
            const isSelected = (config.layerFilter || 'none') === f.id;
            return (
              <button
                key={f.id}
                onClick={() => update({ layerFilter: f.id }, true)}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'glass-active text-white'
                    : 'glass-card glass-card-hover text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span className="font-semibold truncate text-[11px]">{f.label}</span>
                  {isSelected && <Check className="w-3 h-3 text-blue-300 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 leading-tight truncate">{f.desc}</span>
              </button>
            );
          })}
        </div>

        {config.layerFilter && config.layerFilter !== 'none' && (
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs text-slate-300">
              <span>Effect Strength</span>
              <span className="tabular-nums font-mono text-slate-300">
                {config.filterIntensity !== undefined ? config.filterIntensity : 100}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={config.filterIntensity !== undefined ? config.filterIntensity : 100}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onChange={(e) => update({ filterIntensity: Number(e.target.value) })}
              className="w-full cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Surface Physics & Curvature */}
      <div className="space-y-4 pt-4 border-t border-white/[0.08]">
        <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          Surface Realism &amp; Wrap
        </label>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>{currentMockup.printArea.warpType === 'cylinder' ? '3D Cylinder Wrap Depth' : 'Fabric Drape Depth'}</span>
            <span className="tabular-nums font-mono text-slate-300">
              {Math.round(config.curvatureIntensity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={150}
            value={Math.round(config.curvatureIntensity * 100)}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onChange={(e) => update({ curvatureIntensity: Number(e.target.value) / 100 })}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Ink Density (Opacity)</span>
            <span className="tabular-nums font-mono text-slate-300">
              {Math.round(config.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={Math.round(config.opacity * 100)}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onChange={(e) => update({ opacity: Number(e.target.value) / 100 })}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Blend Mode Selection */}
        <div className="space-y-2">
          <label className="text-xs text-slate-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            Composite Blend Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            {blendModes.map((mode) => (
              <button
                key={mode.id}
                onClick={() => update({ blendMode: mode.id }, true)}
                className={`px-3 py-2 rounded-xl text-xs font-medium text-left transition-all ${
                  config.blendMode === mode.id
                    ? 'glass-active text-white'
                    : 'glass-card glass-card-hover text-slate-300'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Finish Type Selection */}
        <div className="space-y-2">
          <label className="text-xs text-slate-300 block">Print Finish</label>
          <div className="grid grid-cols-2 gap-2">
            {finishes.map((finish) => (
              <button
                key={finish.id}
                onClick={() => update({ finish: finish.id }, true)}
                className={`px-3 py-2 rounded-xl text-xs font-medium text-left transition-all ${
                  config.finish === finish.id
                    ? 'glass-active text-white'
                    : 'glass-card glass-card-hover text-slate-300'
                }`}
              >
                {finish.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Guide toggles */}
      <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
        <label className="text-xs text-slate-300 flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showGuides}
            onChange={(e) => onToggleGuides(e.target.checked)}
            className="w-4 h-4 rounded border-white/20 bg-white/5 text-blue-500 focus:ring-blue-500/50 cursor-pointer"
          />
          Show printable boundary lines
        </label>
      </div>
    </div>
  );
};
