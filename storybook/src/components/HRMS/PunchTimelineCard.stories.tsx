import type { Meta, StoryObj } from '@storybook/react';
import { PunchTimelineCard } from './PunchTimelineCard';

const meta: Meta<typeof PunchTimelineCard> = {
  title: 'HRMS/PunchTimelineCard',
  component: PunchTimelineCard,
  parameters: {
    docs: {
      description: {
        component:
          'Multi-punch daily biometric and geo-fenced attendance log card showing check-ins, breaks, and perimeter validation.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof PunchTimelineCard>;

export const VerifiedOfficeDay: Story = {
  args: {
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    departmentName: 'Engineering',
    workDate: '2026-12-27',
    punches: [
      {
        id: 'p1',
        punchType: 'IN',
        punchTimeUtc: '2026-12-27T09:02:00Z',
        geoZoneName: 'NYC HQ Campus',
        isWithinGeofence: true,
        source: 'MobileGeo',
      },
      {
        id: 'p2',
        punchType: 'BreakStart',
        punchTimeUtc: '2026-12-27T13:05:00Z',
        geoZoneName: 'NYC HQ Campus',
        isWithinGeofence: true,
        source: 'Biometric',
      },
      {
        id: 'p3',
        punchType: 'BreakEnd',
        punchTimeUtc: '2026-12-27T13:48:00Z',
        geoZoneName: 'NYC HQ Campus',
        isWithinGeofence: true,
        source: 'Biometric',
      },
    ],
  },
};
