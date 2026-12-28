import { useState } from 'react';
import { WADA_COMBINATIONS, type WadaCombination } from '../data/sanzoWada';
import { PaletteCard } from './PaletteCard';
import { ScrollReveal } from './ScrollReveal';
import type { AppView } from './TopNav';

interface SavedViewProps {
  savedIds: Set<number>;
  onInspect: (combo: WadaCombination) => void;
  onToggleSave: (comboId: number) => void;
  onClearAll: () => void;
  onNavigate: (view: AppView) => void;
}

export function SavedView({
  savedIds,
  onInspect,
  onToggleSave,
  onClearAll,
  onNavigate,
}: SavedViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const savedCombos = WADA_COMBINATIONS.filter((c) => savedIds.has(c.id));

  return (
    <main className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-12 md:pt-16">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-hairline mb-10 animate-editorial-enter">
        <div>
          <h1 className="font-editorial text-[40px] sm:text-[54px] leading-[1.08] font-normal text-ink">
            Saved Collection
          </h1>
          <p className="mt-3 font-editorial text-[19px] text-ink-muted tabular-nums">
            {savedCombos.length} {savedCombos.length === 1 ? 'combination' : 'combinations'} stored in this browser.
          </p>
        </div>

        {savedCombos.length > 0 && (
          <div className="flex items-center gap-4">
            {confirmClear ? (
              <>
                <span className="font-ui text-[13px] text-ink-muted">Remove all saved plates?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="font-ui text-[12px] font-medium text-card bg-ink btn-tab-radius px-4 py-2 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="font-ui text-[12px] text-ink editorial-link cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
              >
                Clear collection
              </button>
            )}
          </div>
        )}
      </section>

      {savedCombos.length === 0 ? (
        <section className="bg-card rounded-[24px] border border-hairline p-10 sm:p-16 text-center max-w-2xl mx-auto">
          <h2 className="font-editorial text-[30px] leading-[1.2] text-ink">
            Your collection is empty
          </h2>
          <p className="mt-3 font-editorial text-[19px] leading-[1.45] text-ink-muted">
            Bookmark any palette from search results or the 348-plate archive to keep it ready for reference.
          </p>
          <div className="mt-8 flex flex-wrap justify-center items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('finder')}
              className="font-ui text-[14px] font-medium bg-[#d97757] hover:bg-[#c6613f] text-[#faf9f5] btn-tab-radius px-7 py-3 cursor-pointer transition-colors"
            >
              Find a Color
            </button>
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="font-ui text-[14px] font-medium text-ink editorial-link cursor-pointer"
            >
              Browse all 348
            </button>
          </div>
        </section>
      ) : (
        <div
          data-testid="saved-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {savedCombos.map((combo, index) => (
            <ScrollReveal key={combo.id} delayMs={(index % 3) * 45} className="h-full">
              <PaletteCard
                combo={combo}
                isSaved={true}
                onInspect={onInspect}
                onToggleSave={onToggleSave}
              />
            </ScrollReveal>
          ))}
        </div>
      )}
    </main>
  );
}
