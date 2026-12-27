import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button/Button';
import { PageHeader } from './PageHeader';

const meta: Meta<typeof PageHeader> = {
  title: 'HRMS/PageHeader',
  component: PageHeader,
  tags: ['autodocs'],
  args: {
    eyebrow: 'Workforce',
    title: 'Employee Directory',
    subtitle: 'Manage active staff profiles, compensation, and reporting lines',
    flush: true,
  },
};

export default meta;
type Story = StoryObj<typeof PageHeader>;

export const Default: Story = {
  args: {
    actions: (
      <>
        <Button variant="outline" tone="secondary" size="sm">
          Export CSV
        </Button>
        <Button size="sm">+ Add Employee</Button>
      </>
    ),
  },
};

export const WithBreadcrumb: Story = {
  args: {
    eyebrow: undefined,
    breadcrumb: [
      { label: 'Vynqor', href: '#overview' },
      { label: 'Time & Pay', href: '#leaves' },
      { label: 'Leave Approvals', active: true },
    ],
    title: 'Leave Approvals',
    subtitle: 'Review pending time-off requests and team leave balances',
    actions: <Button size="sm">+ Request Leave</Button>,
  },
};
