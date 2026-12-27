import type { Meta, StoryObj } from '@storybook/react';
import { MeritAndPipCard } from './MeritAndPipCard';

const meta: Meta<typeof MeritAndPipCard> = {
  title: 'HRMS/MeritAndPipCard',
  component: MeritAndPipCard,
  parameters: {
    docs: {
      description: {
        component:
          'Compensation calibration & performance coaching card supporting org-wide merit/bonus cycles and 30/60/90-day Performance Improvement Plans (PIP).',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof MeritAndPipCard>;

export const MeritCycleNomination: Story = {
  args: {
    kind: 'MeritNomination',
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    departmentName: 'Engineering',
    roleTitle: 'Staff Frontend Architect',
    cycleOrTimelineLabel: 'FY 2026 Annual Merit Cycle · Rating 5/5',
    status: 'Calibrated',
    summaryMetricLabel: '+8.5% Base ($148,000 -> $160,580)',
    secondaryMetricLabel: 'Bonus $12,000 · Compa 102%',
    details: 'Led multi-region rollout and mentored 4 senior UI engineers.',
    primaryActionLabel: 'Apply Raise to Payroll',
  },
};

export const ActivePipPlan: Story = {
  args: {
    kind: 'PIP',
    employeeName: 'Marcus Reid',
    employeeCode: 'EMP-1042',
    departmentName: 'Operations',
    roleTitle: 'Site Operations Lead',
    cycleOrTimelineLabel: '60-Day Coaching Plan · 2026-12-01 -> 2027-01-30',
    status: 'OnTrack',
    summaryMetricLabel: 'Coach: Maya Patel',
    progressPercent: 65,
    details: '30-day incident SLA triage completed at 98%; finalizing runbook handoff.',
    primaryActionLabel: 'Mark Completed',
    secondaryActionLabel: 'Update Milestone',
  },
};
