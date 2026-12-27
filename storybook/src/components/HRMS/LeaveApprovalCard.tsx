import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { AttendanceStatusBadge, type HRMSStatus } from './HRMSWidgets';

export interface LeaveApprovalCardProps {
  /** Employee full name */
  employeeName: string;
  /** Job title & department */
  employeeMeta: string;
  /** Avatar URL or fallback initials */
  avatarSrc?: string;
  initials?: string;
  /** Leave category (e.g. "Annual Paid Leave") */
  leaveType: string;
  /** Formatted date span (e.g. "Dec 28 – Dec 30, 2026") */
  dateRange: string;
  /** Total days requested */
  daysCount: number;
  /** Remaining leave balance after approval */
  remainingBalance?: string;
  /** Employee note or handover plan */
  reason?: string;
  /** Optional overlap warning (e.g. "2 teammates in Design are also off") */
  overlapWarning?: string;
  /** Current request status */
  status?: Extract<HRMSStatus, 'pending' | 'approved' | 'rejected'>;
  /** Decision callbacks */
  onApprove?: () => void;
  onReject?: (note?: string) => void;
  className?: string;
}

export const LeaveApprovalCard: React.FC<LeaveApprovalCardProps> = ({
  employeeName,
  employeeMeta,
  avatarSrc,
  initials,
  leaveType,
  dateRange,
  daysCount,
  remainingBalance,
  reason,
  overlapWarning,
  status = 'pending',
  onApprove,
  onReject,
  className,
}) => {
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');

  const computedInitials =
    initials ??
    employeeName
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <div className={cn('card', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-3">
            <Avatar src={avatarSrc} initials={computedInitials} alt={employeeName} tone="primary" />
            <div>
              <div className="fw-bold">{employeeName}</div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {employeeMeta}
              </div>
            </div>
          </div>
          <AttendanceStatusBadge status={status} />
        </div>

        <div
          className="p-3 rounded-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
          style={{ backgroundColor: 'var(--bg-1)', border: '1px solid var(--border-subtle)' }}
        >
          <div>
            <div className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
              {leaveType}
            </div>
            <div className="fw-bold">{dateRange}</div>
          </div>
          <div className="text-end">
            <Badge variant="subtle" tone="primary" pill>
              {daysCount} {daysCount === 1 ? 'day' : 'days'}
            </Badge>
            {remainingBalance && (
              <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                Balance: {remainingBalance}
              </div>
            )}
          </div>
        </div>

        {reason && (
          <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
            <strong className="fw-semibold">Handover note:</strong> {reason}
          </p>
        )}

        {overlapWarning && (
          <div className="alert theme-warning py-2 px-3 mb-0 small" role="note">
            <strong>Team overlap:</strong> {overlapWarning}
          </div>
        )}

        {status === 'pending' && (onApprove || onReject) && (
          <>
            {rejecting ? (
              <div className="d-flex flex-column gap-2 pt-1">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Optional reason for declining..."
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  aria-label="Rejection reason"
                />
                <div className="d-flex justify-content-end gap-2">
                  <Button size="sm" variant="text" tone="secondary" onClick={() => setRejecting(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="solid"
                    tone="danger"
                    onClick={() => {
                      onReject?.(rejectNote || undefined);
                      setRejecting(false);
                    }}
                  >
                    Confirm Decline
                  </Button>
                </div>
              </div>
            ) : (
              <div className="d-flex justify-content-end gap-2 pt-1">
                {onReject && (
                  <Button size="sm" variant="outline" tone="danger" onClick={() => setRejecting(true)}>
                    Decline
                  </Button>
                )}
                {onApprove && (
                  <Button size="sm" variant="solid" tone="primary" onClick={onApprove}>
                    Approve Leave
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
