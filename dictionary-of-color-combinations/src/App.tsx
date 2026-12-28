import { useCallback, useEffect, useState } from 'react';
import { WADA_COMBINATIONS, type WadaCombination } from './data/sanzoWada';
import { TopNav, type AppView } from './components/TopNav';
import { ColorFinderView } from './components/ColorFinderView';
import { ArchiveView } from './components/ArchiveView';
import { ColorIndexView } from './components/ColorIndexView';
import { SavedView } from './components/SavedView';
import { SpecimenModal } from './components/SpecimenModal';
import { Footer } from './components/Footer';
import type { CombinationSizeFilter } from './utils/colorSearch';

const SAVED_STORAGE_KEY = 'wada-saved-palettes-v1';
const THEME_STORAGE_KEY = 'wada-theme-v1';

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

function loadSavedIds(): Set<number> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is number => typeof id === 'number' && id >= 1 && id <= 348));
  } catch {
    return new Set();
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('finder');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColorId, setSelectedColorId] = useState<number | null>(null);
  const [inspectedCombo, setInspectedCombo] = useState<WadaCombination | null>(null);
  const [savedIds, setSavedIds] = useState<Set<number>>(() => loadSavedIds());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadInitialTheme());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Archive preset routing key when jumping from footer links
  const [archivePreset, setArchivePreset] = useState<{
    size: CombinationSizeFilter;
    chapter: number | 'all';
    version: number;
  }>({ size: 'all', chapter: 'all', version: 0 });

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...savedIds].sort((a, b) => a - b)));
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }, [savedIds]);

  const handleNavigate = useCallback((view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToArchiveFilter = useCallback(
    (size: CombinationSizeFilter, chapter: number | 'all') => {
      setArchivePreset((prev) => ({ size, chapter, version: prev.version + 1 }));
      setActiveView('archive');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleToggleSave = useCallback((comboId: number) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(comboId)) {
        next.delete(comboId);
      } else {
        next.add(comboId);
      }
      return next;
    });
  }, []);

  const handleClearSaved = useCallback(() => {
    setSavedIds(new Set());
  }, []);

  const handleRandomPalette = useCallback(() => {
    const idx = Math.floor(Math.random() * WADA_COMBINATIONS.length);
    setInspectedCombo(WADA_COMBINATIONS[idx]);
  }, []);

  const handleSearchPigment = useCallback((pigmentName: string) => {
    setInspectedCombo(null);
    setSelectedColorId(null);
    setSearchQuery(pigmentName);
    setActiveView('finder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink transition-colors duration-300">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 bg-card text-ink px-4 py-2 font-ui text-[12px] border border-ink"
      >
        Skip to content
      </a>

      <TopNav
        activeView={activeView}
        savedCount={savedIds.size}
        isDark={theme === 'dark'}
        onToggleTheme={handleToggleTheme}
        onNavigate={handleNavigate}
        onRandomPalette={handleRandomPalette}
      />

      <div id="main-content" className="flex-1">
        {activeView === 'finder' && (
          <ColorFinderView
            query={searchQuery}
            selectedColorId={selectedColorId}
            savedIds={savedIds}
            onQueryChange={setSearchQuery}
            onSelectColorId={setSelectedColorId}
            onInspect={setInspectedCombo}
            onToggleSave={handleToggleSave}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'archive' && (
          <ArchiveView
            key={archivePreset.version}
            initialSize={archivePreset.size}
            initialChapter={archivePreset.chapter}
            savedIds={savedIds}
            onInspect={setInspectedCombo}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeView === 'colors' && (
          <ColorIndexView onSelectPigment={handleSearchPigment} />
        )}

        {activeView === 'saved' && (
          <SavedView
            savedIds={savedIds}
            onInspect={setInspectedCombo}
            onToggleSave={handleToggleSave}
            onClearAll={handleClearSaved}
            onNavigate={handleNavigate}
          />
        )}
      </div>

      <Footer
        onNavigate={handleNavigate}
        onJumpToArchiveFilter={handleJumpToArchiveFilter}
        onRandomPalette={handleRandomPalette}
      />

      <SpecimenModal
        combo={inspectedCombo}
        isSaved={inspectedCombo ? savedIds.has(inspectedCombo.id) : false}
        onClose={() => setInspectedCombo(null)}
        onToggleSave={handleToggleSave}
        onInspectRelated={setInspectedCombo}
        onSearchPigment={handleSearchPigment}
      />
    </div>
  );
}
