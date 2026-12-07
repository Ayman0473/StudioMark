import React, { useState } from 'react';
import {
  X,
  Download,
  Check,
  Loader2,
  Archive,
} from 'lucide-react';
import { MockupProduct, PlacementConfig, ExportResolution, ExportFormat } from '../types/mockup';
import { exportHighResolution, downloadDataUrl } from '../utils/canvasRenderer';
import { MOCKUP_PRODUCTS } from '../data/mockups';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMockup: MockupProduct;
  allProducts?: MockupProduct[];
  logoSrc: string | null;
  config: PlacementConfig;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  currentMockup,
  allProducts,
  logoSrc,
  config,
}) => {
  const availableProducts = allProducts && allProducts.length > 0 ? allProducts : MOCKUP_PRODUCTS;
  const [resolution, setResolution] = useState<ExportResolution>('2K');
  const [format, setFormat] = useState<ExportFormat>('png');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<string>('');
  const [batchMode, setBatchMode] = useState(false);
  const [selectedMockupsForBatch, setSelectedMockupsForBatch] = useState<string[]>(
    availableProducts.map((m) => m.id)
  );

  if (!isOpen) return null;

  const resolutionDetails = {
    '1K': { px: '1024 × 1024', desc: 'Standard web, social media previews, fast generation' },
    '2K': { px: '2048 × 2048', desc: 'High-res Retina display, e-commerce PDP, presentations' },
    '4K': { px: '4096 × 4096', desc: 'Ultra-HD print-ready, packaging proof, 300 DPI master' },
  };

  const handleExportSingle = async () => {
    setIsExporting(true);
    setExportProgress(`Generating ${resolution} preview (${resolutionDetails[resolution].px})...`);
    try {
      const { dataUrl, filename } = await exportHighResolution(
        currentMockup,
        logoSrc,
        config,
        resolution,
        format
      );
      downloadDataUrl(dataUrl, filename);
      setExportProgress('Done! File downloaded.');
      setTimeout(() => {
        setIsExporting(false);
        setExportProgress('');
        onClose();
      }, 700);
    } catch (err) {
      console.error('Export failed:', err);
      setExportProgress('Export failed. Please try again.');
      setIsExporting(false);
    }
  };

  const handleExportBatch = async () => {
    setIsExporting(true);
    try {
      const targets = availableProducts.filter((m) => selectedMockupsForBatch.includes(m.id));
      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        setExportProgress(`Exporting ${i + 1}/${targets.length}: ${item.name} (${resolution})...`);
        const { dataUrl, filename } = await exportHighResolution(
          item,
          logoSrc,
          config,
          resolution,
          format
        );
        downloadDataUrl(dataUrl, filename);
        await new Promise((r) => setTimeout(r, 400));
      }
      setExportProgress('Batch export completed!');
      setTimeout(() => {
        setIsExporting(false);
        setExportProgress('');
        onClose();
      }, 1000);
    } catch (err) {
      console.error('Batch export failed:', err);
      setExportProgress('Batch export error.');
      setIsExporting(false);
    }
  };

  const toggleMockupSelection = (id: string) => {
    if (selectedMockupsForBatch.includes(id)) {
      if (selectedMockupsForBatch.length > 1) {
        setSelectedMockupsForBatch(selectedMockupsForBatch.filter((m) => m !== id));
      }
    } else {
      setSelectedMockupsForBatch([...selectedMockupsForBatch, id]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-glass-backdrop"
    >
      <div className="glass-modal rounded-3xl w-full max-w-lg overflow-hidden animate-glass-modal">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h3 id="export-modal-title" className="text-base font-bold text-white font-display">
              Export High-Resolution Preview
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Render pixel-perfect product mockups with applied logo transformations
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isExporting}
            aria-label="Close export modal"
            className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-xl hover:bg-white/[0.08]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Export Mode Toggle */}
          <div className="flex items-center p-1 glass-segmented rounded-xl text-xs font-medium">
            <button
              onClick={() => setBatchMode(false)}
              className={`flex-1 py-2 rounded-lg transition-all ${
                !batchMode
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Current Mockup ({currentMockup.name.split(' ')[0]})
            </button>
            <button
              onClick={() => setBatchMode(true)}
              className={`flex-1 py-2 rounded-lg transition-all ${
                batchMode
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All Products Batch ({availableProducts.length})
            </button>
          </div>

          {/* Resolution Affordance (1K, 2K, 4K) */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-slate-200 tracking-wide block">
              Output Resolution
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(['1K', '2K', '4K'] as ExportResolution[]).map((res) => {
                const info = resolutionDetails[res];
                const isSelected = resolution === res;
                return (
                  <button
                    key={res}
                    onClick={() => setResolution(res)}
                    className={`p-3 rounded-2xl text-left transition-all ${
                      isSelected
                        ? 'glass-active text-white'
                        : 'glass-card glass-card-hover text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white font-mono">{res}</span>
                      {isSelected && <Check className="w-4 h-4 text-blue-300" />}
                    </div>
                    <p className="text-[11px] font-mono text-slate-300/80 mt-1 tabular-nums">
                      {info.px}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 pt-0.5">
              {resolutionDetails[resolution].desc}
            </p>
          </div>

          {/* Batch selection items */}
          {batchMode && (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-slate-200 tracking-wide block">
                Select Products to Include
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs max-h-40 overflow-y-auto pr-1">
                {availableProducts.map((prod) => {
                  const isChecked = selectedMockupsForBatch.includes(prod.id);
                  return (
                    <button
                      key={prod.id}
                      onClick={() => toggleMockupSelection(prod.id)}
                      className={`p-2.5 rounded-xl text-left flex items-center gap-2.5 transition-all ${
                        isChecked
                          ? 'glass-active text-white'
                          : 'glass-card text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-blue-500 border-blue-300 text-white'
                            : 'border-white/20 bg-white/5'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" />}
                      </div>
                      <span className="truncate">{prod.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Format selection */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
            <span className="text-xs text-slate-200 font-medium">Image Format</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFormat('png')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  format === 'png'
                    ? 'glass-active text-white'
                    : 'glass-card glass-card-hover text-slate-300'
                }`}
              >
                PNG (Lossless)
              </button>
              <button
                onClick={() => setFormat('jpeg')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  format === 'jpeg'
                    ? 'glass-active text-white'
                    : 'glass-card glass-card-hover text-slate-300'
                }`}
              >
                JPEG (Photo)
              </button>
            </div>
          </div>

          {/* Status Message */}
          {exportProgress && (
            <div className="p-3 glass-card rounded-xl flex items-center gap-2.5 text-xs text-blue-300 font-mono">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
              <span>{exportProgress}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-white/[0.03] border-t border-white/[0.08]">
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {resolution} · {format.toUpperCase()} · 300 DPI ready
          </span>
          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="glass-btn-secondary px-4 py-2 text-xs font-medium text-slate-200 hover:text-white rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={batchMode ? handleExportBatch : handleExportSingle}
              disabled={isExporting}
              className="glass-btn-primary flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white rounded-xl disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : batchMode ? (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  <span>Download All ({selectedMockupsForBatch.length})</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {resolution} Preview</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
