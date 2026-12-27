import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { GoalProgressCard, type GoalStatusKey } from './GoalProgressCard';

const meta: Meta<typeof GoalProgressCard> = {
  title: 'HRMS & Workflows/GoalProgressCard',
  component: GoalProgressCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof GoalProgressCard>;

export const Interactive: Story = {
  render: () => {
    const [pct, setPct] = useState(50);
    const [status, setStatus] = useState<GoalStatusKey>('OnTrack');
    return (
      <div style={{ maxWidth: 460 }}>
        <GoalProgressCard
          title="Reduce API P95 Latency Under 120ms"
          employeeName="Aarav Mehta"
          cycleLabel="FY 2026 Q4"
          metricTarget="P95 < 120ms across core endpoints"
          progressPercent={pct}
          status={status}
          canUpdate
          onUpdateProgress={(nextPct, nextStatus) => {
            setPct(nextPct);
            setStatus(nextStatus);
          }}
        />
      </div>
    );
  },
};
