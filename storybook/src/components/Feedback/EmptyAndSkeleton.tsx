import React from 'react';
import { FolderOpen } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface SkeletonProps {
  /** Width CSS value (e.g. '100%', '12rem') */
  width?: string;
  /** Height preset */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Circular shape (for avatars) */
  circle?: boolean;
  /** Animation style */
  animation?: 'glow' | 'wave';
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  size = 'md',
  circle = false,
  animation = 'glow',
  className,
}) => {
  return (
    <span className={cn(animation === 'wave' ? 'placeholder-wave' : 'placeholder-glow', 'd-inline-block', className)} style={{ width }}>
      <span
        className={cn(
          'placeholder w-100',
          size !== 'md' && `placeholder-${size}`,
          circle && 'rounded-circle'
        )}
        style={circle ? { aspectRatio: '1', height: width } : undefined}
        aria-hidden="true"
      />
    </span>
  );
};

export interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 4,
  className,
}) => {
  return (
    <div className={cn('table-card p-3 d-flex flex-column gap-3', className)} aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="d-flex align-items-center gap-3">
          <Skeleton width="2.25rem" circle />
          <div className="flex-grow-1 d-grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, cIdx) => (
              <Skeleton key={cIdx} size="sm" width={cIdx === 0 ? '85%' : '65%'} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export interface EmptyStateProps {
  /** Leading icon rendered in a subtle tinted badge */
  icon?: React.ReactNode;
  /** Empty state heading */
  title: React.ReactNode;
  /** Explanatory description */
  description?: React.ReactNode;
  /** Primary & secondary action nodes */
  actions?: React.ReactNode;
  /** Theme tone for icon surface */
  tone?: ThemeTone;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actions,
  tone = 'primary',
  className,
}) => {
  return (
    <div
      className={cn(
        'card text-center py-5 px-4 d-flex flex-column align-items-center justify-content-center',
        className
      )}
    >
      <div
        className={cn(`theme-${tone}`, 'd-inline-flex align-items-center justify-content-center rounded-circle mb-3')}
        style={{
          width: '3.5rem',
          height: '3.5rem',
          backgroundColor: 'var(--theme-bg-subtle)',
          color: 'var(--theme-fg)',
        }}
        aria-hidden="true"
      >
        {icon ?? <FolderOpen size={24} strokeWidth={1.6} aria-hidden="true" />}
      </div>
      <h5 className="fw-bold mb-1">{title}</h5>
      {description && (
        <p className="small mb-3" style={{ color: 'var(--fg-2)', maxWidth: '28rem' }}>
          {description}
        </p>
      )}
      {actions && <div className="d-flex flex-wrap justify-content-center gap-2">{actions}</div>}
    </div>
  );
};
