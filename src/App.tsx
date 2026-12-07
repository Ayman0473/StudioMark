import React, { useState } from 'react';
import { TopBar } from './components/TopBar';
import { LogoUploader } from './components/LogoUploader';
import { ControlsPanel } from './components/ControlsPanel';
import { MockupCanvas } from './components/MockupCanvas';
import { ExportModal } from './components/ExportModal';
import { AiNanoStudio } from './components/AiNanoStudio';
import { AiProStudio } from './components/AiProStudio';
import { BatchExportView } from './components/BatchExportView';
import { MOCKUP_PRODUCTS, SAMPLE_LOGOS } from './data/mockups';
import { MockupProduct, PlacementConfig } from './types/mockup';
import { usePlacementHistory } from './hooks/usePlacementHistory';
import { Coffee, Shirt, ShoppingBag, Wind } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'mockups' | 'ai-nano' | 'ai-pro' | 'batch'>('mockups');
  const [products, setProducts] = useState<MockupProduct[]>(MOCKUP_PRODUCTS);
  const [currentMockup, setCurrentMockup] = useState<MockupProduct>(MOCKUP_PRODUCTS[0]);

  // Default to sample Apex brand logo so user sees immediate live mockup preview
  const [currentLogo, setCurrentLogo] = useState<string | null>(SAMPLE_LOGOS[0].src);
  const [rawLogo, setRawLogo] = useState<string | null>(SAMPLE_LOGOS[0].src);
  const [logoName, setLogoName] = useState<string>('Apex Studio Emblem');

  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  // Undo/Redo history stack for placement configuration
  const {
    config,
    canUndo,
    canRedo,
    undo,
    redo,
    pushState,
    updateLive,
    beginInteraction,
    endInteraction,
    resetStack,
  } = usePlacementHistory({
    xOffset: 0,
    yOffset: 0,
    scale: 75,
    rotation: 0,
    opacity: 0.95,
    blendMode: MOCKUP_PRODUCTS[0].defaultBlendMode,
    finish: MOCKUP_PRODUCTS[0].defaultFinish,
    selectedColor: 'transparent',
    curvatureIntensity: 1.0,
    shadowIntensity: 0.5,
    layerFilter: 'none',
    filterIntensity: 100,
  });

  const handleSelectMockup = (mockup: MockupProduct) => {
    setCurrentMockup(mockup);
    const newConfig: PlacementConfig = {
      ...config,
      blendMode: mockup.defaultBlendMode,
      finish: mockup.defaultFinish,
      selectedColor: 'transparent',
    };
    resetStack(newConfig);
  };

  const handleResetPlacement = () => {
    pushState({
      ...config,
      xOffset: 0,
      yOffset: 0,
      scale: 75,
      rotation: 0,
      opacity: 0.95,
      curvatureIntensity: 1.0,
    });
  };

  const handleUpdateOffset = (xOffset: number, yOffset: number) => {
    updateLive({ ...config, xOffset, yOffset });
  };

  const handleSelectLogo = (
    logoSrc: string | null,
    name: string = 'Custom Logo',
    isAdjustment: boolean = false
  ) => {
    setCurrentLogo(logoSrc);
    if (!isAdjustment) {
      setRawLogo(logoSrc);
    }
    setLogoName(name || (logoSrc ? 'Custom Logo' : 'No Logo'));
  };

  // Callback from AI Studio when an image is saved as custom mockup
  const handleSetCustomMockup = (imgUrl: string, name: string) => {
    const customItem: MockupProduct = {
      id: `custom-${Date.now()}`,
      name: name || 'Custom AI Mockup',
      category: 'Accessories',
      imageSrc: imgUrl,
      description: 'Custom AI generated product scene and backdrop.',
      printArea: {
        x: 0.5,
        y: 0.5,
        width: 0.35,
        height: 0.35,
        curvature: 0.2,
        warpType: 'flat',
      },
      defaultBlendMode: 'multiply',
      defaultFinish: 'screenprint',
      availableColors: [{ name: 'Original', hex: 'transparent' }],
    };

    setProducts([customItem, ...products]);
    setCurrentMockup(customItem);
    resetStack({
      ...config,
      blendMode: 'multiply',
      finish: 'screenprint',
      selectedColor: 'transparent',
    });
    setActiveTab('mockups');
  };

  // Helper icons for mockup categories
  const getProductIcon = (id: string) => {
    switch (id) {
      case 'ceramic-mug':
        return <Coffee className="w-4 h-4" />;
      case 'cotton-tshirt':
        return <Shirt className="w-4 h-4" />;
      case 'canvas-tote':
        return <ShoppingBag className="w-4 h-4" />;
      case 'hoodie-fleece':
        return <Wind className="w-4 h-4" />;
      default:
        return <Shirt className="w-4 h-4" />;
    }
  };

  return (
    <div className="relative flex flex-col min-h-screen md:h-screen w-screen md:overflow-hidden bg-[#06080f] text-slate-100 font-sans">
      {/* Atmospheric Ambient Background Layer */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Deep obsidian radial base */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 65% at 50% 0%, rgba(30, 58, 138, 0.22) 0%, rgba(15, 23, 42, 0.35) 45%, rgba(6, 8, 15, 1) 100%)',
          }}
        />
        {/* Ambient blurred gradient orbs for glass refraction */}
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full blur-[120px] opacity-40"
          style={{
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.42) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-[38%] right-[-8%] w-[560px] h-[560px] rounded-full blur-[140px] opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(37, 99, 235, 0.36) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-36 left-[28%] w-[480px] h-[480px] rounded-full blur-[130px] opacity-25"
          style={{
            background: 'radial-gradient(circle, rgba(96, 165, 250, 0.25) 0%, transparent 70%)',
          }}
        />
        {/* Subtle physical frost grain */}
        <div className="absolute inset-0 bg-noise-overlay opacity-[0.025]" />
      </div>

      {/* Floating Glass Top Navigation */}
      <TopBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenExport={() => setIsExportModalOpen(true)}
      />

      {/* Main Workspace Body */}
      <div className="relative z-10 flex-1 flex md:overflow-hidden p-3 sm:p-4 gap-3 sm:gap-4">
        {activeTab === 'mockups' && (
          <div className="flex-1 flex flex-col md:flex-row gap-3 sm:gap-4 md:h-full md:overflow-hidden">
            {/* Left Floating Glass Configuration Sidebar */}
            <aside className="w-full md:w-[370px] lg:w-[410px] glass-panel rounded-2xl flex flex-col md:h-full shrink-0 overflow-hidden">
              {/* Product Selector Bar */}
              <div className="p-4 border-b border-white/[0.08] bg-white/[0.02]">
                <span className="text-xs font-semibold text-slate-300 tracking-wide block mb-3">
                  Select Product Surface
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {products.map((prod) => {
                    const isSelected = currentMockup.id === prod.id;
                    return (
                      <button
                        key={prod.id}
                        onClick={() => handleSelectMockup(prod)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? 'glass-active text-white'
                            : 'glass-card glass-card-hover text-slate-300 hover:text-white'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-blue-500 text-white shadow-[0_4px_12px_rgba(59,130,246,0.45)]'
                              : 'bg-white/[0.06] text-slate-300 border border-white/[0.07]'
                          }`}
                        >
                          {getProductIcon(prod.id)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate leading-tight">
                            {prod.name.split(' ')[0]} {prod.name.split(' ')[1] || ''}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {prod.category}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable controls area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                <LogoUploader
                  currentLogo={currentLogo}
                  rawLogo={rawLogo}
                  onSelectLogo={handleSelectLogo}
                  logoName={logoName}
                />

                <ControlsPanel
                  currentMockup={currentMockup}
                  currentLogo={currentLogo}
                  config={config}
                  onChangeConfig={updateLive}
                  onCommitConfig={pushState}
                  onBeginInteraction={beginInteraction}
                  onEndInteraction={endInteraction}
                  canUndo={canUndo}
                  canRedo={canRedo}
                  onUndo={undo}
                  onRedo={redo}
                  showGuides={showGuides}
                  onToggleGuides={setShowGuides}
                  onResetPlacement={handleResetPlacement}
                />
              </div>
            </aside>

            {/* Central Interactive Glass Mockup Canvas */}
            <main className="flex-1 flex flex-col min-h-[540px] md:min-h-0 md:h-full overflow-hidden glass-panel rounded-2xl">
              <MockupCanvas
                mockup={currentMockup}
                allProducts={products}
                onSelectMockup={handleSelectMockup}
                logoSrc={currentLogo}
                config={config}
                showGuides={showGuides}
                onUpdateOffset={handleUpdateOffset}
                onOpenExport={() => setIsExportModalOpen(true)}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={undo}
                onRedo={redo}
                onBeginInteraction={beginInteraction}
                onEndInteraction={endInteraction}
              />
            </main>
          </div>
        )}

        {/* Feature 1: AI Scene & Mockup Studio */}
        {activeTab === 'ai-nano' && (
          <AiNanoStudio
            currentMockup={currentMockup}
            currentLogo={currentLogo}
            config={config}
            onSetCustomMockup={handleSetCustomMockup}
            onSetLogo={handleSelectLogo}
          />
        )}

        {/* Feature 2: High-Quality Pro Generation */}
        {activeTab === 'ai-pro' && (
          <AiProStudio
            onSetCustomMockup={handleSetCustomMockup}
            onSetLogo={handleSelectLogo}
          />
        )}

        {/* Batch Export View */}
        {activeTab === 'batch' && (
          <BatchExportView
            currentLogo={currentLogo}
            config={config}
            allProducts={products}
            onSelectMockup={(m) => {
              setCurrentMockup(m);
              setActiveTab('mockups');
            }}
          />
        )}
      </div>

      {/* High-Resolution Export Modal (1K, 2K, 4K) */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        currentMockup={currentMockup}
        allProducts={products}
        logoSrc={currentLogo}
        config={config}
      />
    </div>
  );
}
