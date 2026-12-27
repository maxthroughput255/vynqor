import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  COLOR_PALETTE_CATALOG,
  COLOR_PALETTE_NAMES,
  applyGlobalPalette,
  getColorPaletteMeta,
  type ColorPaletteKey,
  type PaletteCategory,
} from '../../tokens/palettes';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Chip } from '../Chip/Chip';

export interface ColorPalettePickerProps {
  /** Controlled palette key */
  value?: ColorPaletteKey;
  /** Uncontrolled initial palette key */
  defaultValue?: ColorPaletteKey;
  /** Callback when a palette is selected */
  onChange?: (key: ColorPaletteKey, paletteName: string) => void;
  /** Display as dropdown selector or full swatch card grid */
  variant?: 'dropdown' | 'grid';
  /** Automatically updates CSS color custom properties on document root */
  applyGlobally?: boolean;
  /** Optional field label */
  label?: string;
  /** Optional helper text */
  helperText?: string;
  /** Show category filter chips (grid variant) */
  showCategoryFilter?: boolean;
  disabled?: boolean;
  className?: string;
}

const CATEGORIES: Array<'All' | PaletteCategory> = [
  'All',
  'Enterprise SaaS',
  'Classic Blue',
  'Warm & Vibrant',
  'Modern Dark & Calm',
];

