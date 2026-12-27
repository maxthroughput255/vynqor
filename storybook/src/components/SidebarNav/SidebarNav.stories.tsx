import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Clock,
  CalendarCheck,
  Wallet,
} from 'lucide-react';
import { SidebarNav } from './SidebarNav';
import { Avatar } from '../Avatar/Avatar';

const meta: Meta<typeof SidebarNav> = {
  title: 'HRMS/SidebarNav',
  component: SidebarNav,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof SidebarNav>;

export const LightAndInkRails: Story = {
  render: () => {
    const [activeId, setActiveId] = useState('directory');
    const [collapsed, setCollapsed] = useState(false);

    const makeSections = () => [
      {
        title: 'Workforce',
        items: [
          {
            id: 'overview',
            label: 'HR Dashboard',
            icon: <LayoutDashboard size={18} strokeWidth={1.75} />,
            active: activeId === 'overview',
          },
          {
            id: 'directory',
            label: 'Employee Directory',
            icon: <Users size={18} strokeWidth={1.75} />,
            badge: 284,
            active: activeId === 'directory',
          },
          {
            id: 'onboarding',
            label: 'Onboarding',
            icon: <UserPlus size={18} strokeWidth={1.75} />,
            badge: 6,
            active: activeId === 'onboarding',
          },
        ],
      },
      {
        title: 'Time & Pay',
        items: [
          {
            id: 'attendance',
            label: 'Attendance Logs',
            icon: <Clock size={18} strokeWidth={1.75} />,
            active: activeId === 'attendance',
          },
          {
            id: 'leave',
            label: 'Leave Requests',
            icon: <CalendarCheck size={18} strokeWidth={1.75} />,
            badge: 12,
            active: activeId === 'leave',
          },
          {
            id: 'payroll',
            label: 'Payroll Runs',
            icon: <Wallet size={18} strokeWidth={1.75} />,
            active: activeId === 'payroll',
          },
        ],
      },
    ];

    const footer = (
      <div className="d-flex align-items-center gap-2">
        <Avatar size="sm" initials="MP" tone="secondary" status="online" />
        <div className="small lh-sm">
          <div className="fw-semibold">Maya Patel</div>
          <div style={{ opacity: 0.75, fontSize: '0.75rem' }}>HR Director</div>
        </div>
      </div>
    );

    const collapsedFooter = <Avatar size="sm" initials="MP" tone="secondary" status="online" />;

    return (
      <div className="d-flex flex-wrap align-items-start gap-4">
        <SidebarNav
          tone="surface"
          collapsible
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          header={<div className="fw-extrabold fs-5">Vynqor</div>}
          sections={makeSections()}
          onSelect={setActiveId}
          footer={footer}
          collapsedFooter={collapsedFooter}
        />
        <SidebarNav
          tone="ink"
          collapsible
          defaultCollapsed
          header={<div className="fw-extrabold fs-5">Vynqor</div>}
          sections={makeSections()}
          onSelect={setActiveId}
          footer={footer}
          collapsedFooter={collapsedFooter}
        />
      </div>
    );
  },
};
