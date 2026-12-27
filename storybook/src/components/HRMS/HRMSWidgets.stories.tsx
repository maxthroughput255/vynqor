import type { Meta, StoryObj } from '@storybook/react-vite';
import { AttendanceStatusBadge, LeaveBalanceCard } from './HRMSWidgets';

const meta: Meta<typeof LeaveBalanceCard> = {
  title: 'HRMS/Leave & Attendance',
  component: LeaveBalanceCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof LeaveBalanceCard>;

export const LeaveAndStatuses: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4" style={{ maxWidth: '36rem' }}>
      <div className="d-flex flex-wrap gap-2">
        <AttendanceStatusBadge status="present" />
        <AttendanceStatusBadge status="remote" />
        <AttendanceStatusBadge status="on-leave" />
        <AttendanceStatusBadge status="half-day" />
        <AttendanceStatusBadge status="pending" />
        <AttendanceStatusBadge status="approved" />
        <AttendanceStatusBadge status="rejected" />
        <AttendanceStatusBadge status="onboarding" />
      </div>

      <LeaveBalanceCard
        title="Maya Patel — Leave Balances"
        period="FY 2026 Policy"
        onRequestLeave={() => {}}
        quotas={[
          { id: 'annual', type: 'Annual Paid Leave', used: 6, total: 20, tone: 'primary' },
          { id: 'sick', type: 'Sick & Wellness', used: 2, total: 10, tone: 'secondary' },
          { id: 'wfh', type: 'Remote Flexibility Days', used: 9, total: 12, tone: 'info' },
        ]}
      />
    </div>
  ),
};
