import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
  type GridApi,
  type GridOptions,
  type GridReadyEvent,
  type RowClickedEvent,
  type RowSelectionOptions,
  type SelectionChangedEvent,
} from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { cn } from '../../utils/cn';
import { getColorPaletteMeta, type ColorPaletteKey } from '../../tokens/palettes';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

ModuleRegistry.registerModules([AllCommunityModule]);

function buildGridTheme(paletteKey: ColorPaletteKey) {
  const palette = getColorPaletteMeta(paletteKey);
  return themeQuartz
    .withParams(
      {
        accentColor: palette.primary,
        backgroundColor: palette.light.bgBody,
        foregroundColor: palette.light.fgBody,
        headerBackgroundColor: palette.light.bg1,
        headerTextColor: palette.light.fgBody,
        borderColor: palette.light.borderBody,
        oddRowBackgroundColor: palette.light.gridOddRow,
        rowHoverColor: palette.light.gridRowHover,
        selectedRowBackgroundColor: palette.light.gridSelectedRow,
        fontFamily: 'var(--body-font-family)',
        headerFontWeight: 700,
        borderRadius: 8,
        wrapperBorderRadius: 10,
      },
      'light'
    )
    .withParams(
      {
        accentColor: palette.secondary,
        backgroundColor: palette.dark.bgBody,
        foregroundColor: palette.dark.fgBody,
        headerBackgroundColor: palette.dark.bg1,
        headerTextColor: palette.dark.fgBody,
        chromeBackgroundColor: palette.dark.bg1,
        menuBackgroundColor: palette.dark.bg1,
        borderColor: palette.dark.borderBody,
        oddRowBackgroundColor: palette.dark.gridOddRow,
        rowHoverColor: palette.dark.gridRowHover,
        selectedRowBackgroundColor: palette.dark.gridSelectedRow,
        inputBackgroundColor: palette.dark.bgBody,
        inputTextColor: palette.dark.fgBody,
        inputBorder: { color: palette.dark.borderBody },
        inputPlaceholderTextColor: palette.dark.fg3,
        checkboxUncheckedBackgroundColor: palette.dark.bgBody,
        checkboxUncheckedBorderColor: palette.dark.fg4,
        fontFamily: 'var(--body-font-family)',
        headerFontWeight: 700,
        borderRadius: 8,
        wrapperBorderRadius: 10,
      },
      'dark'
    );
}

export type DataGridSelectionMode = 'none' | 'single' | 'multiple';

export interface DataGridProps<TData extends object = Record<string, unknown>> {
  /** Row records */
  rowData: TData[];
  /** AG Grid Community column definitions */
  columnDefs: ColDef<TData>[];
  /** Default properties merged onto all columns */
  defaultColDef?: ColDef<TData>;
  /** Optional grid header title */
  title?: React.ReactNode;
  /** Optional subtitle below title */
  subtitle?: React.ReactNode;
  /** Grid container height */
  height?: number | string;
  /** Enables global quick-filter search box */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Enables CSV export button (uses AG Grid Community exportDataAsCsv) */
  exportable?: boolean;
  exportFileName?: string;
  /** Enables Compact / Comfortable density toggle */
  densityToggle?: boolean;
  /** Enables AG Grid pagination */
  pagination?: boolean;
  paginationPageSize?: number;
  paginationPageSizeSelector?: number[] | boolean;
  /** Row selection mode */
  selectionMode?: DataGridSelectionMode;
  /** Fires whenever selected rows change */
  onSelectionChange?: (rows: TData[]) => void;
  /** Fires when a row is clicked */
  onRowClick?: (row: TData) => void;
  /** Custom toolbar action buttons */
  toolbarActions?: React.ReactNode;
  /** Additional AG Grid options */
  gridOptions?: GridOptions<TData>;
  className?: string;
}

