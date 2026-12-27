import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { NotificationBell } from './NotificationBell';
import {
  NotificationCenterDrawer,
  type NotificationFeedItem,
} from './NotificationCenterDrawer';

const meta: Meta<typeof NotificationCenterDrawer> = {
  title: 'HRMS & Workflows/NotificationCenter',
  component: NotificationCenterDrawer,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof NotificationCenterDrawer>;

const SAMPLE_ITEMS: NotificationFeedItem[] = [
  {
    id: '1',
    title: 'Compliance Document Expiring Soon',
    message: 'Work Authorization Permit for Vikram Rao expires in 9 days.',
    category: 'Compliance',
    severity: 'Warning',
    targetSection: 'documents',
    isRead: false,
    createdAtUtc: new Date(Date.now() - 15 * 60000).toISOString(),
  },
  {
    id: '2',
    title: 'Leave Approval SLA Pending',
    message: 'Aarav Mehta requested 3 Annual leave days awaiting manager review.',
    category: 'Leave',
    severity: 'Critical',
    targetSection: 'leaves',
    isRead: false,
    createdAtUtc: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: '3',
    title: 'Document Verified',
    message: 'Signed Offer Letter has been verified by Maya Patel.',
    category: 'Documents',
    severity: 'Info',
    targetSection: 'documents',
    isRead: true,
    createdAtUtc: new Date(Date.now() - 1440 * 60000).toISOString(),
  },
];

export const Interactive: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [items, setItems] = useState(SAMPLE_ITEMS);
    const unread = items.filter((x) => !x.isRead).length;

    return (
      <div className="p-3 d-flex align-items-center gap-3">
        <NotificationBell
          surface="auto"
          unreadCount={unread}
          hasUrgent={items.some((x) => !x.isRead && x.severity === 'Critical')}
          onClick={() => setOpen(true)}
        />
        <NotificationCenterDrawer
          open={open}
          onClose={() => setOpen(false)}
          items={items}
          unreadCount={unread}
          canRunComplianceSweep
          onMarkRead={(id) =>
            setItems((prev) => prev.map((x) => (x.id === id ? { ...x, isRead: true } : x)))
          }
          onMarkAllRead={() => setItems((prev) => prev.map((x) => ({ ...x, isRead: true })))}
          onDismiss={(id) => setItems((prev) => prev.filter((x) => x.id !== id))}
        />
      </div>
    );
  },
};
