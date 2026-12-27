import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatCard } from './StatCard';

const meta: Meta<typeof StatCard> = {
  title: 'HRMS/StatCard',
  component: StatCard,
  tags: ['autodocs'],
  args: {
    label: 'Total Headcount',
    value: '1,284',
    delta: '+4.8%',
    deltaDirection: 'up',
    helperText: '42 new hires this quarter',
    tone: 'primary',
  },
};

export default meta;
type Story = StoryObj<typeof StatCard>;

export const Playground: Story = {};

export const HRMetricsGrid: Story = {
  render: () => (
    <div className="row g-3">
      <div className="col-12 sm:col-6 xl:col-3">
        <StatCard
          label="Active Headcount"
          value="1,284"
          delta="+4.8%"
          deltaDirection="up"
          helperText="Across 6 global hubs"
          tone="primary"
          icon={
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
              <path d="M7 14s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" />
            </svg>
          }
        />
      </div>
      <div className="col-12 sm:col-6 xl:col-3">
        <StatCard
          label="Attendance Rate"
          value="96.4%"
          delta="+1.2%"
          deltaDirection="up"
          helperText="1,238 checked in today"
          tone="secondary"
          icon={
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
              <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z" />
            </svg>
          }
        />
      </div>
      <div className="col-12 sm:col-6 xl:col-3">
        <StatCard
          label="Pending Leave Requests"
          value="19"
          delta="5 urgent"
          deltaDirection="neutral"
          helperText="Avg approval SLA: 6 hrs"
          tone="info"
          icon={
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
              <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5M1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4z" />
            </svg>
          }
        />
      </div>
      <div className="col-12 sm:col-6 xl:col-3">
        <StatCard
          label="Monthly Attrition"
          value="1.4%"
          delta="-0.6%"
          deltaDirection="down"
          helperText="Below 2.5% industry target"
          tone="inverse"
          icon={
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
              <path d="M0 0h1v15h15v1H0zm14.817 3.113a.5.5 0 0 1 .07.704l-4.5 5.5a.5.5 0 0 1-.74.037L7.06 6.767l-3.656 5.027a.5.5 0 0 1-.808-.588l4-5.5a.5.5 0 0 1 .758-.06l2.609 2.61 4.15-5.073a.5.5 0 0 1 .704-.07" />
            </svg>
          }
        />
      </div>
    </div>
  ),
};
