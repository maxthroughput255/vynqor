import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import {
  FONT_CATALOG,
  FONT_FAMILIES,
  applyGlobalFont,
  getFontCssStack,
  loadAllCatalogFonts,
  loadFontFamily,
  type FontCategory,
  type FontFamilyKey,
} from '../../tokens/fonts';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Chip } from '../Chip/Chip';

export interface FontPickerProps {
  /** Controlled font key */
  value?: FontFamilyKey;
  /** Uncontrolled initial font key */
  defaultValue?: FontFamilyKey;
  /** Callback when a font is selected */
  onChange?: (key: FontFamilyKey, fontName: string) => void;
  /** Display as dropdown selector or full specimen card grid */
  variant?: 'dropdown' | 'grid';
  /** Automatically updates --body-font-family & --heading-font-family on document root */
  applyGlobally?: boolean;
  /** Optional field label */
  label?: string;
  /** Optional helper text */
  helperText?: string;
  /** Show category filter chips (grid variant) */
  showCategoryFilter?: boolean;
  /** Sample text rendered in specimen previews */
  previewText?: string;
  disabled?: boolean;
  className?: string;
}

const CATEGORIES: Array<'All' | FontCategory> = [
  'All',
  'Sans-Serif',
  'Geometric',
  'Display',
  'Script',
];

export const FontPicker: React.FC<FontPickerProps> = ({
  value,
  defaultValue = 'Inter',
  onChange,
  variant = 'dropdown',
  applyGlobally = false,
  label,
  helperText,
  showCategoryFilter = true,
  previewText = 'The quick brown fox · $12,480.00',
  disabled = false,
  className,
}) => {
  const [internalKey, setInternalKey] = useState<FontFamilyKey>(defaultValue);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FontCategory>('All');
  const containerRef = useRef<HTMLDivElement>(null);
  const controlId = useId();

  const activeKey = value ?? internalKey;
  const activeMeta = FONT_CATALOG.find((f) => f.key === activeKey) ?? FONT_CATALOG[0];

  useEffect(() => {
    loadFontFamily(activeKey);
    if (applyGlobally) {
      applyGlobalFont(activeKey);
    }
  }, [activeKey, applyGlobally]);

  useEffect(() => {
    if (variant === 'grid' || open) {
      loadAllCatalogFonts();
    }
  }, [variant, open]);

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

  const selectFont = (key: FontFamilyKey) => {
    if (disabled) return;
    loadFontFamily(key);
    if (applyGlobally) {
      applyGlobalFont(key);
    }
    if (value === undefined) {
      setInternalKey(key);
    }
    onChange?.(key, FONT_FAMILIES[key]);
    setOpen(false);
  };

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FONT_CATALOG.filter((font) => {
      const matchesCat = category === 'All' || font.category === category;
      const matchesQuery =
        !q ||
        font.name.toLowerCase().includes(q) ||
        font.key.toLowerCase().includes(q) ||
        font.category.toLowerCase().includes(q);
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
              className="form-control form-control-sm"
              style={{ maxWidth: '15rem' }}
              placeholder="Search 15 fonts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search fonts"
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
          {filteredFonts.map((font) => {
            const isSelected = font.key === activeKey;
            return (
              <div key={font.key} className="col-12 sm:col-6 lg:col-4">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => selectFont(font.key)}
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
                  <div className="card-body d-flex flex-column justify-content-between gap-2 w-100">
                    <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                      <span className="fw-bold">{font.name}</span>
                      <Badge
                        variant={isSelected ? 'solid' : 'subtle'}
                        tone={isSelected ? 'primary' : 'secondary'}
                        pill
                      >
                        {font.category}
                      </Badge>
                    </div>
                    <div
                      className="py-1"
                      style={{
                        fontFamily: getFontCssStack(font.key),
                        fontSize: '1.125rem',
                        lineHeight: 1.35,
                        color: 'var(--fg-body)',
                      }}
                    >
                      {previewText}
                    </div>
                    <div className="small" style={{ color: 'var(--fg-3)' }}>
                      {font.note}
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
          <span
            className="fw-semibold text-truncate"
            style={{ fontFamily: getFontCssStack(activeMeta.key) }}
          >
            {activeMeta.name}
          </span>
          <Badge variant="subtle" tone="secondary" pill>
            {activeMeta.category}
          </Badge>
        </span>
        <ChevronDown className="combobox-caret" size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <div
        role="listbox"
        aria-label="Font families"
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
            placeholder="Search font family..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search font family"
          />
        </div>

        {filteredFonts.length === 0 ? (
          <div className="combobox-no-results">No matching fonts</div>
        ) : (
          filteredFonts.map((font) => {
            const isSelected = font.key === activeKey;
            return (
              <button
                key={font.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={cn('menu-item theme-primary', isSelected && 'selected')}
                onClick={() => selectFont(font.key)}
              >
                <span className="menu-item-content">
                  <span style={{ fontFamily: getFontCssStack(font.key), fontSize: '0.95rem' }}>
                    {font.name}
                  </span>
                  <span className="menu-item-description">
                    {font.category} · {font.note}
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
