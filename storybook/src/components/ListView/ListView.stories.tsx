import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ActionMenu } from '../ActionMenu/ActionMenu';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { AttendanceStatusBadge } from '../HRMS/HRMSWidgets';
import { ListView, type ListViewItem } from './ListView';

const meta: Meta<typeof ListView> = {
  title: 'Components/ListView',
  component: ListView,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ListView>;

export const DirectoryAndActionList: Story = {
  render: () => {
    const [selectedIds, setSelectedIds] = useState<string[]>(['emp-1']);

    const items: ListViewItem[] = [
      {
        id: 'emp-1',
        group: 'Engineering',
        title: 'Aarav Mehta',
        subtitle: 'Staff Frontend Engineer · Bengaluru',
        meta: 'EMP-1001',
        leading: <Avatar size="sm" initials="AM" tone="primary" status="online" />,
        trailing: (
          <>
            <AttendanceStatusBadge status="present" />
            <ActionMenu
              triggerLabel="Row actions"
              iconOnlyTrigger
              triggerVariant="text"
              triggerIcon={
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M9.5 13a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m0-5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
                </svg>
              }
              items={[
                { id: 'view', label: 'View Profile' },
                { id: 'msg', label: 'Send Message' },
              ]}
            />
          </>
        ),
      },
      {
        id: 'emp-2',
        group: 'Engineering',
        title: 'Daniel Kim',
        subtitle: 'Platform Engineer · Toronto',
        meta: 'EMP-1005',
        leading: <Avatar size="sm" initials="DK" tone="secondary" status="away" />,
        trailing: <AttendanceStatusBadge status="onboarding" />,
      },
      {
        id: 'emp-3',
        group: 'People Operations',
        title: 'Maya Patel',
        subtitle: 'People Operations Lead · Remote (US)',
        meta: 'EMP-1002',
        leading: <Avatar size="sm" initials="MP" tone="primary" status="online" />,
        trailing: <AttendanceStatusBadge status="remote" />,
      },
      {
        id: 'emp-4',
        group: 'Design',
        title: 'Liam O’Connor',
        subtitle: 'Product Designer · Dublin',
        meta: 'EMP-1003',
        leading: <Avatar size="sm" initials="LO" tone="info" status="offline" />,
        trailing: <AttendanceStatusBadge status="on-leave" />,
      },
    ];

    return (
      <div className="d-flex flex-column gap-4" style={{ maxWidth: '46rem' }}>
        <ListView
          title="Grouped Multi-Select Employee ListView"
          items={items}
          grouped
          searchable
          selectable="multiple"
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          toolbarActions={<Button size="sm">Bulk Action</Button>}
        />
      </div>
    );
  },
};

export const VariantsShowcase: Story = {
  render: () => {
    const [activeId, setActiveId] = useState<string[]>(['step-2']);

    return (
      <div className="row g-4">
        <div className="col-12 lg:col-6">
          <Card title="Flush List inside Card" subtitle="Edge-to-edge HR approvals">
            <ListView
              variant="flush"
              selectable="single"
              selectedIds={activeId}
              onSelectionChange={setActiveId}
              items={[
                { id: 'step-1', title: 'Leave Request #LR-2048', subtitle: 'Liam O’Connor · 3 days', trailing: <Badge variant="subtle" tone="warning" pill>Pending</Badge> },
                { id: 'step-2', title: 'December Payroll Review', subtitle: '284 employees · $4.82M', trailing: <Badge variant="subtle" tone="primary" pill>Active</Badge> },
                { id: 'step-3', title: 'New Hire IT Provisioning', subtitle: 'Daniel Kim · Laptop & SSO', trailing: <Badge variant="subtle" tone="success" pill>Done</Badge> },
              ]}
            />
          </Card>
        </div>

        <div className="col-12 lg:col-6">
          <ListView
            title="Numbered Onboarding Checklist"
            variant="numbered"
            compact
            items={[
              { id: 'c1', title: 'Sign Offer & NDA', meta: 'Completed' },
              { id: 'c2', title: 'Submit Tax & Bank Details', meta: 'Completed' },
              { id: 'c3', title: 'Complete Security Training', meta: 'Due Dec 30' },
              { id: 'c4', title: '1:1 with Engineering Manager', meta: 'Scheduled' },
            ]}
          />
        </div>
      </div>
    );
  },
};
