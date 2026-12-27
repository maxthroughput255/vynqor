import React from 'react';
import { FileCheck2, Receipt, Shield, X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface TaxDeclarationCardProps {
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  fiscalYear: number;
  taxRegime: string;
  section80CAmount: number;
  hraRentAnnual: number;
  medicalInsuranceAmount: number;
  npsAndOtherAmount: number;
  totalDeclaredExemption: number;
  proofReference?: string;
  status: 'Submitted' | 'Verified' | 'Rejected' | string;
  reviewerNotes?: string;
  onVerify?: () => void;
  onReject?: () => void;
  className?: string;
}

function getTaxStatusTone(status: string): ThemeTone {
  switch (status) {
    case 'Verified':
      return 'success';
    case 'Rejected':
      return 'danger';
    default:
      return 'info';
  }
}

export const TaxDeclarationCard: React.FC<TaxDeclarationCardProps> = ({
  employeeName,
  employeeCode,
  departmentName,
  fiscalYear,
  taxRegime,
  section80CAmount,
  hraRentAnnual,
  medicalInsuranceAmount,
  npsAndOtherAmount,
  totalDeclaredExemption,
  proofReference,
  status,
  reviewerNotes,
  onVerify,
  onReject,
  className,
}) => {
  const tone = getTaxStatusTone(status);
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TX';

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
              <Shield size={14} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              FY {fiscalYear} · {taxRegime}
            </span>
          </div>
          <div className="fw-bold mt-1">
            Total Exemption: ${totalDeclaredExemption.toLocaleString()}
          </div>
        </div>

        <div className="row g-2 small">
          <div className="col-6">
            <div className="rounded-2 p-2 border" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Retirement / 80C</div>
              <div className="fw-semibold">${section80CAmount.toLocaleString()}</div>
            </div>
          </div>
          <div className="col-6">
            <div className="rounded-2 p-2 border" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Housing / HRA</div>
              <div className="fw-semibold">${hraRentAnnual.toLocaleString()}</div>
            </div>
          </div>
          <div className="col-6">
            <div className="rounded-2 p-2 border" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Medical / HSA</div>
              <div className="fw-semibold">${medicalInsuranceAmount.toLocaleString()}</div>
            </div>
          </div>
          <div className="col-6">
            <div className="rounded-2 p-2 border" style={{ borderColor: 'var(--border-color)' }}>
              <div style={{ color: 'var(--fg-3)' }}>Pension / Other</div>
              <div className="fw-semibold">${npsAndOtherAmount.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {proofReference && (
          <div className="small d-inline-flex align-items-center gap-1" style={{ color: 'var(--fg-2)' }}>
            <Receipt size={13} />
            <span>Proof ref: {proofReference}</span>
          </div>
        )}

        {reviewerNotes && (
          <div className="small fst-italic" style={{ color: 'var(--fg-3)' }}>
            Finance note: {reviewerNotes}
          </div>
        )}

        {(onVerify || onReject) && status === 'Submitted' && (
          <div className="d-flex align-items-center gap-2 pt-2 border-top mt-auto">
            {onVerify && (
              <Button
                size="xs"
                variant="outline"
                tone="success"
                leftIcon={<FileCheck2 size={13} />}
                onClick={onVerify}
              >
                Verify Proofs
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
                Reject
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
