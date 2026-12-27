import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumb, Stepper } from './Navigation';

const meta: Meta<typeof Stepper> = {
  title: 'Components/Breadcrumb & Stepper',
  component: Stepper,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Stepper>;

export const HRMSOnboardingAndBreadcrumb: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <div>
        <div className="small fw-semibold mb-2">Breadcrumb Navigation</div>
        <Breadcrumb
          items={[
            { label: 'Vynqor', href: '#home' },
            { label: 'Employees', href: '#employees' },
            { label: 'Engineering', href: '#eng' },
            { label: 'Daniel Kim (EMP-1007)' },
          ]}
        />
      </div>

      <div>
        <div className="small fw-semibold mb-2">Horizontal Onboarding Stepper</div>
        <Stepper
          orientation="horizontal"
          tone="primary"
          steps={[
            { id: 'offer', title: 'Offer Signed', subtitle: 'Dec 10', completed: true },
            { id: 'docs', title: 'I-9 & Tax Docs', subtitle: 'Dec 14', completed: true },
            { id: 'it', title: 'IT Provisioning', subtitle: 'In progress', current: true },
            { id: 'orientation', title: 'Team Orientation', subtitle: 'Scheduled' },
          ]}
        />
      </div>

      <div style={{ maxWidth: '22rem' }}>
        <div className="small fw-semibold mb-2">Vertical Approval Stepper</div>
        <Stepper
          orientation="vertical"
          tone="secondary"
          steps={[
            { id: 's1', title: 'Submitted by Employee', subtitle: 'Dec 21 · 09:15 AM', completed: true },
            { id: 's2', title: 'Manager Approval', subtitle: 'Pending review', current: true },
            { id: 's3', title: 'HR & Payroll Sync', subtitle: 'Automated' },
          ]}
        />
      </div>
    </div>
  ),
};
