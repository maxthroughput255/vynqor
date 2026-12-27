import type { Meta, StoryObj } from '@storybook/react';
import { AttendanceRequestCard } from './AttendanceRequestCard';

const meta: Meta<typeof AttendanceRequestCard> = {
  title: 'HRMS/AttendanceRequestCard',
  component: AttendanceRequestCard,
  parameters: {
    docs: {
      description: {
        component:
          'Unified attendance correction (missed-punch regularization with verified check-in location) and compensatory-off (Comp-Off) approval card.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof AttendanceRequestCard>;

export const MissedPunchRegularization: Story = {
  args: {
    kind: 'Regularization',
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    departmentName: 'Engineering',
    workDate: '2026-12-26',
    requestLabel: 'Missed Punch Correction',
    timeWindowOrHours: '09:00 -> 18:15 (9.25h)',
    locationLabel: 'HQ Office Network',
    geoVerified: true,
    reason: 'Badge reader offline at building entrance; attended architecture planning all day.',
    status: 'Pending',
    onApprove: () => {},
    onReject: () => {},
  },
};

export const CompOffClaim: Story = {
  args: {
    kind: 'CompOff',
    employeeName: 'Kenji Sato',
    employeeCode: 'EMP-1002',
    departmentName: 'Engineering',
    workDate: '2026-12-25',
    requestLabel: 'Comp-Off Credit (+1 Day)',
    timeWindowOrHours: '8.5 hrs Holiday Coverage',
    locationLabel: 'Remote VPN',
    geoVerified: true,
    reason: 'Completed Q4 database failover maintenance during holiday window.',
    status: 'Pending',
    onApprove: () => {},
    onReject: () => {},
  },
};
