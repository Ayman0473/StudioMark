import React from 'react';
import { Download } from 'lucide-react';

interface TopBarProps {
  activeTab: 'mockups' | 'ai-nano' | 'ai-pro' | 'batch';
  setActiveTab: (tab: 'mockups' | 'ai-nano' | 'ai-pro' | 'batch') => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: { id: TopBarProps['activeTab']; label: string }[] = [
  { id: 'mockups', label: 'Mockup Studio' },
  { id: 'ai-nano', label: 'AI Scene Editor' },
  { id: 'ai-pro', label: '4K Pro Studio' },
  { id: 'batch', label: 'Batch Export' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  setActiveTab,
  onOpenExport,
}) => {
  return (
    <div className="px-3 pt-3 sm:px-4 sm:pt-3.5 shrink-0 z-40 sticky top-0">
      <header className="glass-nav rounded-2xl flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-2.5">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => setActiveTab('mockups')}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-blue-300 transition-colors font-display"
        >
          StudioMark
        </button>

        {/* Zone 2: Clean single-line typography navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span>{item.label}</span>
                {/* Animated active underline indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-blue-400 via-blue-500 to-blue-400 transition-all duration-200 ${
                    isActive
                      ? 'opacity-100 scale-x-100 shadow-[0_0_12px_rgba(59,130,246,0.85)]'
                      : 'opacity-0 scale-x-50'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            onClick={onOpenExport}
            className="glass-btn-primary flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export High-Res</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </header>
    </div>
  );
};
