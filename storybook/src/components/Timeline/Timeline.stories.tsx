import type { Meta, StoryObj } from '@storybook/react-vite';
import { Timeline } from './Timeline';

const meta: Meta<typeof Timeline> = {
  title: 'HRMS/Timeline',
  component: Timeline,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Timeline>;

export const LeaveApprovalAuditTrail: Story = {
  render: () => (
    <div className="card" style={{ maxWidth: '38rem' }}>
      <div className="card-header fw-bold">Leave Request #LR-2048 History</div>
      <div className="card-body">
        <Timeline
          events={[
            {
              id: '1',
              title: 'Leave Request Submitted',
              statusLabel: 'Submitted',
              timestamp: 'Dec 22, 09:10 AM',
              actor: 'Liam O’Connor',
              description: 'Requested 3 days Annual Leave (Dec 28 – Dec 30).',
              tone: 'secondary',
            },
            {
              id: '2',
              title: 'Manager Reviewed Coverage',
              statusLabel: 'Approved',
              timestamp: 'Dec 22, 11:42 AM',
              actor: 'Aarav Mehta',
              description: 'Confirmed sprint deliverables are covered.',
              tone: 'success',
            },
            {
              id: '3',
              title: 'HR Balance Verification',
              statusLabel: 'Synced',
              timestamp: 'Dec 22, 01:05 PM',
              actor: 'Maya Patel',
              description: 'Deducted 3 days from FY 2026 Annual Leave quota.',
              tone: 'primary',
            },
          ]}
        />
      </div>
    </div>
  ),
};
