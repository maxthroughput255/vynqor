import React, { useMemo, useState } from 'react';
import { cn } from '../../utils/cn';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  /** Optional accessor for sorting & search */
  sortValue?: (row: T) => string | number;
  /** Custom cell renderer */
  render: (row: T) => React.ReactNode;
  align?: 'start' | 'center' | 'end';
  width?: string;
}

export interface DataTableProps<T> {
  /** Data rows */
  data: T[];
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Unique key extractor */
  getRowKey: (row: T) => string;
  /** Optional table title */
  title?: React.ReactNode;
  /** Optional right-side toolbar slot */
  toolbarActions?: React.ReactNode;
  /** Enables client-side search input */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Optional predicate for search filtering */
  searchFilter?: (row: T, query: string) => boolean;
  /** Enables row selection checkboxes */
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  /** Optional row click handler */
  onRowClick?: (row: T) => void;
  /** Rows per page (0 disables pagination) */
  pageSize?: number;
  /** Compact density (.table-sm) */
  compact?: boolean;
  /** Striped rows */
  striped?: boolean;
  /** Empty state message */
  emptyMessage?: React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  title,
  toolbarActions,
  searchable = false,
  searchPlaceholder = 'Search records...',
  searchFilter,
  selectable = false,
  selectedKeys,
  onSelectionChange,
  onRowClick,
  pageSize = 6,
  compact = false,
  striped = false,
  emptyMessage = 'No matching records found.',
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [internalSelected, setInternalSelected] = useState<string[]>([]);

  const activeSelected = selectedKeys ?? internalSelected;
  const setSelected = (next: string[]) => {
    if (selectedKeys === undefined) setInternalSelected(next);
    onSelectionChange?.(next);
  };

  const filteredData = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return data;
    if (searchFilter) return data.filter((row) => searchFilter(row, trimmed));
    return data.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(trimmed)
    );
  }, [data, query, searchFilter]);

  const sortedData = useMemo(() => {
    if (!sortCol) return filteredData;
    const col = columns.find((c) => c.key === sortCol);
    if (!col?.sortValue) return filteredData;
    const copy = [...filteredData];
    copy.sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filteredData, columns, sortCol, sortDir]);

  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(sortedData.length / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);
  const pagedData = useMemo(() => {
    if (pageSize <= 0) return sortedData;
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, pageSize, safePage]);

  const toggleSort = (colKey: string) => {
    if (sortCol === colKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colKey);
      setSortDir('asc');
    }
  };

  const pageRowKeys = pagedData.map(getRowKey);
  const allPageSelected =
    pageRowKeys.length > 0 && pageRowKeys.every((k) => activeSelected.includes(k));

  const toggleAllOnPage = () => {
    if (allPageSelected) {
      setSelected(activeSelected.filter((k) => !pageRowKeys.includes(k)));
    } else {
      const merged = Array.from(new Set([...activeSelected, ...pageRowKeys]));
      setSelected(merged);
    }
  };

  const toggleRow = (key: string) => {
    if (activeSelected.includes(key)) {
      setSelected(activeSelected.filter((k) => k !== key));
    } else {
      setSelected([...activeSelected, key]);
    }
  };

  return (
    <div className={cn('d-flex flex-column gap-3', className)}>
      {(title || searchable || toolbarActions) && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            {title && <h5 className="fw-bold mb-0">{title}</h5>}
            {selectable && activeSelected.length > 0 && (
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
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                aria-label={searchPlaceholder}
              />
            )}
            {toolbarActions}
          </div>
        </div>
      )}

      <div className="table-card table-responsive mb-0">
        <table
          className={cn(
            'table table-hover align-middle mb-0',
            compact && 'table-sm',
            striped && 'table-striped'
          )}
        >
          <thead>
            <tr style={{ backgroundColor: 'var(--bg-1)' }}>
              {selectable && (
                <th style={{ width: '2.5rem' }} className="ps-3">
                  <input
                    type="checkbox"
                    className="check check-sm theme-primary"
                    checked={allPageSelected}
                    onChange={toggleAllOnPage}
                    aria-label="Select all rows on page"
                  />
                </th>
              )}
              {columns.map((col) => {
                const isSortable = Boolean(col.sortValue);
                const isSorted = sortCol === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={{
                      width: col.width,
                      backgroundColor: 'var(--bg-1)',
                      color: 'var(--fg-2)',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      fontWeight: 700,
                      textAlign: col.align ?? 'start',
                      cursor: isSortable ? 'pointer' : undefined,
                      userSelect: isSortable ? 'none' : undefined,
                    }}
                    onClick={isSortable ? () => toggleSort(col.key) : undefined}
                  >
                    <span className="d-inline-flex align-items-center gap-1">
                      {col.header}
                      {isSortable && (
                        <span aria-hidden="true" style={{ opacity: isSorted ? 1 : 0.35 }}>
                          {isSorted ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pagedData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="text-center py-4"
                  style={{ color: 'var(--fg-3)' }}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pagedData.map((row) => {
                const key = getRowKey(row);
                const isChecked = activeSelected.includes(key);
                return (
                  <tr
                    key={key}
                    className={cn(isChecked && 'table-active')}
                    style={onRowClick ? { cursor: 'pointer' } : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {selectable && (
                      <td
                        className="ps-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          className="check check-sm theme-primary"
                          checked={isChecked}
                          onChange={() => toggleRow(key)}
                          aria-label={`Select row ${key}`}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        style={{ textAlign: col.align ?? 'start' }}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pageSize > 0 && sortedData.length > pageSize && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sortedData.length)} of {sortedData.length}
          </div>
          <nav aria-label="Table pagination">
            <ul className="pagination pagination-sm mb-0 theme-primary">
              <li className={cn('page-item', safePage <= 1 && 'disabled')}>
                <button
                  type="button"
                  className="page-link"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                >
                  Prev
                </button>
              </li>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <li key={n} className={cn('page-item', n === safePage && 'active')}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                </li>
              ))}
              <li className={cn('page-item', safePage >= totalPages && 'disabled')}>
                <button
                  type="button"
                  className="page-link"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                >
                  Next
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
