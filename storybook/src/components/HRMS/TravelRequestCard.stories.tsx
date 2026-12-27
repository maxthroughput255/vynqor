import type { Meta, StoryObj } from '@storybook/react';
import { TravelRequestCard } from './TravelRequestCard';

const meta: Meta<typeof TravelRequestCard> = {
  title: 'HRMS/TravelRequestCard',
  component: TravelRequestCard,
  parameters: {
    docs: {
      description: {
        component:
          'Business travel authorization card with multi-currency per diem calculations, USD equivalent conversion, and advance approval/settlement controls.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof TravelRequestCard>;

export const PendingAdvance: Story = {
  args: {
    employeeName: 'Priya Nair',
    employeeCode: 'EMP-1003',
    departmentName: 'Design',
    tripTitle: 'EMEA Customer Design Workshop',
    destination: 'London, United Kingdom',
    startDate: '2027-01-12',
    endDate: '2027-01-16',
    travelDays: 5,
    currency: 'GBP',
    perDiemDailyRate: 95,
    perDiemTotalLocal: 475,
    advanceRequestedLocal: 350,
    approvedAdvanceUsd: 0,
    estimatedTotalUsd: 1045,
    projectCode: 'PRJ-101',
    status: 'Pending',
    notes: 'In-person enterprise discovery workshop with London retail stakeholders.',
    onApprove: () => {},
    onReject: () => {},
  },
};

export const ApprovedTrip: Story = {
  args: {
    employeeName: 'Kenji Sato',
    employeeCode: 'EMP-1002',
    departmentName: 'Engineering',
    tripTitle: 'APAC Cloud Architecture Summit',
    destination: 'Tokyo, Japan',
    startDate: '2026-12-28',
    endDate: '2026-12-31',
    travelDays: 4,
    currency: 'JPY',
    perDiemDailyRate: 14000,
    perDiemTotalLocal: 56000,
    advanceRequestedLocal: 45000,
    approvedAdvanceUsd: 300,
    estimatedTotalUsd: 675,
    projectCode: 'PRJ-102',
    status: 'Approved',
    reviewerNotes: 'Travel advance issued with payroll batch.',
    onSettle: () => {},
  },
};
