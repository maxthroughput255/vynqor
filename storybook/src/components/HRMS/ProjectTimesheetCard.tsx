import React from 'react';
import { Check, Clock, DollarSign, X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface ProjectTimesheetCardProps {
  employeeName: string;
  employeeCode: string;
  projectCode: string;
  projectName: string;
  roleOnProject: string;
  weekStartDate: string;
  billableHours: number;
  internalHours: number;
  hourlyRate?: number | null;
  billableAmount: number;
  status: 'Submitted' | 'Approved' | 'Rejected' | string;
  notes?: string;
  reviewerNotes?: string;
  onApprove?: () => void;
  onReject?: () => void;
  className?: string;
}

function getTimesheetTone(status: string): ThemeTone {
  switch (status) {
    case 'Approved':
      return 'success';
    case 'Rejected':
      return 'danger';
    default:
      return 'info';
  }
}

export const ProjectTimesheetCard: React.FC<ProjectTimesheetCardProps> = ({
  employeeName,
  employeeCode,
  projectCode,
  projectName,
  roleOnProject,
  weekStartDate,
  billableHours,
  internalHours,
  hourlyRate,
  billableAmount,
  status,
  notes,
  reviewerNotes,
  onApprove,
  onReject,
  className,
}) => {
  const totalHours = Number((billableHours + internalHours).toFixed(2));
  const utilizationPct = totalHours > 0 ? Math.round((billableHours / totalHours) * 100) : 0;
  const tone = getTimesheetTone(status);
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TM';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={employeeName} size="sm" />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {employeeCode} · {roleOnProject}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={tone} pill dot>
            {status}
          </Badge>
        </div>

        <div
          className="rounded-3 p-2 border"
          style={{
            backgroundColor: 'var(--bg-1)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="small fw-semibold font-monospace" style={{ color: 'var(--primary-500)' }}>
              {projectCode}
            </span>
            <span className="small" style={{ color: 'var(--fg-2)' }}>
              Week of {weekStartDate}
            </span>
          </div>
          <div className="fw-semibold mt-1">{projectName}</div>
        </div>

        <div>
          <div className="d-flex justify-content-between align-items-center small mb-1">
            <span className="d-inline-flex align-items-center gap-1" style={{ color: 'var(--fg-2)' }}>
              <Clock size={13} strokeWidth={1.85} />
              Billable Utilization ({billableHours}h / {totalHours}h total)
            </span>
            <span className="fw-semibold">{utilizationPct}%</span>
          </div>
          <Progress value={utilizationPct} tone={utilizationPct >= 75 ? 'success' : 'primary'} height="0.45rem" />
        </div>

        <div className="row g-2 small">
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Billable</div>
              <div className="fw-bold">{billableHours}h</div>
            </div>
          </div>
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Internal</div>
              <div className="fw-bold">{internalHours}h</div>
            </div>
          </div>
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Billing</div>
              <div className="fw-bold d-inline-flex align-items-center gap-1">
                <DollarSign size={12} />
                {billableAmount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {hourlyRate != null && (
          <div className="small" style={{ color: 'var(--fg-2)' }}>
            Effective bill rate: <strong>${hourlyRate.toLocaleString()}/hr</strong>
          </div>
        )}

        {notes && (
          <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
            {notes}
          </p>
        )}

        {reviewerNotes && (
          <div className="small fst-italic" style={{ color: 'var(--fg-3)' }}>
            Review note: {reviewerNotes}
          </div>
        )}

        {(onApprove || onReject) && status === 'Submitted' && (
          <div className="d-flex align-items-center gap-2 pt-2 border-top mt-auto">
            {onApprove && (
              <Button
                size="xs"
                variant="outline"
                tone="success"
                leftIcon={<Check size={13} />}
                onClick={onApprove}
              >
                Approve Hours
              </Button>
            )}
            {onReject && (
              <Button
                size="xs"
                variant="outline"
                tone="danger"
                leftIcon={<X size={13} />}
                onClick={onReject}
              >
                Return
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
