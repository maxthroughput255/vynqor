import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface PayslipLineItem {
  label: string;
  amount: string;
}

export interface PayslipSummaryCardProps {
  /** Pay period title (e.g. "December 2026") */
  period: string;
  /** Pay date label */
  payDate: string;
  /** Employee summary */
  employeeName: string;
  employeeId: string;
  /** Breakdown items */
  earnings: PayslipLineItem[];
  deductions: PayslipLineItem[];
  /** Totals */
  grossPay: string;
  totalDeductions: string;
  netPay: string;
  /** Payment status */
  paid?: boolean;
  /** Download handler */
  onDownload?: () => void;
  className?: string;
}

export const PayslipSummaryCard: React.FC<PayslipSummaryCardProps> = ({
  period,
  payDate,
  employeeName,
  employeeId,
  earnings,
  deductions,
  grossPay,
  totalDeductions,
  netPay,
  paid = true,
  onDownload,
  className,
}) => {
  const [masked, setMasked] = useState(false);

  const maskValue = (val: string) => (masked ? '••••••' : val);

  return (
    <div className={cn('card', className)}>
      <div className="card-header d-flex flex-row align-items-center justify-content-between gap-2 flex-wrap">
        <div>
          <div className="fw-bold">{period} Payslip</div>
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {employeeName} · {employeeId} · Paid {payDate}
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge variant="subtle" tone={paid ? 'success' : 'warning'} pill dot>
            {paid ? 'Disbursed' : 'Processing'}
          </Badge>
          <Button
            size="xs"
            variant="subtle"
            tone="secondary"
            onClick={() => setMasked((m) => !m)}
          >
            {masked ? 'Show' : 'Hide'}
          </Button>
        </div>
      </div>

      <div className="card-body d-flex flex-column gap-3">
        <div
          className="p-3 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2 theme-primary"
          style={{
            backgroundColor: 'var(--theme-bg-subtle)',
            color: 'var(--theme-fg-emphasis)',
            border: '1px solid var(--theme-border)',
          }}
        >
          <div>
            <div className="small fw-semibold">Net Take-Home Pay</div>
            <div className="fw-extrabold" style={{ fontSize: '1.75rem', lineHeight: 1.15 }}>
              {maskValue(netPay)}
            </div>
          </div>
          {onDownload && (
            <Button size="sm" variant="solid" tone="primary" onClick={onDownload}>
              Download PDF
            </Button>
          )}
        </div>

        <div className="row g-3">
          <div className="col-12 md:col-6">
            <div className="small fw-bold text-uppercase mb-2" style={{ color: 'var(--fg-3)', letterSpacing: '0.04em' }}>
              Earnings ({maskValue(grossPay)})
            </div>
            <div className="d-flex flex-column gap-1 small">
              {earnings.map((item) => (
                <div key={item.label} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--fg-2)' }}>{item.label}</span>
                  <span className="fw-semibold">{maskValue(item.amount)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="col-12 md:col-6">
            <div className="small fw-bold text-uppercase mb-2" style={{ color: 'var(--fg-3)', letterSpacing: '0.04em' }}>
              Deductions ({maskValue(totalDeductions)})
            </div>
            <div className="d-flex flex-column gap-1 small">
              {deductions.map((item) => (
                <div key={item.label} className="d-flex justify-content-between py-1" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--fg-2)' }}>{item.label}</span>
                  <span className="fw-semibold" style={{ color: 'var(--danger-fg)' }}>
                    -{maskValue(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
