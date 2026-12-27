import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ActionMenu } from './ActionMenu';

const meta: Meta<typeof ActionMenu> = {
  title: 'Components/ActionMenu',
  component: ActionMenu,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ActionMenu>;

export const EmployeeRowActions: Story = {
  render: () => {
    const [lastAction, setLastAction] = useState('None');

    return (
      <div className="d-flex flex-column gap-3" style={{ minHeight: '16rem' }}>
        <div className="d-flex align-items-center gap-3">
          <ActionMenu
            triggerLabel="Employee Actions"
            align="start"
            header="EMP-1001 · Aarav Mehta"
            items={[
              { id: 'view', label: 'View Profile', description: 'Open employee dossier', onSelect: () => setLastAction('View Profile') },
              { id: 'leave', label: 'Approve Pending Leave', tone: 'success', onSelect: () => setLastAction('Approve Leave') },
              { id: 'payslip', label: 'Download Payslip', onSelect: () => setLastAction('Download Payslip') },
              { id: 'offboard', label: 'Initiate Offboarding', tone: 'danger', dividerBefore: true, onSelect: () => setLastAction('Initiate Offboarding') },
            ]}
          />

          <ActionMenu
            triggerLabel="More options"
            iconOnlyTrigger
            triggerVariant="subtle"
            triggerTone="primary"
            triggerIcon={
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
              </svg>
            }
            items={[
              { id: 'all', label: 'All Departments', selected: true, onSelect: () => setLastAction('All Departments') },
              { id: 'eng', label: 'Engineering', onSelect: () => setLastAction('Engineering') },
              { id: 'hr', label: 'HR & Talent', onSelect: () => setLastAction('HR & Talent') },
            ]}
          />
        </div>
        <div className="small" style={{ color: 'var(--fg-3)' }}>
          Last triggered action: <strong>{lastAction}</strong>
        </div>
      </div>
    );
  },
};
