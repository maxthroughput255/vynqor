import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DatePicker } from './DatePicker';

const meta: Meta<typeof DatePicker> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DatePicker>;

export const LeaveRangeAndSingleDate: Story = {
  render: () => {
    const [hireDate, setHireDate] = useState<string[]>(['2026-12-24']);
    const [leaveRange, setLeaveRange] = useState<string[]>(['2026-12-28', '2026-12-30']);

    return (
      <div className="d-flex flex-column gap-4" style={{ maxWidth: '28rem', minHeight: '24rem' }}>
        <DatePicker
          label="Employee Start Date"
          mode="single"
          value={hireDate}
          onChange={setHireDate}
          helperText={`Selected: ${hireDate.join(', ') || 'None'}`}
        />
        <DatePicker
          label="Leave Request Range"
          mode="range"
          value={leaveRange}
          onChange={setLeaveRange}
          helperText={`Dates: ${leaveRange.join(' to ') || 'None'}`}
        />
      </div>
    );
  },
};
