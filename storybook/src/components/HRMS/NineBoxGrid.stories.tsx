import type { Meta, StoryObj } from '@storybook/react';
import { NineBoxGrid } from './NineBoxGrid';

const meta: Meta<typeof NineBoxGrid> = {
  title: 'HRMS/NineBoxGrid',
  component: NineBoxGrid,
  parameters: {
    docs: {
      description: {
        component:
          'Interactive 3x3 performance-vs-potential succession matrix with readiness horizon tags, retention risk flags, and designated backup successors.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof NineBoxGrid>;

export const ExecutiveCalibration: Story = {
  args: {
    onSelectTalent: () => {},
    items: [
      {
        id: 's1',
        employeeId: 'e1',
        employeeName: 'Aarav Mehta',
        employeeCode: 'EMP-1001',
        currentRole: 'Staff Architect',
        targetRoleTitle: 'VP Engineering',
        departmentName: 'Engineering',
        performanceTier: 3,
        potentialTier: 3,
        readinessHorizon: 'Ready Now',
        retentionRisk: 'Low',
        backupEmployeeName: 'Kenji Sato',
      },
      {
        id: 's2',
        employeeId: 'e2',
        employeeName: 'Priya Nair',
        employeeCode: 'EMP-1003',
        currentRole: 'Lead Designer',
        targetRoleTitle: 'Head of Product Design',
        departmentName: 'Design',
        performanceTier: 2,
        potentialTier: 3,
        readinessHorizon: '6-12 Months',
        retentionRisk: 'High',
      },
      {
        id: 's3',
        employeeId: 'e3',
        employeeName: 'Kenji Sato',
        employeeCode: 'EMP-1002',
        currentRole: 'Engineering Lead',
        targetRoleTitle: 'Director of Platform',
        departmentName: 'Engineering',
        performanceTier: 3,
        potentialTier: 2,
        readinessHorizon: 'Ready Now',
        retentionRisk: 'Low',
      },
    ],
  },
};