export function DataGrid<TData extends object = Record<string, unknown>>({
  rowData,
  columnDefs,
  defaultColDef,
  title,
  subtitle,
  height = 460,
  searchable = true,
  searchPlaceholder = 'Quick filter all columns...',
  exportable = true,
  exportFileName = 'grid-export.csv',
  densityToggle = true,
  pagination = true,
  paginationPageSize = 10,
  paginationPageSizeSelector = [5, 10, 20, 50],
  selectionMode = 'none',
  onSelectionChange,
  onRowClick,
  toolbarActions,
  gridOptions,
  className,
}: DataGridProps<TData>) {
  const gridHostRef = useRef<HTMLDivElement | null>(null);
  const gridApiRef = useRef<GridApi<TData> | null>(null);
  const [quickFilterText, setQuickFilterText] = useState('');
  const [selectedCount, setSelectedCount] = useState(0);
  const [compact, setCompact] = useState(false);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
  });
  const [paletteKey, setPaletteKey] = useState<ColorPaletteKey>(() => {
    if (typeof document === 'undefined') return 'OceanSlate';
    return getColorPaletteMeta(document.documentElement.getAttribute('data-color-palette')).key;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const resolveThemeMode = (): 'light' | 'dark' => {
      const scopedAttr = gridHostRef.current
        ?.closest('[data-bs-theme]')
        ?.getAttribute('data-bs-theme');
      const rootAttr =
        scopedAttr ??
        document.body?.getAttribute('data-bs-theme') ??
        document.documentElement.getAttribute('data-bs-theme');
      return rootAttr === 'dark' ? 'dark' : 'light';
    };

    const syncAppearance = () => {
      setThemeMode(resolveThemeMode());
      setPaletteKey(
        getColorPaletteMeta(document.documentElement.getAttribute('data-color-palette')).key
      );
    };

    syncAppearance();

    const targets = new Set<Element>([document.documentElement]);
    if (document.body) targets.add(document.body);
    const scopedHost = gridHostRef.current?.closest('[data-bs-theme]');
    if (scopedHost) targets.add(scopedHost);

    const observer = new MutationObserver(syncAppearance);
    targets.forEach((target) => {
      observer.observe(target, {
        attributes: true,
        attributeFilter: ['data-bs-theme', 'data-color-palette'],
      });
    });

    return () => observer.disconnect();
  }, []);

  const gridTheme = useMemo(() => buildGridTheme(paletteKey), [paletteKey]);

  const mergedDefaultColDef = useMemo<ColDef<TData>>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      flex: 1,
      minWidth: 120,
      ...defaultColDef,
    }),
    [defaultColDef]
  );

  const rowSelection = useMemo<RowSelectionOptions<TData> | undefined>(() => {
    if (selectionMode === 'single') return { mode: 'singleRow' };
    if (selectionMode === 'multiple') return { mode: 'multiRow', checkboxes: true, headerCheckbox: true };
    return undefined;
  }, [selectionMode]);

  const handleGridReady = useCallback(
    (event: GridReadyEvent<TData>) => {
      gridApiRef.current = event.api;
      gridOptions?.onGridReady?.(event);
    },
    [gridOptions]
  );

  const handleSelectionChanged = useCallback(
    (event: SelectionChangedEvent<TData>) => {
      const selected = event.api.getSelectedRows();
      setSelectedCount(selected.length);
      onSelectionChange?.(selected);
      gridOptions?.onSelectionChanged?.(event);
    },
    [onSelectionChange, gridOptions]
  );

  const handleRowClicked = useCallback(
    (event: RowClickedEvent<TData>) => {
      if (event.data) {
        onRowClick?.(event.data);
      }
      gridOptions?.onRowClicked?.(event);
    },
    [onRowClick, gridOptions]
  );

  const handleExportCsv = () => {
    gridApiRef.current?.exportDataAsCsv({ fileName: exportFileName });
  };

  return (
    <div className={cn('d-flex flex-column gap-3', className)}>
      {(title || subtitle || searchable || exportable || densityToggle || toolbarActions) && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              {title && <h5 className="fw-bold mb-0">{title}</h5>}
              <Badge variant="subtle" tone="secondary" pill>
                {rowData.length} rows
              </Badge>
              {selectedCount > 0 && (
                <Badge variant="subtle" tone="primary" pill>
                  {selectedCount} selected
                </Badge>
              )}
            </div>
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            {searchable && (
              <div className="form-control form-control-sm form-adorn ocean-search-input">
                <span className="form-adorn-icon" aria-hidden="true">
                  <Search size={14} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <input
                  type="search"
                  className="form-ghost"
                  value={quickFilterText}
                  onChange={(e) => setQuickFilterText(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
              </div>
            )}

            {densityToggle && (
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                onClick={() => setCompact((c) => !c)}
              >
                {compact ? 'Comfortable' : 'Compact'}
              </Button>
            )}

            {exportable && (
              <Button size="sm" variant="subtle" tone="primary" onClick={handleExportCsv}>
                Export CSV
              </Button>
            )}

            {toolbarActions}
          </div>
        </div>
      )}

      <div
        ref={gridHostRef}
        className="ag-theme-mode"
        data-ag-theme-mode={themeMode}
        style={{
          width: '100%',
          height: typeof height === 'number' ? `${height}px` : height,
        }}
      >
        <AgGridReact<TData>
          theme={gridTheme}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={mergedDefaultColDef}
          quickFilterText={quickFilterText}
          pagination={pagination}
          paginationPageSize={paginationPageSize}
          paginationPageSizeSelector={paginationPageSizeSelector}
          rowSelection={rowSelection}
          rowHeight={compact ? 34 : 44}
          headerHeight={compact ? 36 : 44}
          animateRows
          {...gridOptions}
          onGridReady={handleGridReady}
          onSelectionChanged={handleSelectionChanged}
          onRowClicked={handleRowClicked}
        />
      </div>
    </div>
  );
}
