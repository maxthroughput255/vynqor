import React from 'react';
import { Award, CheckCircle2, ClipboardList, TrendingUp } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface MeritAndPipCardProps {
  kind: 'MeritNomination' | 'PIP';
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  roleTitle: string;
  cycleOrTimelineLabel: string;
  status: string;
  summaryMetricLabel: string;
  secondaryMetricLabel?: string;
  progressPercent?: number;
  details: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

function resolveStatusTone(status: string): ThemeTone {
  switch (status) {
    case 'Applied':
    case 'Completed':
    case 'OnTrack':
      return 'success';
    case 'Calibrated':
    case 'Active':
      return 'primary';
    case 'Escalated':
      return 'danger';
    default:
      return 'warning';
  }
}

export const MeritAndPipCard: React.FC<MeritAndPipCardProps> = ({
  kind,
  employeeName,
  employeeCode,
  departmentName,
  roleTitle,
  cycleOrTimelineLabel,
  status,
  summaryMetricLabel,
  secondaryMetricLabel,
  progressPercent,
  details,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}) => {
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EM';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={employeeName} size="sm" />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {employeeCode} · {roleTitle} · {departmentName}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Badge variant="subtle" tone="info" pill>
              {kind === 'MeritNomination' ? (
                <>
                  <Award size={11} className="me-1" />
                  Merit
                </>
              ) : (
                <>
                  <ClipboardList size={11} className="me-1" />
                  PIP
                </>
              )}
            </Badge>
            <Badge variant="subtle" tone={resolveStatusTone(status)} pill>
              {status}
            </Badge>
          </div>
        </div>

        <div
          className="p-2 rounded-2 border d-flex flex-wrap align-items-center justify-content-between gap-2 small"
          style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
        >
          <div>
            <div style={{ color: 'var(--fg-3)' }}>{cycleOrTimelineLabel}</div>
            <div className="fw-semibold d-inline-flex align-items-center gap-1">
              <TrendingUp size={13} />
              {summaryMetricLabel}
            </div>
          </div>
          {secondaryMetricLabel && (
            <div className="text-end">
              <div className="fw-semibold">{secondaryMetricLabel}</div>
            </div>
          )}
        </div>

        {typeof progressPercent === 'number' && (
          <div>
            <div className="d-flex justify-content-between small mb-1" style={{ color: 'var(--fg-2)' }}>
              <span>Milestone Completion</span>
              <span>{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} tone={resolveStatusTone(status)} />
          </div>
        )}

        <div className="small" style={{ color: 'var(--fg-2)' }}>
          {details}
        </div>

        {(onPrimaryAction || onSecondaryAction) && (
          <div className="d-flex flex-wrap gap-2 mt-auto pt-1">
            {onPrimaryAction && primaryActionLabel && (
              <Button size="xs" tone="success" onClick={onPrimaryAction}>
                <CheckCircle2 size={12} className="me-1" />
                {primaryActionLabel}
              </Button>
            )}
            {onSecondaryAction && secondaryActionLabel && (
              <Button size="xs" variant="outline" tone="secondary" onClick={onSecondaryAction}>
                {secondaryActionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
