import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';

export interface FilterChipItem {
  key: string;
  label: string;
  value: string;
}

export interface FilterSelectConfig {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

export interface FilterBarProps {
  /** Controlled search query */
  searchValue?: string;
  /** Search query handler */
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Inline select filter controls */
  filters?: FilterSelectConfig[];
  /** Active filter chips rendered below toolbar */
  activeFilters?: FilterChipItem[];
  /** Called when user dismisses an active chip */
  onRemoveFilter?: (key: string) => void;
  /** Called when user clicks "Clear all" */
  onClearAll?: () => void;
  /** Optional right-aligned toolbar actions */
  actions?: React.ReactNode;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search employees, IDs, or roles...',
  filters = [],
  activeFilters = [],
  onRemoveFilter,
  onClearAll,
  actions,
  className,
}) => {
  return (
    <div className={cn('d-flex flex-column gap-2', className)}>
      <div className="d-flex flex-wrap align-items-center gap-2">
        {onSearchChange && (
          <div className="form-control form-control-sm form-adorn" style={{ flex: '1 1 16rem', maxWidth: '24rem' }}>
            <span className="form-adorn-icon" aria-hidden="true">
              <Search size={14} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <input
              type="search"
              className="form-ghost"
              value={searchValue ?? ''}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        )}

        {filters.map((f) => (
          <select
            key={f.id}
            aria-label={f.label}
            value={f.value}
            onChange={(e) => f.onChange(e.target.value)}
            className="form-control form-control-sm"
            style={{ width: 'auto', minWidth: '10rem' }}
          >
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ))}

        {actions && <div className="d-flex align-items-center gap-2 ms-auto">{actions}</div>}
      </div>

      {activeFilters.length > 0 && (
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="small fw-medium" style={{ color: 'var(--fg-3)' }}>
            Active filters:
          </span>
          {activeFilters.map((item) => (
            <Chip
              key={item.key}
              tone="primary"
              dismissible={Boolean(onRemoveFilter)}
              onDismiss={() => onRemoveFilter?.(item.key)}
            >
              <span>
                <strong className="fw-semibold">{item.label}:</strong> {item.value}
              </span>
            </Chip>
          ))}
          {onClearAll && (
            <Button size="xs" variant="text" tone="secondary" onClick={onClearAll}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
