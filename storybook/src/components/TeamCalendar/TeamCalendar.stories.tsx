import type { Meta, StoryObj } from '@storybook/react-vite';
import { TeamCalendar } from './TeamCalendar';

const meta: Meta<typeof TeamCalendar> = {
  title: 'HRMS/Team Calendar',
  component: TeamCalendar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof TeamCalendar>;

export const MonthlySchedule: Story = {
  args: {
    initialMonth: '2026-12',
    events: [
      {
        id: 'hol-1',
        title: 'Christmas Day',
        startDate: '2026-12-25',
        endDate: '2026-12-25',
        kind: 'holiday',
        subtitle: 'Global Company Holiday',
      },
      {
        id: 'lv-1',
        title: "Liam O'Connor",
        startDate: '2026-12-28',
        endDate: '2026-12-30',
        kind: 'pending-leave',
        subtitle: 'Annual Leave (3d)',
      },
      {
        id: 'lv-2',
        title: 'Aarav Mehta',
        startDate: '2026-12-29',
        endDate: '2026-12-30',
        kind: 'approved-leave',
        subtitle: 'Annual Leave (2d)',
      },
    ],
  },
};
