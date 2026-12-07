import React, { useState } from 'react';
import {
  Sparkles,
  Wand2,
  Image as ImageIcon,
  Download,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { GeneratedAiImage, MockupProduct, PlacementConfig } from '../types/mockup';
import { exportHighResolution } from '../utils/canvasRenderer';

interface AiNanoStudioProps {
  currentMockup: MockupProduct;
  currentLogo: string | null;
  config: PlacementConfig;
  onSetCustomMockup: (imgUrl: string, name: string) => void;
  onSetLogo: (imgUrl: string, name: string) => void;
}

export const AiNanoStudio: React.FC<AiNanoStudioProps> = ({
  currentMockup,
  currentLogo,
  config,
  onSetCustomMockup,
  onSetLogo,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'create' | 'edit'>('create');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:3' | '16:9' | '3:4'>('1:1');
  const [selectedSourceImage, setSelectedSourceImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<GeneratedAiImage[]>([]);
  const [activeResult, setActiveResult] = useState<GeneratedAiImage | null>(null);

  const sampleCreatePrompts = [
    'Minimalist ceramic coffee mug on sunlit oak table beside an open book, soft morning sunlight, commercial product photography',
    'Streetwear model wearing an oversized blank white heavy cotton t-shirt in concrete urban setting, cinematic strobe lighting',
    'Natural organic canvas tote bag resting on travertine stone with soft botanical shadows, editorial aesthetic',
    'Modern black heavyweight hoodie hanging against a raw slate textured wall, studio rim lighting, 8k',
  ];

  const sampleEditPrompts = [
    'Add realistic golden hour sunlight and subtle coffee steam rising from the mug',
    'Change the background to a sunny Scandinavian kitchen with soft diffused bokeh',
    'Add authentic embroidery stitching texture and raised threads around the design elements',
    'Place on a rustic weathered wooden table in an artisanal specialty coffee roastery',
  ];

  const captureCurrentCanvasForEdit = async () => {
    try {
      const { dataUrl } = await exportHighResolution(
        currentMockup,
        currentLogo,
        config,
        '1K',
        'png'
      );
      setSelectedSourceImage(dataUrl);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/gemini/create-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspectRatio,
          imageSize: '1K',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      const newGen: GeneratedAiImage = {
        id: `nano-${Date.now()}`,
        url: data.imageUrl,
        prompt: prompt.trim(),
        model: 'gemini-nano-banana-2.1',
        aspectRatio,
        timestamp: Date.now(),
        type: 'nano-created',
      };

      setHistory([newGen, ...history]);
      setActiveResult(newGen);
    } catch (err: any) {
      console.error('Error in create image:', err);
      setErrorMessage(err.message || 'Failed to generate image with gemini-nano-banana-2.1');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!prompt.trim() || !selectedSourceImage) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/gemini/edit-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          imageBase64: selectedSourceImage,
          aspectRatio,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Edit failed');
      }

      const newGen: GeneratedAiImage = {
        id: `nano-edit-${Date.now()}`,
        url: data.imageUrl,
        prompt: prompt.trim(),
        model: 'gemini-nano-banana-2.1',
        aspectRatio,
        timestamp: Date.now(),
        type: 'nano-edited',
      };

      setHistory([newGen, ...history]);
      setActiveResult(newGen);
    } catch (err: any) {
      console.error('Error in edit image:', err);
      setErrorMessage(err.message || 'Failed to edit image with gemini-nano-banana-2.1');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full glass-panel rounded-2xl overflow-y-auto p-5 sm:p-7">
      <div className="max-w-6xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-bold text-white font-display">
                AI Scene &amp; Mockup Studio
              </h2>
              <span className="text-xs text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-blue-300">
                gemini-nano-banana-2.1
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Create product environments from scratch or edit existing mockups using text instructions
            </p>
          </div>

          {/* Sub-tabs: Create vs Edit */}
          <div className="flex items-center p-1 glass-segmented rounded-xl text-xs font-medium self-start sm:self-auto">
            <button
              onClick={() => {
                setActiveSubTab('create');
                setErrorMessage(null);
              }}
              className={`px-4 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 ${
                activeSubTab === 'create'
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Create New Scene
            </button>
            <button
              onClick={() => {
                setActiveSubTab('edit');
                setErrorMessage(null);
                if (!selectedSourceImage) {
                  captureCurrentCanvasForEdit();
                }
              }}
              className={`px-4 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 ${
                activeSubTab === 'edit'
                  ? 'bg-blue-500 text-white shadow-[0_2px_10px_rgba(59,130,246,0.45)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Edit Mockup / Image
            </button>
          </div>
        </div>

        {/* Main Interface Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Prompt & Config Column (5 cols) */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-5">
            {activeSubTab === 'edit' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200 tracking-wide">
                    Source Image to Edit
                  </label>
                  <button
                    onClick={captureCurrentCanvasForEdit}
                    className="text-xs text-blue-300 hover:text-blue-200 transition-colors font-medium"
                  >
                    Use Live Mockup Preview
                  </button>
                </div>

                <div className="flex items-center gap-3 p-2.5 glass-input rounded-xl">
                  {selectedSourceImage ? (
                    <div className="w-16 h-16 rounded-lg bg-[#080b12] border border-white/[0.1] overflow-hidden shrink-0">
                      <img
                        src={selectedSourceImage}
                        alt="Source"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-slate-500 shrink-0">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 text-xs">
                    <p className="text-slate-100 font-medium truncate">
                      {selectedSourceImage ? 'Current Mockup Composition' : 'No source image chosen'}
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      Instructions will transform this base image
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Prompt Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200 tracking-wide flex items-center justify-between">
                <span>Text Prompt</span>
                <span className="text-[11px] text-slate-400 font-normal">Natural language</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  activeSubTab === 'create'
                    ? 'e.g. A white ceramic coffee mug standing on a sunlit oak desk with espresso machine in background...'
                    : 'e.g. Add cinematic evening window shadows and warm lighting reflections on the ceramic mug...'
                }
                rows={4}
                className="w-full glass-input rounded-xl p-3 text-sm text-slate-100 placeholder:text-slate-500 resize-none"
              />
            </div>

            {/* Prompt Inspiration */}
            <div className="space-y-2">
              <span className="text-xs text-slate-400 font-medium block">Prompt ideas</span>
              <div className="flex flex-col gap-2">
                {(activeSubTab === 'create' ? sampleCreatePrompts : sampleEditPrompts).map(
                  (sample, i) => (
                    <button
                      key={i}
                      onClick={() => setPrompt(sample)}
                      className="text-left text-xs text-slate-300 hover:text-white glass-card glass-card-hover rounded-xl p-2.5 line-clamp-2"
                    >
                      &ldquo;{sample}&rdquo;
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Aspect Ratio */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-200 tracking-wide block">
                Aspect Ratio
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['1:1', '4:3', '16:9', '3:4'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2 rounded-xl text-xs font-mono font-medium transition-all ${
                      aspectRatio === ratio
                        ? 'glass-active text-white'
                        : 'glass-card glass-card-hover text-slate-300'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-500/15 border border-rose-400/35 rounded-xl flex items-start gap-2.5 text-xs text-rose-200 backdrop-blur-md">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Generation Error</p>
                  <p className="text-rose-300/90 mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Submit Action */}
            <button
              onClick={activeSubTab === 'create' ? handleCreate : handleEdit}
              disabled={isLoading || !prompt.trim() || (activeSubTab === 'edit' && !selectedSourceImage)}
              className="glass-btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing with Gemini Nano Banana 2.1...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {activeSubTab === 'create'
                      ? 'Create Scene'
                      : 'Apply Scene Edits'}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Result & Showcase Column (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="glass-card rounded-2xl p-5 min-h-[460px] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-200 tracking-wide">
                      Generated Scene
                    </span>
                    {activeResult && (
                      <>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-400 font-mono">
                          {activeResult.model} · {activeResult.aspectRatio}
                        </span>
                      </>
                    )}
                  </div>
                  {activeResult && (
                    <a
                      href={activeResult.url}
                      download={`gemini-nano-${Date.now()}.png`}
                      className="text-xs text-blue-300 hover:text-blue-200 flex items-center gap-1.5 transition-colors font-medium"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-center min-h-[360px] bg-[#070a11] rounded-xl overflow-hidden border border-white/[0.08] relative">
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
                      <div>
                        <p className="text-sm font-semibold text-slate-100">
                          Synthesizing Scene...
                        </p>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm">
                          Model gemini-nano-banana-2.1 is generating pixel diffusion based on your prompt.
                        </p>
                      </div>
                    </div>
                  ) : activeResult ? (
                    <img
                      src={activeResult.url}
                      alt={activeResult.prompt}
                      className="max-h-[460px] w-auto max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center space-y-2 text-slate-500">
                      <Wand2 className="w-10 h-10 stroke-[1.2] text-slate-400" />
                      <p className="text-sm font-medium text-slate-300">
                        No AI scene generated yet
                      </p>
                      <p className="text-xs text-slate-500 max-w-xs">
                        Enter a prompt on the left and click Create Scene to synthesize a backdrop.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {activeResult && (
                <div className="mt-4 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-400 italic truncate max-w-md">
                    &ldquo;{activeResult.prompt}&rdquo;
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSetCustomMockup(activeResult.url, 'AI Backdrop')}
                      className="glass-btn-secondary px-3 py-1.5 rounded-xl text-xs text-slate-100 font-medium flex items-center gap-1.5"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
                      Use as Mockup Backdrop
                    </button>
                    <button
                      onClick={() => onSetLogo(activeResult.url, 'AI Logo')}
                      className="glass-active px-3 py-1.5 rounded-xl text-xs text-white font-medium transition-all flex items-center gap-1.5 hover:brightness-110"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                      Use as Logo
                    </button>
                  </div>
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="glass-card rounded-2xl p-4">
                <span className="text-xs font-semibold text-slate-300 tracking-wide block mb-3">
                  Session Generation History ({history.length})
                </span>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveResult(item)}
                      className={`aspect-square rounded-xl overflow-hidden border transition-all relative group ${
                        activeResult?.id === item.id
                          ? 'border-blue-400 ring-2 ring-blue-500/40'
                          : 'border-white/[0.1] hover:border-white/[0.25]'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.prompt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
