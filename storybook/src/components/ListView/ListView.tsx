import React, { useMemo, useState } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { EmptyState, Skeleton } from '../Feedback/EmptyAndSkeleton';

export interface ListViewItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  /** Leading visual slot (Avatar, icon, thumbnail) */
  leading?: React.ReactNode;
  /** Trailing visual slot (Badge, ActionMenu, Button) */
  trailing?: React.ReactNode;
  /** Optional group header label when grouped=true */
  group?: string;
  /** Optional semantic tone for item highlight */
  tone?: ThemeTone;
  disabled?: boolean;
  /** Optional click handler for this item */
  onClick?: () => void;
  /** Plain-text value used when searchable=true */
  searchText?: string;
}

export type ListViewVariant = 'default' | 'flush' | 'numbered' | 'horizontal';

export interface ListViewProps {
  items: ListViewItem[];
  /** Bootstrap 6 list-group layout variant */
  variant?: ListViewVariant;
  /** Selection behavior */
  selectable?: 'none' | 'single' | 'multiple';
  /** Controlled selected IDs */
  selectedIds?: string[];
  /** Uncontrolled initial selected IDs */
  defaultSelectedIds?: string[];
  /** Callback when selection changes */
  onSelectionChange?: (ids: string[]) => void;
  /** Optional header title */
  title?: React.ReactNode;
  /** Optional right-side header actions */
  toolbarActions?: React.ReactNode;
  /** Enables search input above list */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Groups items by item.group */
  grouped?: boolean;
  /** Compact item padding */
  compact?: boolean;
  /** Displays skeleton rows while loading */
  loading?: boolean;
  /** Custom empty state when 0 items match */
  emptyState?: React.ReactNode;
  /** Theme tone for active selection */
  tone?: ThemeTone;
  className?: string;
}

