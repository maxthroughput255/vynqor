import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface ProgressProps {
  /** Progress value between 0 and max */
  value: number;
  /** Maximum value (defaults to 100) */
  max?: number;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Displays percentage label inside the bar */
  showLabel?: boolean;
  /** Applies diagonal stripe texture */
  striped?: boolean;
  /** Animates striped progress bar */
  animated?: boolean;
  /** Custom bar height (e.g. '0.5rem' or '1.25rem') */
  height?: string;
  /** Accessible label */
  ariaLabel?: string;
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  tone = 'primary',
  showLabel = false,
  striped = false,
  animated = false,
  height,
  ariaLabel = 'Progress',
  className,
}) => {
  const clamped = Math.max(0, Math.min(value, max));
  const percent = Math.round((clamped / max) * 100);

  return (
    <div
      className={cn('progress', className)}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={max}
      style={height ? { ['--progress-height' as string]: height } : undefined}
    >
      <div
        className={cn(
          'progress-bar',
          `theme-${tone}`,
          striped && 'progress-bar-striped',
          animated && 'progress-bar-animated'
        )}
        style={{ width: `${percent}%` }}
      >
        {showLabel ? `${percent}%` : null}
      </div>
    </div>
  );
};

export interface SpinnerProps {
  /** Spinner animation style */
  variant?: 'border' | 'grow';
  /** Compact size (.spinner-sm) */
  size?: 'sm' | 'md';
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Accessible status text */
  label?: string;
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  variant = 'border',
  size = 'md',
  tone = 'primary',
  label = 'Loading...',
  className,
}) => {
  return (
    <span
      className={cn(
        variant === 'grow' ? 'spinner-grow' : 'spinner-border',
        size === 'sm' && 'spinner-sm',
        `theme-${tone}`,
        className
      )}
      style={{ color: 'var(--theme-bg)' }}
      role="status"
      aria-label={label}
    >
      <span className="visually-hidden">{label}</span>
    </span>
  );
};
