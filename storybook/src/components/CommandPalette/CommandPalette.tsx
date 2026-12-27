import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface CommandPaletteItem {
  id: string;
  title: string;
  subtitle?: string;
  group: string;
  icon?: React.ReactNode;
  badge?: string;
  shortcut?: string;
  keywords?: string[];
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandPaletteItem[];
  placeholder?: string;
  emptyText?: string;
  className?: string;
}

export interface CommandPaletteTriggerProps {
  onClick: () => void;
  surface?: 'navbar-dark' | 'auto';
  placeholder?: string;
  shortcutLabel?: string;
  className?: string;
}

export const CommandPaletteTrigger: React.FC<CommandPaletteTriggerProps> = ({
  onClick,
  surface = 'navbar-dark',
  placeholder = 'Search modules, people, actions...',
  shortcutLabel = 'Ctrl K',
  className,
}) => {
  const isNavbarDark = surface === 'navbar-dark';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={placeholder}
      className={cn(
        'btn btn-sm d-inline-flex align-items-center justify-content-between gap-2 rounded-2',
        className
      )}
      style={{
        height: '2.125rem',
        minWidth: '2.25rem',
        maxWidth: '22rem',
        width: '100%',
        padding: '0 0.625rem',
        color: isNavbarDark ? 'rgba(255, 255, 255, 0.88)' : 'var(--fg-2)',
        backgroundColor: isNavbarDark ? 'rgba(255, 255, 255, 0.12)' : 'var(--bg-2)',
        border: isNavbarDark
          ? '1px solid rgba(255, 255, 255, 0.24)'
          : '1px solid var(--border-color)',
      }}
    >
      <span className="d-inline-flex align-items-center gap-2 min-w-0">
        <Search size={15} strokeWidth={1.75} className="flex-shrink-0" aria-hidden="true" />
        <span className="d-none md:d-inline text-truncate small">{placeholder}</span>
      </span>
      <kbd
        className="d-none md:d-inline-block rounded-1 px-1 py-0 flex-shrink-0"
        style={{
          fontSize: '0.6875rem',
          fontFamily: 'inherit',
          lineHeight: 1.5,
          color: isNavbarDark ? '#EBF6FD' : 'var(--fg-2)',
          backgroundColor: isNavbarDark ? 'rgba(27, 38, 44, 0.45)' : 'var(--bg-body)',
          border: isNavbarDark
            ? '1px solid rgba(187, 225, 250, 0.25)'
            : '1px solid var(--border-color)',
        }}
      >
        {shortcutLabel}
      </kbd>
    </button>
  );
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  items,
  placeholder = 'Jump to a screen, person, or quick action...',
  emptyText = 'No matching shortcuts, modules, or records found.',
  className,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 40);
    return items
      .filter((item) => {
        const haystack = [item.title, item.subtitle ?? '', item.group, ...(item.keywords ?? [])]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 40);
  }, [items, query]);

  const groupedEntries = useMemo(() => {
    const groups = new Map<string, CommandPaletteItem[]>();
    for (const item of filteredItems) {
      const list = groups.get(item.group) ?? [];
      list.push(item);
      groups.set(item.group, list);
    }
    return Array.from(groups.entries());
  }, [filteredItems]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (filteredItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) {
        target.onSelect();
        onClose();
      }
    }
  };

  let runningIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace command palette"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-start justify-content-center p-3"
      style={{
        zIndex: 1085,
        paddingTop: 'min(12vh, 5rem)',
        backgroundColor: 'rgba(27, 38, 44, 0.56)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn('rounded-3 shadow-lg w-100 overflow-hidden d-flex flex-column', className)}
        style={{
          maxWidth: '38rem',
          maxHeight: 'min(74vh, 34rem)',
          backgroundColor: 'var(--bg-body)',
          color: 'var(--fg-body)',
          border: '1px solid var(--border-color)',
        }}
      >
        <div
          className="d-flex align-items-center gap-2 px-3 py-2 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <Search size={17} strokeWidth={1.75} style={{ color: 'var(--fg-3)' }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="form-ghost flex-grow-1 py-1"
            style={{ fontSize: '0.9375rem', color: 'var(--fg-body)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="btn btn-sm border-0 p-1 d-inline-flex align-items-center justify-content-center"
              style={{ color: 'var(--fg-3)' }}
            >
              <X size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm border px-2 py-0"
            style={{
              fontSize: '0.75rem',
              color: 'var(--fg-2)',
              borderColor: 'var(--border-color)',
              backgroundColor: 'var(--bg-1)',
            }}
          >
            Esc
          </button>
        </div>

        <div className="overflow-y-auto p-2 flex-grow-1">
          {groupedEntries.length === 0 ? (
            <div className="text-center py-5 px-3 small" style={{ color: 'var(--fg-3)' }}>
              {emptyText}
            </div>
          ) : (
            groupedEntries.map(([groupName, groupItems]) => (
              <div key={groupName} className="mb-2">
                <div
                  className="px-2 py-1 fw-bold text-uppercase"
                  style={{
                    fontSize: '0.6875rem',
                    letterSpacing: '0.06em',
                    color: 'var(--fg-3)',
                  }}
                >
                  {groupName}
                </div>
                <div className="d-flex flex-column gap-1">
                  {groupItems.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          item.onSelect();
                          onClose();
                        }}
                        className="btn btn-sm border-0 w-100 d-flex align-items-center gap-2 px-2 py-2 rounded-2 text-start"
                        style={{
                          backgroundColor: isActive ? 'var(--bg-2)' : 'transparent',
                          color: 'var(--fg-body)',
                        }}
                      >
                        {item.icon && (
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
                            style={{
                              width: '1.875rem',
                              height: '1.875rem',
                              backgroundColor: isActive
                                ? 'var(--ds-primary, #0F4C75)'
                                : 'var(--bg-1)',
                              color: isActive ? '#FFFFFF' : 'var(--fg-1)',
                              border: '1px solid var(--border-color)',
                            }}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                        )}
                        <span className="min-w-0 flex-grow-1 lh-sm">
                          <span className="d-block fw-semibold text-truncate">{item.title}</span>
                          {item.subtitle && (
                            <span
                              className="d-block small text-truncate"
                              style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}
                            >
                              {item.subtitle}
                            </span>
                          )}
                        </span>
                        {item.badge && (
                          <Badge variant="subtle" tone="primary" pill>
                            {item.badge}
                          </Badge>
                        )}
                        {item.shortcut ? (
                          <kbd
                            className="rounded-1 px-1 py-0 small"
                            style={{
                              fontSize: '0.6875rem',
                              backgroundColor: 'var(--bg-1)',
                              color: 'var(--fg-2)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            {item.shortcut}
                          </kbd>
                        ) : (
                          isActive && (
                            <CornerDownLeft
                              size={14}
                              strokeWidth={1.75}
                              style={{ color: 'var(--fg-3)' }}
                              aria-hidden="true"
                            />
                          )
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div
          className="px-3 py-2 d-flex align-items-center justify-content-between small flex-shrink-0"
          style={{
            backgroundColor: 'var(--bg-1)',
            color: 'var(--fg-3)',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.75rem',
          }}
        >
          <span>Use ↑ ↓ to navigate, Enter to open</span>
          <span>{filteredItems.length} results</span>
        </div>
      </div>
    </div>
  );
};
