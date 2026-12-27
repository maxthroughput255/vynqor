import type { Meta, StoryObj } from '@storybook/react';
import { EntityAndContractorCard } from './EntityAndContractorCard';

const meta: Meta<typeof EntityAndContractorCard> = {
  title: 'HRMS/EntityAndContractorCard',
  component: EntityAndContractorCard,
  parameters: {
    docs: {
      description: {
        component:
          'Unified enterprise card for legal entities & cost centers, effective-dated employee job transfers/promotions, and contingent contractor engagements.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof EntityAndContractorCard>;

export const LegalEntityUnitCard: Story = {
  args: {
    kind: 'LegalEntity',
    title: 'OceanSlate India Pvt Ltd',
    code: 'ENT-IN',
    subtitle: 'Bengaluru · Cost Center CC-410',
    status: 'Active',
    badgeLabel: 'Legal Entity',
    effectiveDateOrTerm: 'Currency: INR · Tax ID IN-GST-29AAACO',
    metricLabel: 'CC-410',
    details: 'APAC engineering, product delivery, and compliance operations subsidiary.',
  },
};

export const ContingentContractorEngagement: Story = {
  args: {
    kind: 'Contractor',
    title: 'Devon Mercer',
    code: 'CTR-201',
    subtitle: 'Cloud Security Architect · CyberGuild Staffing',
    status: 'ExpiringSoon',
    badgeLabel: 'Contractor',
    effectiveDateOrTerm: '2026-07-01 -> 2027-01-15',
    metricLabel: '$145 / Hourly',
    details: 'Engineering · Contract renewal checkpoint within 30 days.',
    primaryActionLabel: 'Extend 90 Days',
    secondaryActionLabel: 'End Contract',
  },
};
