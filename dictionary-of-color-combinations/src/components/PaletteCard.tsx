import { Bookmark } from 'lucide-react';
import type { WadaCombination } from '../data/sanzoWada';
import { padComboNumber } from '../utils/colorSearch';

interface PaletteCardProps {
  combo: WadaCombination;
  highlightColorIds?: Set<number>;
  isSaved: boolean;
  onInspect: (combo: WadaCombination) => void;
  onToggleSave: (comboId: number) => void;
}

export function PaletteCard({
  combo,
  highlightColorIds,
  isSaved,
  onInspect,
  onToggleSave,
}: PaletteCardProps) {
  const plateLabel = `No.\u00a0${padComboNumber(combo.id)}`;
  const colorCountLabel = `${combo.colors.length} colors`;

  return (
    <article className="h-full bg-card rounded-[24px] border border-hairline p-5 flex flex-col justify-between transition-colors hover:border-strong">
      <div>
        <button
          type="button"
          onClick={() => onInspect(combo)}
          aria-label={`Inspect combination ${padComboNumber(combo.id)}: ${combo.colors.map((c) => c.name).join(', ')}`}
          className="w-full block text-left cursor-pointer group"
        >
          {/* Flat edge-to-edge pigment strip plate */}
          <div className="w-full h-32 rounded-[12px] overflow-hidden flex border border-hairline/70 mb-4">
            {combo.colors.map((color) => {
              const isHighlighted = highlightColorIds?.has(color.id);
              return (
                <div
                  key={color.id}
                  style={{ backgroundColor: color.hex }}
                  className="h-full flex-1 relative transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  title={`${color.name} (${color.hex.toUpperCase()})`}
                >
                  {isHighlighted && (
                    <span
                      aria-hidden="true"
                      className="block absolute inset-x-0 bottom-0 h-1 bg-[#141413]/75 border-t border-[#faf9f5]/45"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <h3 className="font-editorial text-[19px] leading-[1.3] font-normal text-ink mb-1.5 group-hover:underline decoration-1 underline-offset-3">
            {combo.colors.map((c) => c.name).join(', ')}
          </h3>

          <p className="font-code text-[11px] leading-[1.5] text-ink-muted mb-4">
            {combo.colors.map((c) => c.hex.toUpperCase()).join(' · ')}
          </p>
        </button>
      </div>

      {/* Unboxed metadata row + independent save action */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-hairline/70">
        <div className="flex items-center gap-2 font-ui text-[12px] text-ink-muted tabular-nums">
          <span className="font-code text-ink font-medium">{plateLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{colorCountLabel}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onInspect(combo)}
            className="font-ui text-[12px] font-medium text-ink editorial-link cursor-pointer whitespace-nowrap"
          >
            Inspect
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(combo.id)}
            aria-label={isSaved ? `Remove combination ${padComboNumber(combo.id)} from saved` : `Save combination ${padComboNumber(combo.id)}`}
            aria-pressed={isSaved}
            className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] text-ink hover:bg-warm transition-colors cursor-pointer"
          >
            <Bookmark
              size={15}
              strokeWidth={1.75}
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>
    </article>
  );
}
