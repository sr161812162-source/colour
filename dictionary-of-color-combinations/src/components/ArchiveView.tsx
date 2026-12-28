import { useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { SWATCH_CHAPTERS, WADA_COMBINATIONS, type WadaCombination } from '../data/sanzoWada';
import {
  filterCombinations,
  padComboNumber,
  type CombinationSizeFilter,
  type CombinationSort,
} from '../utils/colorSearch';
import { PaletteCard } from './PaletteCard';
import { ScrollReveal } from './ScrollReveal';

interface ArchiveViewProps {
  initialSize: CombinationSizeFilter;
  initialChapter: number | 'all';
  savedIds: Set<number>;
  onInspect: (combo: WadaCombination) => void;
  onToggleSave: (comboId: number) => void;
}

export function ArchiveView({
  initialSize,
  initialChapter,
  savedIds,
  onInspect,
  onToggleSave,
}: ArchiveViewProps) {
  const [sizeFilter, setSizeFilter] = useState<CombinationSizeFilter>(initialSize);
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>(initialChapter);
  const [sortOrder, setSortOrder] = useState<CombinationSort>('id-asc');
  const [textFilter, setTextFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(48);

  const filtered = useMemo(() => {
    const byFacet = filterCombinations(WADA_COMBINATIONS, {
      size: sizeFilter,
      swatchChapter: chapterFilter,
      sort: sortOrder,
    });
    const needle = textFilter.trim().toLowerCase();
    if (!needle) return byFacet;
    return byFacet.filter(
      (combo) =>
        padComboNumber(combo.id).includes(needle) ||
        String(combo.id) === needle ||
        combo.colors.some(
          (c) => c.name.toLowerCase().includes(needle) || c.hex.toLowerCase().includes(needle),
        ),
    );
  }, [sizeFilter, chapterFilter, sortOrder, textFilter]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <main className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-12 md:pt-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b border-hairline items-end animate-editorial-enter">
        <div className="lg:col-span-7">
          <h1 className="font-editorial text-[40px] sm:text-[54px] lg:text-[62px] leading-[1.08] font-normal text-ink">
            All 348 Combinations
          </h1>
        </div>
        <div className="lg:col-span-5">
          <p className="font-editorial text-[19px] leading-[1.45] text-ink">
            The complete archive of Sanzo Wada&rsquo;s composed sets: 120 two-color pairings, 120 three-color triads, and 108 four-color harmonies.
          </p>
        </div>
      </section>

      {/* Flat Filter Toolbar */}
      <section className="py-6 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter archive by combination size"
            className="inline-flex items-center bg-warm p-1 rounded-[10px] gap-1"
          >
            {[
              { value: 'all' as const, label: 'All (348)' },
              { value: 2 as const, label: '2 colors (120)' },
              { value: 3 as const, label: '3 colors (120)' },
              { value: 4 as const, label: '4 colors (108)' },
            ].map((option) => {
              const active = sizeFilter === option.value;
              return (
                <button
                  key={String(option.value)}
                  type="button"
                  onClick={() => {
                    setSizeFilter(option.value);
                    setVisibleCount(48);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 font-ui text-[12px] font-medium rounded-[7px] whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'bg-card text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <label className="sr-only" htmlFor="archive-chapter">
            Filter by swatch book chapter
          </label>
          <div className="relative">
            <select
              id="archive-chapter"
              value={String(chapterFilter)}
              onChange={(e) => {
                setChapterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setVisibleCount(48);
              }}
              className="appearance-none bg-card border border-hairline rounded-[10px] pl-3.5 pr-9 py-2 font-ui text-[12px] text-ink cursor-pointer focus:outline-none focus:border-ink"
            >
              <option value="all">All swatch chapters</option>
              {Object.entries(SWATCH_CHAPTERS).map(([key, ch]) => (
                <option key={key} value={key}>
                  {ch.roman}. {ch.title}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              strokeWidth={1.75}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          </div>

          <label className="sr-only" htmlFor="archive-sort">
            Sort combinations
          </label>
          <div className="relative">
            <select
              id="archive-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as CombinationSort)}
              className="appearance-none bg-card border border-hairline rounded-[10px] pl-3.5 pr-9 py-2 font-ui text-[12px] text-ink cursor-pointer focus:outline-none focus:border-ink"
            >
              <option value="id-asc">Plate No. 001 → 348</option>
              <option value="id-desc">Plate No. 348 → 001</option>
              <option value="count-desc">Most colors first</option>
              <option value="hue">By leading hue</option>
            </select>
            <ChevronDown
              size={14}
              strokeWidth={1.75}
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          </div>
        </div>

        <div className="relative flex items-center bg-card border border-hairline rounded-[10px] px-3 w-full lg:w-64 focus-within:border-ink">
          <Search size={14} strokeWidth={1.75} className="text-ink-muted shrink-0 mr-2" aria-hidden="true" />
          <input
            type="text"
            aria-label="Filter archive by pigment name, hex, or plate number"
            value={textFilter}
            onChange={(e) => {
              setTextFilter(e.target.value);
              setVisibleCount(48);
            }}
            placeholder="Filter name, hex, or No."
            className="w-full py-2 bg-transparent font-ui text-[13px] text-ink placeholder:text-ink-placeholder focus:outline-none"
          />
          {textFilter && (
            <button
              type="button"
              onClick={() => setTextFilter('')}
              aria-label="Clear archive filter"
              className="text-ink-muted hover:text-ink cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </section>

      <div className="py-5 flex items-center justify-between font-ui text-[12px] text-ink-muted tabular-nums">
        <span data-testid="archive-count">
          Showing {visible.length} of {filtered.length} palettes
        </span>
        {(sizeFilter !== 'all' || chapterFilter !== 'all' || textFilter) && (
          <button
            type="button"
            onClick={() => {
              setSizeFilter('all');
              setChapterFilter('all');
              setTextFilter('');
              setVisibleCount(48);
            }}
            className="text-ink font-medium editorial-link cursor-pointer"
          >
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card rounded-[24px] border border-hairline p-12 text-center">
          <p className="font-editorial text-[22px] text-ink">
            No palettes match the current filter combination.
          </p>
        </div>
      ) : (
        <>
          <div
            data-testid="archive-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {visible.map((combo, index) => (
              <ScrollReveal key={combo.id} delayMs={(index % 3) * 45} className="h-full">
                <PaletteCard
                  combo={combo}
                  isSaved={savedIds.has(combo.id)}
                  onInspect={onInspect}
                  onToggleSave={onToggleSave}
                />
              </ScrollReveal>
            ))}
          </div>

          {filtered.length > visibleCount && (
            <div className="mt-12 flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 60)}
                className="font-ui text-[14px] font-medium bg-card text-ink border border-hairline btn-tab-radius px-7 py-3 cursor-pointer hover:bg-warm transition-colors"
              >
                Load 60 more
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="font-ui text-[14px] font-medium text-ink editorial-link cursor-pointer"
              >
                Show all {filtered.length} palettes
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
