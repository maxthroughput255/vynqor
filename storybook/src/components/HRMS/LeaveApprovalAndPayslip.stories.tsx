import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { LeaveApprovalCard } from './LeaveApprovalCard';
import { PayslipSummaryCard } from './PayslipSummaryCard';
import { ConfirmDialog } from '../Dialog/ConfirmDialog';
import { Button } from '../Button/Button';

const meta: Meta<typeof LeaveApprovalCard> = {
  title: 'HRMS/Leave Approval & Payslip',
  component: LeaveApprovalCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof LeaveApprovalCard>;

export const ApprovalAndPayslipWorkflow: Story = {
  render: () => {
    const [leaveStatus, setLeaveStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
    const [confirmOpen, setConfirmOpen] = useState(false);

    return (
      <div className="d-flex flex-column gap-4" style={{ maxWidth: '48rem' }}>
        <LeaveApprovalCard
          employeeName="Liam O’Connor"
          employeeMeta="Product Designer · Design Team"
          initials="LO"
          leaveType="Annual Paid Leave"
          dateRange="Dec 28 – Dec 30, 2026"
          daysCount={3}
          remainingBalance="11 days left"
          reason="Design QA handoff documented in Figma; Aarav covering urgent tickets."
          overlapWarning="1 teammate in Design is scheduled off on Dec 29."
          status={leaveStatus}
          onApprove={() => setLeaveStatus('approved')}
          onReject={() => setLeaveStatus('rejected')}
        />

        <PayslipSummaryCard
          period="December 2026"
          payDate="Dec 31, 2026"
          employeeName="Aarav Mehta"
          employeeId="EMP-1001"
          grossPay="$11,833.33"
          totalDeductions="$2,740.00"
          netPay="$9,093.33"
          earnings={[
            { label: 'Base Salary', amount: '$10,500.00' },
            { label: 'Housing Allowance', amount: '$1,000.00' },
            { label: 'Remote Stipend', amount: '$333.33' },
          ]}
          deductions={[
            { label: 'Federal Income Tax', amount: '$1,980.00' },
            { label: 'Retirement Contribution', amount: '$525.00' },
            { label: 'Health Insurance', amount: '$235.00' },
          ]}
          onDownload={() => {}}
        />

        <div>
          <Button variant="outline" tone="danger" size="sm" onClick={() => setConfirmOpen(true)}>
            Test Destructive ConfirmDialog
          </Button>
          <ConfirmDialog
            open={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirm={() => setConfirmOpen(false)}
            title="Finalize Payroll Batch?"
            description="Once finalized, December 2026 disbursements cannot be edited or reversed automatically."
            confirmLabel="Finalize & Disburse"
            tone="danger"
          />
        </div>
      </div>
    );
  },
};
