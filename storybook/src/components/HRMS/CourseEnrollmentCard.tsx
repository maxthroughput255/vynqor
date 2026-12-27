import React from 'react';
import { GraduationCap } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface CourseEnrollmentCardProps {
  code: string;
  title: string;
  category: string;
  durationHours: number;
  isMandatory: boolean;
  description: string;
  enrolledCount?: number;
  myStatus?: string | null;
  progressPercent?: number;
  expiresOn?: string | null;
  onEnroll?: () => void;
  onMarkComplete?: () => void;
  className?: string;
}

export const CourseEnrollmentCard: React.FC<CourseEnrollmentCardProps> = ({
  code,
  title,
  category,
  durationHours,
  isMandatory,
  description,
  enrolledCount,
  myStatus,
  progressPercent = 0,
  expiresOn,
  onEnroll,
  onMarkComplete,
  className,
}) => {
  const isCompleted = myStatus === 'Completed';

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
              <GraduationCap size={18} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 lh-sm">
              <div className="fw-semibold text-truncate">{title}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {code} · {category} · {durationHours}h
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={isMandatory ? 'warning' : 'info'} pill>
            {isMandatory ? 'Mandatory' : 'Elective'}
          </Badge>
        </div>

        <p className="small mb-3" style={{ color: 'var(--fg-2)' }}>
          {description}
        </p>

        {myStatus && (
          <div className="d-flex flex-column gap-2 mb-2">
            <div className="d-flex align-items-center justify-content-between small">
              <Badge variant={isCompleted ? 'solid' : 'subtle'} tone={isCompleted ? 'success' : 'primary'} pill>
                {myStatus}
              </Badge>
              {expiresOn && <span style={{ color: 'var(--fg-3)' }}>Valid thru {expiresOn}</span>}
            </div>
            <Progress value={isCompleted ? 100 : progressPercent} tone={isCompleted ? 'success' : 'primary'} />
          </div>
        )}

        {enrolledCount !== undefined && (
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {enrolledCount} staff enrolled
          </div>
        )}
      </div>

      {(onEnroll || onMarkComplete) && (
        <div
          className="d-flex flex-wrap gap-2 pt-3 mt-3"
          style={{ borderTop: '1px solid var(--border-color-translucent)' }}
        >
          {!myStatus && onEnroll && (
            <Button size="sm" variant="solid" tone="primary" onClick={onEnroll}>
              Enroll in Course
            </Button>
          )}
          {myStatus && !isCompleted && onMarkComplete && (
            <Button size="sm" variant="outline" tone="success" onClick={onMarkComplete}>
              Mark Completed
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
