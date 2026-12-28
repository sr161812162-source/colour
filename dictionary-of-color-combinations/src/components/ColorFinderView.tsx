import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import {
  SWATCH_CHAPTERS,
  WADA_COLORS,
  WADA_COMBINATIONS,
  type WadaCombination,
} from '../data/sanzoWada';
import {
  filterCombinations,
  getCombinationsForColor,
  QUICK_COLOR_FAMILIES,
  searchByResolvedHex,
  searchColorsAndCombinations,
  type CombinationSizeFilter,
  type CombinationSort,
  type ResolvedWordColor,
} from '../utils/colorSearch';
import { PaletteCard } from './PaletteCard';
import { ScrollReveal } from './ScrollReveal';
import { CountUpNumber } from './CountUpNumber';
import type { AppView } from './TopNav';

interface ColorFinderViewProps {
  query: string;
  selectedColorId: number | null;
  savedIds: Set<number>;
  onQueryChange: (nextQuery: string) => void;
  onSelectColorId: (colorId: number | null) => void;
  onInspect: (combo: WadaCombination) => void;
  onToggleSave: (comboId: number) => void;
  onNavigate: (view: AppView) => void;
}

const FEATURED_PLATE_IDS = [12, 48, 128, 184, 267, 326];

export function ColorFinderView({
  query,
  selectedColorId,
  savedIds,
  onQueryChange,
  onSelectColorId,
  onInspect,
  onToggleSave,
  onNavigate,
}: ColorFinderViewProps) {
  const [sizeFilter, setSizeFilter] = useState<CombinationSizeFilter>('all');
  const [sortOrder, setSortOrder] = useState<CombinationSort>('id-asc');
  const [visibleCount, setVisibleCount] = useState(24);

  // Server-resolved color state for arbitrary descriptive phrases (e.g. "stormy north sea", "bruised plum")
  const [aiResolved, setAiResolved] = useState<{
    query: string;
    resolved: ResolvedWordColor | null;
    notAColor: boolean;
    error: string | null;
  } | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  const resultsRef = useRef<HTMLDivElement>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  const localResult = useMemo(() => searchColorsAndCombinations(query, 18), [query]);

  const lastQueryRef = useRef(query);

  // Clear stale AI resolution and abort in-flight request only when the query string actually changes
  useEffect(() => {
    if (lastQueryRef.current.trim().toLowerCase() === query.trim().toLowerCase()) {
      return;
    }
    lastQueryRef.current = query;
    setAiResolved(null);
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
      setIsResolving(false);
    }
  }, [query]);

  const searchResult = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (
      aiResolved &&
      aiResolved.query.trim().toLowerCase() === trimmed &&
      aiResolved.resolved
    ) {
      return searchByResolvedHex(query, aiResolved.resolved, 18);
    }
    return localResult;
  }, [query, aiResolved, localResult]);

  const activeSelectedColor = useMemo(() => {
    if (selectedColorId === null) return null;
    return WADA_COLORS.find((c) => c.id === selectedColorId) ?? null;
  }, [selectedColorId]);

  const baseCombinations = useMemo(() => {
    if (activeSelectedColor) {
      return getCombinationsForColor(activeSelectedColor.id);
    }
    return searchResult.combinations;
  }, [activeSelectedColor, searchResult.combinations]);

  const filteredCombinations = useMemo(() => {
    return filterCombinations(baseCombinations, {
      size: sizeFilter,
      swatchChapter: 'all',
      sort: sortOrder,
    });
  }, [baseCombinations, sizeFilter, sortOrder]);

  const highlightColorIds = useMemo(() => {
    if (activeSelectedColor) return new Set([activeSelectedColor.id]);
    return new Set(searchResult.matches.map((m) => m.color.id));
  }, [activeSelectedColor, searchResult.matches]);

  const featuredCombinations = useMemo(() => {
    return FEATURED_PLATE_IDS.map((id) => WADA_COMBINATIONS.find((c) => c.id === id)).filter(
      (c): c is WadaCombination => Boolean(c),
    );
  }, []);

  const resolveViaServer = async (targetQuery: string) => {
    const trimmed = targetQuery.trim();
    if (!trimmed) return;

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;
    setIsResolving(true);
    setAiResolved(null);

    try {
      const response = await fetch('/api/resolve-color', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      });

      const data = await response.json();
      if (!response.ok) {
        setAiResolved({
          query: trimmed,
          resolved: null,
          notAColor: false,
          error: typeof data?.error === 'string' ? data.error : 'Unable to interpret that color description.',
        });
        return;
      }

      if (!data.recognized) {
        setAiResolved({
          query: trimmed,
          resolved: null,
          notAColor: true,
          error: null,
        });
        return;
      }

      setAiResolved({
        query: trimmed,
        resolved: {
          hex: data.hex,
          label: data.label,
          description: data.description,
          source: 'ai',
        },
        notAColor: false,
        error: null,
      });
      onSelectColorId(null);
      setVisibleCount(24);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiResolved({
        query: trimmed,
        resolved: null,
        notAColor: false,
        error: 'Unable to reach the color interpretation service right now.',
      });
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
        setIsResolving(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setVisibleCount(24);

    // If the phrase is unrecognized locally OR contains unknown descriptive words
    // (like "dried eucalyptus leaf" or "stormy ocean"), resolve it via Gemini for exact accuracy.
    if (localResult.needsInterpretation || localResult.hasCompoundOrUnknownWords) {
      await resolveViaServer(trimmed);
      return;
    }

    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickQuery = (nextQuery: string) => {
    onSelectColorId(null);
    setSizeFilter('all');
    setVisibleCount(24);
    setAiResolved(null);
    onQueryChange(nextQuery);
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleClear = () => {
    onSelectColorId(null);
    setSizeFilter('all');
    setVisibleCount(24);
    setAiResolved(null);
    onQueryChange('');
  };

  const visibleCombinations = filteredCombinations.slice(0, visibleCount);
  const pickerHex = searchResult.targetHex ?? '#c63d3d';
  const showRefineButton =
    !searchResult.isEmptyQuery &&
    !searchResult.directComboId &&
    searchResult.targetSource === 'local' &&
    searchResult.hasCompoundOrUnknownWords;

  return (
    <main className="max-w-[1280px] mx-auto px-5 sm:px-8">
      {/* Asymmetric Editorial Hero Heading Block */}
      <section className="pt-8 pb-7 md:pt-20 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
        <div className="lg:col-span-7">
          <h1
            className="font-ui font-bold text-ink text-[clamp(2.05rem,4.9vw,3.8125rem)] leading-[1.08] tracking-[-0.12px]"
            style={{ textWrap: 'balance' }}
          >
            Describe any color. Discover all{' '}
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="editorial-link cursor-pointer font-bold inline"
            >
              348 palettes
            </button>{' '}
            built around it.
          </h1>
        </div>

        <div className="lg:col-span-5">
          <p className="font-editorial text-[20px] leading-[1.45] text-ink max-w-[44ch]">
            Type any color in words &mdash; from &ldquo;lime yellow&rdquo; and &ldquo;electric magenta&rdquo; to &ldquo;stormy sea&rdquo; &mdash; or enter a hex value. Select the closest shade from Sanzo Wada&rsquo;s{' '}
            <button
              type="button"
              onClick={() => onNavigate('colors')}
              className="editorial-link cursor-pointer inline"
            >
              159 archival colors
            </button>{' '}
            to view every matching combination.
          </p>
        </div>
      </section>

      {/* Featured Manilla Search Card (Level 2 surface, flat, 24px radius) */}
      <section
        aria-label="Color search"
        className="bg-featured rounded-[24px] p-6 sm:p-10 md:p-12 animate-editorial-enter"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <label
            htmlFor="color-search-input"
            className="block font-editorial text-[22px] sm:text-[24px] leading-[1.3] text-ink"
          >
            Which color are you looking for?
          </label>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            <div className="relative flex-1 flex items-center bg-card border border-strong rounded-[12px] px-4 focus-within:border-ink transition-colors">
              <Search
                size={18}
                strokeWidth={1.75}
                className="text-ink-muted shrink-0 mr-3"
                aria-hidden="true"
              />
              <input
                id="color-search-input"
                type="text"
                value={query}
                onChange={(e) => {
                  onSelectColorId(null);
                  setSizeFilter('all');
                  setVisibleCount(24);
                  onQueryChange(e.target.value);
                }}
                placeholder='Try "lime yellow" or "electric magenta"'
                autoComplete="off"
                className="w-full py-3.5 bg-transparent font-editorial text-[18px] sm:text-[20px] text-ink placeholder:text-ink-placeholder focus:outline-none"
              />

              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search"
                  className="p-1.5 text-ink-muted hover:text-ink cursor-pointer shrink-0 mr-1"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              )}

              <label
                htmlFor="hex-color-picker"
                title="Pick a custom color to match"
                className="shrink-0 flex items-center gap-2 pl-3 border-l border-hairline cursor-pointer"
              >
                <span className="sr-only">Pick a custom color swatch</span>
                <input
                  id="hex-color-picker"
                  type="color"
                  value={pickerHex}
                  onChange={(e) => {
                    onSelectColorId(null);
                    setSizeFilter('all');
                    setVisibleCount(24);
                    setAiResolved(null);
                    onQueryChange(e.target.value);
                  }}
                  className="w-7 h-7 cursor-pointer bg-transparent border border-strong rounded-[4px] p-0"
                />
              </label>
            </div>

            {/* Single Clay Filled CTA button (strictly reserved per DESIGN.md) */}
            <button
              type="submit"
              disabled={isResolving}
              className="font-ui text-[15px] font-medium bg-[#d97757] hover:bg-[#c6613f] disabled:opacity-70 text-[#faf9f5] btn-tab-radius px-8 py-3.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {isResolving ? 'Matching color...' : 'Find Combinations'}
            </button>
          </div>

          {/* Unboxed quick color family & compound examples */}
          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <span className="font-ui text-[12px] font-medium text-ink-muted">
              Try searching:
            </span>
            {QUICK_COLOR_FAMILIES.map((family) => {
              const isActive = query.trim().toLowerCase() === family.query;
              return (
                <button
                  key={family.query}
                  type="button"
                  onClick={() => handleQuickQuery(family.query)}
                  className={`inline-flex items-center gap-2 font-ui text-[13px] cursor-pointer transition-colors py-0.5 ${
                    isActive
                      ? 'text-ink font-semibold editorial-link'
                      : 'text-ink/85 hover:text-ink hover:underline decoration-1 underline-offset-3'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 border border-ink/25 inline-block shrink-0"
                    style={{ backgroundColor: family.swatch }}
                  />
                  <span>{family.label}</span>
                </button>
              );
            })}
          </div>
        </form>
      </section>

      {/* Results Area */}
      <div ref={resultsRef} className="scroll-mt-20">
        {isResolving ? (
          <section className="mt-14 bg-card rounded-[24px] border border-hairline p-10 text-center">
            <h2 className="font-editorial text-[28px] leading-[1.2] text-ink">
              Matching &ldquo;{query.trim()}&rdquo; to its exact pigment
            </h2>
            <p className="mt-2 font-ui text-[13px] text-ink-muted">
              Interpreting your description and ranking Sanzo Wada&rsquo;s 159 archival colors...
            </p>
          </section>
        ) : searchResult.isEmptyQuery ? (
          <>
            {/* Editorial Archive Summary Strip (Oat Warm secondary surface) */}
            <ScrollReveal>
              <section
                data-testid="archive-summary-strip"
                className="mt-12 bg-warm rounded-[24px] p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6"
              >
                <div>
                  <p className="font-editorial text-[36px] sm:text-[42px] leading-none text-ink tabular-nums">
                    <CountUpNumber value={348} />
                  </p>
                  <p className="mt-2 font-ui text-[12px] font-medium text-ink-muted">
                    Total color combinations
                  </p>
                </div>
                <div>
                  <p className="font-editorial text-[36px] sm:text-[42px] leading-none text-ink tabular-nums">
                    <CountUpNumber value={159} />
                  </p>
                  <p className="mt-2 font-ui text-[12px] font-medium text-ink-muted">
                    Unique archival pigments
                  </p>
                </div>
                <div>
                  <p className="font-editorial text-[36px] sm:text-[42px] leading-none text-ink tabular-nums">
                    <CountUpNumber value={120} /> / <CountUpNumber value={120} />
                  </p>
                  <p className="mt-2 font-ui text-[12px] font-medium text-ink-muted">
                    Two- and three-color sets
                  </p>
                </div>
                <div>
                  <p className="font-editorial text-[36px] sm:text-[42px] leading-none text-ink tabular-nums">
                    <CountUpNumber value={108} />
                  </p>
                  <p className="mt-2 font-ui text-[12px] font-medium text-ink-muted">
                    Four-color compositions
                  </p>
                </div>
              </section>
            </ScrollReveal>

            {/* Selected Archival Plates */}
            <section className="mt-16 md:mt-20">
              <ScrollReveal variant="subtle">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline mb-8">
                  <div>
                    <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.15] font-normal text-ink">
                      Selected plates from the dictionary
                    </h2>
                    <p className="mt-2 font-editorial text-[18px] text-ink-muted">
                      A curated sampling of Sanzo Wada&rsquo;s two-, three-, and four-color harmonies.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('archive')}
                    className="font-ui text-[14px] font-medium text-ink editorial-link inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>Browse all 348</span>
                    <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredCombinations.map((combo, index) => (
                  <ScrollReveal key={combo.id} delayMs={(index % 3) * 55} className="h-full">
                    <PaletteCard
                      combo={combo}
                      isSaved={savedIds.has(combo.id)}
                      onInspect={onInspect}
                      onToggleSave={onToggleSave}
                    />
                  </ScrollReveal>
                ))}
              </div>
            </section>
          </>
        ) : searchResult.isUnrecognized ? (
          <section className="mt-14 bg-card rounded-[24px] border border-hairline p-8 sm:p-12 text-center max-w-2xl mx-auto">
            {aiResolved?.error ? (
              <>
                <h2 className="font-editorial text-[30px] leading-[1.2] text-ink">
                  Could not interpret &ldquo;{query.trim()}&rdquo;
                </h2>
                <p className="mt-3 font-editorial text-[18px] leading-[1.45] text-ink-muted">
                  {aiResolved.error}
                </p>
                <div className="mt-6 flex flex-wrap justify-center items-center gap-5">
                  <button
                    type="button"
                    onClick={() => resolveViaServer(query)}
                    className="font-ui text-[14px] font-medium text-ink editorial-link cursor-pointer"
                  >
                    Try again
                  </button>
                </div>
              </>
            ) : aiResolved?.notAColor ? (
              <>
                <h2 className="font-editorial text-[30px] leading-[1.2] text-ink">
                  No color matched &ldquo;{query.trim()}&rdquo;
                </h2>
                <p className="mt-3 font-editorial text-[18px] leading-[1.45] text-ink-muted">
                  Try describing a shade in plain words, entering a hex code, or choosing one of the examples below.
                </p>
              </>
            ) : (
              <>
                <h2 className="font-editorial text-[30px] leading-[1.2] text-ink">
                  Match &ldquo;{query.trim()}&rdquo; to its exact shade
                </h2>
                <p className="mt-3 font-editorial text-[18px] leading-[1.45] text-ink-muted">
                  Press Find Combinations to interpret this phrase into a color value and reveal the closest Sanzo Wada pigments.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => resolveViaServer(query)}
                    className="font-ui text-[14px] font-medium bg-card text-ink border border-strong btn-tab-radius px-6 py-2.5 hover:bg-warm cursor-pointer transition-colors"
                  >
                    Interpret &ldquo;{query.trim()}&rdquo;
                  </button>
                </div>
              </>
            )}

            <div className="mt-8 pt-6 border-t border-hairline flex flex-wrap justify-center gap-x-6 gap-y-2">
              {['lime yellow', 'electric magenta', 'burnt terracotta', 'stormy sea', 'dried eucalyptus', '#d97757'].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleQuickQuery(sample)}
                    className="font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
                  >
                    {sample}
                  </button>
                ),
              )}
            </div>
          </section>
        ) : activeSelectedColor ? (
          /* FOCUSED VIEW: When a user selects a pigment, all other similar colors disappear and only its combinations appear */
          <section
            key={activeSelectedColor.id}
            className="mt-14 md:mt-16 animate-editorial-enter"
            aria-label={`Combinations with ${activeSelectedColor.name}`}
          >
            <div className="mb-6">
              <button
                type="button"
                onClick={() => {
                  onSelectColorId(null);
                  setSizeFilter('all');
                  setVisibleCount(24);
                }}
                className="inline-flex items-center gap-1.5 font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
              >
                <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Show all {searchResult.matches.length} similar colors</span>
              </button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-hairline mb-8">
              <div className="flex items-start gap-4">
                <div
                  data-testid="selected-pigment-swatch"
                  aria-hidden="true"
                  className="w-16 h-16 rounded-[12px] border border-ink/20 shrink-0 mt-0.5"
                  style={{ backgroundColor: activeSelectedColor.hex }}
                />
                <div>
                  <h2 className="font-editorial text-[30px] sm:text-[40px] leading-[1.12] font-normal text-ink">
                    {activeSelectedColor.name}
                  </h2>
                  <p className="mt-2 font-ui text-[13px] text-ink-muted leading-[1.5] tabular-nums">
                    <span className="font-code text-ink">
                      {activeSelectedColor.hex.toUpperCase()}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      Chapter {SWATCH_CHAPTERS[activeSelectedColor.swatch].roman}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      RGB {activeSelectedColor.rgb.join(', ')}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      Showing {visibleCombinations.length} of {filteredCombinations.length}{' '}
                      {filteredCombinations.length === 1 ? 'combination' : 'combinations'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Filter & Sort controls */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div
                  role="group"
                  aria-label="Filter by number of colors"
                  className="inline-flex items-center bg-warm p-1 rounded-[10px] gap-1"
                >
                  {(['all', 2, 3, 4] as CombinationSizeFilter[]).map((size) => {
                    const active = sizeFilter === size;
                    const label = size === 'all' ? 'All' : `${size} colors`;
                    return (
                      <button
                        key={String(size)}
                        type="button"
                        onClick={() => {
                          setSizeFilter(size);
                          setVisibleCount(24);
                        }}
                        aria-pressed={active}
                        className={`px-3 py-1.5 font-ui text-[12px] font-medium rounded-[7px] whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-card text-ink'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <label className="sr-only" htmlFor="finder-sort-selected">
                  Sort combinations
                </label>
                <div className="relative">
                  <select
                    id="finder-sort-selected"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as CombinationSort)}
                    className="appearance-none bg-card border border-hairline rounded-[10px] pl-3.5 pr-9 py-2 font-ui text-[12px] text-ink cursor-pointer focus:outline-none focus:border-ink"
                  >
                    <option value="id-asc">Plate No. ascending</option>
                    <option value="id-desc">Plate No. descending</option>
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
            </div>

            {filteredCombinations.length === 0 ? (
              <div className="bg-card rounded-[24px] border border-hairline p-10 text-center">
                <p className="font-editorial text-[20px] text-ink">
                  No {sizeFilter}-color combinations include {activeSelectedColor.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setSizeFilter('all')}
                  className="mt-4 font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
                >
                  Show all combination sizes
                </button>
              </div>
            ) : (
              <>
                <div
                  data-testid="combinations-grid"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  {visibleCombinations.map((combo, index) => (
                    <ScrollReveal key={combo.id} delayMs={(index % 3) * 45} className="h-full">
                      <PaletteCard
                        combo={combo}
                        highlightColorIds={highlightColorIds}
                        isSaved={savedIds.has(combo.id)}
                        onInspect={onInspect}
                        onToggleSave={onToggleSave}
                      />
                    </ScrollReveal>
                  ))}
                </div>

                {filteredCombinations.length > visibleCount && (
                  <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 36)}
                      className="font-ui text-[14px] font-medium bg-card text-ink border border-hairline btn-tab-radius px-7 py-3 cursor-pointer hover:bg-warm transition-colors"
                    >
                      Load more combinations
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredCombinations.length)}
                      className="font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
                    >
                      Show all {filteredCombinations.length}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : (
          <>
            {/* STEP 01: Closest Archival Colors */}
            <section className="mt-14 md:mt-16" aria-label="Similar colors">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-hairline mb-8">
                <div className="flex items-start gap-4">
                  {searchResult.targetHex && (
                    <div
                      data-testid="resolved-target-swatch"
                      aria-hidden="true"
                      className="w-14 h-14 rounded-[12px] border border-ink/20 shrink-0 mt-0.5"
                      style={{ backgroundColor: searchResult.targetHex }}
                    />
                  )}
                  <div>
                    <h2 className="font-editorial text-[28px] sm:text-[38px] leading-[1.15] font-normal text-ink">
                      01. {searchResult.directComboId
                        ? `Pigments in ${searchResult.targetLabel}`
                        : `Colors closest to “${searchResult.targetLabel}”`}
                    </h2>
                    <p className="mt-2 font-ui text-[13px] text-ink-muted leading-[1.45]">
                      {searchResult.targetHex && (
                        <>
                          <span className="font-code text-ink">
                            {searchResult.targetHex.toUpperCase()}
                          </span>
                          <span aria-hidden="true"> · </span>
                        </>
                      )}
                      {searchResult.correctedFrom && (
                        <>
                          Interpreted from &ldquo;{searchResult.correctedFrom}&rdquo;
                          <span aria-hidden="true"> · </span>
                        </>
                      )}
                      {searchResult.targetDescription ? (
                        <>
                          {searchResult.targetDescription}
                          <span aria-hidden="true"> · </span>
                        </>
                      ) : null}
                      Select any pigment below to see its color combinations.
                    </p>
                  </div>
                </div>

                {showRefineButton && (
                  <button
                    type="button"
                    onClick={() => resolveViaServer(query)}
                    className="font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Interpret exact phrase
                  </button>
                )}
              </div>

              <div
                data-testid="similar-colors-grid"
                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
              >
                {searchResult.matches.map((match, index) => {
                  const chapter = SWATCH_CHAPTERS[match.color.swatch];
                  return (
                    <ScrollReveal key={match.color.id} variant="subtle" delayMs={(index % 6) * 35} className="h-full">
                      <button
                        type="button"
                        onClick={() => {
                          setVisibleCount(24);
                          setSizeFilter('all');
                          onSelectColorId(match.color.id);
                          requestAnimationFrame(() => {
                            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          });
                        }}
                        className="w-full h-full text-left bg-card rounded-[20px] p-3 border border-hairline hover:border-ink transition-colors cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div
                            className="w-full h-20 rounded-[10px] border border-ink/10 mb-3"
                            style={{ backgroundColor: match.color.hex }}
                          />
                          <p className="font-editorial text-[16px] leading-[1.25] text-ink mb-1">
                            {match.color.name}
                          </p>
                          <p className="font-code text-[11px] text-ink-muted uppercase">
                            {match.color.hex}
                          </p>
                        </div>
                        <p className="mt-2 pt-2 border-t border-hairline/60 font-ui text-[11px] text-ink-muted tabular-nums">
                          {match.color.combinations.length}{' '}
                          {match.color.combinations.length === 1 ? 'palette' : 'palettes'} · Ch.{' '}
                          {chapter.roman}
                        </p>
                      </button>
                    </ScrollReveal>
                  );
                })}
              </div>
            </section>

            {/* STEP 02: All Possible Color Combinations */}
            <section className="mt-16 md:mt-20" aria-label="Color combinations">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-hairline mb-8">
                <div>
                  <h2 className="font-editorial text-[28px] sm:text-[38px] leading-[1.15] font-normal text-ink">
                    02. Combinations for &ldquo;{searchResult.targetLabel}&rdquo;
                  </h2>
                  <p className="mt-2 font-ui text-[13px] text-ink-muted tabular-nums">
                    Showing {visibleCombinations.length} of {filteredCombinations.length}{' '}
                    {filteredCombinations.length === 1 ? 'combination' : 'combinations'} using matched archival shades
                  </p>
                </div>

                {/* Filter & Sort controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label="Filter by number of colors"
                    className="inline-flex items-center bg-warm p-1 rounded-[10px] gap-1"
                  >
                    {(['all', 2, 3, 4] as CombinationSizeFilter[]).map((size) => {
                      const active = sizeFilter === size;
                      const label = size === 'all' ? 'All' : `${size} colors`;
                      return (
                        <button
                          key={String(size)}
                          type="button"
                          onClick={() => {
                            setSizeFilter(size);
                            setVisibleCount(24);
                          }}
                          aria-pressed={active}
                          className={`px-3 py-1.5 font-ui text-[12px] font-medium rounded-[7px] whitespace-nowrap cursor-pointer transition-colors ${
                            active
                              ? 'bg-card text-ink'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <label className="sr-only" htmlFor="finder-sort">
                    Sort combinations
                  </label>
                  <div className="relative">
                    <select
                      id="finder-sort"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as CombinationSort)}
                      className="appearance-none bg-card border border-hairline rounded-[10px] pl-3.5 pr-9 py-2 font-ui text-[12px] text-ink cursor-pointer focus:outline-none focus:border-ink"
                    >
                      <option value="id-asc">Plate No. ascending</option>
                      <option value="id-desc">Plate No. descending</option>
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
              </div>

              {filteredCombinations.length === 0 ? (
                <div className="bg-card rounded-[24px] border border-hairline p-10 text-center">
                  <p className="font-editorial text-[20px] text-ink">
                    No {sizeFilter}-color combinations include these matched shades.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSizeFilter('all')}
                    className="mt-4 font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
                  >
                    Show all combination sizes
                  </button>
                </div>
              ) : (
                <>
                  <div
                    data-testid="combinations-grid"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {visibleCombinations.map((combo, index) => (
                      <ScrollReveal key={combo.id} delayMs={(index % 3) * 45} className="h-full">
                        <PaletteCard
                          combo={combo}
                          highlightColorIds={highlightColorIds}
                          isSaved={savedIds.has(combo.id)}
                          onInspect={onInspect}
                          onToggleSave={onToggleSave}
                        />
                      </ScrollReveal>
                    ))}
                  </div>

                  {filteredCombinations.length > visibleCount && (
                    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + 36)}
                        className="font-ui text-[14px] font-medium bg-card text-ink border border-hairline btn-tab-radius px-7 py-3 cursor-pointer hover:bg-warm transition-colors"
                      >
                        Load more combinations
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleCount(filteredCombinations.length)}
                        className="font-ui text-[13px] font-medium text-ink editorial-link cursor-pointer"
                      >
                        Show all {filteredCombinations.length}
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
