import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CalendarPlus,
  LayoutDashboard,
  Palette,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CommandPalette,
  CommandPaletteTrigger,
  type CommandPaletteItem,
} from './CommandPalette';
import { Button } from '../Button/Button';

const meta: Meta<typeof CommandPalette> = {
  title: 'Navigation/CommandPalette',
  component: CommandPalette,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof CommandPalette>;

export const InteractivePalette: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    const [lastSelected, setLastSelected] = useState<string>('None yet');

    const items: CommandPaletteItem[] = [
      {
        id: 'nav-overview',
        group: 'Navigation',
        title: 'Analytics Overview',
        subtitle: 'Workforce metrics and department KPIs',
        icon: <LayoutDashboard size={15} strokeWidth={1.75} />,
        onSelect: () => setLastSelected('Analytics Overview'),
      },
      {
        id: 'nav-employees',
        group: 'Navigation',
        title: 'Employees Grid',
        subtitle: 'Browse and filter active staff directory',
        icon: <Users size={15} strokeWidth={1.75} />,
        badge: '284',
        onSelect: () => setLastSelected('Employees Grid'),
      },
      {
        id: 'nav-payroll',
        group: 'Navigation',
        title: 'Payroll & Payslips',
        subtitle: 'Monthly salary batches and payslip exports',
        icon: <Wallet size={15} strokeWidth={1.75} />,
        onSelect: () => setLastSelected('Payroll & Payslips'),
      },
      {
        id: 'nav-appearance',
        group: 'Navigation',
        title: 'Appearance & Theme',
        subtitle: 'Fonts, color palettes, and dark mode',
        icon: <Palette size={15} strokeWidth={1.75} />,
        onSelect: () => setLastSelected('Appearance & Theme'),
      },
      {
        id: 'act-add-emp',
        group: 'Quick Actions',
        title: 'Add New Employee',
        subtitle: 'Open onboarding creation dialog',
        icon: <UserPlus size={15} strokeWidth={1.75} />,
        shortcut: 'N',
        onSelect: () => setLastSelected('Action: Add New Employee'),
      },
      {
        id: 'act-leave',
        group: 'Quick Actions',
        title: 'Request Leave',
        subtitle: 'Submit time-off request for approval',
        icon: <CalendarPlus size={15} strokeWidth={1.75} />,
        onSelect: () => setLastSelected('Action: Request Leave'),
      },
    ];

    return (
      <div className="d-flex flex-column align-items-start gap-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <CommandPaletteTrigger surface="auto" onClick={() => setOpen(true)} />
          <Button size="sm" variant="solid" tone="primary" onClick={() => setOpen(true)}>
            Open Palette
          </Button>
        </div>
        <div className="small" style={{ color: 'var(--fg-2)' }}>
          Last selected: <strong>{lastSelected}</strong>
        </div>
        <CommandPalette open={open} onClose={() => setOpen(false)} items={items} />
      </div>
    );
  },
};
