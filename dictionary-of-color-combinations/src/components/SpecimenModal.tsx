import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Copy, X } from 'lucide-react';
import { SWATCH_CHAPTERS, type WadaCombination } from '../data/sanzoWada';
import {
  contrastInkForHex,
  formatPaletteCss,
  formatPaletteHexList,
  formatPaletteJson,
  getRelatedCombinations,
  padComboNumber,
} from '../utils/colorSearch';

type PlateLayout = 'strips' | 'ratio' | 'nested' | 'poster';

interface SpecimenModalProps {
  combo: WadaCombination | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (comboId: number) => void;
  onInspectRelated: (combo: WadaCombination) => void;
  onSearchPigment: (pigmentName: string) => void;
}

export function SpecimenModal({
  combo,
  isSaved,
  onClose,
  onToggleSave,
  onInspectRelated,
  onSearchPigment,
}: SpecimenModalProps) {
  const [plateLayout, setPlateLayout] = useState<PlateLayout>('strips');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!combo) return;
    setCopiedKey(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [combo, onClose]);

  const related = useMemo(() => {
    if (!combo) return [];
    return getRelatedCombinations(combo, 6);
  }, [combo]);

  if (!combo) return null;

  const plateNum = padComboNumber(combo.id);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="specimen-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0b0b0a]/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-card rounded-[24px] border border-hairline w-full max-w-4xl max-h-[92vh] overflow-y-auto">
        {/* Sticky modal top bar */}
        <div className="sticky top-0 z-10 bg-card rounded-t-[24px] border-b border-hairline px-6 sm:px-8 py-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-ui text-[12px] text-ink-muted tabular-nums">
              Sanzo Wada Archive
              <span aria-hidden="true"> · </span>
              {combo.colors.length} pigments
            </p>
            <h2
              id="specimen-modal-title"
              className="mt-1 font-editorial text-[30px] sm:text-[38px] leading-[1.1] font-normal text-ink"
            >
              Combination No. {plateNum}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close specimen sheet"
            className="inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-hairline text-ink hover:bg-warm cursor-pointer shrink-0 transition-colors"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-5 sm:p-8 space-y-7">
          {/* Interactive Archival Plate Preview */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <span className="font-ui text-[12px] font-medium text-ink-muted">
                Plate composition preview
              </span>
              <div
                role="group"
                aria-label="Preview layout style"
                className="inline-flex items-center bg-warm p-1 rounded-[10px] gap-1"
              >
                {(
                  [
                    { id: 'strips', label: 'Equal' },
                    { id: 'ratio', label: 'Editorial' },
                    { id: 'nested', label: 'Nested' },
                    { id: 'poster', label: 'Poster' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlateLayout(item.id)}
                    aria-pressed={plateLayout === item.id}
                    className={`px-3 py-1 font-ui text-[12px] font-medium rounded-[7px] cursor-pointer transition-colors ${
                      plateLayout === item.id
                        ? 'bg-card text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full h-52 sm:h-56 rounded-[16px] overflow-hidden border border-hairline">
              {plateLayout === 'strips' && (
                <div className="w-full h-full flex">
                  {combo.colors.map((c) => (
                    <div
                      key={c.id}
                      style={{ backgroundColor: c.hex, color: contrastInkForHex(c.hex) }}
                      className="flex-1 h-full p-4 flex flex-col justify-end"
                    >
                      <span className="font-editorial text-[15px] leading-tight hidden sm:block">
                        {c.name}
                      </span>
                      <span className="font-code text-[11px] opacity-85 uppercase mt-0.5">
                        {c.hex}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {plateLayout === 'ratio' && (
                <div className="w-full h-full flex">
                  {combo.colors.map((c, idx) => {
                    const weight = idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 2 : 1.4;
                    return (
                      <div
                        key={c.id}
                        style={{
                          backgroundColor: c.hex,
                          flexGrow: weight,
                          color: contrastInkForHex(c.hex),
                        }}
                        className="h-full p-4 flex flex-col justify-end"
                      >
                        <span className="font-code text-[11px] uppercase opacity-90">
                          {c.hex}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {plateLayout === 'nested' && (
                <div
                  className="w-full h-full p-5 sm:p-7 flex items-center justify-center"
                  style={{ backgroundColor: combo.colors[0].hex }}
                >
                  <div
                    className="w-full h-full p-5 sm:p-7 flex items-center justify-center"
                    style={{ backgroundColor: combo.colors[1]?.hex ?? combo.colors[0].hex }}
                  >
                    {combo.colors[2] ? (
                      <div
                        className="w-full h-full p-5 sm:p-7 flex items-center justify-center"
                        style={{ backgroundColor: combo.colors[2].hex }}
                      >
                        {combo.colors[3] ? (
                          <div
                            className="w-2/3 h-2/3"
                            style={{ backgroundColor: combo.colors[3].hex }}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              {plateLayout === 'poster' && (
                <div
                  className="w-full h-full p-6 sm:p-8 flex flex-col justify-between"
                  style={{
                    backgroundColor: combo.colors[0].hex,
                    color: contrastInkForHex(combo.colors[0].hex),
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-ui text-[12px] tracking-[0.1em] uppercase opacity-90">
                      Plate {plateNum}
                    </span>
                    <div className="flex gap-2">
                      {combo.colors.slice(1).map((c) => (
                        <span
                          key={c.id}
                          className="w-7 h-7 inline-block border border-ink/15"
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p
                      className="font-editorial text-[34px] sm:text-[44px] leading-[1.02]"
                      style={{
                        color:
                          combo.colors[1] &&
                          Math.abs(
                            combo.colors[0].lab[0] - combo.colors[1].lab[0],
                          ) > 25
                            ? combo.colors[1].hex
                            : contrastInkForHex(combo.colors[0].hex),
                      }}
                    >
                      {combo.colors[0].name}
                    </p>
                    <p className="font-ui text-[13px] opacity-90">
                      Composed with {combo.colors.slice(1).map((c) => c.name).join(', ')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Action Row: Single Clay CTA + Secondary Copy Actions */}
          <section className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-hairline">
            <button
              type="button"
              onClick={() => onToggleSave(combo.id)}
              className={`font-ui text-[14px] font-medium btn-tab-radius px-6 py-3 inline-flex items-center gap-2 cursor-pointer transition-colors ${
                isSaved
                  ? 'bg-ink text-card'
                  : 'bg-[#d97757] hover:bg-[#c6613f] text-[#faf9f5]'
              }`}
            >
              <Bookmark size={15} strokeWidth={1.75} fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved in Collection' : 'Save Palette'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopy(formatPaletteHexList(combo), 'hex-all')}
                className="font-ui text-[12px] font-medium text-ink border border-strong rounded-[12px] px-4 py-2 inline-flex items-center gap-1.5 hover:bg-warm cursor-pointer transition-colors"
              >
                {copiedKey === 'hex-all' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'hex-all' ? 'Copied HEX' : 'Copy HEX'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(formatPaletteCss(combo), 'css')}
                className="font-ui text-[12px] font-medium text-ink border border-strong rounded-[12px] px-4 py-2 inline-flex items-center gap-1.5 hover:bg-warm cursor-pointer transition-colors"
              >
                {copiedKey === 'css' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'css' ? 'Copied CSS' : 'Copy CSS'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy(formatPaletteJson(combo), 'json')}
                className="font-ui text-[12px] font-medium text-ink border border-strong rounded-[12px] px-4 py-2 inline-flex items-center gap-1.5 hover:bg-warm cursor-pointer transition-colors"
              >
                {copiedKey === 'json' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'json' ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
            </div>
          </section>

          {/* Pigment Specification Table */}
          <section>
            <h3 className="font-editorial text-[24px] font-normal text-ink mb-4">
              Pigment specifications
            </h3>
            <div className="divide-y divide-hairline border-t border-b border-hairline">
              {combo.colors.map((color) => {
                const chapter = SWATCH_CHAPTERS[color.swatch];
                const hexUpper = color.hex.toUpperCase();
                return (
                  <div
                    key={color.id}
                    className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                  >
                    <div className="sm:col-span-5 flex items-center gap-4">
                      <div
                        className="w-12 h-12 rounded-[8px] border border-ink/15 shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <button
                          type="button"
                          onClick={() => onSearchPigment(color.name)}
                          className="font-editorial text-[19px] text-ink editorial-link cursor-pointer text-left"
                        >
                          {color.name}
                        </button>
                        <p className="font-ui text-[12px] text-ink-muted">
                          Chapter {chapter.roman} · {color.combinations.length} palettes
                        </p>
                      </div>
                    </div>

                    <div className="sm:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 text-left sm:text-right">
                      <div>
                        <span className="block font-ui text-[11px] text-ink-muted">HEX</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(hexUpper, `hex-${color.id}`)}
                          className="font-code text-[13px] text-ink hover:underline cursor-pointer"
                        >
                          {copiedKey === `hex-${color.id}` ? 'Copied' : hexUpper}
                        </button>
                      </div>
                      <div>
                        <span className="block font-ui text-[11px] text-ink-muted">RGB</span>
                        <span className="font-code text-[12px] text-ink">
                          {color.rgb.join(', ')}
                        </span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="block font-ui text-[11px] text-ink-muted">CMYK</span>
                        <span className="font-code text-[12px] text-ink">
                          {color.cmyk.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Related Combinations */}
          {related.length > 0 && (
            <section>
              <h3 className="font-editorial text-[24px] font-normal text-ink mb-4">
                Combinations sharing these pigments
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {related.map((other) => (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => onInspectRelated(other)}
                    className="text-left bg-canvas rounded-[16px] border border-hairline hover:border-ink p-3 cursor-pointer transition-colors"
                  >
                    <div className="w-full h-14 rounded-[8px] overflow-hidden flex mb-2.5 border border-ink/10">
                      {other.colors.map((c) => (
                        <div
                          key={c.id}
                          style={{ backgroundColor: c.hex }}
                          className="flex-1 h-full"
                        />
                      ))}
                    </div>
                    <p className="font-code text-[11px] text-ink tabular-nums">
                      No. {padComboNumber(other.id)} · {other.colors.length} colors
                    </p>
                    <p className="font-editorial text-[14px] text-ink-muted truncate mt-0.5">
                      {other.colors.map((c) => c.name).join(', ')}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
