import type { Meta, StoryObj } from '@storybook/react';
import { TenantCard } from './TenantCard';

const meta: Meta<typeof TenantCard> = {
  title: 'HRMS/TenantCard',
  component: TenantCard,
  parameters: {
    docs: {
      description: {
        component:
          'Platform Control Plane tenant summary card displaying workspace slug, plan tier, seat utilization, enabled modules, and tenant lifecycle controls.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof TenantCard>;

export const ActiveEnterpriseTenant: Story = {
  args: {
    name: 'OceanSlate Inc.',
    slug: 'oceanslate',
    primaryDomain: 'oceanslate.io',
    planTier: 'Enterprise',
    status: 'Active',
    activeEmployees: 18,
    maxEmployees: 250,
    userCount: 6,
    superAdminEmail: 'elena@oceanslate.io',
    enabledModules: ['Core HR', 'Payroll', 'Recruitment', 'Performance', 'Projects', 'Attrition Radar'],
  },
};
