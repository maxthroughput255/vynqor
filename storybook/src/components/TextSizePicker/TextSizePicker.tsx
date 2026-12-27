import React, { useEffect, useId, useState } from 'react';
import { Check } from 'lucide-react';
import {
  TEXT_SIZE_CATALOG,
  applyGlobalTextSize,
  getTextSizeMeta,
  type TextSizeKey,
  type TextSizeMeta,
} from '../../tokens/textSizes';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface TextSizePickerProps {
  /** Controlled text size preset key */
  value?: TextSizeKey;
  /** Uncontrolled initial preset key */
  defaultValue?: TextSizeKey;
  /** Callback when a curated preset is chosen */
  onChange?: (key: TextSizeKey, meta: TextSizeMeta) => void;
  /** Display as preset cards (recommended for preferences) or compact segmented control */
  variant?: 'cards' | 'segmented';
  /** Automatically updates CSS typography tokens on document root */
  applyGlobally?: boolean;
  /** Optional field or group label */
  label?: string;
  /** Optional helper copy */
  helperText?: string;
  /** Optional specimen preview text shown in cards variant */
  previewText?: string;
  disabled?: boolean;
  className?: string;
}

export const TextSizePicker: React.FC<TextSizePickerProps> = ({
  value,
  defaultValue = 'standard',
  onChange,
  variant = 'cards',
  applyGlobally = false,
  label,
  helperText,
  previewText = 'Employee onboarding & payroll summary ready for review.',
  disabled = false,
  className,
}) => {
  const [internalKey, setInternalKey] = useState<TextSizeKey>(defaultValue);
  const groupId = useId();
  const activeKey = value ?? internalKey;

  useEffect(() => {
    if (applyGlobally) {
      applyGlobalTextSize(activeKey);
    }
  }, [activeKey, applyGlobally]);

  const handleSelect = (key: TextSizeKey) => {
    if (disabled) return;
    const meta = getTextSizeMeta(key);
    if (applyGlobally) {
      applyGlobalTextSize(meta.key);
    }
    if (value === undefined) {
      setInternalKey(meta.key);
    }
    onChange?.(meta.key, meta);
  };

  if (variant === 'segmented') {
    return (
      <div className={cn('d-flex flex-column gap-1', className)}>
        {label && (
          <label id={groupId} className="form-label fw-medium mb-0">
            {label}
          </label>
        )}
        <div
          role="radiogroup"
          aria-labelledby={label ? groupId : undefined}
          aria-label={!label ? 'Display text size presets' : undefined}
          className="d-inline-flex flex-wrap gap-1 p-1 rounded-3 border"
          style={{
            backgroundColor: 'var(--bg-1)',
            borderColor: 'var(--border-color)',
          }}
        >
          {TEXT_SIZE_CATALOG.map((preset) => {
            const selected = preset.key === activeKey;
            return (
              <button
                key={preset.key}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${preset.name} ${preset.bodyPx}px`}
                disabled={disabled}
                onClick={() => handleSelect(preset.key)}
                className={cn(
                  'btn btn-sm d-inline-flex align-items-center gap-1 rounded-2 border-0 px-2 py-1',
                  selected ? 'fw-semibold' : ''
                )}
                style={{
                  backgroundColor: selected ? 'var(--primary-500)' : 'transparent',
                  color: selected ? '#FFFFFF' : 'var(--fg-1)',
                }}
              >
                <span>{preset.name}</span>
                <span
                  className="opacity-75"
                  style={{ fontSize: '0.75em' }}
                >
                  {preset.bodyPx}px
                </span>
              </button>
            );
          })}
        </div>
        {helperText && (
          <div className="form-text mt-1">{helperText}</div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('d-flex flex-column gap-2', className)}>
      {label && (
        <label id={groupId} className="form-label fw-medium mb-0">
          {label}
        </label>
      )}
      <div
        role="radiogroup"
        aria-labelledby={label ? groupId : undefined}
        aria-label={!label ? 'Display text size presets' : undefined}
        className="row g-3"
      >
        {TEXT_SIZE_CATALOG.map((preset) => {
          const selected = preset.key === activeKey;
          return (
            <div key={preset.key} className="col-12 sm:col-6 xl:col-3">
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${preset.name} ${preset.bodyPx}px (${preset.badge})`}
                disabled={disabled}
                onClick={() => handleSelect(preset.key)}
                className={cn(
                  'card w-100 h-100 text-start p-3 transition-all',
                  selected ? 'border-2' : 'border'
                )}
                style={{
                  backgroundColor: selected ? 'var(--bg-1)' : 'var(--bg-body)',
                  borderColor: selected ? 'var(--primary-500)' : 'var(--border-color)',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
              >
                <div className="d-flex flex-column gap-2 h-100 w-100">
                  <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-bold" style={{ color: 'var(--fg-body)' }}>
                        {preset.name}
                      </span>
                      <Badge
                        variant="subtle"
                        tone={selected ? 'primary' : 'secondary'}
                        pill
                      >
                        {preset.bodyPx}px
                      </Badge>
                    </div>
                    {selected ? (
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle"
                        style={{
                          width: '1.35rem',
                          height: '1.35rem',
                          backgroundColor: 'var(--primary-500)',
                          color: '#FFFFFF',
                        }}
                      >
                        <Check size={12} strokeWidth={2.5} />
                      </span>
                    ) : (
                      <span
                        className="small fw-medium"
                        style={{ color: 'var(--fg-3)' }}
                      >
                        {preset.badge}
                      </span>
                    )}
                  </div>

                  <div
                    className="rounded-2 p-2 border w-100"
                    style={{
                      backgroundColor: 'var(--bg-body)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <div
                      className="fw-bold mb-1"
                      style={{
                        fontSize: `${preset.headingPx}px`,
                        lineHeight: 1.25,
                        color: 'var(--fg-body)',
                      }}
                    >
                      Aa
                    </div>
                    <div
                      style={{
                        fontSize: `${preset.bodyPx}px`,
                        lineHeight: 1.45,
                        color: 'var(--fg-1)',
                      }}
                    >
                      {previewText}
                    </div>
                    <div
                      className="mt-1 fw-medium"
                      style={{
                        fontSize: `${preset.smallPx}px`,
                        color: 'var(--fg-3)',
                      }}
                    >
                      {preset.bodyPx}px body · {preset.smallPx}px caption · {preset.microPx}px badge
                    </div>
                  </div>

                  <div className="small mt-auto" style={{ color: 'var(--fg-2)' }}>
                    {preset.note}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
      {helperText && (
        <div className="form-text">{helperText}</div>
      )}
    </div>
  );
};