export const ColorPalettePicker: React.FC<ColorPalettePickerProps> = ({
  value,
  defaultValue = 'OceanSlate',
  onChange,
  variant = 'dropdown',
  applyGlobally = false,
  label,
  helperText,
  showCategoryFilter = true,
  disabled = false,
  className,
}) => {
  const [internalKey, setInternalKey] = useState<ColorPaletteKey>(defaultValue);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | PaletteCategory>('All');
  const containerRef = useRef<HTMLDivElement>(null);
  const controlId = useId();

  const activeKey = value ?? internalKey;
  const activeMeta = getColorPaletteMeta(activeKey);

  useEffect(() => {
    if (applyGlobally) {
      applyGlobalPalette(activeKey);
    }
  }, [activeKey, applyGlobally]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectPalette = (key: ColorPaletteKey) => {
    if (disabled) return;
    if (applyGlobally) {
      applyGlobalPalette(key);
    }
    if (value === undefined) {
      setInternalKey(key);
    }
    onChange?.(key, COLOR_PALETTE_NAMES[key]);
    setOpen(false);
  };

  const filteredPalettes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COLOR_PALETTE_CATALOG.filter((palette) => {
      const matchesCat = category === 'All' || palette.category === category;
      const matchesQuery =
        !q ||
        palette.name.toLowerCase().includes(q) ||
        palette.category.toLowerCase().includes(q) ||
        palette.note.toLowerCase().includes(q) ||
        palette.swatches.some((hex) => hex.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [search, category]);

  if (variant === 'grid') {
    return (
      <div className={cn('d-flex flex-column gap-3', className)}>
        {(label || showCategoryFilter) && (
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              {label && <div className="fw-bold">{label}</div>}
              {helperText && (
                <div className="small" style={{ color: 'var(--fg-3)' }}>
                  {helperText}
                </div>
              )}
            </div>
            <input
              type="search"
              className="form-control form-control-sm ocean-search-input"
              placeholder={`Search ${COLOR_PALETTE_CATALOG.length} palettes...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search color palettes"
            />
          </div>
        )}

        {showCategoryFilter && (
          <div className="d-flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <Chip
                key={cat}
                tone="primary"
                active={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </Chip>
            ))}
          </div>
        )}

        <div className="row g-3">
          {filteredPalettes.map((palette) => {
            const isSelected = palette.key === activeKey;
            return (
              <div key={palette.key} className="col-12 sm:col-6 lg:col-4">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => selectPalette(palette.key)}
                  aria-pressed={isSelected}
                  className={cn(
                    'card w-100 h-100 text-start p-0 border',
                    isSelected && 'theme-primary'
                  )}
                  style={{
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    backgroundColor: isSelected ? 'var(--theme-bg-subtle)' : 'var(--bg-body)',
                    borderColor: isSelected ? 'var(--theme-border)' : 'var(--border-color)',
                  }}
                >
                  <div className="card-body d-flex flex-column justify-content-between gap-3 w-100">
                    <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                      <span className="fw-bold">{palette.name}</span>
                      <Badge
                        variant={isSelected ? 'solid' : 'subtle'}
                        tone={isSelected ? 'primary' : 'secondary'}
                        pill
                      >
                        {isSelected ? 'Active' : palette.category}
                      </Badge>
                    </div>

                    <div
                      className="d-flex overflow-hidden rounded-3 border"
                      style={{ height: '2.5rem', borderColor: 'var(--border-color)' }}
                      aria-hidden="true"
                    >
                      {palette.swatches.map((hex) => (
                        <div
                          key={hex}
                          className="flex-grow-1 h-100 d-flex align-items-end justify-content-center pb-1"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>

                    <div className="d-flex flex-wrap gap-1">
                      {palette.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="rounded-2 px-1 py-0 fw-medium font-monospace"
                          style={{
                            fontSize: '0.75rem',
                            backgroundColor: 'var(--bg-2)',
                            color: 'var(--fg-2)',
                          }}
                        >
                          {hex}
                        </span>
                      ))}
                    </div>

                    <div className="small" style={{ color: 'var(--fg-3)' }}>
                      {palette.note}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('form-field position-relative', className)}>
      {label && (
        <label className="form-label fw-medium" htmlFor={controlId}>
          {label}
        </label>
      )}

      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn('form-control combobox-toggle', open && 'show')}
      >
        <span className="d-flex align-items-center gap-2 min-w-0">
          <span className="d-inline-flex align-items-center gap-1 flex-shrink-0" aria-hidden="true">
            {activeMeta.swatches.map((hex) => (
              <span
                key={hex}
                className="rounded-circle border"
                style={{
                  width: '0.75rem',
                  height: '0.75rem',
                  backgroundColor: hex,
                  borderColor: 'var(--border-color)',
                }}
              />
            ))}
          </span>
          <span className="fw-semibold text-truncate">{activeMeta.name}</span>
          <Badge variant="subtle" tone="secondary" pill>
            {activeMeta.category}
          </Badge>
        </span>
        <ChevronDown className="combobox-caret" size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <div
        role="listbox"
        aria-label="Color palettes"
        className={cn('menu w-100', open && 'show')}
        style={{
          top: 'calc(100% + 0.25rem)',
          left: 0,
          maxHeight: '22rem',
          overflowY: 'auto',
        }}
      >
        <div className="combobox-search">
          <input
            type="search"
            className="form-control form-control-sm combobox-search-input"
            placeholder="Search color palette..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search color palette"
          />
        </div>

        {filteredPalettes.length === 0 ? (
          <div className="combobox-no-results">No matching palettes</div>
        ) : (
          filteredPalettes.map((palette) => {
            const isSelected = palette.key === activeKey;
            return (
              <button
                key={palette.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={cn('menu-item theme-primary', isSelected && 'selected')}
                onClick={() => selectPalette(palette.key)}
              >
                <span className="menu-item-content">
                  <span className="d-flex align-items-center gap-2">
                    <span className="d-inline-flex gap-1" aria-hidden="true">
                      {palette.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="rounded-1"
                          style={{ width: '0.625rem', height: '0.625rem', backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span className="fw-semibold">{palette.name}</span>
                  </span>
                  <span className="menu-item-description">
                    {palette.category} · {palette.note}
                  </span>
                </span>
                <Check className="menu-item-check" size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            );
          })
        )}
      </div>

      {helperText && <div className="form-text">{helperText}</div>}
    </div>
  );
};
