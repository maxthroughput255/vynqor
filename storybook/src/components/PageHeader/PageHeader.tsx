import React from 'react';
import { cn } from '../../utils/cn';
import { Breadcrumb, type BreadcrumbItem } from '../Navigation/Navigation';

export interface PageHeaderProps {
  /** Short module or section label above the title */
  eyebrow?: string;
  /** Primary page heading rendered consistently across screens */
  title: string;
  /** Concise business description under the heading */
  subtitle?: string;
  /** Optional breadcrumb trail rendered above the title */
  breadcrumb?: BreadcrumbItem[];
  /** Callback when a breadcrumb link is clicked */
  onNavigateBreadcrumb?: (href: string, item: BreadcrumbItem) => void;
  /** Right-aligned primary/secondary actions */
  actions?: React.ReactNode;
  /** Renders as a full-width header band with surface background and bottom divider */
  flush?: boolean;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  breadcrumb,
  onNavigateBreadcrumb,
  actions,
  flush = true,
  className,
}) => {
  return (
    <div
      className={cn(
        'd-flex flex-wrap align-items-center justify-content-between gap-3',
        flush ? 'px-3 md:px-4 py-3' : 'pb-3',
        className
      )}
      style={
        flush
          ? {
              backgroundColor: 'var(--bg-1)',
              borderBottom: '1px solid var(--border-color)',
            }
          : {
              borderBottom: '1px solid var(--border-color)',
            }
      }
    >
      <div className="d-flex flex-column gap-1 min-w-0">
        {breadcrumb && breadcrumb.length > 0 ? (
          <Breadcrumb
            items={breadcrumb}
            onNavigate={onNavigateBreadcrumb}
            size="sm"
            className="mb-0"
          />
        ) : (
          eyebrow && (
            <span
              className="fw-bold text-uppercase"
              style={{
                fontSize: '0.6875rem',
                letterSpacing: '0.07em',
                color: 'var(--primary-500, #3282B8)',
              }}
            >
              {eyebrow}
            </span>
          )
        )}

        <h1 className="h4 fw-bold mb-0" style={{ color: 'var(--fg-body)' }}>
          {title}
        </h1>

        {subtitle && (
          <p className="small mb-0" style={{ color: 'var(--fg-3)' }}>
            {subtitle}
          </p>
        )}
      </div>

      {actions && <div className="d-flex flex-wrap align-items-center gap-2">{actions}</div>}
    </div>
  );
};
