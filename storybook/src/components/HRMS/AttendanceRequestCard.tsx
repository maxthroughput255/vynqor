import React from 'react';
import { Award, CalendarClock, Check, MapPin, ShieldCheck, X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface AttendanceRequestCardProps {
  kind: 'Regularization' | 'CompOff';
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  workDate: string;
  requestLabel: string;
  timeWindowOrHours: string;
  locationLabel?: string;
  geoVerified?: boolean;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  reviewerNotes?: string;
  onApprove?: () => void;
  onReject?: () => void;
  className?: string;
}

function getTone(status: string): ThemeTone {
  switch (status) {
    case 'Approved':
      return 'success';
    case 'Rejected':
      return 'danger';
    default:
      return 'warning';
  }
}

export const AttendanceRequestCard: React.FC<AttendanceRequestCardProps> = ({
  kind,
  employeeName,
  employeeCode,
  departmentName,
  workDate,
  requestLabel,
  timeWindowOrHours,
  locationLabel,
  geoVerified,
  reason,
  status,
  reviewerNotes,
  onApprove,
  onReject,
  className,
}) => {
  const tone = getTone(status);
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
                {employeeCode} · {departmentName}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={tone} pill dot>
            {status}
          </Badge>
        </div>

        <div
          className="rounded-3 p-2 border"
          style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
        >
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="fw-semibold d-inline-flex align-items-center gap-1 small">
              {kind === 'CompOff' ? (
                <Award size={14} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              ) : (
                <CalendarClock size={14} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              )}
              {requestLabel}
            </span>
            <Badge variant="subtle" tone="primary" pill>
              {workDate}
            </Badge>
          </div>
          <div className="fw-semibold mt-1">{timeWindowOrHours}</div>
        </div>

        {(locationLabel || geoVerified != null) && (
          <div className="d-flex align-items-center gap-2 flex-wrap small" style={{ color: 'var(--fg-2)' }}>
            {locationLabel && (
              <span className="d-inline-flex align-items-center gap-1">
                <MapPin size={13} />
                {locationLabel}
              </span>
            )}
            {geoVerified && (
              <Badge variant="subtle" tone="success" pill>
                <ShieldCheck size={11} className="me-1" />
                Verified Check-In
              </Badge>
            )}
          </div>
        )}

        <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
          {reason}
        </p>

        {reviewerNotes && (
          <div className="small fst-italic" style={{ color: 'var(--fg-3)' }}>
            Review note: {reviewerNotes}
          </div>
        )}

        {(onApprove || onReject) && status === 'Pending' && (
          <div className="d-flex align-items-center gap-2 pt-2 border-top mt-auto">
            {onApprove && (
              <Button
                size="xs"
                variant="outline"
                tone="success"
                leftIcon={<Check size={13} />}
                onClick={onApprove}
              >
                {kind === 'CompOff' ? 'Approve Credit' : 'Approve Correction'}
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
                Decline
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
