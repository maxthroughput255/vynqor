import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export type HRMSStatus =
  | 'present'
  | 'remote'
  | 'on-leave'
  | 'half-day'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'onboarding';

const statusMap: Record<HRMSStatus, { label: string; tone: ThemeTone }> = {
  present: { label: 'Present', tone: 'success' },
  remote: { label: 'Remote', tone: 'secondary' },
  'on-leave': { label: 'On Leave', tone: 'info' },
  'half-day': { label: 'Half Day', tone: 'warning' },
  pending: { label: 'Pending Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  onboarding: { label: 'Onboarding', tone: 'primary' },
};

export interface AttendanceStatusBadgeProps {
  status: HRMSStatus;
  className?: string;
}

export const AttendanceStatusBadge: React.FC<AttendanceStatusBadgeProps> = ({
  status,
  className,
}) => {
  const cfg = statusMap[status];
  return (
    <Badge variant="subtle" tone={cfg.tone} pill dot className={className}>
      {cfg.label}
    </Badge>
  );
};

export interface LeaveQuotaItem {
  id: string;
  type: string;
  used: number;
  total: number;
  tone?: ThemeTone;
}

export interface LeaveBalanceCardProps {
  /** Employee or policy heading */
  title?: string;
  /** Leave period label (e.g. "FY 2026") */
  period?: string;
  /** Leave buckets */
  quotas: LeaveQuotaItem[];
  /** Action handler to open a leave request dialog */
  onRequestLeave?: () => void;
  className?: string;
}

export const LeaveBalanceCard: React.FC<LeaveBalanceCardProps> = ({
  title = 'Leave Balances',
  period = '2026 Cycle',
  quotas,
  onRequestLeave,
  className,
}) => {
  return (
    <div className={cn('card h-100', className)}>
      <div className="card-header d-flex flex-row align-items-center justify-content-between">
        <div>
          <span className="fw-bold">{title}</span>
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {period}
          </div>
        </div>
        {onRequestLeave && (
          <Button size="sm" variant="solid" tone="primary" onClick={onRequestLeave}>
            Request Leave
          </Button>
        )}
      </div>
      <div className="card-body d-flex flex-column gap-3">
        {quotas.map((q) => {
          const remaining = Math.max(0, q.total - q.used);
          return (
            <div key={q.id} className="d-flex flex-column gap-1">
              <div className="d-flex justify-content-between align-items-baseline small">
                <span className="fw-semibold">{q.type}</span>
                <span style={{ color: 'var(--fg-2)' }}>
                  <strong>{remaining}</strong> / {q.total} days left
                </span>
              </div>
              <Progress
                value={q.used}
                max={q.total}
                tone={q.tone ?? 'primary'}
                height="0.5rem"
                ariaLabel={`${q.type} usage`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
