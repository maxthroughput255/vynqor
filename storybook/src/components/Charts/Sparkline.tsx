import React, { useId } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface SparklineProps {
  /** Numeric series */
  data: number[];
  /** Line/area or mini-bar style */
  variant?: 'line' | 'bar';
  tone?: ThemeTone;
  width?: number;
  height?: number;
  ariaLabel?: string;
  className?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  variant = 'line',
  tone = 'primary',
  width = 120,
  height = 36,
  ariaLabel = 'Trend sparkline',
  className,
}) => {
  const gradId = useId().replace(/:/g, '');
  if (data.length === 0) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(max - min, 1);
  const pad = 3;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  if (variant === 'bar') {
    const gap = 2;
    const barW = Math.max(2, (innerW - gap * (data.length - 1)) / data.length);
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className={cn(`theme-${tone}`, className)}
        role="img"
        aria-label={ariaLabel}
      >
        {data.map((v, i) => {
          const norm = max === min ? 0.6 : (v - min) / span;
          const barH = Math.max(4, norm * innerH);
          return (
            <rect
              key={i}
              x={pad + i * (barW + gap)}
              y={height - pad - barH}
              width={barW}
              height={barH}
              rx={1.5}
              fill="var(--theme-bg)"
              opacity={i === data.length - 1 ? 1 : 0.55}
            />
          );
        })}
      </svg>
    );
  }

  const points = data
    .map((v, i) => {
      const x = data.length === 1 ? width / 2 : pad + (i / (data.length - 1)) * innerW;
      const y = pad + innerH - ((v - min) / span) * innerH;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `${pad},${height - pad} ${points} ${width - pad},${height - pad}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn(`theme-${tone}`, className)}
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--theme-bg)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--theme-bg)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {data.length > 1 && <polygon points={areaPoints} fill={`url(#${gradId})`} />}
      <polyline
        fill="none"
        stroke="var(--theme-bg)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};
