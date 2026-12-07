import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Move,
  Eye,
  RefreshCw,
  Undo2,
  Redo2,
  Columns2,
  ArrowLeftRight,
  Check,
  ChevronDown,
} from 'lucide-react';
import { MockupProduct, PlacementConfig } from '../types/mockup';
import { renderMockupToCanvas } from '../utils/canvasRenderer';

interface MockupCanvasProps {
  mockup: MockupProduct;
  allProducts?: MockupProduct[];
  onSelectMockup?: (mockup: MockupProduct) => void;
  logoSrc: string | null;
  config: PlacementConfig;
  showGuides: boolean;
  onUpdateOffset: (xOffset: number, yOffset: number) => void;
  onOpenExport: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onBeginInteraction?: () => void;
  onEndInteraction?: () => void;
}

export const MockupCanvas: React.FC<MockupCanvasProps> = ({
  mockup,
  allProducts = [],
  onSelectMockup,
  logoSrc,
  config,
  showGuides,
  onUpdateOffset,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onBeginInteraction,
  onEndInteraction,
}) => {
  const primaryCanvasRef = useRef<HTMLCanvasElement>(null);
  const secondaryCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [isSideBySide, setIsSideBySide] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [isRenderingPrimary, setIsRenderingPrimary] = useState(false);
  const [isRenderingSecondary, setIsRenderingSecondary] = useState(false);

  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [dragTarget, setDragTarget] = useState<'primary' | 'secondary' | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [initialOffsets, setInitialOffsets] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [secondaryProductId, setSecondaryProductId] = useState<string>(() => {
    const other = allProducts.find((p) => p.id !== mockup.id);
    return other ? other.id : (allProducts[1]?.id || mockup.id);
  });

  useEffect(() => {
    if (secondaryProductId === mockup.id) {
      const other = allProducts.find((p) => p.id !== mockup.id);
      if (other) {
        setSecondaryProductId(other.id);
      }
    }
  }, [mockup.id, allProducts, secondaryProductId]);

  const secondaryMockup =
    allProducts.find((p) => p.id === secondaryProductId) ||
    allProducts.find((p) => p.id !== mockup.id) ||
    mockup;

  const renderPrimary = useCallback(async () => {
    if (!primaryCanvasRef.current) return;
    setIsRenderingPrimary(true);
    try {
      const renderLogo = (!isSideBySide && compareMode) ? null : logoSrc;
      await renderMockupToCanvas(
        primaryCanvasRef.current,
        mockup,
        renderLogo,
        config,
        {
          width: 1200,
          height: 1200,
          showGuides: (!isSideBySide && compareMode) ? false : showGuides,
          colorTint: config.selectedColor,
        }
      );
    } catch (e) {
      console.error('Failed to render primary canvas:', e);
    } finally {
      setIsRenderingPrimary(false);
    }
  }, [mockup, logoSrc, config, showGuides, compareMode, isSideBySide]);

  const renderSecondary = useCallback(async () => {
    if (!secondaryCanvasRef.current || !isSideBySide) return;
    setIsRenderingSecondary(true);
    try {
      const secondaryConfig: PlacementConfig = {
        ...config,
        blendMode: secondaryMockup.defaultBlendMode,
        finish: secondaryMockup.defaultFinish,
      };

      await renderMockupToCanvas(
        secondaryCanvasRef.current,
        secondaryMockup,
        logoSrc,
        secondaryConfig,
        {
          width: 1200,
          height: 1200,
          showGuides,
          colorTint: 'transparent',
        }
      );
    } catch (e) {
      console.error('Failed to render secondary canvas:', e);
    } finally {
      setIsRenderingSecondary(false);
    }
  }, [secondaryMockup, logoSrc, config, showGuides, isSideBySide]);

  useEffect(() => {
    renderPrimary();
  }, [renderPrimary]);

  useEffect(() => {
    if (isSideBySide) {
      renderSecondary();
    }
  }, [renderSecondary, isSideBySide]);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>,
    target: 'primary' | 'secondary'
  ) => {
    if (!logoSrc || (!isSideBySide && compareMode)) return;
    if (onBeginInteraction) {
      onBeginInteraction();
    }
    setIsDraggingLogo(true);
    setDragTarget(target);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialOffsets({ x: config.xOffset, y: config.yOffset });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if not supported
    }
  };

  useEffect(() => {
    if (!isDraggingLogo || !dragStart || !dragTarget) return;

    const handlePointerMove = (e: PointerEvent) => {
      const canvasElement =
        dragTarget === 'primary' ? primaryCanvasRef.current : secondaryCanvasRef.current;
      if (!canvasElement) return;

      const rect = canvasElement.getBoundingClientRect();
      const activeMockup = dragTarget === 'secondary' ? secondaryMockup : mockup;
      const printW = (activeMockup.printArea.width || 0.4) * rect.width;
      const printH = (activeMockup.printArea.height || 0.4) * rect.height;

      const deltaX = ((e.clientX - dragStart.x) / (printW || 1)) * 100;
      const deltaY = ((e.clientY - dragStart.y) / (printH || 1)) * 100;

      const newX = Math.max(-50, Math.min(50, initialOffsets.x + deltaX));
      const newY = Math.max(-50, Math.min(50, initialOffsets.y + deltaY));

      onUpdateOffset(Math.round(newX), Math.round(newY));
    };

    const handlePointerUp = () => {
      setIsDraggingLogo(false);
      setDragTarget(null);
      setDragStart(null);
      if (onEndInteraction) {
        onEndInteraction();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [
    isDraggingLogo,
    dragStart,
    dragTarget,
    initialOffsets,
    mockup,
    secondaryMockup,
    onUpdateOffset,
    onEndInteraction,
  ]);

  const handleSwapProducts = () => {
    if (!onSelectMockup || !secondaryMockup) return;
    const oldPrimary = mockup;
    onSelectMockup(secondaryMockup);
    setSecondaryProductId(oldPrimary.id);
  };

  return (
    <div className="flex-1 flex flex-col h-full select-none overflow-hidden relative">
      {/* Top Glass Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-white/[0.025] border-b border-white/[0.08] text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-semibold text-white truncate">
            {isSideBySide ? 'Side-by-Side Comparison' : mockup.name}
          </span>
          <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
          <span className="text-slate-300/80 hidden sm:inline truncate">
            {isSideBySide
              ? `${mockup.name} vs ${secondaryMockup.name}`
              : mockup.category}
          </span>
          <span className="text-slate-500 hidden lg:inline" aria-hidden="true">·</span>
          <span className="text-slate-400 tabular-nums font-mono hidden lg:inline whitespace-nowrap">
            1200×1200 Preview
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Undo / Redo controls */}
          <div className="flex items-center glass-segmented rounded-xl p-0.5">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo placement (Ctrl+Z / ⌘Z)"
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
              title="Redo placement (Ctrl+Y / ⌘Shift+Z)"
              aria-label="Redo placement change"
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                canRedo
                  ? 'text-slate-200 hover:text-white hover:bg-white/[0.1] active:scale-95'
                  : 'text-slate-600 cursor-not-allowed opacity-50'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* View Mode Toggle: Single vs Side-by-Side Comparison */}
          <div className="flex items-center glass-segmented rounded-xl p-0.5">
            <button
              onClick={() => setIsSideBySide(false)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                !isSideBySide
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Single Product View"
            >
              Single
            </button>
            <button
              onClick={() => setIsSideBySide(true)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isSideBySide
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Compare Current Logo on Two Products Side-by-Side"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Side-by-Side</span>
            </button>
          </div>

          {/* Side-by-Side specific controls */}
          {isSideBySide && (
            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                <span className="text-[11px] text-slate-400 mr-1.5 font-medium hidden xl:inline whitespace-nowrap">
                  Compare with:
                </span>
                <select
                  value={secondaryMockup.id}
                  onChange={(e) => setSecondaryProductId(e.target.value)}
                  className="glass-input text-slate-100 text-xs rounded-xl px-3 py-1.5 pr-7 appearance-none cursor-pointer font-medium"
                >
                  {allProducts.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === mockup.id} className="bg-[#0e1320] text-slate-100">
                      {p.name} {p.id === mockup.id ? '(Active on Left)' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
              </div>

              {onSelectMockup && (
                <button
                  onClick={handleSwapProducts}
                  title="Swap Left and Right Products"
                  className="glass-btn-secondary px-2.5 py-1.5 text-slate-200 hover:text-white rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeftRight className="w-3 h-3 text-blue-400" />
                  <span className="text-[11px] font-medium">Swap</span>
                </button>
              )}
            </div>
          )}

          {/* Compare Blank toggle (available in Single View) */}
          {!isSideBySide && (
            <button
              onClick={() => setCompareMode(!compareMode)}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all font-medium whitespace-nowrap shrink-0 ${
                compareMode
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40 shadow-[0_4px_14px_-4px_rgba(245,158,11,0.35)]'
                  : 'glass-btn-secondary text-slate-200 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{compareMode ? 'Showing Blank' : 'Compare Blank'}</span>
            </button>
          )}

          {/* Zoom Controls */}
          <div className="flex items-center glass-segmented rounded-xl p-0.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
              className="p-1.5 hover:text-white text-slate-300 hover:bg-white/[0.08] rounded-lg transition-colors"
              title="Zoom Out"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono text-[11px] text-slate-200 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, z + 0.15))}
              className="p-1.5 hover:text-white text-slate-300 hover:bg-white/[0.08] rounded-lg transition-colors"
              title="Zoom In"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-1.5 hover:text-white text-slate-300 hover:bg-white/[0.08] rounded-lg transition-colors ml-0.5 border-l border-white/[0.08]"
              title="Reset Zoom"
              aria-label="Reset zoom"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas Viewport Stage */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center p-4 sm:p-6 overflow-auto relative"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(30, 41, 59, 0.25) 0%, rgba(5, 8, 14, 0.72) 78%)',
        }}
      >
        {/* SIDE-BY-SIDE COMPARISON VIEW */}
        {isSideBySide ? (
          <div
            className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-5 transition-transform duration-100 items-stretch"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Panel A: Primary Product */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col group relative">
              <div className="px-4 py-3 bg-white/[0.03] border-b border-white/[0.08] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {mockup.name}
                  </p>
                  <p className="text-[11px] text-blue-300/90 mt-0.5">
                    Primary · {mockup.category}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-emerald-300 flex items-center gap-1 shrink-0">
                  <Check className="w-3 h-3" />
                  Synced
                </span>
              </div>

              <div className="relative aspect-square bg-[#080b12] flex items-center justify-center p-2.5 overflow-hidden">
                <canvas
                  ref={primaryCanvasRef}
                  onPointerDown={(e) => handlePointerDown(e, 'primary')}
                  style={{ touchAction: 'none' }}
                  className={`w-full h-full object-contain block rounded-xl ${
                    logoSrc ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                  }`}
                />

                {logoSrc && (
                  <div className="absolute bottom-3 left-3 glass-nav text-[11px] text-slate-200 px-2.5 py-1 rounded-lg pointer-events-none flex items-center gap-1.5 opacity-75 group-hover:opacity-100 transition-opacity">
                    <Move className="w-3 h-3 text-blue-400" />
                    <span>Drag to reposition</span>
                  </div>
                )}

                {isRenderingPrimary && (
                  <div className="absolute top-3 right-3 glass-nav px-2.5 py-1 rounded-lg text-[11px] text-slate-200 flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                    <span>Rendering</span>
                  </div>
                )}
              </div>

              <div className="px-4 py-2.5 bg-white/[0.02] border-t border-white/[0.07] text-[11px] text-slate-400 flex items-center justify-between">
                <span>Surface</span>
                <span className="text-slate-200 font-medium">
                  {mockup.printArea.warpType === 'cylinder'
                    ? '3D Cylindrical Perspective'
                    : 'Fabric Drape / DTG'}
                </span>
              </div>
            </div>

            {/* Panel B: Secondary Comparison Product */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col group relative">
              <div className="px-4 py-3 bg-white/[0.03] border-b border-white/[0.08] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {secondaryMockup.name}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Comparison · {secondaryMockup.category}
                  </p>
                </div>

                {onSelectMockup && secondaryMockup.id !== mockup.id && (
                  <button
                    onClick={() => onSelectMockup(secondaryMockup)}
                    className="glass-btn-secondary text-[11px] px-2.5 py-1 rounded-lg text-slate-200 hover:text-white font-medium whitespace-nowrap shrink-0"
                    title="Make this product active in the sidebar controls"
                  >
                    Set as Active
                  </button>
                )}
              </div>

              <div className="relative aspect-square bg-[#080b12] flex items-center justify-center p-2.5 overflow-hidden">
                <canvas
                  ref={secondaryCanvasRef}
                  onPointerDown={(e) => handlePointerDown(e, 'secondary')}
                  style={{ touchAction: 'none' }}
                  className={`w-full h-full object-contain block rounded-xl ${
                    logoSrc ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                  }`}
                />

                {logoSrc && (
                  <div className="absolute bottom-3 left-3 glass-nav text-[11px] text-slate-200 px-2.5 py-1 rounded-lg pointer-events-none flex items-center gap-1.5 opacity-75 group-hover:opacity-100 transition-opacity">
                    <Move className="w-3 h-3 text-blue-400" />
                    <span>Drag to reposition</span>
                  </div>
                )}

                {isRenderingSecondary && (
                  <div className="absolute top-3 right-3 glass-nav px-2.5 py-1 rounded-lg text-[11px] text-slate-200 flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                    <span>Rendering</span>
                  </div>
                )}
              </div>

              <div className="px-4 py-2.5 bg-white/[0.02] border-t border-white/[0.07] text-[11px] text-slate-400 flex items-center justify-between">
                <span>Surface</span>
                <span className="text-slate-200 font-medium">
                  {secondaryMockup.printArea.warpType === 'cylinder'
                    ? '3D Cylindrical Perspective'
                    : 'Fabric Drape / DTG'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* SINGLE PRODUCT VIEW */
          <div
            className="relative transition-transform duration-100 rounded-3xl overflow-hidden glass-card p-1.5"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <div className="relative rounded-[18px] overflow-hidden bg-[#080b12]">
              <canvas
                ref={primaryCanvasRef}
                onPointerDown={(e) => handlePointerDown(e, 'primary')}
                style={{ touchAction: 'none' }}
                className={`max-w-[540px] max-h-[540px] w-full h-auto block aspect-square ${
                  logoSrc && !compareMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                }`}
              />

              {logoSrc && !compareMode && (
                <div className="absolute bottom-3.5 left-3.5 glass-nav text-[11px] text-slate-200 px-3 py-1.5 rounded-xl pointer-events-none flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-blue-400" />
                  <span>Drag mockup to reposition · Ctrl+Z to undo</span>
                </div>
              )}

              {isRenderingPrimary && (
                <div className="absolute top-3.5 right-3.5 glass-nav px-3 py-1.5 rounded-xl text-[11px] text-slate-200 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                  <span>Rendering</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Glass Spec Bar */}
      <div className="px-5 py-2.5 bg-white/[0.02] border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-3 flex-wrap">
          {isSideBySide ? (
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                <Columns2 className="w-3.5 h-3.5 text-blue-400" />
                Side-by-Side Comparison
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>
                Left: <strong className="text-slate-200 font-medium">{mockup.name}</strong> ({mockup.category})
              </span>
              <span className="text-slate-500" aria-hidden="true">⟷</span>
              <span>
                Right: <strong className="text-slate-200 font-medium">{secondaryMockup.name}</strong> ({secondaryMockup.category})
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Surface:</span>
                <span className="text-slate-200 font-medium">
                  {mockup.printArea.warpType === 'cylinder'
                    ? '3D Cylindrical Perspective'
                    : 'Fabric Drape / DTG'}
                </span>
              </div>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 hidden sm:flex">
                <span className="text-slate-500">Blend:</span>
                <span className="text-slate-200 font-mono capitalize">{config.blendMode}</span>
              </div>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 hidden sm:flex">
                <span className="text-slate-500">Finish:</span>
                <span className="text-slate-200 font-mono capitalize">{config.finish}</span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Export:</span>
          <span className="text-slate-200 font-mono tabular-nums">1K · 2K · 4K UHD</span>
        </div>
      </div>
    </div>
  );
};
