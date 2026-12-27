import React from 'react';
import { CalendarDays, Check, CheckCircle2, Globe2, Plane, X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface TravelRequestCardProps {
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  tripTitle: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelDays: number;
  currency: string;
  perDiemDailyRate: number;
  perDiemTotalLocal: number;
  advanceRequestedLocal: number;
  approvedAdvanceUsd: number;
  estimatedTotalUsd: number;
  projectCode?: string;
  status: 'Pending' | 'Approved' | 'Settled' | 'Rejected' | string;
  notes?: string;
  reviewerNotes?: string;
  onApprove?: () => void;
  onReject?: () => void;
  onSettle?: () => void;
  className?: string;
}

function getTravelTone(status: string): ThemeTone {
  switch (status) {
    case 'Approved':
      return 'success';
    case 'Settled':
      return 'primary';
    case 'Rejected':
      return 'danger';
    default:
      return 'warning';
  }
}

export const TravelRequestCard: React.FC<TravelRequestCardProps> = ({
  employeeName,
  employeeCode,
  departmentName,
  tripTitle,
  destination,
  startDate,
  endDate,
  travelDays,
  currency,
  perDiemDailyRate,
  perDiemTotalLocal,
  advanceRequestedLocal,
  approvedAdvanceUsd,
  estimatedTotalUsd,
  projectCode,
  status,
  notes,
  reviewerNotes,
  onApprove,
  onReject,
  onSettle,
  className,
}) => {
  const tone = getTravelTone(status);
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TR';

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
          style={{
            backgroundColor: 'var(--bg-1)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="fw-semibold d-inline-flex align-items-center gap-1">
              <Plane size={14} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              {tripTitle}
            </span>
            {projectCode && (
              <Badge variant="subtle" tone="secondary" pill>
                {projectCode}
              </Badge>
            )}
          </div>
          <div className="small mt-1 d-flex align-items-center gap-3 flex-wrap" style={{ color: 'var(--fg-2)' }}>
            <span className="d-inline-flex align-items-center gap-1">
              <Globe2 size={13} />
              {destination}
            </span>
            <span className="d-inline-flex align-items-center gap-1">
              <CalendarDays size={13} />
              {startDate} {'->'} {endDate} ({travelDays}d)
            </span>
          </div>
        </div>

        <div className="row g-2 small">
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Per Diem / Day</div>
              <div className="fw-bold">
                {currency} {perDiemDailyRate.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Per Diem Total</div>
              <div className="fw-bold">
                {currency} {perDiemTotalLocal.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="col-4">
            <div className="rounded-2 p-2 border text-center" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Total (USD)</div>
              <div className="fw-bold">${estimatedTotalUsd.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="small" style={{ color: 'var(--fg-2)' }}>
          Cash advance requested:{' '}
          <strong>
            {currency} {advanceRequestedLocal.toLocaleString()}
          </strong>
          {approvedAdvanceUsd > 0 && ` · Issued: $${approvedAdvanceUsd.toLocaleString()} USD`}
        </div>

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

        {(onApprove || onReject || onSettle) && (status === 'Pending' || status === 'Approved') && (
          <div className="d-flex align-items-center gap-2 pt-2 border-top mt-auto flex-wrap">
            {status === 'Pending' && onApprove && (
              <Button
                size="xs"
                variant="outline"
                tone="success"
                leftIcon={<Check size={13} />}
                onClick={onApprove}
              >
                Approve & Issue
              </Button>
            )}
            {status === 'Pending' && onReject && (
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
            {status === 'Approved' && onSettle && (
              <Button
                size="xs"
                variant="outline"
                tone="primary"
                leftIcon={<CheckCircle2 size={13} />}
                onClick={onSettle}
              >
                Mark Settled
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
