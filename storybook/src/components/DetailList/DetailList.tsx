import React from 'react';
import { cn } from '../../utils/cn';

export interface DetailListItem {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Span all columns on wide layouts */
  fullWidth?: boolean;
}

export interface DetailListProps {
  /** Key-value items to display */
  items: DetailListItem[];
  /** Number of columns on md+ screens */
  columns?: 1 | 2 | 3;
  /** Surface variant */
  variant?: 'default' | 'subtle';
  /** Optional card title */
  title?: React.ReactNode;
  className?: string;
}

export const DetailList: React.FC<DetailListProps> = ({
  items,
  columns = 2,
  variant = 'default',
  title,
  className,
}) => {
  const colClass =
    columns === 1
      ? 'col-12'
      : columns === 3
        ? 'col-12 sm:col-6 md:col-4'
        : 'col-12 sm:col-6';

  return (
    <div
      className={cn('card', variant === 'subtle' && 'card-subtle', className)}
      style={variant === 'subtle' ? { backgroundColor: 'var(--bg-1)' } : undefined}
    >
      {title && <div className="card-header fw-bold">{title}</div>}
      <div className="card-body">
        <dl className="row g-3 mb-0">
          {items.map((item, idx) => (
            <div key={idx} className={item.fullWidth ? 'col-12' : colClass}>
              <dt
                className="small fw-semibold mb-1"
                style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}
              >
                {item.label}
              </dt>
              <dd
                className="mb-0 fw-semibold small"
                style={{ color: 'var(--fg-body)', fontVariantNumeric: 'tabular-nums' }}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
