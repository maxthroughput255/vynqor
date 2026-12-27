import type { Meta, StoryObj } from '@storybook/react';
import { FlightRiskCard } from './FlightRiskCard';

const meta: Meta<typeof FlightRiskCard> = {
  title: 'HRMS/FlightRiskCard',
  component: FlightRiskCard,
  parameters: {
    docs: {
      description: {
        component:
          'Predictive attrition & flight risk radar card showing explainable resignation drivers, probability score, and retention intervention controls.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof FlightRiskCard>;

export const CriticalFlightRisk: Story = {
  args: {
    employeeName: 'Kenji Sato',
    employeeCode: 'EMP-0102',
    roleTitle: 'Engineering Director',
    departmentName: 'Engineering',
    tenureMonths: 26,
    riskScore: 78,
    riskTier: 'Critical',
    primaryDriver: 'Compensation Stagnation & High Overtime',
    riskFactors: [
      {
        factor: 'Compensation Revision Overdue',
        impactPoints: 26,
        detail: '16 months since last base salary adjustment',
      },
      {
        factor: 'Elevated Overtime Load',
        impactPoints: 22,
        detail: '19.5 overtime hours logged in the last 30 days',
      },
      {
        factor: 'Succession Retention Flag',
        impactPoints: 18,
        detail: 'Marked High retention risk in talent calibration',
      },
    ],
    recommendedAction: 'Schedule executive stay interview and benchmark merit adjustment within 14 days.',
  },
};

export const LowRiskRetained: Story = {
  args: {
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    roleTitle: 'Staff Frontend Architect',
    departmentName: 'Engineering',
    tenureMonths: 14,
    riskScore: 18,
    riskTier: 'Low',
    primaryDriver: 'Stable Engagement & Recent Merit Cycle',
    riskFactors: [
      {
        factor: 'Standard Tenure Window',
        impactPoints: 8,
        detail: '14 months active tenure with regular 1-on-1 check-ins',
      },
    ],
    recommendedAction: 'Continue regular quarterly growth check-ins.',
    activeInterventionSummary: 'Stay Interview · Confirmed Q1 architecture lead scope',
    activeInterventionStatus: 'Retained',
  },
};
