import React, { useEffect, useId, useRef, useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar, type FormatDateString } from 'vanilla-calendar-pro';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface DatePickerProps {
  /** Field label */
  label?: string;
  /** Selection mode: single date or date range */
  mode?: 'single' | 'range';
  /** Selected date(s) in YYYY-MM-DD format */
  value?: string[];
  /** Uncontrolled initial dates */
  defaultValue?: string[];
  /** Callback when selection changes */
  onChange?: (dates: string[]) => void;
  /** Placeholder when empty */
  placeholder?: string;
  /** Minimum selectable date (YYYY-MM-DD) */
  minDate?: FormatDateString;
  /** Maximum selectable date (YYYY-MM-DD) */
  maxDate?: FormatDateString;
  /** Render calendar inline instead of popover */
  inline?: boolean;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Helper text */
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  label,
  mode = 'single',
  value,
  defaultValue = [],
  onChange,
  placeholder,
  minDate,
  maxDate,
  inline = false,
  tone = 'primary',
  helperText,
  disabled = false,
  className,
}) => {
  const [internalDates, setInternalDates] = useState<string[]>(defaultValue);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const calendarHostRef = useRef<HTMLDivElement>(null);
  const calendarInstanceRef = useRef<Calendar | null>(null);
  const onChangeRef = useRef(onChange);
  const inputId = useId();

  onChangeRef.current = onChange;
  const activeDates = value ?? internalDates;

  useEffect(() => {
    if (!open || inline) return;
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
  }, [open, inline]);

  useEffect(() => {
    const host = calendarHostRef.current;
    if (!host) return;
    if (!inline && !open) return;

    const cal = new Calendar(host, {
      selectionDatesMode: mode === 'range' ? 'multiple-ranged' : 'single',
      selectedDates: activeDates as FormatDateString[],
      dateMin: minDate,
      dateMax: maxDate,
      onClickDate(self) {
        const picked = [...self.context.selectedDates];
        if (value === undefined) {
          setInternalDates(picked);
        }
        onChangeRef.current?.(picked);
        if (!inline && mode === 'single' && picked.length > 0) {
          setOpen(false);
        }
        if (!inline && mode === 'range' && picked.length >= 2) {
          setOpen(false);
        }
      },
    });

    cal.init();
    calendarInstanceRef.current = cal;

    return () => {
      cal.destroy();
      calendarInstanceRef.current = null;
    };
  }, [inline, open, mode, minDate, maxDate]);

  const formattedDisplay = (() => {
    if (activeDates.length === 0) return '';
    if (mode === 'range' && activeDates.length >= 2) {
      const sorted = [...activeDates].sort();
      return `${sorted[0]}  →  ${sorted[sorted.length - 1]}`;
    }
    return activeDates[0];
  })();

  const defaultPlaceholder =
    placeholder ?? (mode === 'range' ? 'Select start and end date' : 'Select date');

  return (
    <div
      ref={containerRef}
      className={cn('form-field position-relative', `theme-${tone}`, className)}
    >
      {label && (
        <label className="form-label fw-medium" htmlFor={inputId}>
          {label}
        </label>
      )}

      {!inline && (
        <button
          id={inputId}
          type="button"
          disabled={disabled}
          data-bs-toggle="datepicker"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="form-control form-adorn justify-content-between text-start"
        >
          <span
            data-bs-datepicker-display=""
            className="flex-grow-1"
            style={{
              color: formattedDisplay ? 'var(--control-fg)' : 'var(--control-placeholder-color)',
            }}
          >
            {formattedDisplay || defaultPlaceholder}
          </span>
          <span className="form-adorn-icon" aria-hidden="true">
            <CalendarIcon size={15} strokeWidth={1.75} aria-hidden="true" />
          </span>
        </button>
      )}

      {(inline || open) && (
        <div
          className={cn(!inline && 'position-absolute')}
          style={
            !inline
              ? {
                  top: 'calc(100% + 0.25rem)',
                  left: 0,
                  zIndex: 'var(--z-menu, 1000)',
                }
              : undefined
          }
        >
          <div
            ref={calendarHostRef}
            data-vc-input={!inline ? '' : undefined}
            className={cn(
              !inline && 'p-3 rounded-3 border shadow',
              inline && 'p-3 rounded-3 border'
            )}
            style={{
              backgroundColor: 'var(--bg-body)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>
      )}

      {helperText && <div className="form-text">{helperText}</div>}
    </div>
  );
};
