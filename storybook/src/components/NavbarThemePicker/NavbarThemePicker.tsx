import React, { useMemo, useRef, useState } from 'react';
import { Check, Image as ImageIcon, Sparkles, Upload, X } from 'lucide-react';
import {
  NAVBAR_THEME_CATALOG,
  buildNavbarHeaderStyle,
  type NavbarThemeCategory,
  type NavbarThemeKey,
} from '../../tokens/navbarThemes';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';

export interface NavbarThemePickerProps {
  /** Active curated theme key */
  value?: NavbarThemeKey;
  /** Optional custom banner image URL or uploaded data URI */
  customImageUrl?: string | null;
  /** Fired when user selects a curated theme */
  onChange?: (themeKey: NavbarThemeKey) => void;
  /** Fired when user sets or clears a custom banner image */
  onCustomImageChange?: (imageUrl: string | null) => void;
  /** Allow custom image URL or local upload alongside preset themes */
  allowCustomImage?: boolean;
  className?: string;
}

const CATEGORIES: Array<'All' | NavbarThemeCategory> = [
  'All',
  'Seasonal',
  'Festival',
  'Nature',
  'Minimal',
];

const MAX_CUSTOM_IMAGE_BYTES = 512 * 1024;

export const NavbarThemePicker: React.FC<NavbarThemePickerProps> = ({
  value = 'default',
  customImageUrl = null,
  onChange,
  onCustomImageChange,
  allowCustomImage = true,
  className,
}) => {
  const [category, setCategory] = useState<'All' | NavbarThemeCategory>('All');
  const [urlDraft, setUrlDraft] = useState(
    customImageUrl && !customImageUrl.startsWith('data:') ? customImageUrl : ''
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visibleThemes = useMemo(
    () =>
      NAVBAR_THEME_CATALOG.filter(
        (t) => category === 'All' || t.category === category
      ),
    [category]
  );

  const hasCustomImage = Boolean(customImageUrl?.trim());

  const handleSelectTheme = (key: NavbarThemeKey) => {
    setUploadError(null);
    if (hasCustomImage) {
      onCustomImageChange?.(null);
      setUrlDraft('');
    }
    onChange?.(key);
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onCustomImageChange?.(null);
      return;
    }
    if (!/^https?:\/\/|^data:image\//i.test(trimmed)) {
      setUploadError('Please enter a valid http(s) image URL.');
      return;
    }
    onCustomImageChange?.(trimmed);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, WebP, or SVG image file.');
      return;
    }
    if (file.size > MAX_CUSTOM_IMAGE_BYTES) {
      setUploadError('Header banner images must be 512 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrlDraft('');
        onCustomImageChange?.(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={cn('d-flex flex-column gap-3', className)}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="d-flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              active={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </Chip>
          ))}
        </div>

        <Badge variant="subtle" tone="info" pill>
          <Sparkles size={12} className="me-1" aria-hidden="true" />
          {hasCustomImage
            ? 'Custom Banner Active'
            : `${NAVBAR_THEME_CATALOG.find((t) => t.key === value)?.name ?? 'Brand Solid'}`}
        </Badge>
      </div>

      <div className="row g-3">
        {visibleThemes.map((item) => {
          const isSelected = !hasCustomImage && value === item.key;
          const previewStyle = buildNavbarHeaderStyle(item.key) ?? {
            backgroundColor: 'var(--ds-primary, #0F4C75)',
          };

          return (
            <div key={item.key} className="col-12 sm:col-6 xl:col-3">
              <button
                type="button"
                onClick={() => handleSelectTheme(item.key)}
                aria-pressed={isSelected}
                className="w-100 text-start rounded-3 p-2 border transition-all d-flex flex-column gap-2"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-2)' : 'var(--bg-body)',
                  borderColor: isSelected
                    ? 'var(--ds-primary, #0F4C75)'
                    : 'var(--border-color)',
                  boxShadow: isSelected
                    ? '0 0 0 2px color-mix(in srgb, var(--ds-primary, #0F4C75) 28%, transparent)'
                    : undefined,
                }}
              >
                <div
                  className="w-100 rounded-2 px-3 d-flex align-items-center justify-content-between"
                  style={{
                    height: '3.25rem',
                    color: '#FFFFFF',
                    ...previewStyle,
                  }}
                >
                  <span className="fw-bold small" style={{ letterSpacing: '-0.01em' }}>
                    Vynqor
                  </span>
                  <div className="d-flex align-items-center gap-1">
                    <span
                      className="rounded-pill"
                      style={{
                        width: '2.25rem',
                        height: '0.5rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.28)',
                      }}
                    />
                    <span
                      className="rounded-circle d-inline-flex align-items-center justify-content-center"
                      style={{
                        width: '1.25rem',
                        height: '1.25rem',
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        backgroundColor: isSelected
                          ? '#FFFFFF'
                          : 'rgba(255, 255, 255, 0.22)',
                        color: isSelected ? '#0F4C75' : '#FFFFFF',
                      }}
                    >
                      {isSelected ? <Check size={12} strokeWidth={2.5} /> : 'VQ'}
                    </span>
                  </div>
                </div>

                <div className="px-1 pb-1">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="fw-semibold small" style={{ color: 'var(--fg-1)' }}>
                      {item.name}
                    </span>
                    <Badge variant="subtle" tone="secondary" pill>
                      {item.category}
                    </Badge>
                  </div>
                  <div
                    className="mt-1"
                    style={{
                      fontSize: '0.75rem',
                      lineHeight: 1.35,
                      color: 'var(--fg-3)',
                    }}
                  >
                    {item.description}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {allowCustomImage && (
        <div
          className="rounded-3 p-3 border d-flex flex-column gap-2"
          style={{
            backgroundColor: 'var(--bg-1)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div className="fw-semibold small d-flex align-items-center gap-2">
                <ImageIcon size={15} aria-hidden="true" />
                <span>Custom Header Image</span>
              </div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                Upload a wide banner photo or paste an image URL—automatically shaded for crisp readability
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="d-none"
                aria-label="Upload custom navbar banner image"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                tone="primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} className="me-1" aria-hidden="true" />
                Upload Banner
              </Button>
              {hasCustomImage && (
                <Button
                  type="button"
                  size="sm"
                  variant="subtle"
                  tone="secondary"
                  onClick={() => {
                    setUrlDraft('');
                    setUploadError(null);
                    onCustomImageChange?.(null);
                  }}
                >
                  <X size={14} className="me-1" aria-hidden="true" />
                  Clear Image
                </Button>
              )}
            </div>
          </div>

          <form onSubmit={handleApplyUrl} className="d-flex flex-wrap gap-2 mt-1">
            <input
              type="url"
              className="form-control form-control-sm flex-grow-1"
              style={{ width: 'auto', minWidth: '14rem' }}
              placeholder="https://example.com/holiday-banner.jpg"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
            />
            <Button type="submit" size="sm" variant="subtle" tone="primary">
              Apply URL
            </Button>
          </form>

          {uploadError && (
            <div className="small text-danger fw-medium">{uploadError}</div>
          )}
        </div>
      )}
    </div>
  );
};
