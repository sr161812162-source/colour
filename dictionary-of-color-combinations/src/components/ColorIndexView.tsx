import { SWATCH_CHAPTERS, WADA_COLORS } from '../data/sanzoWada';
import { ScrollReveal } from './ScrollReveal';

interface ColorIndexViewProps {
  onSelectPigment: (pigmentName: string) => void;
}

export function ColorIndexView({ onSelectPigment }: ColorIndexViewProps) {
  const chapters = Object.entries(SWATCH_CHAPTERS).map(([key, meta]) => {
    const id = Number(key);
    return {
      id,
      ...meta,
      colors: WADA_COLORS.filter((c) => c.swatch === id),
    };
  });

  return (
    <main className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-12 md:pt-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 border-b border-hairline items-end animate-editorial-enter">
        <div className="lg:col-span-7">
          <h1 className="font-editorial text-[40px] sm:text-[54px] lg:text-[62px] leading-[1.08] font-normal text-ink">
            159 Archival Pigments
          </h1>
        </div>
        <div className="lg:col-span-5">
          <p className="font-editorial text-[19px] leading-[1.45] text-ink">
            Organized across Sanzo Wada&rsquo;s six swatch chapters. Select any pigment to locate its closest neighbors and every palette composed with it.
          </p>
        </div>
      </section>

      {/* Chapter jump index */}
      <nav aria-label="Swatch book chapters" className="py-6 border-b border-hairline flex flex-wrap gap-x-6 gap-y-2">
        {chapters.map((chapter) => (
          <a
            key={chapter.id}
            href={`#chapter-${chapter.id}`}
            className="font-ui text-[13px] font-medium text-ink editorial-link whitespace-nowrap"
          >
            {chapter.roman}. {chapter.title} ({chapter.colors.length})
          </a>
        ))}
      </nav>

      <div className="divide-y divide-hairline">
        {chapters.map((chapter) => (
          <section
            key={chapter.id}
            id={`chapter-${chapter.id}`}
            className="py-12 md:py-16 scroll-mt-20"
          >
            <ScrollReveal variant="subtle">
              <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-[30px] sm:text-[36px] leading-[1.15] font-normal text-ink">
                    Chapter {chapter.roman}: {chapter.title}
                  </h2>
                  <p className="mt-2 font-editorial text-[18px] text-ink-muted">
                    {chapter.description}
                  </p>
                </div>
                <span className="font-ui text-[12px] text-ink-muted tabular-nums shrink-0">
                  {chapter.colors.length} pigments
                </span>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {chapter.colors.map((color, index) => (
                <ScrollReveal key={color.id} variant="subtle" delayMs={(index % 6) * 35} className="h-full">
                  <button
                    type="button"
                    onClick={() => onSelectPigment(color.name)}
                    className="w-full h-full text-left bg-card rounded-[20px] border border-hairline hover:border-ink p-3 flex flex-col justify-between cursor-pointer transition-colors"
                  >
                    <div>
                      <div
                        className="w-full h-24 rounded-[10px] border border-ink/10 mb-3"
                        style={{ backgroundColor: color.hex }}
                      />
                      <p className="font-editorial text-[17px] leading-[1.25] text-ink mb-1">
                        {color.name}
                      </p>
                      <p className="font-code text-[11px] text-ink-muted uppercase">
                        {color.hex}
                      </p>
                    </div>
                    <p className="mt-2 pt-2 border-t border-hairline/60 font-ui text-[11px] text-ink-muted tabular-nums">
                      {color.combinations.length} {color.combinations.length === 1 ? 'palette' : 'palettes'}
                    </p>
                  </button>
                </ScrollReveal>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
