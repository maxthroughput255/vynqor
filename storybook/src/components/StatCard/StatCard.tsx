import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface StatCardProps {
  /** Metric label (e.g. "Total Employees") */
  label: string;
  /** Primary metric value (e.g. "1,248") */
  value: React.ReactNode;
  /** Trend badge text (e.g. "+4.2%") */
  delta?: string;
  /** Trend direction determines badge tone */
  deltaDirection?: 'up' | 'down' | 'neutral';
  /** Secondary helper text (e.g. "vs last month") */
  helperText?: React.ReactNode;
  /** Optional icon inside subtle tinted badge */
  icon?: React.ReactNode;
  /** Semantic tone for icon container & accent */
  tone?: ThemeTone;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  delta,
  deltaDirection = 'neutral',
  helperText,
  icon,
  tone = 'primary',
  className,
}) => {
  const deltaTone: ThemeTone =
    deltaDirection === 'up'
      ? 'success'
      : deltaDirection === 'down'
        ? 'danger'
        : 'secondary';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column justify-content-between gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <span className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
            {label}
          </span>
          {icon && (
            <span
              className={cn(`theme-${tone}`, 'd-inline-flex align-items-center justify-content-center rounded-3')}
              style={{
                width: '2.25rem',
                height: '2.25rem',
                backgroundColor: 'var(--theme-bg-subtle)',
                color: 'var(--theme-fg)',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
        </div>

        <div className="d-flex align-items-baseline justify-content-between gap-2 flex-wrap">
          <div className="fw-extrabold" style={{ fontSize: '1.75rem', lineHeight: 1.15 }}>
            {value}
          </div>
          {delta && (
            <Badge variant="subtle" tone={deltaTone} pill>
              {delta}
            </Badge>
          )}
        </div>

        {helperText && (
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {helperText}
          </div>
        )}
      </div>
    </div>
  );
};
