import type { Meta, StoryObj } from '@storybook/react';
import { ProjectTimesheetCard } from './ProjectTimesheetCard';

const meta: Meta<typeof ProjectTimesheetCard> = {
  title: 'HRMS/ProjectTimesheetCard',
  component: ProjectTimesheetCard,
  parameters: {
    docs: {
      description: {
        component:
          'Weekly project timesheet card displaying billable vs. internal hours, utilization %, effective hourly bill rate, and manager approval actions.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof ProjectTimesheetCard>;

export const PendingApproval: Story = {
  args: {
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    projectCode: 'PRJ-101',
    projectName: 'Core Cloud Replatform',
    roleOnProject: 'Principal Architect',
    weekStartDate: '2026-12-21',
    billableHours: 34,
    internalHours: 6,
    hourlyRate: 185,
    billableAmount: 6290,
    status: 'Submitted',
    notes: 'Completed multi-tenant API gateway benchmarks and failover drill.',
    onApprove: () => {},
    onReject: () => {},
  },
};

export const ApprovedBilling: Story = {
  args: {
    employeeName: 'Nadia Khan',
    employeeCode: 'EMP-1004',
    projectCode: 'PRJ-102',
    projectName: 'FinServe Billing Engine',
    roleOnProject: 'Senior Backend Engineer',
    weekStartDate: '2026-12-14',
    billableHours: 40,
    internalHours: 0,
    hourlyRate: 160,
    billableAmount: 6400,
    status: 'Approved',
    reviewerNotes: 'Signed off for Q4 client invoice batch.',
  },
};
