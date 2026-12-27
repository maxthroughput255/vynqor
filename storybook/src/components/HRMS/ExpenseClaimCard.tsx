import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import type { ThemeTone } from '../../tokens/tokens';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export type ExpenseClaimStatus = 'Pending' | 'Approved' | 'Rejected' | 'Reimbursed';

export interface ExpenseClaimCardProps {
  title: string;
  category: string;
  amount: number;
  currency?: string;
  expenseDate: string;
  merchant?: string | null;
  notes?: string | null;
  employeeName: string;
  employeeMeta: string;
  status: ExpenseClaimStatus;
  hasReceipt?: boolean;
  receiptFileName?: string | null;
  decisionNote?: string | null;
  onPreviewReceipt?: () => void;
  onApprove?: () => void;
  onReject?: (note?: string) => void;
  className?: string;
}

function statusMeta(status: ExpenseClaimStatus): { label: string; tone: ThemeTone } {
  switch (status) {
    case 'Approved':
      return { label: 'Approved · Queued for Payroll', tone: 'primary' };
    case 'Reimbursed':
      return { label: 'Reimbursed', tone: 'success' };
    case 'Rejected':
      return { label: 'Declined', tone: 'danger' };
    default:
      return { label: 'Pending Review', tone: 'info' };
  }
}

export const ExpenseClaimCard: React.FC<ExpenseClaimCardProps> = ({
  title,
  category,
  amount,
  currency = 'USD',
  expenseDate,
  merchant,
  notes,
  employeeName,
  employeeMeta,
  status,
  hasReceipt = false,
  receiptFileName,
  decisionNote,
  onPreviewReceipt,
  onApprove,
  onReject,
  className,
}) => {
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');

  const initials = employeeName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sMeta = statusMeta(status);

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column justify-content-between gap-3">
        <div className="d-flex flex-column gap-2">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2 min-w-0">
              <Avatar size="sm" initials={initials || 'E'} tone="primary" />
              <div className="min-w-0">
                <div className="fw-semibold small text-truncate">{employeeName}</div>
                <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                  {employeeMeta}
                </div>
              </div>
            </div>
            <Badge variant="subtle" tone={sMeta.tone} pill dot>
              {sMeta.label}
            </Badge>
          </div>

          <div
            className="p-2 px-3 rounded-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
            style={{
              backgroundColor: 'var(--bg-2)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="min-w-0">
              <div className="fw-bold text-truncate">{title}</div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {category}
                {merchant ? ` · ${merchant}` : ''} · {expenseDate}
              </div>
            </div>
            <div className="fw-extrabold fs-5" style={{ color: 'var(--fg-1)' }}>
              {currency === 'USD' ? '$' : `${currency} `}
              {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          {notes && (
            <div className="small" style={{ color: 'var(--fg-2)' }}>
              {notes}
            </div>
          )}

          {decisionNote && status === 'Rejected' && (
            <div className="small fw-medium" style={{ color: 'var(--danger-fg)' }}>
              Note: {decisionNote}
            </div>
          )}
        </div>

        <div className="d-flex flex-column gap-2">
          {rejecting && onReject && (
            <div className="d-flex gap-2">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Reason for declining expense claim..."
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
              />
              <Button
                size="xs"
                tone="danger"
                onClick={() => {
                  onReject(rejectNote.trim() || undefined);
                  setRejecting(false);
                  setRejectNote('');
                }}
              >
                Confirm
              </Button>
              <Button size="xs" variant="subtle" tone="secondary" onClick={() => setRejecting(false)}>
                Cancel
              </Button>
            </div>
          )}

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-1">
            <div>
              {hasReceipt && onPreviewReceipt ? (
                <Button size="xs" variant="outline" tone="primary" onClick={onPreviewReceipt}>
                  Receipt{receiptFileName ? ` (${receiptFileName})` : ''}
                </Button>
              ) : (
                <span className="small" style={{ color: 'var(--fg-3)' }}>
                  No receipt attached
                </span>
              )}
            </div>

            {status === 'Pending' && !rejecting && (onApprove || onReject) && (
              <div className="d-flex align-items-center gap-2">
                {onReject && (
                  <Button size="xs" variant="subtle" tone="danger" onClick={() => setRejecting(true)}>
                    Decline
                  </Button>
                )}
                {onApprove && (
                  <Button size="xs" tone="success" onClick={onApprove}>
                    Approve
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
