import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface RadialGaugeProps {
  /** Current value (0..max) */
  value: number;
  /** Maximum value (defaults to 100) */
  max?: number;
  /** Main label below or beside gauge */
  label: React.ReactNode;
  /** Optional subtitle inside or below readout */
  subtitle?: React.ReactNode;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** SVG diameter in px */
  size?: number;
  className?: string;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  max = 100,
  label,
  subtitle,
  tone = 'primary',
  size = 136,
  className,
}) => {
  const clamped = Math.max(0, Math.min(value, max));
  const pct = Math.round((clamped / max) * 100);
  const strokeWidth = 12;
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const dash = (pct / 100) * circumference;

  return (
    <div className={cn('d-inline-flex flex-column align-items-center text-center gap-2', `theme-${tone}`, className)}>
      <div className="position-relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${pct}% ${typeof label === 'string' ? label : ''}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bg-2)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--theme-bg)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dasharray 300ms ease' }}
          />
        </svg>
        <div className="position-absolute top-50 start-50 translate-middle">
          <div className="fw-extrabold" style={{ fontSize: '1.35rem', lineHeight: 1.1 }}>
            {pct}%
          </div>
          {subtitle && (
            <div style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>{subtitle}</div>
          )}
        </div>
      </div>
      <div className="small fw-semibold">{label}</div>
    </div>
  );
};
