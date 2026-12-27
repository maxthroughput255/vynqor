import React, { useId, useState } from 'react';
import { cn } from '../../utils/cn';
import { getSeriesColor } from './chartTheme';

export interface LineSeries {
  id: string;
  label: string;
  data: number[];
  color?: string;
}

export interface LineChartProps {
  /** X-axis labels */
  labels: string[];
  /** Line/area data series */
  series: LineSeries[];
  /** Renders translucent gradient fill under lines */
  area?: boolean;
  /** Optional target threshold line */
  targetValue?: number;
  targetLabel?: string;
  title?: string;
  subtitle?: string;
  height?: number;
  valueFormatter?: (value: number) => string;
  className?: string;
}

export const LineChart: React.FC<LineChartProps> = ({
  labels,
  series,
  area = true,
  targetValue,
  targetLabel,
  title,
  subtitle,
  height = 280,
  valueFormatter = (v) => String(v),
  className,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradPrefix = useId().replace(/:/g, '');

  const width = 620;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allVals = [...series.flatMap((s) => s.data), ...(targetValue !== undefined ? [targetValue] : [])];
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minVal = rawMin > 0 ? Math.floor(rawMin * 0.85) : 0;
  const maxVal = Math.max(Math.ceil(rawMax * 1.08), minVal + 1);
  const span = maxVal - minVal;

  const ticks = Array.from({ length: 5 }, (_, i) => minVal + (span / 4) * i);

  const getX = (idx: number) => {
    if (labels.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (labels.length - 1)) * plotW;
  };
  const getY = (val: number) => padTop + plotH - ((val - minVal) / span) * plotH;

  return (
    <div className={cn('card', className)}>
      {(title || subtitle || series.length > 0) && (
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
                  className="rounded-circle d-inline-block"
                  style={{
                    width: '0.6rem',
                    height: '0.6rem',
                    backgroundColor: getSeriesColor(sIdx, s.color),
                  }}
                />
                <span style={{ color: 'var(--fg-2)' }}>{s.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card-body">
        <div
          className="small fw-semibold mb-1"
          style={{ minHeight: '1.25rem', color: 'var(--primary-fg)' }}
        >
          {hoverIdx !== null
            ? `${labels[hoverIdx]} — ${series
                .map((s) => `${s.label}: ${valueFormatter(s.data[hoverIdx] ?? 0)}`)
                .join('  |  ')}`
            : '\u00A0'}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-100"
          style={{ height: 'auto', display: 'block', fontFamily: 'var(--body-font-family)' }}
          role="img"
          aria-label={title ?? 'Line chart'}
        >
          <defs>
            {series.map((s, sIdx) => {
              const color = getSeriesColor(sIdx, s.color);
              return (
                <linearGradient
                  key={s.id}
                  id={`${gradPrefix}-${sIdx}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.02" />
                </linearGradient>
              );
            })}
          </defs>

          {ticks.map((tick, idx) => {
            const y = getY(tick);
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

          {targetValue !== undefined && (
            <g>
              <line
                x1={padLeft}
                y1={getY(targetValue)}
                x2={width - padRight}
                y2={getY(targetValue)}
                stroke="#3282B8"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              {targetLabel && (
                <text
                  x={width - padRight}
                  y={getY(targetValue) - 6}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight={700}
                  fill="#3282B8"
                >
                  {targetLabel}
                </text>
              )}
            </g>
          )}

          {series.map((s, sIdx) => {
            const color = getSeriesColor(sIdx, s.color);
            const points = s.data.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
            const firstX = getX(0);
            const lastX = getX(s.data.length - 1);
            const baseY = padTop + plotH;
            const areaPoints = `${firstX},${baseY} ${points} ${lastX},${baseY}`;

            return (
              <g key={s.id}>
                {area && s.data.length > 1 && (
                  <polygon points={areaPoints} fill={`url(#${gradPrefix}-${sIdx})`} />
                )}
                <polyline
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
                {s.data.map((val, i) => {
                  const isActive = hoverIdx === i;
                  return (
                    <circle
                      key={i}
                      cx={getX(i)}
                      cy={getY(val)}
                      r={isActive ? 5.5 : 3.5}
                      fill={isActive ? color : 'var(--bg-body)'}
                      stroke={color}
                      strokeWidth="2"
                    />
                  );
                })}
              </g>
            );
          })}

          {hoverIdx !== null && (
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={padTop + plotH}
              stroke="var(--border-emphasized)"
              strokeDasharray="3 3"
            />
          )}

          {labels.map((label, i) => {
            const x = getX(i);
            const sliceW = plotW / Math.max(labels.length, 1);
            return (
              <g key={label}>
                <text
                  x={x}
                  y={padTop + plotH + 20}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={hoverIdx === i ? 700 : 500}
                  fill={hoverIdx === i ? 'var(--fg-body)' : 'var(--fg-3)'}
                >
                  {label}
                </text>
                <rect
                  x={x - sliceW / 2}
                  y={padTop}
                  width={sliceW}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: 'crosshair' }}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
