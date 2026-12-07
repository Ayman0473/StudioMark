import React, { useState, useEffect } from 'react';
import { Download, Loader2, ExternalLink, RefreshCw } from 'lucide-react';
import { MockupProduct, PlacementConfig, ExportResolution } from '../types/mockup';
import { MOCKUP_PRODUCTS } from '../data/mockups';
import { exportHighResolution, downloadDataUrl } from '../utils/canvasRenderer';

interface BatchExportViewProps {
  currentLogo: string | null;
  config: PlacementConfig;
  allProducts?: MockupProduct[];
  onSelectMockup: (mockup: MockupProduct) => void;
}

export const BatchExportView: React.FC<BatchExportViewProps> = ({
  currentLogo,
  config,
  allProducts,
  onSelectMockup,
}) => {
  const availableProducts = allProducts && allProducts.length > 0 ? allProducts : MOCKUP_PRODUCTS;
  const [resolution, setResolution] = useState<ExportResolution>('2K');
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportStatus, setExportStatus] = useState<string>('');

  useEffect(() => {
    let isCancelled = false;

    const generatePreviews = async () => {
      const newPreviews: Record<string, string> = {};
      for (const prod of availableProducts) {
        if (isCancelled) return;
        try {
          const { dataUrl } = await exportHighResolution(
            prod,
            currentLogo,
            config,
            '1K',
            'jpeg',
            0.85
          );
          newPreviews[prod.id] = dataUrl;
        } catch (e) {
          console.error(e);
        }
      }
      if (!isCancelled) {
        setPreviews(newPreviews);
      }
    };

    generatePreviews();
    return () => {
      isCancelled = true;
    };
  }, [currentLogo, config, availableProducts]);

  const handleDownloadSingle = async (prod: MockupProduct) => {
    setLoadingMap((prev) => ({ ...prev, [prod.id]: true }));
    try {
      const { dataUrl, filename } = await exportHighResolution(
        prod,
        currentLogo,
        config,
        resolution,
        'png'
      );
      downloadDataUrl(dataUrl, filename);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMap((prev) => ({ ...prev, [prod.id]: false }));
    }
  };

  const handleDownloadAll = async () => {
    setIsExportingAll(true);
    try {
      for (let i = 0; i < availableProducts.length; i++) {
        const prod = availableProducts[i];
        setExportStatus(`Exporting ${i + 1}/${availableProducts.length}: ${prod.name} (${resolution})...`);
        const { dataUrl, filename } = await exportHighResolution(
          prod,
          currentLogo,
          config,
          resolution,
          'png'
        );
        downloadDataUrl(dataUrl, filename);
        await new Promise((r) => setTimeout(r, 400));
      }
      setExportStatus('Completed! All mockups exported.');
      setTimeout(() => {
        setIsExportingAll(false);
        setExportStatus('');
      }, 1000);
    } catch (e) {
      console.error(e);
      setExportStatus('Error during export');
      setIsExportingAll(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full glass-panel rounded-2xl overflow-y-auto p-5 sm:p-7">
      <div className="max-w-6xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <h2 className="text-xl font-bold text-white font-display">Batch Product Showcase</h2>
            <p className="text-xs text-slate-400 mt-1">
              Export all apparel, drinkware, and accessories simultaneously in crisp high definition
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Resolution Selector */}
            <div className="flex items-center p-1 glass-segmented rounded-xl text-xs font-mono">
              {(['1K', '2K', '4K'] as ExportResolution[]).map((res) => (
                <button
                  key={res}
                  onClick={() => setResolution(res)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                    resolution === res
                      ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>

            {/* Export All Button */}
            <button
              onClick={handleDownloadAll}
              disabled={isExportingAll}
              className="glass-btn-primary flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isExportingAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{exportStatus || 'Exporting...'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Export All ({resolution})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {availableProducts.map((prod) => {
            const previewUrl = previews[prod.id] || prod.imageSrc;
            const isLoading = loadingMap[prod.id] || false;

            return (
              <div
                key={prod.id}
                className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div className="p-4 border-b border-white/[0.08] bg-white/[0.02] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-white truncate">{prod.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{prod.description}</p>
                  </div>
                  <button
                    onClick={() => onSelectMockup(prod)}
                    className="glass-btn-secondary px-2.5 py-1.5 rounded-xl text-xs text-blue-300 hover:text-white flex items-center gap-1 shrink-0"
                  >
                    <span>Edit</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* Mockup Preview Area */}
                <div className="relative aspect-square bg-[#080b12] flex items-center justify-center p-4 overflow-hidden">
                  <img
                    src={previewUrl}
                    alt={prod.name}
                    className="max-h-full max-w-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                  {!previews[prod.id] && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-xs">
                      <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
                    </div>
                  )}
                </div>

                {/* Footer with Single Download */}
                <div className="p-4 bg-white/[0.02] border-t border-white/[0.07] flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {resolution} · PNG Lossless
                  </span>
                  <button
                    onClick={() => handleDownloadSingle(prod)}
                    disabled={isLoading}
                    className="glass-btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs text-slate-100 font-medium disabled:opacity-50"
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-blue-400" />
                    )}
                    <span>Download {resolution}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
