import React from 'react';
import { HeartHandshake } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface BenefitPlanCardProps {
  code: string;
  name: string;
  category: string;
  provider: string;
  description: string;
  employerMonthlyContribution: number;
  employeeMonthlyContribution: number;
  enrollmentStatus?: string | null;
  coverageTier?: string | null;
  enrolledCount?: number;
  onEnroll?: () => void;
  onWaive?: () => void;
  className?: string;
}

export const BenefitPlanCard: React.FC<BenefitPlanCardProps> = ({
  code,
  name,
  category,
  provider,
  description,
  employerMonthlyContribution,
  employeeMonthlyContribution,
  enrollmentStatus,
  coverageTier,
  enrolledCount,
  onEnroll,
  onWaive,
  className,
}) => {
  const isEnrolled = enrollmentStatus === 'Active';

  return (
    <div
      className={cn('card h-100 p-3 d-flex flex-column justify-content-between', className)}
      style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
    >
      <div>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
              style={{
                width: '2.25rem',
                height: '2.25rem',
                backgroundColor: 'var(--bg-2)',
                color: 'var(--ds-primary, #0F4C75)',
              }}
              aria-hidden="true"
            >
              <HeartHandshake size={18} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 lh-sm">
              <div className="fw-semibold text-truncate">{name}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {code} · {provider}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone="info" pill>
            {category}
          </Badge>
        </div>

        <p className="small mb-3" style={{ color: 'var(--fg-2)' }}>
          {description}
        </p>

        <div
          className="rounded-2 p-2 d-flex justify-content-between align-items-center small"
          style={{ backgroundColor: 'var(--bg-1)', border: '1px solid var(--border-color)' }}
        >
          <div>
            <div style={{ color: 'var(--fg-3)' }}>Employer Covers</div>
            <div className="fw-bold">${employerMonthlyContribution.toLocaleString()}/mo</div>
          </div>
          <div className="text-end">
            <div style={{ color: 'var(--fg-3)' }}>Employee Cost</div>
            <div className="fw-bold">${employeeMonthlyContribution.toLocaleString()}/mo</div>
          </div>
        </div>

        {(enrollmentStatus || enrolledCount !== undefined) && (
          <div className="d-flex align-items-center justify-content-between gap-2 mt-2 small">
            {enrollmentStatus ? (
              <Badge variant={isEnrolled ? 'solid' : 'subtle'} tone={isEnrolled ? 'success' : 'secondary'} pill>
                {isEnrolled ? `Enrolled · ${coverageTier ?? 'Employee'}` : enrollmentStatus}
              </Badge>
            ) : (
              <span />
            )}
            {enrolledCount !== undefined && (
              <span style={{ color: 'var(--fg-3)' }}>{enrolledCount} enrolled</span>
            )}
          </div>
        )}
      </div>

      {(onEnroll || onWaive) && (
        <div
          className="d-flex flex-wrap gap-2 pt-3 mt-3"
          style={{ borderTop: '1px solid var(--border-color-translucent)' }}
        >
          {onEnroll && (
            <Button size="sm" variant={isEnrolled ? 'outline' : 'solid'} tone="primary" onClick={onEnroll}>
              {isEnrolled ? 'Change Tier' : 'Enroll Now'}
            </Button>
          )}
          {isEnrolled && onWaive && (
            <Button size="sm" variant="subtle" tone="secondary" onClick={onWaive}>
              Waive Plan
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
