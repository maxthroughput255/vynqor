import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { getSeriesColor } from './chartTheme';

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  color?: string;
}

export interface DonutChartProps {
  /** Chart segments */
  segments: DonutSegment[];
  /** Donut or full pie */
  variant?: 'donut' | 'pie';
  /** Center KPI readout (donut only) */
  centerValue?: React.ReactNode;
  centerLabel?: React.ReactNode;
  title?: string;
  subtitle?: string;
  size?: number;
  valueFormatter?: (value: number) => string;
  className?: string;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  segments,
  variant = 'donut',
  centerValue,
  centerLabel,
  title,
  subtitle,
  size = 200,
  valueFormatter = (v) => String(v),
  className,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const total = Math.max(
    segments.reduce((acc, s) => acc + s.value, 0),
    1
  );
  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = variant === 'donut' ? 28 : size / 2 - 4;
  const radius = variant === 'donut' ? size / 2 - strokeWidth / 2 - 6 : (size / 2 - 4) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className={cn('card h-100', className)}>
      {(title || subtitle) && (
        <div className="card-header">
          {title && <div className="fw-bold">{title}</div>}
          {subtitle && (
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              {subtitle}
            </div>
          )}
        </div>
      )}

      <div className="card-body d-flex flex-column sm:flex-row align-items-center justify-content-center gap-4">
        <div className="position-relative flex-shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={title ?? 'Distribution chart'}
          >
            <g transform={`rotate(-90 ${cx} ${cy})`}>
              {segments.map((seg, idx) => {
                const fraction = seg.value / total;
                const dash = fraction * circumference;
                const gap = circumference - dash;
                const offset = -accumulated * circumference;
                accumulated += fraction;
                const color = getSeriesColor(idx, seg.color);
                const isHovered = hoveredId === seg.id;

                return (
                  <circle
                    key={seg.id}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth={isHovered && variant === 'donut' ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={`${dash} ${gap}`}
                    strokeDashoffset={offset}
                    opacity={hoveredId && !isHovered ? 0.55 : 1}
                    style={{
                      cursor: 'pointer',
                      transition: 'opacity 150ms ease, stroke-width 150ms ease',
                    }}
                    onMouseEnter={() => setHoveredId(seg.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                );
              })}
            </g>
          </svg>

          {variant === 'donut' && (centerValue !== undefined || centerLabel) && (
            <div
              className="position-absolute top-50 start-50 translate-middle text-center"
              style={{ pointerEvents: 'none' }}
            >
              {centerValue !== undefined && (
                <div className="fw-extrabold" style={{ fontSize: '1.35rem', lineHeight: 1.15 }}>
                  {centerValue}
                </div>
              )}
              {centerLabel && (
                <div className="small" style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}>
                  {centerLabel}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="d-flex flex-column gap-2 flex-grow-1 w-100" style={{ minWidth: '10rem' }}>
          {segments.map((seg, idx) => {
            const pct = Math.round((seg.value / total) * 100);
            const color = getSeriesColor(idx, seg.color);
            const isHovered = hoveredId === seg.id;

            return (
              <div
                key={seg.id}
                className="d-flex align-items-center justify-content-between gap-2 px-2 py-1 rounded-2 small"
                style={{
                  cursor: 'pointer',
                  backgroundColor: isHovered ? 'var(--bg-1)' : 'transparent',
                }}
                onMouseEnter={() => setHoveredId(seg.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <span className="d-inline-flex align-items-center gap-2">
                  <span
                    className="rounded-1 flex-shrink-0"
                    style={{ width: '0.7rem', height: '0.7rem', backgroundColor: color }}
                  />
                  <span className="fw-medium">{seg.label}</span>
                </span>
                <span className="fw-bold">
                  {valueFormatter(seg.value)}{' '}
                  <span className="fw-normal" style={{ color: 'var(--fg-3)' }}>
                    ({pct}%)
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
