import React from 'react';
import { Banknote, Check, X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface SalaryLoanCardProps {
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  loanType: string;
  principalAmount: number;
  tenureMonths: number;
  monthlyEmi: number;
  remainingBalance: number;
  paidInstallments: number;
  reason: string;
  status: 'Pending' | 'Active' | 'Completed' | 'Rejected' | string;
  reviewerNotes?: string;
  onApprove?: () => void;
  onReject?: () => void;
  className?: string;
}

function getLoanTone(status: string): ThemeTone {
  switch (status) {
    case 'Active':
      return 'primary';
    case 'Completed':
      return 'success';
    case 'Rejected':
      return 'danger';
    default:
      return 'warning';
  }
}

export const SalaryLoanCard: React.FC<SalaryLoanCardProps> = ({
  employeeName,
  employeeCode,
  departmentName,
  loanType,
  principalAmount,
  tenureMonths,
  monthlyEmi,
  remainingBalance,
  paidInstallments,
  reason,
  status,
  reviewerNotes,
  onApprove,
  onReject,
  className,
}) => {
  const tone = getLoanTone(status);
  const repaidPct =
    principalAmount > 0
      ? Math.min(100, Math.round(((principalAmount - remainingBalance) / principalAmount) * 100))
      : 0;
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'LN';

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
            <span className="small fw-semibold d-inline-flex align-items-center gap-1">
              <Banknote size={14} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              {loanType}
            </span>
            <Badge variant="subtle" tone="secondary" pill>
              {tenureMonths} mo
            </Badge>
          </div>
          <div className="fw-bold mt-1">
            Principal: ${principalAmount.toLocaleString()} · EMI: ${monthlyEmi.toLocaleString()}/mo
          </div>
        </div>

        <div>
          <div className="d-flex justify-content-between small mb-1">
            <span style={{ color: 'var(--fg-2)' }}>
              Repayment Progress ({paidInstallments}/{tenureMonths} EMIs)
            </span>
            <span className="fw-semibold">${remainingBalance.toLocaleString()} left</span>
          </div>
          <Progress value={repaidPct} tone={status === 'Completed' ? 'success' : 'primary'} height="0.45rem" />
        </div>

        <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
          {reason}
        </p>

        {reviewerNotes && (
          <div className="small fst-italic" style={{ color: 'var(--fg-3)' }}>
            Note: {reviewerNotes}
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
                Approve & Start EMI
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
