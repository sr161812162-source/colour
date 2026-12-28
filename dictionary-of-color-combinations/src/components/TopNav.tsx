import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ScrollProgressBar } from './ScrollProgressBar';
import { SkyToggle } from './SkyToggle';

export type AppView = 'finder' | 'archive' | 'colors' | 'saved';

interface TopNavProps {
  activeView: AppView;
  savedCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onRandomPalette: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'finder', label: 'Find Color' },
  { id: 'archive', label: 'All 348' },
  { id: 'colors', label: '159 Colors' },
  { id: 'saved', label: 'Saved' },
];

export function TopNav({
  activeView,
  savedCount,
  isDark,
  onToggleTheme,
  onNavigate,
  onRandomPalette,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-30 bg-canvas border-b border-hairline transition-colors duration-300">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('finder')}
          className="font-ui text-[12px] font-bold tracking-[0.12em] uppercase text-ink whitespace-nowrap shrink-0 cursor-pointer text-left hover:opacity-75 transition-opacity"
        >
          Dictionary of Color
        </button>

        {/* Zone 2: Desktop navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const displayLabel =
              item.id === 'saved' && savedCount > 0 ? `Saved (${savedCount})` : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`font-ui text-[12px] font-medium tracking-[-0.02em] whitespace-nowrap shrink-0 cursor-pointer transition-colors py-2 ${
                  isActive
                    ? 'text-ink editorial-link'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {displayLabel}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Sky theme switch + Random Plate button */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <SkyToggle checked={isDark} onChange={onToggleTheme} size={10.5} />
          <button
            type="button"
            onClick={onRandomPalette}
            className="font-ui text-[12px] font-medium tracking-[-0.01em] bg-card text-ink border border-hairline btn-tab-radius px-5 py-2.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-warm transition-colors"
          >
            Random Plate
          </button>
        </div>

        {/* Mobile controls: Sky toggle + Menu button */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          <SkyToggle checked={isDark} onChange={onToggleTheme} size={9.5} />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center w-10 h-10 text-ink cursor-pointer"
          >
            {mobileOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden bg-card border-t border-hairline px-5 py-4 transition-colors duration-300"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const displayLabel =
                item.id === 'saved' && savedCount > 0 ? `Saved (${savedCount})` : item.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`font-ui text-[15px] text-left py-2.5 cursor-pointer ${
                    isActive
                      ? 'text-ink font-semibold editorial-link'
                      : 'text-ink-muted font-normal'
                  }`}
                >
                  {displayLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onRandomPalette();
              }}
              className="mt-3 font-ui text-[14px] font-medium bg-canvas text-ink border border-hairline btn-tab-radius px-5 py-3 text-center cursor-pointer"
            >
              Random Plate
            </button>
          </div>
        </nav>
      )}
      <ScrollProgressBar />
    </header>
  );
}
