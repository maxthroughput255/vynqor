import React, { useState } from 'react';
import { cn } from '../../utils/cn';

export interface HeatmapRow {
  label: string;
  values: number[];
}

export interface HeatmapChartProps {
  /** Column headers (e.g. Mon..Fri or Weeks) */
  columns: string[];
  /** Rows with label and numeric values (0..maxValue) */
  rows: HeatmapRow[];
  /** Maximum scale value (defaults to 100) */
  maxValue?: number;
  title?: string;
  subtitle?: string;
  valueFormatter?: (value: number) => string;
  className?: string;
}

function getOceanHeatmapStyle(ratio: number): { backgroundColor: string; color: string } {
  if (ratio >= 0.9) return { backgroundColor: '#0F4C75', color: '#FFFFFF' };
  if (ratio >= 0.7) return { backgroundColor: '#3282B8', color: '#FFFFFF' };
  if (ratio >= 0.45) return { backgroundColor: '#7AC1ED', color: '#1B262C' };
  if (ratio > 0) return { backgroundColor: '#BBE1FA', color: '#1B262C' };
  return { backgroundColor: 'var(--bg-2)', color: 'var(--fg-3)' };
}

export const HeatmapChart: React.FC<HeatmapChartProps> = ({
  columns,
  rows,
  maxValue = 100,
  title,
  subtitle,
  valueFormatter = (v) => `${v}%`,
  className,
}) => {
  const [hovered, setHovered] = useState<{ row: string; col: string; value: number } | null>(null);

  return (
    <div className={cn('card', className)}>
      {(title || subtitle) && (
        <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            {title && <div className="fw-bold">{title}</div>}
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>
          <div className="d-flex align-items-center gap-1 small" style={{ color: 'var(--fg-3)' }}>
            <span>Low</span>
            {['#BBE1FA', '#7AC1ED', '#3282B8', '#0F4C75'].map((c) => (
              <span
                key={c}
                className="rounded-1 d-inline-block"
                style={{ width: '0.85rem', height: '0.85rem', backgroundColor: c }}
              />
            ))}
            <span>High</span>
          </div>
        </div>
      )}

      <div className="card-body">
        <div
          className="small fw-semibold mb-2"
          style={{ minHeight: '1.25rem', color: 'var(--primary-fg)' }}
        >
          {hovered ? `${hovered.row} · ${hovered.col}: ${valueFormatter(hovered.value)}` : '\u00A0'}
        </div>

        <div className="table-responsive">
          <div
            className="d-grid gap-1"
            style={{
              gridTemplateColumns: `minmax(6.5rem, auto) repeat(${columns.length}, minmax(2.5rem, 1fr))`,
              alignItems: 'center',
            }}
            role="grid"
            aria-label={title ?? 'Activity heatmap'}
          >
            <div />
            {columns.map((col) => (
              <div
                key={col}
                className="text-center small fw-bold"
                style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}
              >
                {col}
              </div>
            ))}

            {rows.map((row) => (
              <React.Fragment key={row.label}>
                <div className="small fw-semibold pe-2 text-truncate" style={{ color: 'var(--fg-2)' }}>
                  {row.label}
                </div>
                {columns.map((col, cIdx) => {
                  const val = row.values[cIdx] ?? 0;
                  const ratio = maxValue > 0 ? val / maxValue : 0;
                  const style = getOceanHeatmapStyle(ratio);
                  return (
                    <div
                      key={`${row.label}-${col}`}
                      role="gridcell"
                      tabIndex={0}
                      className="rounded-2 d-flex align-items-center justify-content-center fw-bold"
                      style={{
                        height: '2.25rem',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        ...style,
                      }}
                      onMouseEnter={() => setHovered({ row: row.label, col, value: val })}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered({ row: row.label, col, value: val })}
                    >
                      {valueFormatter(val)}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
