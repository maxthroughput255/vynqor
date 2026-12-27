import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Chip } from '../Chip/Chip';

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  /** Field label */
  label?: string;
  /** Available options */
  options: ComboboxOption[];
  /** Selected values (controlled) */
  value?: string[];
  /** Initial selected values (uncontrolled) */
  defaultValue?: string[];
  /** Selection change callback */
  onChange?: (values: string[]) => void;
  /** Allows multiple selections as chips; false acts as single searchable select */
  multiple?: boolean;
  /** Input placeholder */
  placeholder?: string;
  /** Semantic tone for chips and selected state */
  tone?: ThemeTone;
  /** Disabled state */
  disabled?: boolean;
  /** Helper text below control */
  helperText?: string;
  className?: string;
}

export const Combobox: React.FC<ComboboxProps> = ({
  label,
  options,
  value,
  defaultValue = [],
  onChange,
  multiple = true,
  placeholder = 'Search or select...',
  tone = 'primary',
  disabled = false,
  helperText,
  className,
}) => {
  const [internalValue, setInternalValue] = useState<string[]>(defaultValue);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const selectedValues = value ?? internalValue;

  const updateSelected = (next: string[]) => {
    if (value === undefined) setInternalValue(next);
    onChange?.(next);
  };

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

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.description?.toLowerCase().includes(q)
    );
  }, [options, query]);

  const selectedOptions = useMemo(
    () => options.filter((o) => selectedValues.includes(o.value)),
    [options, selectedValues]
  );

  const toggleOption = (opt: ComboboxOption) => {
    if (opt.disabled || disabled) return;
    if (multiple) {
      const exists = selectedValues.includes(opt.value);
      const next = exists
        ? selectedValues.filter((v) => v !== opt.value)
        : [...selectedValues, opt.value];
      updateSelected(next);
      setQuery('');
      inputRef.current?.focus();
    } else {
      updateSelected([opt.value]);
      setQuery('');
      setOpen(false);
    }
  };

  const removeValue = (val: string) => {
    if (disabled) return;
    updateSelected(selectedValues.filter((v) => v !== val));
  };

  return (
    <div ref={containerRef} className={cn('form-field position-relative', className)}>
      {label && (
        <label className="form-label fw-medium" htmlFor={inputId}>
          {label}
        </label>
      )}

      <div
        className={cn('combobox-control', disabled && 'disabled')}
        onClick={() => {
          if (!disabled) {
            setOpen(true);
            inputRef.current?.focus();
          }
        }}
      >
        {selectedOptions.map((opt) => (
          <Chip
            key={opt.value}
            tone={tone}
            dismissible={!disabled}
            onDismiss={() => removeValue(opt.value)}
          >
            {opt.label}
          </Chip>
        ))}

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          disabled={disabled}
          className="form-ghost"
          value={query}
          placeholder={selectedOptions.length === 0 ? placeholder : ''}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && query === '' && selectedValues.length > 0) {
              removeValue(selectedValues[selectedValues.length - 1]);
            }
          }}
        />
      </div>

      <div
        className={cn('menu w-100', open && 'show')}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        style={{
          top: 'calc(100% + 0.25rem)',
          left: 0,
        }}
      >
        {filteredOptions.length === 0 ? (
          <div className="combobox-no-results">No matching options</div>
        ) : (
          filteredOptions.map((opt) => {
            const isSelected = selectedValues.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                className={cn(
                  'menu-item',
                  `theme-${tone}`,
                  isSelected && 'selected',
                  opt.disabled && 'disabled'
                )}
                onClick={() => toggleOption(opt)}
              >
                <span className="menu-item-content">
                  <span>{opt.label}</span>
                  {opt.description && (
                    <span className="menu-item-description">{opt.description}</span>
                  )}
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
