import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { getSeriesColor } from './chartTheme';

export interface BarSeries {
  id: string;
  label: string;
  data: number[];
  color?: string;
}

export interface BarChartProps {
  /** Category labels along axis */
  categories: string[];
  /** One or more data series */
  series: BarSeries[];
  /** Chart orientation */
  orientation?: 'vertical' | 'horizontal';
  /** Stack series instead of grouping side-by-side */
  stacked?: boolean;
  /** Optional chart title */
  title?: string;
  /** Optional subtitle */
  subtitle?: string;
  /** Chart SVG height in px */
  height?: number;
  /** Value formatter for axis and tooltips */
  valueFormatter?: (value: number) => string;
  className?: string;
}

export const BarChart: React.FC<BarChartProps> = ({
  categories,
  series,
  orientation = 'vertical',
  stacked = false,
  title,
  subtitle,
  height = 280,
  valueFormatter = (v) => String(v),
  className,
}) => {
  const [hovered, setHovered] = useState<{ catIdx: number; seriesIdx: number } | null>(null);

  const width = 620;
  const padLeft = orientation === 'horizontal' ? 110 : 48;
  const padRight = 20;
  const padTop = 18;
  const padBottom = orientation === 'horizontal' ? 32 : 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = (() => {
    if (stacked) {
      let max = 0;
      for (let i = 0; i < categories.length; i++) {
        const sum = series.reduce((acc, s) => acc + (s.data[i] ?? 0), 0);
        if (sum > max) max = sum;
      }
      return Math.max(max, 1);
    }
    const flat = series.flatMap((s) => s.data);
    return Math.max(...flat, 1);
  })();

  const niceMax = Math.ceil(maxVal * 1.1);
  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (niceMax / tickCount) * i);

  const hoveredLabel = hovered
    ? `${categories[hovered.catIdx]} · ${series[hovered.seriesIdx].label}: ${valueFormatter(
        series[hovered.seriesIdx].data[hovered.catIdx] ?? 0
      )}`
    : null;

  return (
    <div className={cn('card', className)}>
      {(title || subtitle || series.length > 1) && (
        <div className="card-header d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
          <div>
            {title && <div className="fw-bold">{title}</div>}
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3 small">
            {series.map((s, sIdx) => (
              <span key={s.id} className="d-inline-flex align-items-center gap-1">
                <span
                  className="rounded-1 d-inline-block"
                  style={{
                    width: '0.65rem',
                    height: '0.65rem',
                    backgroundColor: getSeriesColor(sIdx, s.color),
                  }}
                />
                <span style={{ color: 'var(--fg-2)' }}>{s.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card-body position-relative">
        <div
          className="small fw-semibold mb-1"
          style={{ minHeight: '1.25rem', color: 'var(--primary-fg)' }}
        >
          {hoveredLabel ?? '\u00A0'}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-100"
          style={{ height: 'auto', display: 'block', fontFamily: 'var(--body-font-family)' }}
          role="img"
          aria-label={title ?? 'Bar chart'}
        >
          {orientation === 'vertical' ? (
            <>
              {ticks.map((tick, idx) => {
                const y = padTop + plotH - (tick / niceMax) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="var(--border-color)"
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="var(--fg-3)"
                    >
                      {valueFormatter(Math.round(tick))}
                    </text>
                  </g>
                );
              })}

              {categories.map((cat, cIdx) => {
                const groupW = plotW / Math.max(categories.length, 1);
                const groupX = padLeft + cIdx * groupW;
                let stackY = padTop + plotH;

                return (
                  <g key={cat}>
                    {series.map((s, sIdx) => {
                      const val = s.data[cIdx] ?? 0;
                      const barH = (val / niceMax) * plotH;
                      const color = getSeriesColor(sIdx, s.color);
                      const isHovered = hovered?.catIdx === cIdx && hovered?.seriesIdx === sIdx;

                      if (stacked) {
                        const barW = Math.min(groupW * 0.56, 44);
                        const x = groupX + (groupW - barW) / 2;
                        stackY -= barH;
                        const y = stackY;
                        return (
                          <rect
                            key={s.id}
                            x={x}
                            y={y}
                            width={barW}
                            height={Math.max(barH, 0)}
                            rx={sIdx === series.length - 1 ? 4 : 0}
                            fill={color}
                            opacity={hovered && !isHovered ? 0.65 : 1}
                            style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                            onMouseEnter={() => setHovered({ catIdx: cIdx, seriesIdx: sIdx })}
                            onMouseLeave={() => setHovered(null)}
                          />
                        );
                      }

                      const innerGap = 4;
                      const maxGroupBarW = Math.min(groupW * 0.72, 56);
                      const barW = Math.max(
                        6,
                        (maxGroupBarW - innerGap * (series.length - 1)) / series.length
                      );
                      const startX = groupX + (groupW - (barW * series.length + innerGap * (series.length - 1))) / 2;
                      const x = startX + sIdx * (barW + innerGap);
                      const y = padTop + plotH - barH;

                      return (
                        <rect
                          key={s.id}
                          x={x}
                          y={y}
                          width={barW}
                          height={Math.max(barH, 0)}
                          rx={4}
                          fill={color}
                          opacity={hovered && !isHovered ? 0.65 : 1}
                          style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                          onMouseEnter={() => setHovered({ catIdx: cIdx, seriesIdx: sIdx })}
                          onMouseLeave={() => setHovered(null)}
                        />
                      );
                    })}

                    <text
                      x={groupX + groupW / 2}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={600}
                      fill="var(--fg-2)"
                    >
                      {cat}
                    </text>
                  </g>
                );
              })}
            </>
          ) : (
            <>
              {ticks.map((tick, idx) => {
                const x = padLeft + (tick / niceMax) * plotW;
                return (
                  <g key={idx}>
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + plotH}
                      stroke="var(--border-color)"
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={x}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      fontSize="11"
                      fill="var(--fg-3)"
                    >
                      {valueFormatter(Math.round(tick))}
                    </text>
                  </g>
                );
              })}

              {categories.map((cat, cIdx) => {
                const rowH = plotH / Math.max(categories.length, 1);
                const rowY = padTop + cIdx * rowH;
                let stackX = padLeft;

                return (
                  <g key={cat}>
                    <text
                      x={padLeft - 10}
                      y={rowY + rowH / 2 + 4}
                      textAnchor="end"
                      fontSize="11"
                      fontWeight={600}
                      fill="var(--fg-2)"
                    >
                      {cat}
                    </text>
                    {series.map((s, sIdx) => {
                      const val = s.data[cIdx] ?? 0;
                      const barW = (val / niceMax) * plotW;
                      const color = getSeriesColor(sIdx, s.color);
                      const isHovered = hovered?.catIdx === cIdx && hovered?.seriesIdx === sIdx;

                      if (stacked) {
                        const barH = Math.min(rowH * 0.56, 26);
                        const y = rowY + (rowH - barH) / 2;
                        const x = stackX;
                        stackX += barW;
                        return (
                          <rect
                            key={s.id}
                            x={x}
                            y={y}
                            width={Math.max(barW, 0)}
                            height={barH}
                            rx={sIdx === series.length - 1 ? 4 : 0}
                            fill={color}
                            opacity={hovered && !isHovered ? 0.65 : 1}
                            style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                            onMouseEnter={() => setHovered({ catIdx: cIdx, seriesIdx: sIdx })}
                            onMouseLeave={() => setHovered(null)}
                          />
                        );
                      }

                      const innerGap = 3;
                      const maxGroupH = Math.min(rowH * 0.72, 32);
                      const barH = Math.max(
                        6,
                        (maxGroupH - innerGap * (series.length - 1)) / series.length
                      );
                      const startY = rowY + (rowH - (barH * series.length + innerGap * (series.length - 1))) / 2;
                      const y = startY + sIdx * (barH + innerGap);

                      return (
                        <rect
                          key={s.id}
                          x={padLeft}
                          y={y}
                          width={Math.max(barW, 0)}
                          height={barH}
                          rx={4}
                          fill={color}
                          opacity={hovered && !isHovered ? 0.65 : 1}
                          style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                          onMouseEnter={() => setHovered({ catIdx: cIdx, seriesIdx: sIdx })}
                          onMouseLeave={() => setHovered(null)}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>
    </div>
  );
};
