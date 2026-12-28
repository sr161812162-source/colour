import { SWATCH_CHAPTERS } from '../data/sanzoWada';
import type { AppView } from './TopNav';
import type { CombinationSizeFilter } from '../utils/colorSearch';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onJumpToArchiveFilter: (size: CombinationSizeFilter, chapter: number | 'all') => void;
  onRandomPalette: () => void;
}

export function Footer({ onNavigate, onJumpToArchiveFilter, onRandomPalette }: FooterProps) {
  return (
    <footer className="w-full bg-footer-bg text-[#faf9f5] mt-24 transition-colors duration-300">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-16 md:py-20">
        <ScrollReveal variant="subtle">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-footer-line">
          <div className="md:col-span-4 space-y-4">
            <p className="font-ui text-[12px] font-bold tracking-[0.12em] uppercase text-[#faf9f5]">
              Dictionary of Color
            </p>
            <p className="font-editorial text-[16px] leading-[1.5] text-[#b0aea5] max-w-sm">
              A digital field archive of Sanzo Wada&rsquo;s 159 archival pigments and 348 composed color combinations in two, three, and four hues.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onRandomPalette}
                className="font-ui text-[12px] font-medium text-[#faf9f5] border border-[#87867f] rounded-[12px] px-4 py-2 hover:bg-[#3d3d3a] transition-colors cursor-pointer"
              >
                Open Random Plate
              </button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="font-ui text-[12px] font-semibold text-[#faf9f5]">Archive</h2>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('finder')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  Find a Color
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToArchiveFilter('all', 'all')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  All 348 Palettes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('colors')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  159 Pigment Index
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('saved')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  Saved Collection
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="font-ui text-[12px] font-semibold text-[#faf9f5]">Palette Sets</h2>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToArchiveFilter(2, 'all')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  Two-Color (120)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToArchiveFilter(3, 'all')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  Three-Color (120)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToArchiveFilter(4, 'all')}
                  className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer"
                >
                  Four-Color (108)
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="font-ui text-[12px] font-semibold text-[#faf9f5]">Swatch Chapters</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-4">
              {Object.entries(SWATCH_CHAPTERS).map(([key, chapter]) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => onJumpToArchiveFilter('all', Number(key))}
                    className="font-ui text-[12px] text-[#b0aea5] hover:text-[#faf9f5] transition-colors cursor-pointer text-left"
                  >
                    {chapter.roman}. {chapter.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          </div>
        </ScrollReveal>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-ui text-[12px] text-[#b0aea5]">
          <p>
            Based on <em>Haishoku Sōkan</em> (A Dictionary of Color Combinations) by Sanzo Wada.
          </p>
          <p className="tabular-nums">159 pigments · 348 combinations</p>
        </div>
      </div>
    </footer>
  );
}