export const ListView: React.FC<ListViewProps> = ({
  items,
  variant = 'default',
  selectable = 'none',
  selectedIds,
  defaultSelectedIds = [],
  onSelectionChange,
  title,
  toolbarActions,
  searchable = false,
  searchPlaceholder = 'Filter list...',
  grouped = false,
  compact = false,
  loading = false,
  emptyState,
  tone = 'primary',
  className,
}) => {
  const [query, setQuery] = useState('');
  const [internalSelected, setInternalSelected] = useState<string[]>(defaultSelectedIds);

  const activeSelected = selectedIds ?? internalSelected;

  const updateSelection = (next: string[]) => {
    if (selectedIds === undefined) setInternalSelected(next);
    onSelectionChange?.(next);
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const text =
        item.searchText ??
        [item.title, item.subtitle, item.description, item.meta, item.group]
          .filter((v) => typeof v === 'string' || typeof v === 'number')
          .join(' ');
      return text.toLowerCase().includes(q);
    });
  }, [items, query]);

  const sections = useMemo(() => {
    if (!grouped) {
      return [{ group: undefined as string | undefined, items: filteredItems }];
    }
    const map = new Map<string, ListViewItem[]>();
    for (const item of filteredItems) {
      const key = item.group ?? 'Other';
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries()).map(([group, list]) => ({ group, items: list }));
  }, [filteredItems, grouped]);

  const handleItemActivate = (item: ListViewItem) => {
    if (item.disabled) return;
    item.onClick?.();
    if (selectable === 'single') {
      updateSelection([item.id]);
    } else if (selectable === 'multiple') {
      const exists = activeSelected.includes(item.id);
      updateSelection(
        exists
          ? activeSelected.filter((id) => id !== item.id)
          : [...activeSelected, item.id]
      );
    }
  };

  const ListTag = variant === 'numbered' ? 'ol' : 'ul';

  return (
    <div className={cn('d-flex flex-column gap-2', className)}>
      {(title || searchable || toolbarActions) && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            {title && <h6 className="fw-bold mb-0">{title}</h6>}
            {selectable === 'multiple' && activeSelected.length > 0 && (
              <span className="badge badge-subtle theme-primary rounded-pill">
                {activeSelected.length} selected
              </span>
            )}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            {searchable && (
              <input
                type="search"
                className="form-control form-control-sm ocean-search-input"
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={searchPlaceholder}
              />
            )}
            {toolbarActions}
          </div>
        </div>
      )}

      {loading ? (
        <div className="list-group" aria-busy="true" aria-label="Loading list">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="list-group-item d-flex align-items-center gap-3 py-3">
              <Skeleton width="2.25rem" circle />
              <div className="flex-grow-1 d-flex flex-column gap-2">
                <Skeleton size="sm" width="45%" />
                <Skeleton size="xs" width="70%" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        emptyState ?? (
          <EmptyState
            title="No items found"
            description={query ? `No results matched "${query}".` : 'There are no records to display yet.'}
          />
        )
      ) : (
        <div className="d-flex flex-column gap-3">
          {sections.map((section, sIdx) => (
            <div key={section.group ?? sIdx}>
              {section.group && (
                <div
                  className="px-2 pb-1 small fw-bold text-uppercase"
                  style={{ color: 'var(--fg-3)', fontSize: '0.75rem', letterSpacing: '0.05em' }}
                >
                  {section.group}
                </div>
              )}

              <ListTag
                className={cn(
                  'list-group',
                  variant === 'flush' && 'list-group-flush',
                  variant === 'numbered' && 'list-group-numbered',
                  variant === 'horizontal' && 'list-group-horizontal'
                )}
                style={
                  compact
                    ? { ['--list-group-item-padding-y' as string]: '0.375rem', ['--list-group-item-padding-x' as string]: '0.75rem' }
                    : undefined
                }
              >
                {section.items.map((item) => {
                  const isSelected = activeSelected.includes(item.id);
                  const isInteractive = selectable !== 'none' || Boolean(item.onClick);
                  const showSingleActive = selectable === 'single' && isSelected;

                  return (
                    <li
                      key={item.id}
                      role={isInteractive ? 'button' : undefined}
                      tabIndex={isInteractive && !item.disabled ? 0 : undefined}
                      aria-selected={selectable !== 'none' ? isSelected : undefined}
                      aria-disabled={item.disabled || undefined}
                      onClick={isInteractive ? () => handleItemActivate(item) : undefined}
                      onKeyDown={
                        isInteractive && !item.disabled
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleItemActivate(item);
                              }
                            }
                          : undefined
                      }
                      className={cn(
                        'list-group-item d-flex align-items-center gap-3',
                        isInteractive && 'list-group-item-action',
                        showSingleActive && 'active',
                        item.disabled && 'disabled',
                        (item.tone || showSingleActive) && `theme-${item.tone ?? tone}`
                      )}
                      style={isInteractive && !item.disabled ? { cursor: 'pointer' } : undefined}
                    >
                      {selectable === 'multiple' && (
                        <input
                          type="checkbox"
                          className={cn('check check-sm', `theme-${tone}`)}
                          checked={isSelected}
                          disabled={item.disabled}
                          onChange={() => {}}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleItemActivate(item);
                          }}
                          aria-label={`Select ${typeof item.title === 'string' ? item.title : item.id}`}
                        />
                      )}

                      {item.leading && <div className="flex-shrink-0">{item.leading}</div>}

                      <div className="flex-grow-1 min-w-0">
                        <div className="d-flex flex-wrap align-items-baseline justify-content-between gap-2">
                          <span className="fw-semibold text-truncate">{item.title}</span>
                          {item.meta && (
                            <span
                              className="small"
                              style={{
                                color: showSingleActive ? 'inherit' : 'var(--fg-3)',
                                opacity: showSingleActive ? 0.85 : 1,
                              }}
                            >
                              {item.meta}
                            </span>
                          )}
                        </div>
                        {item.subtitle && (
                          <div
                            className="small"
                            style={{
                              color: showSingleActive ? 'inherit' : 'var(--fg-2)',
                              opacity: showSingleActive ? 0.9 : 1,
                            }}
                          >
                            {item.subtitle}
                          </div>
                        )}
                        {item.description && (
                          <div
                            className="small mt-1"
                            style={{
                              color: showSingleActive ? 'inherit' : 'var(--fg-3)',
                              opacity: showSingleActive ? 0.85 : 1,
                            }}
                          >
                            {item.description}
                          </div>
                        )}
                      </div>

                      {item.trailing && (
                        <div
                          className="flex-shrink-0 d-flex align-items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.trailing}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ListTag>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
